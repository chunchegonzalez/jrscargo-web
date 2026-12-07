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
  MapPin,
  Warehouse,
  CheckCircle2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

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
  statusKey: 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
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

export default function PortalPaquetesPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [serviceFilter, setServiceFilter] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | 'Miami' | 'Madrid' | 'China'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'processedAt' | 'updatedAt'>('processedAt');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  // Interactive Detail & Photo Modal
  const [selectedPkg, setSelectedPkg] = useState<PackageItem | null>(null);
  const [detail, setDetail] = useState<TrackingDetail | null>(null);
  const [showModalPhotos, setShowModalPhotos] = useState(false);
  const [copiedTrk, setCopiedTrk] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const est = new URLSearchParams(window.location.search).get('estado');
      if (est && ['bodega_origen', 'en_transito', 'disponible', 'entregado'].includes(est)) {
        setStatusFilter(est);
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
      setApiWarning('No se pudo cargar la lista de paquetes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPackages();
  }, []);

  const openPackageDetail = async (pkg: PackageItem) => {
    setSelectedPkg(pkg);
    setShowModalPhotos(false);
    setDetail({ loading: true, timeline: [] });
    try {
      const res = await fetch(`/api/tracking-public?number=${encodeURIComponent(pkg.trackingNumber)}`, {
        cache: 'no-store',
      });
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

  const handleCopyTracking = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopiedTrk(true);
      setTimeout(() => setCopiedTrk(false), 1600);
    } catch {
      // ignore
    }
  };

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromMs = dateFrom ? Date.parse(`${dateFrom}T00:00:00-06:00`) : null;
    const toMs = dateTo ? Date.parse(`${dateTo}T23:59:59-06:00`) : null;

    const matched = packages.filter(p => {
      if (statusFilter !== 'todos' && p.statusKey !== statusFilter) return false;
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
  }, [packages, search, statusFilter, serviceFilter, originFilter, dateFrom, dateTo, sortBy, sortDir]);

  const toggleDateSort = (field: 'processedAt' | 'updatedAt') => {
    if (sortBy === field) {
      setSortDir(prev => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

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
    a.download = isAdmin ? `todos-paquetes-jrs-cargo.csv` : `mis-paquetes-jrs-cargo.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const modalPhotos = useMemo(() => {
    const detailFotos = detail?.pkg?.fotos && detail.pkg.fotos.length > 0 ? detail.pkg.fotos : detail?.pkg?.images || [];
    if (detailFotos.length > 0) return detailFotos;
    return selectedPkg?.images || [];
  }, [detail, selectedPkg]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B2737] tracking-tight">
            {isAdmin ? (isEn ? 'All Packages' : 'Todos los Paquetes') : isEn ? 'My Packages' : 'Mis Paquetes'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? isEn
                ? 'Full admin view of all registered packages.'
                : 'Vista administrativa completa con todos los paquetes registrados en Worldbox.'
              : isEn
              ? 'View your shipments, filter by date or shipping type, and tap any package for details.'
              : 'Consulta tus envíos, filtra por fecha o modalidad y toca cualquier paquete para ver su detalle.'}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-9 px-3.5 rounded-xl bg-white border border-slate-200/90 text-slate-700 hover:border-[#0B2737]/40 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer transition-colors"
          >
            <Download size={13} />
            <span>{isEn ? 'Export CSV' : 'Exportar CSV'}</span>
          </button>

          <button
            type="button"
            onClick={() => loadPackages(true)}
            className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin text-[#FACC15]' : 'text-[#FACC15]'} />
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

      {/* Barra unificada de pestañas y controles */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 space-y-3 shadow-sm">
        {/* Fila 1: Pestañas de estado en barra segmentada */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 overflow-x-auto">
          {(isAdmin
            ? [
                { id: 'todos', label: isEn ? 'All' : 'Todos', count: packages.length },
                { id: 'bodega_origen', label: isEn ? 'Miami Warehouse' : 'En Bodega Miami', count: packages.filter(p => p.statusKey === 'bodega_origen').length },
                { id: 'en_transito', label: isEn ? 'In Transit to CR' : 'En Tránsito a CR', count: packages.filter(p => p.statusKey === 'en_transito').length },
              ]
            : [
                { id: 'todos', label: isEn ? 'All' : 'Todos', count: packages.length },
                { id: 'bodega_origen', label: isEn ? 'Received at Warehouse' : 'Recibido en Bodega', count: packages.filter(p => p.statusKey === 'bodega_origen').length },
                { id: 'en_transito', label: isEn ? 'In Transit' : 'En Tránsito', count: packages.filter(p => p.statusKey === 'en_transito').length },
                { id: 'disponible', label: isEn ? 'Ready for Pickup in CR' : 'Listo para retirar en CR', count: packages.filter(p => p.statusKey === 'disponible').length },
                { id: 'entregado', label: isEn ? 'Delivered' : 'Entregados', count: packages.filter(p => p.statusKey === 'entregado').length },
              ]
          ).map(tab => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`flex-1 min-w-fit h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0B2737] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2737] hover:bg-white/70'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-extrabold tabular-nums leading-none ${
                    active ? 'bg-white/15 text-[#FACC15]' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Fila 2: Buscador (izquierda) + Modalidad + Orden + Filtros de fecha (derecha) */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={
                isEn
                  ? 'Search by tracking number, contents, or warehouse...'
                  : 'Buscar por número de tracking, contenido o bodega...'
              }
              className="w-full h-9 pl-10 pr-3 rounded-xl bg-slate-50 border border-slate-200/90 text-base sm:text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#12435E] outline-none transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center h-9 rounded-xl bg-slate-100 p-1">
              {(['all', 'Aéreo', 'Marítimo'] as const).map(svc => (
                <button
                  key={svc}
                  type="button"
                  onClick={() => setServiceFilter(svc)}
                  className={`h-7 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-all ${
                    serviceFilter === svc ? 'bg-[#0B2737] text-white shadow-sm' : 'text-slate-600 hover:text-[#0B2737]'
                  }`}
                >
                  {svc === 'Aéreo' && <Plane size={11} className={serviceFilter === svc ? 'text-[#FACC15]' : 'text-amber-500'} />}
                  {svc === 'Marítimo' && <Ship size={11} className={serviceFilter === svc ? 'text-[#FACC15]' : 'text-[#12435E]'} />}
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
              title={isEn ? 'Sort by date' : 'Cambiar orden por fecha'}
            >
              <ArrowUpDown size={13} className="text-[#12435E]" />
              <span>{sortDir === 'desc' ? (isEn ? 'Newest' : 'Recientes') : isEn ? 'Oldest' : 'Antiguos'}</span>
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
              <SlidersHorizontal size={13} className={showFilters || activeFilterCount > 0 ? 'text-[#FACC15]' : ''} />
              <span>{isEn ? 'Dates' : 'Fechas'}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#F59E0B] text-[#0B2737] text-[10px] font-black leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Panel desplegable de Filtros por Fecha y Origen */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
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

      {/* Vista Móvil en Tarjetas (sin scroll horizontal) */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-400">
            {isEn ? 'Loading packages...' : 'Cargando paquetes...'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-400">
            {isEn
              ? 'No packages found matching the selected filters.'
              : 'No se encontraron paquetes con los filtros seleccionados.'}
          </div>
        ) : (
          filtered.map(pkg => {
            const thumb = pkg.images && pkg.images.length > 0 ? pkg.images[0].url : null;
            return (
              <button
                key={pkg.trackingNumber}
                type="button"
                onClick={() => openPackageDetail(pkg)}
                className="w-full text-left bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm active:scale-[0.99] transition-all flex items-start gap-3 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0 mt-0.5">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt={pkg.trackingNumber} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={16} className="text-slate-300" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="font-mono text-xs font-extrabold text-[#0B2737] break-all leading-snug">
                    {pkg.trackingNumber}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">{pkg.description}</p>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                        pkg.statusKey === 'disponible'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : pkg.statusKey === 'en_transito'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : pkg.statusKey === 'entregado'
                          ? 'bg-slate-100 text-slate-600 border-slate-200'
                          : 'bg-[#0B2737]/10 text-[#0B2737] border-[#0B2737]/15'
                      }`}
                    >
                      {pkg.statusLabel}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        pkg.serviceType === 'Marítimo'
                          ? 'bg-sky-50 text-[#12435E] border-sky-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {pkg.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                      {pkg.serviceType || 'Aéreo'}
                    </span>
                    <span className="text-[11px] font-bold text-[#0B2737] tabular-nums">
                      {formatWeightInLbs(pkg.weight, pkg.weightUnit, pkg.hasInvoicedWeight)}
                    </span>
                    <span className="text-[10.5px] text-slate-400 tabular-nums ml-auto">
                      {formatShortDate(pkg.processedAt || pkg.updatedAt)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Tabla compacta y completa (Escritorio / Tablet) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 pl-4 pr-2 w-12">
                  <ImageIcon size={14} className="text-slate-400" />
                </th>
                <th className="py-3 px-3">Tracking / Info</th>
                <th className="py-3 px-3">{isEn ? 'Mode' : 'Modalidad'}</th>
                <th className="py-3 px-3">{isEn ? 'Weight (lbs)' : 'Peso (lbs)'}</th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleDateSort('processedAt')}
                    className={`inline-flex items-center gap-1 uppercase cursor-pointer hover:text-[#0B2737] ${
                      sortBy === 'processedAt' ? 'text-[#0B2737]' : ''
                    }`}
                  >
                    <span>{isEn ? 'Processed Date' : 'Fecha Procesado'}</span>
                    <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleDateSort('updatedAt')}
                    className={`inline-flex items-center gap-1 uppercase cursor-pointer hover:text-[#0B2737] ${
                      sortBy === 'updatedAt' ? 'text-[#0B2737]' : ''
                    }`}
                  >
                    <span>{isEn ? 'Last Updated' : 'Última Modificación'}</span>
                    <ArrowUpDown size={11} />
                  </button>
                </th>
                <th className="py-3 pl-3 pr-4">{isEn ? 'Status' : 'Estado'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    {isEn ? 'Loading packages...' : 'Cargando paquetes...'}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No se encontraron paquetes con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filtered.map(pkg => {
                  const thumb = pkg.images && pkg.images.length > 0 ? pkg.images[0].url : null;
                  return (
                    <tr
                      key={pkg.trackingNumber}
                      onClick={() => openPackageDetail(pkg)}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer group"
                    >
                      {/* Foto miniatura */}
                      <td className="py-3 pl-4 pr-2">
                        <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center shrink-0">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt={pkg.trackingNumber}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon size={15} className="text-slate-300" />
                          )}
                        </div>
                      </td>

                      {/* Tracking + Descripción + Consignatario */}
                      <td className="py-3 px-3 max-w-[300px]">
                        <p className="font-mono font-bold text-[#0B2737] group-hover:text-[#12435E] group-hover:underline truncate" title={pkg.trackingNumber}>
                          {pkg.trackingNumber}
                        </p>
                        <p className="text-[11.5px] text-slate-600 truncate mt-0.5" title={pkg.description}>
                          {pkg.description}
                        </p>
                        {pkg.clientName && (
                          <p className="text-[10.5px] text-slate-400 truncate mt-0.5">
                            Consignatario: {pkg.clientName}
                          </p>
                        )}
                      </td>

                      {/* Modalidad Aéreo / Marítimo */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            pkg.serviceType === 'Marítimo'
                              ? 'bg-sky-50 text-[#12435E] border-sky-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {pkg.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                          {pkg.serviceType || 'Aéreo'}
                        </span>
                      </td>

                      {/* Peso en Libras */}
                      <td className="py-3 px-3 font-bold text-[#0B2737] whitespace-nowrap tabular-nums">
                        {formatWeightInLbs(pkg.weight, pkg.weightUnit, pkg.hasInvoicedWeight)}
                      </td>

                      {/* Fecha Procesado */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                        {formatShortDate(pkg.processedAt || pkg.updatedAt)}
                      </td>

                      {/* Última Modificación */}
                      <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                        {formatShortDate(pkg.updatedAt)}
                      </td>

                      {/* Estado */}
                      <td className="py-3 pl-3 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            pkg.statusKey === 'disponible'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : pkg.statusKey === 'en_transito'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : pkg.statusKey === 'entregado'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-[#0B2737]/10 text-[#0B2737] border-[#0B2737]/15'
                          }`}
                        >
                          {pkg.statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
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
                  Detalle de Paquete · {selectedPkg.serviceType || 'Aéreo'}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <h2 className="font-mono font-bold text-sm sm:text-lg break-all">
                    {selectedPkg.trackingNumber}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopyTracking(selectedPkg.trackingNumber)}
                    className="h-7 w-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
                    title="Copiar tracking"
                  >
                    {copiedTrk ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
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
              {/* Resumen rápido */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Estado</p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1">
                    {detail?.pkg?.statusLabel || selectedPkg.statusLabel}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Peso (lbs)</p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1">
                    {formatWeightInLbs(
                      detail?.pkg?.weight ?? selectedPkg.weight,
                      detail?.pkg?.weightUnit ?? selectedPkg.weightUnit,
                      detail?.pkg?.hasInvoicedWeight ?? selectedPkg.hasInvoicedWeight
                    )}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Modalidad</p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1 inline-flex items-center gap-1">
                    {selectedPkg.serviceType === 'Marítimo' ? <Ship size={12} /> : <Plane size={12} />}
                    {selectedPkg.serviceType || 'Aéreo'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Origen</p>
                  <p className="text-xs font-bold text-[#0B2737] mt-1 truncate">
                    {selectedPkg.originWarehouse}
                  </p>
                </div>
              </div>

              {/* Descripción y Consignatario */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs">
                <p className="text-slate-700">
                  <strong className="text-[#0B2737]">Contenido:</strong>{' '}
                  {detail?.pkg?.description || selectedPkg.description}
                </p>
                {(detail?.pkg?.consignatario || selectedPkg.clientName) && (
                  <p className="text-slate-600">
                    <strong className="text-[#0B2737]">Consignatario:</strong>{' '}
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
                            ? `Ocultar fotos del paquete (${modalPhotos.length})`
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
                    Este paquete no tiene fotografía adjunta en bodega.
                  </div>
                )}
              </div>

              {/* Historial de tracking */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-1.5">
                  <Package size={14} className="text-[#0B2737]" />
                  Historial de rastreo
                </h3>

                {detail?.loading ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    Consultando historial en tiempo real...
                  </div>
                ) : detail?.timeline && detail.timeline.length > 0 ? (
                  <div className="relative border-l-2 border-slate-100 ml-3 space-y-4">
                    {detail.timeline.map((ev, idx) => {
                      const isLatest = idx === 0;
                      const st = (ev.status || '').toLowerCase();
                      const Icon =
                        st.includes('entregad')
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
                              isLatest ? 'bg-[#0B2737] text-[#FACC15]' : 'bg-slate-100 text-slate-400'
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
                            {ev.description && <p className="text-[11px] opacity-80 mt-0.5">{ev.description}</p>}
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
                    {detail?.error || 'Sin eventos adicionales registrados aún.'}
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
                <span>Abrir en página de rastreo</span>
                <ExternalLink size={12} />
              </Link>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="h-8 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
