import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifySignedCookie, createSignedCookie, AUTH_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Verificación de sesión (solo lectura: NO extiende el vencimiento por inactividad)
export async function GET() {
  try {
    const cookieStore = cookies();
    const authCookie = cookieStore.get(AUTH_COOKIE_NAME);

    if (!authCookie || !authCookie.value) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const user = await verifySignedCookie(authCookie.value);

    if (!user) {
      const response = NextResponse.json({ authenticated: false, reason: 'inactive' }, { status: 401 });
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }

    return NextResponse.json({ authenticated: true, user }, { status: 200 });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}

// Heartbeat explícito de actividad real del usuario: renueva la ventana de 6 horas
export async function POST() {
  try {
    const cookieStore = cookies();
    const authCookie = cookieStore.get(AUTH_COOKIE_NAME);

    if (!authCookie || !authCookie.value) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const user = await verifySignedCookie(authCookie.value);
    if (!user) {
      const response = NextResponse.json({ authenticated: false, reason: 'inactive' }, { status: 401 });
      response.cookies.delete(AUTH_COOKIE_NAME);
      return response;
    }

    const freshCookie = await createSignedCookie({ username: user.username, role: user.role });
    const response = NextResponse.json({ authenticated: true, refreshed: true }, { status: 200 });
    response.cookies.set({
      name: freshCookie.name,
      value: freshCookie.value,
      httpOnly: freshCookie.options.httpOnly as boolean,
      secure: freshCookie.options.secure as boolean,
      path: freshCookie.options.path as string,
      maxAge: freshCookie.options.maxAge as number,
      sameSite: freshCookie.options.sameSite as 'lax',
    });

    return response;
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
