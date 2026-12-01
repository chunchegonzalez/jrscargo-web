import { NextResponse } from 'next/server';
import {
  getPortalClientFromRequest,
  isPortalAdminSession,
  PortalManifest,
  PortalRetention,
} from '@/lib/portal-auth';
import {
  getAllPortalPackagesForAdmin,
  loadPortalAccountsState,
  loadPortalOpsState,
  loadPortalPrealerts,
  savePortalOpsState,
  savePortalPrealerts,
} from '@/lib/portal-data';
import { getClients } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión requerida.' },
        { status: 401 }
      );
    }
    if (!isPortalAdminSession(client)) {
      return NextResponse.json(
        { success: false, error: 'Acceso restringido a administradores del portal.' },
        { status: 403 }
      );
    }

    const [{ packages, receptions, apiWarning }, prealerts, ops, accountsState, rawClients] = await Promise.all([
      getAllPortalPackagesForAdmin(),
      loadPortalPrealerts(),
      loadPortalOpsState(),
      loadPortalAccountsState(),
      getClients().catch(() => []),
    ]);

    const summary = {
      total: packages.length,
      bodega_origen: packages.filter(p => p.statusKey === 'bodega_origen').length,
      en_transito: packages.filter(p => p.statusKey === 'en_transito').length,
      disponible: packages.filter(p => p.statusKey === 'disponible').length,
      entregado: packages.filter(p => p.statusKey === 'entregado').length,
      aereo: packages.filter(p => p.serviceType === 'Aéreo').length,
      maritimo: packages.filter(p => p.serviceType === 'Marítimo').length,
      transito_aereo: packages.filter(
        p => (p.statusKey === 'en_transito' || p.statusKey === 'bodega_origen') && p.serviceType === 'Aéreo'
      ).length,
      transito_maritimo: packages.filter(
        p => (p.statusKey === 'en_transito' || p.statusKey === 'bodega_origen') && p.serviceType === 'Marítimo'
      ).length,
    };

    const accountsMap = accountsState.accounts || {};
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
        return {
          id: String(c.id || ''),
          name,
          email,
          phone: String(c.phone || '').trim(),
          lockerName: `JRS CARGO ${name}`,
          portalActive: Boolean(acct?.passwordHash),
          lastLoginAtIso: acct?.lastLoginAtIso || null,
          activatedAtIso: acct?.activatedAtIso || null,
          createdAt: c.created_at || null,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));

    return NextResponse.json({
      success: true,
      packages,
      receptions,
      summary,
      prealerts,
      clients,
      retentions: ops.retentions || [],
      manifests: ops.manifests || [],
      apiWarning,
    });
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
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json({ success: false, error: 'Sesión requerida.' }, { status: 401 });
    }
    if (!isPortalAdminSession(client)) {
      return NextResponse.json(
        { success: false, error: 'Acceso restringido a administradores del portal.' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '').trim();

    if (action === 'update_prealert_status') {
      const id = String(body.id || '').trim();
      const status = body.status as 'Registrada' | 'Recibida en Bodega' | 'Cancelada';
      if (!id || !['Registrada', 'Recibida en Bodega', 'Cancelada'].includes(status)) {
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
      all[idx] = { ...all[idx], status };
      await savePortalPrealerts(all);
      return NextResponse.json({ success: true, prealerts: all });
    }

    const ops = await loadPortalOpsState();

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
