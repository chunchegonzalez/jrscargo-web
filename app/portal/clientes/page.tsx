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
  Package,
  Bell,
  BellOff,
  UserPlus,
  X,
  Plane,
  Ship,
  Trash2,
  PauseCircle,
  UserCheck,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Sparkles,
  MapPin,
  FileText,
} from 'lucide-react';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type ClientPackageSummary = {
  trackingNumber: string;
  clientName?: string;
  description: string;
  weight: string;
  weightUnit: string;
  originWarehouse: string;
  serviceType: 'Aéreo' | 'Marítimo';
  statusKey: string;
  statusLabel: string;
  updatedAt: string;
  isManualClaim?: boolean;
};

type ManualClaimItem = {
  trackingNumber: string;
  clientId: string;
  clientEmail: string;
  clientName: string;
  claimedAtIso: string;
  description?: string;
  weight?: string;
  weightUnit?: string;
  originWarehouse?: string;
  statusLabel?: string;
};

type ClientPrealertSummary = {
  id: string;
  trackingNumber: string;
  storeName: string;
  description: string;
  declaredValueUsd: number;
  estimatedWeightLbs: number;
  warehouse: string;
  serviceType?: 'Aéreo' | 'Marítimo';
  otherConsignee?: string;
  holdPackage?: boolean;
  status: string;
  createdAtIso: string;
};

type AdminClientRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  secondaryEmail?: string;
  cedula?: string;
  idType?: string;
  idNumber?: string;
  address?: string;
  province?: string;
  canton?: string;
  district?: string;
  exactAddress?: string;
  lockerName: string;
  portalActive: boolean;
  notificationsEnabled?: boolean;
  lastLoginAtIso: string | null;
  activatedAtIso: string | null;
  passwordUpdatedByAdminAtIso?: string | null;
  createdAt: string | null;
  packageCount: number;
  claimCount: number;
  prealertCount: number;
  packages: ClientPackageSummary[];
  claims: ManualClaimItem[];
  prealerts: ClientPrealertSummary[];
};

export default function PortalAdminClientesPage() {
  const [clients, setClients] = useState<AdminClientRow[]>([]);
  const [claims, setClaims] = useState<ManualClaimItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [mainTab, setMainTab] = useState<'clients' | 'claims'>('clients');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'with_packages'>('all');
  const [sendingEmail, setSendingEmail] = useState('');
  const [togglingNotifEmail, setTogglingNotifEmail] = useState('');
  const [removingClaim, setRemovingClaim] = useState('');
  const [allPkgs, setAllPkgs] = useState<ClientPackageSummary[]>([]);
  const [assignInput, setAssignInput] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [toast, setToast] = useState('');

  // Client detail modal
  const [selectedClient, setSelectedClient] = useState<AdminClientRow | null>(null);
  const [modalTab, setModalTab] = useState<'packages' | 'claims' | 'prealerts' | 'info' | 'access'>('packages');
  const [copiedInfoKey, setCopiedInfoKey] = useState('');
  const [removingPackage, setRemovingPackage] = useState('');

  // Admin password management inside modal
  const [adminNewPass, setAdminNewPass] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [savingAdminPass, setSavingAdminPass] = useState(false);
  const [adminPassError, setAdminPassError] = useState('');
  const [adminPassSuccess, setAdminPassSuccess] = useState('');
  const [copiedCreds, setCopiedCreds] = useState(false);

  const generateStrongPass = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    let out = 'JRS-';
    for (let i = 0; i < 8; i++) {
      out += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setAdminNewPass(out);
    setShowAdminPass(true);
    setAdminPassError('');
    setAdminPassSuccess('');
  };

  const openClientAccessModal = (c: AdminClientRow) => {
    setSelectedClient(c);
    setModalTab('access');
    setAdminNewPass('');
    setShowAdminPass(false);
    setAdminPassError('');
    setAdminPassSuccess('');
    setCopiedCreds(false);
  };

  const handleSaveClientPassword = async (e: React.FormEvent, copyAfter = false) => {
    e.preventDefault();
    if (!selectedClient) return;
    setAdminPassError('');
    setAdminPassSuccess('');
    if (adminNewPass.length < 8) {
      setAdminPassError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setSavingAdminPass(true);
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'admin_set_client_password',
          clientId: selectedClient.id,
          email: selectedClient.email,
          name: selectedClient.name,
          phone: selectedClient.phone,
          newPassword: adminNewPass,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminPassSuccess(data.message || `Contraseña guardada para ${selectedClient.email}.`);
        setToast(`Contraseña del portal actualizada para ${selectedClient.name}.`);
        if (copyAfter) {
          const text = `Portal de Clientes JRS Cargo\nEnlace: https://www.jrscargocr.com/portal/login\nCorreo: ${selectedClient.email}\nContraseña: ${adminNewPass}`;
          try {
            await navigator.clipboard.writeText(text);
            setCopiedCreds(true);
            setTimeout(() => setCopiedCreds(false), 2500);
          } catch {
            // ignore
          }
        }
        await loadData(true);
      } else {
        setAdminPassError(data.error || 'No se pudo actualizar la contraseña.');
      }
    } catch {
      setAdminPassError('Error de conexión al guardar la contraseña.');
    } finally {
      setSavingAdminPass(false);
    }
  };

  const applyAdminData = (data: Record<string, unknown>) => {
    const nextClients: AdminClientRow[] = Array.isArray(data.clients) ? (data.clients as AdminClientRow[]) : [];
    setClients(nextClients);
    setClaims(Array.isArray(data.claims) ? (data.claims as ManualClaimItem[]) : []);
    setAllPkgs([
      ...(Array.isArray(data.packages) ? (data.packages as ClientPackageSummary[]) : []),
      ...(Array.isArray(data.receptions) ? (data.receptions as ClientPackageSummary[]) : []),
    ]);
    if (selectedClient) {
      const refreshed = nextClients.find(c => c.id === selectedClient.id || c.email === selectedClient.email);
      if (refreshed) setSelectedClient(refreshed);
    }
  };

  const loadData = async (force = false) => {
    if (force) invalidatePortalClientCache('portal_admin');
    const cached = !force ? getCachedPortalData<Record<string, unknown>>('portal_admin') : null;
    if (cached && cached.success) {
      applyAdminData(cached);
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
        applyAdminData(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleClientNotifications = async (c: AdminClientRow) => {
    if (!c.email || c.email.includes('pendiente@')) return;
    const nextEnabled = c.notificationsEnabled === false;
    setTogglingNotifEmail(c.email);
    setToast('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'set_client_notifications',
          email: c.email,
          clientId: c.id,
          name: c.name,
          phone: c.phone,
          enabled: nextEnabled,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToast(
          data.message ||
            (nextEnabled
              ? `Correos activados para ${c.name}.`
              : `Correos desactivados para ${c.name}.`)
        );
        setClients(prev =>
          prev.map(item =>
            item.email === c.email ? { ...item, notificationsEnabled: nextEnabled } : item
          )
        );
        if (selectedClient && selectedClient.email === c.email) {
          setSelectedClient({ ...selectedClient, notificationsEnabled: nextEnabled });
        }
      } else {
        setToast(data.error || 'No se pudo actualizar la preferencia de correos.');
      }
    } catch {
      setToast('Error de conexión al actualizar correos del cliente.');
    } finally {
      setTogglingNotifEmail('');
    }
  };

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

  const handleAssignPackage = async () => {
    if (!selectedClient) return;
    const trackingNumber = assignInput.trim().split(/\s+/)[0].toUpperCase();
    if (!trackingNumber) {
      setToast('Escribe o selecciona el número de tracking a asignar.');
      return;
    }
    setAssigning(true);
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'assign_package',
          trackingNumber,
          clientId: selectedClient.id,
          clientEmail: selectedClient.email,
          clientName: selectedClient.name,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToast(
          data.reassignedFrom
            ? `${data.message} (reasignado desde ${data.reassignedFrom})`
            : data.message || `Paquete ${trackingNumber} asignado.`
        );
        setAssignInput('');
        await loadData(true);
      } else {
        setToast(data.error || 'No se pudo asignar el paquete.');
      }
    } catch {
      setToast('Error de conexión al asignar el paquete.');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveClaim = async (trackingNumber: string) => {
    setRemovingClaim(trackingNumber);
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_claim', trackingNumber }),
      });
      if (res.ok) {
        setToast(`Asignación manual de ${trackingNumber} removida.`);
        await loadData(true);
      }
    } catch {
      // ignore
    } finally {
      setRemovingClaim('');
    }
  };

  const handleRemoveClientPackage = async (trackingNumber: string) => {
    if (!selectedClient) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        `¿Quitar el paquete ${trackingNumber} del portal de ${selectedClient.name}?\n\nNo se borrará de Worldbox ni de Bodega CR, solo dejará de mostrarse a este cliente.`
      )
    ) {
      return;
    }
    setRemovingPackage(trackingNumber);
    setToast('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'remove_client_package',
          trackingNumber,
          clientEmail: selectedClient.email,
          clientId: selectedClient.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToast(data.message || `Paquete ${trackingNumber} quitado de ${selectedClient.name}.`);
        setSelectedClient(prev =>
          prev
            ? {
                ...prev,
                packages: prev.packages.filter(p => p.trackingNumber !== trackingNumber),
                packageCount: Math.max(0, prev.packageCount - 1),
              }
            : null
        );
        await loadData(true);
      } else {
        setToast(data.error || 'No se pudo quitar el paquete.');
      }
    } catch {
      setToast('Error de conexión al quitar el paquete.');
    } finally {
      setRemovingPackage('');
    }
  };

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter(c => {
      if (statusFilter === 'active' && !c.portalActive) return false;
      if (statusFilter === 'pending' && c.portalActive) return false;
      if (statusFilter === 'with_packages' && c.packageCount === 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.lockerName.toLowerCase().includes(q)
      );
    });
  }, [clients, search, statusFilter]);

  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return claims;
    return claims.filter(
      cl =>
        cl.trackingNumber.toLowerCase().includes(q) ||
        cl.clientName.toLowerCase().includes(q) ||
        cl.clientEmail.toLowerCase().includes(q) ||
        (cl.description || '').toLowerCase().includes(q)
    );
  }, [claims, search]);

  const activeCount = clients.filter(c => c.portalActive).length;
  const totalPrealerts = clients.reduce((acc, c) => acc + c.prealertCount, 0);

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
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Clientes y Actividad</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Consulta los paquetes de cada cliente, sus prealertas y las solicitudes manuales de asignación.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin text-[#FACC15]' : 'text-[#FACC15]'} />
          <span>Actualizar</span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Clientes</span>
          <p className="text-2xl font-extrabold text-[#0B2737] mt-1.5">{clients.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{activeCount} con portal activo</p>
        </div>
        <button
          type="button"
          onClick={() => setMainTab('claims')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 hover:border-amber-400 p-4 shadow-sm transition-colors cursor-pointer"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Solicitudes Manuales</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1.5">{claims.length}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Paquetes auto-asignados</p>
        </button>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#12435E]">Con Paquetes</span>
          <p className="text-2xl font-extrabold text-[#12435E] mt-1.5">
            {clients.filter(c => c.packageCount > 0).length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Clientes con envíos activos</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Prealertas Totales</span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1.5">{totalPrealerts}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Registradas por usuarios</p>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {toast}
        </div>
      )}

      {/* Pestañas principales: Clientes vs Solicitudes Manuales */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setMainTab('clients')}
              className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mainTab === 'clients' ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
              }`}
            >
              <Users size={13} className={mainTab === 'clients' ? 'text-[#FACC15]' : ''} />
              <span>Clientes ({filteredClients.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('claims')}
              className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mainTab === 'claims' ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
              }`}
            >
              <UserPlus size={13} className={mainTab === 'claims' ? 'text-[#FACC15]' : ''} />
              <span>Solicitudes Manuales ({claims.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={
                  mainTab === 'clients' ? 'Buscar nombre, correo o teléfono...' : 'Buscar tracking o cliente...'
                }
                className="h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-800 focus:bg-white focus:border-[#12435E] outline-none w-full sm:w-60"
              />
            </div>

            {mainTab === 'clients' && (
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
                className="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="all">Todos</option>
                <option value="with_packages">Con paquetes</option>
                <option value="active">Portal activo</option>
                <option value="pending">Pendiente de activar</option>
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Cargando información de clientes...</div>
        ) : mainTab === 'clients' ? (
          filteredClients.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">No se encontraron clientes.</div>
          ) : (
            <>
              {/* Vista móvil en tarjetas */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredClients.map(c => (
                  <div
                    key={c.id || c.email || c.name}
                    onClick={() => {
                      setSelectedClient(c);
                      setModalTab('packages');
                    }}
                    className="p-4 space-y-2 active:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0B2737] truncate">{c.name}</p>
                        <p className="text-xs text-slate-500 truncate">{c.email || 'Sin correo'}</p>
                      </div>
                      {c.portalActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                          <CheckCircle2 size={10} />
                          Activa
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                          <Clock size={10} />
                          Pendiente
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#0B2737]/10 text-[#0B2737]">
                        <Package size={10} />
                        {c.packageCount} paq.
                      </span>
                      {c.prealertCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Bell size={10} />
                          {c.prealertCount} preal.
                        </span>
                      )}
                      {c.claimCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <UserPlus size={10} />
                          {c.claimCount} manual
                        </span>
                      )}
                      {c.email && !c.email.includes('pendiente@') && (
                        <button
                          type="button"
                          disabled={togglingNotifEmail === c.email}
                          onClick={e => {
                            e.stopPropagation();
                            handleToggleClientNotifications(c);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border cursor-pointer disabled:opacity-50 ${
                            c.notificationsEnabled === false
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {c.notificationsEnabled === false ? <BellOff size={10} /> : <Bell size={10} />}
                          {c.notificationsEnabled === false ? 'Correos OFF' : 'Correos ON'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Vista escritorio en tabla */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Contacto</th>
                    <th className="py-3 px-4">Actividad</th>
                    <th className="py-3 px-4">Portal</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredClients.map(c => (
                    <tr
                      key={c.id || c.email || c.name}
                      onClick={() => {
                        setSelectedClient(c);
                        setModalTab('packages');
                      }}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#0B2737]">{c.name}</p>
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#0B2737]/10 text-[#0B2737]">
                            <Package size={10} />
                            {c.packageCount} paq.
                          </span>
                          {c.prealertCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Bell size={10} />
                              {c.prealertCount} preal.
                            </span>
                          )}
                          {c.claimCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              <UserPlus size={10} />
                              {c.claimCount} manual
                            </span>
                          )}
                        </div>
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
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setSelectedClient(c);
                              setModalTab('packages');
                            }}
                            className="h-8 px-2.5 rounded-lg bg-[#0B2737] hover:bg-[#12435E] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Package size={11} className="text-[#FACC15]" />
                            <span>Ver paquetes</span>
                          </button>
                          {c.email && !c.email.includes('pendiente@') && (
                            <>
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  openClientAccessModal(c);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:border-[#12435E] text-[#0B2737] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                title="Asignar o cambiar contraseña del portal"
                              >
                                <KeyRound size={12} className="text-[#F59E0B]" />
                                <span>Contraseña</span>
                              </button>
                              <button
                                type="button"
                                disabled={togglingNotifEmail === c.email}
                                onClick={e => {
                                  e.stopPropagation();
                                  handleToggleClientNotifications(c);
                                }}
                                className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors ${
                                  c.notificationsEnabled === false
                                    ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'
                                }`}
                                title={
                                  c.notificationsEnabled === false
                                    ? 'Correos automáticos desactivados — clic para activar'
                                    : 'Correos automáticos activos — clic para desactivar'
                                }
                              >
                                {c.notificationsEnabled === false ? (
                                  <BellOff size={12} className="text-rose-600" />
                                ) : (
                                  <Bell size={12} className="text-emerald-600" />
                                )}
                                <span>{c.notificationsEnabled === false ? 'Correos OFF' : 'Correos ON'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={sendingEmail === c.email}
                                onClick={e => {
                                  e.stopPropagation();
                                  sendActivation(c.email);
                                }}
                                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:border-[#12435E] text-[#0B2737] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                title="Enviar correo de activación"
                              >
                                <Mail size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )
        ) : filteredClaims.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Ningún usuario ha asignado paquetes manualmente todavía.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredClaims.map(cl => (
              <div
                key={cl.trackingNumber}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-extrabold text-[#0B2737]">{cl.trackingNumber}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Solicitud manual
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(cl.claimedAtIso).toLocaleDateString('es-CR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#12435E]">
                    {cl.clientName} <span className="text-slate-400 font-normal">({cl.clientEmail})</span>
                  </p>
                  {cl.description && (
                    <p className="text-xs text-slate-600">
                      {cl.description}
                      {cl.weight ? ` · ${cl.weight} ${cl.weightUnit || 'lbs'}` : ''}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={removingClaim === cl.trackingNumber}
                  onClick={() => handleRemoveClaim(cl.trackingNumber)}
                  className="h-8 px-3 rounded-lg border border-slate-200 hover:border-red-200 text-slate-500 hover:text-red-600 text-xs font-semibold inline-flex items-center gap-1 self-start sm:self-center cursor-pointer disabled:opacity-50"
                >
                  <Trash2 size={12} />
                  <span>Quitar asignación</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal de detalle del cliente: Paquetes, Solicitudes Manuales y Prealertas */}
      {selectedClient && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedClient(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90dvh] overflow-hidden shadow-2xl flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-[#0B2737] text-white px-6 py-4 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold truncate">{selectedClient.name}</h2>
                <p className="text-xs text-slate-300 truncate">{selectedClient.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Pestañas internas del cliente */}
            <div className="px-6 pt-4 pb-3 border-b border-slate-100 bg-slate-50/70 flex flex-wrap gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setModalTab('packages')}
                className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  modalTab === 'packages' ? 'bg-[#0B2737] text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <Package size={13} className={modalTab === 'packages' ? 'text-[#FACC15]' : ''} />
                <span>Paquetes ({selectedClient.packages.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('claims')}
                className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  modalTab === 'claims' ? 'bg-[#0B2737] text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <UserPlus size={13} className={modalTab === 'claims' ? 'text-[#FACC15]' : ''} />
                <span>Solicitudes Manuales ({selectedClient.claims.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('prealerts')}
                className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  modalTab === 'prealerts' ? 'bg-[#0B2737] text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <Bell size={13} className={modalTab === 'prealerts' ? 'text-[#FACC15]' : ''} />
                <span>Prealertas ({selectedClient.prealerts.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('info')}
                className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  modalTab === 'info' ? 'bg-[#0B2737] text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <FileText size={13} className={modalTab === 'info' ? 'text-[#FACC15]' : ''} />
                <span>Datos del Cliente</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalTab('access');
                  setAdminPassError('');
                  setAdminPassSuccess('');
                }}
                className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  modalTab === 'access' ? 'bg-[#0B2737] text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <KeyRound size={13} className={modalTab === 'access' ? 'text-[#FACC15]' : ''} />
                <span>Acceso y Contraseña</span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {modalTab === 'info' && (
                <div className="space-y-4">
                  {/* Identificación y Contacto */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B2737] flex items-center gap-1.5">
                      <UserCheck size={14} className="text-[#12435E]" />
                      Datos Personales y Contacto
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Nombre completo</p>
                        <p className="font-bold text-[#0B2737] mt-0.5">{selectedClient.name || '—'}</p>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {selectedClient.idType ? `Identificación (${selectedClient.idType})` : 'Nro. Identificación'}
                          </p>
                          <p className="font-mono font-bold text-[#0B2737] mt-0.5 break-all">
                            {selectedClient.idNumber || selectedClient.cedula || 'No registrada'}
                          </p>
                        </div>
                        {(selectedClient.idNumber || selectedClient.cedula) && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(selectedClient.idNumber || selectedClient.cedula || '');
                              setCopiedInfoKey('id');
                              setTimeout(() => setCopiedInfoKey(''), 1800);
                            }}
                            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-[#0B2737] cursor-pointer shrink-0"
                            title="Copiar identificación"
                          >
                            {copiedInfoKey === 'id' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Correo electrónico (usuario)</p>
                          <p className="font-semibold text-[#12435E] mt-0.5 break-all">{selectedClient.email || '—'}</p>
                          {selectedClient.secondaryEmail && (
                            <p className="text-[11px] text-slate-500 mt-0.5 break-all">
                              Secundario: {selectedClient.secondaryEmail}
                            </p>
                          )}
                        </div>
                        {selectedClient.email && (
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(selectedClient.email);
                              setCopiedInfoKey('email');
                              setTimeout(() => setCopiedInfoKey(''), 1800);
                            }}
                            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-[#0B2737] cursor-pointer shrink-0"
                            title="Copiar correo"
                          >
                            {copiedInfoKey === 'email' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                          </button>
                        )}
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Teléfono móvil</p>
                          <p className="font-mono font-bold text-[#0B2737] mt-0.5">{selectedClient.phone || 'No registrado'}</p>
                        </div>
                        {selectedClient.phone && (
                          <div className="flex items-center gap-1 shrink-0">
                            <a
                              href={`https://wa.me/${selectedClient.phone.replace(/\D/g, '').length === 8 ? '506' + selectedClient.phone.replace(/\D/g, '') : selectedClient.phone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10.5px] font-bold"
                            >
                              WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(selectedClient.phone);
                                setCopiedInfoKey('phone');
                                setTimeout(() => setCopiedInfoKey(''), 1800);
                              }}
                              className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-[#0B2737] cursor-pointer"
                              title="Copiar teléfono"
                            >
                              {copiedInfoKey === 'phone' ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Dirección Principal y de Facturación */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B2737] flex items-center gap-1.5">
                        <MapPin size={14} className="text-[#12435E]" />
                        Dirección Principal y de Facturación
                      </h3>
                      {selectedClient.address && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(selectedClient.address || '');
                            setCopiedInfoKey('address');
                            setTimeout(() => setCopiedInfoKey(''), 1800);
                          }}
                          className="h-7 px-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#12435E] text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedInfoKey === 'address' ? (
                            <>
                              <Check size={12} className="text-emerald-600" /> Copiada
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> Copiar dirección
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {(selectedClient.province || selectedClient.canton || selectedClient.district) && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Provincia</p>
                          <p className="font-bold text-[#0B2737] mt-0.5">{selectedClient.province || '—'}</p>
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Cantón</p>
                          <p className="font-bold text-[#0B2737] mt-0.5">{selectedClient.canton || '—'}</p>
                        </div>
                        <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Distrito</p>
                          <p className="font-bold text-[#0B2737] mt-0.5">{selectedClient.district || '—'}</p>
                        </div>
                      </div>
                    )}

                    <div className="bg-white rounded-xl border border-slate-200/80 p-3 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dirección exacta</p>
                      <p className="text-slate-700 mt-0.5 leading-relaxed">
                        {selectedClient.exactAddress || selectedClient.address || 'Sin dirección registrada.'}
                      </p>
                    </div>
                  </div>

                  {/* Casillero y Estado de Cuenta */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2.5 text-xs">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#0B2737] flex items-center gap-1.5">
                      <Package size={14} className="text-[#12435E]" />
                      Casillero y Actividad
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Casillero</p>
                        <p className="font-mono font-bold text-amber-800 mt-0.5">{selectedClient.lockerName}</p>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Registro</p>
                        <p className="font-semibold text-slate-700 mt-0.5">
                          {selectedClient.createdAt
                            ? new Date(selectedClient.createdAt).toLocaleDateString('es-CR', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : '—'}
                        </p>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Último ingreso</p>
                        <p className="font-semibold text-slate-700 mt-0.5">
                          {selectedClient.lastLoginAtIso
                            ? new Date(selectedClient.lastLoginAtIso).toLocaleString('es-CR', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Sin ingresos aún'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {modalTab === 'packages' && (
                <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/60 space-y-2">
                  <p className="text-xs font-bold text-[#0B2737] flex items-center gap-1.5">
                    <UserPlus size={13} /> Asignar paquete a {selectedClient.name}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      list="assignable-packages"
                      value={assignInput}
                      onChange={e => setAssignInput(e.target.value)}
                      placeholder="Tracking o busca por consignatario..."
                      className="flex-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                    <datalist id="assignable-packages">
                      {allPkgs
                        .filter(p => !selectedClient.packages.some(sp => sp.trackingNumber === p.trackingNumber))
                        .slice(0, 400)
                        .map(p => (
                          <option key={p.trackingNumber} value={p.trackingNumber}>
                            {`${p.clientName || 'Sin consignatario'} · ${p.description}`}
                          </option>
                        ))}
                    </datalist>
                    <button
                      type="button"
                      onClick={handleAssignPackage}
                      disabled={assigning || !assignInput.trim()}
                      className="h-10 px-4 rounded-xl bg-[#0B2737] text-white text-xs font-bold hover:bg-[#12435E] disabled:opacity-50 cursor-pointer"
                    >
                      {assigning ? 'Asignando...' : 'Asignar'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Si el paquete estaba en otra cuenta, se moverá a este cliente.
                  </p>
                </div>
              )}

              {modalTab === 'packages' &&
                (selectedClient.packages.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">Este cliente aún no tiene paquetes asignados.</p>
                ) : (
                  selectedClient.packages.map(pkg => (
                    <div
                      key={pkg.trackingNumber}
                      className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-extrabold text-[#0B2737] break-all">
                            {pkg.trackingNumber}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                              pkg.serviceType === 'Marítimo'
                                ? 'bg-sky-50 text-[#12435E] border-sky-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {pkg.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                            {pkg.serviceType}
                          </span>
                          {pkg.isManualClaim && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900">
                              Asignado manual
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">
                          {pkg.description} &middot; {pkg.originWarehouse} &middot; {pkg.weight} {pkg.weightUnit}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-slate-200 text-[#0B2737]">
                          {pkg.statusLabel}
                        </span>
                        <button
                          type="button"
                          disabled={removingPackage === pkg.trackingNumber}
                          onClick={() => handleRemoveClientPackage(pkg.trackingNumber)}
                          className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-500 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                          title="Quitar este paquete del portal de este cliente"
                        >
                          <Trash2 size={12} />
                          <span>{removingPackage === pkg.trackingNumber ? 'Quitando...' : 'Quitar'}</span>
                        </button>
                      </div>
                    </div>
                  ))
                ))}

              {modalTab === 'claims' &&
                (selectedClient.claims.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">
                    Este cliente no tiene solicitudes manuales registradas.
                  </p>
                ) : (
                  selectedClient.claims.map(cl => (
                    <div
                      key={cl.trackingNumber}
                      className="p-3.5 rounded-2xl border border-amber-200/80 bg-amber-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-mono text-xs font-extrabold text-[#0B2737] break-all">{cl.trackingNumber}</p>
                        <p className="text-xs text-slate-600">
                          {cl.description || 'Paquete asignado manualmente'}
                          {cl.weight ? ` · ${cl.weight} ${cl.weightUnit || 'lbs'}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={removingClaim === cl.trackingNumber}
                        onClick={() => handleRemoveClaim(cl.trackingNumber)}
                        className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-600 text-xs font-semibold inline-flex items-center gap-1 self-start sm:self-center cursor-pointer"
                      >
                        <Trash2 size={12} />
                        <span>Quitar</span>
                      </button>
                    </div>
                  ))
                ))}

              {modalTab === 'prealerts' &&
                (selectedClient.prealerts.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">Este cliente no ha registrado prealertas.</p>
                ) : (
                  selectedClient.prealerts.map(pr => (
                    <div
                      key={pr.id}
                      className="p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-1.5"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-extrabold text-[#0B2737]">{pr.trackingNumber}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {pr.serviceType || 'Aéreo'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-white border border-slate-200 text-slate-700">
                          {pr.warehouse}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {pr.status}
                        </span>
                        {pr.holdPackage && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-red-50 text-[#EF4444] border border-red-200">
                            <PauseCircle size={10} />
                            Retener
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        <strong>{pr.storeName}</strong> &middot; {pr.description} &middot; Valor: $
                        {Number(pr.declaredValueUsd || 0).toFixed(2)}
                      </p>
                      {pr.otherConsignee && (
                        <p className="text-[11px] text-[#12435E] inline-flex items-center gap-1">
                          <UserCheck size={11} />
                          Otro consignatario: <strong>{pr.otherConsignee}</strong>
                        </p>
                      )}
                    </div>
                  ))
                ))}

              {modalTab === 'access' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[10.5px] font-bold uppercase text-slate-400">Estado del Portal</p>
                      <p className="font-bold text-[#0B2737] mt-1">
                        {selectedClient.portalActive ? 'Cuenta activa' : 'Pendiente de activar'}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[10.5px] font-bold uppercase text-slate-400">Último ingreso</p>
                      <p className="font-semibold text-slate-700 mt-1">
                        {selectedClient.lastLoginAtIso
                          ? new Date(selectedClient.lastLoginAtIso).toLocaleDateString('es-CR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'Sin registros'}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[10.5px] font-bold uppercase text-slate-400">Activación / Cambio</p>
                      <p className="font-semibold text-slate-700 mt-1">
                        {selectedClient.passwordUpdatedByAdminAtIso || selectedClient.activatedAtIso
                          ? new Date(
                              selectedClient.passwordUpdatedByAdminAtIso || selectedClient.activatedAtIso || ''
                            ).toLocaleDateString('es-CR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '—'}
                      </p>
                    </div>
                  </div>

                  {!selectedClient.email || selectedClient.email.includes('pendiente@') ? (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Este cliente aún no tiene un correo electrónico válido registrado. Agrégale un correo en{' '}
                      <strong>/admin/clientes</strong> para asignarle acceso al portal.
                    </div>
                  ) : (
                    <form
                      onSubmit={e => handleSaveClientPassword(e, false)}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-xs font-bold text-[#0B2737] uppercase tracking-wider">
                            Asignar o cambiar contraseña del portal
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Las contraseñas se cifran con PBKDF2-SHA256; puedes definir una nueva clave aquí al instante.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={generateStrongPass}
                          className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:border-[#12435E] text-[#0B2737] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Sparkles size={12} className="text-[#F59E0B]" />
                          <span>Generar clave segura</span>
                        </button>
                      </div>

                      <div className="relative">
                        <input
                          type={showAdminPass ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={adminNewPass}
                          onChange={e => setAdminNewPass(e.target.value)}
                          placeholder="Nueva contraseña (mín. 8 caracteres)"
                          className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-white border border-slate-200 text-base sm:text-sm font-mono font-semibold text-slate-900 focus:border-[#12435E] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPass(v => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2737] cursor-pointer"
                        >
                          {showAdminPass ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>

                      {adminPassError && (
                        <p className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                          {adminPassError}
                        </p>
                      )}
                      {adminPassSuccess && (
                        <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                          {adminPassSuccess}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={savingAdminPass || adminNewPass.length < 8}
                          className="h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          <KeyRound size={13} className="text-[#FACC15]" />
                          <span>{savingAdminPass ? 'Guardando...' : 'Guardar contraseña'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={savingAdminPass || adminNewPass.length < 8}
                          onClick={e => handleSaveClientPassword(e, true)}
                          className="h-9 px-4 rounded-xl bg-white border border-slate-200 hover:border-[#0B2737] text-[#0B2737] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                        >
                          {copiedCreds ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                          <span>{copiedCreds ? 'Credenciales copiadas' : 'Guardar y copiar credenciales'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={sendingEmail === selectedClient.email}
                          onClick={() => sendActivation(selectedClient.email)}
                          className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#12435E] text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer ml-auto"
                        >
                          <Mail size={13} />
                          <span>Enviar enlace por correo</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
