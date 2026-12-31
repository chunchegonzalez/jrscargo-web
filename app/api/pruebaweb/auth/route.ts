import { NextRequest, NextResponse } from 'next/server';
import {
  PRUEBAWEB_COOKIE_NAME,
  createPruebaWebCookie,
  validatePruebaWebPassword,
} from '@/lib/pruebaweb-auth';

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { password?: string };
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!validatePruebaWebPassword(password)) {
      return NextResponse.json(
        { success: false, error: 'Contraseña incorrecta.' },
        { status: 401 }
      );
    }

    const cookie = await createPruebaWebCookie();
    const response = NextResponse.json({ success: true });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Solicitud inválida.' },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(PRUEBAWEB_COOKIE_NAME);
  return response;
}
