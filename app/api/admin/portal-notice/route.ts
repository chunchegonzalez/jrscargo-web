import { NextResponse } from 'next/server';
import { loadPortalOpsState, savePortalOpsState } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ops = await loadPortalOpsState();
    const enabled = ops.adminSettings?.christmasPackageNoticeEnabled !== false;
    return NextResponse.json({ success: true, enabled });
  } catch (err) {
    console.error('GET /api/admin/portal-notice error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo consultar el estado del aviso.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const enabled = Boolean(body?.enabled);
    const ops = await loadPortalOpsState();
    ops.adminSettings = {
      ...(ops.adminSettings || {}),
      christmasPackageNoticeEnabled: enabled,
    };
    await savePortalOpsState(ops);
    return NextResponse.json({
      success: true,
      enabled,
      message: enabled
        ? 'Aviso navideño de registro de paquetes activado en el portal de clientes.'
        : 'Aviso navideño de registro de paquetes desactivado.',
    });
  } catch (err) {
    console.error('POST /api/admin/portal-notice error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo actualizar el estado del aviso.' },
      { status: 500 }
    );
  }
}
