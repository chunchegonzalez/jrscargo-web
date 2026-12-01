'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Download, RefreshCw, AlertTriangle, ExternalLink, Plane, Ship } from 'lucide-react';

type PackageItem = {
  trackingNumber: string;
  clientName?: string;
  clientCode?: string;
  description: string;
  weight: string;
  weightUnit: string;
  originWarehouse: string;
  serviceType?: 'Aéreo' | 'Marítimo';
  manifestCode?: string;
  statusKey: 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
  statusLabel: string;
  updatedAt: string;
};

export default function PortalPaquetesPage() {
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [serviceFilter, setServiceFilter] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const est = new URLSearchParams(window.location.search).get('estado');
      if (est && ['bodega_origen', 'en_transito', 'disponible', 'entregado'].includes(est)) {
        setStatusFilter(est);
      }
    }
  }, []);

  const loadPackages = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portal/packages', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setPackages(Array.isArray(data.packages) ? data.packages : []);
        setIsAdmin(Boolean(data.isAdmin));
        setApiWarning(data.apiWarning || '');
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter(p => {
      if (statusFilter !== 'todos' && p.statusKey !== statusFilter) return false;
      if (serviceFilter !== 'all' && (p.serviceType || 'Aéreo') !== serviceFilter) return false;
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
  }, [packages, search, statusFilter, serviceFilter]);

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = isAdmin
      ? ['Tracking', 'Cliente', 'Modalidad', 'Descripción', 'Bodega / Origen', 'Peso', 'Estado']
      : ['Tracking', 'Descripción', 'Bodega / Origen', 'Peso', 'Estado'];
    const rows = filtered.map(p =>
      isAdmin
        ? [
            p.trackingNumber,
            `"${(p.clientName || '').replace(/"/g, '""')}"`,
            p.serviceType || 'Aéreo',
            `"${(p.description || '').replace(/"/g, '""')}"`,
            p.originWarehouse,
            `${p.weight} ${p.weightUnit}`.trim(),
            p.statusLabel,
          ]
        : [
            p.trackingNumber,
            `"${(p.description || '').replace(/"/g, '""')}"`,
            p.originWarehouse,
            `${p.weight} ${p.weightUnit}`.trim(),
            p.statusLabel,
          ]
    );
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isAdmin ? `todos-paquetes-jrs-cargo.csv` : `mis-paquetes-jrs-cargo.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">
            {isAdmin ? 'Todos los Paquetes' : 'Mis Paquetes'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? 'Vista administrativa completa con todos los paquetes registrados en Worldbox y Bodega CR.'
              : 'Busca, filtra y exporta el historial de todos tus paquetes con JRS Cargo.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Download size={14} />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={loadPackages}
            className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {apiWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-900">
          <AlertTriangle size={15} className="text-amber-600 shrink-0 mt-0.5" />
          <span>{apiWarning}</span>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(isAdmin
              ? [
                  { id: 'todos', label: `Todos (${packages.length})` },
                  { id: 'bodega_origen', label: `En Bodega Miami (${packages.filter(p => p.statusKey === 'bodega_origen').length})` },
                  { id: 'en_transito', label: `En Tránsito a CR (${packages.filter(p => p.statusKey === 'en_transito').length})` },
                ]
              : [
                  { id: 'todos', label: `Todos (${packages.length})` },
                  { id: 'bodega_origen', label: `Recibido en Bodega (${packages.filter(p => p.statusKey === 'bodega_origen').length})` },
                  { id: 'en_transito', label: `En Tránsito a CR (${packages.filter(p => p.statusKey === 'en_transito').length})` },
                  { id: 'disponible', label: `Bodega Central CR (${packages.filter(p => p.statusKey === 'disponible').length})` },
                  { id: 'entregado', label: `Entregados (${packages.filter(p => p.statusKey === 'entregado').length})` },
                ]
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-[#0B2737] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                {(['all', 'Aéreo', 'Marítimo'] as const).map(svc => (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => setServiceFilter(svc)}
                    className={`h-7 px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                      serviceFilter === svc ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
                    }`}
                  >
                    {svc === 'Aéreo' && <Plane size={11} className="text-[#FACC15]" />}
                    {svc === 'Marítimo' && <Ship size={11} className="text-[#FACC15]" />}
                    <span>{svc === 'all' ? 'Todos' : svc}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={isAdmin ? 'Buscar guía, cliente o contenido...' : 'Buscar guía, contenido o bodega...'}
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:bg-white focus:border-[#12435E] outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Tracking</th>
                {isAdmin && <th className="py-3 px-4">Cliente</th>}
                {isAdmin && <th className="py-3 px-4">Modalidad</th>}
                <th className="py-3 px-4">Descripción</th>
                <th className="py-3 px-4">Origen</th>
                <th className="py-3 px-4">Peso</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Rastreo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 6} className="py-10 text-center text-slate-400">
                    Cargando paquetes...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 8 : 6} className="py-10 text-center text-slate-400">
                    No se encontraron paquetes con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                filtered.map(pkg => (
                  <tr key={pkg.trackingNumber} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono font-bold text-[#0B2737] whitespace-nowrap">
                      {pkg.trackingNumber}
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-4 text-slate-800 font-semibold max-w-[180px] truncate">
                        {pkg.clientName || 'Sin asignar'}
                      </td>
                    )}
                    {isAdmin && (
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                            pkg.serviceType === 'Marítimo'
                              ? 'bg-sky-50 text-[#12435E] border-sky-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {pkg.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                          {pkg.serviceType || 'Aéreo'}
                        </span>
                      </td>
                    )}
                    <td className="py-3 px-4 text-slate-700 max-w-xs truncate">{pkg.description}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{pkg.originWarehouse}</td>
                    <td className="py-3 px-4 text-slate-700 font-semibold whitespace-nowrap tabular-nums">
                      {pkg.weight !== '—' ? `${pkg.weight} ${pkg.weightUnit}`.trim() : '—'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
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
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Link
                        href={`/portal/rastreo?number=${encodeURIComponent(pkg.trackingNumber)}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#12435E] hover:underline"
                      >
                        <span>Ver detalle</span>
                        <ExternalLink size={12} />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
