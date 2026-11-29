import { NextResponse } from 'next/server';
import { getPortalClientFromRequest } from '@/lib/portal-auth';
import { getClientOwnedPackages } from '@/lib/portal-data';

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

    const { packages, apiWarning } = await getClientOwnedPackages(client);

    const summary = {
      total: packages.length,
      bodega_origen: packages.filter(p => p.statusKey === 'bodega_origen').length,
      en_transito: packages.filter(p => p.statusKey === 'en_transito').length,
      disponible: packages.filter(p => p.statusKey === 'disponible').length,
      entregado: packages.filter(p => p.statusKey === 'entregado').length,
    };

    return NextResponse.json({
      success: true,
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
