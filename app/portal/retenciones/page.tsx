'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Plus,
  CheckCircle2,
  Trash2,
  Plane,
  Ship,
  Search,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

type RetentionItem = {
  id: string;
  trackingNumber: string;
  clientName: string;
  serviceType: 'Aéreo' | 'Marítimo';
  reason: string;
  notes?: string;
  status: 'Retenido' | 'Liberado';
  createdAtIso: string;
  releasedAtIso?: string;
};

export default function PortalAdminRetencionesPage() {
  const [retentions, setRetentions] = useState<RetentionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'Retenido' | 'Liberado'>('all');
  const [serviceFilter, setServiceFilter] = useState<'all' | 'Aéreo' | 'Marítimo'>('all');
  const [search, setSearch] = useState('');

  // Form
  const [trackingNumber, setTrackingNumber] = useState('');
  const [clientName, setClientName] = useState('');
  const [serviceType, setServiceType] = useState<'Aéreo' | 'Marítimo'>('Aéreo');
  const [reason, setReason] = useState('');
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
        setRetentions(Array.isArray(data.retentions) ? data.retentions : []);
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
          action: 'create_retention',
          trackingNumber: trackingNumber.trim(),
          clientName: clientName.trim(),
          serviceType,
          reason: reason.trim(),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRetentions(Array.isArray(data.retentions) ? data.retentions : []);
        setTrackingNumber('');
        setClientName('');
        setReason('');
        setNotes('');
      } else {
        setError(data.error || 'No se pudo registrar la retención.');
      }
    } catch {
      setError('Error de conexión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async (id: string) => {
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'release_retention', id }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.retentions)) {
        setRetentions(data.retentions);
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
        body: JSON.stringify({ action: 'delete_retention', id }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.retentions)) {
        setRetentions(data.retentions);
      }
    } catch {
      // ignore
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return retentions.filter(r => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (serviceFilter !== 'all' && r.serviceType !== serviceFilter) return false;
      if (!q) return true;
      return (
        r.trackingNumber.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q)
      );
    });
  }, [retentions, statusFilter, serviceFilter, search]);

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
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Retenciones</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Control de paquetes retenidos por aduana, factura pendiente, permiso especial o verificación.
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

      {/* Nueva retención */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
      >
        <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
          <ShieldAlert size={16} className="text-[#EF4444]" />
          Registrar nueva retención
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Tracking *
            </label>
            <input
              type="text"
              required
              value={trackingNumber}
              onChange={e => setTrackingNumber(e.target.value)}
              placeholder="Ej: 1Z999..."
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Cliente *
            </label>
            <input
              type="text"
              required
              value={clientName}
              onChange={e => setClientName(e.target.value)}
              placeholder="Nombre del cliente"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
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
              Motivo *
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="Ej: Falta factura comercial / Aduana"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Notas adicionales (opcional)"
            className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="h-10 px-5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <Plus size={15} className="text-[#FACC15]" />
            <span>{submitting ? 'Guardando...' : 'Agregar Retención'}</span>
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#0B2737]">Retenciones registradas ({filtered.length})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar tracking, cliente o motivo..."
                className="h-8 pl-8 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs outline-none w-full sm:w-52"
              />
            </div>
            <select
              value={serviceFilter}
              onChange={e => setServiceFilter(e.target.value as typeof serviceFilter)}
              className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">Aéreo + Marítimo</option>
              <option value="Aéreo">Aéreo</option>
              <option value="Marítimo">Marítimo</option>
            </select>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">Todos los estados</option>
              <option value="Retenido">Retenido</option>
              <option value="Liberado">Liberado</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Cargando retenciones...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">No hay retenciones registradas.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map(r => (
              <div key={r.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#0B2737]">{r.trackingNumber}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        r.serviceType === 'Marítimo'
                          ? 'bg-sky-50 text-[#12435E] border-sky-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {r.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                      {r.serviceType}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                        r.status === 'Retenido'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">
                    <strong>{r.clientName}</strong> &middot; {r.reason}
                  </p>
                  {r.notes && <p className="text-[11px] text-slate-500">{r.notes}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {r.status === 'Retenido' && (
                    <button
                      type="button"
                      onClick={() => handleRelease(r.id)}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 size={13} />
                      <span>Liberar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
