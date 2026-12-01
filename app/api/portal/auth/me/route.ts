import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  CLIENT_AUTH_COOKIE_NAME,
  createClientSignedCookie,
  isPortalAdminSession,
  verifyClientSignedCookie,
} from '@/lib/portal-auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cookieStore = cookies();
    const authCookie = cookieStore.get(CLIENT_AUTH_COOKIE_NAME);
    if (!authCookie?.value) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    const client = await verifyClientSignedCookie(authCookie.value);
    if (!client) {
      const res = NextResponse.json({ authenticated: false, reason: 'inactive' }, { status: 401 });
      res.cookies.delete(CLIENT_AUTH_COOKIE_NAME);
      return res;
    }
    const resolvedRole = isPortalAdminSession(client) ? 'admin' : 'client';
    return NextResponse.json(
      { authenticated: true, client: { ...client, role: resolvedRole } },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}

export async function POST() {
  try {
    const cookieStore = cookies();
    const authCookie = cookieStore.get(CLIENT_AUTH_COOKIE_NAME);
    if (!authCookie?.value) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    const client = await verifyClientSignedCookie(authCookie.value);
    if (!client) {
      const res = NextResponse.json({ authenticated: false, reason: 'inactive' }, { status: 401 });
      res.cookies.delete(CLIENT_AUTH_COOKIE_NAME);
      return res;
    }
    const fresh = await createClientSignedCookie({
      clientId: client.clientId,
      email: client.email,
      name: client.name,
      lockerCode: client.lockerCode,
      role: isPortalAdminSession(client) ? 'admin' : 'client',
    });
    const res = NextResponse.json({ authenticated: true, refreshed: true }, { status: 200 });
    res.cookies.set({
      name: fresh.name,
      value: fresh.value,
      httpOnly: fresh.options.httpOnly,
      secure: fresh.options.secure,
      path: fresh.options.path,
      maxAge: fresh.options.maxAge,
      sameSite: fresh.options.sameSite,
    });
    return res;
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
}
