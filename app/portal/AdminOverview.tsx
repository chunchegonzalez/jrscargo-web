'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Plane,
  Ship,
  Users,
  Bell,
  UserPlus,
  RefreshCw,
  ArrowRight,
  PauseCircle,
  CheckCircle2,
  MapPin,
  Mail,
  Clock,
} from 'lucide-react';

type OverviewResponse = {
  success: boolean;
  generatedAtIso?: string;
  apiWarning?: string | null;
  summary?: {
    total: number;
    bodega_origen: number;
    en_transito: number;
    disponible: number;
    entregado: number;
    aereo: number;
    maritimo: number;
    weightsKg?: {
      bodega_origen: number;
      en_transito: number;
      disponible: number;
      entregado: number;
      total_activo: number;
    };
  };
  clientStats?: {
    total: number;
    active: number;
    activationPct: number;
    recentRegistrations: number;
  };
  prealertStats?: {
    total: number;
    pending: number;
    hold: number;
    miami: number;
    madrid: number;
    china: number;
  };
  recentPrealerts?: Array<{
    id: string;
    trackingNumber: string;
    clientName: string;
    warehouse: string;
    serviceType?: 'Aéreo' | 'Marítimo';
    holdPackage?: boolean;
    status: string;
    declaredValueUsd: number;
    createdAtIso: string;
  }>;
  totalClaims?: number;
  recentClaims?: Array<{
    trackingNumber: string;
    clientName: string;
    clientEmail: string;
    description?: string;
    claimedAtIso: string;
  }>;
};

const OVERVIEW_STORAGE_KEY = 'jrs_portal_admin_overview_v2';

function readStoredOverview(): OverviewResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OVERVIEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: OverviewResponse; savedAt?: number };
    // Usar snapshot instantáneo si tiene menos de 10 minutos
    if (parsed?.data?.success && parsed.savedAt && Date.now() - parsed.savedAt < 10 * 60 * 1000) {
      return parsed.data;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredOverview(data: OverviewResponse): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      OVERVIEW_STORAGE_KEY,
      JSON.stringify({ data, savedAt: Date.now() })
    );
  } catch {
    // ignore quota errors
  }
}

export default function AdminOverview() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async (force = false) => {
    if (force) {
      setRefreshing(true);
    } else {
      const stored = readStoredOverview();
      if (stored) {
        setData(stored);
        setLoading(false);
        setRefreshing(true);
      } else {
        setLoading(true);
      }
    }

    try {
      const url = force
        ? '/api/portal/admin?mode=overview&refresh=1'
        : '/api/portal/admin?mode=overview';
      const res = await fetch(url, { cache: 'no-store' });
      const json = (await res.json().catch(() => null)) as OverviewResponse | null;
      if (res.ok && json && json.success) {
        setData(json);
        writeStoredOverview(json);
      }
    } catch {
      // ignore network error; keep cached view if available
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats(false);
  }, []);

  const summary = data?.summary;
  const weights = summary?.weightsKg;
  const clientStats = data?.clientStats;
  const prealertStats = data?.prealertStats;
  const recentPrealerts = data?.recentPrealerts || [];
  const recentClaims = data?.recentClaims || [];
  const totalClaims = data?.totalClaims || 0;

  const isInitialSkeleton = loading && !data;

  const totalPipelinePkgs =
    (summary?.bodega_origen || 0) +
    (summary?.en_transito || 0) +
    (summary?.disponible || 0);

  const pctOf = (n: number, denom: number) =>
    denom > 0 ? Math.max(n > 0 ? 4 : 0, Math.round((n / denom) * 100)) : 0;

  const updatedLabel = data?.generatedAtIso
    ? new Date(data.generatedAtIso).toLocaleTimeString('es-CR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="space-y-5">
      {/* Encabezado + Accesos Rápidos */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-extrabold text-[#0B2737] tracking-tight">
              Resumen Administrativo
            </h1>
            {updatedLabel && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200/80">
                <Clock size={11} />
                {refreshing ? 'Actualizando...' : `Act. ${updatedLabel}`}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Vista ejecutiva de paquetes en tránsito, inventario CR, prealertas y actividad del portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/portal/transito"
            className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <Plane size={13} className="text-amber-600" />
            <span>Tránsito</span>
          </Link>
          <Link
            href="/portal/prealertas"
            className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <Bell size={13} className="text-emerald-600" />
            <span>Prealertas</span>
            {(prealertStats?.pending || 0) > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                {prealertStats?.pending}
              </span>
            )}
          </Link>
          <Link
            href="/portal/notificaciones"
            className="h-8 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors"
          >
            <Mail size={13} className="text-[#12435E]" />
            <span>Correos</span>
          </Link>
          <button
            type="button"
            onClick={() => loadStats(true)}
            disabled={refreshing}
            className="h-8 px-3 rounded-lg bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin text-[#FACC15]' : 'text-[#FACC15]'} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {/* 4 KPIs Principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/portal/transito"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-[#0B2737]/40 hover:shadow-md transition-all relative overflow-hidden group"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#0B2737]" />
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Bodega Miami
            </span>
            <span className="w-7 h-7 rounded-lg bg-[#0B2737]/10 text-[#0B2737] flex items-center justify-center">
              <Package size={15} />
            </span>
          </div>
          {isInitialSkeleton ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-8 w-16 rounded-md bg-slate-200/80" />
              <div className="h-3 w-24 rounded bg-slate-100" />
            </div>
          ) : (
            <>
              <p className="text-3xl font-black text-[#0B2737] tabular-nums mt-1.5">
                {summary?.bodega_origen || 0}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                <span className="text-[#12435E]">{(weights?.bodega_origen || 0).toFixed(1)} kg</span> en origen
              </p>
            </>
          )}
        </Link>

        <Link
          href="/portal/transito"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-amber-400 hover:shadow-md transition-all relative overflow-hidden group"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#F59E0B]" />
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              En Tránsito a CR
            </span>
            <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Plane size={15} />
            </span>
          </div>
          {isInitialSkeleton ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-8 w-16 rounded-md bg-slate-200/80" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
          ) : (
            <>
              <p className="text-3xl font-black text-amber-600 tabular-nums mt-1.5">
                {summary?.en_transito || 0}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                <span className="text-amber-700">{(weights?.en_transito || 0).toFixed(1)} kg</span> · {summary?.aereo || 0} aéreos · {summary?.maritimo || 0} mar.
              </p>
            </>
          )}
        </Link>

        <Link
          href="/admin/inventario"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-emerald-400 hover:shadow-md transition-all relative overflow-hidden group"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-emerald-500" />
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Disponible en CR
            </span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MapPin size={15} />
            </span>
          </div>
          {isInitialSkeleton ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-8 w-16 rounded-md bg-slate-200/80" />
              <div className="h-3 w-24 rounded bg-slate-100" />
            </div>
          ) : (
            <>
              <p className="text-3xl font-black text-emerald-700 tabular-nums mt-1.5">
                {summary?.disponible || 0}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                <span className="text-emerald-700">{(weights?.disponible || 0).toFixed(1)} kg</span> listos para retiro
              </p>
            </>
          )}
        </Link>

        <Link
          href="/portal/prealertas"
          className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-[#12435E] hover:shadow-md transition-all relative overflow-hidden group"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#12435E]" />
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Prealertas Clientes
            </span>
            <span className="w-7 h-7 rounded-lg bg-sky-50 text-[#12435E] flex items-center justify-center">
              <Bell size={15} />
            </span>
          </div>
          {isInitialSkeleton ? (
            <div className="mt-2.5 space-y-2 animate-pulse">
              <div className="h-8 w-16 rounded-md bg-slate-200/80" />
              <div className="h-3 w-28 rounded bg-slate-100" />
            </div>
          ) : (
            <>
              <p className="text-3xl font-black text-[#12435E] tabular-nums mt-1.5">
                {prealertStats?.total || 0}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-amber-700">{prealertStats?.pending || 0} pendientes</span>
                <span>·</span>
                <span className={(prealertStats?.hold || 0) > 0 ? 'font-bold text-red-600' : ''}>
                  {prealertStats?.hold || 0} retener
                </span>
              </p>
            </>
          )}
        </Link>
      </div>

      {/* Flujo Operativo Unificado + Portal Clientes y Bodegas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Flujo Operativo (Paquetes + Kilos en una sola vista) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0B2737]">Flujo Operativo y Peso (kg)</h2>
              <p className="text-[11px] text-slate-400">
                Worldbox (Miami / Tránsito) e Inventario Costa Rica (Disponible / Entregado)
              </p>
            </div>
            <span className="text-xs font-bold text-[#12435E] bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums">
              {(weights?.total_activo || 0).toFixed(1)} kg activos
            </span>
          </div>

          {isInitialSkeleton ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-10 rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {[
                {
                  label: 'En Bodega Miami',
                  count: summary?.bodega_origen || 0,
                  kg: weights?.bodega_origen || 0,
                  pct: pctOf(summary?.bodega_origen || 0, totalPipelinePkgs),
                  barClass: 'bg-[#0B2737]',
                  badgeClass: 'bg-slate-100 text-[#0B2737]',
                },
                {
                  label: 'En Tránsito a CR',
                  count: summary?.en_transito || 0,
                  kg: weights?.en_transito || 0,
                  pct: pctOf(summary?.en_transito || 0, totalPipelinePkgs),
                  barClass: 'bg-amber-500',
                  badgeClass: 'bg-amber-50 text-amber-800',
                },
                {
                  label: 'Disponible en Inventario CR',
                  count: summary?.disponible || 0,
                  kg: weights?.disponible || 0,
                  pct: pctOf(summary?.disponible || 0, totalPipelinePkgs),
                  barClass: 'bg-emerald-500',
                  badgeClass: 'bg-emerald-50 text-emerald-800',
                },
              ].map(row => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-700">{row.label}</span>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="font-bold text-[#0B2737]">{row.kg.toFixed(1)} kg</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${row.badgeClass}`}>
                        {row.count} paq.
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.barClass}`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}

              <div className="pt-3 mt-1 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  Entregados (Histórico Inventario CR)
                </span>
                <span className="font-bold text-[#0B2737] tabular-nums">
                  {summary?.entregado || 0} paq. · {(weights?.entregado || 0).toFixed(1)} kg
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Clientes del Portal + Prealertas por Bodega */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#0B2737] inline-flex items-center gap-1.5">
                <Users size={15} className="text-sky-600" />
                Comunidad del Portal
              </h2>
              <Link
                href="/portal/clientes"
                className="text-xs font-bold text-[#12435E] hover:underline inline-flex items-center gap-1"
              >
                Clientes <ArrowRight size={12} />
              </Link>
            </div>

            {isInitialSkeleton ? (
              <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-black text-[#0B2737] tabular-nums">
                      {clientStats?.total || 0}
                    </span>
                    <span className="text-xs text-slate-500 ml-1.5">clientes registrados</span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full tabular-nums">
                    {clientStats?.active || 0} activos ({clientStats?.activationPct || 0}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${clientStats?.activationPct || 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <UserPlus size={12} className="text-[#12435E]" />
                    <strong>{totalClaims}</strong> solicitudes manuales
                  </span>
                  {(clientStats?.recentRegistrations || 0) > 0 && (
                    <Link href="/portal/ajustes" className="font-semibold text-[#12435E] hover:underline">
                      {clientStats?.recentRegistrations} registros nuevos →
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Prealertas por Bodega */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Prealertas por Bodega
              </span>
              <span className="text-[11px] text-slate-500 inline-flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Plane size={11} className="text-amber-600" /> {summary?.aereo || 0}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Ship size={11} className="text-[#12435E]" /> {summary?.maritimo || 0}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase text-slate-400">Miami</p>
                <p className="text-lg font-black text-[#0B2737] tabular-nums">
                  {isInitialSkeleton ? '—' : prealertStats?.miami || 0}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase text-slate-400">Madrid</p>
                <p className="text-lg font-black text-[#EF4444] tabular-nums">
                  {isInitialSkeleton ? '—' : prealertStats?.madrid || 0}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 text-center">
                <p className="text-[10px] font-bold uppercase text-slate-400">China</p>
                <p className="text-lg font-black text-amber-600 tabular-nums">
                  {isInitialSkeleton ? '—' : prealertStats?.china || 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Listas Recientes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Últimas Prealertas */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
              <Bell size={15} className="text-amber-600" />
              Últimas Prealertas de Clientes
            </h2>
            <Link
              href="/portal/prealertas"
              className="text-xs font-bold text-[#12435E] hover:underline inline-flex items-center gap-1"
            >
              Ver todas <ArrowRight size={12} />
            </Link>
          </div>
          {isInitialSkeleton ? (
            <div className="p-4 space-y-2.5 animate-pulse">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-11 rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentPrealerts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No hay prealertas registradas todavía.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentPrealerts.map(p => (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#0B2737] truncate">
                        {p.trackingNumber}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {p.warehouse}
                      </span>
                      {p.holdPackage && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-50 text-red-600">
                          <PauseCircle size={10} /> Retener
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {p.clientName} · ${Number(p.declaredValueUsd || 0).toFixed(2)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${
                      p.status === 'Procesada'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Últimas Solicitudes Manuales */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
              <UserPlus size={15} className="text-[#12435E]" />
              Solicitudes Manuales Recientes
            </h2>
            <Link
              href="/portal/clientes"
              className="text-xs font-bold text-[#12435E] hover:underline inline-flex items-center gap-1"
            >
              Gestionar <ArrowRight size={12} />
            </Link>
          </div>
          {isInitialSkeleton ? (
            <div className="p-4 space-y-2.5 animate-pulse">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-11 rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentClaims.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No hay paquetes reclamados manualmente.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentClaims.map(cl => (
                <div
                  key={cl.trackingNumber}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-[#0B2737] truncate">
                      {cl.trackingNumber}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {cl.clientName} ({cl.clientEmail})
                    </p>
                  </div>
                  <span className="shrink-0 text-[10.5px] text-slate-400 tabular-nums">
                    {cl.claimedAtIso
                      ? new Date(cl.claimedAtIso).toLocaleDateString('es-CR', {
                          day: '2-digit',
                          month: 'short',
                        })
                      : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
