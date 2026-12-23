import { NextResponse } from 'next/server';
import { getInventoryItem, getInvoicedWeightForTracking } from '@/lib/supabase';
import { extractCompanyAndClient, extractDeliveryAgentInfo, InventoryHistoryEvent } from '@/lib/billing';

export const dynamic = 'force-dynamic';

// Cache for Worldbox packages list (60 seconds TTL)
type WorldboxPackageListItem = {
  trackingNumber?: string;
  tenantName?: string;
  clientName?: string;
  clientCode?: string;
  consignatario?: string;
  weight?: number | string;
  weightUnit?: string;
  description?: string;
  originWarehouse?: string;
  originCountry?: string;
  origin?: string;
  images?: Array<{ id?: number | string; url: string }>;
};

let cachedPackages: WorldboxPackageListItem[] = [];
let lastCacheTime = 0;

async function getWorldboxPackages(apiToken: string): Promise<WorldboxPackageListItem[]> {
  const now = Date.now();
  if (cachedPackages.length > 0 && (now - lastCacheTime < 60000)) {
    return cachedPackages;
  }
  try {
    const res = await fetch('https://worldboxcr.com/api/jrscargo/packages', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiToken}`,
        'Content-Type': 'application/json'
      },
      next: { revalidate: 60 }
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        cachedPackages = data;
        lastCacheTime = Date.now();
      }
      return cachedPackages;
    }
  } catch (e) {
    console.error('Error fetching Worldbox packages list:', e);
  }
  return cachedPackages;
}

interface RawTimelineEvent {
  date?: string;
  status?: string;
  description?: string;
  icon?: string;
}

function getOriginWarehouseInfo(
  originHint?: string,
  rawTimeline?: RawTimelineEvent[],
  weightUnitHint?: string
): {
  status: string;
  description: string;
  statusLabel: string;
  stageKey: string;
} {
  const timelineText = Array.isArray(rawTimeline)
    ? rawTimeline.map(e => `${e.status || ''} ${e.description || ''}`).join(' ')
    : '';
  const combinedOrigin = `${originHint || ''} ${timelineText}`.toLowerCase();

  if (
    combinedOrigin.includes('madrid') ||
    combinedOrigin.includes('españa') ||
    combinedOrigin.includes('espana') ||
    combinedOrigin.includes('spain')
  ) {
    return {
      status: 'Paquete recibido y procesado en Bodega Madrid',
      description: 'Recibido, pesado y procesado en nuestro centro de distribución en Madrid.',
      statusLabel: 'En Bodega Madrid',
      stageKey: 'STAGE_ORIGIN_MAD'
    };
  }

  if (
    combinedOrigin.includes('china') ||
    combinedOrigin.includes('shenzhen') ||
    combinedOrigin.includes('guangzhou') ||
    combinedOrigin.includes('hong kong') ||
    combinedOrigin.includes('yiwu') ||
    combinedOrigin.includes('beijing') ||
    combinedOrigin.includes('shanghai')
  ) {
    return {
      status: 'Paquete recibido y procesado en Bodega de China',
      description: 'Recibido, pesado y procesado en nuestro centro de distribución en China.',
      statusLabel: 'En Bodega de China',
      stageKey: 'STAGE_ORIGIN_CHN'
    };
  }

  // Fallback if originHint was empty and package weight unit is kg (used by Madrid warehouse in Worldbox)
  if (!originHint && String(weightUnitHint || '').toLowerCase() === 'kg') {
    return {
      status: 'Paquete recibido y procesado en Bodega Madrid',
      description: 'Recibido, pesado y procesado en nuestro centro de distribución en Madrid.',
      statusLabel: 'En Bodega Madrid',
      stageKey: 'STAGE_ORIGIN_MAD'
    };
  }

  return {
    status: 'Paquete recibido y procesado en Bodega Miami',
    description: 'Recibido, pesado y procesado en nuestro centro de distribución en Miami.',
    statusLabel: 'En Bodega Miami',
    stageKey: 'STAGE_ORIGIN_MIA'
  };
}

function normalizeAndDeduplicateTimeline(
  rawTimeline: RawTimelineEvent[],
  isRegisteredInCR: boolean,
  isDeliveredInCR: boolean,
  localItem: {
    status?: string;
    created_at?: string;
    updated_at?: string;
    received_date?: string;
    history?: InventoryHistoryEvent[];
  } | null,
  originHint?: string,
  weightUnitHint?: string
): { timeline: Array<{ date: string; status: string; description: string; icon: string }>; stageKeys: Set<string> } {
  const originInfo = getOriginWarehouseInfo(originHint, rawTimeline, weightUnitHint);

  let originDate = '';
  let transitDate = '';
  let hasOriginEvent = false;
  let hasTransitEvent = false;

  // Scan Worldbox timeline (newest-first or oldest-first) and map strictly to the 2 allowed Worldbox stages:
  // 1) Paquete recibido y procesado en Bodega Miami (o Madrid / China)
  // 2) En tránsito hacia Costa Rica
  // Ignore: "Paquete registrado en el sistema", "Aduanas", "Nacionalizado", "Oficina Central", "Por entregar" from Worldbox.
  for (const evt of rawTimeline) {
    const rawStatus = (evt.status || evt.description || '').trim();
    const rawDesc = (evt.description || '').trim();
    if (!rawStatus) continue;

    const combined = `${rawStatus} ${rawDesc}`.toLowerCase();
    const date = evt.date || '';

    // Ignore internal Worldbox route-scheduling statuses ("Paquete WR ... fue programado en ruta para despacho ...")
    if (
      combined.includes('programado en ruta') ||
      combined.includes('ruta para despacho')
    ) {
      continue;
    }

    // Ignore initial "registrado en el sistema" / "creado" noise
    if (combined.includes('creado') || combined.includes('registrado en el sistema')) {
      if (!originDate && date) originDate = date;
      continue;
    }

    // Any Worldbox transit / manifest / flight / customs / nationalized / premature-CR event -> "En tránsito hacia Costa Rica"
    if (
      combined.includes('tránsito') ||
      combined.includes('transito') ||
      combined.includes('manifiesto') ||
      combined.includes('vuelo') ||
      combined.includes('despachado') ||
      combined.includes('en camino') ||
      combined.includes('embarcado') ||
      combined.includes('aduana') ||
      combined.includes('nacionalizado') ||
      combined.includes('oficina central') ||
      combined.includes('sede central') ||
      combined.includes('por entregar') ||
      combined.includes('cambio de estatus') ||
      combined.includes('entregado')
    ) {
      hasTransitEvent = true;
      // Prefer the earliest transit departure date when multiple Worldbox post-departure events exist
      if (date && (!transitDate || Date.parse(date) < Date.parse(transitDate))) {
        transitDate = date;
      }
      continue;
    }

    // Received at origin warehouse (Miami / Madrid / China)
    if (
      combined.includes('miami') ||
      combined.includes('madrid') ||
      combined.includes('españa') ||
      combined.includes('espana') ||
      combined.includes('china') ||
      combined.includes('bodega origen') ||
      combined.includes('recibido en bodega') ||
      combined.includes('recibido y procesado') ||
      combined.includes('warehouse')
    ) {
      hasOriginEvent = true;
      if (date && (!originDate || Date.parse(date) < Date.parse(originDate))) {
        originDate = date;
      }
      continue;
    }
  }

  // If Worldbox has transit events, it also passed through the origin warehouse
  if (hasTransitEvent && !hasOriginEvent) {
    hasOriginEvent = true;
  }

  const seenStages = new Set<string>();
  const deduped: Array<{ date: string; status: string; description: string; icon: string }> = [];

  // 4. Paquete Entregado — ONLY when marked as delivered in /admin (local_inventory)
  if (isRegisteredInCR && localItem) {
    const agentInfo = extractDeliveryAgentInfo(localItem);

    if (isDeliveredInCR) {
      seenStages.add('STAGE_JRS_DELIVERED');
      deduped.push({
        date: agentInfo.deliveredAt || localItem.updated_at || localItem.created_at || new Date().toISOString(),
        status: 'Paquete Entregado',
        description: agentInfo.deliveredBy
          ? `El paquete fue entregado exitosamente al cliente por ${agentInfo.deliveredBy}.`
          : 'El paquete ha sido entregado exitosamente al cliente.',
        icon: 'circle'
      });
    }

    // 3. Paquete en Bodega Central — ONLY when registered in /admin (local_inventory)
    seenStages.add('STAGE_JRS_BODEGA_CENTRAL');
    deduped.push({
      date: agentInfo.receivedAt || localItem.received_date || localItem.created_at || new Date().toISOString(),
      status: 'Paquete en Bodega Central',
      description: agentInfo.receivedBy
        ? `Recibido y registrado en Bodega Central de JRS Cargo por ${agentInfo.receivedBy}.`
        : 'Recibido y disponible en nuestra Bodega Central de JRS Cargo en Costa Rica.',
      icon: 'warehouse'
    });
  }

  // 2. En tránsito hacia Costa Rica (from Worldbox)
  if (hasTransitEvent) {
    seenStages.add('STAGE_IN_TRANSIT');
    deduped.push({
      date: transitDate,
      status: 'En tránsito hacia Costa Rica',
      description: 'El paquete salió de la bodega de origen y viaja hacia Costa Rica.',
      icon: 'plane'
    });
  }

  // 1. Paquete recibido y procesado en Bodega Miami / Madrid / China (from Worldbox)
  if (hasOriginEvent) {
    seenStages.add(originInfo.stageKey);
    deduped.push({
      date: originDate,
      status: originInfo.status,
      description: originInfo.description,
      icon: 'warehouse'
    });
  }

  return { timeline: deduped, stageKeys: seenStages };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawNumber = searchParams.get('number');
  const isListReq = searchParams.get('list') === 'true' || searchParams.get('all') === 'true';

  const apiToken = (process.env.TRACKING_API_TOKEN || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
  if (!apiToken) {
    return NextResponse.json(
      { error: 'Servicio de rastreo no configurado en el servidor.' },
      { status: 503 }
    );
  }

  if (!apiToken) {
    return NextResponse.json({ error: 'System configuration error' }, { status: 500 });
  }

  if (isListReq) {
    const list = (await getWorldboxPackages(apiToken)) || [];
    return NextResponse.json({ success: true, count: list.length, data: list });
  }

  if (!rawNumber) {
    return NextResponse.json({ error: 'Tracking number is required' }, { status: 400 });
  }

  // Clean invisible scanner control characters (GS1 \x1d, etc.) and whitespace
  let trackingNumber = rawNumber.replace(/[\x00-\x1F\x7F\s]+/g, '').trim();
  if (!trackingNumber) {
    return NextResponse.json({ error: 'Tracking number is required' }, { status: 400 });
  }

  try {
    // 1. Calling the tracking endpoint for timeline, weight, fotos, status
    const [initialRes, packagesList] = await Promise.all([
      fetch(`https://worldboxcr.com/api/jrscargo/tracking/${encodeURIComponent(trackingNumber)}`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${apiToken}`,
          'Content-Type': 'application/json'
        },
        cache: 'no-store'
      }),
      getWorldboxPackages(apiToken)
    ]);

    let res = initialRes;

    // Fallback 1: If barcode gun included USPS 420XXXXX / 420XXXXXXXXX ZIP routing prefix or matches a package in packagesList
    if (!res.ok) {
      const strippedUSPS = trackingNumber
        .replace(/^420(?:\d{9}|\d{5})(?=9\d{14,})/i, '')
        .replace(/^420\d{5}/i, '');
      let candidateTracking = strippedUSPS !== trackingNumber && strippedUSPS.length >= 8 ? strippedUSPS : '';

      if (!candidateTracking && packagesList && packagesList.length > 0) {
        const upperInput = trackingNumber.toUpperCase();
        const foundInList = packagesList.find(p => {
          const t = (p.trackingNumber || '').trim().toUpperCase();
          if (!t || t.length < 8) return false;
          return t === upperInput || upperInput.endsWith(t) || t.endsWith(upperInput);
        });
        if (foundInList?.trackingNumber) {
          candidateTracking = foundInList.trackingNumber.trim();
        }
      }

      if (candidateTracking && candidateTracking.toUpperCase() !== trackingNumber.toUpperCase()) {
        const retryRes = await fetch(`https://worldboxcr.com/api/jrscargo/tracking/${encodeURIComponent(candidateTracking)}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiToken}`,
            'Content-Type': 'application/json'
          },
          cache: 'no-store'
        });
        if (retryRes.ok) {
          res = retryRes;
          trackingNumber = candidateTracking;
        }
      }
    }
    
    if (!res.ok) {
      // Fallback 1.5: If Worldbox individual /tracking endpoint failed or rate-limited during bulk scan,
      // check if the package exists in the Worldbox /packages list (which contains exact weight & metadata)
      if (packagesList && packagesList.length > 0) {
        const cleanSearch = trackingNumber.trim().toUpperCase();
        const strippedSearch = cleanSearch
          .replace(/^420(?:\d{9}|\d{5})(?=9\d{14,})/i, '')
          .replace(/^420\d{5}/i, '');
        const matchedFromList = packagesList.find(p => {
          const pt = (p.trackingNumber || '').trim().toUpperCase();
          if (!pt || pt.length < 6) return false;
          return (
            pt === cleanSearch ||
            pt === strippedSearch ||
            pt.endsWith(cleanSearch) ||
            cleanSearch.endsWith(pt) ||
            (strippedSearch.length >= 8 && (pt.endsWith(strippedSearch) || strippedSearch.endsWith(pt)))
          );
        });

        if (matchedFromList) {
          const resolvedTrk = (matchedFromList.trackingNumber || trackingNumber).trim();
          const { company: resolvedComp } = extractCompanyAndClient(
            matchedFromList.consignatario || matchedFromList.clientName,
            matchedFromList.tenantName,
            matchedFromList.clientCode,
            matchedFromList.clientName
          );

          let listLocalItem = null;
          try {
            listLocalItem = await getInventoryItem(resolvedTrk);
          } catch {
            // ignore
          }
          const isRegCR = Boolean(listLocalItem && listLocalItem.status && listLocalItem.status !== 'Eliminado');
          const isDelCR = Boolean(isRegCR && String(listLocalItem.status).toLowerCase().includes('entregad'));
          const fallbackOrigin = getOriginWarehouseInfo(
            matchedFromList.originWarehouse || matchedFromList.origin || '',
            [],
            matchedFromList.weightUnit || 'lbs'
          );
          const { timeline: fallbackTimeline } = normalizeAndDeduplicateTimeline(
            [{ date: '', status: fallbackOrigin.status, description: fallbackOrigin.description }],
            isRegCR,
            isDelCR,
            listLocalItem,
            matchedFromList.originWarehouse || matchedFromList.origin || '',
            matchedFromList.weightUnit || 'lbs'
          );

          return NextResponse.json({
            trackingNumber: resolvedTrk,
            status: 'SUCCESS',
            localItem: listLocalItem || null,
            rawData: {
              package: {
                tracking: resolvedTrk,
                consignatario: matchedFromList.consignatario || matchedFromList.clientName || 'Desconocido',
                clientName: matchedFromList.clientName,
                clientCode: matchedFromList.clientCode,
                tenantName: matchedFromList.tenantName,
                company: resolvedComp,
                provider: resolvedComp,
                weight: matchedFromList.weight ?? 0,
                weightUnit: matchedFromList.weightUnit || 'lbs',
                description: matchedFromList.description || '',
                origin: matchedFromList.originWarehouse || matchedFromList.origin || '',
                originWarehouse: matchedFromList.originWarehouse || '',
                fotos: Array.isArray(matchedFromList.images) ? matchedFromList.images : [],
                statusLabel: isDelCR
                  ? 'Paquete Entregado'
                  : isRegCR
                  ? 'Paquete en Bodega Central'
                  : fallbackOrigin.status,
              },
              timeline: fallbackTimeline,
            },
          });
        }
      }

      // Fallback 2: Check if package already exists in local Supabase inventory
      try {
        const localFallback = await getInventoryItem(trackingNumber);

        if (localFallback) {
          const resolvedCode = String(localFallback.id || trackingNumber);
          const isDelivered = String(localFallback.status || '').toLowerCase().includes('entregad');
          const { timeline } = normalizeAndDeduplicateTimeline(
            Array.isArray(localFallback.history)
              ? localFallback.history.map((h: { date?: string; action?: string }) => ({
                  date: h.date || '',
                  status: h.action || 'En Bodega',
                  description: ''
                }))
              : [],
            true,
            isDelivered,
            localFallback
          );

          return NextResponse.json({
            trackingNumber: resolvedCode,
            status: 'SUCCESS',
            localItem: localFallback,
            rawData: {
              package: {
                tracking: resolvedCode,
                consignatario: localFallback.client || 'Desconocido',
                company: localFallback.company || 'JRS CARGO',
                provider: localFallback.company || 'JRS CARGO',
                weight: String(localFallback.weight || '0').replace(/[^\d.]/g, '') || '0',
                weightUnit: String(localFallback.weight || '').toLowerCase().includes('kg') ? 'kg' : 'lbs',
                statusLabel: isDelivered ? 'Paquete Entregado' : 'Paquete en Bodega Central',
                description: 'Paquete registrado en Bodega Central de JRS Cargo'
              },
              timeline
            }
          });
        }
      } catch {
        // Ignore local fallback error
      }

      console.error('Tracking API error:', res.status, await res.text());
      if (res.status === 404) {
        return NextResponse.json(
          { error: 'No encontramos ese número de guía en el sistema. Verifica que esté bien escrito o intenta nuevamente más tarde.' },
          { status: 404 }
        );
      }
      if (res.status === 401 || res.status === 403) {
        return NextResponse.json(
          { error: 'La API de rastreo rechazó la autenticación (401/403). Verifica que TRACKING_API_TOKEN en Vercel sea el token válido sin espacios extra.' },
          { status: 502 }
        );
      }
      return NextResponse.json(
        { error: `El servicio de rastreo respondió con error (${res.status}). Intenta nuevamente en unos minutos.` },
        { status: res.status }
      );
    }

    const data = await res.json();
    
    // 2. Match package in Worldbox packages list to extract exact tenantName, clientCode & authoritative weight
    if (data.package && packagesList && packagesList.length > 0) {
      const cleanSearch = trackingNumber.trim().toUpperCase();
      const matched = packagesList.find(p => {
        const pt = (p.trackingNumber || '').trim().toUpperCase();
        return pt === cleanSearch || pt.endsWith(cleanSearch) || cleanSearch.endsWith(pt);
      });
      
      if (matched) {
        data.package.tenantName = matched.tenantName;
        data.package.clientName = matched.clientName;
        data.package.clientCode = matched.clientCode;

        // Respaldo y verificación de peso desde la lista oficial de Worldbox (/packages)
        const currentWeightNum = parseFloat(String(data.package.weight ?? '0').replace(/[^\d.]/g, '')) || 0;
        const matchedWeightNum = parseFloat(String(matched.weight ?? '0').replace(/[^\d.]/g, '')) || 0;
        if (currentWeightNum <= 0 && matchedWeightNum > 0) {
          data.package.weight = matched.weight;
          data.package.weightUnit = matched.weightUnit || data.package.weightUnit || 'lbs';
        } else if (!data.package.weightUnit && matched.weightUnit) {
          data.package.weightUnit = matched.weightUnit;
        }

        if (matched.originWarehouse) {
          data.package.originWarehouse = matched.originWarehouse;
          data.package.origin = matched.originWarehouse;
        } else if (matched.origin) {
          data.package.origin = matched.origin;
        }

        const currentDesc = String(data.package.description || '').trim();
        const matchedDesc = String(matched.description || '').trim();
        if (matchedDesc && (!currentDesc || /proceso de recepci/i.test(currentDesc))) {
          data.package.description = matchedDesc;
        }

        if (Array.isArray(matched.images) && matched.images.length > 0) {
          const existingFotos: Array<{ id?: number | string; url: string }> = Array.isArray(data.package.fotos)
            ? data.package.fotos
            : [];
          const seenUrls = new Set(existingFotos.map(f => String(f?.url || '').trim()).filter(Boolean));
          const mergedFotos = [...existingFotos];
          for (const img of matched.images) {
            const u = String(img?.url || '').trim();
            if (u && !seenUrls.has(u)) {
              seenUrls.add(u);
              mergedFotos.push(img);
            }
          }
          data.package.fotos = mergedFotos;
        }
        
        const { company: resolvedCompany } = extractCompanyAndClient(
          data.package.consignatario || matched.consignatario || matched.clientName,
          matched.tenantName,
          matched.clientCode,
          matched.clientName
        );
        data.package.provider = resolvedCompany;
        data.package.company = resolvedCompany;

        const genericCompanies = ['JRS CARGO', 'ATLANTIC IMPORTS', 'JR LOGISTICS', 'TRINITY BOX'];
        const isGenericClientName = genericCompanies.includes((matched.clientName || '').trim().toUpperCase());
        
        if (matched.clientName && (!data.package.consignatario || !isGenericClientName)) {
          if (!data.package.consignatario) {
            data.package.consignatario = matched.clientName;
          }
        }
      }
    }

    // 3. Local Costa Rica inventory status check & timeline deduplication
    let localItem = null;
    try {
      localItem = await getInventoryItem(trackingNumber);
    } catch (e) {
      console.error('Error fetching local inventory for tracking:', e);
    }

    const isRegisteredInCR = Boolean(localItem && localItem.status && localItem.status !== 'Eliminado');
    const isDeliveredInCR = Boolean(
      isRegisteredInCR && String(localItem.status).toLowerCase().includes('entregad')
    );

    if (!data.package) {
      data.package = { tracking: trackingNumber };
    }

    const rawTimeline: RawTimelineEvent[] = Array.isArray(data.timeline) ? data.timeline : [];
    const originHint = String(
      data.package.originWarehouse || data.package.origin || data.package.warehouse || ''
    ).trim();
    const weightUnitHint = String(data.package.weightUnit || '').trim();
    const originInfo = getOriginWarehouseInfo(originHint, rawTimeline, weightUnitHint);

    const { timeline: cleanTimeline, stageKeys } = normalizeAndDeduplicateTimeline(
      rawTimeline,
      isRegisteredInCR,
      isDeliveredInCR,
      localItem,
      originHint,
      weightUnitHint
    );

    data.timeline = cleanTimeline;

    // Only show "Paquete en Bodega Central" (or "Paquete Entregado") once registered in /admin (local_inventory)
    if (isDeliveredInCR) {
      data.package.statusLabel = 'Paquete Entregado';
    } else if (isRegisteredInCR) {
      data.package.statusLabel = 'Paquete en Bodega Central';
    } else if (stageKeys.has('STAGE_IN_TRANSIT')) {
      data.package.statusLabel = 'En tránsito hacia Costa Rica';
    } else {
      const rawStatusLabel = String(data.package.statusLabel || '').toLowerCase();
      if (
        rawStatusLabel.includes('tránsito') ||
        rawStatusLabel.includes('transito') ||
        rawStatusLabel.includes('manifiesto') ||
        rawStatusLabel.includes('vuelo') ||
        rawStatusLabel.includes('aduana') ||
        rawStatusLabel.includes('nacionalizado') ||
        rawStatusLabel.includes('sede central') ||
        rawStatusLabel.includes('oficina central') ||
        rawStatusLabel.includes('por entregar') ||
        rawStatusLabel.includes('entregado')
      ) {
        data.package.statusLabel = 'En tránsito hacia Costa Rica';
      } else {
        data.package.statusLabel = originInfo.status;
      }
    }

    // Si el paquete ya fue facturado (excluyendo Compra en Sitio Web y Entrega Puerta a Puerta), usar su peso facturado
    try {
      const invW = await getInvoicedWeightForTracking(trackingNumber);
      if (invW) {
        data.package.weight = invW.weight;
        data.package.weightUnit = invW.weightUnit;
        data.package.hasInvoicedWeight = true;
        if (localItem && typeof localItem === 'object') {
          (localItem as Record<string, unknown>).weight = invW.displayWeight;
        }
      }
    } catch {
      // Keep Worldbox weight on fallback
    }

    return NextResponse.json(
      {
        trackingNumber,
        status: 'SUCCESS',
        localItem: localItem || null,
        rawData: data
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );

  } catch (error) {
    console.error('Error fetching tracking data:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
