import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/password';
import { createClientSignedCookie, sha256Hex } from '@/lib/portal-auth';
import { loadPortalAccountsState, savePortalAccountsState } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const rawToken = String(body.token || '').trim();
    const password = String(body.password || '');

    if (!rawToken) {
      return NextResponse.json(
        { success: false, error: 'El enlace de activación no es válido.' },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'La contraseña debe tener al menos 8 caracteres.' },
        { status: 400 }
      );
    }

    const tokenHash = await sha256Hex(rawToken);
    const state = await loadPortalAccountsState();
    const now = Date.now();
    const tokenRecord = (state.tokens || []).find(
      t => t.tokenHash === tokenHash && t.expiresAtMs > now
    );

    if (!tokenRecord) {
      return NextResponse.json(
        {
          success: false,
          error: 'Este enlace ha expirado o ya fue utilizado. Solicita uno nuevo.',
        },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const emailKey = tokenRecord.email.toLowerCase();
    const nowIso = new Date().toISOString();

    const nextAccounts = {
      ...state.accounts,
      [emailKey]: {
        clientId: tokenRecord.clientId,
        email: emailKey,
        name: tokenRecord.name,
        lockerCode: tokenRecord.lockerCode,
        passwordHash,
        activatedAtIso: state.accounts[emailKey]?.activatedAtIso || nowIso,
        lastLoginAtIso: nowIso,
      },
    };

    // Consumir token (un solo uso)
    const nextTokens = (state.tokens || []).filter(
      t => t.tokenHash !== tokenHash && t.expiresAtMs > now
    );

    await savePortalAccountsState({
      accounts: nextAccounts,
      tokens: nextTokens,
    });

    const cookie = await createClientSignedCookie({
      clientId: tokenRecord.clientId,
      email: emailKey,
      name: tokenRecord.name,
      lockerCode: tokenRecord.lockerCode,
    });

    const response = NextResponse.json({
      success: true,
      client: {
        clientId: tokenRecord.clientId,
        email: emailKey,
        name: tokenRecord.name,
        lockerCode: tokenRecord.lockerCode,
      },
    });

    response.cookies.set({
      name: cookie.name,
      value: cookie.value,
      httpOnly: cookie.options.httpOnly,
      secure: cookie.options.secure,
      path: cookie.options.path,
      maxAge: cookie.options.maxAge,
      sameSite: cookie.options.sameSite,
    });

    return response;
  } catch (err) {
    console.error('POST /api/portal/auth/reset error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo actualizar la contraseña. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
