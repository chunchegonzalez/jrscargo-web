import { NextResponse } from 'next/server';
import {
  getPortalClientFromRequest,
  isPortalAdminSession,
  PortalClientSession,
  PortalManifest,
  PortalNotificationLog,
  PortalNotificationLogPackage,
  PortalNotificationStage,
  PortalPackageClaim,
  PortalRetention,
} from '@/lib/portal-auth';
import { verifySignedCookie } from '@/lib/auth';
import { hashPassword } from '@/lib/password';
import {
  extractLockerCode,
  getAllPortalPackagesForAdmin,
  isPackageExcludedForClient,
  loadPortalAccountsState,
  loadPortalOpsState,
  loadPortalPrealerts,
  matchesClientOwner,
  MAX_NOTIFICATION_LOGS,
  savePortalAccountsState,
  savePortalOpsState,
  savePortalPrealerts,
  sendStageNotificationEmail,
} from '@/lib/portal-data';
import { getClients, getInvoicedWeightsMap, InvoicedWeightEntry, lookupInvoicedWeight } from '@/lib/supabase';
import { parseClientAddress } from '@/lib/billing';

export const dynamic = 'force-dynamic';

const ADMIN_PAYLOAD_CACHE_TTL_MS = 25_000;
const OVERVIEW_PAYLOAD_CACHE_TTL_MS = 60_000;
let adminPayloadCache: { payload: Record<string, unknown>; expiresAt: number } | null = null;
let overviewPayloadCache: { payload: Record<string, unknown>; expiresAt: number } | null = null;

async function isAuthorizedAdminRequest(request: Request): Promise<boolean> {
  const portalClient = await getPortalClientFromRequest(request);
  if (portalClient && isPortalAdminSession(portalClient)) {
    return true;
  }
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)jrs_admin_auth=([^;]*)/);
  if (!match) return false;
  const adminUser = await verifySignedCookie(decodeURIComponent(match[1]));
  return Boolean(adminUser);
}

export async function GET(request: Request) {
  try {
    const authorized = await isAuthorizedAdminRequest(request);
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Acceso restringido a administradores del portal.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get('mode') || '';

    // Modo ligero para /admin/clientes: solo devuelve el mapa de estado de acceso al portal por email
    if (mode === 'accounts_map') {
      const accountsState = await loadPortalAccountsState();
      const summaryMap: Record<
        string,
        {
          clientId: string;
          email: string;
          portalActive: boolean;
          activatedAtIso: string | null;
          lastLoginAtIso: string | null;
          passwordUpdatedByAdminAtIso: string | null;
        }
      > = {};
      for (const [emailKey, acct] of Object.entries(accountsState.accounts || {})) {
        if (!acct) continue;
        summaryMap[emailKey.toLowerCase()] = {
          clientId: acct.clientId || '',
          email: acct.email || emailKey,
          portalActive: Boolean(acct.passwordHash),
          activatedAtIso: acct.activatedAtIso || null,
          lastLoginAtIso: acct.lastLoginAtIso || null,
          passwordUpdatedByAdminAtIso: acct.passwordUpdatedByAdminAtIso || null,
        };
      }
      return NextResponse.json({ success: true, accounts: summaryMap });
    }

    const forceRefresh = searchParams.get('refresh') === '1';

    // Modo ligero para Resumen Administrativo (/portal): evita duplicar queries y devuelve solo KPIs + últimas listas (~5 KB)
    if (mode === 'overview') {
      if (!forceRefresh && overviewPayloadCache && overviewPayloadCache.expiresAt > Date.now()) {
        return NextResponse.json(overviewPayloadCache.payload);
      }

      const [{ packages, receptions, apiWarning }, prealerts, ops, accountsState, rawClients] = await Promise.all([
        getAllPortalPackagesForAdmin({ forceRefresh }),
        loadPortalPrealerts(),
        loadPortalOpsState(),
        loadPortalAccountsState(),
        getClients().catch(() => []),
      ]);

      const parseKg = (weightRaw?: string | number, unitRaw?: string): number => {
        const str = String(weightRaw ?? '').trim();
        const num = parseFloat(str.replace(/[^\d.]/g, ''));
        if (Number.isNaN(num) || num <= 0) return 0;
        const combined = `${str} ${unitRaw || ''}`.toLowerCase();
        if (combined.includes('kg') || combined.includes('kilo')) return num;
        return num * 0.453592;
      };
      const sumKg = (items: Array<{ weight?: string; weightUnit?: string }>): number =>
        Math.round(items.reduce((acc, p) => acc + parseKg(p.weight, p.weightUnit), 0) * 10) / 10;

      const bodegaPkgs = packages.filter(p => p.statusKey === 'bodega_origen');
      const transitoPkgs = packages.filter(p => p.statusKey === 'en_transito');
      const disponiblePkgs = receptions.filter(p => p.statusKey === 'disponible');
      const entregadoPkgs = receptions.filter(p => p.statusKey === 'entregado');

      const accountsMap = accountsState.accounts || {};
      const clientList = Array.isArray(rawClients) ? rawClients : [];
      let activeClientsCount = 0;
      const seenEmails = new Set<string>();
      for (const c of clientList) {
        const email = String(c?.email || '').trim().toLowerCase();
        if (email) seenEmails.add(email);
        if (email && accountsMap[email]?.passwordHash) {
          activeClientsCount++;
        }
      }
      for (const [emailKey, acct] of Object.entries(accountsMap)) {
        const em = emailKey.toLowerCase();
        if (!seenEmails.has(em) && acct?.passwordHash) {
          activeClientsCount++;
        }
      }
      const totalClientsCount = Math.max(clientList.length, seenEmails.size + Object.keys(accountsMap).filter(k => !seenEmails.has(k.toLowerCase())).length);

      const claimsList = Object.values(ops.claims || {}).sort((a, b) => {
        const ta = Date.parse(a.claimedAtIso || '') || 0;
        const tb = Date.parse(b.claimedAtIso || '') || 0;
        return tb - ta;
      });

      const overviewPayload = {
        success: true,
        generatedAtIso: new Date().toISOString(),
        apiWarning: apiWarning || null,
        summary: {
          total: packages.length,
          bodega_origen: bodegaPkgs.length,
          en_transito: transitoPkgs.length,
          disponible: disponiblePkgs.length,
          entregado: entregadoPkgs.length,
          aereo: packages.filter(p => p.serviceType === 'Aéreo').length,
          maritimo: packages.filter(p => p.serviceType === 'Marítimo').length,
          weightsKg: {
            bodega_origen: sumKg(bodegaPkgs),
            en_transito: sumKg(transitoPkgs),
            disponible: sumKg(disponiblePkgs),
            entregado: sumKg(entregadoPkgs),
            total_activo: Math.round((sumKg(bodegaPkgs) + sumKg(transitoPkgs)) * 10) / 10,
          },
        },
        clientStats: {
          total: totalClientsCount,
          active: activeClientsCount,
          activationPct: totalClientsCount > 0 ? Math.round((activeClientsCount / totalClientsCount) * 100) : 0,
          recentRegistrations: (ops.recentRegistrations || []).length,
        },
        prealertStats: {
          total: prealerts.length,
          pending: prealerts.filter(p => p.status === 'Registrada').length,
          hold: prealerts.filter(p => p.holdPackage).length,
          miami: prealerts.filter(p => p.warehouse === 'Miami').length,
          madrid: prealerts.filter(p => p.warehouse === 'Madrid').length,
          china: prealerts.filter(p => p.warehouse === 'China').length,
        },
        recentPrealerts: prealerts.slice(0, 6).map(p => ({
          id: p.id,
          trackingNumber: p.trackingNumber,
          clientName: p.clientName,
          warehouse: p.warehouse,
          serviceType: p.serviceType || 'Aéreo',
          holdPackage: Boolean(p.holdPackage),
          status: p.status,
          declaredValueUsd: p.declaredValueUsd,
          createdAtIso: p.createdAtIso,
        })),
        totalClaims: claimsList.length,
        recentClaims: claimsList.slice(0, 6).map(cl => ({
          trackingNumber: cl.trackingNumber,
          clientName: cl.clientName,
          clientEmail: cl.clientEmail,
          description: cl.description || '',
          claimedAtIso: cl.claimedAtIso,
        })),
      };

      overviewPayloadCache = {
        payload: overviewPayload,
        expiresAt: Date.now() + OVERVIEW_PAYLOAD_CACHE_TTL_MS,
      };
      return NextResponse.json(overviewPayload);
    }

    if (!forceRefresh && adminPayloadCache && adminPayloadCache.expiresAt > Date.now()) {
      return NextResponse.json(adminPayloadCache.payload);
    }

    const [{ packages, receptions, apiWarning }, prealerts, ops, accountsState, rawClients, invoicedWeightsMap] = await Promise.all([
      getAllPortalPackagesForAdmin({ forceRefresh }),
      loadPortalPrealerts(),
      loadPortalOpsState(),
      loadPortalAccountsState(),
      getClients().catch(() => []),
      getInvoicedWeightsMap({ forceRefresh }).catch(() => new Map<string, InvoicedWeightEntry>()),
    ]);

    const parseKg = (weightRaw?: string | number, unitRaw?: string): number => {
      const str = String(weightRaw ?? '').trim();
      const num = parseFloat(str.replace(/[^\d.]/g, ''));
      if (Number.isNaN(num) || num <= 0) return 0;
      const combined = `${str} ${unitRaw || ''}`.toLowerCase();
      if (combined.includes('kg') || combined.includes('kilo')) return num;
      return num * 0.453592;
    };

    const sumKg = (items: Array<{ weight?: string; weightUnit?: string }>): number =>
      Math.round(items.reduce((acc, p) => acc + parseKg(p.weight, p.weightUnit), 0) * 10) / 10;

    const bodegaPkgs = packages.filter(p => p.statusKey === 'bodega_origen');
    const transitoPkgs = packages.filter(p => p.statusKey === 'en_transito');
    const disponiblePkgs = receptions.filter(p => p.statusKey === 'disponible');
    const entregadoPkgs = receptions.filter(p => p.statusKey === 'entregado');

    const summary = {
      total: packages.length,
      bodega_origen: bodegaPkgs.length,
      en_transito: transitoPkgs.length,
      disponible: disponiblePkgs.length,
      entregado: entregadoPkgs.length,
      aereo: packages.filter(p => p.serviceType === 'Aéreo').length,
      maritimo: packages.filter(p => p.serviceType === 'Marítimo').length,
      transito_aereo: packages.filter(
        p => (p.statusKey === 'en_transito' || p.statusKey === 'bodega_origen') && p.serviceType === 'Aéreo'
      ).length,
      transito_maritimo: packages.filter(
        p => (p.statusKey === 'en_transito' || p.statusKey === 'bodega_origen') && p.serviceType === 'Marítimo'
      ).length,
      weightsKg: {
        bodega_origen: sumKg(bodegaPkgs),
        en_transito: sumKg(transitoPkgs),
        disponible: sumKg(disponiblePkgs),
        entregado: sumKg(entregadoPkgs),
        total_activo: Math.round((sumKg(bodegaPkgs) + sumKg(transitoPkgs)) * 10) / 10,
      },
    };

    const accountsMap = accountsState.accounts || {};
    const claimsList: PortalPackageClaim[] = Object.values(ops.claims || {}).sort((a, b) => {
      const ta = Date.parse(a.claimedAtIso || '') || 0;
      const tb = Date.parse(b.claimedAtIso || '') || 0;
      return tb - ta;
    });

    const allKnownPackages = [...packages, ...receptions];
    const notifiedStages = ops.notifiedStages || {};
    const pendingGroupsMap = new Map<
      string,
      {
        id: string;
        to: string;
        clientName: string;
        stage: PortalNotificationStage;
        packages: PortalNotificationLogPackage[];
      }
    >();

    const clients = (
      (rawClients || []) as Array<{
        id?: string;
        name?: string;
        email?: string;
        phone?: string;
        address?: string;
        created_at?: string;
      }>
    )
      .filter(c => {
        const name = String(c.name || '').trim();
        return Boolean(name) && !name.startsWith('SYSTEM_');
      })
      .map(c => {
        const email = String(c.email || '').trim().toLowerCase();
        const acct = email ? accountsMap[email] : undefined;
        const name = String(c.name || 'Cliente').trim();
        const cid = String(c.id || '');
        const pseudoSession: PortalClientSession = {
          clientId: cid,
          email,
          name,
          lockerCode: acct?.lockerCode || '',
        };

        const clientClaims = claimsList.filter(
          cl => (cid && cl.clientId === cid) || (email && cl.clientEmail.toLowerCase() === email)
        );
        const claimedSet = new Set(clientClaims.map(cl => cl.trackingNumber.toUpperCase()));

        const matchedPkgs = allKnownPackages.filter(p => {
          const trkUp = p.trackingNumber.toUpperCase();
          if (isPackageExcludedForClient(ops, trkUp, email, cid)) return false;
          if (claimedSet.has(trkUp)) return true;
          // Si el administrador asignó este paquete a otro cliente, no se le muestra a este
          if (ops.claims && ops.claims[trkUp]) return false;
          return matchesClientOwner(pseudoSession, p.clientName, p.clientCode);
        });

        // Include claimed packages not yet in /packages list
        const matchedTrackings = new Set(matchedPkgs.map(p => p.trackingNumber.toUpperCase()));
        const extraClaimedPkgs = clientClaims
          .filter(
            cl =>
              !matchedTrackings.has(cl.trackingNumber.toUpperCase()) &&
              !isPackageExcludedForClient(ops, cl.trackingNumber, email, cid)
          )
          .map(cl => {
            const invW = lookupInvoicedWeight(invoicedWeightsMap, cl.trackingNumber);
            return {
              trackingNumber: cl.trackingNumber,
              clientName: cl.clientName,
              description: cl.description || 'Paquete asignado manualmente',
              weight: invW ? invW.weight : cl.weight || '0',
              weightUnit: invW ? invW.weightUnit : cl.weightUnit || 'lbs',
              hasInvoicedWeight: Boolean(invW),
              originWarehouse: cl.originWarehouse || 'Miami, Florida',
              serviceType: 'Aéreo' as const,
              statusKey: 'bodega_origen' as const,
              statusLabel: cl.statusLabel || 'Recibido en Bodega Miami',
              updatedAt: cl.updatedAt || cl.claimedAtIso,
              isManualClaim: true,
            };
          });

        const clientPackages = [
          ...matchedPkgs.map(p => ({
            trackingNumber: p.trackingNumber,
            clientName: p.clientName,
            description: p.description,
            weight: p.weight,
            weightUnit: p.weightUnit,
            originWarehouse: p.originWarehouse,
            serviceType: p.serviceType,
            statusKey: p.statusKey,
            statusLabel: p.statusLabel,
            updatedAt: p.updatedAt,
            isManualClaim: claimedSet.has(p.trackingNumber.toUpperCase()),
          })),
          ...extraClaimedPkgs,
        ];

        const clientPrealerts = prealerts.filter(
          pr => (cid && pr.clientId === cid) || (email && pr.clientEmail.toLowerCase() === email)
        );

        // Acumular grupos pendientes de notificación en el mismo recorrido (sin re-escanear todos los paquetes)
        if (email && email.includes('@') && !email.includes('pendiente@') && acct?.notifications?.enabled !== false) {
          for (const p of matchedPkgs) {
            if (
              p.statusKey !== 'bodega_origen' &&
              p.statusKey !== 'en_transito' &&
              p.statusKey !== 'disponible'
            ) {
              continue;
            }
            if (p.statusKey === 'bodega_origen' && acct?.notifications?.onMiamiReceived === false) continue;
            if (p.statusKey === 'en_transito' && acct?.notifications?.onInTransit === false) continue;
            if (p.statusKey === 'disponible' && acct?.notifications?.onReadyInCr === false) continue;

            const trkUp = p.trackingNumber.toUpperCase();
            const sent = Array.isArray(notifiedStages[trkUp]) ? notifiedStages[trkUp] : [];
            if (sent.includes(p.statusKey)) continue;

            const manifestKey =
              p.statusKey === 'en_transito'
                ? (p.manifestAwb || p.manifestCode || '').trim().toUpperCase() || 'SIN_LOTE'
                : p.statusKey === 'bodega_origen'
                ? 'BODEGA_MIAMI'
                : 'BODEGA_CR';
            const groupId = `${email}::${p.statusKey}::${manifestKey}`;
            const existing = pendingGroupsMap.get(groupId);
            const pkgEntry: PortalNotificationLogPackage = {
              trackingNumber: p.trackingNumber,
              description: p.description,
              weight: p.weight ? `${p.weight} ${p.weightUnit || 'lbs'}`.trim() : undefined,
            };
            if (existing) {
              if (!existing.packages.some(x => x.trackingNumber.toUpperCase() === trkUp)) {
                existing.packages.push(pkgEntry);
              }
            } else {
              pendingGroupsMap.set(groupId, {
                id: groupId,
                to: email,
                clientName: name,
                stage: p.statusKey,
                packages: [pkgEntry],
              });
            }
          }
        }

        const parsedAddr = parseClientAddress(typeof c.address === 'string' ? c.address : '');
        const rawCedula = (parsedAddr.cedula || '').trim();
        let idType = '';
        let idNumber = '';
        if (rawCedula.includes(':')) {
          const idx = rawCedula.indexOf(':');
          idType = rawCedula.slice(0, idx).trim();
          idNumber = rawCedula.slice(idx + 1).trim();
        } else if (rawCedula) {
          idNumber = rawCedula;
        }

        const fullAddress = (parsedAddr.raw_address || '').trim();
        let province = '';
        let canton = '';
        let district = '';
        let exactAddress = fullAddress;
        const dashSplit = fullAddress.split(/\s+[—–-]\s+/);
        if (dashSplit.length >= 2) {
          const geoParts = dashSplit[0].split(',').map(s => s.trim()).filter(Boolean);
          if (geoParts.length >= 1) province = geoParts[0];
          if (geoParts.length >= 2) canton = geoParts[1];
          if (geoParts.length >= 3) district = geoParts[2];
          exactAddress = dashSplit.slice(1).join(' — ').trim();
        }

        return {
          id: cid,
          name,
          email,
          phone: String(c.phone || '').trim(),
          secondaryEmail: (parsedAddr.secondary_email || '').trim(),
          cedula: rawCedula,
          idType,
          idNumber,
          address: fullAddress,
          province,
          canton,
          district,
          exactAddress,
          lockerName: `JRS CARGO ${name}`,
          portalActive: Boolean(acct?.passwordHash),
          notificationsEnabled: acct?.notifications?.enabled !== false,
          lastLoginAtIso: acct?.lastLoginAtIso || null,
          activatedAtIso: acct?.activatedAtIso || null,
          passwordUpdatedByAdminAtIso: acct?.passwordUpdatedByAdminAtIso || null,
          createdAt: c.created_at || null,
          packageCount: clientPackages.length,
          claimCount: clientClaims.length,
          prealertCount: clientPrealerts.length,
          packages: clientPackages,
          claims: clientClaims,
          prealerts: clientPrealerts,
        };
      })
      .sort((a, b) => b.packageCount - a.packageCount || a.name.localeCompare(b.name, 'es'));

    const pendingNotificationGroups = Array.from(pendingGroupsMap.values()).sort(
      (a, b) => b.packages.length - a.packages.length || a.clientName.localeCompare(b.clientName, 'es')
    );

    const payload = {
      success: true,
      packages,
      receptions,
      summary,
      prealerts,
      clients,
      claims: claimsList,
      retentions: ops.retentions || [],
      manifests: ops.manifests || [],
      notificationsPaused: Boolean(ops.notificationsPaused),
      notificationLogs: ops.notificationLogs || [],
      pendingNotificationGroups,
      excludedPackages: ops.excludedPackages || {},
      recentRegistrations: ops.recentRegistrations || [],
      adminSettings: ops.adminSettings || {},
      apiWarning,
    };
    adminPayloadCache = { payload, expiresAt: Date.now() + ADMIN_PAYLOAD_CACHE_TTL_MS };

    return NextResponse.json(payload);
  } catch (err) {
    console.error('GET /api/portal/admin error:', err);
    return NextResponse.json(
      { success: false, error: 'Error cargando los datos administrativos del portal.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const authorized = await isAuthorizedAdminRequest(request);
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Acceso restringido a administradores del portal.' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').trim();
    // Invalidar caché del dashboard admin en cualquier modificación
    adminPayloadCache = null;

    if (action === 'admin_set_client_password') {
      const email = String(body.email || '').trim().toLowerCase();
      const newPassword = String(body.newPassword || '');
      const clientId = String(body.clientId || '').trim();
      const name = String(body.name || 'Cliente').trim();
      const phone = String(body.phone || '').trim();

      if (!email || !email.includes('@') || email.includes('pendiente@')) {
        return NextResponse.json(
          { success: false, error: 'El cliente debe tener un correo electrónico válido.' },
          { status: 400 }
        );
      }
      if (newPassword.length < 8) {
        return NextResponse.json(
          { success: false, error: 'La contraseña debe tener al menos 8 caracteres.' },
          { status: 400 }
        );
      }

      const accountsState = await loadPortalAccountsState();
      const existing = accountsState.accounts?.[email];
      const nowIso = new Date().toISOString();
      const passwordHash = await hashPassword(newPassword);

      accountsState.accounts = accountsState.accounts || {};
      accountsState.accounts[email] = {
        clientId: existing?.clientId || clientId || `portal-${Date.now()}`,
        email,
        name: existing?.name || name,
        phone: existing?.phone || (phone || undefined),
        lockerCode: existing?.lockerCode || extractLockerCode({ id: clientId, name }),
        role: existing?.role || 'client',
        passwordHash,
        activatedAtIso: existing?.activatedAtIso || nowIso,
        lastLoginAtIso: existing?.lastLoginAtIso,
        passwordUpdatedByAdminAtIso: nowIso,
        notifications: existing?.notifications,
      };

      await savePortalAccountsState(accountsState);

      return NextResponse.json({
        success: true,
        email,
        portalActive: true,
        passwordUpdatedByAdminAtIso: nowIso,
        message: `Contraseña actualizada correctamente para ${email}.`,
      });
    }

    if (action === 'set_client_notifications') {
      const email = String(body.email || '').trim().toLowerCase();
      const enabled = Boolean(body.enabled);
      const clientId = String(body.clientId || '').trim();
      const name = String(body.name || 'Cliente').trim();
      const phone = String(body.phone || '').trim();

      if (!email || !email.includes('@') || email.includes('pendiente@')) {
        return NextResponse.json(
          { success: false, error: 'El cliente debe tener un correo electrónico válido.' },
          { status: 400 }
        );
      }

      const accountsState = await loadPortalAccountsState();
      const existing = accountsState.accounts?.[email];
      const nowIso = new Date().toISOString();
      accountsState.accounts = accountsState.accounts || {};
      accountsState.accounts[email] = {
        clientId: existing?.clientId || clientId || `portal-${Date.now()}`,
        email,
        name: existing?.name || name,
        phone: existing?.phone || (phone || undefined),
        lockerCode: existing?.lockerCode || extractLockerCode({ id: clientId, name }),
        role: existing?.role || 'client',
        passwordHash: existing?.passwordHash || '',
        activatedAtIso: existing?.activatedAtIso || '',
        lastLoginAtIso: existing?.lastLoginAtIso,
        passwordUpdatedByAdminAtIso: existing?.passwordUpdatedByAdminAtIso,
        notifications: {
          enabled,
          onMiamiReceived: existing?.notifications?.onMiamiReceived !== false,
          onInTransit: existing?.notifications?.onInTransit !== false,
          onReadyInCr: existing?.notifications?.onReadyInCr !== false,
          updatedAtIso: nowIso,
        },
      };
      await savePortalAccountsState(accountsState);

      return NextResponse.json({
        success: true,
        email,
        notificationsEnabled: enabled,
        message: enabled
          ? `Correos automáticos activados para ${name}.`
          : `Correos automáticos desactivados para ${name}.`,
      });
    }

    if (action === 'update_prealert_status') {
      const id = String(body.id || '').trim();
      const status = body.status as 'Registrada' | 'Procesada' | 'Recibida en Bodega' | 'Cancelada';
      if (!id || !['Registrada', 'Procesada', 'Recibida en Bodega', 'Cancelada'].includes(status)) {
        return NextResponse.json(
          { success: false, error: 'ID o estado de prealerta inválido.' },
          { status: 400 }
        );
      }
      const all = await loadPortalPrealerts();
      const idx = all.findIndex(p => p.id === id);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Prealerta no encontrada.' }, { status: 404 });
      }
      all[idx] = {
        ...all[idx],
        status,
        processedAtIso: status === 'Procesada' ? new Date().toISOString() : all[idx].processedAtIso,
      };
      await savePortalPrealerts(all);
      return NextResponse.json({ success: true, prealerts: all });
    }

    const ops = await loadPortalOpsState();

    if (action === 'toggle_notifications_paused') {
      ops.notificationsPaused = Boolean(body.paused);
      await savePortalOpsState(ops);
      return NextResponse.json({
        success: true,
        notificationsPaused: ops.notificationsPaused,
        message: ops.notificationsPaused
          ? 'Envío automático de correos detenido.'
          : 'Envío automático de correos reactivado.',
      });
    }

    if (action === 'toggle_christmas_notice') {
      const enabled = Boolean(body.enabled);
      ops.adminSettings = {
        ...(ops.adminSettings || {}),
        christmasPackageNoticeEnabled: enabled,
      };
      await savePortalOpsState(ops);
      return NextResponse.json({
        success: true,
        christmasPackageNoticeEnabled: enabled,
        adminSettings: ops.adminSettings,
        message: enabled
          ? 'Aviso navideño de registro de paquetes activado en el portal de clientes.'
          : 'Aviso navideño de registro de paquetes desactivado.',
      });
    }

    if (action === 'send_notification_group') {
      const to = String(body.to || '').trim().toLowerCase();
      const clientName = String(body.clientName || 'Cliente').trim();
      const stage: PortalNotificationStage =
        body.stage === 'disponible'
          ? 'disponible'
          : body.stage === 'bodega_origen'
          ? 'bodega_origen'
          : 'en_transito';
      const rawPkgs = Array.isArray(body.packages) ? body.packages : [];
      const packagesList: PortalNotificationLogPackage[] = rawPkgs
        .map((p: Record<string, unknown>) => ({
          trackingNumber: String(p.trackingNumber || '').trim(),
          description: p.description ? String(p.description).trim() : undefined,
          weight: p.weight ? String(p.weight).trim() : undefined,
        }))
        .filter((p: PortalNotificationLogPackage) => Boolean(p.trackingNumber));

      if (!to || !to.includes('@')) {
        return NextResponse.json({ success: false, error: 'Correo de destino inválido.' }, { status: 400 });
      }
      if (packagesList.length === 0) {
        return NextResponse.json({ success: false, error: 'Debe incluir al menos un paquete.' }, { status: 400 });
      }

      const logs: PortalNotificationLog[] = Array.isArray(ops.notificationLogs)
        ? [...ops.notificationLogs]
        : [];
      const notifiedStages = { ...(ops.notifiedStages || {}) };

      try {
        const { subject } = await sendStageNotificationEmail({
          to,
          clientName,
          packages: packagesList,
          stage,
          throwIfUnconfigured: true,
        });

        for (const pkg of packagesList) {
          const trkUp = pkg.trackingNumber.toUpperCase();
          const sent = Array.isArray(notifiedStages[trkUp]) ? notifiedStages[trkUp] : [];
          if (!sent.includes(stage)) notifiedStages[trkUp] = [...sent, stage];
        }
        ops.notifiedStages = notifiedStages;

        const logEntry: PortalNotificationLog = {
          id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sentAtIso: new Date().toISOString(),
          to,
          clientName,
          stage,
          subject,
          packages: packagesList,
          status: 'sent',
          trigger: 'admin',
        };
        ops.notificationLogs = [logEntry, ...logs].slice(0, MAX_NOTIFICATION_LOGS);
        await savePortalOpsState(ops);

        return NextResponse.json({
          success: true,
          log: logEntry,
          message: `Correo enviado a ${to} con ${packagesList.length} ${packagesList.length === 1 ? 'paquete' : 'paquetes'}.`,
        });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'No se pudo enviar el correo.';
        const errLog: PortalNotificationLog = {
          id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sentAtIso: new Date().toISOString(),
          to,
          clientName,
          stage,
          packages: packagesList,
          status: 'error',
          errorMessage: errMsg,
          trigger: 'admin',
        };
        ops.notificationLogs = [errLog, ...logs].slice(0, MAX_NOTIFICATION_LOGS);
        await savePortalOpsState(ops);
        return NextResponse.json({ success: false, error: errMsg, log: errLog }, { status: 500 });
      }
    }

    if (action === 'resend_notification_log') {
      const logId = String(body.logId || '').trim();
      const logs: PortalNotificationLog[] = Array.isArray(ops.notificationLogs)
        ? [...ops.notificationLogs]
        : [];
      const original = logs.find(l => l.id === logId);
      if (!original) {
        return NextResponse.json({ success: false, error: 'Registro de correo no encontrado.' }, { status: 404 });
      }

      try {
        const { subject } = await sendStageNotificationEmail({
          to: original.to,
          clientName: original.clientName,
          packages: original.packages,
          stage: original.stage,
          throwIfUnconfigured: true,
        });
        const newLog: PortalNotificationLog = {
          id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sentAtIso: new Date().toISOString(),
          to: original.to,
          clientName: original.clientName,
          stage: original.stage,
          subject,
          packages: original.packages,
          status: 'sent',
          trigger: 'admin',
        };
        ops.notificationLogs = [newLog, ...logs].slice(0, MAX_NOTIFICATION_LOGS);
        await savePortalOpsState(ops);
        return NextResponse.json({
          success: true,
          log: newLog,
          message: `Correo reenviado correctamente a ${original.to}.`,
        });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Error al reenviar el correo.';
        return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
      }
    }

    if (action === 'set_package_service') {
      const trackingNumber = String(body.trackingNumber || '').trim().toUpperCase();
      const serviceType: 'Aéreo' | 'Marítimo' = body.serviceType === 'Marítimo' ? 'Marítimo' : 'Aéreo';
      if (!trackingNumber) {
        return NextResponse.json({ success: false, error: 'Número de tracking requerido.' }, { status: 400 });
      }
      ops.serviceOverrides = ops.serviceOverrides || {};
      if (serviceType === 'Marítimo') {
        ops.serviceOverrides[trackingNumber] = 'Marítimo';
      } else {
        delete ops.serviceOverrides[trackingNumber];
      }
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, trackingNumber, serviceType });
    }

    if (action === 'assign_package') {
      const trackingNumber = String(body.trackingNumber || '').trim().toUpperCase();
      const clientId = String(body.clientId || '').trim();
      const clientEmail = String(body.clientEmail || '').trim().toLowerCase();
      const clientName = String(body.clientName || '').trim();
      if (!trackingNumber) {
        return NextResponse.json({ success: false, error: 'Número de tracking requerido.' }, { status: 400 });
      }
      if (!clientId && !clientEmail) {
        return NextResponse.json({ success: false, error: 'Cliente requerido para asignar el paquete.' }, { status: 400 });
      }

      let known: Awaited<ReturnType<typeof getAllPortalPackagesForAdmin>>['packages'] = [];
      try {
        const all = await getAllPortalPackagesForAdmin();
        known = [...all.packages, ...(all.receptions || [])];
      } catch {
        known = [];
      }
      const found = known.find(p => p.trackingNumber.toUpperCase() === trackingNumber);

      ops.claims = ops.claims || {};
      const previous = ops.claims[trackingNumber];
      ops.claims[trackingNumber] = {
        trackingNumber: found?.trackingNumber || trackingNumber,
        clientId,
        clientEmail,
        clientName: clientName || 'Cliente',
        claimedAtIso: new Date().toISOString(),
        description: found?.description || 'Paquete asignado por administrador',
        weight: found?.weight,
        weightUnit: found?.weightUnit,
        originWarehouse: found?.originWarehouse,
        statusLabel: found?.statusLabel,
        updatedAt: found?.updatedAt,
      };
      // Si el cliente estaba excluido para este tracking, quitar la exclusión automáticamente
      if (ops.excludedPackages && Array.isArray(ops.excludedPackages[trackingNumber])) {
        const filtered = ops.excludedPackages[trackingNumber].filter(
          e => e.toLowerCase() !== clientEmail && (!clientId || e.toLowerCase() !== clientId.toLowerCase())
        );
        if (filtered.length > 0) {
          ops.excludedPackages[trackingNumber] = filtered;
        } else {
          delete ops.excludedPackages[trackingNumber];
        }
      }
      await savePortalOpsState(ops);
      return NextResponse.json({
        success: true,
        trackingNumber,
        reassignedFrom: previous?.clientName || null,
        foundInSystem: Boolean(found),
        message: found
          ? `Paquete ${trackingNumber} asignado a ${clientName || clientEmail}.`
          : `Paquete ${trackingNumber} asignado a ${clientName || clientEmail}. (No aparece aún en el sistema; se mostrará al ingresar.)`,
      });
    }

    if (action === 'remove_client_package') {
      const trackingNumber = String(body.trackingNumber || '').trim().toUpperCase();
      const clientEmail = String(body.clientEmail || '').trim().toLowerCase();
      const clientId = String(body.clientId || '').trim();
      if (!trackingNumber) {
        return NextResponse.json({ success: false, error: 'Número de tracking requerido.' }, { status: 400 });
      }
      if (!clientEmail && !clientId) {
        return NextResponse.json({ success: false, error: 'Cliente requerido.' }, { status: 400 });
      }

      // Quitar asignación manual si pertenece a este cliente
      if (ops.claims && ops.claims[trackingNumber]) {
        const cl = ops.claims[trackingNumber];
        if (
          (clientEmail && cl.clientEmail.toLowerCase() === clientEmail) ||
          (clientId && cl.clientId === clientId)
        ) {
          delete ops.claims[trackingNumber];
        }
      }

      ops.excludedPackages = ops.excludedPackages || {};
      const current = Array.isArray(ops.excludedPackages[trackingNumber])
        ? [...ops.excludedPackages[trackingNumber]]
        : [];
      const keyToAdd = clientEmail || clientId.toLowerCase();
      if (!current.includes(keyToAdd)) {
        current.push(keyToAdd);
      }
      ops.excludedPackages[trackingNumber] = current;
      await savePortalOpsState(ops);

      return NextResponse.json({
        success: true,
        trackingNumber,
        excludedPackages: ops.excludedPackages,
        message: `Paquete ${trackingNumber} quitado del portal del cliente.`,
      });
    }

    if (action === 'restore_client_package') {
      const trackingNumber = String(body.trackingNumber || '').trim().toUpperCase();
      const clientKey = String(body.clientKey || '').trim().toLowerCase();
      if (!trackingNumber) {
        return NextResponse.json({ success: false, error: 'Número de tracking requerido.' }, { status: 400 });
      }
      ops.excludedPackages = ops.excludedPackages || {};
      if (Array.isArray(ops.excludedPackages[trackingNumber])) {
        const next = clientKey
          ? ops.excludedPackages[trackingNumber].filter(e => e.toLowerCase() !== clientKey)
          : [];
        if (next.length > 0) {
          ops.excludedPackages[trackingNumber] = next;
        } else {
          delete ops.excludedPackages[trackingNumber];
        }
        await savePortalOpsState(ops);
      }
      return NextResponse.json({
        success: true,
        excludedPackages: ops.excludedPackages,
        message: `Paquete ${trackingNumber} restaurado.`,
      });
    }

    if (action === 'mark_registrations_seen') {
      const nowIso = new Date().toISOString();
      ops.recentRegistrations = (ops.recentRegistrations || []).map(r => ({
        ...r,
        seen: true,
      }));
      ops.adminSettings = {
        ...(ops.adminSettings || {}),
        lastSeenRegistrationsAtIso: nowIso,
      };
      await savePortalOpsState(ops);
      return NextResponse.json({
        success: true,
        recentRegistrations: ops.recentRegistrations,
        adminSettings: ops.adminSettings,
      });
    }

    if (action === 'update_admin_settings') {
      const notifyAdminOnNewRegistration =
        body.notifyAdminOnNewRegistration !== undefined
          ? Boolean(body.notifyAdminOnNewRegistration)
          : ops.adminSettings?.notifyAdminOnNewRegistration !== false;
      const adminAlertEmail =
        body.adminAlertEmail !== undefined
          ? String(body.adminAlertEmail || '').trim().toLowerCase()
          : ops.adminSettings?.adminAlertEmail || '';

      ops.adminSettings = {
        ...(ops.adminSettings || {}),
        notifyAdminOnNewRegistration,
        adminAlertEmail: adminAlertEmail || undefined,
      };
      await savePortalOpsState(ops);
      return NextResponse.json({
        success: true,
        adminSettings: ops.adminSettings,
        message: 'Ajustes guardados correctamente.',
      });
    }

    if (action === 'delete_claim') {
      const trackingNumber = String(body.trackingNumber || '').trim().toUpperCase();
      if (!trackingNumber) {
        return NextResponse.json({ success: false, error: 'Número de tracking requerido.' }, { status: 400 });
      }
      if (ops.claims && ops.claims[trackingNumber]) {
        delete ops.claims[trackingNumber];
        await savePortalOpsState(ops);
      }
      const nextClaims = Object.values(ops.claims || {});
      return NextResponse.json({ success: true, claims: nextClaims });
    }

    if (action === 'create_retention') {
      const trackingNumber = String(body.trackingNumber || '').trim();
      const clientName = String(body.clientName || '').trim();
      const reason = String(body.reason || '').trim();
      const notes = String(body.notes || '').trim();
      const serviceType: 'Aéreo' | 'Marítimo' = body.serviceType === 'Marítimo' ? 'Marítimo' : 'Aéreo';

      if (!trackingNumber || !clientName || !reason) {
        return NextResponse.json(
          { success: false, error: 'Completa el número de tracking, cliente y motivo de retención.' },
          { status: 400 }
        );
      }

      const item: PortalRetention = {
        id: `ret-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        trackingNumber,
        clientName,
        serviceType,
        reason,
        notes: notes || undefined,
        status: 'Retenido',
        createdAtIso: new Date().toISOString(),
      };
      ops.retentions = [item, ...(ops.retentions || [])];
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, retention: item, retentions: ops.retentions }, { status: 201 });
    }

    if (action === 'release_retention') {
      const id = String(body.id || '').trim();
      const idx = (ops.retentions || []).findIndex(r => r.id === id);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Retención no encontrada.' }, { status: 404 });
      }
      ops.retentions[idx] = {
        ...ops.retentions[idx],
        status: 'Liberado',
        releasedAtIso: new Date().toISOString(),
      };
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, retentions: ops.retentions });
    }

    if (action === 'delete_retention') {
      const id = String(body.id || '').trim();
      ops.retentions = (ops.retentions || []).filter(r => r.id !== id);
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, retentions: ops.retentions });
    }

    if (action === 'create_manifest') {
      const code = String(body.code || '').trim();
      const awb = String(body.awb || '').trim();
      const serviceType: 'Aéreo' | 'Marítimo' = body.serviceType === 'Marítimo' ? 'Marítimo' : 'Aéreo';
      const origin: 'Miami' | 'Madrid' | 'China' =
        body.origin === 'Madrid' || body.origin === 'China' ? body.origin : 'Miami';
      const status: PortalManifest['status'] =
        body.status === 'En aduana' || body.status === 'Recibido CR' || body.status === 'Cerrado'
          ? body.status
          : 'En tránsito';
      const packageCount = Math.max(0, Math.round(Number(body.packageCount) || 0));
      const notes = String(body.notes || '').trim();

      if (!code) {
        return NextResponse.json(
          { success: false, error: 'Ingresa el código o número de manifiesto.' },
          { status: 400 }
        );
      }

      const item: PortalManifest = {
        id: `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        awb: awb || undefined,
        serviceType,
        origin,
        status,
        packageCount,
        notes: notes || undefined,
        createdAtIso: new Date().toISOString(),
      };
      ops.manifests = [item, ...(ops.manifests || [])];
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, manifest: item, manifests: ops.manifests }, { status: 201 });
    }

    if (action === 'update_manifest_status') {
      const id = String(body.id || '').trim();
      const status = body.status as PortalManifest['status'];
      if (!id || !['En tránsito', 'En aduana', 'Recibido CR', 'Cerrado'].includes(status)) {
        return NextResponse.json(
          { success: false, error: 'ID o estado de manifiesto inválido.' },
          { status: 400 }
        );
      }
      const idx = (ops.manifests || []).findIndex(m => m.id === id);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Manifiesto no encontrado.' }, { status: 404 });
      }
      ops.manifests[idx] = { ...ops.manifests[idx], status };
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, manifests: ops.manifests });
    }

    if (action === 'delete_manifest') {
      const id = String(body.id || '').trim();
      ops.manifests = (ops.manifests || []).filter(m => m.id !== id);
      await savePortalOpsState(ops);
      return NextResponse.json({ success: true, manifests: ops.manifests });
    }

    return NextResponse.json({ success: false, error: 'Acción no soportada.' }, { status: 400 });
  } catch (err) {
    console.error('POST /api/portal/admin error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo procesar la operación administrativa.' },
      { status: 500 }
    );
  }
}
