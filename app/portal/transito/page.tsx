'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';
import {
  Plane,
  Ship,
  Package,
  Search,
  RefreshCw,
  Download,
  AlertTriangle,
  ShieldAlert,
  Building2,
  X,
} from 'lucide-react';

type AdminPackage = {
  trackingNumber: string;
  clientName?: string;
  clientCode?: string;
  company?: string;
  description: string;
  weight: string;
  weightUnit: string;
  originWarehouse: string;
  serviceType: 'Aéreo' | 'Marítimo';
  manifestCode?: string;
  manifestAwb?: string;
  statusKey: 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
  statusLabel: string;
  updatedAt: string;
  source: string;
};

export default function PortalAdminTransitoPage() {
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [apiWarning, setApiWarning] = useState('');
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [serviceTab, setServiceTab] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');
  const [statusFilter, setStatusFilter] = useState<'transito_bodega' | 'en_transito' | 'bodega_origen'>('transito_bodega');
  const [companyFilter, setCompanyFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [togglingTrk, setTogglingTrk] = useState('');

  const loadData = async (force = false) => {
    if (force) invalidatePortalClientCache('portal_admin');
    const cached = !force ? getCachedPortalData<Record<string, unknown>>('portal_admin') : null;
    if (cached && cached.success) {
      setPackages(Array.isArray(cached.packages) ? (cached.packages as AdminPackage[]) : []);
      setApiWarning(String(cached.apiWarning || ''));
      setLoading(false);
    } else {
      setLoading(true);
    }
    setForbidden(false);
    try {
      const { ok, status, data } = await fetchPortalCached<Record<string, unknown>>(
        'portal_admin',
        '/api/portal/admin',
        { force }
      );
      if (status === 403 || status === 401) {
        setForbidden(true);
        return;
      }
      if (ok && data && data.success) {
        setPackages(Array.isArray(data.packages) ? (data.packages as AdminPackage[]) : []);
        setApiWarning(String(data.apiWarning || ''));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleServiceType = async (pkg: AdminPackage) => {
    const nextService: 'Aéreo' | 'Marítimo' = pkg.serviceType === 'Marítimo' ? 'Aéreo' : 'Marítimo';
    setTogglingTrk(pkg.trackingNumber);
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'set_package_service',
          trackingNumber: pkg.trackingNumber,
          serviceType: nextService,
        }),
      });
      if (res.ok) {
        setPackages(prev =>
          prev.map(p =>
            p.trackingNumber === pkg.trackingNumber ? { ...p, serviceType: nextService } : p
          )
        );
      }
    } catch {
      // ignore
    } finally {
      setTogglingTrk('');
    }
  };

  const activeBasePackages = useMemo(
    () => packages.filter(p => p.statusKey === 'en_transito' || p.statusKey === 'bodega_origen'),
    [packages]
  );

  const companyOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of activeBasePackages) {
      const comp = (p.company || 'JRS CARGO').trim().toUpperCase();
      counts.set(comp, (counts.get(comp) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [activeBasePackages]);

  const companyScopedPackages = useMemo(() => {
    if (companyFilter === 'all') return activeBasePackages;
    return activeBasePackages.filter(p => (p.company || 'JRS CARGO').trim().toUpperCase() === companyFilter);
  }, [activeBasePackages, companyFilter]);

  const kpiStats = useMemo(() => {
    const parseKg = (weightRaw?: string | number, unitRaw?: string): number => {
      const str = String(weightRaw ?? '').trim();
      const num = parseFloat(str.replace(/[^\d.]/g, ''));
      if (Number.isNaN(num) || num <= 0) return 0;
      const combined = `${str} ${unitRaw || ''}`.toLowerCase();
      if (combined.includes('kg') || combined.includes('kilo')) return num;
      return num * 0.453592;
    };
    const sumKg = (items: AdminPackage[]) =>
      Math.round(items.reduce((acc, p) => acc + parseKg(p.weight, p.weightUnit), 0) * 10) / 10;

    const bodega = companyScopedPackages.filter(p => p.statusKey === 'bodega_origen');
    const transito = companyScopedPackages.filter(p => p.statusKey === 'en_transito');
    const aereo = companyScopedPackages.filter(p => p.serviceType === 'Aéreo');
    const maritimo = companyScopedPackages.filter(p => p.serviceType === 'Marítimo');

    return {
      bodegaCount: bodega.length,
      bodegaKg: sumKg(bodega),
      transitoCount: transito.length,
      transitoKg: sumKg(transito),
      aereoCount: aereo.length,
      maritimoCount: maritimo.length,
    };
  }, [companyScopedPackages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter(p => {
      if (serviceTab !== 'all' && p.serviceType !== serviceTab) return false;
      if (companyFilter !== 'all' && (p.company || 'JRS CARGO').trim().toUpperCase() !== companyFilter) return false;
      if (statusFilter === 'transito_bodega') {
        if (p.statusKey !== 'en_transito' && p.statusKey !== 'bodega_origen') return false;
      } else if (p.statusKey !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.trackingNumber.toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.clientCode || '').toLowerCase().includes(q) ||
        (p.company || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.originWarehouse.toLowerCase().includes(q) ||
        (p.manifestCode || '').toLowerCase().includes(q)
      );
    });
  }, [packages, serviceTab, companyFilter, statusFilter, search]);

  const companyBadgeClass = (comp?: string) => {
    const c = (comp || 'JRS CARGO').toUpperCase();
    if (c.includes('TRINITY')) return 'bg-purple-50 text-purple-800 border-purple-200';
    if (c.includes('ATLANTIC')) return 'bg-sky-50 text-sky-800 border-sky-200';
    if (c.includes('LOGISTICS')) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    return 'bg-slate-100 text-[#0B2737] border-slate-200';
  };

  const exportCsv = () => {
    const headers = ['Tracking', 'Cliente', 'Empresa', 'Servicio', 'Origen', 'Estado', 'Peso', 'Manifiesto', 'Descripción', 'Fecha'];
    const rows = filtered.map(p => [
      p.trackingNumber,
      p.clientName || '',
      p.company || 'JRS CARGO',
      p.serviceType,
      p.originWarehouse,
      p.statusLabel,
      `${p.weight} ${p.weightUnit}`.trim(),
      p.manifestCode || p.manifestAwb || '',
      p.description,
      p.updatedAt,
    ]);
    const csv = [headers, ...rows]
      .map(r => r.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jrs-transito-${serviceTab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (forbidden) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-2">
        <ShieldAlert size={28} className="text-[#EF4444] mx-auto" />
        <h1 className="text-lg font-bold text-[#0B2737]">Acceso restringido</h1>
        <p className="text-xs text-slate-500">Esta vista está disponible únicamente para cuentas administradoras.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Paquetes en Tránsito</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Control general de todos los paquetes activos divididos por modalidad Aérea y Marítima.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Download size={13} />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={loading}
            className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {apiWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
          <AlertTriangle size={15} className="text-amber-600 shrink-0" />
          <span>{apiWarning}</span>
        </div>
      )}

      {/* KPI Cards (todas interactivas para filtrar rápido) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'bodega_origen' ? 'transito_bodega' : 'bodega_origen')}
          className={`text-left rounded-2xl border p-4 shadow-sm transition-all cursor-pointer ${
            statusFilter === 'bodega_origen'
              ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-md ring-2 ring-[#FACC15]/50'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-[#0B2737]/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                statusFilter === 'bodega_origen' ? 'text-[#FACC15]' : 'text-slate-400'
              }`}
            >
              En Bodega (Miami)
            </span>
            {statusFilter === 'bodega_origen' ? (
              <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#0B2737] text-[9.5px] font-black uppercase tracking-wider">
                Filtrando
              </span>
            ) : (
              <Package size={16} className="text-[#0B2737]" />
            )}
          </div>
          <p className={`text-2xl font-extrabold mt-2 ${statusFilter === 'bodega_origen' ? 'text-white' : 'text-[#0B2737]'}`}>
            {kpiStats.bodegaCount}
          </p>
          <p className={`text-[11px] font-semibold mt-0.5 ${statusFilter === 'bodega_origen' ? 'text-slate-300' : 'text-[#12435E]'}`}>
            {kpiStats.bodegaKg.toFixed(1)} kg en bodega origen
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'en_transito' ? 'transito_bodega' : 'en_transito')}
          className={`text-left rounded-2xl border p-4 shadow-sm transition-all cursor-pointer ${
            statusFilter === 'en_transito'
              ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-md ring-2 ring-[#FACC15]/50'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] font-bold uppercase tracking-wider ${
                statusFilter === 'en_transito' ? 'text-[#FACC15]' : 'text-amber-600'
              }`}
            >
              En Tránsito a CR
            </span>
            {statusFilter === 'en_transito' ? (
              <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#0B2737] text-[9.5px] font-black uppercase tracking-wider">
                Filtrando
              </span>
            ) : (
              <Plane size={16} className="text-amber-500" />
            )}
          </div>
          <p className={`text-2xl font-extrabold mt-2 ${statusFilter === 'en_transito' ? 'text-white' : 'text-amber-600'}`}>
            {kpiStats.transitoCount}
          </p>
          <p className={`text-[11px] font-semibold mt-0.5 ${statusFilter === 'en_transito' ? 'text-slate-300' : 'text-amber-700'}`}>
            {kpiStats.transitoKg.toFixed(1)} kg en camino a CR
          </p>
        </button>

        <button
          type="button"
          onClick={() => setServiceTab(serviceTab === 'Aéreo' ? 'all' : 'Aéreo')}
          className={`text-left rounded-2xl border p-4 shadow-sm transition-all cursor-pointer ${
            serviceTab === 'Aéreo'
              ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-md ring-2 ring-[#FACC15]/50'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-[#12435E]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${serviceTab === 'Aéreo' ? 'text-[#FACC15]' : 'text-amber-600'}`}>
              Aéreos Activos
            </span>
            {serviceTab === 'Aéreo' ? (
              <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#0B2737] text-[9.5px] font-black uppercase tracking-wider">
                Filtrando
              </span>
            ) : (
              <Plane size={16} className="text-amber-500" />
            )}
          </div>
          <p className="text-2xl font-extrabold mt-2">{kpiStats.aereoCount}</p>
          <p className={`text-[11px] mt-0.5 ${serviceTab === 'Aéreo' ? 'text-slate-300' : 'text-slate-400'}`}>
            Bodega + Tránsito aéreo
          </p>
        </button>

        <button
          type="button"
          onClick={() => setServiceTab(serviceTab === 'Marítimo' ? 'all' : 'Marítimo')}
          className={`text-left rounded-2xl border p-4 shadow-sm transition-all cursor-pointer ${
            serviceTab === 'Marítimo'
              ? 'bg-[#12435E] text-white border-[#12435E] shadow-md ring-2 ring-[#FACC15]/50'
              : 'bg-white text-slate-900 border-slate-200/80 hover:border-[#12435E]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${serviceTab === 'Marítimo' ? 'text-[#FACC15]' : 'text-[#12435E]'}`}>
              Marítimos Activos
            </span>
            {serviceTab === 'Marítimo' ? (
              <span className="px-1.5 py-0.5 rounded bg-[#FACC15] text-[#0B2737] text-[9.5px] font-black uppercase tracking-wider">
                Filtrando
              </span>
            ) : (
              <Ship size={16} className="text-[#12435E]" />
            )}
          </div>
          <p className="text-2xl font-extrabold mt-2">{kpiStats.maritimoCount}</p>
          <p className={`text-[11px] mt-0.5 ${serviceTab === 'Marítimo' ? 'text-slate-200' : 'text-slate-400'}`}>
            Bodega + Tránsito marítimo
          </p>
        </button>
      </div>

      {/* Tabs Aéreo / Marítimo + Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
            {(['all', 'Aéreo', 'Marítimo'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setServiceTab(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  serviceTab === tab
                    ? 'bg-[#0B2737] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0B2737]'
                }`}
              >
                {tab === 'Aéreo' && <Plane size={13} className="text-[#FACC15]" />}
                {tab === 'Marítimo' && <Ship size={13} className="text-[#FACC15]" />}
                <span>{tab === 'all' ? 'Todos' : tab}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar tracking, cliente, empresa..."
                className="h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-800 focus:bg-white focus:border-[#12435E] outline-none w-full sm:w-56"
              />
            </div>

            <div className="relative inline-flex items-center">
              <Building2 size={13} className="absolute left-2.5 text-slate-400 pointer-events-none" />
              <select
                value={companyFilter}
                onChange={e => setCompanyFilter(e.target.value)}
                aria-label="Filtrar por empresa"
                className="h-9 pl-7 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="all">Todas las empresas</option>
                {companyOptions.map(opt => (
                  <option key={opt.name} value={opt.name}>
                    {opt.name} ({opt.count})
                  </option>
                ))}
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
            >
              <option value="transito_bodega">En Tránsito a CR + En Bodega (Miami)</option>
              <option value="en_transito">Solo En Tránsito a CR</option>
              <option value="bodega_origen">Solo En Bodega (Miami)</option>
            </select>
          </div>
        </div>

        {(statusFilter !== 'transito_bodega' || serviceTab !== 'all' || companyFilter !== 'all') && (
          <div className="px-4 py-2.5 bg-amber-50/70 border-b border-amber-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5 text-slate-700">
              <span className="font-bold text-[#0B2737]">Filtros activos:</span>
              {statusFilter !== 'transito_bodega' && (
                <span className="px-2 py-0.5 rounded-full bg-[#0B2737] text-white text-[11px] font-semibold">
                  {statusFilter === 'bodega_origen' ? 'En Bodega (Miami)' : 'En Tránsito a CR'}
                </span>
              )}
              {serviceTab !== 'all' && (
                <span className="px-2 py-0.5 rounded-full bg-[#12435E] text-white text-[11px] font-semibold">
                  {serviceTab}
                </span>
              )}
              {companyFilter !== 'all' && (
                <span className="px-2 py-0.5 rounded-full bg-white border border-slate-300 text-[#0B2737] text-[11px] font-bold">
                  {companyFilter}
                </span>
              )}
              <span className="text-slate-500 ml-1">({filtered.length} paquetes)</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('transito_bodega');
                setServiceTab('all');
                setCompanyFilter('all');
              }}
              className="text-xs font-bold text-[#0B2737] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <X size={13} />
              <span>Limpiar filtros</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Cargando paquetes en tiempo real...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            No se encontraron paquetes con los filtros seleccionados.
          </div>
        ) : (
          <>
            {/* Vista móvil en tarjetas */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map(pkg => (
                <div key={pkg.trackingNumber} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-extrabold text-[#0B2737] break-all">
                        {pkg.trackingNumber}
                      </p>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5 truncate">
                        {pkg.clientName || 'Sin asignar'}
                      </p>
                      <span
                        className={`mt-1 inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${companyBadgeClass(
                          pkg.company
                        )}`}
                      >
                        {pkg.company || 'JRS CARGO'}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={togglingTrk === pkg.trackingNumber}
                      onClick={() => toggleServiceType(pkg)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 cursor-pointer disabled:opacity-50 ${
                        pkg.serviceType === 'Marítimo'
                          ? 'bg-sky-50 text-[#12435E] border-sky-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {pkg.serviceType === 'Marítimo' ? <Ship size={11} /> : <Plane size={11} />}
                      {pkg.serviceType}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2">{pkg.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5">
                    <span className="text-slate-500">
                      {pkg.originWarehouse} · <strong className="text-[#0B2737]">{pkg.weight} {pkg.weightUnit}</strong>
                    </span>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full font-semibold border ${
                        pkg.statusKey === 'en_transito'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-blue-50 text-blue-800 border-blue-200'
                      }`}
                    >
                      {pkg.statusLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Vista escritorio en tabla */}
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tracking</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Empresa</th>
                  <th className="py-3 px-4">Modalidad</th>
                  <th className="py-3 px-4">Origen / Peso</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map(pkg => (
                  <tr key={pkg.trackingNumber} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-mono font-bold text-[#0B2737]">{pkg.trackingNumber}</p>
                      <p className="text-[11px] text-slate-500 truncate max-w-[220px]">{pkg.description}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{pkg.clientName || 'Sin asignar'}</p>
                      {pkg.clientCode && <p className="text-[11px] font-mono text-slate-400">{pkg.clientCode}</p>}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${companyBadgeClass(
                          pkg.company
                        )}`}
                      >
                        {pkg.company || 'JRS CARGO'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={togglingTrk === pkg.trackingNumber}
                        onClick={() => toggleServiceType(pkg)}
                        title="Clic para cambiar entre Aéreo y Marítimo"
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                          pkg.serviceType === 'Marítimo'
                            ? 'bg-sky-50 hover:bg-sky-100 text-[#12435E] border-sky-200'
                            : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        }`}
                      >
                        {pkg.serviceType === 'Marítimo' ? <Ship size={11} /> : <Plane size={11} />}
                        {pkg.serviceType}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <p className="font-medium">{pkg.originWarehouse}</p>
                      <p className="text-[11px] text-slate-400">
                        {pkg.weight} {pkg.weightUnit}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          pkg.statusKey === 'disponible'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : pkg.statusKey === 'en_transito'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : pkg.statusKey === 'entregado'
                            ? 'bg-slate-100 text-slate-700 border-slate-200'
                            : 'bg-blue-50 text-blue-800 border-blue-200'
                        }`}
                      >
                        {pkg.statusLabel}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                      {pkg.updatedAt
                        ? new Date(pkg.updatedAt).toLocaleDateString('es-CR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
