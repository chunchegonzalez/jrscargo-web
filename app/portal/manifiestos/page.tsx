'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Plus,
  Plane,
  Ship,
  Trash2,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

type ManifestStatus = 'En tránsito' | 'En aduana' | 'Recibido CR' | 'Cerrado';

type ManifestItem = {
  id: string;
  code: string;
  awb?: string;
  serviceType: 'Aéreo' | 'Marítimo';
  origin: 'Miami' | 'Madrid' | 'China';
  status: ManifestStatus;
  packageCount: number;
  notes?: string;
  createdAtIso: string;
  fromWorldbox?: boolean;
};

type AdminPackage = {
  manifestCode?: string;
  manifestAwb?: string;
  serviceType: 'Aéreo' | 'Marítimo';
  originWarehouse: string;
  updatedAt: string;
};

export default function PortalAdminManifiestosPage() {
  const [manifests, setManifests] = useState<ManifestItem[]>([]);
  const [wbManifests, setWbManifests] = useState<ManifestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [serviceTab, setServiceTab] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');

  // Form
  const [code, setCode] = useState('');
  const [awb, setAwb] = useState('');
  const [serviceType, setServiceType] = useState<'Aéreo' | 'Marítimo'>('Aéreo');
  const [origin, setOrigin] = useState<'Miami' | 'Madrid' | 'China'>('Miami');
  const [status, setStatus] = useState<ManifestStatus>('En tránsito');
  const [packageCount, setPackageCount] = useState('');
  const [notes, setNotes] = useState('');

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
        setManifests(Array.isArray(data.manifests) ? data.manifests : []);

        // Group any manifests detected directly from Worldbox packages
        const pkgs: AdminPackage[] = Array.isArray(data.packages) ? data.packages : [];
        const grouped = new Map<string, ManifestItem>();
        for (const p of pkgs) {
          const mCode = (p.manifestCode || p.manifestAwb || '').trim();
          if (!mCode) continue;
          const existing = grouped.get(mCode.toUpperCase());
          if (existing) {
            existing.packageCount += 1;
          } else {
            const originNorm: 'Miami' | 'Madrid' | 'China' = p.originWarehouse.toLowerCase().includes('china')
              ? 'China'
              : p.originWarehouse.toLowerCase().includes('madrid') || p.originWarehouse.toLowerCase().includes('espa')
              ? 'Madrid'
              : 'Miami';
            grouped.set(mCode.toUpperCase(), {
              id: `wb-${mCode}`,
              code: mCode,
              awb: p.manifestAwb || undefined,
              serviceType: p.serviceType,
              origin: originNorm,
              status: 'En tránsito',
              packageCount: 1,
              createdAtIso: p.updatedAt || new Date().toISOString(),
              fromWorldbox: true,
            });
          }
        }
        setWbManifests(Array.from(grouped.values()));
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_manifest',
          code: code.trim(),
          awb: awb.trim(),
          serviceType,
          origin,
          status,
          packageCount: Number(packageCount) || 0,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setManifests(Array.isArray(data.manifests) ? data.manifests : []);
        setCode('');
        setAwb('');
        setPackageCount('');
        setNotes('');
      } else {
        setError(data.error || 'No se pudo crear el manifiesto.');
      }
    } catch {
      setError('Error de conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: ManifestStatus) => {
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_manifest_status', id, status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.manifests)) {
        setManifests(data.manifests);
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_manifest', id }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.manifests)) {
        setManifests(data.manifests);
      }
    } catch {
      // ignore
    }
  };

  const combined = useMemo(() => {
    const manualCodes = new Set(manifests.map(m => m.code.toUpperCase()));
    const merged = [
      ...manifests,
      ...wbManifests.filter(w => !manualCodes.has(w.code.toUpperCase())),
    ];
    if (serviceTab === 'all') return merged;
    return merged.filter(m => m.serviceType === serviceTab);
  }, [manifests, wbManifests, serviceTab]);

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
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Manifiestos</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Gestión de manifiestos Aéreos y Marítimos, guías AWB/BL y estado aduanal hacia Costa Rica.
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Nuevo Manifiesto */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4"
      >
        <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
          <ClipboardList size={16} className="text-amber-500" />
          Registrar nuevo manifiesto
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Código *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Ej: MAN-2026-045"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              AWB / BL
            </label>
            <input
              type="text"
              value={awb}
              onChange={e => setAwb(e.target.value)}
              placeholder="Opcional"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Modalidad
            </label>
            <select
              value={serviceType}
              onChange={e => setServiceType(e.target.value as 'Aéreo' | 'Marítimo')}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
            >
              <option value="Aéreo">Aéreo</option>
              <option value="Marítimo">Marítimo</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Origen
            </label>
            <select
              value={origin}
              onChange={e => setOrigin(e.target.value as 'Miami' | 'Madrid' | 'China')}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
            >
              <option value="Miami">Miami</option>
              <option value="Madrid">Madrid</option>
              <option value="China">China</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Estado
            </label>
            <select
              value={status}
              onChange={e => setStatus(e.target.value as ManifestStatus)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 outline-none"
            >
              <option value="En tránsito">En tránsito</option>
              <option value="En aduana">En aduana</option>
              <option value="Recibido CR">Recibido CR</option>
              <option value="Cerrado">Cerrado</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Paquetes
            </label>
            <input
              type="number"
              min="0"
              value={packageCount}
              onChange={e => setPackageCount(e.target.value)}
              placeholder="0"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Notas del vuelo o embarque (opcional)"
            className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="h-10 px-5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <Plus size={15} className="text-[#FACC15]" />
            <span>{submitting ? 'Guardando...' : 'Crear Manifiesto'}</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800">
            <AlertCircle size={14} className="text-[#EF4444]" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Listado */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#0B2737]">Manifiestos ({combined.length})</h2>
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
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Cargando manifiestos...</div>
        ) : combined.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No hay manifiestos registrados todavía.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {combined.map(m => (
              <div key={m.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#0B2737]">{m.code}</span>
                    {m.awb && <span className="text-[11px] font-mono text-slate-500">AWB/BL: {m.awb}</span>}
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        m.serviceType === 'Marítimo'
                          ? 'bg-sky-50 text-[#12435E] border-sky-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {m.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                      {m.serviceType}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      {m.origin}
                    </span>
                    <span className="text-[11px] font-semibold text-[#12435E]">
                      {m.packageCount} paquete{m.packageCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  {m.notes && <p className="text-xs text-slate-600">{m.notes}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {m.fromWorldbox ? (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-600">
                      Sincronizado API
                    </span>
                  ) : (
                    <>
                      <select
                        value={m.status}
                        onChange={e => handleStatusChange(m.id, e.target.value as ManifestStatus)}
                        className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                      >
                        <option value="En tránsito">En tránsito</option>
                        <option value="En aduana">En aduana</option>
                        <option value="Recibido CR">Recibido CR</option>
                        <option value="Cerrado">Cerrado</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(m.id)}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 text-xs inline-flex items-center cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
