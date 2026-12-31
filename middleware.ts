import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySignedCookie, AUTH_COOKIE_NAME } from '@/lib/auth';
import { verifyClientSignedCookie, CLIENT_AUTH_COOKIE_NAME } from '@/lib/portal-auth';

// Explicit public API endpoints that do not require admin authentication
const PUBLIC_API_ROUTES = [
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/me',
  '/api/contact',
  '/api/chat',
  '/api/tracking',
  '/api/tracking-public',
  '/api/estado-cuenta',
  '/api/exchange-rate',
  '/api/daily-deals',
  '/api/invoices/reminders',
  '/api/cron/portal-notifications',
  '/api/portal/auth',
  '/api/pruebaweb/auth',
];

const PUBLIC_PORTAL_PAGES = [
  '/portal/login',
  '/portal/registro',
  '/portal/activar',
  '/portal/recuperar',
  '/portal/restablecer',
];

function isPublicApiRoute(pathname: string): boolean {
  return PUBLIC_API_ROUTES.some(route => pathname === route || pathname.startsWith(route + '/'));
}

function isPublicPortalPage(pathname: string): boolean {
  return PUBLIC_PORTAL_PAGES.some(route => pathname === route || pathname.startsWith(route + '/'));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = (request.headers.get('host') || '').toLowerCase().split(':')[0];

  // Subdominio de pruebas: pruebaweb.jrscargocr.com / prubaweb.jrscargocr.com -> /pruebaweb
  if (
    (host === 'pruebaweb.jrscargocr.com' || host === 'prubaweb.jrscargocr.com') &&
    pathname === '/'
  ) {
    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = '/pruebaweb';
    return NextResponse.rewrite(rewriteUrl);
  }

  // Permitir imágenes OpenGraph / Twitter para vistas previas en WhatsApp y redes
  if (
    pathname.startsWith('/portal/opengraph-image') ||
    pathname.startsWith('/portal/twitter-image') ||
    pathname.startsWith('/admin/opengraph-image') ||
    pathname.startsWith('/admin/twitter-image')
  ) {
    return NextResponse.next();
  }

  // 1. Protect Client Portal Pages (/portal/* except login/activar/recuperar/restablecer)
  if (pathname.startsWith('/portal') && !isPublicPortalPage(pathname)) {
    const clientCookie = request.cookies.get(CLIENT_AUTH_COOKIE_NAME);
    const client = await verifyClientSignedCookie(clientCookie?.value);

    if (!client) {
      const loginUrl = new URL('/portal/login', request.url);
      if (clientCookie) {
        loginUrl.searchParams.set('inactive', '1');
      }
      const response = NextResponse.redirect(loginUrl);
      if (clientCookie) {
        response.cookies.delete(CLIENT_AUTH_COOKIE_NAME);
      }
      return response;
    }
    return NextResponse.next();
  }

  // 2. Protect Client Portal API Routes (/api/portal/* except /api/portal/auth/*)
  if (pathname.startsWith('/api/portal') && !pathname.startsWith('/api/portal/auth')) {
    const clientCookie = request.cookies.get(CLIENT_AUTH_COOKIE_NAME);
    const client = await verifyClientSignedCookie(clientCookie?.value);
    if (!client) {
      return NextResponse.json(
        { success: false, error: 'Sesión de cliente requerida.' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  const authCookie = request.cookies.get(AUTH_COOKIE_NAME);

  // 3. Protect Admin Pages (/admin/* except /admin/login)
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) {
    const user = await verifySignedCookie(authCookie?.value);

    if (!user) {
      const loginUrl = new URL('/admin/login', request.url);
      if (authCookie) {
        loginUrl.searchParams.set('inactive', '1');
      }
      const response = NextResponse.redirect(loginUrl);
      if (authCookie) {
        response.cookies.delete(AUTH_COOKIE_NAME);
      }
      return response;
    }
  }

  // 4. Protect Admin API Routes (Default Deny for /api/*)
  if (pathname.startsWith('/api') && !isPublicApiRoute(pathname)) {
    const user = await verifySignedCookie(authCookie?.value);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Acceso no autorizado. Sesión requerida.' },
        { status: 401 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/portal/:path*',
    '/admin/:path*',
    '/api/:path*',
  ],
};
