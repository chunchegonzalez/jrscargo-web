import { NextResponse } from 'next/server';
import { generateSecureTokenHex, sha256Hex } from '@/lib/portal-auth';
import {
  findClientInDirectory,
  loadPortalAccountsState,
  savePortalAccountsState,
  sendPortalAuthEmail,
} from '@/lib/portal-data';
import { isRateLimited, recordFailedAttempt } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const identifier = String(body.identifier || body.email || '').trim();
    const purpose: 'activate' | 'reset' = body.purpose === 'reset' ? 'reset' : 'activate';

    if (!identifier) {
      return NextResponse.json(
        { success: false, error: 'Ingresa tu correo registrado o código de casillero (ej. JRS-1001).' },
        { status: 400 }
      );
    }

    const realIp = request.headers.get('x-real-ip');
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = realIp || (forwarded ? forwarded.split(',')[0].trim() : 'unknown');
    const rateKey = `portal-activate:${ip}:${identifier.toLowerCase()}`;

    const rateCheck = isRateLimited(rateKey);
    if (rateCheck.limited) {
      return NextResponse.json(
        {
          success: false,
          error: `Has enviado demasiadas solicitudes. Intenta nuevamente en ${rateCheck.retryAfterSeconds} segundos.`,
        },
        { status: 429 }
      );
    }
    recordFailedAttempt(rateKey);

    // Respuesta genérica para no revelar públicamente qué correos existen
    const genericOkResponse = NextResponse.json({
      success: true,
      message:
        'Si el correo o casillero corresponde a un cliente registrado de JRS Cargo, te enviamos un enlace seguro (válido por 30 minutos). Revisa tu bandeja de entrada o correo no deseado.',
    });

    const client = await findClientInDirectory(identifier);
    if (!client || !client.email) {
      if (purpose === 'activate') {
        return NextResponse.json(
          {
            success: false,
            notFound: true,
            error:
              'No reconocemos este correo como cliente registrado de JRS Cargo. Por favor crea tu cuenta con usuario y contraseña.',
          },
          { status: 404 }
        );
      }
      return genericOkResponse;
    }

    const rawToken = generateSecureTokenHex(32);
    const tokenHash = await sha256Hex(rawToken);
    const now = Date.now();
    const expiresAtMs = now + 30 * 60 * 1000; // 30 minutos

    const state = await loadPortalAccountsState();
    const remainingTokens = (state.tokens || []).filter(
      t => t.email !== client.email && t.expiresAtMs > now
    );

    remainingTokens.push({
      tokenHash,
      clientId: client.id,
      email: client.email,
      name: client.name,
      lockerCode: client.lockerCode,
      purpose,
      expiresAtMs,
      createdAtIso: new Date(now).toISOString(),
    });

    await savePortalAccountsState({
      ...state,
      tokens: remainingTokens,
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || 'https://www.jrscargocr.com';
    const resetUrl = `${appUrl}/portal/restablecer?token=${encodeURIComponent(rawToken)}`;

    await sendPortalAuthEmail({
      to: client.email,
      clientName: client.name,
      purpose,
      resetUrl,
    });

    if (purpose === 'activate') {
      return NextResponse.json({
        success: true,
        message:
          '¡Cliente verificado! Te enviamos un enlace seguro a tu correo registrado (válido por 30 minutos) para que crees tu contraseña e ingreses al portal.',
      });
    }

    return genericOkResponse;
  } catch (err) {
    console.error('POST /api/portal/auth/activate error:', err);
    return NextResponse.json(
      {
        success: false,
        error:
          'No pudimos enviar el correo en este momento. Verifica tu conexión o contáctanos por WhatsApp (+506 7260-1238).',
      },
      { status: 500 }
    );
  }
}
