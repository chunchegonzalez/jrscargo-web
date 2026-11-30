'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  Mail,
  ShieldAlert,
  Phone,
} from 'lucide-react';

type AdminClientRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  lockerName: string;
  portalActive: boolean;
  lastLoginAtIso: string | null;
  activatedAtIso: string | null;
  createdAt: string | null;
};

export default function PortalAdminClientesPage() {
  const [clients, setClients] = useState<AdminClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending'>('all');
  const [sendingEmail, setSendingEmail] = useState('');
  const [toast, setToast] = useState('');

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
        setClients(Array.isArray(data.clients) ? data.clients : []);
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

  const sendActivation = async (email: string) => {
    if (!email) return;
    setSendingEmail(email);
    setToast('');
    try {
      const res = await fetch('/api/portal/auth/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToast(`Correo de activación enviado a ${email}.`);
      } else {
        setToast(data.error || `No se pudo enviar el correo a ${email}.`);
      }
    } catch {
      setToast('Error de conexión al enviar correo de activación.');
    } finally {
      setSendingEmail('');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter(c => {
      if (statusFilter === 'active' && !c.portalActive) return false;
      if (statusFilter === 'pending' && c.portalActive) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.lockerName.toLowerCase().includes(q)
      );
    });
  }, [clients, search, statusFilter]);

  const activeCount = clients.filter(c => c.portalActive).length;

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
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Clientes</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Directorio de clientes registrados, nombre de casillero y estado de acceso al portal.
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

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Clientes</span>
          <p className="text-2xl font-extrabold text-[#0B2737] mt-1.5">{clients.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Portal Activo</span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1.5">{activeCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pendientes de Activar</span>
          <p className="text-2xl font-extrabold text-amber-700 mt-1.5">{clients.length - activeCount}</p>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B2737]">
            <Users size={16} className="text-amber-500" />
            <span>Directorio ({filtered.length})</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar nombre, correo o teléfono..."
                className="h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:border-[#12435E] outline-none w-60"
              />
            </div>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
              className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">Todos</option>
              <option value="active">Portal activo</option>
              <option value="pending">Pendiente de activar</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Cargando clientes...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">No se encontraron clientes.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Cliente / Casillero</th>
                  <th className="py-3 px-4">Contacto</th>
                  <th className="py-3 px-4">Portal</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map(c => (
                  <tr key={c.id || c.email || c.name} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#0B2737]">{c.name}</p>
                      <p className="text-[11px] font-mono text-amber-800 bg-amber-50 border border-amber-200/80 inline-block px-1.5 py-0.5 rounded mt-0.5">
                        {c.lockerName}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <p className="font-medium">{c.email || 'Sin correo'}</p>
                      {c.phone && (
                        <p className="text-[11px] text-slate-400 inline-flex items-center gap-1 mt-0.5">
                          <Phone size={10} />
                          {c.phone}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {c.portalActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={11} />
                          Activa
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          <Clock size={11} />
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {c.email && !c.email.includes('pendiente@') && (
                        <button
                          type="button"
                          disabled={sendingEmail === c.email}
                          onClick={() => sendActivation(c.email)}
                          className="h-8 px-2.5 rounded-lg border border-slate-200 hover:border-[#12435E] text-[#0B2737] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Mail size={12} />
                          <span>{sendingEmail === c.email ? 'Enviando...' : 'Enviar activación'}</span>
                        </button>
                      )}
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
