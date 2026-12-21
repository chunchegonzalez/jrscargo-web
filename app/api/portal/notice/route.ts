import { NextResponse } from 'next/server';
import {
  CHRISTMAS_NOTICE_EXPIRES_AT_ISO,
  isChristmasNoticeExpired,
} from '@/lib/portal-auth';
import { loadPortalOpsState } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const expired = isChristmasNoticeExpired();
    if (expired) {
      return NextResponse.json({
        success: true,
        enabled: false,
        expired: true,
        expiresAtIso: CHRISTMAS_NOTICE_EXPIRES_AT_ISO,
      });
    }
    const ops = await loadPortalOpsState();
    const enabled = ops.adminSettings?.christmasPackageNoticeEnabled !== false;
    return NextResponse.json({
      success: true,
      enabled,
      expired: false,
      expiresAtIso: CHRISTMAS_NOTICE_EXPIRES_AT_ISO,
    });
  } catch (err) {
    console.error('GET /api/portal/notice error:', err);
    const expired = isChristmasNoticeExpired();
    return NextResponse.json({
      success: true,
      enabled: !expired,
      expired,
      expiresAtIso: CHRISTMAS_NOTICE_EXPIRES_AT_ISO,
    });
  }
}
