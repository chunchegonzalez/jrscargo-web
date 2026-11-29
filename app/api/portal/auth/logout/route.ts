import { NextResponse } from 'next/server';
import { CLIENT_AUTH_COOKIE_NAME } from '@/lib/portal-auth';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete(CLIENT_AUTH_COOKIE_NAME);
  return response;
}
