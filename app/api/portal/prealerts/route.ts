import { NextResponse } from 'next/server';
import { getPortalClientFromRequest, isPortalAdminSession, PortalPrealert } from '@/lib/portal-auth';
import {
  createWorldboxAirPrealertFromPortal,
  getAllPortalPackagesForAdmin,
  loadPortalOpsState,
  loadPortalPrealerts,
  savePortalPrealerts,
  sendPrealertAdminNotificationEmail,
  syncPrealertsWithWorldboxTracking,
} from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

function isAdminSession(client: { role?: 'client' | 'admin'; email: string }): boolean {
  return isPortalAdminSession(client);
}

export async function GET(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión de cliente requerida.' },
        { status: 401 }
      );
    }

    const [all, pkgData, opsState] = await Promise.all([
      loadPortalPrealerts(),
      getAllPortalPackagesForAdmin().catch(() => ({ packages: [], receptions: [] })),
      loadPortalOpsState().catch(() => ({ retentions: [], manifests: [], claims: {} })),
    ]);

    const arrivalByTracking = new Map<string, string>();
    for (const pkg of [...(pkgData.packages || []), ...(pkgData.receptions || [])]) {
      const trk = (pkg.trackingNumber || '').trim().toUpperCase();
      if (!trk || arrivalByTracking.has(trk)) continue;
      const dt = pkg.processedAt || pkg.updatedAt || '';
      if (dt) arrivalByTracking.set(trk, dt);
    }

    const isAdmin = isAdminSession(client);
    const targetForSync = isAdmin
      ? all.slice(0, 20)
      : all.filter(
          p => p.clientId === client.clientId || p.clientEmail.toLowerCase() === client.email.toLowerCase()
        );
    const syncRes = await syncPrealertsWithWorldboxTracking(
      targetForSync,
      opsState,
      undefined,
      undefined,
      6
    ).catch(() => ({ assignedCount: 0, arrivalByTracking: new Map<string, string>() }));

    for (const [trk, dt] of Array.from(syncRes.arrivalByTracking.entries())) {
      if (!arrivalByTracking.has(trk)) arrivalByTracking.set(trk, dt);
    }

    const enriched = all.map(p => {
      if (p.warehouseReceivedAtIso) return p;
      const foundDate = arrivalByTracking.get((p.trackingNumber || '').trim().toUpperCase());
      return foundDate ? { ...p, warehouseReceivedAtIso: foundDate } : p;
    });

    const list = isAdmin
      ? enriched
      : enriched.filter(
          p => p.clientId === client.clientId || p.clientEmail.toLowerCase() === client.email.toLowerCase()
        );

    return NextResponse.json({ success: true, prealerts: list, isAdmin });
  } catch (err) {
    console.error('GET /api/portal/prealerts error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudieron cargar tus prealertas.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión de cliente requerida.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const trackingNumber = String(body.trackingNumber || '').trim();
    const storeName = String(body.storeName || '').trim();
    const description = String(body.description || '').trim();
    const declaredValueUsd = Number(body.declaredValueUsd) || 0;
    const estimatedWeightLbs = Number(body.estimatedWeightLbs) || 0;
    const warehouse: 'Miami' | 'Madrid' | 'China' =
      body.warehouse === 'Madrid' || body.warehouse === 'China' ? body.warehouse : 'Miami';
    const serviceType: 'Aéreo' | 'Marítimo' =
      body.serviceType === 'Marítimo' ? 'Marítimo' : 'Aéreo';
    const rawExpectedArrival =
      typeof body.expectedArrivalDate === 'string' ? body.expectedArrivalDate.trim() : '';
    const expectedArrivalDate = /^\d{4}-\d{2}-\d{2}$/.test(rawExpectedArrival)
      ? rawExpectedArrival
      : undefined;
    const otherConsigneeRaw =
      typeof body.otherConsignee === 'string' ? body.otherConsignee.trim().slice(0, 120) : '';
    const otherConsignee = otherConsigneeRaw || undefined;
    const holdPackage = Boolean(body.holdPackage);

    if (!trackingNumber || trackingNumber.length < 5) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un número de tracking válido (mínimo 5 caracteres).' },
        { status: 400 }
      );
    }
    if (!storeName || !description) {
      return NextResponse.json(
        { success: false, error: 'Completa la tienda/proveedor y la descripción del contenido.' },
        { status: 400 }
      );
    }
    if (declaredValueUsd <= 0) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un valor declarado mayor a $0.' },
        { status: 400 }
      );
    }

    const invoiceFileName =
      typeof body.invoiceFileName === 'string' ? body.invoiceFileName.trim().slice(0, 140) : undefined;
    const invoiceFileData =
      typeof body.invoiceFileData === 'string' && body.invoiceFileData.length <= 450_000
        ? body.invoiceFileData
        : undefined;

    const all = await loadPortalPrealerts();
    const newPrealert: PortalPrealert = {
      id: `pre-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      clientId: client.clientId,
      clientEmail: client.email,
      clientName: client.name,
      lockerCode: client.lockerCode,
      trackingNumber,
      storeName,
      description,
      declaredValueUsd: Math.round(declaredValueUsd * 100) / 100,
      estimatedWeightLbs: Math.round(estimatedWeightLbs * 100) / 100,
      warehouse,
      serviceType,
      expectedArrivalDate,
      otherConsignee,
      holdPackage,
      invoiceFileName,
      invoiceFileData,
      status: 'Registrada',
      createdAtIso: new Date().toISOString(),
    };

    // Si es prealerta Aérea, crearla automáticamente en Worldbox
    if (newPrealert.serviceType === 'Aéreo') {
      const wbRes = await createWorldboxAirPrealertFromPortal(newPrealert).catch(() => ({
        synced: false,
        note: 'Error al sincronizar con Worldbox',
      }));
      newPrealert.worldboxSynced = wbRes.synced;
      if (wbRes.note && !wbRes.synced) {
        newPrealert.worldboxSyncNote = wbRes.note;
      }
    }

    const next = [newPrealert, ...all];
    await savePortalPrealerts(next);

    // Si el tracking ya aparece en Worldbox (/packages o /tracking/<trk>), asignarlo de inmediato a Mis Paquetes del cliente
    const opsState = await loadPortalOpsState().catch(() => ({ retentions: [], manifests: [], claims: {} }));
    void syncPrealertsWithWorldboxTracking([newPrealert], opsState, undefined, undefined, 1).catch(() => {});

    // Notificar por correo al administrador sobre la nueva prealerta del cliente
    await sendPrealertAdminNotificationEmail(newPrealert).catch(err =>
      console.error('Prealert admin notification email error:', err)
    );

    const mine = next.filter(
      p => p.clientId === client.clientId || p.clientEmail.toLowerCase() === client.email.toLowerCase()
    );

    return NextResponse.json({ success: true, prealert: newPrealert, prealerts: mine }, { status: 201 });
  } catch (err) {
    console.error('POST /api/portal/prealerts error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo registrar la prealerta.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión de cliente requerida.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, error: 'ID de prealerta requerido.' }, { status: 400 });
    }

    const all = await loadPortalPrealerts();
    const target = all.find(p => p.id === id);
    const isAdmin = isAdminSession(client);
    if (
      !target ||
      (!isAdmin &&
        target.clientId !== client.clientId &&
        target.clientEmail.toLowerCase() !== client.email.toLowerCase())
    ) {
      return NextResponse.json({ success: false, error: 'Prealerta no encontrada.' }, { status: 404 });
    }

    const next = all.filter(p => p.id !== id);
    await savePortalPrealerts(next);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/portal/prealerts error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo eliminar la prealerta.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión requerida.' },
        { status: 401 }
      );
    }
    if (!isAdminSession(client)) {
      return NextResponse.json(
        { success: false, error: 'Solo administradores pueden actualizar el estado de prealertas.' },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const id = String(body.id || '').trim();
    const action = String(body.action || '').trim();

    if (action === 'sync_worldbox') {
      if (!id) {
        return NextResponse.json({ success: false, error: 'ID de prealerta requerido.' }, { status: 400 });
      }
      const all = await loadPortalPrealerts();
      const idx = all.findIndex(p => p.id === id);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Prealerta no encontrada.' }, { status: 404 });
      }
      const target = all[idx];
      if ((target.serviceType || 'Aéreo') !== 'Aéreo') {
        return NextResponse.json(
          { success: false, error: 'Solo las prealertas aéreas se envían automáticamente a Worldbox.' },
          { status: 400 }
        );
      }

      const wbRes = await createWorldboxAirPrealertFromPortal(target).catch(() => ({
        synced: false,
        note: 'Error de conexión con Worldbox.',
      }));

      all[idx] = {
        ...target,
        worldboxSynced: wbRes.synced,
        worldboxSyncNote: wbRes.synced ? undefined : wbRes.note || 'No se pudo crear en Worldbox.',
      };
      await savePortalPrealerts(all);

      return NextResponse.json({
        success: true,
        synced: wbRes.synced,
        note: wbRes.note,
        prealert: all[idx],
        prealerts: all,
      });
    }

    const status = body.status as PortalPrealert['status'];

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

    return NextResponse.json({ success: true, prealert: all[idx], prealerts: all });
  } catch (err) {
    console.error('PATCH /api/portal/prealerts error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo actualizar la prealerta.' },
      { status: 500 }
    );
  }
}
