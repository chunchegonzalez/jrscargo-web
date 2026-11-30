'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Inbox, Plane, Ship, Search, RefreshCw, ShieldAlert } from 'lucide-react';

type AdminPackage = {
  trackingNumber: string;
  clientName?: string;
  description: string;
  weight: string;
  weightUnit: string;
  originWarehouse: string;
  serviceType: 'Aéreo' | 'Marítimo';
  statusKey: 'bodega_origen' | 'en_transito' | 'disponible' | 'entregado';
  statusLabel: string;
  updatedAt: string;
};

export default function PortalAdminRecepcionesPage() {
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [serviceTab, setServiceTab] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'disponible' | 'entregado'>('all');
  const [search, setSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    setForbidden(false);
    try {
      const res = await fetch('/api/portal/admin', { cache: 'no-store' });
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        return;
      }
      const data = await res.json();
      if (res.ok && data.success) {
        const all: AdminPackage[] = Array.isArray(data.packages) ? data.packages : [];
        setPackages(all.filter(p => p.statusKey === 'disponible' || p.statusKey === 'entregado'));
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter(p => {
      if (serviceTab !== 'all' && p.serviceType !== serviceTab) return false;
      if (statusFilter !== 'all' && p.statusKey !== statusFilter) return false;
      if (!q) return true;
      return (
        p.trackingNumber.toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [packages, serviceTab, statusFilter, search]);

  const disponibles = packages.filter(p => p.statusKey === 'disponible').length;
  const entregados = packages.filter(p => p.statusKey === 'entregado').length;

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
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Recepciones Bodega CR</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Paquetes recibidos en Costa Rica disponibles para retiro/envío e historial de entregas.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Actualizar</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Recepciones CR</span>
          <p className="text-2xl font-extrabold text-[#0B2737] mt-1.5">{packages.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Disponibles en Bodega</span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1.5">{disponibles}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Entregados</span>
          <p className="text-2xl font-extrabold text-slate-700 mt-1.5">{entregados}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
            {(['all', 'Aéreo', 'Marítimo'] as const).map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setServiceTab(tab)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  serviceTab === tab ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
                }`}
              >
                {tab === 'Aéreo' && <Plane size={13} className="text-[#FACC15]" />}
                {tab === 'Marítimo' && <Ship size={13} className="text-[#FACC15]" />}
                <span>{tab === 'all' ? 'Todos' : tab}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar tracking o cliente..."
                className="h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#12435E] outline-none w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">Disponibles y Entregados</option>
              <option value="disponible">Solo Disponibles CR</option>
              <option value="entregado">Solo Entregados</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Cargando recepciones...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
            <Inbox size={22} className="text-slate-300" />
            <span>No hay recepciones que coincidan con los filtros.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tracking</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Modalidad</th>
                  <th className="py-3 px-4">Peso</th>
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
                    <td className="py-3 px-4 font-semibold text-slate-800">{pkg.clientName || 'Sin asignar'}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          pkg.serviceType === 'Marítimo'
                            ? 'bg-sky-50 text-[#12435E] border-sky-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {pkg.serviceType === 'Marítimo' ? <Ship size={11} /> : <Plane size={11} />}
                        {pkg.serviceType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {pkg.weight} {pkg.weightUnit}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          pkg.statusKey === 'disponible'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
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
        )}
      </div>
    </div>
  );
}
