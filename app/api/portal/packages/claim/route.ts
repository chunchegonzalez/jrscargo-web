import { NextResponse } from 'next/server';
import {
  getPortalClientFromRequest,
  PortalAccountsState,
  PortalClientAccount,
  PortalClientSession,
} from '@/lib/portal-auth';
import {
  loadPortalAccountsState,
  loadPortalOpsState,
  matchesClientOwner,
  savePortalOpsState,
} from '@/lib/portal-data';
import { getClients, getInventoryItem } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

type ClaimCheckStatus = 'mine' | 'claimable' | 'assigned_other' | 'not_found';

async function evaluateClaimStatus(
  trackingRaw: string,
  session: PortalClientSession
): Promise<{
  status: ClaimCheckStatus;
  trackingUpper: string;
  assignedToName?: string;
  snapshot?: {
    description?: string;
    weight?: string;
    weightUnit?: string;
    originWarehouse?: string;
    statusLabel?: string;
    updatedAt?: string;
    images?: Array<{ id?: number | string; url: string }>;
  };
}> {
  const clean = trackingRaw.trim();
  const trackingUpper = clean.toUpperCase();
  if (!clean) return { status: 'not_found', trackingUpper };

  const ops = await loadPortalOpsState();
  const existingClaim = ops.claims?.[trackingUpper];
  if (existingClaim) {
    const isMine =
      existingClaim.clientId === session.clientId ||
      existingClaim.clientEmail.toLowerCase() === session.email.toLowerCase();
    return {
      status: isMine ? 'mine' : 'assigned_other',
      trackingUpper,
      assignedToName: existingClaim.clientName,
    };
  }

  // Fetch package from Worldbox /packages + local inventory
  const apiToken = (process.env.TRACKING_API_TOKEN || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  const apiBase = process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';

  const [wbPkgFromList, wbTrackingPkg, localItem, directoryClients, accountsState] = await Promise.all([
    (async (): Promise<Record<string, unknown> | null> => {
      if (!apiToken) return null;
      try {
        const res = await fetch(`${apiBase}/packages`, {
          headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
          cache: 'no-store',
        });
        if (!res.ok) return null;
        const data = await res.json();
        const list: Array<Record<string, unknown>> = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.packages)
          ? data.packages
          : [];
        return (
          list.find(p => {
            const pt = String(p.trackingNumber || '').trim().toUpperCase();
            return pt === trackingUpper || pt.endsWith(trackingUpper) || trackingUpper.endsWith(pt);
          }) || null
        );
      } catch {
        return null;
      }
    })(),
    (async (): Promise<Record<string, unknown> | null> => {
      if (!apiToken) return null;
      try {
        const res = await fetch(`${apiBase}/tracking/${encodeURIComponent(clean)}`, {
          headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
          cache: 'no-store',
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (data && typeof data === 'object' && data.package) {
          return {
            ...(data.package as Record<string, unknown>),
            _timeline: Array.isArray(data.timeline) ? data.timeline : [],
          };
        }
        return null;
      } catch {
        return null;
      }
    })(),
    getInventoryItem(clean).catch(() => null),
    getClients().catch(() => []),
    loadPortalAccountsState().catch((): PortalAccountsState => ({ accounts: {}, tokens: [] })),
  ]);

  const wbPkg = wbPkgFromList || wbTrackingPkg;

  if (!wbPkg && !localItem) {
    return { status: 'not_found', trackingUpper };
  }

  const timelineArr = Array.isArray(wbPkg?._timeline)
    ? (wbPkg._timeline as Array<{ date?: string }>)
    : [];
  const snapshot = {
    description: String(wbPkg?.description || localItem?.notes || 'Paquete en proceso de recepción').trim(),
    weight: wbPkg?.weight !== undefined && wbPkg?.weight !== null ? String(wbPkg.weight) : String(localItem?.weight || '0'),
    weightUnit: String(wbPkg?.weightUnit || 'lbs'),
    originWarehouse: String(wbPkg?.originWarehouse || wbPkg?.origin || 'Miami, Florida'),
    statusLabel: String(wbPkg?.statusLabel || wbPkg?.status || 'Recibido en Bodega Miami'),
    updatedAt:
      String(wbPkg?.updatedAt || wbPkg?.createdAt || timelineArr[0]?.date || new Date().toISOString()),
    images: Array.isArray(wbPkg?.fotos)
      ? (wbPkg.fotos as Array<{ id?: number | string; url: string }>)
      : Array.isArray(wbPkg?.images)
      ? (wbPkg.images as Array<{ id?: number | string; url: string }>)
      : undefined,
  };

  const candidateNames = [
    String(wbPkg?.consignatario || wbPkg?.Consignatario || wbPkg?.consignee || ''),
    String(wbPkg?.clientName || wbPkg?.client_name || ''),
    String(localItem?.client || ''),
  ].filter(Boolean);
  const candidateCode = String(wbPkg?.clientCode || '');

  // 1. Check if it already auto-matches THIS client
  for (const cand of candidateNames) {
    if (matchesClientOwner(session, cand, candidateCode)) {
      return { status: 'mine', trackingUpper, assignedToName: session.name };
    }
  }

  // 2. Check if it already auto-matches ANOTHER registered client (anti-steal protection)
  const otherClients: Array<{ id: string; name: string; email: string; lockerCode: string }> = [];
  for (const c of (directoryClients || []) as Array<{ id?: string; name?: string; email?: string }>) {
    const name = String(c.name || '').trim();
    const email = String(c.email || '').trim().toLowerCase();
    if (!name || name.startsWith('SYSTEM_')) continue;
    if (email && email === session.email.toLowerCase()) continue;
    if (c.id && String(c.id) === session.clientId) continue;
    otherClients.push({ id: String(c.id || ''), name, email, lockerCode: '' });
  }
  for (const acct of Object.values(accountsState.accounts || {}) as PortalClientAccount[]) {
    if (!acct?.email || acct.email.toLowerCase() === session.email.toLowerCase()) continue;
    otherClients.push({
      id: acct.clientId,
      name: acct.name,
      email: acct.email,
      lockerCode: acct.lockerCode,
    });
  }

  for (const other of otherClients) {
    const otherSession: PortalClientSession = {
      clientId: other.id,
      email: other.email,
      name: other.name,
      lockerCode: other.lockerCode,
    };
    for (const cand of candidateNames) {
      if (matchesClientOwner(otherSession, cand, candidateCode)) {
        return { status: 'assigned_other', trackingUpper };
      }
    }
  }

  return { status: 'claimable', trackingUpper, snapshot };
}

export async function GET(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json({ success: false, error: 'Sesión requerida.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tracking = String(searchParams.get('tracking') || '').trim();
    if (!tracking) {
      return NextResponse.json({ success: false, error: 'Número de tracking requerido.' }, { status: 400 });
    }

    const check = await evaluateClaimStatus(tracking, client);
    return NextResponse.json({
      success: true,
      claimStatus: check.status,
      trackingNumber: check.trackingUpper,
    });
  } catch (err) {
    console.error('GET /api/portal/packages/claim error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo verificar el estado de asignación.' },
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

    const body = await request.json().catch(() => ({}));
    const tracking = String(body.trackingNumber || '').trim();
    if (!tracking || tracking.length < 5) {
      return NextResponse.json(
        { success: false, error: 'Número de tracking inválido.' },
        { status: 400 }
      );
    }

    const check = await evaluateClaimStatus(tracking, client);

    if (check.status === 'not_found') {
      return NextResponse.json(
        { success: false, error: 'Este paquete no se encuentra registrado en bodega todavía.' },
        { status: 404 }
      );
    }
    if (check.status === 'assigned_other') {
      return NextResponse.json(
        { success: false, error: 'Este paquete ya pertenece a otro cliente y no puede reasignarse.' },
        { status: 409 }
      );
    }
    if (check.status === 'mine') {
      return NextResponse.json({
        success: true,
        alreadyMine: true,
        message: 'Este paquete ya está asignado a tu cuenta.',
      });
    }

    const ops = await loadPortalOpsState();
    ops.claims = ops.claims || {};
    ops.claims[check.trackingUpper] = {
      trackingNumber: tracking,
      clientId: client.clientId,
      clientEmail: client.email,
      clientName: client.name,
      claimedAtIso: new Date().toISOString(),
      description: check.snapshot?.description,
      weight: check.snapshot?.weight,
      weightUnit: check.snapshot?.weightUnit,
      originWarehouse: check.snapshot?.originWarehouse,
      statusLabel: check.snapshot?.statusLabel,
      updatedAt: check.snapshot?.updatedAt,
      images: check.snapshot?.images,
    };
    await savePortalOpsState(ops);

    return NextResponse.json({
      success: true,
      message: '¡Paquete asignado a tu cuenta! Ya puedes verlo en Mis Paquetes.',
    });
  } catch (err) {
    console.error('POST /api/portal/packages/claim error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo asignar el paquete en este momento.' },
      { status: 500 }
    );
  }
}
