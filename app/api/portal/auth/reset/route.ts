import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/password';
import { createClientSignedCookie, sha256Hex } from '@/lib/portal-auth';
import { loadPortalAccountsState, savePortalAccountsState } from '@/lib/portal-data';
import { isRateLimited, recordFailedAttempt, resetAttempts } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
    const rateKey = `portal-reset:${ip}`;
    const rateCheck = isRateLimited(rateKey);
    if (rateCheck.limited) {
      return NextResponse.json(
        {
          success: false,
          error: `Demasiados intentos. Espera ${Math.ceil(rateCheck.retryAfterSeconds / 60)} minutos.`,
        },
        { status: 429 }
      );
    }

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
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        {
          success: false,
          error: 'Este enlace ha expirado o ya fue utilizado. Solicita uno nuevo.',
        },
        { status: 400 }
      );
    }

    resetAttempts(rateKey);
    const passwordHash = await hashPassword(password);
    const emailKey = tokenRecord.email.toLowerCase();
    const nowIso = new Date().toISOString();
    const existingAccount = state.accounts[emailKey];

    const nextAccounts = {
      ...state.accounts,
      [emailKey]: {
        clientId: existingAccount?.clientId || tokenRecord.clientId,
        email: emailKey,
        name: existingAccount?.name || tokenRecord.name,
        phone: existingAccount?.phone,
        lockerCode: existingAccount?.lockerCode || tokenRecord.lockerCode,
        role: existingAccount?.role || 'client',
        passwordHash,
        activatedAtIso: existingAccount?.activatedAtIso || nowIso,
        lastLoginAtIso: nowIso,
        notifications: existingAccount?.notifications,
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
