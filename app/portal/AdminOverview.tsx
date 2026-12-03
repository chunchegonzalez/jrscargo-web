'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';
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
} from 'lucide-react';

type AdminStatsResponse = {
  success: boolean;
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
  clients?: Array<{
    id: string;
    name: string;
    email: string;
    portalActive: boolean;
    packageCount: number;
    claimCount: number;
    prealertCount: number;
  }>;
  prealerts?: Array<{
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
  claims?: Array<{
    trackingNumber: string;
    clientName: string;
    clientEmail: string;
    description?: string;
    claimedAtIso: string;
  }>;
  retentions?: Array<{
    id: string;
    trackingNumber: string;
    clientName: string;
    reason: string;
    status: string;
  }>;
  manifests?: Array<{
    id: string;
    code: string;
    serviceType: 'Aéreo' | 'Marítimo';
    status: string;
    packageCount: number;
  }>;
};

export default function AdminOverview() {
  const [data, setData] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = async (force = false) => {
    if (force) invalidatePortalClientCache('portal_admin');
    const cached = !force ? getCachedPortalData<AdminStatsResponse>('portal_admin') : null;
    if (cached && cached.success) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const { ok, data: json } = await fetchPortalCached<AdminStatsResponse>(
        'portal_admin',
        '/api/portal/admin',
        { force }
      );
      if (ok && json && json.success) {
        setData(json);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const summary = data?.summary;
  const clients = data?.clients || [];
  const prealerts = data?.prealerts || [];
  const claims = data?.claims || [];

  const activeClients = clients.filter(c => c.portalActive).length;
  const activationPct = clients.length > 0 ? Math.round((activeClients / clients.length) * 100) : 0;
  const pendingPrealerts = prealerts.filter(p => p.status === 'Registrada').length;
  const holdPrealerts = prealerts.filter(p => p.holdPackage).length;

  const totalActivePkgs = (summary?.bodega_origen || 0) + (summary?.en_transito || 0);
  const bodegaPct = totalActivePkgs > 0 ? Math.round(((summary?.bodega_origen || 0) / totalActivePkgs) * 100) : 0;
  const transitoPct = totalActivePkgs > 0 ? 100 - bodegaPct : 0;

  const miamiPre = prealerts.filter(p => p.warehouse === 'Miami').length;
  const madridPre = prealerts.filter(p => p.warehouse === 'Madrid').length;
  const chinaPre = prealerts.filter(p => p.warehouse === 'China').length;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B2737] tracking-tight">Resumen Administrativo</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Estadísticas en tiempo real de paquetes, prealertas, solicitudes manuales y actividad de clientes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadStats(true)}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin text-[#FACC15]' : 'text-[#FACC15]'} />
          <span>Actualizar estadísticas</span>
        </button>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
        <Link
          href="/portal/transito"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-[#0B2737]/40 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#0B2737]" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">En Bodega Miami</span>
            <Package size={16} className="text-[#0B2737]" />
          </div>
          <p className="text-3xl font-black text-[#0B2737] tabular-nums mt-2">
            {loading ? '—' : summary?.bodega_origen || 0}
          </p>
          <p className="text-[11px] font-semibold text-[#12435E] mt-0.5">
            {loading ? '—' : `${(summary?.weightsKg?.bodega_origen || 0).toFixed(1)} kg`} en Miami
          </p>
        </Link>

        <Link
          href="/portal/transito"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-amber-400 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#F59E0B]" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">En Tránsito a CR</span>
            <Plane size={16} className="text-amber-600" />
          </div>
          <p className="text-3xl font-black text-amber-600 tabular-nums mt-2">
            {loading ? '—' : summary?.en_transito || 0}
          </p>
          <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
            {loading ? '—' : `${(summary?.weightsKg?.en_transito || 0).toFixed(1)} kg`} · {summary?.aereo || 0} aéreos · {summary?.maritimo || 0} marítimos
          </p>
        </Link>

        <Link
          href="/portal/prealertas"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-emerald-400 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-emerald-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Prealertas Clientes</span>
            <Bell size={16} className="text-emerald-600" />
          </div>
          <p className="text-3xl font-black text-emerald-700 tabular-nums mt-2">
            {loading ? '—' : prealerts.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {pendingPrealerts} registradas · {holdPrealerts} retener
          </p>
        </Link>

        <Link
          href="/portal/clientes"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-[#12435E] hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#12435E]" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Solicitudes Manuales</span>
            <UserPlus size={16} className="text-[#12435E]" />
          </div>
          <p className="text-3xl font-black text-[#12435E] tabular-nums mt-2">
            {loading ? '—' : claims.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Paquetes reclamados por usuarios</p>
        </Link>

        <Link
          href="/portal/clientes"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-slate-300 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-sky-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Clientes Portal</span>
            <Users size={16} className="text-sky-600" />
          </div>
          <p className="text-3xl font-black text-[#0B2737] tabular-nums mt-2">
            {loading ? '—' : clients.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {activeClients} activos ({activationPct}%)
          </p>
        </Link>

        <Link
          href="/portal/prealertas"
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 hover:border-red-300 hover:shadow-md transition-all relative overflow-hidden"
        >
          <div className="absolute top-0 inset-x-0 h-1 bg-[#EF4444]" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Solicitudes Retener</span>
            <PauseCircle size={16} className="text-[#EF4444]" />
          </div>
          <p className="text-3xl font-black text-[#EF4444] tabular-nums mt-2">
            {loading ? '—' : holdPrealerts}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Paquetes pedidos en retención</p>
        </Link>
      </div>

      {/* Resumen de Kilos Totales por Etapa (Worldbox + Inventario CR) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-sm font-bold text-[#0B2737]">Peso Total por Etapa (Kilogramos)</h2>
          <span className="text-[11px] text-slate-400">
            Bodega Miami y Tránsito desde Worldbox · Disponible y Entregado desde Inventario CR
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">En Bodega Miami</p>
            <p className="text-xl font-black text-[#0B2737] tabular-nums mt-1">
              {loading ? '—' : `${(summary?.weightsKg?.bodega_origen || 0).toFixed(1)} kg`}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{summary?.bodega_origen || 0} paquetes</p>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">En Tránsito a CR</p>
            <p className="text-xl font-black text-amber-700 tabular-nums mt-1">
              {loading ? '—' : `${(summary?.weightsKg?.en_transito || 0).toFixed(1)} kg`}
            </p>
            <p className="text-[11px] text-amber-700/80 mt-0.5">{summary?.en_transito || 0} paquetes</p>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-800">Disponible (Inventario CR)</p>
            <p className="text-xl font-black text-emerald-700 tabular-nums mt-1">
              {loading ? '—' : `${(summary?.weightsKg?.disponible || 0).toFixed(1)} kg`}
            </p>
            <p className="text-[11px] text-emerald-700/80 mt-0.5">{summary?.disponible || 0} paquetes</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">Entregado (Inventario CR)</p>
            <p className="text-xl font-black text-slate-700 tabular-nums mt-1">
              {loading ? '—' : `${(summary?.weightsKg?.entregado || 0).toFixed(1)} kg`}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">{summary?.entregado || 0} paquetes</p>
          </div>
        </div>
      </div>

      {/* Gráficos de barras limpias (Operación + Adopción + Bodegas) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-[#0B2737]">Distribución Operativa Activa</h2>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-600">En Bodega Miami ({summary?.bodega_origen || 0})</span>
                <span className="text-[#0B2737]">{bodegaPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#0B2737] rounded-full transition-all" style={{ width: `${bodegaPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-600">En Tránsito a CR ({summary?.en_transito || 0})</span>
                <span className="text-amber-600">{transitoPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#F59E0B] rounded-full transition-all" style={{ width: `${transitoPct}%` }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-600">Clientes con Portal Activo ({activeClients}/{clients.length})</span>
                <span className="text-emerald-700">{activationPct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${activationPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-[#0B2737]">Prealertas por Bodega y Modalidad</h2>
          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Miami</p>
              <p className="text-xl font-black text-[#0B2737] mt-1">{miamiPre}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Madrid</p>
              <p className="text-xl font-black text-[#EF4444] mt-1">{madridPre}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">China</p>
              <p className="text-xl font-black text-amber-600 mt-1">{chinaPre}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800">
              <Plane size={14} className="text-amber-500" />
              Aéreos: {summary?.aereo || 0}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#12435E]">
              <Ship size={14} className="text-[#12435E]" />
              Marítimos: {summary?.maritimo || 0}
            </span>
            <Link href="/portal/prealertas" className="inline-flex items-center gap-1 font-bold text-[#0B2737] hover:underline">
              <span>Ver prealertas</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      </div>

      {/* Actividad reciente de clientes: Prealertas + Solicitudes Manuales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Últimas prealertas */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
              <Bell size={15} className="text-amber-500" />
              Últimas Prealertas de Clientes
            </h2>
            <Link href="/portal/prealertas" className="text-xs font-bold text-[#12435E] hover:underline inline-flex items-center gap-1">
              <span>Ver todas</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          {prealerts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">Sin prealertas registradas aún.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {prealerts.slice(0, 5).map(pr => (
                <div key={pr.id} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs font-bold text-[#0B2737] truncate">{pr.trackingNumber}</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600">
                        {pr.warehouse}
                      </span>
                      {pr.holdPackage && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-50 text-[#EF4444] text-[10px] font-bold">
                          <PauseCircle size={9} />
                          Retener
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-slate-500 truncate mt-0.5">
                      {pr.clientName} · ${Number(pr.declaredValueUsd || 0).toFixed(2)}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                    {pr.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Últimas solicitudes manuales */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
              <UserPlus size={15} className="text-[#12435E]" />
              Solicitudes Manuales Recientes
            </h2>
            <Link href="/portal/clientes" className="text-xs font-bold text-[#12435E] hover:underline inline-flex items-center gap-1">
              <span>Gestionar</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          {claims.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Ningún cliente ha reclamado paquetes manualmente aún.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {claims.slice(0, 5).map(cl => (
                <div key={cl.trackingNumber} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-bold text-[#0B2737] truncate">{cl.trackingNumber}</p>
                    <p className="text-[11.5px] text-slate-500 truncate mt-0.5">
                      {cl.clientName} ({cl.clientEmail})
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {new Date(cl.claimedAtIso).toLocaleDateString('es-CR', {
                      day: '2-digit',
                      month: 'short',
                    })}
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
