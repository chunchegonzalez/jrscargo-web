'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Search,
  Calendar,
  AlertCircle,
  MessageCircle,
  Package,
  Plane,
  CheckCircle2,
  Warehouse,
  Truck,
  MapPin,
  Image as ImageIcon,
  ClipboardPaste,
  X,
  Clock,
  Copy,
  Check,
  ArrowRight,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

function translateTrackingText(text: string | undefined, isEn: boolean): string {
  if (!text) return '';
  if (!isEn) return text;
  const map: Record<string, string> = {
    'En tránsito hacia Costa Rica': 'In transit to Costa Rica',
    'El paquete salió de la bodega de origen y viaja hacia Costa Rica.':
      'The package departed the origin warehouse and is on its way to Costa Rica.',
    'Paquete recibido y procesado en Bodega Miami': 'Package received and processed at Miami Warehouse',
    'Recibido, pesado y procesado en nuestro centro de distribución en Miami.':
      'Received, weighed, and processed at our Miami distribution center.',
    'Paquete recibido y procesado en Bodega Madrid': 'Package received and processed at Madrid Warehouse',
    'Recibido, pesado y procesado en nuestro centro de distribución en Madrid.':
      'Received, weighed, and processed at our Madrid distribution center.',
    'Paquete recibido y procesado en Bodega de China': 'Package received and processed at China Warehouse',
    'Recibido, pesado y procesado en nuestro centro de distribución en China.':
      'Received, weighed, and processed at our China distribution center.',
    'En Bodega Miami': 'At Miami Warehouse',
    'Recibido en Bodega Miami': 'At Miami Warehouse',
    'En Bodega Madrid': 'At Madrid Warehouse',
    'En Bodega de China': 'At China Warehouse',
    'Paquete en Bodega Central': 'At CR Central Warehouse',
    'Disponible en Bodega Central': 'At CR Central Warehouse',
    'Por Entregar — En Bodega Costa Rica': 'Ready for Delivery — At Costa Rica Warehouse',
    'Registrado en el inventario de Costa Rica y disponible para entrega al cliente.':
      'Ready for delivery to the client.',
    'Disponible para entrega al cliente.':
      'Ready for delivery to the client.',
    'Recibido en nuestra bodega central en Costa Rica, listo para entrega o despacho.':
      'Received at our central warehouse in Costa Rica, ready for pickup or delivery.',
    'Paquete en aduanas de Costa Rica': 'Package in Costa Rica Customs',
    'En proceso de revisión y desalmacenaje aduanal en Costa Rica.':
      'Under customs inspection and clearance in Costa Rica.',
    'Paquete nacionalizado en Costa Rica': 'Package Cleared Customs in Costa Rica',
    'Liberación aduanal completada y trasladado a bodega central.':
      'Customs clearance completed and transferred to central warehouse.',
    'Paquete nacionalizado — En tránsito a Bodega JRS': 'Customs Cleared — In Transit to JRS Warehouse',
    'Proceso aduanal completado. En traslado hacia el inventario de Costa Rica.':
      'Customs process completed. In transit to Costa Rica warehouse inventory.',
    'Paquete registrado en el sistema': 'Package Registered in System',
    'Guía registrada inicialmente en plataforma.': 'Tracking number initially registered in platform.',
    'Paquete Entregado': 'Delivered',
    'Entregado': 'Delivered',
    'Paquete entregado satisfactoriamente al cliente.': 'Package successfully delivered to the client.',
    'Registrado': 'Registered',
  };
  return map[text.trim()] || text;
}

interface PackagePhoto {
  id: number | string;
  url: string;
}

interface PackageInfo {
  tracking: string;
  status?: string;
  statusLabel: string;
  weight: number | string;
  weightUnit?: string;
  description?: string;
  provider?: string;
  consignatario?: string;
  fotos?: PackagePhoto[];
  images?: PackagePhoto[];
}

interface TimelineEvent {
  date: string;
  status: string;
  description?: string;
  icon?: string;
}

interface TrackingData {
  trackingNumber: string;
  status: 'PENDING_INTEGRATION' | 'SUCCESS' | 'NOT_FOUND';
  error?: string;
  rawData?: {
    package?: PackageInfo;
    timeline?: TimelineEvent[];
  };
}

const RECENT_KEY = 'jrs_portal_recent_trackings';

function computeActiveStep(statusLabel: string, timeline: TimelineEvent[]): number {
  const isDeliveredText = (txt: string) => {
    const s = (txt || '').toLowerCase();
    return (s.includes('entregad') || s.includes('delivered')) && !s.includes('por entregar') && !s.includes('disponible');
  };

  if (
    isDeliveredText(statusLabel) ||
    (timeline || []).some(e => isDeliveredText(e.status || ''))
  ) {
    return 3;
  }

  const combined = `${statusLabel || ''} ${(timeline || []).map(e => e.status).join(' ')}`.toLowerCase();
  if (
    combined.includes('bodega central') ||
    combined.includes('por entregar') ||
    combined.includes('bodega costa rica') ||
    combined.includes('disponible')
  ) {
    return 2;
  }
  if (
    combined.includes('tránsito') ||
    combined.includes('transito') ||
    combined.includes('camino') ||
    combined.includes('aduana') ||
    combined.includes('nacionalizad')
  ) {
    return 1;
  }
  return 0;
}

export default function PortalRastreoPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TrackingData | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [claimStatus, setClaimStatus] = useState<'idle' | 'mine' | 'claimable' | 'assigned_other' | 'not_found'>('idle');
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState('');
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      if (Array.isArray(saved)) {
        setRecentSearches(saved.filter((x): x is string => typeof x === 'string').slice(0, 5));
      }
    } catch {
      // ignore
    }
  }, []);

  const saveRecent = useCallback((code: string) => {
    const clean = code.trim();
    if (!clean) return;
    setRecentSearches(prev => {
      const next = [clean, ...prev.filter(x => x.toUpperCase() !== clean.toUpperCase())].slice(0, 5);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const removeRecent = (code: string) => {
    setRecentSearches(prev => {
      const next = prev.filter(x => x !== code);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const runSearch = useCallback(
    async (rawNumber: string) => {
      const clean = rawNumber.trim();
      if (!clean) return;

      setTrackingNumber(clean);
      saveRecent(clean);
      setIsLoading(true);
      setClaimStatus('idle');
      setClaimMessage('');
      try {
        const response = await fetch(`/api/tracking-public?number=${encodeURIComponent(clean)}`, {
          cache: 'no-store',
        });
        const data = await response.json();

        if (!response.ok || data.error) {
          setResult({
            trackingNumber: clean,
            status: 'PENDING_INTEGRATION',
            error: data.error,
          });
        } else {
          setResult(data);
          const resolvedTrk = data?.rawData?.package?.tracking || data?.trackingNumber || clean;
          fetch(`/api/portal/packages/claim?tracking=${encodeURIComponent(resolvedTrk)}`, {
            cache: 'no-store',
          })
            .then(r => r.json())
            .then(cData => {
              if (cData?.success && cData.claimStatus) {
                setClaimStatus(cData.claimStatus);
              }
            })
            .catch(() => {});
        }

        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } catch {
        setResult({
          trackingNumber: clean,
          status: 'PENDING_INTEGRATION',
        });
      } finally {
        setIsLoading(false);
      }
    },
    [saveRecent]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const num = new URLSearchParams(window.location.search).get('number');
      if (num) {
        setTrackingNumber(num);
        runSearch(num);
      }
    }
  }, [runSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(trackingNumber);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const clean = text.trim();
        setTrackingNumber(clean);
        runSearch(clean);
      }
    } catch {
      // clipboard permission denied — user can paste manually
    }
  };

  const handleCopyTracking = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopiedTracking(true);
      setTimeout(() => setCopiedTracking(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleClaimPackage = async (trk: string) => {
    setClaiming(true);
    setClaimMessage('');
    try {
      const res = await fetch('/api/portal/packages/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trackingNumber: trk }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setClaimStatus('mine');
        setClaimMessage(
          data.message || (isEn ? 'Package assigned to your account!' : '¡Paquete asignado a tu cuenta!')
        );
      } else {
        setClaimMessage(
          data.error || (isEn ? 'Could not assign the package.' : 'No se pudo asignar el paquete.')
        );
        if (res.status === 409) setClaimStatus('assigned_other');
      }
    } catch {
      setClaimMessage(
        isEn ? 'Connection error while assigning the package.' : 'Error de conexión al asignar el paquete.'
      );
    } finally {
      setClaiming(false);
    }
  };

  const renderIcon = (iconName?: string, statusText?: string) => {
    const s = (statusText || '').toLowerCase();
    if (s.includes('entregado') && !s.includes('por entregar')) return <CheckCircle2 size={18} />;
    if (s.includes('bodega central') || s.includes('por entregar') || s.includes('bodega costa rica') || s.includes('disponible')) return <MapPin size={18} />;
    if (s.includes('nacionalizado') && (s.includes('tránsito') || s.includes('transito'))) return <Truck size={18} />;
    if (s.includes('aduana')) return <Package size={18} />;
    if (s.includes('tránsito') || s.includes('transito') || s.includes('camino')) return <Plane size={18} />;
    if (s.includes('bodega') || s.includes('warehouse') || s.includes('recibido')) return <Warehouse size={18} />;

    switch (iconName) {
      case 'plane':
        return <Plane size={18} />;
      case 'truck':
        return <Truck size={18} />;
      case 'warehouse':
        return <Warehouse size={18} />;
      case 'package':
        return <Package size={18} />;
      case 'circle':
        return <CheckCircle2 size={18} />;
      default:
        return <Package size={18} />;
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return new Intl.DateTimeFormat(isEn ? 'en-US' : 'es-CR', {
        timeZone: 'America/Costa_Rica',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(d);
    } catch {
      return isoString;
    }
  };

  const pkg = result?.rawData?.package;
  const photos = pkg?.fotos && pkg.fotos.length > 0 ? pkg.fotos : pkg?.images || [];
  const activeStep = pkg ? computeActiveStep(pkg.statusLabel || pkg.status || '', result?.rawData?.timeline || []) : 0;
  const isLegacyPackage = (() => {
    const minMs = Date.parse('2026-11-01T00:00:00-06:00');
    const dates = (result?.rawData?.timeline || [])
      .map(ev => Date.parse(ev.date || ''))
      .filter(ms => !Number.isNaN(ms));
    if (dates.length === 0) return false;
    return Math.min(...dates) < minMs;
  })();

  return (
    <div className="space-y-6">
      {/* Hero Dinámico e Interactivo estilo JRS Cargo */}
      <div className="relative rounded-3xl bg-gradient-to-br from-[#071A26] via-[#0B2737] to-[#12435E] text-white overflow-hidden shadow-[0_18px_45px_-20px_rgba(11,39,55,0.55)]">
        {/* Franja tricolor corporativa superior */}
        <div className="absolute top-0 inset-x-0 h-1.5 flex">
          <div className="w-7/12 bg-[#0B2737]" />
          <div className="w-3/12 bg-[#F59E0B]" />
          <div className="w-2/12 bg-[#EF4444]" />
        </div>

        {/* Destellos sutiles de fondo */}
        <div className="pointer-events-none absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#F59E0B]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-24 w-64 h-64 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative p-6 sm:p-8 space-y-5">
          {/* Fila superior: badges interactivos */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#FACC15]">
                {isEn ? 'Package Tracking' : 'Rastreo de Paquetes'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {isEn ? 'Real-Time' : 'Tiempo Real'}
              </span>
            </div>

            <div className="hidden sm:inline-flex items-center gap-2 text-[11px] font-semibold text-slate-300 bg-white/[0.06] border border-white/10 rounded-full px-3 py-1">
              <span>Miami · Madrid · China</span>
              <ArrowRight size={12} className="text-[#FACC15]" />
              <span className="text-white">{isEn ? 'CR Central Warehouse' : 'Bodega Central CR'}</span>
            </div>
          </div>

          {/* Título */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              {isEn ? 'Track your shipments instantly' : 'Rastrea tus envíos al instante'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              {isEn
                ? 'Enter or paste your international tracking number to see live status from the origin warehouse to our Central Warehouse in Costa Rica.'
                : 'Ingresa o pega tu número de guía internacional para ver el estado en vivo desde bodega de origen hasta nuestra Bodega Central en Costa Rica.'}
            </p>
          </div>

          {/* Buscador interactivo */}
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={trackingNumber}
                onChange={e => setTrackingNumber(e.target.value)}
                placeholder={isEn ? 'Enter or paste your tracking number...' : 'Ingresa o pega tu número de tracking...'}
                className="w-full h-12 sm:h-[52px] pl-11 pr-24 rounded-2xl bg-white text-[#0B2737] font-mono font-bold text-sm sm:text-base placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F59E0B] shadow-inner transition-all"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {trackingNumber ? (
                  <button
                    type="button"
                    onClick={() => setTrackingNumber('')}
                    className="h-8 w-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                    title={isEn ? 'Clear' : 'Limpiar'}
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePaste}
                    className="h-8 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2737] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    title={isEn ? 'Paste tracking number from clipboard' : 'Pegar número desde el portapapeles'}
                  >
                    <ClipboardPaste size={13} />
                    <span>{isEn ? 'Paste' : 'Pegar'}</span>
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !trackingNumber.trim()}
              className="h-12 sm:h-[52px] px-6 sm:px-7 rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] active:scale-[0.99] text-[#0B2737] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md disabled:opacity-55 transition-all cursor-pointer shrink-0"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-[#0B2737] border-t-transparent rounded-full animate-spin" />
                  <span>{isEn ? 'Searching...' : 'Buscando...'}</span>
                </>
              ) : (
                <>
                  <Search size={16} strokeWidth={2.5} />
                  <span>{isEn ? 'Track now' : 'Rastrear ahora'}</span>
                </>
              )}
            </button>
          </form>

          {/* Búsquedas recientes interactivas */}
          {recentSearches.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                <Clock size={12} className="text-[#FACC15]" />
                {isEn ? 'Recent:' : 'Recientes:'}
              </span>
              {recentSearches.map(code => (
                <div
                  key={code}
                  className="inline-flex items-center rounded-full bg-white/10 hover:bg-white/15 border border-white/15 transition-colors overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => runSearch(code)}
                    className="pl-3 pr-2 py-1 text-[11px] font-mono font-semibold text-white cursor-pointer"
                  >
                    {code}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRecent(code)}
                    className="pr-2 pl-0.5 py-1 text-slate-300 hover:text-white cursor-pointer"
                    title={isEn ? 'Remove from recent' : 'Quitar de recientes'}
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resultados */}
      {result && (
        <div ref={resultsRef} className="scroll-mt-24">
          {result.status === 'PENDING_INTEGRATION' && (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-7 sm:p-9 text-center max-w-2xl mx-auto shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#F59E0B] via-[#EF4444] to-[#0B2737]" />

              <div className="w-16 h-16 bg-slate-50 border border-slate-200 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-5 relative">
                <Package size={30} className="opacity-50" />
                <div className="absolute -bottom-1.5 -right-1.5 bg-[#F59E0B] text-white w-7 h-7 rounded-full flex items-center justify-center border-4 border-white">
                  <AlertCircle size={14} strokeWidth={3} />
                </div>
              </div>

              <h3 className="text-xl font-black text-[#0B2737] mb-3">
                {isEn ? 'Package not registered yet' : 'Paquete aún no registrado'}
              </h3>
              <p className="text-slate-600 text-sm sm:text-base mb-5">
                {isEn ? (
                  <>
                    Package <strong className="font-mono text-[#0B2737]">{result.trackingNumber}</strong> has not
                    arrived at our warehouses yet or is currently being processed.
                  </>
                ) : (
                  <>
                    El paquete <strong className="font-mono text-[#0B2737]">{result.trackingNumber}</strong> aún no ha
                    llegado a nuestras bodegas o está en proceso de registro.
                  </>
                )}
              </p>

              <div className="bg-[#0B2737]/5 border border-[#0B2737]/10 rounded-2xl p-3.5 sm:px-5 mb-6 inline-block max-w-md mx-auto">
                <p className="text-xs sm:text-sm text-[#0B2737] font-semibold flex items-center gap-2.5 text-left">
                  <Calendar size={20} className="shrink-0 text-[#12435E]" />
                  <span>
                    {isEn
                      ? 'Registration takes approximately 72h to appear in our system.'
                      : 'El registro dura aproximadamente 72h en visualizarse en nuestro sistema.'}
                  </span>
                </p>
              </div>

              <div>
                <a
                  href={`https://wa.me/50672601238?text=${encodeURIComponent(
                    isEn
                      ? `Hello, I would like to ask about my package with tracking: ${result.trackingNumber}`
                      : `Hola, me gustaría averiguar sobre mi paquete con tracking: ${result.trackingNumber}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-colors"
                >
                  <MessageCircle size={18} />
                  <span>{isEn ? 'Ask via WhatsApp' : 'Consultar por WhatsApp'}</span>
                </a>
              </div>
            </div>
          )}

          {result.status === 'SUCCESS' && pkg && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Columna de Progreso + Timeline */}
              <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
                <div className="bg-[#0B2737] p-6 text-white grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <p className="text-slate-300 text-xs mb-1 uppercase font-semibold">Tracking</p>
                    <div className="flex items-center gap-2">
                      <p className="font-mono font-bold truncate text-lg" title={pkg.tracking}>
                        {pkg.tracking}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyTracking(pkg.tracking)}
                        className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        title={isEn ? 'Copy tracking' : 'Copiar tracking'}
                      >
                        {copiedTracking ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-300 text-xs mb-1 uppercase font-semibold">
                      {isEn ? 'Current Status' : 'Estado Actual'}
                    </p>
                    <p className="font-bold flex items-center gap-2 text-base sm:text-lg text-[#FACC15]">
                      <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-pulse shrink-0" />
                      <span>{translateTrackingText(pkg.statusLabel || pkg.status || 'Registrado', isEn)}</span>
                    </p>
                  </div>
                </div>

                {/* Aviso para paquetes anteriores al 1 de noviembre 2026 */}
                {isLegacyPackage && (
                  <div className="mx-6 mt-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                    <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      {isEn ? (
                        <>
                          <strong>Package prior to November 1, 2026:</strong> Information or history for this shipment
                          may be incomplete in the new portal.
                        </>
                      ) : (
                        <>
                          <strong>Paquete anterior al 1 de noviembre de 2026:</strong> La información o el historial de
                          este envío puede estar incompleto en el nuevo portal.
                        </>
                      )}
                    </span>
                  </div>
                )}

                {/* Barra de auto-asignación si el paquete aún no tiene cliente asignado */}
                {claimStatus === 'claimable' && (
                  <div className="mx-6 mt-5 p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B2737]">
                        {isEn
                          ? 'Is this package yours? It has no assigned client yet'
                          : '¿Este paquete es tuyo? Aún no tiene cliente asignado'}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        {isEn ? (
                          <>
                            Assign it to your account to view it automatically in <strong>My Packages</strong>.
                          </>
                        ) : (
                          <>
                            Asígnalo a tu cuenta para verlo automáticamente en <strong>Mis Paquetes</strong>.
                          </>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={claiming}
                      onClick={() => handleClaimPackage(pkg.tracking)}
                      className="h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      <UserPlus size={14} className="text-[#FACC15]" />
                      <span>
                        {claiming
                          ? isEn
                            ? 'Assigning...'
                            : 'Asignando...'
                          : isEn
                          ? 'Assign to my account'
                          : 'Asignar a mi cuenta'}
                      </span>
                    </button>
                  </div>
                )}

                {claimStatus === 'mine' && claimMessage && (
                  <div className="mx-6 mt-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                    <span>{claimMessage}</span>
                  </div>
                )}

                {/* Barra interactiva de 4 etapas */}
                <div className="px-6 pt-6 pb-2 border-b border-slate-100 bg-slate-50/60">
                  <div className="relative">
                    <div className="hidden sm:block absolute top-4 left-8 right-8 h-1 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#F59E0B] transition-all duration-500"
                        style={{ width: `${Math.round((activeStep / 3) * 100)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative">
                      {[
                        { label: isEn ? 'Origin Warehouse' : 'Bodega Origen', icon: Warehouse },
                        { label: isEn ? 'In Transit to CR' : 'En Tránsito a CR', icon: Plane },
                        { label: isEn ? 'Central Warehouse' : 'Bodega Central', icon: MapPin },
                        { label: isEn ? 'Delivered' : 'Entregado', icon: CheckCircle2 },
                      ].map((step, idx) => {
                        const Icon = step.icon;
                        const completed = idx <= activeStep;
                        const current = idx === activeStep;
                        return (
                          <div key={step.label} className="flex flex-col items-center text-center pb-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                                current
                                  ? 'bg-[#0B2737] border-[#F59E0B] text-[#FACC15] shadow-md scale-110'
                                  : completed
                                  ? 'bg-[#0B2737] border-[#0B2737] text-white'
                                  : 'bg-white border-slate-200 text-slate-300'
                              }`}
                            >
                              <Icon size={14} />
                            </div>
                            <span
                              className={`text-[11px] font-bold mt-2 ${
                                current ? 'text-[#0B2737]' : completed ? 'text-slate-700' : 'text-slate-400'
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <h4 className="text-lg font-black text-[#0B2737] mb-7">
                    {isEn ? 'Tracking History' : 'Historial de eventos'}
                  </h4>
                  <div className="relative border-l-2 border-slate-100 ml-4 space-y-6">
                    {result.rawData?.timeline?.map((event, index) => {
                      const isLatest = index === 0;
                      const displayStatus = translateTrackingText(event.status, isEn);
                      const rawDesc =
                        event.description &&
                        event.description.trim().toLowerCase() !== event.status.trim().toLowerCase()
                          ? event.description
                          : '';
                      const displayDesc = translateTrackingText(rawDesc, isEn);

                      return (
                        <div key={index} className="relative pl-9">
                          <div
                            className={`absolute -left-[17px] top-0 w-8 h-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${
                              isLatest ? 'bg-[#0B2737] text-[#FACC15]' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {renderIcon(event.icon, event.status)}
                          </div>

                          <div
                            className={`${
                              isLatest
                                ? 'text-[#0B2737] bg-amber-50/40 border-amber-200/70'
                                : 'text-slate-500 bg-slate-50/70 border-slate-100'
                            } p-4 rounded-2xl border`}
                          >
                            <p className="font-bold text-base mb-1">{displayStatus}</p>
                            {displayDesc && <p className="text-xs sm:text-sm opacity-85 mb-2.5">{displayDesc}</p>}

                            {event.date && (
                              <div className="flex flex-wrap gap-3 text-[11px] font-semibold uppercase tracking-wider opacity-75">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar size={13} />
                                  {formatDate(event.date)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Barra lateral de Detalles y Fotos */}
              <div className="space-y-5">
                <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6">
                  <h4 className="font-bold text-[#0B2737] mb-4 flex items-center gap-2">
                    <Package size={18} className="text-[#EF4444]" />
                    {isEn ? 'Package Details' : 'Detalles del paquete'}
                  </h4>

                  <div className="space-y-4 text-sm">
                    {pkg.consignatario && (
                      <div>
                        <p className="text-[11px] text-slate-400 uppercase font-semibold">
                          {isEn ? 'Consignee' : 'Consignatario'}
                        </p>
                        <p className="font-semibold text-slate-700 mt-0.5">
                          {pkg.consignatario.replace(/jrs\s*cargo/i, '').trim() || pkg.consignatario}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-[11px] text-slate-400 uppercase font-semibold">
                        {isEn ? 'Weight' : 'Peso'}
                      </p>
                      <p className="font-semibold text-slate-700 mt-0.5">
                        {(() => {
                          const num = parseFloat(String(pkg.weight));
                          const unit = (pkg.weightUnit || 'lbs').toLowerCase();
                          if (isNaN(num)) return `${pkg.weight} ${pkg.weightUnit || 'lbs'}`;
                          if ((pkg as { hasInvoicedWeight?: boolean }).hasInvoicedWeight) {
                            if (unit.includes('ft')) return `${num} ft³`;
                            if (unit.includes('kg')) return `${num} kg`;
                            return `${num} lbs`;
                          }
                          if (unit.includes('kg')) {
                            const lbs = (num * 2.20462).toFixed(2);
                            return `${num} kg (${lbs} lbs)`;
                          }
                          const kg = (num * 0.453592).toFixed(2);
                          return `${num} lbs (${kg} kg)`;
                        })()}
                      </p>
                    </div>
                    {pkg.description && (
                      <div>
                        <p className="text-[11px] text-slate-400 uppercase font-semibold">
                          {isEn ? 'Description' : 'Descripción'}
                        </p>
                        <p className="font-medium text-slate-700 mt-0.5">{pkg.description}</p>
                      </div>
                    )}
                  </div>
                </div>

                {photos.length > 0 && (
                  <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6">
                    <h4 className="font-bold text-[#0B2737] mb-4 flex items-center gap-2">
                      <ImageIcon size={18} className="text-[#12435E]" />
                      {isEn ? 'Photo Evidence' : 'Evidencia fotográfica'}
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {photos.map((foto, i) => (
                        <a
                          key={foto.id ?? i}
                          href={foto.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 block group hover:shadow-md transition-all bg-slate-50"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={foto.url}
                            alt={`Foto de paquete ${i + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
