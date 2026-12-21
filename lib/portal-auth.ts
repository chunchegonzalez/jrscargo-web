// Portal de Clientes — Autenticación segura con cookies HMAC-SHA256 separadas del panel admin
// Compatible con Node.js y Next.js Edge Runtime (Web Crypto API)

export const CLIENT_AUTH_COOKIE_NAME = 'jrs_client_auth';
export const CLIENT_SESSION_MAX_AGE = 6 * 60 * 60; // 6 horas continuas de inactividad
export const CLIENT_IDLE_TIMEOUT_MS = CLIENT_SESSION_MAX_AGE * 1000;

export const PORTAL_ACCOUNTS_ROW_ID = '__JRS_PORTAL_ACCOUNTS_STATE__';
export const PORTAL_PREALERTS_ROW_ID = '__JRS_PORTAL_PREALERTS_STATE__';
export const PORTAL_OPS_ROW_ID = '__JRS_PORTAL_OPS_STATE__';
export const PORTAL_ADMIN_EMAIL = 'info@jrscargocr.com';
export const PORTAL_ADMIN_EMAILS = ['info@jrscargocr.com'];

export type PortalRole = 'client' | 'admin';

export function isPortalAdminEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  return Boolean(clean) && PORTAL_ADMIN_EMAILS.includes(clean);
}

export function isPortalAdminSession(
  session?: { role?: PortalRole; email?: string } | null
): boolean {
  if (!session) return false;
  return isPortalAdminEmail(session.email);
}

export interface PortalClientSession {
  clientId: string;
  email: string;
  name: string;
  lockerCode: string;
  role?: PortalRole;
  iat?: number;
  exp?: number;
}

export type PortalNotificationStage = 'bodega_origen' | 'en_transito' | 'disponible';

export interface PortalNotificationPrefs {
  enabled: boolean;
  onMiamiReceived?: boolean;
  onInTransit: boolean;
  onReadyInCr: boolean;
  updatedAtIso?: string;
}

export interface PortalClientAccount {
  clientId: string;
  email: string;
  name: string;
  phone?: string;
  lockerCode: string;
  role?: PortalRole;
  passwordHash: string;
  activatedAtIso: string;
  lastLoginAtIso?: string;
  passwordUpdatedByAdminAtIso?: string;
  notifications?: PortalNotificationPrefs;
}

export interface PortalRetention {
  id: string;
  trackingNumber: string;
  clientName: string;
  serviceType: 'Aéreo' | 'Marítimo';
  reason: string;
  notes?: string;
  status: 'Retenido' | 'Liberado';
  createdAtIso: string;
  releasedAtIso?: string;
}

export interface PortalManifest {
  id: string;
  code: string;
  awb?: string;
  serviceType: 'Aéreo' | 'Marítimo';
  origin: 'Miami' | 'Madrid' | 'China';
  status: 'En tránsito' | 'En aduana' | 'Recibido CR' | 'Cerrado';
  packageCount: number;
  notes?: string;
  createdAtIso: string;
}

export interface PortalPackageClaim {
  trackingNumber: string;
  clientId: string;
  clientEmail: string;
  clientName: string;
  claimedAtIso: string;
  description?: string;
  weight?: string;
  weightUnit?: string;
  originWarehouse?: string;
  statusLabel?: string;
  updatedAt?: string;
  images?: Array<{ id?: number | string; url: string }>;
}

export interface PortalNotificationLogPackage {
  trackingNumber: string;
  description?: string;
  weight?: string;
}

export interface PortalNotificationLog {
  id: string;
  sentAtIso: string;
  to: string;
  clientName: string;
  stage: PortalNotificationStage;
  subject?: string;
  packages: PortalNotificationLogPackage[];
  status: 'sent' | 'error';
  errorMessage?: string;
  trigger: 'auto' | 'admin' | 'test';
}

export interface PortalRegistrationEvent {
  id: string;
  clientId?: string;
  name: string;
  email: string;
  phone?: string;
  lockerCode?: string;
  source: 'register' | 'activate';
  registeredAtIso: string;
  seen?: boolean;
}

export const CHRISTMAS_NOTICE_EXPIRES_AT_ISO = '2026-12-24T23:00:00-06:00';
export const CHRISTMAS_NOTICE_EXPIRES_AT_MS = Date.parse(CHRISTMAS_NOTICE_EXPIRES_AT_ISO);

export function isChristmasNoticeExpired(nowMs = Date.now()): boolean {
  return nowMs >= CHRISTMAS_NOTICE_EXPIRES_AT_MS;
}

export interface PortalAdminSettings {
  notifyAdminOnNewRegistration?: boolean;
  adminAlertEmail?: string;
  lastSeenRegistrationsAtIso?: string;
  christmasPackageNoticeEnabled?: boolean;
}

export interface PortalOpsState {
  retentions: PortalRetention[];
  manifests: PortalManifest[];
  claims?: Record<string, PortalPackageClaim>; // keyed by uppercase trackingNumber
  excludedPackages?: Record<string, string[]>; // keyed by uppercase trackingNumber -> lowercase client emails/ids
  serviceOverrides?: Record<string, 'Aéreo' | 'Marítimo'>; // assigned manually by portal admin
  notifiedStages?: Record<string, string[]>; // keyed by uppercase trackingNumber -> notified stage keys
  notificationsPaused?: boolean; // global kill-switch controlled by admin
  notificationLogs?: PortalNotificationLog[]; // audit trail of sent notification emails
  recentRegistrations?: PortalRegistrationEvent[]; // recently registered/activated portal clients
  adminSettings?: PortalAdminSettings;
}

export interface PortalAuthToken {
  tokenHash: string;
  clientId: string;
  email: string;
  name: string;
  lockerCode: string;
  purpose: 'activate' | 'reset';
  expiresAtMs: number;
  createdAtIso: string;
}

export interface PortalAccountsState {
  accounts: Record<string, PortalClientAccount>; // keyed by lowercase email
  tokens: PortalAuthToken[];
}

export interface PortalPrealert {
  id: string;
  clientId: string;
  clientEmail: string;
  clientName: string;
  lockerCode: string;
  trackingNumber: string;
  storeName: string;
  description: string;
  declaredValueUsd: number;
  estimatedWeightLbs: number;
  warehouse: 'Miami' | 'Madrid' | 'China';
  serviceType?: 'Aéreo' | 'Marítimo';
  expectedArrivalDate?: string; // YYYY-MM-DD estimada por el cliente
  warehouseReceivedAtIso?: string; // fecha real de llegada a bodega si ya ingresó
  worldboxSynced?: boolean; // creada automáticamente en Worldbox (prealertas aéreas)
  worldboxSyncNote?: string;
  otherConsignee?: string;
  holdPackage?: boolean;
  invoiceFileName?: string;
  invoiceFileData?: string;
  status: 'Registrada' | 'Procesada' | 'Recibida en Bodega' | 'Cancelada';
  processedAtIso?: string;
  createdAtIso: string;
}

function getSecret(): string {
  return process.env.AUTH_SECRET || 'jrs-cargo-auth-secure-hmac-key-2026-production';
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
    encoder.encode(getSecret() + ':portal-client'),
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

export async function sha256Hex(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSecureTokenHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function createClientSignedCookie(
  client: Omit<PortalClientSession, 'iat' | 'exp'>
): Promise<{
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
  const payloadObj: PortalClientSession = {
    clientId: client.clientId,
    email: client.email,
    name: client.name,
    lockerCode: client.lockerCode,
    role: client.role || (isPortalAdminEmail(client.email) ? 'admin' : 'client'),
    iat: now,
    exp: now + CLIENT_SESSION_MAX_AGE,
  };

  const payload = base64UrlEncode(JSON.stringify(payloadObj));
  const signature = await hmacSign(payload);

  return {
    name: CLIENT_AUTH_COOKIE_NAME,
    value: `${payload}.${signature}`,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: CLIENT_SESSION_MAX_AGE,
      sameSite: 'lax',
    },
  };
}

export async function verifyClientSignedCookie(
  cookieValue: string | undefined | null
): Promise<PortalClientSession | null> {
  if (!cookieValue) return null;
  try {
    const dotIndex = cookieValue.lastIndexOf('.');
    if (dotIndex <= 0) return null;

    const payload = cookieValue.substring(0, dotIndex);
    const signature = cookieValue.substring(dotIndex + 1);
    if (signature.length !== 64 || !/^[0-9a-f]+$/i.test(signature)) return null;

    const isValid = await hmacVerify(payload, signature);
    if (!isValid) return null;

    const decoded = base64UrlDecode(payload);
    const session = JSON.parse(decoded) as PortalClientSession;
    if (!session.clientId || !session.email) return null;

    const now = Math.floor(Date.now() / 1000);
    if (session.exp && typeof session.exp === 'number' && now >= session.exp) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export async function getPortalClientFromRequest(
  request: Request
): Promise<PortalClientSession | null> {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${CLIENT_AUTH_COOKIE_NAME}=([^;]*)`));
  if (!match) return null;
  return await verifyClientSignedCookie(decodeURIComponent(match[1]));
}
