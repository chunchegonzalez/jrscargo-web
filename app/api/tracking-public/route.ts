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

interface NormalizedTimelineEvent {
  date: string;
  status: string;
  description: string;
  icon: string;
  stageKey: string;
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
  const normalizedList: NormalizedTimelineEvent[] = [];
  const originInfo = getOriginWarehouseInfo(originHint, rawTimeline, weightUnitHint);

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

    // 1. Worldbox central office / nationalized / premature delivery statuses
    if (
      combined.includes('oficina central') ||
      combined.includes('sede central') ||
      combined.includes('nacionalizado') ||
      combined.includes('por entregar') ||
      combined.includes('cambio de estatus') ||
      combined.includes('entregado')
    ) {
      if (isRegisteredInCR) {
        normalizedList.push({
          date,
          status: 'Paquete nacionalizado en Costa Rica',
          description: 'Liberación aduanal completada y trasladado a bodega central.',
          icon: 'warehouse',
          stageKey: 'STAGE_CR_NATIONALIZED'
        });
      } else {
        normalizedList.push({
          date,
          status: 'Paquete nacionalizado — En tránsito a Bodega JRS',
          description: 'Proceso aduanal completado. En traslado hacia el inventario de Costa Rica.',
          icon: 'truck',
          stageKey: 'STAGE_CR_NATIONALIZED'
        });
      }
      continue;
    }

    // 2. Customs in Costa Rica
    if (combined.includes('aduana')) {
      normalizedList.push({
        date,
        status: 'Paquete en aduanas de Costa Rica',
        description: 'En proceso de revisión y desalmacenaje aduanal en Costa Rica.',
        icon: 'package',
        stageKey: 'STAGE_CR_CUSTOMS'
      });
      continue;
    }

    // 3. In transit / flight / manifest to Costa Rica
    if (
      combined.includes('tránsito') ||
      combined.includes('transito') ||
      combined.includes('manifiesto') ||
      combined.includes('vuelo') ||
      combined.includes('despachado') ||
      combined.includes('en camino') ||
      combined.includes('embarcado')
    ) {
      normalizedList.push({
        date,
        status: 'En tránsito hacia Costa Rica',
        description: 'El paquete salió de la bodega de origen y viaja hacia Costa Rica.',
        icon: 'plane',
        stageKey: 'STAGE_IN_TRANSIT'
      });
      continue;
    }

    // 4. Received at origin warehouse (Miami / Spain / China)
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
      const evtOrigin = getOriginWarehouseInfo(originHint || combined, rawTimeline, weightUnitHint);
      normalizedList.push({
        date,
        status: evtOrigin.status,
        description: evtOrigin.description,
        icon: 'warehouse',
        stageKey: originInfo.stageKey
      });
      continue;
    }

    // 5. Created / Registered in system
    if (combined.includes('creado') || combined.includes('registrado en el sistema')) {
      normalizedList.push({
        date,
        status: 'Paquete registrado en el sistema',
        description: 'Guía registrada inicialmente en plataforma.',
        icon: 'package',
        stageKey: 'STAGE_CREATED'
      });
      continue;
    }

    // 5. Fallback for any other custom event: clean duplicate description
    const cleanStatusKey = rawStatus.toLowerCase().replace(/[.\s]+$/g, '');
    const cleanDescKey = rawDesc.toLowerCase().replace(/[.\s]+$/g, '');
    normalizedList.push({
      date,
      status: rawStatus.replace(/\.$/, ''),
      description: cleanDescKey && cleanDescKey !== cleanStatusKey ? rawDesc : '',
      icon: evt.icon || 'package',
      stageKey: `CUSTOM_${cleanStatusKey}`
    });
  }

  // Deduplicate by stageKey while preserving newest-first order
  const seenStages = new Set<string>();
  const deduped: Array<{ date: string; status: string; description: string; icon: string }> = [];

  // Prepend official Costa Rica local inventory milestones if registered in CR
  if (isRegisteredInCR && localItem) {
    const agentInfo = extractDeliveryAgentInfo(localItem);

    if (isDeliveredInCR) {
      seenStages.add('STAGE_JRS_DELIVERED');
      deduped.push({
        date: agentInfo.deliveredAt || localItem.updated_at || localItem.created_at || new Date().toISOString(),
        status: 'Paquete Entregado',
        description: 'El paquete ha sido entregado exitosamente al cliente.',
        icon: 'circle'
      });
    }

    seenStages.add('STAGE_JRS_POR_ENTREGAR');
    deduped.push({
      date: agentInfo.receivedAt || localItem.received_date || localItem.created_at || new Date().toISOString(),
      status: 'Por Entregar — En Bodega Costa Rica',
      description: 'Disponible para entrega al cliente.',
      icon: 'warehouse'
    });
  }

  for (const item of normalizedList) {
    if (seenStages.has(item.stageKey)) continue;
    seenStages.add(item.stageKey);
    deduped.push({
      date: item.date,
      status: item.status,
      description: item.description,
      icon: item.icon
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
                statusLabel: isDelCR ? 'Entregado' : isRegCR ? 'Por Entregar' : 'En Bodega Miami',
              },
              timeline: [],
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
                statusLabel: isDelivered ? 'Entregado' : 'Por Entregar',
                description: 'Paquete registrado en inventario de Costa Rica'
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

    // Only show "Por Entregar" (or "Entregado") once registered in the Costa Rica inventory
    if (isDeliveredInCR) {
      data.package.statusLabel = 'Entregado';
    } else if (isRegisteredInCR) {
      data.package.statusLabel = 'Por Entregar';
    } else {
      // Not yet registered in Costa Rica inventory -> never show "Por Entregar" or "Entregado"
      if (stageKeys.has('STAGE_CR_NATIONALIZED') || stageKeys.has('STAGE_CR_CUSTOMS')) {
        data.package.statusLabel = 'En Tránsito a Bodega CR';
      } else if (stageKeys.has('STAGE_IN_TRANSIT')) {
        data.package.statusLabel = 'En Tránsito a Costa Rica';
      } else {
        const rawStatusLabel = String(data.package.statusLabel || '').toLowerCase();
        if (
          rawStatusLabel.includes('por entregar') ||
          rawStatusLabel.includes('entregado') ||
          rawStatusLabel.includes('sede central') ||
          rawStatusLabel.includes('oficina central') ||
          rawStatusLabel.includes('aduana')
        ) {
          data.package.statusLabel = 'En Tránsito a Bodega CR';
        } else if (
          !data.package.statusLabel ||
          rawStatusLabel.includes('recibido en bodega') ||
          rawStatusLabel.includes('bodega miami') ||
          rawStatusLabel.includes('programado en ruta') ||
          rawStatusLabel.includes('ruta para despacho')
        ) {
          data.package.statusLabel = originInfo.statusLabel;
        }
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
