'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import {
  Package,
  Plane,
  CheckCircle2,
  Clock,
  Search,
  AlertTriangle,
  RefreshCw,
  Copy,
  Check,
  X,
  Truck,
  MapPin,
  Warehouse,
  Calendar,
  Image as ImageIcon,
  MessageCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Ship,
  ClipboardCopy,
  UserPlus,
} from 'lucide-react';
import AdminOverview from './AdminOverview';
import { useLanguage } from '@/context/LanguageContext';
import AnimatedTrackingIcon from '@/components/ui/AnimatedTrackingIcon';
import { usePortalSession } from '@/context/PortalSessionContext';
import { isPortalAdminSession } from '@/lib/portal-auth';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type PackageItem = {
  trackingNumber: string;
  description: string;
  weight: string;
  weightUnit: string;
  originWarehouse: string;
  statusKey: 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
  statusLabel: string;
  updatedAt: string;
};

type Summary = {
  total: number;
  bodega_origen: number;
  en_transito: number;
  disponible: number;
  entregado: number;
  aereo?: number;
  maritimo?: number;
};

type TimelineEvent = {
  date: string;
  status: string;
  description?: string;
  icon?: string;
};

type InlineTrackingResult = {
  status: 'SUCCESS' | 'NOT_FOUND';
  trackingNumber: string;
  error?: string;
  isScannedInCR?: boolean;
  isDeliveredInCR?: boolean;
  pkg?: {
    tracking: string;
    statusLabel: string;
    weight: string | number;
    weightUnit?: string;
    hasInvoicedWeight?: boolean;
    description?: string;
    origin?: string;
    serviceType?: string;
    fotos?: Array<{ id?: number | string; url: string }>;
  };
  timeline: TimelineEvent[];
};

function parseFlexiblePortalDate(raw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Formato Costa Rica: "5/12/2026, 1:01:57 p. m." o "05/12/2026 13:01"
  const crMatch = trimmed.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?)?/i
  );
  if (crMatch) {
    const day = parseInt(crMatch[1], 10);
    const month = parseInt(crMatch[2], 10) - 1;
    const year = parseInt(crMatch[3], 10);
    let hours = crMatch[4] ? parseInt(crMatch[4], 10) : 12;
    const minutes = crMatch[5] ? parseInt(crMatch[5], 10) : 0;
    const seconds = crMatch[6] ? parseInt(crMatch[6], 10) : 0;
    const ampm = (crMatch[7] || '').toLowerCase().replace(/\s|\./g, '');
    if (ampm === 'pm' && hours < 12) hours += 12;
    if (ampm === 'am' && hours === 12) hours = 0;
    // Costa Rica es UTC-6 fijo
    const utcMs = Date.UTC(year, month, day, hours + 6, minutes, seconds);
    const d = new Date(utcMs);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatCrShortDate(iso?: string): string {
  const d = parseFlexiblePortalDate(iso);
  if (!d) return '';
  return new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
}

function formatCrFullDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

function computeTrackingStep(
  statusLabel: string,
  timeline: TimelineEvent[],
  isScannedInCR = false,
  isDeliveredInCR = false
): {
  activeStep: number; // 0: Recibido, 1: En tránsito, 2: Disponible CR, 3: Entregado
  stepDates: [string, string, string, string];
} {
  const s = (statusLabel || '').toLowerCase();
  let activeStep = 0;

  if (isDeliveredInCR) {
    activeStep = 3;
  } else if (isScannedInCR) {
    activeStep = 2;
  } else if (
    s.includes('tránsito') ||
    s.includes('transito') ||
    s.includes('vuelo') ||
    s.includes('camino') ||
    s.includes('aduana') ||
    s.includes('nacionalizad') ||
    s.includes('manifiesto')
  ) {
    activeStep = 1;
  }

  const dates: [string, string, string, string] = ['', '', '', ''];
  // Timeline is usually newest-first; scan oldest-first to capture each stage's date
  const ordered = [...(timeline || [])].reverse();
  for (const ev of ordered) {
    const t = `${ev.status || ''} ${ev.description || ''}`.toLowerCase();
    const dStr = formatCrShortDate(ev.date);
    if (!dStr) continue;
    if (isDeliveredInCR && t.includes('entregad') && !t.includes('por entregar') && !t.includes('disponible')) {
      dates[3] = dStr;
    } else if (
      isScannedInCR &&
      (t.includes('por entregar') || t.includes('bodega costa rica') || t.includes('paquete en bodega central'))
    ) {
      dates[2] = dStr;
    } else if (
      t.includes('tránsito') ||
      t.includes('transito') ||
      t.includes('vuelo') ||
      t.includes('camino') ||
      t.includes('aduana') ||
      t.includes('nacionalizad') ||
      t.includes('manifiesto')
    ) {
      dates[1] = dStr;
      if (!isScannedInCR && !isDeliveredInCR) {
        activeStep = Math.max(activeStep, 1);
      }
    } else if (!dates[0]) {
      dates[0] = dStr;
    }
  }

  if (!dates[0] && ordered.length > 0) {
    dates[0] = formatCrShortDate(ordered[0].date);
  }

  return { activeStep, stepDates: dates };
}

export default function PortalDashboardPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [loading, setLoading] = useState(true);
  const [apiIsAdmin, setApiIsAdmin] = useState(false);
  const [clientName, setClientName] = useState('');
  const [copiedAddrKey, setCopiedAddrKey] = useState('');
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    bodega_origen: 0,
    en_transito: 0,
    disponible: 0,
    entregado: 0,
    aereo: 0,
    maritimo: 0,
  });
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [apiWarning, setApiWarning] = useState('');

  // Inline real-time tracking state (never redirects away)
  const [quickTracking, setQuickTracking] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState<InlineTrackingResult | null>(null);
  const [showFullTimeline, setShowFullTimeline] = useState(true);
  const [showPhotos, setShowPhotos] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [claimStatus, setClaimStatus] = useState<'idle' | 'mine' | 'claimable' | 'assigned_other' | 'not_found'>('idle');
  const [claiming, setClaiming] = useState(false);
  const [claimMessage, setClaimMessage] = useState('');
  const trackingCardRef = useRef<HTMLDivElement>(null);

  const { client: sessionClient, loadingSession } = usePortalSession();
  const sessionIsAdmin = isPortalAdminSession(sessionClient);
  const isAdmin = sessionIsAdmin || apiIsAdmin;

  const loadDashboard = async (force = false) => {
    if (sessionIsAdmin) {
      setLoading(false);
      return;
    }
    if (force) invalidatePortalClientCache('portal_packages');
    const cached = !force ? getCachedPortalData<Record<string, unknown>>('portal_packages') : null;
    if (cached && cached.success) {
      setApiIsAdmin(Boolean(cached.isAdmin));
      if (cached.summary) setSummary(cached.summary as Summary);
      setPackages(Array.isArray(cached.packages) ? (cached.packages as PackageItem[]) : []);
      setApiWarning(String(cached.apiWarning || ''));
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const { ok, data } = await fetchPortalCached<Record<string, unknown>>(
        'portal_packages',
        '/api/portal/packages',
        { force }
      );
      if (ok && data && data.success) {
        setApiIsAdmin(Boolean(data.isAdmin));
        if (data.summary) setSummary(data.summary as Summary);
        setPackages(Array.isArray(data.packages) ? (data.packages as PackageItem[]) : []);
        setApiWarning(String(data.apiWarning || ''));
      }
    } catch {
      setApiWarning('No se pudo conectar con el servidor en este momento.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loadingSession) return;
    if (sessionIsAdmin) {
      setLoading(false);
      return;
    }
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingSession, sessionIsAdmin]);

  useEffect(() => {
    if (sessionClient?.name) {
      setClientName(sessionClient.name);
    }
  }, [sessionClient?.name]);

  const copyAddressText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAddrKey(key);
      setTimeout(() => setCopiedAddrKey(''), 1800);
    } catch {
      // ignore
    }
  };

  const clientLockerDisplay = clientName ? `JRS CARGO ${clientName}` : 'JRS CARGO';

  const dashboardWarehouses: Array<{
    id: string;
    title: string;
    subtitle: string;
    accent: string;
    schedule: string;
    fields: Array<{ key: string; label: string; value: string; multiline?: boolean }>;
  }> = [
    {
      id: 'miami',
      title: 'Miami, Florida',
      subtitle: 'Estados Unidos · Aéreo y Marítimo',
      accent: '#0B2737',
      schedule: 'Horario: de lunes a viernes de 8:00 am a 5:00 pm',
      fields: [
        { key: 'd-mia-name', label: 'Nombre de Cliente / Name', value: clientLockerDisplay },
        { key: 'd-mia-addr1', label: 'Dirección 1 / Address 1', value: '8028 NW 14TH ST DORAL MIAMI, FL 33126-1612' },
        { key: 'd-mia-city', label: 'Ciudad / City', value: 'Miami' },
        { key: 'd-mia-state', label: 'Estado / State', value: 'Florida' },
        { key: 'd-mia-zip', label: 'Código Postal / Zip Code', value: '33126-1612' },
        { key: 'd-mia-phone', label: 'Teléfono / PH', value: '+1 (786) 4233562' },
      ],
    },
    {
      id: 'china',
      title: 'China',
      subtitle: 'Guangzhou / Shenzhen · Consolidación',
      accent: '#F59E0B',
      schedule: 'Horario: de lunes a viernes de 08:00 am a 09:00 pm',
      fields: [
        { key: 'd-chn-name', label: 'Nombre de Cliente / Name', value: clientLockerDisplay },
        {
          key: 'd-chn-addr1',
          label: 'Dirección 1 / Address 1',
          value: '广州市白云区人和镇黄榜岭西二路46号3号仓 CR2656',
          multiline: true,
        },
        {
          key: 'd-chn-alt',
          label: 'Dirección Alternativa / Alternative Address',
          value:
            'shipping mark: CR2656-GYYT-ABM\n地址: 深圳市宝安区福永街道美华路68号同心工业区5栋104号一号集运仓\n联系人: 冠誉 19926550381',
          multiline: true,
        },
        {
          key: 'd-chn-trans',
          label: 'Traducción / Translation',
          value:
            "Shipping mark / Marca de envío: CR2656-GYYT-ABM\nDirección: Ciudad de Shenzhen, Distrito de Bao'an, Calle Fuyong, Av. Meihua No. 68, Zona Industrial Tongxin, Edificio 5, No. 104, Bodega de Consolidación No. 1\nContacto: Guanyu (冠誉) - 19926550381",
          multiline: true,
        },
        { key: 'd-chn-city', label: 'Ciudad / City', value: '广州市 (Guangzhou)' },
        { key: 'd-chn-state', label: 'Estado / State', value: '广东省 (Guangdong Province)' },
        { key: 'd-chn-zip', label: 'Código Postal / Zip Code', value: '510440' },
        { key: 'd-chn-phone', label: 'Teléfono / PH', value: '13316111825 / 18148635554' },
      ],
    },
    {
      id: 'madrid',
      title: 'Madrid',
      subtitle: 'España · Envíos desde Europa',
      accent: '#EF4444',
      schedule: 'Horario de atención: Lunes a viernes: 10:00h a 19:00h · Sábados: 11:00h a 15:00h',
      fields: [
        { key: 'd-mad-name', label: 'Nombre de Cliente / Name', value: clientLockerDisplay },
        { key: 'd-mad-addr1', label: 'Dirección 1 / Address 1', value: 'Avenida de Gumersindo Llorente 21' },
        { key: 'd-mad-city', label: 'Ciudad / City', value: 'Madrid' },
        { key: 'd-mad-state', label: 'Estado / State', value: 'Madrid' },
        { key: 'd-mad-zip', label: 'Código Postal / Zip Code', value: '28022' },
        { key: 'd-mad-phone', label: 'Teléfono / PH', value: '+34 646 48 48 81' },
      ],
    },
  ];

  const searchTrackingInline = async (rawNumber: string) => {
    const clean = rawNumber.trim();
    if (!clean) return;
    setQuickTracking(clean);
    setTrackingLoading(true);
    setTrackingResult(null);
    setShowPhotos(false);
    setClaimStatus('idle');
    setClaimMessage('');

    try {
      const res = await fetch(`/api/tracking-public?number=${encodeURIComponent(clean)}`, {
        cache: 'no-store',
      });
      const data = await res.json();

      if (res.ok && data && (data.status === 'SUCCESS' || data.rawData?.package)) {
        const p = data.rawData?.package || {};
        const timeline: TimelineEvent[] = Array.isArray(data.rawData?.timeline)
          ? data.rawData.timeline
          : [];
        const originText = String(p.originWarehouse || p.origin || '').toLowerCase();
        const descText = String(p.description || '').toLowerCase();
        const isMaritime = originText.includes('marit') || descText.includes('marit');

        const localStatus = String(data.localItem?.status || '').trim().toLowerCase();
        const isScannedInCR = Boolean(data.localItem && localStatus && localStatus !== 'eliminado');
        const isDeliveredInCR = Boolean(isScannedInCR && localStatus.includes('entregad'));

        setTrackingResult({
          status: 'SUCCESS',
          trackingNumber: data.trackingNumber || p.tracking || clean,
          isScannedInCR,
          isDeliveredInCR,
          pkg: {
            tracking: p.tracking || data.trackingNumber || clean,
            statusLabel: p.statusLabel || p.status || data.localItem?.status || 'En Bodega Miami',
            weight: p.weight ?? data.localItem?.weight ?? '—',
            weightUnit: p.weightUnit || 'lbs',
            hasInvoicedWeight: Boolean(p.hasInvoicedWeight),
            description: p.description || '',
            origin: p.originWarehouse || p.origin || 'Bodega Miami',
            serviceType: isMaritime ? 'Marítimo' : 'Aéreo',
            fotos: Array.isArray(p.fotos) ? p.fotos : Array.isArray(p.images) ? p.images : [],
          },
          timeline,
        });
        setShowFullTimeline(true);

        // Check if this package is unassigned and claimable by the logged-in client
        const resolvedTrk = p.tracking || data.trackingNumber || clean;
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
      } else {
        setTrackingResult({
          status: 'NOT_FOUND',
          trackingNumber: clean,
          error: data.error || 'Aún no encontramos este número de guía en nuestras bodegas.',
          timeline: [],
        });
      }

      setTimeout(() => {
        trackingCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 100);
    } catch {
      setTrackingResult({
        status: 'NOT_FOUND',
        trackingNumber: clean,
        error: 'No se pudo consultar el servicio de rastreo en este momento.',
        timeline: [],
      });
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    searchTrackingInline(quickTracking);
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
        setClaimMessage(data.message || '¡Paquete asignado a tu cuenta!');
        loadDashboard();
      } else {
        setClaimMessage(data.error || 'No se pudo asignar el paquete.');
        if (res.status === 409) setClaimStatus('assigned_other');
      }
    } catch {
      setClaimMessage('Error de conexión al asignar el paquete.');
    } finally {
      setClaiming(false);
    }
  };

  const handleCopyTracking = async (trk: string) => {
    try {
      await navigator.clipboard.writeText(trk);
      setCopiedTracking(true);
      setTimeout(() => setCopiedTracking(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* ==================== BARRA DE RASTREO SENCILLA ==================== */}
      <form
        onSubmit={handleQuickTrack}
        className="bg-white rounded-2xl border border-slate-200/90 p-2 sm:p-2.5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
      >
        <div className="relative flex-1">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={quickTracking}
            onChange={e => setQuickTracking(e.target.value)}
            placeholder={isEn ? 'Track package or tracking number...' : 'Rastrear número de guía o tracking...'}
            className="w-full h-11 pl-10 pr-9 rounded-xl bg-slate-50/80 focus:bg-white text-[#0B2737] font-mono font-bold text-base sm:text-sm placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#12435E]/25 transition-all"
          />
          {quickTracking && (
            <button
              type="button"
              onClick={() => {
                setQuickTracking('');
                setTrackingResult(null);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              title={isEn ? 'Clear search' : 'Limpiar búsqueda'}
            >
              <X size={15} />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={trackingLoading || !quickTracking.trim()}
          className="h-11 px-5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs sm:text-sm font-bold transition-all inline-flex items-center justify-center gap-2 disabled:opacity-55 cursor-pointer shrink-0"
        >
          {trackingLoading ? (
            <>
              <RefreshCw size={14} className="animate-spin text-[#FACC15]" />
              <span>{isEn ? 'Searching...' : 'Buscando...'}</span>
            </>
          ) : (
            <>
              <Search size={14} className="text-[#FACC15]" />
              <span>{isEn ? 'Track' : 'Rastrear'}</span>
            </>
          )}
        </button>
      </form>

      {/* ==================== POP-UP DE RASTREO CON MARCA DE AGUA JRS CARGO ==================== */}
      {(trackingLoading || trackingResult) && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!trackingLoading) setTrackingResult(null);
          }}
        >
          <div
            ref={trackingCardRef}
            onClick={e => e.stopPropagation()}
            className="relative bg-white rounded-3xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto border border-slate-200/90 shadow-2xl transition-all"
          >
            {/* Marca de agua corporativa JRS Cargo */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden z-0"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt=""
                className="w-64 sm:w-72 opacity-[0.055] -rotate-12 object-contain"
              />
              <span className="text-3xl sm:text-4xl font-black tracking-[0.28em] text-[#0B2737]/[0.04] -rotate-12 mt-2 uppercase">
                JRS CARGO
              </span>
            </div>

            <div className="relative z-10">
          {trackingLoading ? (
            <div className="p-8 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-9 h-9 border-[3px] border-slate-200 border-t-[#0B2737] rounded-full animate-spin" />
              <p className="text-sm font-bold text-[#0B2737]">Consultando guía en tiempo real...</p>
              <p className="text-xs font-mono text-slate-400">{quickTracking}</p>
            </div>
          ) : trackingResult?.status === 'NOT_FOUND' ? (
            <div className="p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <AlertCircle size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0B2737]">
                    Guía <span className="font-mono">{trackingResult.trackingNumber}</span> aún no registrada
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {trackingResult.error || 'El registro puede tardar entre 24 y 72 horas desde la entrega en bodega.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://wa.me/50672601238?text=${encodeURIComponent(
                    `Hola JRS Cargo, deseo consultar por la guía: ${trackingResult.trackingNumber}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle size={14} />
                  <span>Consultar WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setTrackingResult(null)}
                  className="h-9 w-9 rounded-xl border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                  title="Cerrar"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          ) : trackingResult?.status === 'SUCCESS' && trackingResult.pkg ? (
            (() => {
              const p = trackingResult.pkg!;
              const { activeStep, stepDates } = computeTrackingStep(
                p.statusLabel,
                trackingResult.timeline,
                Boolean(trackingResult.isScannedInCR),
                Boolean(trackingResult.isDeliveredInCR)
              );
              const steps = [
                { label: isEn ? 'Received at Warehouse' : 'Recibido en Bodega', date: stepDates[0], icon: Package },
                { label: isEn ? 'In Transit' : 'En Tránsito', date: stepDates[1], icon: Plane },
                { label: isEn ? 'Ready for Pickup in CR' : 'Listo para retirar en CR', date: stepDates[2], icon: Truck },
                { label: isEn ? 'Delivered' : 'Entregado', date: stepDates[3], icon: CheckCircle2 },
              ];
              const progressPct = Math.round((activeStep / (steps.length - 1)) * 100);
              const weightNum = parseFloat(String(p.weight));
              const unitLower = (p.weightUnit || 'lbs').toLowerCase();
              const weightFormatted = !Number.isNaN(weightNum)
                ? (p as { hasInvoicedWeight?: boolean }).hasInvoicedWeight
                  ? unitLower.includes('ft')
                    ? `${weightNum} ft³`
                    : unitLower.includes('kg')
                    ? `${weightNum} kg`
                    : `${weightNum} lbs`
                  : unitLower.includes('kg')
                  ? `${weightNum} kg (${(weightNum * 2.20462).toFixed(2)} lbs)`
                  : `${weightNum} lbs (${(weightNum * 0.453592).toFixed(2)} kg)`
                : String(p.weight || '—');

              const isLegacyPackage = (() => {
                const minMs = Date.parse('2026-11-01T00:00:00-06:00');
                const dates = (trackingResult.timeline || [])
                  .map(ev => Date.parse(ev.date || ''))
                  .filter(ms => !Number.isNaN(ms));
                if (dates.length === 0) return false;
                return Math.min(...dates) < minMs;
              })();

              return (
                <div>
                  {/* Cabecera ordenada del pop-up (tracking completo + fila de estado/peso) */}
                  <div className="px-5 sm:px-7 py-5 border-b border-slate-100 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">
                          {isEn ? 'Tracking Number' : 'Número de Tracking'}
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <p className="text-base sm:text-xl font-mono font-black text-[#0B2737] tracking-tight break-all">
                            {p.tracking}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyTracking(p.tracking)}
                            className="h-7 px-2 rounded-lg border border-slate-200 hover:border-[#0B2737] text-slate-500 hover:text-[#0B2737] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                            title={isEn ? 'Copy tracking' : 'Copiar tracking'}
                          >
                            {copiedTracking ? (
                              <>
                                <Check size={12} className="text-emerald-600" />
                                <span className="text-emerald-700">{isEn ? 'Copied' : 'Copiado'}</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>{isEn ? 'Copy' : 'Copiar'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTrackingResult(null)}
                        className="h-8 w-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer shrink-0"
                        title="Cerrar vista de rastreo"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[#0B2737]/[0.06] border border-[#0B2737]/15 text-[#12435E] text-xs font-bold">
                        {p.serviceType === 'Marítimo' ? <Ship size={12} /> : <Plane size={12} />}
                        {p.serviceType || 'Aéreo'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-amber-50 border border-amber-200/90 text-amber-900 text-xs font-bold">
                        <span className="w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse" />
                        {p.statusLabel}
                      </span>
                      <span className="inline-flex items-center h-7 px-3 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold tabular-nums">
                        {weightFormatted}
                      </span>
                    </div>
                  </div>

                  {/* Aviso para paquetes anteriores al 1 de noviembre 2026 */}
                  {isLegacyPackage && (
                    <div className="mx-5 sm:mx-7 mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                      <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>Paquete anterior al 1 de noviembre de 2026:</strong> La información o el historial de este envío puede estar incompleto en el nuevo portal.
                      </span>
                    </div>
                  )}

                  {/* Barra de auto-asignación si el paquete no tiene cliente asignado */}
                  {!isAdmin && claimStatus === 'claimable' && (
                    <div className="mx-5 sm:mx-7 mt-4 p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0B2737]">
                          ¿Este paquete es tuyo? Aún no tiene cliente asignado
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Asígnalo a tu cuenta para verlo en <strong>Mis Paquetes</strong> y recibir seguimiento.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={claiming}
                        onClick={() => handleClaimPackage(p.tracking)}
                        className="h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
                      >
                        <UserPlus size={14} className="text-[#FACC15]" />
                        <span>{claiming ? 'Asignando...' : 'Asignar a mi cuenta'}</span>
                      </button>
                    </div>
                  )}

                  {!isAdmin && claimStatus === 'mine' && claimMessage && (
                    <div className="mx-5 sm:mx-7 mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                      <span>{claimMessage}</span>
                    </div>
                  )}

                  {/* Stepper horizontal dinámico de 4 pasos */}
                  <div className="px-5 sm:px-8 py-7 bg-gradient-to-b from-slate-50/60 to-white">
                    <div className="relative">
                      {/* Barra de conexión de fondo + progreso activo */}
                      <div className="hidden sm:block absolute top-6 left-[12.5%] right-[12.5%] h-[3px] bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#F59E0B] transition-all duration-700 ease-out rounded-full"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 sm:gap-3 relative z-10">
                        {steps.map((step, idx) => {
                          const Icon = step.icon;
                          const isCompleted = idx < activeStep;
                          const isCurrent = idx === activeStep;
                          return (
                            <div key={step.label} className="flex flex-col items-center text-center">
                              <div
                                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                                  isCurrent
                                    ? 'bg-[#0B2737] text-[#FACC15] ring-[6px] ring-[#0B2737]/[0.12] shadow-md scale-105'
                                    : isCompleted
                                      ? 'bg-[#12435E] text-white shadow-sm'
                                      : 'bg-white text-slate-400 border-2 border-slate-200'
                                }`}
                              >
                                <Icon size={20} />
                              </div>
                              <p
                                className={`mt-2.5 text-xs sm:text-[13px] font-bold ${
                                  isCurrent || isCompleted ? 'text-[#0B2737]' : 'text-slate-400'
                                }`}
                              >
                                {step.label}
                              </p>
                              <p
                                className={`text-[11px] mt-0.5 tabular-nums ${
                                  isCurrent
                                    ? 'text-[#12435E] font-semibold'
                                    : isCompleted
                                      ? 'text-slate-500'
                                      : 'text-slate-400'
                                }`}
                              >
                                {step.date ||
                                  (isCompleted || (isCurrent && idx === steps.length - 1)
                                    ? isEn
                                      ? 'Completed'
                                      : 'Completado'
                                    : isEn
                                    ? 'Pending'
                                    : 'Pendiente')}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Detalle expandible de eventos + fotos */}
                  <div className="border-t border-slate-100 px-5 sm:px-7 py-4 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
                        <span>
                          <strong className="text-[#0B2737]">{isEn ? 'Origin:' : 'Origen:'}</strong> {p.origin}
                        </span>
                        {p.description && (
                          <span>
                            <strong className="text-[#0B2737]">{isEn ? 'Contents:' : 'Contenido:'}</strong> {p.description}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowFullTimeline(v => !v)}
                        className="text-xs font-bold text-[#12435E] hover:text-[#0B2737] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>
                          {showFullTimeline
                            ? isEn
                              ? 'Hide history'
                              : 'Ocultar historial'
                            : isEn
                            ? `View history (${trackingResult.timeline.length})`
                            : `Ver historial (${trackingResult.timeline.length})`}
                        </span>
                        {showFullTimeline ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {showFullTimeline && (
                      <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                        <div className="space-y-3">
                          {trackingResult.timeline.length > 0 ? (
                            <div className="relative border-l-2 border-slate-200/80 ml-3 pl-5 space-y-3">
                              {trackingResult.timeline.map((ev, i) => (
                                <div key={i} className="relative">
                                  <span
                                    className={`absolute -left-[27px] top-1 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm ${
                                      i === 0 ? 'bg-[#0B2737] text-[#FACC15]' : 'bg-slate-100 text-slate-400'
                                    }`}
                                  >
                                    <AnimatedTrackingIcon
                                      iconName={ev.icon}
                                      statusText={ev.status}
                                      isActive={i === 0}
                                      size={13}
                                    />
                                  </span>
                                  <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100">
                                    <p className={`text-xs sm:text-sm font-bold ${i === 0 ? 'text-[#0B2737]' : 'text-slate-700'}`}>
                                      {ev.status}
                                    </p>
                                    {ev.description &&
                                      ev.description.trim().toLowerCase() !== ev.status.trim().toLowerCase() && (
                                        <p className="text-xs text-slate-500 mt-0.5">{ev.description}</p>
                                      )}
                                    {ev.date && (
                                      <p className="text-[11px] font-semibold text-slate-400 mt-1 inline-flex items-center gap-1">
                                        <Calendar size={11} />
                                        {formatCrFullDate(ev.date)}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">Sin eventos adicionales registrados.</p>
                          )}
                        </div>

                        {p.fotos && p.fotos.length > 0 && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => setShowPhotos(prev => !prev)}
                              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B2737] flex items-center justify-between transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-2">
                                <ImageIcon size={14} className="text-[#12435E]" />
                                <span>
                                  {showPhotos
                                    ? isEn
                                      ? `Hide package photos (${p.fotos.length})`
                                      : `Ocultar fotos del paquete (${p.fotos.length})`
                                    : isEn
                                    ? `View package photos (${p.fotos.length})`
                                    : `Ver fotos del paquete (${p.fotos.length})`}
                                </span>
                              </span>
                              {showPhotos ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </button>

                            {showPhotos && (
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3">
                                {p.fotos.map((f, idx) => (
                                  <a
                                    key={f.id ?? idx}
                                    href={f.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={f.url}
                                      alt={`Foto ${idx + 1}`}
                                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                                    />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : null}
            </div>
          </div>
        </div>
      )}

      {apiWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <span>{apiWarning}</span>
        </div>
      )}

      {isAdmin ? (
        <AdminOverview />
      ) : (
        <>
          {/* ==================== 4 KPI CARDS ==================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link
          href="/portal/paquetes?estado=bodega_origen"
          className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-[#0B2737]/40 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#0B2737]/80" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isEn ? 'Received at Warehouse' : 'Recibido en Bodega'}
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#0B2737]/[0.07] text-[#0B2737] flex items-center justify-center">
              <Clock size={16} />
            </span>
          </div>
          <p className="text-3xl font-black text-[#0B2737] tabular-nums mt-2.5">
            {loading ? '—' : summary.bodega_origen}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {isEn ? 'Miami / origin warehouse' : 'Bodega Miami / origen'}
          </p>
        </Link>

        <Link
          href="/portal/paquetes?estado=en_transito"
          className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-[#F59E0B]/60 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#F59E0B]" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {isEn ? 'In Transit' : 'En Tránsito'}
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Plane size={16} />
            </span>
          </div>
          <p className="text-3xl font-black text-amber-600 tabular-nums mt-2.5">
            {loading ? '—' : summary.en_transito}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {isEn ? 'On the way to Costa Rica' : 'En camino a Costa Rica'}
          </p>
        </Link>

        {isAdmin ? (
          <>
            <Link
              href="/portal/transito"
              className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-[#12435E]/50 hover:shadow-md transition-all relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-[#12435E]" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isEn ? 'Air' : 'Aéreos'}
                </span>
                <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Plane size={16} />
                </span>
              </div>
              <p className="text-3xl font-black text-[#0B2737] tabular-nums mt-2.5">
                {loading ? '—' : summary.aereo || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isEn ? 'Warehouse + Air transit' : 'Bodega + Tránsito aéreo'}
              </p>
            </Link>

            <Link
              href="/portal/transito"
              className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-sky-400/70 hover:shadow-md transition-all relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-sky-600" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isEn ? 'Maritime' : 'Marítimos'}
                </span>
                <span className="w-8 h-8 rounded-xl bg-sky-50 text-[#12435E] flex items-center justify-center">
                  <Ship size={16} />
                </span>
              </div>
              <p className="text-3xl font-black text-[#12435E] tabular-nums mt-2.5">
                {loading ? '—' : summary.maritimo || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isEn ? 'Warehouse + Maritime transit' : 'Bodega + Tránsito marítimo'}
              </p>
            </Link>
          </>
        ) : (
          <>
            <Link
              href="/portal/paquetes?estado=disponible"
              className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-emerald-400/70 hover:shadow-md transition-all relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-emerald-500" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isEn ? 'Ready for Pickup in CR' : 'Listo para retirar en CR'}
                </span>
                <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Package size={16} />
                </span>
              </div>
              <p className="text-3xl font-black text-emerald-700 tabular-nums mt-2.5">
                {loading ? '—' : summary.disponible}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isEn ? 'Available in Costa Rica' : 'Disponible en Costa Rica'}
              </p>
            </Link>

            <Link
              href="/portal/paquetes?estado=entregado"
              className="group bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-slate-300 hover:shadow-md transition-all relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1 bg-slate-300" />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {isEn ? 'Delivered' : 'Entregados'}
                </span>
                <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                  <CheckCircle2 size={16} />
                </span>
              </div>
              <p className="text-3xl font-black text-slate-800 tabular-nums mt-2.5">
                {loading ? '—' : summary.entregado}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isEn ? 'Completed deliveries' : 'Historial completado'}
              </p>
            </Link>
          </>
        )}
      </div>

      {/* ==================== DIRECCIONES DE BODEGA (3 COLUMNAS INTERACTIVAS) ==================== */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#0B2737] tracking-tight">
              {isEn ? 'Warehouse Addresses' : 'Direcciones de Bodega'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEn
                ? 'Click any field to copy it instantly for your online orders.'
                : 'Haz clic en cualquier dato para copiarlo al instante en tus compras en línea.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
          {dashboardWarehouses.map(wh => (
            <div
              key={wh.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow"
            >
              <div
                className="bg-[#0B2737] text-white px-4 py-3.5 flex items-center justify-between gap-2"
                style={{ borderBottom: `3px solid ${wh.accent}` }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <MapPin size={15} className="text-[#FACC15]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">{wh.title}</h3>
                    <p className="text-[10.5px] text-slate-300 truncate">{wh.subtitle}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyAddressText(
                      `all-${wh.id}`,
                      wh.fields.map(f => `${f.label}: ${f.value}`).join('\n')
                    )
                  }
                  className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-bold text-white inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                >
                  {copiedAddrKey === `all-${wh.id}` ? (
                    <>
                      <Check size={11} className="text-emerald-300" />
                      <span>{isEn ? 'Copied' : 'Copiado'}</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy size={11} className="text-[#FACC15]" />
                      <span>{isEn ? 'Copy all' : 'Copiar todo'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3.5 space-y-2">
                {wh.id === 'china' && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-950 space-y-2">
                    <div className="flex items-start gap-2 text-[11.5px] leading-snug">
                      <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                      <p>
                        <strong className="font-bold">
                          {isEn ? 'Important before shipping from China: ' : 'Importante antes de enviar desde China: '}
                        </strong>
                        {isEn
                          ? 'Please contact a JRS Cargo agent first to verify whether your product can be shipped and confirm transport requirements.'
                          : 'Contacta primero a un agente de JRS Cargo para validar si tu producto puede transportarse y confirmar los requisitos de envío.'}
                      </p>
                    </div>
                    <a
                      href={`https://wa.me/50672601238?text=${encodeURIComponent(
                        isEn
                          ? 'Hello JRS Cargo, I want to verify if a product can be shipped from China.'
                          : 'Hola JRS Cargo, quiero validar con un agente si un producto se puede enviar desde China.'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B2737] hover:bg-[#12435E] text-white text-[11px] font-bold transition-colors"
                    >
                      <MessageCircle size={12} className="text-[#FACC15]" />
                      <span>{isEn ? 'Verify with an agent' : 'Validar con un agente'}</span>
                    </a>
                  </div>
                )}
                {wh.fields.map(field => (
                  <button
                    key={field.key}
                    type="button"
                    onClick={() => copyAddressText(field.key, field.value)}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-50/90 hover:bg-amber-50/50 border border-slate-200/70 hover:border-[#12435E]/40 flex items-start justify-between gap-2 transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                        {field.label}
                      </p>
                      <p
                        className={`text-xs font-semibold text-[#0B2737] mt-0.5 break-words ${
                          field.multiline ? 'whitespace-pre-line leading-relaxed' : 'font-mono'
                        }`}
                      >
                        {field.value}
                      </p>
                    </div>
                    <span className="mt-1 text-slate-400 group-hover:text-[#0B2737] shrink-0">
                      {copiedAddrKey === field.key ? (
                        <Check size={13} className="text-emerald-600" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </span>
                  </button>
                ))}
                <p className="text-[10.5px] font-semibold text-slate-500 pt-1 text-center">{wh.schedule}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
        </>
      )}
    </div>
  );
}
