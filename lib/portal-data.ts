import nodemailer from 'nodemailer';
import {
  getClients,
  getHeaders,
  getInventory,
  getInvoicedWeightsMap,
  InvoicedWeightEntry,
  lookupInvoicedWeight,
} from './supabase';
import { extractCompanyAndClient, parseClientAddress } from './billing';
import {
  PORTAL_ACCOUNTS_ROW_ID,
  PORTAL_ADMIN_EMAIL,
  PORTAL_OPS_ROW_ID,
  PORTAL_PREALERTS_ROW_ID,
  PortalAccountsState,
  PortalAdminSettings,
  PortalClientSession,
  PortalNotificationLog,
  PortalNotificationLogPackage,
  PortalNotificationStage,
  PortalOpsState,
  PortalPrealert,
  PortalRegistrationEvent,
} from './portal-auth';

export const MAX_NOTIFICATION_LOGS = 2000;

export function isPackageExcludedForClient(
  ops: PortalOpsState | undefined | null,
  trackingNumber: string,
  clientEmail?: string | null,
  clientId?: string | null
): boolean {
  const trkUpper = (trackingNumber || '').trim().toUpperCase();
  if (!trkUpper || !ops?.excludedPackages) return false;
  const list = ops.excludedPackages[trkUpper];
  if (!Array.isArray(list) || list.length === 0) return false;
  if (list.includes('__ALL__')) return true;
  const emailLower = (clientEmail || '').trim().toLowerCase();
  const idLower = (clientId || '').trim().toLowerCase();
  return list.some(entry => {
    const clean = String(entry || '').trim().toLowerCase();
    if (!clean) return false;
    return (emailLower && clean === emailLower) || (idLower && clean === idLower);
  });
}

// Hash PBKDF2-SHA256 inicial para la cuenta administradora info@jrscargocr.com (nunca en texto plano)
const DEFAULT_PORTAL_ADMIN_HASH =
  '100000:a34cdffafdb999c707c3eaba0f6a4cfaca7290b110c4acdf71a917790f5472b9:98af04b9756f0e6e42ef70ea2a6ce881516ae164c87e22d6394660e76f3081b1f4546c6e6577e5d60464ab470e4b0c5611a235f0d6566ba5a87764027636ab0d';

export interface PortalPackageItem {
  trackingNumber: string;
  clientName?: string;
  clientCode?: string;
  company?: string;
  description: string;
  weight: string;
  weightUnit: string;
  hasInvoicedWeight?: boolean;
  originWarehouse: string;
  serviceType: 'Aéreo' | 'Marítimo';
  manifestCode?: string;
  manifestAwb?: string;
  statusKey: 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
  statusLabel: string;
  processedAt?: string;
  updatedAt: string;
  source: 'worldbox' | 'bodega_cr' | 'ambos';
  images?: Array<{ id?: number | string; url: string }>;
}

export function detectPackageServiceType(
  origin?: string | null,
  description?: string | null,
  service?: string | null,
  weightUnit?: string | null
): 'Aéreo' | 'Marítimo' {
  const combined = `${origin || ''} ${description || ''} ${service || ''} ${weightUnit || ''}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  if (
    combined.includes('marit') ||
    combined.includes('ocean') ||
    combined.includes('barco') ||
    combined.includes('ft3') ||
    combined.includes('pie') ||
    combined.includes('sea')
  ) {
    return 'Marítimo';
  }
  return 'Aéreo';
}

function normalizeTrackingCore(trk: string): string {
  const clean = trk.trim().toUpperCase();
  return clean
    .replace(/^420(?:\d{9}|\d{5})(?=9\d{14,})/i, '')
    .replace(/^420\d{5}/i, '');
}

function normalizeStr(v?: string | null): string {
  return String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function extractLockerCode(client: {
  id?: string;
  name?: string;
  address?: string;
  cedula?: string;
}): string {
  const combined = `${client.name || ''} ${client.address || ''}`;
  const match = combined.match(/\bJRS[-\s]?(\d{3,6})\b/i);
  if (match) return `JRS-${match[1]}`;
  const extra = parseClientAddress(client.address);
  if (extra.raw_address) {
    const m2 = extra.raw_address.match(/\bJRS[-\s]?(\d{3,6})\b/i);
    if (m2) return `JRS-${m2[1]}`;
  }
  const shortId = String(client.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
  return shortId ? `JRS-${shortId}` : 'JRS-CLIENTE';
}

function ensurePortalAdminAccount(state: PortalAccountsState): PortalAccountsState {
  const accounts = { ...(state.accounts || {}) };
  if (!accounts[PORTAL_ADMIN_EMAIL]) {
    accounts[PORTAL_ADMIN_EMAIL] = {
      clientId: 'admin-jrs-portal',
      email: PORTAL_ADMIN_EMAIL,
      name: 'JRS Cargo Administración',
      lockerCode: 'JRS CARGO ADMIN',
      role: 'admin',
      passwordHash: DEFAULT_PORTAL_ADMIN_HASH,
      activatedAtIso: new Date().toISOString(),
    };
  } else if (accounts[PORTAL_ADMIN_EMAIL].role !== 'admin') {
    accounts[PORTAL_ADMIN_EMAIL] = {
      ...accounts[PORTAL_ADMIN_EMAIL],
      role: 'admin',
    };
  }
  return { ...state, accounts };
}

export async function loadPortalAccountsState(): Promise<PortalAccountsState> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return ensurePortalAdminAccount({ accounts: {}, tokens: [] });

  try {
    const res = await fetch(
      `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_ACCOUNTS_ROW_ID)}&limit=1`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const raw = rows[0]?.history;
        const container = Array.isArray(raw) ? raw[0] : raw;
        if (container && typeof container === 'object') {
          const now = Date.now();
          const validTokens = Array.isArray(container.tokens)
            ? container.tokens.filter((t: { expiresAtMs?: number }) => (t?.expiresAtMs || 0) > now)
            : [];
          return ensurePortalAdminAccount({
            accounts: container.accounts && typeof container.accounts === 'object' ? container.accounts : {},
            tokens: validTokens,
          });
        }
      }
    }
  } catch (err) {
    console.error('Error loading portal accounts state:', err);
  }
  return ensurePortalAdminAccount({ accounts: {}, tokens: [] });
}

export async function savePortalAccountsState(state: PortalAccountsState): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return;

  const now = Date.now();
  const cleanTokens = (state.tokens || []).filter(t => t.expiresAtMs > now).slice(0, 200);

  const payload = {
    id: PORTAL_ACCOUNTS_ROW_ID,
    client: 'SYSTEM_PORTAL_ACCOUNTS',
    company: 'JRS CARGO',
    weight: '0 lbs',
    status: 'Eliminado',
    history: [
      {
        version: 1,
        updatedAt: new Date().toISOString(),
        accounts: state.accounts || {},
        tokens: cleanTokens,
      },
    ],
  };

  const checkRes = await fetch(
    `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_ACCOUNTS_ROW_ID)}&select=id`,
    { headers: getHeaders(), cache: 'no-store' }
  );
  const existing = checkRes.ok ? await checkRes.json() : [];

  if (Array.isArray(existing) && existing.length > 0) {
    await fetch(
      `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_ACCOUNTS_ROW_ID)}`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status: 'Eliminado', history: payload.history }),
      }
    );
  } else {
    await fetch(`${url}/rest/v1/local_inventory`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
  }
}

export async function loadPortalPrealerts(): Promise<PortalPrealert[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return [];

  try {
    const res = await fetch(
      `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_PREALERTS_ROW_ID)}&limit=1`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const raw = rows[0]?.history;
        const container = Array.isArray(raw) ? raw[0] : raw;
        if (container && Array.isArray(container.prealerts)) {
          return container.prealerts;
        }
      }
    }
  } catch (err) {
    console.error('Error loading portal prealerts:', err);
  }
  return [];
}

export async function savePortalPrealerts(prealerts: PortalPrealert[]): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return;

  const payload = {
    id: PORTAL_PREALERTS_ROW_ID,
    client: 'SYSTEM_PORTAL_PREALERTS',
    company: 'JRS CARGO',
    weight: '0 lbs',
    status: 'Eliminado',
    history: [
      {
        version: 1,
        updatedAt: new Date().toISOString(),
        prealerts: prealerts.slice(0, 500),
      },
    ],
  };

  const checkRes = await fetch(
    `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_PREALERTS_ROW_ID)}&select=id`,
    { headers: getHeaders(), cache: 'no-store' }
  );
  const existing = checkRes.ok ? await checkRes.json() : [];

  if (Array.isArray(existing) && existing.length > 0) {
    await fetch(
      `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_PREALERTS_ROW_ID)}`,
      {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ status: 'Eliminado', history: payload.history }),
      }
    );
  } else {
    await fetch(`${url}/rest/v1/local_inventory`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
  }
}

export async function findClientInDirectory(identifier: string): Promise<{
  id: string;
  name: string;
  email: string;
  phone?: string;
  lockerCode: string;
} | null> {
  const clean = normalizeStr(identifier);
  if (!clean) return null;

  const clients = (await getClients()) as Array<{
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    cedula?: string;
  }>;

  for (const c of clients || []) {
    const cEmail = normalizeStr(c.email);
    if (!cEmail || cEmail.includes('pendiente@')) continue;
    const locker = extractLockerCode(c);
    if (cEmail === clean || normalizeStr(locker) === clean) {
      return {
        id: String(c.id || ''),
        name: String(c.name || 'Cliente').trim(),
        email: String(c.email || '').trim().toLowerCase(),
        phone: c.phone ? String(c.phone).trim() : '',
        lockerCode: locker,
      };
    }
  }
  return null;
}

export async function sendPortalAuthEmail(opts: {
  to: string;
  clientName: string;
  purpose: 'activate' | 'reset';
  resetUrl: string;
}): Promise<void> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD;
  if (!smtpUser || !smtpPass) {
    throw new Error('El servicio de correo SMTP no está configurado en el servidor.');
  }

  const firstName = (opts.clientName || 'Cliente').trim().split(' ')[0] || 'Cliente';
  const isActivate = opts.purpose === 'activate';
  const title = isActivate ? 'Activa tu cuenta en JRS Cargo' : 'Restablece tu contraseña';
  const intro = isActivate
    ? 'Tu cuenta en el nuevo Portal de Clientes de JRS Cargo está lista para activarse. Haz clic en el botón para establecer tu contraseña personal.'
    : 'Recibimos una solicitud para restablecer la contraseña de tu cuenta en el Portal de Clientes de JRS Cargo.';
  const ctaText = isActivate ? 'Activar mi cuenta' : 'Crear nueva contraseña';

  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/></head>
<body style="margin:0;padding:24px 12px;background-color:#eef2f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #dbe4ee;border-radius:12px;overflow:hidden;">
    <tr><td align="center" bgcolor="#0B2737" style="padding:18px 24px;background-color:#0B2737;border-bottom:4px solid #F59E0B;">
      <div style="display:inline-block;background-color:#ffffff;padding:6px 14px;border-radius:8px;">
        <img src="https://www.jrscargocr.com/logo.png" alt="JRS Cargo" height="34" style="height:34px;width:auto;display:block;border:0;" />
      </div>
    </td></tr>
    <tr><td style="padding:28px 30px;background-color:#ffffff;">
      <h1 style="margin:0 0 18px;text-align:center;font-size:22px;font-weight:800;color:#0B2737;">${title}</h1>
      <p style="margin:0 0 10px;font-size:15.5px;font-weight:700;color:#0B2737;">Hola, ${firstName}:</p>
      <p style="margin:0 0 22px;font-size:14.5px;color:#334155;line-height:1.65;">${intro}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td align="center">
          <a href="${opts.resetUrl}" target="_blank" style="display:inline-block;padding:14px 30px;background-color:#0B2737;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;border-radius:8px;">${ctaText} &rarr;</a>
        </td></tr>
      </table>
      <p style="margin:20px 0 0;font-size:12.5px;color:#64748b;line-height:1.55;text-align:center;">
        Este enlace es personal y vence en <strong>30 minutos</strong>. Si no solicitaste este correo, puedes ignorarlo de forma segura.
      </p>
    </td></tr>
    <tr><td style="padding:0 30px 22px;background-color:#ffffff;border-bottom:4px solid #F59E0B;">
      <div style="border-top:1px solid #e2e8f0;padding-top:16px;text-align:center;font-size:12px;color:#64748b;">
        <strong style="color:#0B2737;">JRS CARGO S.A.</strong><br/>San Pablo de Heredia, Costa Rica &middot; +506 7260-1238
      </div>
    </td></tr>
  </table>
</body></html>`;

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: smtpUser, pass: smtpPass },
  });

  await transporter.sendMail({
    from: `"JRS Cargo" <${smtpUser}>`,
    to: opts.to,
    subject: `${title} - JRS Cargo`,
    text: `Hola, ${firstName}:\n\n${intro}\n\n${ctaText}: ${opts.resetUrl}\n\nEste enlace vence en 30 minutos.\n\nJRS CARGO S.A.`,
    html,
  });
}

const NAME_NOISE_WORDS = new Set([
  'jrs',
  'cargo',
  'logistica',
  'logistics',
  'atlantic',
  'imports',
  'trinity',
  'box',
  'casillero',
  'cliente',
  'client',
  'sr',
  'sra',
  'srta',
  'de',
  'del',
  'la',
  'las',
  'los',
  'el',
  'y',
]);

function extractPersonTokens(raw?: string | null): string[] {
  const norm = normalizeStr(raw)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!norm) return [];
  return norm
    .split(' ')
    .filter(t => t.length >= 2 && !NAME_NOISE_WORDS.has(t) && !/\d/.test(t));
}

function extractWorldboxConsignee(pkg: Record<string, unknown>): string {
  const genericNames = new Set([
    'jrs cargo',
    'jrs logistica',
    'jr logistics',
    'atlantic imports',
    'trinity box',
    'sin cliente',
  ]);
  const consigneeCandidate = String(
    pkg.consignatario ||
      pkg.Consignatario ||
      pkg.consignee ||
      pkg.receiverName ||
      pkg.recipient ||
      ''
  ).trim();
  const clientNameCandidate = String(
    pkg.clientName || pkg.client_name || pkg.customerName || ''
  ).trim();

  if (consigneeCandidate && !genericNames.has(normalizeStr(consigneeCandidate))) {
    return consigneeCandidate;
  }
  if (clientNameCandidate && !genericNames.has(normalizeStr(clientNameCandidate))) {
    return clientNameCandidate;
  }
  return consigneeCandidate || clientNameCandidate || '';
}

function phoneticEs(word: string): string {
  return word
    .replace(/h/g, '')
    .replace(/z/g, 's')
    .replace(/v/g, 'b')
    .replace(/ll/g, 'y')
    .replace(/y/g, 'i')
    .replace(/qu/g, 'k')
    .replace(/c([ei])/g, 's$1')
    .replace(/c/g, 'k')
    .replace(/(.)\1+/g, '$1');
}

function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1); // transposition (e.g. jsoe -> jose)
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function isAdjacentTransposition(a: string, b: string): boolean {
  if (a.length !== b.length || a.length < 4) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (i >= a.length - 1) return false;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

// Coincidencia ESTRICTA de nombres: solo se toleran errores tipográficos muy claros
// (letras intercambiadas o equivalencias de sonido). Nombres distintos como
// "Mario" y "Marco" NUNCA deben considerarse el mismo cliente.
function tokensFuzzyMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;

  const pa = phoneticEs(a);
  const pb = phoneticEs(b);
  if (pa === pb) return true;
  if (isAdjacentTransposition(a, b) || isAdjacentTransposition(pa, pb)) return true;

  // Un solo carácter de diferencia únicamente en palabras largas (8+ letras, ej. apellidos largos)
  if (pa.length >= 8 && pb.length >= 8 && pa[0] === pb[0] && editDistance(pa, pb) <= 1) {
    return true;
  }
  return false;
}

function listHasFuzzyToken(list: string[], target: string): boolean {
  return list.some(item => tokensFuzzyMatch(item, target));
}

export function matchesClientOwner(
  session: PortalClientSession,
  candidateName?: string | null,
  candidateCode?: string | null
): boolean {
  const sCode = normalizeStr(session.lockerCode);
  const cCode = normalizeStr(candidateCode);
  if (sCode && cCode && sCode !== 'jrs-cliente' && cCode === sCode) {
    return true;
  }

  const clientTokens = extractPersonTokens(session.name);
  const pkgTokens = extractPersonTokens(candidateName);
  // Nunca asignar automáticamente paquetes con solo 1 nombre (ej. "Jose", "Maria")
  if (clientTokens.length < 2 || pkgTokens.length < 2) return false;

  const clientJoined = clientTokens.join(' ');
  const pkgJoined = pkgTokens.join(' ');
  if (clientJoined === pkgJoined) return true;

  // 1. All client tokens fuzzy-appear in the package name
  if (clientTokens.length >= 2 && clientTokens.every(t => listHasFuzzyToken(pkgTokens, t))) {
    return true;
  }

  // 2. All package name tokens (at least 2, e.g. "josw gonslez") fuzzy-appear in client's full name
  if (
    pkgTokens.length >= 2 &&
    listHasFuzzyToken(pkgTokens, clientTokens[0]) &&
    pkgTokens.every(t => listHasFuzzyToken(clientTokens, t))
  ) {
    return true;
  }

  // 3. First name + first surname of the client both fuzzy-appear in the package name
  if (
    clientTokens.length >= 2 &&
    pkgTokens.length >= 2 &&
    listHasFuzzyToken(pkgTokens, clientTokens[0]) &&
    listHasFuzzyToken(pkgTokens, clientTokens[1])
  ) {
    return true;
  }

  return false;
}

function extractManifestInfo(pkg: Record<string, unknown>): { code?: string; awb?: string } {
  const manifestObj =
    pkg.manifest && typeof pkg.manifest === 'object'
      ? (pkg.manifest as Record<string, unknown>)
      : pkg.manifiesto && typeof pkg.manifiesto === 'object'
      ? (pkg.manifiesto as Record<string, unknown>)
      : null;

  const codeCandidate =
    pkg.manifestCode ||
    pkg.manifest_code ||
    pkg.manifestNumber ||
    pkg.manifest_number ||
    (typeof pkg.manifest === 'string' ? pkg.manifest : '') ||
    (typeof pkg.manifiesto === 'string' ? pkg.manifiesto : '') ||
    manifestObj?.code ||
    manifestObj?.number ||
    manifestObj?.manifestCode ||
    manifestObj?.manifest_code ||
    manifestObj?.name ||
    '';

  const awbCandidate =
    pkg.manifestAwb ||
    pkg.manifest_awb ||
    pkg.awb ||
    pkg.masterAwb ||
    pkg.master_awb ||
    pkg.guia_madre ||
    manifestObj?.awb ||
    manifestObj?.masterAwb ||
    manifestObj?.master_awb ||
    '';

  const code = String(codeCandidate || '').trim();
  const awb = String(awbCandidate || '').trim();
  return {
    code: code && code !== '-' ? code : undefined,
    awb: awb && awb !== '-' ? awb : undefined,
  };
}

function extractWorldboxStatusText(pkg: Record<string, unknown>): string {
  const candidates = [
    pkg.statusLabel,
    pkg.status_label,
    pkg.status,
    pkg.estado,
    pkg.currentStatus,
    pkg.current_status,
    pkg.statusName,
    pkg.status_name,
    pkg.statusCode,
    pkg.status_code,
    pkg.lastStatus,
    pkg.last_status,
    pkg.state,
  ];
  return candidates
    .filter(v => typeof v === 'string' && v.trim())
    .map(v => String(v).trim())
    .join(' ');
}

function resolvePackageCompany(pkg: Record<string, unknown>, consignee: string): string {
  const { company } = extractCompanyAndClient(
    consignee,
    String(pkg.tenantName || pkg.company || pkg.agency || pkg.empresa || ''),
    String(pkg.clientCode || ''),
    String(pkg.clientName || pkg.client_name || '')
  );
  return company || 'JRS CARGO';
}

function classifyPackageStatus(
  localStatus?: string | null,
  wbStatus?: string | null,
  hasManifest = false
): { key: PortalPackageItem['statusKey']; label: string } {
  // 3 & 4: "Listo para retirar en CR" y "Entregado" SOLO vienen del inventario de /admin (local_inventory)
  const local = normalizeStr(localStatus);
  if (local.includes('entregad')) return { key: 'entregado', label: 'Entregado' };
  if (local && local !== 'eliminado') return { key: 'disponible', label: 'Listo para retirar en CR' };

  // 1 & 2: Desde Worldbox solo existen "Recibido en Bodega" y "En Tránsito"
  const wb = normalizeStr(wbStatus).replace(/[_-]+/g, ' ');
  if (
    hasManifest ||
    wb.includes('transito') ||
    wb.includes('transit') ||
    wb.includes('vuelo') ||
    wb.includes('flight') ||
    wb.includes('manifiesto') ||
    wb.includes('manifest') ||
    wb.includes('programad') ||
    wb.includes('scheduled') ||
    wb.includes('aduana') ||
    wb.includes('customs') ||
    wb.includes('nacionalizad') ||
    wb.includes('oficina central') ||
    wb.includes('sede central') ||
    wb.includes('disponible') ||
    wb.includes('por entregar') ||
    wb.includes('entregad') ||
    wb.includes('delivered') ||
    wb.includes('embarcad') ||
    wb.includes('despachad') ||
    wb.includes('shipped') ||
    wb.includes('departed') ||
    wb.includes('camino') ||
    wb.includes('en ruta') ||
    wb.includes('in route') ||
    wb.includes('enviado')
  ) {
    return { key: 'en_transito', label: 'En Tránsito' };
  }
  return { key: 'bodega_origen', label: 'Recibido en Bodega' };
}

// Caché en memoria con TTL + deduplicación de solicitudes en vuelo para acelerar el portal
const WORLDBOX_CACHE_TTL_MS = 45_000;
const INVENTORY_CACHE_TTL_MS = 20_000;

let wbPackagesCache: {
  data: Array<Record<string, unknown>>;
  apiWarning?: string;
  expiresAt: number;
} | null = null;
let wbPackagesInFlight: Promise<{ data: Array<Record<string, unknown>>; apiWarning?: string }> | null = null;

let localInventoryCache: {
  data: Array<Record<string, unknown>>;
  expiresAt: number;
} | null = null;
let localInventoryInFlight: Promise<Array<Record<string, unknown>>> | null = null;

export function invalidatePortalDataCaches(): void {
  localInventoryCache = null;
}

async function fetchWorldboxPackagesCached(
  forceRefresh = false
): Promise<{ data: Array<Record<string, unknown>>; apiWarning?: string }> {
  const now = Date.now();
  if (!forceRefresh && wbPackagesCache && wbPackagesCache.expiresAt > now) {
    return { data: wbPackagesCache.data, apiWarning: wbPackagesCache.apiWarning };
  }
  if (!forceRefresh && wbPackagesInFlight) {
    return wbPackagesInFlight;
  }

  const task = (async () => {
    const apiToken = (process.env.TRACKING_API_TOKEN || '')
      .trim()
      .replace(/^['"]|['"]$/g, '')
      .replace(/^Bearer\s+/i, '')
      .trim();
    const apiBase = process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';

    if (!apiToken) {
      return {
        data: [],
        apiWarning: 'La conexión con la API de paquetes no está configurada en el servidor.',
      };
    }
    try {
      const res = await fetch(`${apiBase}/packages`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });
      if (!res.ok) {
        return {
          data: [],
          apiWarning: `La API externa respondió con estado ${res.status}. Mostrando registros locales disponibles.`,
        };
      }
      const raw = await res.json();
      const list = Array.isArray(raw)
        ? raw
        : raw && Array.isArray(raw.data)
        ? raw.data
        : raw && Array.isArray(raw.packages)
        ? raw.packages
        : [];
      wbPackagesCache = {
        data: list as Array<Record<string, unknown>>,
        expiresAt: Date.now() + WORLDBOX_CACHE_TTL_MS,
      };
      return { data: wbPackagesCache.data };
    } catch {
      return {
        data: wbPackagesCache?.data || [],
        apiWarning: 'No fue posible conectar con la API externa en este momento. Mostrando registros locales.',
      };
    } finally {
      wbPackagesInFlight = null;
    }
  })();

  wbPackagesInFlight = task;
  return task;
}

async function getInventoryCached(forceRefresh = false): Promise<Array<Record<string, unknown>>> {
  const now = Date.now();
  if (!forceRefresh && localInventoryCache && localInventoryCache.expiresAt > now) {
    return localInventoryCache.data;
  }
  if (!forceRefresh && localInventoryInFlight) {
    return localInventoryInFlight;
  }

  const task = getInventory()
    .then(rows => {
      const list = Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
      localInventoryCache = {
        data: list,
        expiresAt: Date.now() + INVENTORY_CACHE_TTL_MS,
      };
      return list;
    })
    .catch(() => localInventoryCache?.data || [])
    .finally(() => {
      localInventoryInFlight = null;
    });

  localInventoryInFlight = task;
  return task;
}

export async function getClientOwnedPackages(
  session: PortalClientSession,
  opts?: { forceRefresh?: boolean }
): Promise<{
  packages: PortalPackageItem[];
  apiWarning?: string;
}> {
  const forceRefresh = Boolean(opts?.forceRefresh);

  const [wbResult, localInventory, opsState, invoicedWeightsMap, allPrealerts] = await Promise.all([
    fetchWorldboxPackagesCached(forceRefresh),
    getInventoryCached(forceRefresh),
    loadPortalOpsState().catch((): PortalOpsState => ({ retentions: [], manifests: [], claims: {} })),
    getInvoicedWeightsMap({ forceRefresh }).catch(() => new Map<string, InvoicedWeightEntry>()),
    loadPortalPrealerts().catch(() => [] as PortalPrealert[]),
  ]);

  const wbPackages = wbResult.data;
  const apiWarning = wbResult.apiWarning;

  // Auto-asignar prealertas activas de este cliente cuyo tracking ya existe en Worldbox o en /tracking/<trk>
  const clientActivePrealerts = allPrealerts.filter(
    pr =>
      pr.status !== 'Cancelada' &&
      ((session.clientId && pr.clientId === session.clientId) ||
        pr.clientEmail.toLowerCase() === session.email.toLowerCase())
  );
  if (clientActivePrealerts.length > 0) {
    await syncPrealertsWithWorldboxTracking(
      clientActivePrealerts,
      opsState,
      wbPackages,
      localInventory
    ).catch(() => {});
  }

  const claimsMap = opsState.claims || {};
  const serviceOverrides = opsState.serviceOverrides || {};
  const isClaimedByMe = (trkUpper: string) => {
    const c = claimsMap[trkUpper];
    if (!c) return false;
    return (
      c.clientId === session.clientId ||
      c.clientEmail.toLowerCase() === session.email.toLowerCase()
    );
  };
  const isClaimedByOther = (trkUpper: string) => {
    const c = claimsMap[trkUpper];
    if (!c) return false;
    return !isClaimedByMe(trkUpper);
  };

  const byTracking = new Map<string, PortalPackageItem>();

  const PORTAL_MIN_DATE_MS = Date.parse('2026-11-01T00:00:00-06:00');

  const extractBestDate = (obj: Record<string, unknown>): string => {
    const keys = [
      'updatedAt',
      'createdAt',
      'receivedAt',
      'entryDate',
      'date',
      'fecha',
      'fechaIngreso',
      'fechaRegistro',
      'updated_at',
      'created_at',
      'received_date',
    ];
    for (const k of keys) {
      const v = obj[k];
      if (typeof v === 'string' && v.trim()) {
        const ms = Date.parse(v.trim());
        if (!Number.isNaN(ms)) return v.trim();
      }
    }
    return '';
  };

  // 1. Add Worldbox packages strictly belonging to this authenticated client (or claimed by them)
  for (const pkg of wbPackages as Array<Record<string, unknown>>) {
    const trk = String(pkg.trackingNumber || '').trim();
    if (!trk) continue;
    const trkUpper = trk.toUpperCase();
    if (isClaimedByOther(trkUpper)) continue;
    const consignee = extractWorldboxConsignee(pkg);
    const ownerMatches =
      isClaimedByMe(trkUpper) ||
      matchesClientOwner(session, consignee, String(pkg.clientCode || '')) ||
      matchesClientOwner(session, String(pkg.consignatario || pkg.Consignatario || ''), String(pkg.clientCode || '')) ||
      matchesClientOwner(session, String(pkg.clientName || pkg.client_name || ''), String(pkg.clientCode || ''));
    if (!ownerMatches) continue;

    // "Mis paquetes" solo muestra paquetes de la API a nombre de la empresa JRS CARGO
    // (se excluyen TRINITY BOX / TBX, ATLANTIC IMPORTS, JR LOGISTICS, etc.)
    if (!isClaimedByMe(trkUpper) && resolvePackageCompany(pkg, consignee).trim().toUpperCase() !== 'JRS CARGO') continue;

    const manifestInfo = extractManifestInfo(pkg);
    const statusInfo = classifyPackageStatus(
      null,
      extractWorldboxStatusText(pkg),
      Boolean(manifestInfo.code || manifestInfo.awb)
    );
    const originRaw = String(pkg.originWarehouse || pkg.originCountry || pkg.origin || 'Miami');
    const weightVal = pkg.weight !== undefined && pkg.weight !== null ? String(pkg.weight) : '—';
    const weightUnit = String(pkg.weightUnit || 'lb');

    byTracking.set(trk.toUpperCase(), {
      trackingNumber: trk,
      clientName: consignee || String(pkg.clientName || '').trim(),
      clientCode: String(pkg.clientCode || '').trim(),
      company: resolvePackageCompany(pkg, consignee),
      description: String(pkg.description || 'Paquete internacional').trim(),
      weight: weightVal,
      weightUnit,
      originWarehouse: originRaw,
      serviceType: serviceOverrides[trkUpper] || 'Aéreo',
      manifestCode: manifestInfo.code,
      manifestAwb: manifestInfo.awb,
      statusKey: statusInfo.key,
      statusLabel: statusInfo.label,
      processedAt:
        String(pkg.createdAt || pkg.receivedAt || pkg.entryDate || pkg.created_at || pkg.received_date || '').trim() ||
        extractBestDate(pkg),
      updatedAt: extractBestDate(pkg),
      source: 'worldbox',
      images: Array.isArray(pkg.images)
        ? (pkg.images as Array<{ id?: number | string; url: string }>)
        : undefined,
    });
  }

  // 2. Merge / overlay local Bodega CR inventory records strictly belonging to this client
  for (const item of (localInventory || []) as Array<Record<string, unknown>>) {
    const status = String(item.status || '');
    if (status === 'Eliminado') continue;
    const trk = String(item.id || '').trim();
    if (!trk || trk.startsWith('__JRS_')) continue;

    const trkUpper = trk.toUpperCase();
    const trkCore = normalizeTrackingCore(trkUpper);
    if (isClaimedByOther(trkUpper)) continue;
    let existing = byTracking.get(trkUpper);
    if (!existing && trkCore.length >= 10) {
      for (const [k, v] of Array.from(byTracking.entries())) {
        const kCore = normalizeTrackingCore(k);
        if (kCore === trkCore || (kCore.length >= 10 && (kCore.endsWith(trkCore) || trkCore.endsWith(kCore)))) {
          existing = v;
          break;
        }
      }
    }
    const ownerMatches =
      Boolean(existing) ||
      isClaimedByMe(trkUpper) ||
      matchesClientOwner(session, String(item.client || ''), String(item.company || ''));
    if (!ownerMatches) continue;

    const statusInfo = classifyPackageStatus(status, null);
    const localDate = extractBestDate(item);
    if (existing) {
      existing.statusKey = statusInfo.key;
      existing.statusLabel = statusInfo.label;
      existing.source = 'ambos';
      existing.updatedAt = localDate || existing.updatedAt;
    } else {
      byTracking.set(trk.toUpperCase(), {
        trackingNumber: trk,
        clientName: String(item.client || '').trim(),
        description: String(item.notes || 'Paquete en Bodega CR').trim(),
        weight: String(item.weight || '—'),
        weightUnit: '',
        originWarehouse: 'Bodega CR',
        serviceType: serviceOverrides[trkUpper] || 'Aéreo',
        statusKey: statusInfo.key,
        statusLabel: statusInfo.label,
        updatedAt: localDate,
        source: 'bodega_cr',
      });
    }
  }

  // 3. Also include manually claimed packages that are still in Worldbox reception (/tracking) and not yet in /packages
  for (const [trkUpper, claim] of Object.entries(claimsMap)) {
    if (!claim || !isClaimedByMe(trkUpper) || byTracking.has(trkUpper)) continue;
    const statusInfo = classifyPackageStatus(null, claim.statusLabel || '');
    byTracking.set(trkUpper, {
      trackingNumber: claim.trackingNumber || trkUpper,
      clientName: claim.clientName || session.name,
      description: claim.description || 'Paquete en proceso de recepción',
      weight: claim.weight || '0',
      weightUnit: claim.weightUnit || 'lbs',
      originWarehouse: claim.originWarehouse || 'Miami, Florida',
      serviceType: serviceOverrides[trkUpper] || 'Aéreo',
      statusKey: statusInfo.key,
      statusLabel: statusInfo.label,
      processedAt: claim.updatedAt || claim.claimedAtIso,
      updatedAt: claim.updatedAt || claim.claimedAtIso,
      source: 'worldbox',
      images: claim.images,
    });
  }

  // Solo mostrar paquetes procesados desde el 1 de noviembre 2026 en adelante y no excluidos por admin
  const list = Array.from(byTracking.values())
    .filter(pkg => {
      if (isPackageExcludedForClient(opsState, pkg.trackingNumber, session.email, session.clientId)) {
        return false;
      }
      const ms = Date.parse(pkg.processedAt || pkg.updatedAt || '');
      if (Number.isNaN(ms)) return pkg.source === 'worldbox' || pkg.source === 'ambos';
      return ms >= PORTAL_MIN_DATE_MS;
    })
    .map(pkg => {
      const invW = lookupInvoicedWeight(invoicedWeightsMap, pkg.trackingNumber);
      if (!invW) return pkg;
      return {
        ...pkg,
        weight: invW.weight,
        weightUnit: invW.weightUnit,
        hasInvoicedWeight: true,
      };
    })
    .sort((a, b) => {
      const ta = Date.parse(a.updatedAt || '') || 0;
      const tb = Date.parse(b.updatedAt || '') || 0;
      return tb - ta;
    });

  // Notificación en segundo plano (sin bloquear la respuesta) si el cliente tiene alertas activas y el paquete acaba de pasar a Tránsito (últimas 48h)
  const twoDaysAgoMs = Date.now() - 48 * 60 * 60 * 1000;
  const recentInTransit = list.filter(pkg => {
    if (pkg.statusKey !== 'en_transito') return false;
    const ms = Date.parse(pkg.updatedAt || pkg.processedAt || '');
    return !Number.isNaN(ms) && ms >= twoDaysAgoMs;
  });
  if (recentInTransit.length > 0) {
    void checkAndNotifyRecentInTransit(recentInTransit, opsState, session).catch(() => {});
  }

  return { packages: list, apiWarning };
}

export async function loadPortalOpsState(): Promise<PortalOpsState> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return { retentions: [], manifests: [], notifiedStages: {} };

  try {
    const res = await fetch(
      `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_OPS_ROW_ID)}&limit=1`,
      { headers: getHeaders(), cache: 'no-store' }
    );
    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const raw = rows[0]?.history;
        const container = Array.isArray(raw) ? raw[0] : raw;
        if (container && typeof container === 'object') {
          return {
            retentions: Array.isArray(container.retentions) ? container.retentions : [],
            manifests: Array.isArray(container.manifests) ? container.manifests : [],
            claims:
              container.claims && typeof container.claims === 'object'
                ? (container.claims as PortalOpsState['claims'])
                : {},
            excludedPackages:
              container.excludedPackages && typeof container.excludedPackages === 'object'
                ? (container.excludedPackages as Record<string, string[]>)
                : {},
            serviceOverrides:
              container.serviceOverrides && typeof container.serviceOverrides === 'object'
                ? (container.serviceOverrides as PortalOpsState['serviceOverrides'])
                : {},
            notifiedStages:
              container.notifiedStages && typeof container.notifiedStages === 'object'
                ? (container.notifiedStages as Record<string, string[]>)
                : {},
            notificationsPaused: Boolean(container.notificationsPaused),
            notificationLogs: Array.isArray(container.notificationLogs)
              ? (container.notificationLogs as PortalNotificationLog[])
              : [],
            recentRegistrations: Array.isArray(container.recentRegistrations)
              ? (container.recentRegistrations as PortalRegistrationEvent[])
              : [],
            adminSettings:
              container.adminSettings && typeof container.adminSettings === 'object'
                ? (container.adminSettings as PortalAdminSettings)
                : {},
          };
        }
      }
    }
  } catch (err) {
    console.error('Error loading portal ops state:', err);
  }
  return {
    retentions: [],
    manifests: [],
    claims: {},
    excludedPackages: {},
    serviceOverrides: {},
    notifiedStages: {},
    notificationsPaused: false,
    notificationLogs: [],
    recentRegistrations: [],
    adminSettings: {},
  };
}

export async function savePortalOpsState(state: PortalOpsState): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  if (!url) return;
  invalidatePortalDataCaches();

  const payload = {
    id: PORTAL_OPS_ROW_ID,
    client: 'SYSTEM_PORTAL_OPS',
    company: 'JRS CARGO',
    weight: '0 lbs',
    status: 'Eliminado',
    history: [
      {
        version: 1,
        updatedAt: new Date().toISOString(),
        retentions: (state.retentions || []).slice(0, 300),
        manifests: (state.manifests || []).slice(0, 200),
        claims: state.claims || {},
        excludedPackages: state.excludedPackages || {},
        serviceOverrides: state.serviceOverrides || {},
        notifiedStages: state.notifiedStages || {},
        notificationsPaused: Boolean(state.notificationsPaused),
        notificationLogs: (state.notificationLogs || []).slice(0, MAX_NOTIFICATION_LOGS),
        recentRegistrations: (state.recentRegistrations || []).slice(0, 300),
        adminSettings: state.adminSettings || {},
      },
    ],
  };

  // PATCH directo con return=representation para ahorrar 1 roundtrip en el caso normal
  const patchRes = await fetch(
    `${url}/rest/v1/local_inventory?id=eq.${encodeURIComponent(PORTAL_OPS_ROW_ID)}`,
    {
      method: 'PATCH',
      headers: { ...getHeaders(), Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'Eliminado', history: payload.history }),
    }
  );
  if (patchRes.ok) {
    const updated = await patchRes.json().catch(() => []);
    if (Array.isArray(updated) && updated.length > 0) {
      return;
    }
  }

  await fetch(`${url}/rest/v1/local_inventory`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(payload),
  });
}

export async function getAllPortalPackagesForAdmin(opts?: { forceRefresh?: boolean }): Promise<{
  packages: PortalPackageItem[];
  receptions: PortalPackageItem[];
  apiWarning?: string;
}> {
  const forceRefresh = Boolean(opts?.forceRefresh);

  const [wbResult, localInventory, opsState, invoicedWeightsMap] = await Promise.all([
    fetchWorldboxPackagesCached(forceRefresh),
    getInventoryCached(forceRefresh),
    loadPortalOpsState().catch(
      (): PortalOpsState => ({ retentions: [], manifests: [], claims: {}, serviceOverrides: {} })
    ),
    getInvoicedWeightsMap({ forceRefresh }).catch(() => new Map<string, InvoicedWeightEntry>()),
  ]);

  const wbPackages = wbResult.data;
  const apiWarning = wbResult.apiWarning;

  const serviceOverrides = opsState.serviceOverrides || {};

  const extractDate = (obj: Record<string, unknown>): string => {
    for (const k of [
      'updatedAt',
      'createdAt',
      'receivedAt',
      'entryDate',
      'date',
      'fecha',
      'updated_at',
      'created_at',
      'received_date',
    ]) {
      const v = obj[k];
      if (typeof v === 'string' && v.trim() && !Number.isNaN(Date.parse(v.trim()))) {
        return v.trim();
      }
    }
    return '';
  };

  // Índice de paquetes ya ingresados en el inventario de Costa Rica (/admin -> local_inventory)
  // Soporta coincidencia exacta y normalización de códigos USPS (con o sin prefijo 420XXXXX)
  const localByTracking = new Map<string, Record<string, unknown>>();
  const localCoreSet = new Set<string>();
  for (const item of (localInventory || []) as Array<Record<string, unknown>>) {
    const status = String(item.status || '');
    if (status === 'Eliminado') continue;
    const trk = String(item.id || '').trim();
    if (!trk || trk.startsWith('__JRS_')) continue;
    const trkUp = trk.toUpperCase();
    localByTracking.set(trkUp, item);
    const core = normalizeTrackingCore(trkUp);
    if (core.length >= 10) localCoreSet.add(core);
  }

  const isInLocalInventory = (trkUp: string): boolean => {
    if (localByTracking.has(trkUp)) return true;
    const core = normalizeTrackingCore(trkUp);
    if (core.length < 10) return false;
    if (localCoreSet.has(core)) return true;
    for (const lc of Array.from(localCoreSet)) {
      if (lc.endsWith(core) || core.endsWith(lc)) return true;
    }
    return false;
  };

  // Solo incluir En Bodega (Miami/Origen) y En Tránsito (hacia CR) que AÚN NO estén escaneados en inventario CR
  const byTracking = new Map<string, PortalPackageItem>();

  for (const pkg of wbPackages as Array<Record<string, unknown>>) {
    const trk = String(pkg.trackingNumber || '').trim();
    if (!trk) continue;
    const trkUpper = trk.toUpperCase();
    if (isInLocalInventory(trkUpper)) {
      continue;
    }
    const manifestInfo = extractManifestInfo(pkg);
    const statusInfo = classifyPackageStatus(
      null,
      extractWorldboxStatusText(pkg),
      Boolean(manifestInfo.code || manifestInfo.awb)
    );
    if (statusInfo.key !== 'bodega_origen' && statusInfo.key !== 'en_transito') {
      continue;
    }

    const originRaw = String(pkg.originWarehouse || pkg.originCountry || pkg.origin || 'Miami');
    const weightVal = pkg.weight !== undefined && pkg.weight !== null ? String(pkg.weight) : '—';
    const weightUnit = String(pkg.weightUnit || 'lb');

    const consignee = extractWorldboxConsignee(pkg);
    byTracking.set(trkUpper, {
      trackingNumber: trk,
      clientName: consignee || 'Sin cliente',
      clientCode: String(pkg.clientCode || '').trim(),
      company: resolvePackageCompany(pkg, consignee),
      description: String(pkg.description || 'Paquete internacional').trim(),
      weight: weightVal,
      weightUnit,
      originWarehouse: originRaw,
      serviceType: serviceOverrides[trkUpper] || 'Aéreo',
      manifestCode: manifestInfo.code,
      manifestAwb: manifestInfo.awb,
      statusKey: statusInfo.key,
      statusLabel: statusInfo.key === 'bodega_origen' ? 'En Bodega (Miami)' : 'En Tránsito a CR',
      processedAt:
        String(pkg.createdAt || pkg.receivedAt || pkg.entryDate || pkg.created_at || pkg.received_date || '').trim() ||
        extractDate(pkg),
      updatedAt: extractDate(pkg),
      source: 'worldbox',
      images: Array.isArray(pkg.images)
        ? (pkg.images as Array<{ id?: number | string; url: string }>)
        : undefined,
    });
  }

  // Recepciones locales de Bodega CR por separado (para la pantalla /portal/recepciones)
  const receptions: PortalPackageItem[] = [];
  for (const item of (localInventory || []) as Array<Record<string, unknown>>) {
    const status = String(item.status || '');
    if (status === 'Eliminado') continue;
    const trk = String(item.id || '').trim();
    if (!trk || trk.startsWith('__JRS_')) continue;

    const statusInfo = classifyPackageStatus(status, null);
    receptions.push({
      trackingNumber: trk,
      clientName: String(item.client || 'Sin cliente').trim(),
      description: String(item.notes || 'Paquete en Bodega CR').trim(),
      weight: String(item.weight || '—'),
      weightUnit: '',
      originWarehouse: 'Bodega CR',
      serviceType: serviceOverrides[trk.toUpperCase()] || 'Aéreo',
      statusKey: statusInfo.key,
      statusLabel: statusInfo.label,
      updatedAt: extractDate(item),
      source: 'bodega_cr',
    });
  }

  const PORTAL_MIN_DATE_MS = Date.parse('2026-11-01T00:00:00-06:00');

  const list = Array.from(byTracking.values())
    .filter(pkg => {
      const ms = Date.parse(pkg.processedAt || pkg.updatedAt || '');
      if (Number.isNaN(ms)) return true;
      return ms >= PORTAL_MIN_DATE_MS;
    })
    .map(pkg => {
      const invW = lookupInvoicedWeight(invoicedWeightsMap, pkg.trackingNumber);
      if (!invW) return pkg;
      return {
        ...pkg,
        weight: invW.weight,
        weightUnit: invW.weightUnit,
        hasInvoicedWeight: true,
      };
    })
    .sort((a, b) => {
      const ta = Date.parse(a.processedAt || a.updatedAt || '') || 0;
      const tb = Date.parse(b.processedAt || b.updatedAt || '') || 0;
      return tb - ta;
    });

  const recentReceptions = receptions
    .filter(pkg => {
      const ms = Date.parse(pkg.updatedAt || '');
      if (Number.isNaN(ms)) return false;
      return ms >= PORTAL_MIN_DATE_MS;
    })
    .map(pkg => {
      const invW = lookupInvoicedWeight(invoicedWeightsMap, pkg.trackingNumber);
      if (!invW) return pkg;
      return {
        ...pkg,
        weight: invW.weight,
        weightUnit: invW.weightUnit,
        hasInvoicedWeight: true,
      };
    })
    .sort((a, b) => {
      const ta = Date.parse(a.updatedAt || '') || 0;
      const tb = Date.parse(b.updatedAt || '') || 0;
      return tb - ta;
    });

  return { packages: list, receptions: recentReceptions, apiWarning };
}

function escapeEmailHtml(val?: string | null): string {
  if (!val) return '';
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function sendPrealertAdminNotificationEmail(prealert: PortalPrealert): Promise<void> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD;
  if (!smtpUser || !smtpPass) return;

  const adminTo = process.env.PORTAL_ADMIN_NOTIFY_EMAIL || PORTAL_ADMIN_EMAIL || smtpUser;
  const serviceBadgeColor = prealert.serviceType === 'Marítimo' ? '#0284C7' : '#D97706';
  const safeClientName = escapeEmailHtml(prealert.clientName);
  const safeClientEmail = escapeEmailHtml(prealert.clientEmail);
  const safeTracking = escapeEmailHtml(prealert.trackingNumber);
  const safeStore = escapeEmailHtml(prealert.storeName);
  const safeDesc = escapeEmailHtml(prealert.description);
  const safeOtherConsignee = escapeEmailHtml(prealert.otherConsignee);
  const safeInvoiceFile = escapeEmailHtml(prealert.invoiceFileName);
  const safeWarehouse = escapeEmailHtml(prealert.warehouse);
  const safeService = escapeEmailHtml(prealert.serviceType || 'Aéreo');

  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/></head>
<body style="margin:0;padding:24px 12px;background-color:#EEF2F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #DBE4EE;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(11,39,55,0.08);">
    <tr>
      <td align="center" bgcolor="#0B2737" style="padding:20px 24px;background-color:#0B2737;background-image:linear-gradient(135deg,#0B2737 0%,#12435E 100%);">
        <div style="display:inline-block;background-color:#FFFFFF;padding:7px 16px;border-radius:10px;">
          <img src="https://www.jrscargocr.com/logo.png" alt="JRS Cargo" height="36" style="height:36px;width:auto;display:block;border:0;" />
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:26px 28px 22px;background-color:#FFFFFF;">
        <div style="text-align:center;margin-bottom:14px;">
          <span style="display:inline-block;padding:6px 16px;border-radius:999px;background-color:${serviceBadgeColor};color:#FFFFFF;font-size:11.5px;font-weight:800;letter-spacing:0.08em;">NUEVA PREALERTA &middot; ${(prealert.serviceType || 'Aéreo').toUpperCase()}</span>
        </div>
        <h1 style="margin:0 0 14px;text-align:center;font-size:21px;line-height:1.25;font-weight:800;color:#0B2737;">Un cliente registró una nueva prealerta</h1>
        <p style="margin:0 0 18px;font-size:14px;color:#334155;line-height:1.6;">
          <strong>${safeClientName}</strong> (${safeClientEmail}) registró una nueva prealerta desde el Portal de Clientes.
        </p>

        ${
          prealert.holdPackage
            ? `<div style="padding:10px 14px;border-radius:10px;background-color:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:13px;font-weight:700;margin-bottom:16px;">&#9888; El cliente solicitó RETENER este paquete en bodega de origen.</div>`
            : ''
        }

        <div style="padding:16px 18px;border-radius:14px;background-color:#EBF5FB;border:1px solid #D6EAF8;margin-bottom:20px;">
          <p style="margin:0 0 4px;font-size:11px;font-weight:800;color:#12435E;text-transform:uppercase;letter-spacing:0.08em;">Número de Tracking</p>
          <p style="margin:0 0 12px;font-size:18px;font-weight:800;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;color:#0B2737;word-break:break-all;">${safeTracking}</p>
          <p style="margin:0 0 4px;font-size:13px;color:#334155;"><strong>Bodega:</strong> ${safeWarehouse} &middot; <strong>Modalidad:</strong> ${safeService}</p>
          <p style="margin:0 0 4px;font-size:13px;color:#334155;"><strong>Tienda:</strong> ${safeStore}</p>
          <p style="margin:0 0 4px;font-size:13px;color:#334155;"><strong>Descripción:</strong> ${safeDesc}</p>
          <p style="margin:0 0 4px;font-size:13px;color:#334155;"><strong>Valor declarado:</strong> $${prealert.declaredValueUsd.toFixed(2)} USD${prealert.estimatedWeightLbs > 0 ? ` &middot; <strong>Peso est.:</strong> ${prealert.estimatedWeightLbs} lb` : ''}</p>
          ${safeOtherConsignee ? `<p style="margin:4px 0 0;font-size:13px;color:#92400E;"><strong>Otro consignatario:</strong> ${safeOtherConsignee}</p>` : ''}
          ${safeInvoiceFile ? `<p style="margin:4px 0 0;font-size:12.5px;color:#059669;"><strong>Factura adjunta:</strong> ${safeInvoiceFile}</p>` : ''}
        </div>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <a href="https://www.jrscargocr.com/portal/prealertas" target="_blank" style="display:inline-block;padding:13px 30px;background-color:#0B2737;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;border-radius:12px;">Revisar en Prealertas de Clientes &rarr;</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:0 28px 20px;background-color:#FFFFFF;border-bottom:5px solid #F59E0B;">
        <div style="border-top:1px solid #E2E8F0;padding-top:14px;text-align:center;font-size:12px;color:#64748B;">
          <strong style="color:#0B2737;">JRS CARGO S.A.</strong><br/>Heredia, Costa Rica &middot; +506 7260-1238
        </div>
      </td>
    </tr>
  </table>
</body></html>`;

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user: smtpUser, pass: smtpPass },
  });

  await transporter.sendMail({
    from: `"JRS Cargo Portal" <${smtpUser}>`,
    to: adminTo,
    subject: `Nueva prealerta: ${prealert.clientName} (${prealert.trackingNumber})`,
    text: `Nueva prealerta registrada por ${prealert.clientName} (${prealert.clientEmail})\nTracking: ${prealert.trackingNumber}\nBodega: ${prealert.warehouse} (${prealert.serviceType || 'Aéreo'})\nTienda: ${prealert.storeName}\nDescripción: ${prealert.description}\nValor: $${prealert.declaredValueUsd.toFixed(2)} USD${prealert.holdPackage ? '\nSOLICITA RETENER PAQUETE' : ''}\n\nRevisar: https://www.jrscargocr.com/portal/prealertas`,
    html,
  });
}

export async function sendStageNotificationEmail(opts: {
  to: string;
  clientName: string;
  trackingNumber?: string;
  packages?: PortalNotificationLogPackage[];
  stage: PortalNotificationStage;
  description?: string;
  weight?: string;
  isTest?: boolean;
  throwIfUnconfigured?: boolean;
}): Promise<{ subject: string }> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD;
  if (!smtpUser || !smtpPass) {
    if (opts.throwIfUnconfigured) {
      throw new Error('El servidor de correo SMTP no está configurado en este entorno.');
    }
    return { subject: '' };
  }

  const pkgList: PortalNotificationLogPackage[] =
    opts.packages && opts.packages.length > 0
      ? opts.packages
      : opts.trackingNumber
      ? [{ trackingNumber: opts.trackingNumber, description: opts.description, weight: opts.weight }]
      : [];

  if (pkgList.length === 0) return { subject: '' };

  const isMulti = pkgList.length > 1;
  const firstName = (opts.clientName || 'Cliente').trim().split(' ')[0] || 'Cliente';
  const isReadyCr = opts.stage === 'disponible';
  const isMiami = opts.stage === 'bodega_origen';
  const subjectPrefix = opts.isTest ? '[PRUEBA] ' : '';
  const subjectTitle = isReadyCr
    ? isMulti
      ? `Tus ${pkgList.length} paquetes están Listos para retirar en CR`
      : 'Tu paquete está Listo para retirar en CR'
    : isMiami
    ? isMulti
      ? `Tus ${pkgList.length} paquetes fueron recibidos en Bodega Miami`
      : 'Tu paquete fue recibido en Bodega Miami'
    : isMulti
    ? `Tus ${pkgList.length} paquetes están En Tránsito hacia Costa Rica`
    : 'Tu paquete está En Tránsito hacia Costa Rica';
  const fullSubject = `${subjectPrefix}${subjectTitle}`;
  const headline = subjectTitle;
  const bodyCopy = isReadyCr
    ? isMulti
      ? `Te confirmamos que tus ${pkgList.length} paquetes fueron recibidos en nuestra bodega en Costa Rica y ya se encuentran listos para retirar o coordinar entrega.`
      : 'Te confirmamos que tu paquete fue recibido en nuestra bodega en Costa Rica y ya se encuentra listo para retirar o coordinar entrega.'
    : isMiami
    ? isMulti
      ? `Te confirmamos que tus ${pkgList.length} paquetes fueron recibidos en nuestra bodega en Miami y pronto serán despachados hacia Costa Rica.`
      : 'Te confirmamos que tu paquete fue recibido en nuestra bodega en Miami y pronto será despachado hacia Costa Rica.'
    : isMulti
    ? `Te informamos que tus ${pkgList.length} paquetes salieron de nuestra bodega de origen y ya se encuentran en tránsito hacia Costa Rica.`
    : 'Te informamos que tu paquete salió de nuestra bodega de origen y ya se encuentra en tránsito hacia Costa Rica.';
  const primaryAccent = isReadyCr ? '#059669' : isMiami ? '#12435E' : '#0B2737';
  const badgeDotColor = isReadyCr ? '#A7F3D0' : isMiami ? '#7DD3FC' : '#FACC15';
  const badgeText = isReadyCr
    ? 'LISTO PARA RETIRAR EN CR'
    : isMiami
    ? 'RECIBIDO EN BODEGA MIAMI'
    : 'EN TRÁNSITO';
  const lineLeftColor = isReadyCr ? '#059669' : isMiami ? '#E2E8F0' : '#0B2737';
  const lineRightColor = isReadyCr ? '#059669' : '#E2E8F0';

  const step1Bg = isMiami ? '#12435E' : '#FFFFFF';
  const step1Border = isReadyCr ? '#059669' : isMiami ? '#12435E' : '#0B2737';
  const step1Color = isMiami ? '#FFFFFF' : isReadyCr ? '#059669' : '#0B2737';
  const step1Icon = isMiami ? '&#9679;' : '&#10003;';

  const step2Bg = isReadyCr ? '#FFFFFF' : isMiami ? '#FFFFFF' : '#0B2737';
  const step2Border = isReadyCr ? '#059669' : isMiami ? '#CBD5E1' : '#0B2737';
  const step2Color = isReadyCr ? '#059669' : isMiami ? '#94A3B8' : '#FFFFFF';
  const step2Icon = isReadyCr ? '&#10003;' : '&#9992;';
  const step2TextWeight = isMiami ? '600' : '800';
  const step2TextColor = isMiami ? '#64748B' : '#0B2737';

  const trackingRowsHtml = pkgList
    .map(
      (p, idx) => `
      <div style="${idx > 0 ? 'margin-top:8px;padding-top:8px;border-top:1px solid #F1F5F9;' : ''}">
        <p style="margin:0;font-size:${isMulti ? '15.5px' : '19px'};font-weight:800;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;color:#0B2737;letter-spacing:0.03em;word-break:break-all;">${escapeEmailHtml(p.trackingNumber)}</p>
      </div>`
    )
    .join('');

  const ctaUrl = isMulti
    ? 'https://www.jrscargocr.com/portal/paquetes'
    : `https://www.jrscargocr.com/portal/rastreo?number=${encodeURIComponent(pkgList[0].trackingNumber)}`;
  const ctaLabel = isMulti ? 'Ver mis paquetes en el Portal &rarr;' : 'Ver seguimiento en mi Portal &rarr;';

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="color-scheme" content="light"/>
  <meta name="supported-color-schemes" content="light"/>
</head>
<body style="margin:0;padding:24px 12px;background-color:#F4F6F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;color-scheme:light;supported-color-schemes:light;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
    <!-- Header limpio con paleta y logo original -->
    <tr>
      <td align="center" bgcolor="#0B2737" style="padding:20px 24px;background-color:#0B2737;border-bottom:3px solid #F59E0B;">
        <div style="display:inline-block;background-color:#FFFFFF;padding:7px 16px;border-radius:10px;">
          <img src="https://www.jrscargocr.com/logo.png" alt="JRS Cargo" height="34" style="height:34px;width:auto;display:block;border:0;" />
        </div>
      </td>
    </tr>

    <!-- Cuerpo principal -->
    <tr>
      <td bgcolor="#FFFFFF" style="padding:28px 28px 24px;background-color:#FFFFFF;">
        <div style="text-align:center;margin-bottom:14px;">
          <span style="display:inline-block;padding:6px 15px;border-radius:999px;background-color:${primaryAccent};color:#FFFFFF;font-size:11px;font-weight:800;letter-spacing:0.08em;">
            <span style="color:${badgeDotColor};">&#9679;</span>&nbsp;&nbsp;${badgeText}
          </span>
        </div>

        <h1 style="margin:0 0 18px;text-align:center;font-size:21px;line-height:1.3;font-weight:800;color:#0B2737;">${headline}</h1>

        <p style="margin:0 0 6px;font-size:15px;font-weight:700;color:#0B2737;">Hola, ${escapeEmailHtml(firstName)}:</p>
        <p style="margin:0 0 24px;font-size:14px;color:#475569;line-height:1.6;">${bodyCopy}</p>

        <!-- Barra visual limpia de 3 pasos -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
          <tr>
            <td width="24%" align="center" valign="top">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td align="center" valign="middle" width="40" height="40" bgcolor="${step1Bg}" style="width:40px;height:40px;border-radius:999px;background-color:${step1Bg};border:2px solid ${step1Border};color:${step1Color};font-size:16px;font-weight:800;line-height:40px;">${step1Icon}</td>
                </tr>
              </table>
              <p style="margin:8px 0 0;font-size:11px;font-weight:${isMiami ? '800' : '700'};color:${isMiami ? '#12435E' : '#0B2737'};line-height:1.3;">En bodega<br/>de origen</p>
            </td>
            <td width="14%" valign="top" style="padding-top:19px;">
              <div style="height:3px;background-color:${lineLeftColor};border-radius:3px;"></div>
            </td>
            <td width="24%" align="center" valign="top">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td align="center" valign="middle" width="40" height="40" bgcolor="${step2Bg}" style="width:40px;height:40px;border-radius:999px;background-color:${step2Bg};border:2px solid ${step2Border};color:${step2Color};font-size:16px;font-weight:800;line-height:40px;">${step2Icon}</td>
                </tr>
              </table>
              <p style="margin:8px 0 0;font-size:11px;font-weight:${step2TextWeight};color:${step2TextColor};line-height:1.3;">En tránsito</p>
            </td>
            <td width="14%" valign="top" style="padding-top:19px;">
              <div style="height:3px;background-color:${lineRightColor};border-radius:3px;"></div>
            </td>
            <td width="24%" align="center" valign="top">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td align="center" valign="middle" width="40" height="40" bgcolor="${isReadyCr ? '#059669' : '#FFFFFF'}" style="width:40px;height:40px;border-radius:999px;background-color:${isReadyCr ? '#059669' : '#FFFFFF'};border:2px solid ${isReadyCr ? '#059669' : '#CBD5E1'};color:${isReadyCr ? '#FFFFFF' : '#94A3B8'};font-size:14px;font-weight:800;line-height:40px;">&#9679;</td>
                </tr>
              </table>
              <p style="margin:8px 0 0;font-size:11px;font-weight:${isReadyCr ? '800' : '600'};color:${isReadyCr ? '#059669' : '#64748B'};line-height:1.3;">En Costa Rica</p>
            </td>
          </tr>
        </table>

        <!-- Tarjeta blanca de alto contraste para Tracking(s) -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border:1px solid #CBD5E1;border-left:4px solid ${primaryAccent};border-radius:12px;background-color:#FFFFFF;">
          <tr>
            <td bgcolor="#FFFFFF" style="padding:16px 20px;background-color:#FFFFFF;text-align:center;border-radius:12px;">
              <p style="margin:0 0 8px;font-size:10.5px;font-weight:800;color:#64748B;text-transform:uppercase;letter-spacing:0.1em;">${isMulti ? `Números de Tracking (${pkgList.length})` : 'Número de Tracking'}</p>
              ${trackingRowsHtml}
            </td>
          </tr>
        </table>

        <!-- Botón CTA -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center">
              <a href="${ctaUrl}" target="_blank" style="display:inline-block;padding:13px 32px;background-color:#0B2737;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;border-radius:10px;">${ctaLabel}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Pie de página -->
    <tr>
      <td bgcolor="#FFFFFF" style="padding:0 28px 22px;background-color:#FFFFFF;border-bottom:4px solid #0B2737;">
        <div style="border-top:1px solid #E2E8F0;padding-top:16px;text-align:center;font-size:12px;color:#64748B;line-height:1.6;">
          <strong style="color:#0B2737;font-size:12.5px;">JRS CARGO S.A.</strong><br/>
          Heredia, Costa Rica &middot; <a href="https://wa.me/50672601238" style="color:#12435E;text-decoration:none;font-weight:600;">+506 7260-1238</a><br/>
          <span style="display:inline-block;margin-top:4px;font-size:11px;color:#94A3B8;">Puedes gestionar o desactivar estas alertas desde <a href="https://www.jrscargocr.com/portal/perfil" style="color:#12435E;text-decoration:underline;">Mi Perfil</a>.</span>
        </div>
      </td>
    </tr>
  </table>
</body></html>`;

  const plainTrackings = pkgList.map(p => `- ${p.trackingNumber}`).join('\n');

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: { user: smtpUser, pass: smtpPass },
  });

  try {
    await transporter.sendMail({
      from: `"JRS Cargo" <${smtpUser}>`,
      to: opts.to,
      subject: fullSubject,
      text: `Hola, ${firstName}:\n\n${bodyCopy}\n\n${isMulti ? 'Números de Tracking' : 'Número de Tracking'}:\n${plainTrackings}\n\nVer en el portal: ${ctaUrl}\n\nJRS CARGO S.A.\nHeredia, Costa Rica · +506 7260-1238`,
      html,
    });
  } finally {
    transporter.close();
  }

  return { subject: fullSubject };
}

export async function recordPortalRegistrationEvent(event: {
  clientId?: string;
  name: string;
  email: string;
  phone?: string;
  lockerCode?: string;
  source: 'register' | 'activate';
}): Promise<void> {
  try {
    const ops = await loadPortalOpsState();
    const list: PortalRegistrationEvent[] = Array.isArray(ops.recentRegistrations)
      ? [...ops.recentRegistrations]
      : [];
    const entry: PortalRegistrationEvent = {
      id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      clientId: event.clientId,
      name: event.name,
      email: event.email.trim().toLowerCase(),
      phone: event.phone,
      lockerCode: event.lockerCode,
      source: event.source,
      registeredAtIso: new Date().toISOString(),
      seen: false,
    };
    ops.recentRegistrations = [entry, ...list].slice(0, 300);
    await savePortalOpsState(ops);

    const notifyAdmin = ops.adminSettings?.notifyAdminOnNewRegistration !== false;
    const alertEmail = (ops.adminSettings?.adminAlertEmail || PORTAL_ADMIN_EMAIL).trim();
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASSWORD;
    if (notifyAdmin && alertEmail && smtpUser && smtpPass && event.source === 'register') {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: { user: smtpUser, pass: smtpPass },
      });
      try {
        await transporter.sendMail({
          from: `"JRS Cargo Portal" <${smtpUser}>`,
          to: alertEmail,
          subject: `Nuevo cliente registrado en el Portal: ${event.name}`,
          text: `Se ha registrado un nuevo cliente en el Portal de Clientes:\n\nNombre: ${event.name}\nCorreo: ${event.email}\nTeléfono: ${event.phone || '—'}\nCasillero: ${event.lockerCode || '—'}\n\nVer en el Portal Admin: https://www.jrscargocr.com/portal/ajustes`,
        });
      } finally {
        transporter.close();
      }
    }
  } catch (err) {
    console.error('recordPortalRegistrationEvent error:', err);
  }
}

export async function notifyPackageStageIfSubscribed(opts: {
  trackingNumber: string;
  rawClientName?: string;
  rawClientCode?: string;
  stage: PortalNotificationStage;
  description?: string;
  weight?: string;
}): Promise<void> {
  const trk = opts.trackingNumber.trim();
  if (!trk) return;
  const trkUpper = trk.toUpperCase();

  const [accountsState, opsState, rawClients] = await Promise.all([
    loadPortalAccountsState(),
    loadPortalOpsState(),
    getClients().catch(() => []),
  ]);

  if (opsState.notificationsPaused) return;

  const notifiedStages = { ...(opsState.notifiedStages || {}) };
  const already = Array.isArray(notifiedStages[trkUpper]) ? notifiedStages[trkUpper] : [];
  if (already.includes(opts.stage)) return;

  const claimsMap = opsState.claims || {};
  const claim = claimsMap[trkUpper];
  const accountsMap = accountsState.accounts || {};

  // Construir lista unificada de destinatarios (clientes registrados en Supabase + cuentas activadas en portal)
  const recipientsByEmail = new Map<
    string,
    { clientId: string; email: string; name: string; lockerCode: string }
  >();

  for (const acct of Object.values(accountsMap)) {
    const email = (acct?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@') || email.includes('pendiente@')) continue;
    recipientsByEmail.set(email, {
      clientId: acct.clientId || '',
      email,
      name: acct.name || 'Cliente',
      lockerCode: acct.lockerCode || '',
    });
  }

  for (const c of (rawClients || []) as Array<{ id?: string; name?: string; email?: string }>) {
    const name = String(c.name || '').trim();
    const email = String(c.email || '').trim().toLowerCase();
    if (!name || name.startsWith('SYSTEM_') || !email || !email.includes('@') || email.includes('pendiente@')) {
      continue;
    }
    if (!recipientsByEmail.has(email)) {
      const acct = accountsMap[email];
      recipientsByEmail.set(email, {
        clientId: String(c.id || ''),
        email,
        name,
        lockerCode: acct?.lockerCode || '',
      });
    }
  }

  const matchedRecipients = Array.from(recipientsByEmail.values()).filter(rec => {
    if (isPackageExcludedForClient(opsState, trkUpper, rec.email, rec.clientId)) return false;
    const acct = accountsMap[rec.email];
    // Activas por defecto para todos los clientes salvo que el cliente las haya desactivado
    if (acct?.notifications?.enabled === false) return false;
    if (opts.stage === 'bodega_origen' && acct?.notifications?.onMiamiReceived === false) return false;
    if (opts.stage === 'en_transito' && acct?.notifications?.onInTransit === false) return false;
    if (opts.stage === 'disponible' && acct?.notifications?.onReadyInCr === false) return false;

    if (
      claim &&
      ((rec.clientId && claim.clientId === rec.clientId) ||
        claim.clientEmail.toLowerCase() === rec.email)
    ) {
      return true;
    }
    if (claim) return false;

    const pseudo: PortalClientSession = {
      clientId: rec.clientId,
      email: rec.email,
      name: rec.name,
      lockerCode: rec.lockerCode,
    };
    return matchesClientOwner(pseudo, opts.rawClientName, opts.rawClientCode);
  });

  if (matchedRecipients.length === 0) return;

  // Marcar antes de enviar para evitar duplicados concurrentes
  notifiedStages[trkUpper] = [...already, opts.stage];
  opsState.notifiedStages = notifiedStages;
  const logs: PortalNotificationLog[] = Array.isArray(opsState.notificationLogs)
    ? [...opsState.notificationLogs]
    : [];

  for (const rec of matchedRecipients) {
    const pkgEntry: PortalNotificationLogPackage = {
      trackingNumber: trk,
      description: opts.description,
      weight: opts.weight,
    };
    try {
      const { subject } = await sendStageNotificationEmail({
        to: rec.email,
        clientName: rec.name,
        packages: [pkgEntry],
        stage: opts.stage,
        throwIfUnconfigured: true,
      });
      logs.unshift({
        id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sentAtIso: new Date().toISOString(),
        to: rec.email,
        clientName: rec.name,
        stage: opts.stage,
        subject,
        packages: [pkgEntry],
        status: 'sent',
        trigger: 'auto',
      });
    } catch (err) {
      console.error('Notification email error:', err);
      logs.unshift({
        id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sentAtIso: new Date().toISOString(),
        to: rec.email,
        clientName: rec.name,
        stage: opts.stage,
        packages: [pkgEntry],
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Error al enviar correo',
        trigger: 'auto',
      });
    }
  }

  opsState.notificationLogs = logs.slice(0, MAX_NOTIFICATION_LOGS);
  await savePortalOpsState(opsState);
}

async function checkAndNotifyRecentInTransit(
  items: PortalPackageItem[],
  opsState: PortalOpsState,
  session: PortalClientSession
): Promise<void> {
  if (opsState.notificationsPaused) return;

  const emailLower = (session.email || '').trim().toLowerCase();
  if (!emailLower) return;

  const notifiedStages = { ...(opsState.notifiedStages || {}) };
  const pendingToNotify = items.filter(pkg => {
    const trkUp = pkg.trackingNumber.toUpperCase();
    const sent = Array.isArray(notifiedStages[trkUp]) ? notifiedStages[trkUp] : [];
    return !sent.includes('en_transito');
  });

  if (pendingToNotify.length === 0) return;

  const accountsState = await loadPortalAccountsState();
  const acct = accountsState.accounts?.[emailLower];
  if (!acct?.email || acct.notifications?.enabled === false || acct.notifications?.onInTransit === false) return;

  // Agrupar paquetes del mismo manifiesto/AWB en un solo correo (sin mencionar el número de manifiesto)
  const groupedByManifest = new Map<string, PortalPackageItem[]>();
  for (const pkg of pendingToNotify) {
    const manifestKey = (pkg.manifestAwb || pkg.manifestCode || '').trim().toUpperCase();
    const groupKey = manifestKey ? `MANIFEST:${manifestKey}` : `SINGLE:${pkg.trackingNumber.toUpperCase()}`;
    const existingGroup = groupedByManifest.get(groupKey) || [];
    existingGroup.push(pkg);
    groupedByManifest.set(groupKey, existingGroup);
  }

  const logs: PortalNotificationLog[] = Array.isArray(opsState.notificationLogs)
    ? [...opsState.notificationLogs]
    : [];

  for (const [, groupPkgs] of Array.from(groupedByManifest.entries()).slice(0, 3)) {
    const pkgEntries: PortalNotificationLogPackage[] = groupPkgs.map(pkg => ({
      trackingNumber: pkg.trackingNumber,
      description: pkg.description,
      weight: pkg.weight ? `${pkg.weight} ${pkg.weightUnit || 'lbs'}`.trim() : undefined,
    }));

    for (const pkg of groupPkgs) {
      const trkUp = pkg.trackingNumber.toUpperCase();
      const sent = Array.isArray(notifiedStages[trkUp]) ? notifiedStages[trkUp] : [];
      if (!sent.includes('en_transito')) {
        notifiedStages[trkUp] = [...sent, 'en_transito'];
      }
    }
    opsState.notifiedStages = notifiedStages;

    try {
      const { subject } = await sendStageNotificationEmail({
        to: acct.email,
        clientName: acct.name,
        packages: pkgEntries,
        stage: 'en_transito',
        throwIfUnconfigured: true,
      });
      logs.unshift({
        id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sentAtIso: new Date().toISOString(),
        to: acct.email,
        clientName: acct.name,
        stage: 'en_transito',
        subject,
        packages: pkgEntries,
        status: 'sent',
        trigger: 'auto',
      });
    } catch (err) {
      logs.unshift({
        id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sentAtIso: new Date().toISOString(),
        to: acct.email,
        clientName: acct.name,
        stage: 'en_transito',
        packages: pkgEntries,
        status: 'error',
        errorMessage: err instanceof Error ? err.message : 'Error al enviar correo',
        trigger: 'auto',
      });
    }
  }

  opsState.notificationLogs = logs.slice(0, MAX_NOTIFICATION_LOGS);
  await savePortalOpsState(opsState);
}

let autoNotifyInFlight: Promise<{
  paused: boolean;
  pendingFound: number;
  sentCount: number;
  errorCount: number;
}> | null = null;

export async function runAutomaticPortalNotifications(options?: {
  maxGroups?: number;
}): Promise<{
  paused: boolean;
  pendingFound: number;
  sentCount: number;
  errorCount: number;
}> {
  if (autoNotifyInFlight) {
    return autoNotifyInFlight;
  }

  const task = (async () => {
    const ops = await loadPortalOpsState();
    if (ops.notificationsPaused) {
      return { paused: true, pendingFound: 0, sentCount: 0, errorCount: 0 };
    }

    const [{ packages, receptions }, accountsState, rawClients] = await Promise.all([
      getAllPortalPackagesForAdmin({ forceRefresh: true }),
      loadPortalAccountsState(),
      getClients().catch(() => []),
    ]);

    const accountsMap = accountsState.accounts || {};
    const claimsList = Object.values(ops.claims || {});
    const allKnownPackages = [...packages, ...receptions];
    const notifiedStages: Record<string, string[]> = { ...(ops.notifiedStages || {}) };

    const pendingGroupsMap = new Map<
      string,
      {
        id: string;
        to: string;
        clientName: string;
        stage: PortalNotificationStage;
        packages: PortalNotificationLogPackage[];
      }
    >();

    for (const c of (rawClients || []) as Array<{ id?: string; name?: string; email?: string }>) {
      const name = String(c.name || '').trim();
      const email = String(c.email || '').trim().toLowerCase();
      if (!name || name.startsWith('SYSTEM_') || !email || !email.includes('@') || email.includes('pendiente@')) {
        continue;
      }

      const acct = accountsMap[email];
      if (acct?.notifications?.enabled === false) continue;

      const cid = String(c.id || '');
      const pseudoSession: PortalClientSession = {
        clientId: cid,
        email,
        name,
        lockerCode: acct?.lockerCode || '',
      };

      const clientClaims = claimsList.filter(
        cl => (cid && cl.clientId === cid) || cl.clientEmail.toLowerCase() === email
      );
      const claimedSet = new Set(clientClaims.map(cl => cl.trackingNumber.toUpperCase()));

      const matchedPkgs = allKnownPackages.filter(p => {
        const trkUp = p.trackingNumber.toUpperCase();
        if (isPackageExcludedForClient(ops, trkUp, email, cid)) return false;
        if (claimedSet.has(trkUp)) return true;
        if (ops.claims && ops.claims[trkUp]) return false;
        return matchesClientOwner(pseudoSession, p.clientName, p.clientCode);
      });

      for (const p of matchedPkgs) {
        if (
          p.statusKey !== 'bodega_origen' &&
          p.statusKey !== 'en_transito' &&
          p.statusKey !== 'disponible'
        ) {
          continue;
        }
        if (p.statusKey === 'bodega_origen' && acct?.notifications?.onMiamiReceived === false) continue;
        if (p.statusKey === 'en_transito' && acct?.notifications?.onInTransit === false) continue;
        if (p.statusKey === 'disponible' && acct?.notifications?.onReadyInCr === false) continue;

        const trkUp = p.trackingNumber.toUpperCase();
        const sent = Array.isArray(notifiedStages[trkUp]) ? notifiedStages[trkUp] : [];
        if (sent.includes(p.statusKey)) continue;

        const manifestKey =
          p.statusKey === 'en_transito'
            ? (p.manifestAwb || p.manifestCode || '').trim().toUpperCase() || 'SIN_LOTE'
            : p.statusKey === 'bodega_origen'
            ? 'BODEGA_MIAMI'
            : 'BODEGA_CR';
        const groupId = `${email}::${p.statusKey}::${manifestKey}`;
        const existing = pendingGroupsMap.get(groupId);
        const pkgEntry: PortalNotificationLogPackage = {
          trackingNumber: p.trackingNumber,
          description: p.description,
          weight: p.weight ? `${p.weight} ${p.weightUnit || 'lbs'}`.trim() : undefined,
        };
        if (existing) {
          if (!existing.packages.some(x => x.trackingNumber.toUpperCase() === trkUp)) {
            existing.packages.push(pkgEntry);
          }
        } else {
          pendingGroupsMap.set(groupId, {
            id: groupId,
            to: email,
            clientName: name,
            stage: p.statusKey,
            packages: [pkgEntry],
          });
        }
      }
    }

    const groups = Array.from(pendingGroupsMap.values());
    if (groups.length === 0) {
      return { paused: false, pendingFound: 0, sentCount: 0, errorCount: 0 };
    }

    const maxGroups = options?.maxGroups ?? 60;
    const targetGroups = groups.slice(0, maxGroups);
    const logs: PortalNotificationLog[] = Array.isArray(ops.notificationLogs)
      ? [...ops.notificationLogs]
      : [];

    let sentCount = 0;
    let errorCount = 0;

    for (const group of targetGroups) {
      try {
        const { subject } = await sendStageNotificationEmail({
          to: group.to,
          clientName: group.clientName,
          packages: group.packages,
          stage: group.stage,
          throwIfUnconfigured: true,
        });

        for (const pkg of group.packages) {
          const trkUp = pkg.trackingNumber.toUpperCase();
          const sent = Array.isArray(notifiedStages[trkUp]) ? notifiedStages[trkUp] : [];
          if (!sent.includes(group.stage)) {
            notifiedStages[trkUp] = [...sent, group.stage];
          }
        }

        logs.unshift({
          id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sentAtIso: new Date().toISOString(),
          to: group.to,
          clientName: group.clientName,
          stage: group.stage,
          subject,
          packages: group.packages,
          status: 'sent',
          trigger: 'auto',
        });
        sentCount++;
      } catch (err) {
        logs.unshift({
          id: `nlog-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sentAtIso: new Date().toISOString(),
          to: group.to,
          clientName: group.clientName,
          stage: group.stage,
          packages: group.packages,
          status: 'error',
          errorMessage: err instanceof Error ? err.message : 'Error al enviar correo automático',
          trigger: 'auto',
        });
        errorCount++;
      }
    }

    ops.notifiedStages = notifiedStages;
    ops.notificationLogs = logs.slice(0, MAX_NOTIFICATION_LOGS);
    await savePortalOpsState(ops);

    return {
      paused: false,
      pendingFound: groups.length,
      sentCount,
      errorCount,
    };
  })().finally(() => {
    autoNotifyInFlight = null;
  });

  autoNotifyInFlight = task;
  return task;
}

// =========================================================================
// AUTO-ASIGNACIÓN DE PREALERTAS + CREACIÓN AUTOMÁTICA EN WORLDBOX (AÉREO)
// =========================================================================

type CachedIndividualTracking = {
  found: boolean;
  expiresAt: number;
  snapshot?: {
    trackingNumber: string;
    description?: string;
    weight?: string;
    weightUnit?: string;
    originWarehouse?: string;
    statusLabel?: string;
    updatedAt?: string;
    images?: Array<{ id?: number | string; url: string }>;
  };
};

const wbIndividualTrackingCache = new Map<string, CachedIndividualTracking>();
const WB_INDIVIDUAL_TTL_MS = 2 * 60 * 1000; // 2 min

async function fetchIndividualWorldboxTrackingCached(
  trackingNumber: string
): Promise<CachedIndividualTracking['snapshot'] | null> {
  const trkUpper = (trackingNumber || '').trim().toUpperCase();
  if (!trkUpper || trkUpper.length < 5) return null;

  const now = Date.now();
  const cached = wbIndividualTrackingCache.get(trkUpper);
  if (cached && cached.expiresAt > now) {
    return cached.found ? cached.snapshot || null : null;
  }

  const apiToken = (process.env.TRACKING_API_TOKEN || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  if (!apiToken) return null;

  const apiBase = process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';
  try {
    const res = await fetch(`${apiBase}/tracking/${encodeURIComponent(trkUpper)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });
    if (!res.ok) {
      wbIndividualTrackingCache.set(trkUpper, { found: false, expiresAt: now + WB_INDIVIDUAL_TTL_MS });
      return null;
    }
    const data = await res.json();
    const pkg = data?.package || data?.data?.package;
    const rawTimeline = Array.isArray(data?.timeline) ? data.timeline : [];
    const isRouteDispatchNoise = (text: unknown): boolean => {
      const lower = String(text || '').toLowerCase();
      return lower.includes('programado en ruta') || lower.includes('ruta para despacho');
    };
    const timeline = rawTimeline.filter(
      (evt: { status?: string; description?: string }) =>
        !isRouteDispatchNoise(`${evt?.status || ''} ${evt?.description || ''}`)
    );
    if (!pkg && timeline.length === 0) {
      wbIndividualTrackingCache.set(trkUpper, { found: false, expiresAt: now + WB_INDIVIDUAL_TTL_MS });
      return null;
    }

    const latestEventDate =
      timeline.length > 0 && timeline[0]?.date ? String(timeline[0].date) : undefined;
    const earliestEventDate =
      timeline.length > 0 && timeline[timeline.length - 1]?.date
        ? String(timeline[timeline.length - 1].date)
        : undefined;
    const rawImages = Array.isArray(pkg?.fotos)
      ? pkg.fotos
      : Array.isArray(pkg?.images)
      ? pkg.images
      : undefined;

    const rawPkgStatus = pkg?.statusLabel || pkg?.status || '';
    const safeStatusLabel = !isRouteDispatchNoise(rawPkgStatus) && rawPkgStatus
      ? rawPkgStatus
      : timeline[0]?.status
      ? timeline[0].status
      : 'Recibido en Bodega Miami';

    const snapshot: NonNullable<CachedIndividualTracking['snapshot']> = {
      trackingNumber: String(pkg?.tracking || pkg?.trackingNumber || trkUpper).trim(),
      description: String(pkg?.description || 'Paquete recibido en bodega').trim(),
      weight: pkg?.weight !== undefined && pkg?.weight !== null ? String(pkg.weight) : '0',
      weightUnit: String(pkg?.weightUnit || 'lbs'),
      originWarehouse: String(pkg?.originWarehouse || pkg?.origin || 'Miami, Florida').trim(),
      statusLabel: String(safeStatusLabel).trim(),
      updatedAt: latestEventDate || earliestEventDate || new Date().toISOString(),
      images: rawImages,
    };

    wbIndividualTrackingCache.set(trkUpper, {
      found: true,
      expiresAt: now + WB_INDIVIDUAL_TTL_MS,
      snapshot,
    });
    return snapshot;
  } catch {
    return null;
  }
}

export async function syncPrealertsWithWorldboxTracking(
  prealerts: PortalPrealert[],
  opsState: PortalOpsState,
  wbPackages?: Array<Record<string, unknown>>,
  localInventory?: Array<Record<string, unknown>>,
  maxIndividualChecks = 8
): Promise<{
  assignedCount: number;
  arrivalByTracking: Map<string, string>;
}> {
  const arrivalByTracking = new Map<string, string>();
  if (!Array.isArray(prealerts) || prealerts.length === 0) {
    return { assignedCount: 0, arrivalByTracking };
  }

  const wbList = wbPackages || (await fetchWorldboxPackagesCached(false)).data || [];
  const localList = localInventory || (await getInventoryCached(false)) || [];

  const wbByTrk = new Map<string, Record<string, unknown>>();
  for (const p of wbList) {
    const t = String(p.trackingNumber || '').trim().toUpperCase();
    if (t) wbByTrk.set(t, p);
  }

  const localByTrk = new Map<string, Record<string, unknown>>();
  for (const item of localList) {
    if (String(item.status || '') === 'Eliminado') continue;
    const t = String(item.id || '').trim().toUpperCase();
    if (t && !t.startsWith('__JRS_')) localByTrk.set(t, item);
  }

  opsState.claims = opsState.claims || {};
  let changed = false;
  let assignedCount = 0;
  let individualChecks = 0;

  for (const pr of prealerts) {
    if (pr.status === 'Cancelada') continue;
    const trk = (pr.trackingNumber || '').trim();
    if (!trk || trk.length < 5) continue;
    const trkUpper = trk.toUpperCase();
    const emailLower = (pr.clientEmail || '').trim().toLowerCase();
    if (!emailLower) continue;

    // Respetar exclusiones manuales del admin y asignaciones existentes a otro cliente
    if (isPackageExcludedForClient(opsState, trkUpper, emailLower, pr.clientId)) continue;
    const existingClaim = opsState.claims[trkUpper];
    if (
      existingClaim &&
      existingClaim.clientEmail.toLowerCase() !== emailLower &&
      (!pr.clientId || existingClaim.clientId !== pr.clientId)
    ) {
      continue;
    }

    const wbMatch = wbByTrk.get(trkUpper);
    const localMatch = localByTrk.get(trkUpper);

    if (wbMatch || localMatch) {
      const dt = String(
        wbMatch?.createdAt ||
          wbMatch?.receivedAt ||
          wbMatch?.updatedAt ||
          localMatch?.received_date ||
          localMatch?.created_at ||
          ''
      ).trim();
      if (dt) arrivalByTracking.set(trkUpper, dt);

      if (!existingClaim) {
        opsState.claims[trkUpper] = {
          trackingNumber: trk,
          clientId: pr.clientId || '',
          clientEmail: emailLower,
          clientName: pr.clientName || 'Cliente',
          claimedAtIso: new Date().toISOString(),
          description: String(wbMatch?.description || pr.description || 'Paquete prealertado').trim(),
          weight: wbMatch?.weight !== undefined && wbMatch?.weight !== null ? String(wbMatch.weight) : String(localMatch?.weight || '0'),
          weightUnit: String(wbMatch?.weightUnit || 'lbs'),
          originWarehouse: String(wbMatch?.originWarehouse || wbMatch?.origin || pr.warehouse || 'Miami, Florida'),
          statusLabel: String(wbMatch?.status || localMatch?.status || 'Recibido en Bodega Miami'),
          updatedAt: dt || new Date().toISOString(),
          images: Array.isArray(wbMatch?.images)
            ? (wbMatch.images as Array<{ id?: number | string; url: string }>)
            : undefined,
        };
        changed = true;
        assignedCount++;
      }
      continue;
    }

    // Si aún no está en /packages ni en Bodega CR, consultar /tracking/<trk> individual en Worldbox
    if (individualChecks < maxIndividualChecks) {
      individualChecks++;
      const snap = await fetchIndividualWorldboxTrackingCached(trkUpper);
      if (snap) {
        if (snap.updatedAt) arrivalByTracking.set(trkUpper, snap.updatedAt);
        if (!existingClaim) {
          opsState.claims[trkUpper] = {
            trackingNumber: snap.trackingNumber || trk,
            clientId: pr.clientId || '',
            clientEmail: emailLower,
            clientName: pr.clientName || 'Cliente',
            claimedAtIso: new Date().toISOString(),
            description:
              snap.description && !/proceso de recepci/i.test(snap.description)
                ? snap.description
                : pr.description || snap.description || 'Paquete en proceso de recepción',
            weight: snap.weight || '0',
            weightUnit: snap.weightUnit || 'lbs',
            originWarehouse: snap.originWarehouse || pr.warehouse || 'Miami, Florida',
            statusLabel: snap.statusLabel || 'Recibido en Bodega Miami',
            updatedAt: snap.updatedAt || new Date().toISOString(),
            images: snap.images,
          };
          changed = true;
          assignedCount++;
        }
      }
    }
  }

  if (changed) {
    await savePortalOpsState(opsState).catch(err =>
      console.error('Error saving auto-assigned prealert claims:', err)
    );
  }

  return { assignedCount, arrivalByTracking };
}

let wbPrealertSessionCache: { token: string; expiresAt: number } | null = null;

function inferCourierFromTrackingOrStore(storeName?: string, trackingNumber?: string): string {
  const trk = (trackingNumber || '').trim().toUpperCase();
  if (trk.startsWith('TBA')) return 'Amazon Logistics';
  if (trk.startsWith('1Z')) return 'UPS';
  if (/^(92|93|94|420)/.test(trk)) return 'USPS';
  if (trk.startsWith('SWX')) return 'SwiftX';
  if (trk.startsWith('1LS') || trk.startsWith('LS')) return 'LaserShip';
  if (trk.startsWith('D100')) return 'OnTrac';
  if (/^\d{12,15}$/.test(trk)) return 'FedEx';

  const cleanStore = (storeName || '').trim();
  const lower = cleanStore.toLowerCase();
  if (lower.includes('amazon')) return 'Amazon Logistics';
  if (lower === 'usps' || lower.includes('postal')) return 'USPS';
  if (lower === 'ups') return 'UPS';
  if (lower.includes('fedex')) return 'FedEx';
  if (lower.includes('dhl')) return 'DHL';
  if (lower.includes('swiftx')) return 'SwiftX';
  if (cleanStore) return cleanStore;
  return 'Amazon Logistics';
}

function getDefaultExpectedArrivalDateCr(): string {
  const now = new Date();
  const cr = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  cr.setUTCDate(cr.getUTCDate() + 1);
  return cr.toISOString().slice(0, 10);
}

async function getWorldboxServiceToken(forceRefresh = false): Promise<string | null> {
  const identifier = (process.env.WORLDBOX_USER || '').trim();
  const password = (process.env.WORLDBOX_PASSWORD || '').trim();
  if (!identifier || !password) return null;

  if (!forceRefresh && wbPrealertSessionCache && wbPrealertSessionCache.expiresAt > Date.now()) {
    return wbPrealertSessionCache.token;
  }

  const apiBase = process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';
  const res = await fetch(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ identifier, password }),
    cache: 'no-store',
  });
  if (!res.ok) return null;
  const data = await res.json().catch(() => ({}));
  const token = String(data?.token || data?.accessToken || data?.jwt || '').trim();
  if (!token) return null;

  wbPrealertSessionCache = { token, expiresAt: Date.now() + 4 * 60 * 60 * 1000 };
  return token;
}

export async function createWorldboxAirPrealertFromPortal(
  prealert: PortalPrealert
): Promise<{ synced: boolean; note?: string }> {
  if ((prealert.serviceType || 'Aéreo') !== 'Aéreo') {
    return { synced: false, note: 'Solo prealertas aéreas se crean automáticamente en Worldbox.' };
  }

  const identifier = (process.env.WORLDBOX_USER || '').trim();
  const password = (process.env.WORLDBOX_PASSWORD || '').trim();
  if (!identifier || !password) {
    return { synced: false, note: 'WORLDBOX_USER / WORLDBOX_PASSWORD no configuradas en Vercel.' };
  }

  const apiBase = process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';
  const buildForm = () => {
    const formData = new FormData();
    formData.append('trackingNumber', prealert.trackingNumber.trim());
    formData.append('countryId', '2'); // Estados Unidos (Miami)
    formData.append('courier', inferCourierFromTrackingOrStore(prealert.storeName, prealert.trackingNumber));
    formData.append(
      'expectedDate',
      prealert.expectedArrivalDate && /^\d{4}-\d{2}-\d{2}$/.test(prealert.expectedArrivalDate)
        ? prealert.expectedArrivalDate
        : getDefaultExpectedArrivalDateCr()
    );
    formData.append('consignatario', (prealert.otherConsignee || prealert.clientName || '').trim());
    formData.append('deliveryType', '1'); // Retirar en Sucursal
    formData.append('tipoEnvio', 'aereo');
    formData.append('notes', '');
    formData.append(
      'details',
      JSON.stringify([
        {
          descripcion: (prealert.description || 'PRODUCTO').trim(),
          valor: Math.max(1, Number(prealert.declaredValueUsd) || 1),
          cantidad: 1,
          url: '',
        },
      ])
    );
    const hold = Boolean(prealert.holdPackage);
    formData.append('retener', hold ? '1' : '0');
    if (hold) {
      formData.append('tipoRetencionId', '5');
      formData.append('notaRetencion', 'SOLICITADO POR CLIENTE EN PORTAL');
    }
    return formData;
  };

  try {
    let token = await getWorldboxServiceToken(false);
    if (!token) return { synced: false, note: 'No se pudo iniciar sesión en Worldbox.' };

    let res = await fetch(`${apiBase}/prealerts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: buildForm(),
      cache: 'no-store',
    });

    if (res.status === 401 || res.status === 403) {
      token = await getWorldboxServiceToken(true);
      if (!token) return { synced: false, note: 'Sesión de Worldbox expirada.' };
      res = await fetch(`${apiBase}/prealerts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        body: buildForm(),
        cache: 'no-store',
      });
    }

    const respText = await res.text();
    if (res.ok || /exist|duplicad|ya registrad/i.test(respText)) {
      return { synced: true };
    }
    return { synced: false, note: respText.slice(0, 140) || `HTTP ${res.status}` };
  } catch (err) {
    return {
      synced: false,
      note: err instanceof Error ? err.message : 'Error de conexión con Worldbox.',
    };
  }
}
