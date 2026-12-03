import { NextResponse } from 'next/server';
import { verifySignedCookie } from '@/lib/auth';
import { getPortalClientFromRequest, isPortalAdminSession } from '@/lib/portal-auth';
import { getAllPortalPackagesForAdmin, PortalPackageItem } from '@/lib/portal-data';

export const dynamic = 'force-dynamic';

type BulkStatusCategory =
  | 'worldbox_bodega'
  | 'en_transito'
  | 'bodega_cr'
  | 'entregado'
  | 'no_recibido';

export interface BulkTrackingResultItem {
  input: string;
  matchedTracking?: string;
  statusCategory: BulkStatusCategory;
  statusLabel: string;
  clientName?: string;
  company?: string;
  originWarehouse?: string;
  weight?: string;
  manifestCode?: string;
  manifestAwb?: string;
  description?: string;
  updatedAt?: string;
}

function normalizeTrackingCore(raw: string): string {
  const alnum = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^420\d{20,}$/.test(alnum)) {
    const rest = alnum.slice(8);
    if (rest.length >= 12) return rest;
  }
  return alnum;
}

async function isAuthorizedAdmin(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)jrs_admin_auth=([^;]*)/);
  if (match) {
    const adminUser = await verifySignedCookie(decodeURIComponent(match[1]));
    if (adminUser) return true;
  }
  const portalClient = await getPortalClientFromRequest(request);
  if (portalClient && isPortalAdminSession(portalClient)) {
    return true;
  }
  return false;
}

// Caché en memoria (60s) para consultas individuales a /tracking/{number}
const SINGLE_LOOKUP_TTL_MS = 60_000;
const singleLookupCache = new Map<
  string,
  { value: Partial<BulkTrackingResultItem> | null; expiresAt: number }
>();

async function lookupSingleInWorldbox(
  tracking: string,
  apiBase: string,
  apiToken: string,
  forceRefresh = false
): Promise<Partial<BulkTrackingResultItem> | null> {
  const cacheKey = tracking.toUpperCase();
  if (!forceRefresh) {
    const cached = singleLookupCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }
  }

  const fetchOne = async (code: string) => {
    const res = await fetch(`${apiBase}/tracking/${encodeURIComponent(code)}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json().catch(() => null);
  };

  try {
    let raw = await fetchOne(tracking);
    if (!raw) {
      const stripped = normalizeTrackingCore(tracking);
      if (stripped && stripped !== tracking.toUpperCase() && stripped.length >= 10) {
        raw = await fetchOne(stripped);
      }
    }
    if (!raw) {
      singleLookupCache.set(cacheKey, { value: null, expiresAt: Date.now() + SINGLE_LOOKUP_TTL_MS });
      return null;
    }

    const pkg = raw?.package || raw?.data?.package || (raw?.trackingNumber || raw?.tracking ? raw : null);
    const timeline: Array<{ status?: string; description?: string; date?: string }> = Array.isArray(
      raw?.timeline
    )
      ? raw.timeline
      : Array.isArray(raw?.data?.timeline)
      ? raw.data.timeline
      : [];

    if (!pkg && timeline.length === 0) {
      singleLookupCache.set(cacheKey, { value: null, expiresAt: Date.now() + SINGLE_LOOKUP_TTL_MS });
      return null;
    }

    const timelineText = timeline
      .map(e => `${e.status || ''} ${e.description || ''}`)
      .join(' ')
      .toLowerCase();
    const statusText = `${String(
      pkg?.statusLabel || pkg?.status || pkg?.estado || raw?.statusLabel || ''
    ).toLowerCase()} ${timelineText}`;
    const hasManifest = Boolean(pkg?.manifestCode || pkg?.manifestAwb || pkg?.awb || pkg?.manifest);
    const isTransit =
      hasManifest ||
      statusText.includes('transito') ||
      statusText.includes('tránsito') ||
      statusText.includes('transit') ||
      statusText.includes('vuelo') ||
      statusText.includes('manifiesto') ||
      statusText.includes('aduana') ||
      statusText.includes('nacionalizad') ||
      statusText.includes('despachad') ||
      statusText.includes('embarcad');

    const weightVal =
      pkg?.weight !== undefined && pkg?.weight !== null && String(pkg.weight).trim() !== ''
        ? `${pkg.weight} ${pkg.weightUnit || 'lbs'}`.trim()
        : undefined;

    const originRaw = String(pkg?.originWarehouse || pkg?.origin || 'Miami').trim() || 'Miami';
    const isMiami = !originRaw.toLowerCase().includes('madrid') && !originRaw.toLowerCase().includes('china');
    const bodegaLabel = isMiami
      ? 'Recibido en Bodega Miami'
      : `Recibido en Bodega ${originRaw}`;

    const result: Partial<BulkTrackingResultItem> = {
      matchedTracking: String(pkg?.trackingNumber || pkg?.tracking || tracking).trim(),
      statusCategory: isTransit ? 'en_transito' : 'worldbox_bodega',
      statusLabel: isTransit ? 'En Tránsito a CR' : bodegaLabel,
      clientName:
        String(pkg?.consignatario || pkg?.consignee || pkg?.clientName || pkg?.client || '').trim() ||
        undefined,
      originWarehouse: originRaw,
      weight: weightVal,
      description: String(pkg?.description || '').trim() || undefined,
      updatedAt:
        String(pkg?.updatedAt || pkg?.createdAt || timeline[0]?.date || '').trim() || undefined,
    };

    singleLookupCache.set(cacheKey, { value: result, expiresAt: Date.now() + SINGLE_LOOKUP_TTL_MS });
    return result;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const authorized = await isAuthorizedAdmin(request);
    if (!authorized) {
      return NextResponse.json(
        { success: false, error: 'Acceso restringido a administradores.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawList: string[] = Array.isArray(body.trackings) ? body.trackings : [];
    const forceRefresh = Boolean(body.forceRefresh);
    // Verificar automáticamente contra /tracking/{number} de Worldbox para detectar paquetes ya recibidos en Bodega Miami
    const verifyMissing = body.verifyMissing !== false;

    const seen = new Set<string>();
    const trackings: string[] = [];
    for (const item of rawList) {
      const clean = String(item || '').trim();
      if (!clean || clean.length < 4) continue;
      const key = clean.toUpperCase();
      if (seen.has(key)) continue;
      seen.add(key);
      trackings.push(clean);
      if (trackings.length >= 1000) break;
    }

    if (trackings.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Ingresa al menos un número de tracking válido.' },
        { status: 400 }
      );
    }

    const { packages, receptions, apiWarning } = await getAllPortalPackagesForAdmin({ forceRefresh });

    // Indexar primero CR (receptions: Bodega CR / Entregado) y luego Worldbox (packages: Bodega / Tránsito)
    const exactMap = new Map<string, PortalPackageItem>();
    const coreMap = new Map<string, PortalPackageItem>();
    const coreList: Array<{ core: string; item: PortalPackageItem }> = [];

    const registerItem = (item: PortalPackageItem, overwrite = false) => {
      const upper = item.trackingNumber.trim().toUpperCase();
      if (!upper) return;
      if (overwrite || !exactMap.has(upper)) {
        exactMap.set(upper, item);
      }
      const core = normalizeTrackingCore(upper);
      if (core.length >= 8) {
        if (overwrite || !coreMap.has(core)) {
          coreMap.set(core, item);
        }
        coreList.push({ core, item });
      }
    };

    for (const p of packages) registerItem(p, false);
    for (const r of receptions) registerItem(r, true);

    const findMatch = (input: string): PortalPackageItem | undefined => {
      const upper = input.toUpperCase();
      const exact = exactMap.get(upper);
      if (exact) return exact;

      const core = normalizeTrackingCore(upper);
      if (core.length >= 8) {
        const byCore = coreMap.get(core);
        if (byCore) return byCore;
        if (core.length >= 10) {
          for (const entry of coreList) {
            if (
              entry.core.length >= 10 &&
              (entry.core.endsWith(core) || core.endsWith(entry.core))
            ) {
              return entry.item;
            }
          }
        }
      }
      return undefined;
    };

    const results: BulkTrackingResultItem[] = trackings.map(input => {
      const matched = findMatch(input);
      if (!matched) {
        return {
          input,
          statusCategory: 'no_recibido',
          statusLabel: 'Aún no recibido',
        };
      }

      let statusCategory: BulkStatusCategory = 'worldbox_bodega';
      let statusLabel = 'Recibido en Bodega Miami';
      if (matched.statusKey === 'entregado') {
        statusCategory = 'entregado';
        statusLabel = 'Entregado en CR';
      } else if (matched.statusKey === 'disponible') {
        statusCategory = 'bodega_cr';
        statusLabel = 'En Bodega CR';
      } else if (matched.statusKey === 'en_transito') {
        statusCategory = 'en_transito';
        statusLabel = 'En Tránsito a CR';
      } else if (
        matched.originWarehouse &&
        !matched.originWarehouse.toLowerCase().includes('miami')
      ) {
        statusLabel = `Recibido en Bodega ${matched.originWarehouse}`;
      }

      const weightText =
        matched.weight && matched.weight !== '—'
          ? `${matched.weight} ${matched.weightUnit || ''}`.trim()
          : undefined;

      return {
        input,
        matchedTracking: matched.trackingNumber,
        statusCategory,
        statusLabel,
        clientName: matched.clientName || undefined,
        company: matched.company || undefined,
        originWarehouse: matched.originWarehouse || undefined,
        weight: weightText,
        manifestCode: matched.manifestCode || undefined,
        manifestAwb: matched.manifestAwb || undefined,
        description: matched.description || undefined,
        updatedAt: matched.updatedAt || matched.processedAt || undefined,
      };
    });

    // Verificación automática contra /tracking/{number} de Worldbox para todos los no encontrados en /packages
    // Solo quedan en "Aún no recibido" los que realmente devuelven "Paquete no encontrado" en Worldbox
    if (verifyMissing) {
      const apiToken = (process.env.TRACKING_API_TOKEN || '')
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .replace(/^Bearer\s+/i, '')
        .trim();
      const apiBase = process.env.WORLDBOX_API_BASE_URL || 'https://worldboxcr.com/api/jrscargo';

      if (apiToken) {
        const missingIndices: number[] = [];
        for (let i = 0; i < results.length; i++) {
          if (results[i].statusCategory === 'no_recibido') {
            missingIndices.push(i);
          }
          if (missingIndices.length >= 150) break;
        }

        const BATCH_SIZE = 10;
        for (let start = 0; start < missingIndices.length; start += BATCH_SIZE) {
          const slice = missingIndices.slice(start, start + BATCH_SIZE);
          await Promise.all(
            slice.map(async idx => {
              const deep = await lookupSingleInWorldbox(
                results[idx].input,
                apiBase,
                apiToken,
                forceRefresh
              );
              if (deep) {
                results[idx] = {
                  ...results[idx],
                  ...deep,
                };
              }
            })
          );
        }
      }
    }

    const summary = {
      total: results.length,
      worldbox_bodega: results.filter(r => r.statusCategory === 'worldbox_bodega').length,
      en_transito: results.filter(r => r.statusCategory === 'en_transito').length,
      bodega_cr: results.filter(r => r.statusCategory === 'bodega_cr').length,
      entregado: results.filter(r => r.statusCategory === 'entregado').length,
      no_recibido: results.filter(r => r.statusCategory === 'no_recibido').length,
    };

    return NextResponse.json({
      success: true,
      summary,
      results,
      apiWarning,
    });
  } catch (err) {
    console.error('POST /api/tracking/bulk error:', err);
    return NextResponse.json(
      { success: false, error: 'Error consultando la lista de trackings.' },
      { status: 500 }
    );
  }
}
