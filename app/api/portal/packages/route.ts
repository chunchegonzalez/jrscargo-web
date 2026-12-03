import { NextResponse } from 'next/server';
import { getPortalClientFromRequest, isPortalAdminSession } from '@/lib/portal-auth';
import { getAllPortalPackagesForAdmin, getClientOwnedPackages } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión de cliente requerida.' },
        { status: 401 }
      );
    }

    const forceRefresh = new URL(request.url).searchParams.get('refresh') === '1';
    const isAdmin = isPortalAdminSession(client);
    const { packages, apiWarning } = isAdmin
      ? await getAllPortalPackagesForAdmin({ forceRefresh })
      : await getClientOwnedPackages(client, { forceRefresh });

    const summary = {
      total: packages.length,
      bodega_origen: packages.filter(p => p.statusKey === 'bodega_origen').length,
      en_transito: packages.filter(p => p.statusKey === 'en_transito').length,
      disponible: packages.filter(p => p.statusKey === 'disponible').length,
      entregado: packages.filter(p => p.statusKey === 'entregado').length,
      aereo: packages.filter(p => p.serviceType === 'Aéreo').length,
      maritimo: packages.filter(p => p.serviceType === 'Marítimo').length,
    };

    return NextResponse.json({
      success: true,
      isAdmin,
      summary,
      packages,
      apiWarning,
    });
  } catch (err) {
    console.error('GET /api/portal/packages error:', err);
    return NextResponse.json(
      { success: false, error: 'No fue posible consultar tus paquetes en este momento.' },
      { status: 500 }
    );
  }
}
