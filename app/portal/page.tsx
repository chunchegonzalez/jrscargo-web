'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Package,
  Plane,
  CheckCircle2,
  Clock,
  Search,
  Bell,
  Building2,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';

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
};

export default function PortalDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<Summary>({
    total: 0,
    bodega_origen: 0,
    en_transito: 0,
    disponible: 0,
    entregado: 0,
  });
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [apiWarning, setApiWarning] = useState('');
  const [quickTracking, setQuickTracking] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portal/packages', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setSummary(data.summary);
        setPackages(Array.isArray(data.packages) ? data.packages : []);
        setApiWarning(data.apiWarning || '');
      }
    } catch {
      setApiWarning('No se pudo conectar con el servidor en este momento.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTracking.trim()) return;
    router.push(`/portal/rastreo?number=${encodeURIComponent(quickTracking.trim())}`);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera y buscador rápido de rastreo */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0B2737] via-[#12435E] to-[#0B2737] p-5 sm:p-6 text-white shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FACC15]">
              Resumen de tu cuenta
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-1">
              Tus envíos en tiempo real
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Rastrea tus guías, registra prealertas y consulta tus direcciones de casillero.
            </p>
          </div>
          <form onSubmit={handleQuickTrack} className="flex gap-2 w-full md:w-auto md:min-w-[340px]">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={quickTracking}
                onChange={e => setQuickTracking(e.target.value)}
                placeholder="Rastrear número de guía..."
                className="w-full h-11 pl-10 pr-3 rounded-xl bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-4 rounded-xl bg-[#F59E0B] hover:bg-[#FACC15] text-[#0B2737] text-xs font-extrabold transition-colors cursor-pointer shrink-0"
            >
              Rastrear
            </button>
          </form>
        </div>
      </div>

      {apiWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <span>{apiWarning}</span>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link
          href="/portal/paquetes?estado=bodega_origen"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-[#12435E]/40 transition-all shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">En bodega</span>
            <Clock size={16} className="text-[#12435E]" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-[#0B2737] tabular-nums mt-2">
            {loading ? '—' : summary.bodega_origen}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Miami / Madrid / China</p>
        </Link>

        <Link
          href="/portal/paquetes?estado=en_transito"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-amber-400/60 transition-all shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">En tránsito</span>
            <Plane size={16} className="text-amber-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-amber-600 tabular-nums mt-2">
            {loading ? '—' : summary.en_transito}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">En camino a Costa Rica</p>
        </Link>

        <Link
          href="/portal/paquetes?estado=disponible"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-emerald-400/60 transition-all shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Disponibles CR</span>
            <Package size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-emerald-700 tabular-nums mt-2">
            {loading ? '—' : summary.disponible}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Listos para entrega</p>
        </Link>

        <Link
          href="/portal/paquetes?estado=entregado"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-slate-300 transition-all shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Entregados</span>
            <CheckCircle2 size={16} className="text-slate-500" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-800 tabular-nums mt-2">
            {loading ? '—' : summary.entregado}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Historial completado</p>
        </Link>
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Link
          href="/portal/prealertas"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-[#0B2737]/40 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Bell size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0B2737]">Registrar Prealerta</p>
              <p className="text-xs text-slate-500">Avisa antes de que tu paquete llegue a bodega</p>
            </div>
          </div>
          <ArrowRight size={16} className="text-slate-400 group-hover:text-[#0B2737] transition-colors" />
        </Link>

        <Link
          href="/portal/direcciones"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-[#0B2737]/40 transition-all flex items-center justify-between group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0B2737]/10 text-[#0B2737] flex items-center justify-center shrink-0">
              <Building2 size={18} />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0B2737]">Mis Direcciones de Casillero</p>
              <p className="text-xs text-slate-500">Miami, Madrid y China con tu código personal</p>
            </div>
          </div>
          <ArrowRight size={16} className="text-slate-400 group-hover:text-[#0B2737] transition-colors" />
        </Link>
      </div>

      {/* Paquetes recientes */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0B2737]">Paquetes recientes</h2>
            <p className="text-xs text-slate-500">Movimientos asociados a tu casillero desde noviembre 2026</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span>Actualizar</span>
            </button>
            <Link
              href="/portal/paquetes"
              className="text-xs font-bold text-[#12435E] hover:underline"
            >
              Ver todos →
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Cargando tus paquetes...</div>
        ) : packages.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">Aún no tienes paquetes registrados</p>
            <p className="text-xs text-slate-500">
              Cuando compres en línea, crea una prealerta o rastrea tu guía directamente.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {packages.slice(0, 6).map(pkg => (
              <Link
                key={pkg.trackingNumber}
                href={`/portal/rastreo?number=${encodeURIComponent(pkg.trackingNumber)}`}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs font-bold text-[#0B2737] truncate">
                    {pkg.trackingNumber}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {pkg.description} &middot; {pkg.originWarehouse}
                    {pkg.weight && pkg.weight !== '—' ? ` · ${pkg.weight} ${pkg.weightUnit}`.trim() : ''}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold w-fit shrink-0 ${
                    pkg.statusKey === 'disponible'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : pkg.statusKey === 'en_transito'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : pkg.statusKey === 'entregado'
                          ? 'bg-slate-100 text-slate-600 border border-slate-200'
                          : 'bg-[#0B2737]/10 text-[#0B2737] border border-[#0B2737]/15'
                  }`}
                >
                  {pkg.statusLabel}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
