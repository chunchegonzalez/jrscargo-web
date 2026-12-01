import { NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/password';
import { createClientSignedCookie, isPortalAdminEmail } from '@/lib/portal-auth';
import { loadPortalAccountsState, savePortalAccountsState } from '@/lib/portal-data';
import { isRateLimited, recordFailedAttempt, resetAttempts } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return NextResponse.json(
        { success: false, error: 'Correo electrónico y contraseña requeridos.' },
        { status: 400 }
      );
    }

    const realIp = request.headers.get('x-real-ip');
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = realIp || (forwarded ? forwarded.split(',')[0].trim() : 'unknown');
    const rateKey = `portal:${ip}:${cleanEmail}`;

    const rateCheck = isRateLimited(rateKey);
    if (rateCheck.limited) {
      return NextResponse.json(
        {
          success: false,
          error: `Demasiados intentos fallidos. Intenta de nuevo en ${rateCheck.retryAfterSeconds} segundos.`,
        },
        { status: 429 }
      );
    }

    const state = await loadPortalAccountsState();
    const account = state.accounts[cleanEmail];

    if (!account) {
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        {
          success: false,
          error:
            'Credenciales incorrectas o cuenta aún no activada. Si ya eres cliente de JRS Cargo, activa tu acceso en «Activar mi cuenta».',
        },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(String(password), account.passwordHash);
    if (!valid) {
      recordFailedAttempt(rateKey);
      return NextResponse.json(
        { success: false, error: 'Correo electrónico o contraseña incorrectos.' },
        { status: 401 }
      );
    }

    resetAttempts(rateKey);

    // Update last login timestamp
    try {
      account.lastLoginAtIso = new Date().toISOString();
      await savePortalAccountsState(state);
    } catch {
      // Non-critical
    }

    const resolvedRole =
      account.role === 'admin' || isPortalAdminEmail(account.email) ? 'admin' : 'client';

    const cookie = await createClientSignedCookie({
      clientId: account.clientId,
      email: account.email,
      name: account.name,
      lockerCode: account.lockerCode,
      role: resolvedRole,
    });

    const response = NextResponse.json(
      {
        success: true,
        client: {
          clientId: account.clientId,
          email: account.email,
          name: account.name,
          lockerCode: account.lockerCode,
          role: resolvedRole,
        },
      },
      { status: 200 }
    );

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
    console.error('POST /api/portal/auth/login error:', err);
    return NextResponse.json(
      { success: false, error: 'No se pudo procesar el inicio de sesión. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
