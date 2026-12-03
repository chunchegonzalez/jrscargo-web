import { NextResponse } from 'next/server';
import { hashPassword } from '@/lib/password';
import { createClientSignedCookie } from '@/lib/portal-auth';
import {
  findClientInDirectory,
  loadPortalAccountsState,
  recordPortalRegistrationEvent,
  savePortalAccountsState,
} from '@/lib/portal-data';
import { getHeaders } from '@/lib/supabase';
import { formatClientAddress } from '@/lib/billing';
import { isRateLimited, recordFailedAttempt } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));

    const idNumber = String(body.idNumber || '').trim();
    const idType = String(body.idType || '').trim();
    const firstName = String(body.firstName || '').trim();
    const lastName = String(body.lastName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const confirmEmail = String(body.confirmEmail || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const confirmPassword = String(body.confirmPassword || '');
    const province = String(body.province || '').trim();
    const canton = String(body.canton || '').trim();
    const district = String(body.district || '').trim();
    const exactAddress = String(body.exactAddress || '').trim();
    const acceptedTerms = Boolean(body.acceptedTerms);

    if (!idNumber || !idType || !firstName || !lastName) {
      return NextResponse.json(
        { success: false, error: 'Completa tu identificación, nombre y apellidos.' },
        { status: 400 }
      );
    }
    if (!email || !email.includes('@') || !email.includes('.')) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un correo electrónico válido.' },
        { status: 400 }
      );
    }
    if (email !== confirmEmail) {
      return NextResponse.json(
        { success: false, error: 'Los correos electrónicos no coinciden.' },
        { status: 400 }
      );
    }
    if (!phone || phone.replace(/\D/g, '').length < 7) {
      return NextResponse.json(
        { success: false, error: 'Ingresa un número de teléfono móvil válido.' },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: 'La contraseña debe tener al menos 8 caracteres.' },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: 'Las contraseñas no coinciden.' },
        { status: 400 }
      );
    }
    if (!province || !canton || !district || !exactAddress) {
      return NextResponse.json(
        { success: false, error: 'Completa tu provincia, cantón, distrito y dirección exacta.' },
        { status: 400 }
      );
    }
    if (!acceptedTerms) {
      return NextResponse.json(
        {
          success: false,
          error: 'Debes aceptar las Condiciones de Servicio, Términos y Condiciones y Política de Privacidad.',
        },
        { status: 400 }
      );
    }

    const realIp = request.headers.get('x-real-ip');
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = realIp || (forwarded ? forwarded.split(',')[0].trim() : 'unknown');
    const rateKey = `portal-register:${ip}`;
    const rateCheck = isRateLimited(rateKey);
    if (rateCheck.limited) {
      return NextResponse.json(
        {
          success: false,
          error: `Demasiados intentos de registro. Intenta nuevamente en ${rateCheck.retryAfterSeconds} segundos.`,
        },
        { status: 429 }
      );
    }
    recordFailedAttempt(rateKey);

    const state = await loadPortalAccountsState();
    if (state.accounts[email]) {
      return NextResponse.json(
        {
          success: false,
          error: 'Ya existe una cuenta registrada con este correo. Inicia sesión o recupera tu contraseña.',
        },
        { status: 409 }
      );
    }

    const fullName = `${firstName} ${lastName}`.replace(/\s+/g, ' ').trim();
    const formattedAddress = `${province}, ${canton}, ${district} — ${exactAddress}`;
    const serializedAddress = formatClientAddress({
      address: formattedAddress,
      cedula: `${idType}: ${idNumber}`,
      discount_percent: 0,
    });

    // Verificar si el cliente ya existe en Supabase clients o crearlo
    let clientId = '';
    const existingClient = await findClientInDirectory(email);
    if (existingClient?.id) {
      clientId = existingClient.id;
    } else {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
      const createRes = await fetch(`${url}/rest/v1/clients`, {
        method: 'POST',
        headers: {
          ...getHeaders(),
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          name: fullName,
          email,
          phone,
          address: serializedAddress,
        }),
      });

      if (!createRes.ok) {
        console.error('Supabase create client failed:', createRes.status, await createRes.text());
        return NextResponse.json(
          { success: false, error: 'No se pudo registrar tu cuenta en este momento. Intenta nuevamente.' },
          { status: 500 }
        );
      }

      const createdRows = await createRes.json().catch(() => []);
      clientId = String(createdRows?.[0]?.id || `cli-${Date.now()}`);
    }

    const lockerCode = `JRS CARGO ${fullName}`;
    const passwordHash = await hashPassword(password);
    const nowIso = new Date().toISOString();

    state.accounts[email] = {
      clientId,
      email,
      name: fullName,
      phone,
      lockerCode,
      passwordHash,
      activatedAtIso: nowIso,
      lastLoginAtIso: nowIso,
    };

    await savePortalAccountsState(state);

    // Registrar evento de nuevo registro en Portal Admin (sin bloquear al cliente)
    void recordPortalRegistrationEvent({
      clientId,
      name: fullName,
      email,
      phone,
      lockerCode,
      source: 'register',
    }).catch(() => {});

    const cookie = await createClientSignedCookie({
      clientId,
      email,
      name: fullName,
      lockerCode,
    });

    const response = NextResponse.json(
      {
        success: true,
        client: {
          clientId,
          email,
          name: fullName,
          lockerCode,
        },
      },
      { status: 201 }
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
    console.error('POST /api/portal/auth/register error:', err);
    return NextResponse.json(
      { success: false, error: 'Error al procesar el registro. Intenta nuevamente.' },
      { status: 500 }
    );
  }
}
