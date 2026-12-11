'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Download,
  RefreshCw,
  AlertTriangle,
  ExternalLink,
  Plane,
  Ship,
  SlidersHorizontal,
  Calendar,
  Image as ImageIcon,
  X,
  Package,
  PackageCheck,
  MapPin,
  Warehouse,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ArrowUpDown,
  ArrowLeft,
  History,
  Clock,
  Scale,
  User,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type PackageStatusKey = 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
type ActiveStatusFilter = 'all' | 'bodega_origen' | 'en_transito' | 'disponible';

type PackageItem = {
  trackingNumber: string;
  clientName?: string;
  clientCode?: string;
  description: string;
  weight: string;
  weightUnit: string;
  hasInvoicedWeight?: boolean;
  originWarehouse: string;
  serviceType?: 'Aéreo' | 'Marítimo';
  manifestCode?: string;
  statusKey: PackageStatusKey;
  statusLabel: string;
  processedAt?: string;
  updatedAt: string;
  images?: Array<{ id?: number | string; url: string }>;
};

type TrackingDetail = {
  loading: boolean;
  error?: string;
  pkg?: {
    tracking: string;
    statusLabel: string;
    weight: string | number;
    weightUnit?: string;
    hasInvoicedWeight?: boolean;
    description?: string;
    consignatario?: string;
    fotos?: Array<{ id?: number | string; url: string }>;
    images?: Array<{ id?: number | string; url: string }>;
  };
  timeline: Array<{ date: string; status: string; description?: string; icon?: string }>;
};

function formatWeightInLbs(
  weightRaw: string | number,
  unitRaw?: string,
  hasInvoicedWeight?: boolean
): string {
  const num = parseFloat(String(weightRaw ?? '').replace(/[^\d.]/g, ''));
  if (Number.isNaN(num)) return '—';
  const unit = (unitRaw || 'lbs').toLowerCase();
  if (hasInvoicedWeight) {
    if (unit.includes('ft')) return `${Math.round(num * 100) / 100} ft³`;
    if (unit.includes('kg')) return `${Math.round(num * 100) / 100} kg`;
    return `${Math.round(num * 100) / 100} lbs`;
  }
  if (unit.includes('kg')) {
    const lbs = Math.round(num * 2.20462 * 10) / 10;
    return `${lbs} lbs`;
  }
  return `${Math.round(num * 10) / 10} lbs`;
}

function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CR', {
    timeZone: 'America/Costa_Rica',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

function formatFullDate(iso?: string): string {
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

function getStatusBadgeClasses(statusKey: PackageStatusKey): string {
  if (statusKey === 'disponible') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
  }
  if (statusKey === 'en_transito') {
    return 'bg-amber-50 text-amber-800 border-amber-200/90';
  }
  if (statusKey === 'entregado') {
    return 'bg-emerald-50/80 text-emerald-700 border-emerald-200/80';
  }
  return 'bg-[#0B2737]/[0.08] text-[#0B2737] border-[#0B2737]/20';
}

function JrsTransitPlaneBadge() {
  return (
    <div
      className="jrs-transit-badge relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0B2737] border-2 border-[#FACC15] shadow-md ring-4 ring-amber-100/90 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 hover:scale-110"
      title="En tránsito · JRS Cargo"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="jrs-transit-plane w-7 h-7 sm:w-8 sm:h-8 transition-transform duration-200"
        aria-hidden="true"
      >
        {/* Sol coral corporativo de JRS Cargo */}
        <circle cx="35" cy="31" r="15.5" fill="#FF4F64" />
        {/* Avión / flecha oficial JRS Cargo en vuelo */}
        <path d="M9 39.5L54 15.5L34.5 35.5L9 39.5Z" fill="#FFFFFF" />
        <path d="M54 15.5L39 48.5L34.5 35.5L54 15.5Z" fill="#FBC547" />
        {/* Micro-etiqueta JRS */}
        <text
          x="13"
          y="55"
          fill="#FFFFFF"
          fontSize="10.5"
          fontWeight="900"
          fontFamily="system-ui, -apple-system, sans-serif"
          letterSpacing="0.8"
        >
          JRS
        </text>
      </svg>
    </div>
  );
}

function PackageProgressTrack({
  statusKey,
  isEn,
}: {
  statusKey: PackageStatusKey;
  isEn: boolean;
}) {
  const isDelivered = statusKey === 'entregado';
  const currentStep =
    statusKey === 'bodega_origen'
      ? 0
      : statusKey === 'en_transito'
      ? 1
      : statusKey === 'disponible'
      ? 2
      : 3;

  const steps = [
    { label: isEn ? 'At warehouse' : 'En bodega' },
    { label: isEn ? 'In transit' : 'En tránsito' },
    {
      label: isDelivered
        ? isEn
          ? 'Delivered'
          : 'Entregado'
        : isEn
        ? 'Ready for pickup'
        : 'Listo para retirar',
    },
  ];

  const getSegmentStyle = (segmentIndex: number) => {
    // segmentIndex 0 connects step 0 -> 1; segmentIndex 1 connects step 1 -> 2
    const completed = isDelivered || currentStep > segmentIndex;
    if (completed) {
      return isDelivered
        ? 'border-t-2 border-solid border-emerald-500'
        : 'border-t-2 border-solid border-[#0B2737]';
    }
    return 'border-t-2 border-dashed border-slate-200';
  };

  return (
    <div className="pt-3.5 pb-1">
      <div className="grid grid-cols-[auto_1fr_auto_1fr_auto] items-center">
        {steps.map((step, idx) => {
          const isCompleted = isDelivered || idx < currentStep;
          const isCurrent = !isDelivered && idx === currentStep;

          const nodeClasses = isCompleted
            ? isDelivered
              ? 'bg-emerald-600 text-white ring-4 ring-emerald-50'
              : 'bg-[#0B2737] text-white ring-4 ring-[#0B2737]/10'
            : isCurrent
            ? idx === 1
              ? 'bg-[#FACC15] text-[#0B2737] ring-4 ring-amber-100'
              : idx === 2
              ? 'bg-emerald-500 text-white ring-4 ring-emerald-100'
              : 'bg-[#0B2737] text-[#FACC15] ring-4 ring-[#0B2737]/15'
            : 'bg-white border-2 border-slate-300 text-slate-300';

          const isTransitPlane = isCurrent && idx === 1;

          return (
            <React.Fragment key={step.label}>
              <div className="flex flex-col items-center">
                {isTransitPlane ? (
                  <JrsTransitPlaneBadge />
                ) : (
                  <div
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition-all ${nodeClasses}`}
                  >
                    {isCompleted ? (
                      <Check size={13} strokeWidth={3} />
                    ) : isCurrent ? (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          idx === 1 ? 'bg-[#0B2737]' : 'bg-white'
                        }`}
                      />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                    )}
                  </div>
                )}
              </div>
              {idx < steps.length - 1 && (
                <div className={`mx-1.5 sm:mx-2.5 h-0 ${getSegmentStyle(idx)}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-1 mt-1.5 text-[11px] sm:text-xs">
        {steps.map((step, idx) => {
          const isCompleted = isDelivered || idx < currentStep;
          const isCurrent = !isDelivered && idx === currentStep;
          const alignClass =
            idx === 0 ? 'text-left' : idx === 1 ? 'text-center' : 'text-right';

          return (
            <span
              key={step.label}
              className={`${alignClass} truncate transition-colors ${
                isCurrent
                  ? 'font-bold text-[#0B2737]'
                  : isCompleted
                  ? isDelivered
                    ? 'font-semibold text-emerald-700'
                    : 'font-semibold text-slate-700'
                  : 'font-medium text-slate-400'
              }`}
            >
              {step.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function PortalPaquetesPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState('');

  // View mode: active shipments vs independent delivered history
  const [viewMode, setViewMode] = useState<'active' | 'history'>('active');
  const [activeStatusFilter, setActiveStatusFilter] = useState<ActiveStatusFilter>('all');

  // Search & Filters
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'Miami' | 'Madrid' | 'China'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'processedAt' | 'updatedAt'>('processedAt');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  // Interactive Detail & Photo Modal + inline copy state
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);
  const [detail, setDetail] = useState<TrackingDetail | null>(null);
  const [showModalPhotos, setShowModalPhotos] = useState(false);
  const [copiedTrk, setCopiedTrk] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const est = new URLSearchParams(window.location.search).get('estado');
      if (est === 'entregado') {
        setViewMode('history');
        setActiveStatusFilter('all');
      } else if (est === 'bodega_origen' || est === 'en_transito' || est === 'disponible') {
        setViewMode('active');
        setActiveStatusFilter(est);
      }
    }
  }, []);

  const loadPackages = async (force = false) => {
    if (force) invalidatePortalClientCache('portal_packages');
    const cached = !force ? getCachedPortalData<Record<string, unknown>>('portal_packages') : null;
    if (cached && cached.success) {
      setPackages(Array.isArray(cached.packages) ? (cached.packages as PackageItem[]) : []);
      setIsAdmin(Boolean(cached.isAdmin));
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
        setPackages(Array.isArray(data.packages) ? (data.packages as PackageItem[]) : []);
        setIsAdmin(Boolean(data.isAdmin));
        setApiWarning(String(data.apiWarning || ''));
      }
    } catch {
      setApiWarning(
        isEn ? 'Could not load your packages list.' : 'No se pudo cargar la lista de paquetes.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPackages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openPackageDetail = async (pkg: PackageItem) => {
    setSelectedPkg(pkg);
    setShowModalPhotos(false);
    setDetail({ loading: true, timeline: [] });
    try {
      const res = await fetch(
        `/api/tracking-public?number=${encodeURIComponent(pkg.trackingNumber)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (res.ok && data?.rawData?.package) {
        setDetail({
          loading: false,
          pkg: data.rawData.package,
          timeline: Array.isArray(data.rawData.timeline) ? data.rawData.timeline : [],
        });
      } else {
        setDetail({
          loading: false,
          error: data?.error || 'Mostrando datos registrados del paquete.',
          timeline: [],
        });
      }
    } catch {
      setDetail({
        loading: false,
        error: 'No se pudo cargar el historial en vivo en este momento.',
        timeline: [],
      });
    }
  };

  const handleCopyTracking = (code: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      navigator.clipboard.writeText(code);
      setCopiedTrk(code);
      setTimeout(() => {
        setCopiedTrk(prev => (prev === code ? null : prev));
      }, 1600);
    } catch {
      // ignore
    }
  };

  // Dynamic counters for the 3 active KPI cards + delivered history count
  const counts = useMemo(() => {
    let warehouse = 0;
    let inTransit = 0;
    let readyCr = 0;
    let delivered = 0;

    for (let i = 0; i < packages.length; i++) {
      const st = packages[i].statusKey;
      if (st === 'bodega_origen') warehouse++;
      else if (st === 'en_transito') inTransit++;
      else if (st === 'disponible') readyCr++;
      else if (st === 'entregado') delivered++;
    }

    return {
      warehouse,
      inTransit,
      readyCr,
      activeTotal: warehouse + inTransit + readyCr,
      delivered,
    };
  }, [packages]);

  const activeFilterCount =
    (serviceFilter !== 'all' ? 1 : 0) +
    (originFilter !== 'all' ? 1 : 0) +
    (dateFrom ? 1 : 0) +
    (dateTo ? 1 : 0);

  const clearAdvancedFilters = () => {
    setServiceFilter('all');
    setOriginFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  const handleSelectKpi = (statusKey: 'bodega_origen' | 'en_transito' | 'disponible') => {
    if (viewMode === 'history') {
      setViewMode('active');
      setActiveStatusFilter(statusKey);
      return;
    }
    setActiveStatusFilter(prev => (prev === statusKey ? 'all' : statusKey));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromMs = dateFrom ? Date.parse(`${dateFrom}T00:00:00-06:00`) : null;
    const toMs = dateTo ? Date.parse(`${dateTo}T23:59:59-06:00`) : null;

    const matched = packages.filter(p => {
      // Strict separation: active list NEVER shows delivered; history ONLY shows delivered
      if (viewMode === 'history') {
        if (p.statusKey !== 'entregado') return false;
      } else {
        if (p.statusKey === 'entregado') return false;
        if (activeStatusFilter !== 'all' && p.statusKey !== activeStatusFilter) return false;
      }

      if (serviceFilter !== 'all' && (p.serviceType || 'Aéreo') !== serviceFilter) return false;

      if (originFilter !== 'all') {
        const orig = (p.originWarehouse || '').toLowerCase();
        if (originFilter === 'Miami' && !orig.includes('miami') && !orig.includes('florida')) return false;
        if (originFilter === 'Madrid' && !orig.includes('madrid') && !orig.includes('espa')) return false;
        if (originFilter === 'China' && !orig.includes('china') && !orig.includes('guangzhou')) return false;
      }

      if (fromMs || toMs) {
        const pkgMs = Date.parse(p.processedAt || p.updatedAt || '');
        if (Number.isNaN(pkgMs)) return false;
        if (fromMs && pkgMs < fromMs) return false;
        if (toMs && pkgMs > toMs) return false;
      }

      if (!q) return true;
      return (
        p.trackingNumber.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.originWarehouse.toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.clientCode || '').toLowerCase().includes(q) ||
        (p.manifestCode || '').toLowerCase().includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      const aDate = sortBy === 'processedAt' ? a.processedAt || a.updatedAt : a.updatedAt || a.processedAt;
      const bDate = sortBy === 'processedAt' ? b.processedAt || b.updatedAt : b.updatedAt || b.processedAt;
      const ta = Date.parse(aDate || '') || 0;
      const tb = Date.parse(bDate || '') || 0;
      return sortDir === 'desc' ? tb - ta : ta - tb;
    });
  }, [
    packages,
    viewMode,
    activeStatusFilter,
    search,
    serviceFilter,
    originFilter,
    dateFrom,
    dateTo,
    sortBy,
    sortDir,
  ]);

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = [
      'Tracking',
      'Consignatario',
      'Modalidad',
      'Descripción',
      'Origen',
      'Peso (lbs)',
      'Fecha Procesado',
      'Última Modificación',
      'Estado',
    ];
    const rows = filtered.map(p => [
      p.trackingNumber,
      `"${(p.clientName || '').replace(/"/g, '""')}"`,
      p.serviceType || 'Aéreo',
      `"${(p.description || '').replace(/"/g, '""')}"`,
      p.originWarehouse,
      formatWeightInLbs(p.weight, p.weightUnit, p.hasInvoicedWeight),
      formatShortDate(p.processedAt || p.updatedAt),
      formatShortDate(p.updatedAt),
      p.statusLabel,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      viewMode === 'history'
        ? 'historial-entregados-jrs-cargo.csv'
        : isAdmin
        ? 'paquetes-activos-jrs-cargo.csv'
        : 'mis-paquetes-jrs-cargo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const modalPhotos = useMemo(() => {
    const detailFotos =
      detail?.pkg?.fotos && detail.pkg.fotos.length > 0
        ? detail.pkg.fotos
        : detail?.pkg?.images || [];
    if (detailFotos.length > 0) return detailFotos;
    return selectedPkg?.images || [];
  }, [detail, selectedPkg]);

  const activeFilterLabel =
    activeStatusFilter === 'bodega_origen'
      ? isEn
        ? 'Received at warehouse'
        : 'Recibido en bodega'
      : activeStatusFilter === 'en_transito'
      ? isEn
        ? 'In transit'
        : 'En tránsito'
      : activeStatusFilter === 'disponible'
      ? isEn
        ? 'Ready for pickup in CR'
        : 'Listo para retirar en CR'
      : null;

  return (
    <div className="space-y-5">
      <style>{`@keyframes jrsTransitFloat{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(2px,-2.5px,0)}}.jrs-transit-badge:hover .jrs-transit-plane,.group:hover .jrs-transit-plane{animation:jrsTransitFloat 1.2s ease-in-out infinite}`}</style>
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B2737] tracking-tight">
            {isAdmin
              ? isEn
                ? 'All Packages'
                : 'Todos los Paquetes'
              : isEn
              ? 'My Packages'
              : 'Mis Paquetes'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? isEn
                ? 'Track active shipments by stage or review delivered package history.'
                : 'Supervisa el avance de tus envíos activos por etapa o consulta el historial de entregados.'
              : isEn
              ? 'Track your active shipments in real time or view your delivered history.'
              : 'Sigue el progreso de tus envíos activos en tiempo real o consulta tu historial de entregados.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-9 px-3.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 hover:border-[#0B2737]/40 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer transition-colors shadow-sm"
          >
            <Download size={13} />
            <span>{isEn ? 'Export CSV' : 'Exportar CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => loadPackages(true)}
            className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
          >
            <RefreshCw
              size={13}
              className={loading ? 'animate-spin text-[#FACC15]' : 'text-[#FACC15]'}
            />
            <span>{isEn ? 'Refresh' : 'Actualizar'}</span>
          </button>
        </div>
      </div>

      {apiWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
          <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
          <span>{apiWarning}</span>
        </div>
      )}

      {/* 1. Tres tarjetas superiores de resumen (exclusivamente estados activos) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Tarjeta 1: Recibido en bodega */}
        <button
          type="button"
          onClick={() => handleSelectKpi('bodega_origen')}
          className={`group text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer relative overflow-hidden ${
            viewMode === 'active' && activeStatusFilter === 'bodega_origen'
              ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-md ring-2 ring-[#0B2737]/20'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-[#0B2737]/35 hover:shadow-md shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  viewMode === 'active' && activeStatusFilter === 'bodega_origen'
                    ? 'bg-white/15 text-[#FACC15]'
                    : 'bg-[#0B2737]/[0.08] text-[#0B2737] group-hover:bg-[#0B2737] group-hover:text-[#FACC15]'
                }`}
              >
                <Warehouse size={19} />
              </div>
              <p
                className={`text-3xl font-black tracking-tight tabular-nums leading-none pt-1 ${
                  viewMode === 'active' && activeStatusFilter === 'bodega_origen'
                    ? 'text-white'
                    : 'text-[#0B2737]'
                }`}
              >
                {counts.warehouse}
              </p>
              <p
                className={`text-xs sm:text-[13px] font-semibold ${
                  viewMode === 'active' && activeStatusFilter === 'bodega_origen'
                    ? 'text-slate-200'
                    : 'text-slate-600'
                }`}
              >
                {isEn ? 'Received at warehouse' : 'Recibido en bodega'}
              </p>
            </div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                viewMode === 'active' && activeStatusFilter === 'bodega_origen'
                  ? 'bg-[#FACC15] text-[#0B2737]'
                  : 'bg-slate-100 text-slate-500 group-hover:bg-[#0B2737]/10 group-hover:text-[#0B2737]'
              }`}
            >
              {viewMode === 'active' && activeStatusFilter === 'bodega_origen'
                ? isEn
                  ? 'Filtered'
                  : 'Filtrado'
                : isEn
                ? 'Step 1'
                : 'Etapa 1'}
            </span>
          </div>
        </button>

        {/* Tarjeta 2: En tránsito */}
        <button
          type="button"
          onClick={() => handleSelectKpi('en_transito')}
          className={`group text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer relative overflow-hidden ${
            viewMode === 'active' && activeStatusFilter === 'en_transito'
              ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-md ring-2 ring-[#FACC15]/40'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-amber-300 hover:shadow-md shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  viewMode === 'active' && activeStatusFilter === 'en_transito'
                    ? 'bg-[#FACC15] text-[#0B2737]'
                    : 'bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white'
                }`}
              >
                <Plane size={19} />
              </div>
              <p
                className={`text-3xl font-black tracking-tight tabular-nums leading-none pt-1 ${
                  viewMode === 'active' && activeStatusFilter === 'en_transito'
                    ? 'text-white'
                    : 'text-[#0B2737]'
                }`}
              >
                {counts.inTransit}
              </p>
              <p
                className={`text-xs sm:text-[13px] font-semibold ${
                  viewMode === 'active' && activeStatusFilter === 'en_transito'
                    ? 'text-slate-200'
                    : 'text-slate-600'
                }`}
              >
                {isEn ? 'In transit' : 'En tránsito'}
              </p>
            </div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                viewMode === 'active' && activeStatusFilter === 'en_transito'
                  ? 'bg-[#FACC15] text-[#0B2737]'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {viewMode === 'active' && activeStatusFilter === 'en_transito'
                ? isEn
                  ? 'Filtered'
                  : 'Filtrado'
                : isEn
                ? 'Step 2'
                : 'Etapa 2'}
            </span>
          </div>
        </button>

        {/* Tarjeta 3: Listo para retirar en CR */}
        <button
          type="button"
          onClick={() => handleSelectKpi('disponible')}
          className={`group text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer relative overflow-hidden ${
            viewMode === 'active' && activeStatusFilter === 'disponible'
              ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-md ring-2 ring-emerald-400/40'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-emerald-300 hover:shadow-md shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  viewMode === 'active' && activeStatusFilter === 'disponible'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white'
                }`}
              >
                <PackageCheck size={19} />
              </div>
              <p
                className={`text-3xl font-black tracking-tight tabular-nums leading-none pt-1 ${
                  viewMode === 'active' && activeStatusFilter === 'disponible'
                    ? 'text-white'
                    : 'text-[#0B2737]'
                }`}
              >
                {counts.readyCr}
              </p>
              <p
                className={`text-xs sm:text-[13px] font-semibold ${
                  viewMode === 'active' && activeStatusFilter === 'disponible'
                    ? 'text-slate-200'
                    : 'text-slate-600'
                }`}
              >
                {isEn ? 'Ready for pickup in CR' : 'Listo para retirar en CR'}
              </p>
            </div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                viewMode === 'active' && activeStatusFilter === 'disponible'
                  ? 'bg-emerald-400 text-[#0B2737]'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {viewMode === 'active' && activeStatusFilter === 'disponible'
                ? isEn
                  ? 'Filtered'
                  : 'Filtrado'
                : isEn
                ? 'Step 3'
                : 'Etapa 3'}
            </span>
          </div>
        </button>
      </div>

      {/* Barra de búsqueda y filtros (Modalidad, Orden, Fechas/Origen) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-3.5 space-y-3 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search by tracking number, contents, consignee, or warehouse...'
                  : 'Buscar por número de tracking, contenido, consignatario o bodega...'
              }
              className="w-full h-9 pl-10 pr-8 rounded-xl bg-slate-50 border border-slate-200/90 text-base sm:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#12435E] outline-none transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                title={isEn ? 'Clear search' : 'Limpiar búsqueda'}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center h-9 rounded-xl bg-slate-100 p-1">
              {(['all', 'Aéreo', 'Marítimo'] as const).map(svc => (
                <button
                  key={svc}
                  type="button"
                  onClick={() => setServiceFilter(svc)}
                  className={`h-7 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-all ${
                    serviceFilter === svc
                      ? 'bg-[#0B2737] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0B2737]'
                  }`}
                >
                  {svc === 'Aéreo' && (
                    <Plane
                      size={11}
                      className={serviceFilter === svc ? 'text-[#FACC15]' : 'text-amber-500'}
                    />
                  )}
                  {svc === 'Marítimo' && (
                    <Ship
                      size={11}
                      className={serviceFilter === svc ? 'text-[#FACC15]' : 'text-[#12435E]'}
                    />
                  )}
                  <span>
                    {svc === 'all'
                      ? isEn
                        ? 'All'
                        : 'Todos'
                      : svc === 'Aéreo'
                      ? isEn
                        ? 'Air'
                        : 'Aéreo'
                      : isEn
                      ? 'Maritime'
                      : 'Marítimo'}
                  </span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSortDir(prev => (prev === 'desc' ? 'asc' : 'desc'))}
              className="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              title={isEn ? 'Toggle sort order' : 'Cambiar orden por fecha'}
            >
              <ArrowUpDown size={13} className="text-[#12435E]" />
              <span>
                {sortDir === 'desc'
                  ? isEn
                    ? 'Newest'
                    : 'Recientes'
                  : isEn
                  ? 'Oldest'
                  : 'Antiguos'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters(prev => !prev)}
              className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                showFilters || activeFilterCount > 0
                  ? 'bg-[#0B2737] text-white border-[#0B2737]'
                  : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal
                size={13}
                className={showFilters || activeFilterCount > 0 ? 'text-[#FACC15]' : ''}
              />
              <span>{isEn ? 'Dates' : 'Fechas'}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#0B2737] text-[10px] font-black leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Panel desplegable de Filtros por Fecha, Orden y Origen */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isEn ? 'From date' : 'Fecha desde'}
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#12435E] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isEn ? 'To date' : 'Fecha hasta'}
              </label>
              <input
                type="date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#12435E] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isEn ? 'Origin warehouse' : 'Bodega de origen'}
              </label>
              <select
                value={originFilter}
                onChange={e => setOriginFilter(e.target.value as typeof originFilter)}
                className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="all">{isEn ? 'All warehouses' : 'Todas las bodegas'}</option>
                <option value="Miami">Miami, Florida</option>
                <option value="Madrid">{isEn ? 'Madrid, Spain' : 'Madrid, España'}</option>
                <option value="China">China</option>
              </select>
            </div>

            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isEn ? 'Sort by' : 'Ordenar por'}
              </label>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'processedAt' | 'updatedAt')}
                className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="processedAt">
                  {isEn ? 'Processed date' : 'Fecha de procesamiento'}
                </option>
                <option value="updatedAt">
                  {isEn ? 'Last updated' : 'Última actualización'}
                </option>
              </select>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={clearAdvancedFilters}
                disabled={activeFilterCount === 0}
                className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                {isEn ? 'Clear filters' : 'Limpiar filtros'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cabecera de sección: Paquetes activos vs Historial de entregados */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {viewMode === 'history' ? (
            <>
              <button
                type="button"
                onClick={() => setViewMode('active')}
                className="h-8 px-3 rounded-xl bg-white border border-slate-200/90 hover:border-[#0B2737]/40 text-xs font-bold text-[#0B2737] inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
              >
                <ArrowLeft size={13} />
                <span>{isEn ? 'Back to active' : 'Volver a activos'}</span>
              </button>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B2737] tracking-tight inline-flex items-center gap-2">
                <span>{isEn ? 'Delivered History' : 'Historial de entregados'}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold tabular-nums">
                  {filtered.length}
                </span>
              </h2>
            </>
          ) : (
            <>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B2737] tracking-tight inline-flex items-center gap-2">
                <span>{isEn ? 'Active Packages' : 'Paquetes activos'}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#0B2737]/[0.08] text-[#0B2737] text-xs font-extrabold tabular-nums">
                  {filtered.length}
                </span>
              </h2>

              {activeFilterLabel && (
                <button
                  type="button"
                  onClick={() => setActiveStatusFilter('all')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B2737] text-white text-[11px] font-bold hover:bg-[#12435E] transition-colors cursor-pointer"
                  title={isEn ? 'Remove status filter' : 'Quitar filtro de estado'}
                >
                  <span>{activeFilterLabel}</span>
                  <X size={12} className="text-[#FACC15]" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Botón independiente de Historial de entregados */}
        {viewMode === 'active' && (
          <button
            type="button"
            onClick={() => setViewMode('history')}
            className="h-9 px-3.5 rounded-xl bg-white hover:bg-[#0B2737] text-[#0B2737] hover:text-white border border-slate-200/90 hover:border-[#0B2737] text-xs font-bold inline-flex items-center gap-2 transition-all duration-200 cursor-pointer shadow-sm group"
          >
            <History
              size={14}
              className="text-[#12435E] group-hover:text-[#FACC15] transition-colors"
            />
            <span>{isEn ? 'Delivered history' : 'Historial de entregados'}</span>
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 group-hover:bg-white/15 text-slate-700 group-hover:text-[#FACC15] text-[11px] font-extrabold tabular-nums transition-colors">
              {counts.delivered}
            </span>
          </button>
        )}
      </div>

      {/* 2. Lista de paquetes en tarjetas horizontales modernas (100% responsive) */}
      <div className="space-y-3">
        {loading ? (
          [0, 1, 2].map(idx => (
            <div
              key={`skel-${idx}`}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm animate-pulse space-y-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-100 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 bg-slate-200/80 rounded" />
                  <div className="h-3.5 w-2/3 bg-slate-100 rounded" />
                  <div className="h-3 w-48 bg-slate-100 rounded" />
                </div>
                <div className="h-6 w-24 bg-slate-100 rounded-full shrink-0" />
              </div>
              <div className="h-10 bg-slate-50 rounded-xl" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-[#0B2737]/[0.06] text-[#0B2737] flex items-center justify-center mx-auto mb-3">
              {viewMode === 'history' ? <History size={22} /> : <Package size={22} />}
            </div>
            <p className="text-sm font-bold text-[#0B2737]">
              {viewMode === 'history'
                ? isEn
                  ? 'No delivered packages found'
                  : 'No se encontraron paquetes entregados'
                : isEn
                ? 'No active packages in this view'
                : 'No hay paquetes activos en esta vista'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {activeFilterLabel || search || activeFilterCount > 0
                ? isEn
                  ? 'Try adjusting or clearing your search and filters.'
                  : 'Prueba ajustando o limpiando tu búsqueda y filtros seleccionados.'
                : viewMode === 'active' && counts.delivered > 0
                ? isEn
                  ? `You have ${counts.delivered} delivered packages available in your history.`
                  : `Tienes ${counts.delivered} paquetes entregados disponibles en tu historial.`
                : isEn
                ? 'Your packages will appear here as soon as they are received at our warehouse.'
                : 'Tus paquetes aparecerán aquí en cuanto sean recibidos en nuestra bodega.'}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
              {(activeStatusFilter !== 'all' || search || activeFilterCount > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveStatusFilter('all');
                    setSearch('');
                    clearAdvancedFilters();
                  }}
                  className="h-8 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  {isEn ? 'Reset filters' : 'Restablecer filtros'}
                </button>
              )}
              {viewMode === 'active' && counts.delivered > 0 && (
                <button
                  type="button"
                  onClick={() => setViewMode('history')}
                  className="h-8 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <History size={13} className="text-[#FACC15]" />
                  <span>
                    {isEn
                      ? `View delivered history (${counts.delivered})`
                      : `Ver historial de entregados (${counts.delivered})`}
                  </span>
                </button>
              )}
            </div>
          </div>
        ) : (
          filtered.map(pkg => {
            const thumb = pkg.images && pkg.images.length > 0 ? pkg.images[0].url : null;
            const isCopied = copiedTrk === pkg.trackingNumber;
            const modeLabel =
              pkg.serviceType === 'Marítimo'
                ? isEn
                  ? 'Maritime'
                  : 'Marítimo'
                : isEn
                ? 'Air'
                : 'Aéreo';

            return (
              <article
                key={pkg.trackingNumber}
                onClick={() => openPackageDetail(pkg)}
                className="group bg-white rounded-2xl border border-slate-200/85 hover:border-[#0B2737]/30 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden cursor-pointer"
              >
                <div className="p-4 sm:p-5">
                  {/* Cabecera horizontal de la tarjeta */}
                  <div className="flex items-start gap-3.5 sm:gap-4">
                    {/* Foto real del paquete */}
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-slate-200/90 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 relative">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumb}
                          alt={pkg.trackingNumber}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#0B2737]/[0.04] text-[#0B2737]/40">
                          <Package size={24} />
                        </div>
                      )}
                      {pkg.images && pkg.images.length > 1 && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-[#0B2737]/80 text-white text-[9.5px] font-bold leading-none">
                          +{pkg.images.length - 1}
                        </span>
                      )}
                    </div>

                    {/* Información principal */}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="font-mono text-sm sm:text-[15px] font-extrabold text-[#0B2737] group-hover:text-[#12435E] break-all leading-tight">
                            {pkg.trackingNumber}
                          </span>
                          <button
                            type="button"
                            onClick={e => handleCopyTracking(pkg.trackingNumber, e)}
                            className={`h-6 px-1.5 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 ${
                              isCopied
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-50 border-slate-200/80 text-slate-500 hover:text-[#0B2737] hover:border-slate-300'
                            }`}
                            title={isEn ? 'Copy tracking number' : 'Copiar número de tracking'}
                          >
                            {isCopied ? <Check size={11} /> : <Copy size={11} />}
                            <span className="hidden sm:inline">
                              {isCopied ? (isEn ? 'Copied' : 'Copiado') : isEn ? 'Copy' : 'Copiar'}
                            </span>
                          </button>
                        </div>

                        {/* Badge de estado actual */}
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${getStatusBadgeClasses(
                            pkg.statusKey
                          )}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              pkg.statusKey === 'disponible' || pkg.statusKey === 'entregado'
                                ? 'bg-emerald-500'
                                : pkg.statusKey === 'en_transito'
                                ? 'bg-amber-500'
                                : 'bg-[#0B2737]'
                            }`}
                          />
                          <span>{pkg.statusLabel}</span>
                        </span>
                      </div>

                      {/* Descripción del contenido */}
                      <p className="text-xs sm:text-[13px] font-medium text-slate-700 line-clamp-2 leading-snug">
                        {pkg.description}
                      </p>

                      {/* Consignatario + Modalidad + Peso */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-0.5 text-[11.5px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold border ${
                            pkg.serviceType === 'Marítimo'
                              ? 'bg-sky-50 text-[#12435E] border-sky-200/80'
                              : 'bg-amber-50 text-amber-800 border-amber-200/80'
                          }`}
                        >
                          {pkg.serviceType === 'Marítimo' ? <Ship size={11} /> : <Plane size={11} />}
                          <span>{modeLabel}</span>
                        </span>

                        <span className="inline-flex items-center gap-1 font-bold text-[#0B2737] tabular-nums">
                          <Scale size={12} className="text-slate-400" />
                          <span>
                            {formatWeightInLbs(pkg.weight, pkg.weightUnit, pkg.hasInvoicedWeight)}
                          </span>
                        </span>

                        {pkg.clientName && (
                          <span className="inline-flex items-center gap-1 text-slate-500 truncate max-w-[260px] sm:max-w-[340px]">
                            <User size={12} className="text-slate-400 shrink-0" />
                            <span className="truncate">
                              <span className="text-slate-400">
                                {isEn ? 'Consignee:' : 'Consignatario:'}
                              </span>{' '}
                              <span className="font-medium text-slate-700">{pkg.clientName}</span>
                            </span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Línea de progreso visual de 3 etapas */}
                  <PackageProgressTrack statusKey={pkg.statusKey} isEn={isEn} />
                </div>

                {/* Pie de tarjeta: fechas + botón Ver detalles */}
                <div className="px-4 sm:px-5 py-2.5 bg-slate-50/75 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={12} className="text-slate-400" />
                      <span>
                        {isEn ? 'Processed:' : 'Procesado:'}{' '}
                        <strong className="font-semibold text-slate-700">
                          {formatShortDate(pkg.processedAt || pkg.updatedAt)}
                        </strong>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={12} className="text-slate-400" />
                      <span>
                        {isEn ? 'Updated:' : 'Actualizado:'}{' '}
                        <strong className="font-semibold text-slate-700">
                          {formatShortDate(pkg.updatedAt)}
                        </strong>
                      </span>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      openPackageDetail(pkg);
                    }}
                    className="inline-flex items-center gap-1 font-bold text-[#12435E] group-hover:text-[#0B2737] transition-colors cursor-pointer ml-auto"
                  >
                    <span>{isEn ? 'View details' : 'Ver detalles'}</span>
                    <ChevronRight
                      size={14}
                      className="group-hover:translate-x-0.5 transition-transform"
                    />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Modal interactivo de Imagen + Información de Tracking */}
      {selectedPkg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedPkg(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[92dvh] overflow-hidden shadow-2xl flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            {/* Header oscuro */}
            <div className="bg-[#0B2737] text-white px-6 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#FACC15]">
                  {isEn ? 'Package Details' : 'Detalle de Paquete'} · {selectedPkg.serviceType || 'Aéreo'}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <h2 className="font-mono font-bold text-sm sm:text-lg break-all">
                    {selectedPkg.trackingNumber}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopyTracking(selectedPkg.trackingNumber)}
                    className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                    title={isEn ? 'Copy tracking' : 'Copiar tracking'}
                  >
                    {copiedTrk === selectedPkg.trackingNumber ? (
                      <Check size={13} className="text-emerald-300" />
                    ) : (
                      <Copy size={13} />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body scrollable */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* Progreso en el modal */}
              <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/70">
                <PackageProgressTrack statusKey={selectedPkg.statusKey} isEn={isEn} />
              </div>

              {/* Resumen rápido */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    {isEn ? 'Status' : 'Estado'}
                  </p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1">
                    {detail?.pkg?.statusLabel || selectedPkg.statusLabel}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    {isEn ? 'Weight (lbs)' : 'Peso (lbs)'}
                  </p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1">
                    {formatWeightInLbs(
                      detail?.pkg?.weight ?? selectedPkg.weight,
                      detail?.pkg?.weightUnit ?? selectedPkg.weightUnit,
                      detail?.pkg?.hasInvoicedWeight ?? selectedPkg.hasInvoicedWeight
                    )}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    {isEn ? 'Mode' : 'Modalidad'}
                  </p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1 inline-flex items-center gap-1">
                    {selectedPkg.serviceType === 'Marítimo' ? <Ship size={12} /> : <Plane size={12} />}
                    {selectedPkg.serviceType || 'Aéreo'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    {isEn ? 'Origin' : 'Origen'}
                  </p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1 truncate">
                    {selectedPkg.originWarehouse}
                  </p>
                </div>
              </div>

              {/* Descripción y Consignatario */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs">
                <p className="text-slate-700">
                  <strong className="text-[#0B2737]">
                    {isEn ? 'Contents:' : 'Contenido:'}
                  </strong>{' '}
                  {detail?.pkg?.description || selectedPkg.description}
                </p>
                {(detail?.pkg?.consignatario || selectedPkg.clientName) && (
                  <p className="text-slate-600">
                    <strong className="text-[#0B2737]">
                      {isEn ? 'Consignee:' : 'Consignatario:'}
                    </strong>{' '}
                    {detail?.pkg?.consignatario || selectedPkg.clientName}
                  </p>
                )}
              </div>

              {/* Evidencia fotográfica desplegable */}
              <div>
                {modalPhotos.length > 0 ? (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowModalPhotos(prev => !prev)}
                      className="w-full h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-[#0B2737] flex items-center justify-between transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ImageIcon size={14} className="text-[#12435E]" />
                        <span>
                          {showModalPhotos
                            ? isEn
                              ? `Hide package photos (${modalPhotos.length})`
                              : `Ocultar fotos del paquete (${modalPhotos.length})`
                            : isEn
                            ? `View package photos (${modalPhotos.length})`
                            : `Ver fotos del paquete (${modalPhotos.length})`}
                        </span>
                      </span>
                      {showModalPhotos ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </button>

                    {showModalPhotos && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
                        {modalPhotos.map((foto, i) => (
                          <a
                            key={foto.id ?? i}
                            href={foto.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 block group"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={foto.url}
                              alt={`Foto ${i + 1} de ${selectedPkg.trackingNumber}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400 text-center">
                    {isEn
                      ? 'This package does not have warehouse photos attached.'
                      : 'Este paquete no tiene fotografía adjunta en bodega.'}
                  </div>
                )}
              </div>

              {/* Historial de tracking */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                  <Package size={14} className="text-[#0B2737]" />
                  {isEn ? 'Tracking History' : 'Historial de rastreo'}
                </h3>

                {detail?.loading ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    {isEn
                      ? 'Loading real-time tracking history...'
                      : 'Consultando historial en tiempo real...'}
                  </div>
                ) : detail?.timeline && detail.timeline.length > 0 ? (
                  <div className="relative border-l-2 border-slate-100 ml-3 space-y-4">
                    {detail.timeline.map((ev, idx) => {
                      const isLatest = idx === 0;
                      const st = (ev.status || '').toLowerCase();
                      const Icon = st.includes('entregad')
                        ? CheckCircle2
                        : st.includes('bodega central')
                        ? MapPin
                        : st.includes('tránsito') || st.includes('transito')
                        ? Plane
                        : Warehouse;
                      return (
                        <div key={idx} className="relative pl-7">
                          <div
                            className={`absolute -left-[13px] top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm ${
                              isLatest
                                ? 'bg-[#0B2737] text-[#FACC15]'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Icon size={12} />
                          </div>
                          <div
                            className={`p-3 rounded-xl border ${
                              isLatest
                                ? 'bg-amber-50/50 border-amber-200/80 text-[#0B2737]'
                                : 'bg-slate-50/70 border-slate-100 text-slate-600'
                            }`}
                          >
                            <p className="text-xs font-bold">{ev.status}</p>
                            {ev.description && (
                              <p className="text-[11px] opacity-80 mt-0.5">{ev.description}</p>
                            )}
                            {ev.date && (
                              <p className="text-[10.5px] font-semibold opacity-70 mt-1 inline-flex items-center gap-1">
                                <Calendar size={11} />
                                {formatFullDate(ev.date)}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {detail?.error ||
                      (isEn
                        ? 'No additional events recorded yet.'
                        : 'Sin eventos adicionales registrados aún.')}
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 shrink-0">
              <Link
                href={`/portal/rastreo?number=${encodeURIComponent(selectedPkg.trackingNumber)}`}
                className="text-xs font-bold text-[#12435E] hover:underline inline-flex items-center gap-1"
              >
                <span>{isEn ? 'Open in tracking page' : 'Abrir en página de rastreo'}</span>
                <ExternalLink size={12} />
              </Link>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="h-8 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Close' : 'Cerrar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
