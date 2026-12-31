// Private access authentication for /pruebaweb using HMAC-SHA256 signed HttpOnly cookie

export const PRUEBAWEB_COOKIE_NAME = 'jrs_pruebaweb_auth';
const PRUEBAWEB_SESSION_MAX_AGE = 24 * 60 * 60; // 24 horas

function getSecret(): string {
  return (
    process.env.AUTH_SECRET || 'jrs-cargo-auth-secure-hmac-key-2026-production'
  ) + ':pruebaweb-v1';
}

function getExpectedPassword(): string {
  return process.env.PRUEBAWEB_PASSWORD || '2027@';
}

function base64UrlEncode(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf-8').toString('base64url');
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'base64url').toString('utf-8');
  }
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  return atob(base64);
}

async function hmacSign(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacVerify(data: string, signature: string): Promise<boolean> {
  const expected = await hmacSign(data);
  if (expected.length !== signature.length) return false;
  let result = 0;
  for (let i = 0; i < expected.length; i++) {
    result |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return result === 0;
}

export function validatePruebaWebPassword(input: string): boolean {
  const expected = getExpectedPassword();
  const candidate = typeof input === 'string' ? input.trim() : '';
  if (candidate.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ candidate.charCodeAt(i);
  }
  return diff === 0;
}

export async function createPruebaWebCookie(): Promise<{
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    path: string;
    maxAge: number;
    sameSite: 'lax';
  };
}> {
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    JSON.stringify({
      scope: 'pruebaweb',
      iat: now,
      exp: now + PRUEBAWEB_SESSION_MAX_AGE,
    })
  );
  const signature = await hmacSign(payload);
  return {
    name: PRUEBAWEB_COOKIE_NAME,
    value: `${payload}.${signature}`,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: PRUEBAWEB_SESSION_MAX_AGE,
      sameSite: 'lax',
    },
  };
}

export async function verifyPruebaWebCookie(
  cookieValue: string | undefined | null
): Promise<boolean> {
  if (!cookieValue) return false;
  try {
    const dotIndex = cookieValue.lastIndexOf('.');
    if (dotIndex <= 0) return false;

    const payload = cookieValue.substring(0, dotIndex);
    const signature = cookieValue.substring(dotIndex + 1);
    if (signature.length !== 64 || !/^[0-9a-f]+$/i.test(signature)) {
      return false;
    }

    const valid = await hmacVerify(payload, signature);
    if (!valid) return false;

    const decoded = JSON.parse(base64UrlDecode(payload)) as {
      scope?: string;
      exp?: number;
    };
    if (decoded.scope !== 'pruebaweb') return false;
    const now = Math.floor(Date.now() / 1000);
    if (typeof decoded.exp !== 'number' || decoded.exp < now) return false;
    return true;
  } catch {
    return false;
  }
}
