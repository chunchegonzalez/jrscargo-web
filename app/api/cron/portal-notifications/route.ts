import { NextResponse } from 'next/server';
import { runAutomaticPortalNotifications } from '@/lib/portal-data';
import { verifySignedCookie } from '@/lib/auth';
import { getPortalClientFromRequest, isPortalAdminSession } from '@/lib/portal-auth';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function isAuthorizedCronOrAdmin(request: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET || process.env.AUTH_SECRET || '';
  const authHeader = request.headers.get('authorization') || '';
  const { searchParams } = new URL(request.url);
  const querySecret = searchParams.get('secret') || '';

  if (cronSecret && (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret)) {
    return true;
  }

  // Vercel Cron header when CRON_SECRET is not configured in env
  if (!process.env.CRON_SECRET && request.headers.get('x-vercel-cron') === '1') {
    return true;
  }

  const portalClient = await getPortalClientFromRequest(request);
  if (portalClient && isPortalAdminSession(portalClient)) {
    return true;
  }

  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)jrs_admin_auth=([^;]*)/);
  if (match) {
    const adminUser = await verifySignedCookie(decodeURIComponent(match[1]));
    if (adminUser) return true;
  }

  return false;
}

export async function GET(request: Request) {
  try {
    const allowed = await isAuthorizedCronOrAdmin(request);
    if (!allowed) {
      return NextResponse.json({ success: false, error: 'No autorizado.' }, { status: 401 });
    }

    const result = await runAutomaticPortalNotifications({ maxGroups: 60 });
    return NextResponse.json({
      success: true,
      ...result,
      ranAtIso: new Date().toISOString(),
    });
  } catch (err) {
    console.error('GET /api/cron/portal-notifications error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Error ejecutando notificaciones automáticas.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
