import { NextResponse } from 'next/server';
import { hashPassword, verifyPassword } from '@/lib/password';
import { getPortalClientFromRequest } from '@/lib/portal-auth';
import { loadPortalAccountsState, savePortalAccountsState } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const client = await getPortalClientFromRequest(request);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión requerida.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Completa tu contraseña actual y la nueva contraseña.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, error: 'La nueva contraseña debe tener al menos 8 caracteres.' },
        { status: 400 }
      );
    }

    const state = await loadPortalAccountsState();
    const emailKey = client.email.toLowerCase();
    const account = state.accounts[emailKey];

    if (!account) {
      return NextResponse.json(
        { success: false, error: 'Cuenta no encontrada.' },
        { status: 404 }
      );
    }

    const validCurrent = await verifyPassword(currentPassword, account.passwordHash);
    if (!validCurrent) {
      return NextResponse.json(
        { success: false, error: 'La contraseña actual es incorrecta.' },
        { status: 400 }
      );
    }

    account.passwordHash = await hashPassword(newPassword);
    await savePortalAccountsState(state);

    return NextResponse.json({
      success: true,
      message: 'Tu contraseña se actualizó correctamente.',
    });
  } catch (err) {
    console.error('POST /api/portal/auth/change-password error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo cambiar la contraseña. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
