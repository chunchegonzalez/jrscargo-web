'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Settings,
  Bell,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Clock,
  ShieldAlert,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Mail,
  PackageX,
  Phone,
  CheckCheck,
  Save,
  Megaphone,
  Eye,
} from 'lucide-react';
import ChristmasPackageNoticePopup from '@/components/portal/ChristmasPackageNoticePopup';
import { PortalAdminSettings, PortalRegistrationEvent } from '@/lib/portal-auth';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type AdminClientSummary = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  lockerName?: string;
  portalActive: boolean;
  activatedAtIso?: string | null;
  createdAt?: string | null;
};

type UnifiedRegistrationRow = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  lockerCode?: string;
  source: 'register' | 'activate' | 'existing';
  registeredAtIso: string;
  isNew: boolean;
};

type RangeFilter = '7d' | '30d' | 'all';

export default function PortalAdminAjustesPage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [activeTab, setActiveTab] = useState<'registrations' | 'settings'>('registrations');
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>('30d');
  const [search, setSearch] = useState('');

  const [paused, setPaused] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);
  const [christmasNoticeEnabled, setChristmasNoticeEnabled] = useState(true);
  const [togglingChristmasNotice, setTogglingChristmasNotice] = useState(false);
  const [previewNoticeOpen, setPreviewNoticeOpen] = useState(false);
  const [recentRegistrations, setRecentRegistrations] = useState<PortalRegistrationEvent[]>([]);
  const [clients, setClients] = useState<AdminClientSummary[]>([]);
  const [excludedPackages, setExcludedPackages] = useState<Record<string, string[]>>({});
  const [adminSettings, setAdminSettings] = useState<PortalAdminSettings>({});

  const [notifyNewReg, setNotifyNewReg] = useState(true);
  const [adminAlertEmail, setAdminAlertEmail] = useState('info@jrscargocr.com');
  const [savingSettings, setSavingSettings] = useState(false);
  const [markingSeen, setMarkingSeen] = useState(false);
  const [restoringKey, setRestoringKey] = useState('');
  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState('');

  const applyData = (data: Record<string, unknown>) => {
    setPaused(Boolean(data.notificationsPaused));
    setRecentRegistrations(
      Array.isArray(data.recentRegistrations)
        ? (data.recentRegistrations as PortalRegistrationEvent[])
        : []
    );
    setClients(Array.isArray(data.clients) ? (data.clients as AdminClientSummary[]) : []);
    setExcludedPackages(
      data.excludedPackages && typeof data.excludedPackages === 'object'
        ? (data.excludedPackages as Record<string, string[]>)
        : {}
    );
    const settings =
      data.adminSettings && typeof data.adminSettings === 'object'
        ? (data.adminSettings as PortalAdminSettings)
        : {};
    setAdminSettings(settings);
    setNotifyNewReg(settings.notifyAdminOnNewRegistration !== false);
    setAdminAlertEmail(settings.adminAlertEmail || 'info@jrscargocr.com');
    setChristmasNoticeEnabled(settings.christmasPackageNoticeEnabled !== false);
  };

  const loadData = async (force = false) => {
    if (force) invalidatePortalClientCache('portal_admin');
    const cached = !force ? getCachedPortalData<Record<string, unknown>>('portal_admin') : null;
    if (cached && cached.success) {
      applyData(cached);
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
      if (status === 401 || status === 403) {
        setForbidden(true);
        return;
      }
      if (ok && data && data.success) {
        applyData(data);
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

  const unifiedRegistrations = useMemo<UnifiedRegistrationRow[]>(() => {
    const byEmail = new Map<string, UnifiedRegistrationRow>();
    const lastSeenMs = adminSettings.lastSeenRegistrationsAtIso
      ? Date.parse(adminSettings.lastSeenRegistrationsAtIso)
      : 0;

    for (const ev of recentRegistrations) {
      const email = (ev.email || '').trim().toLowerCase();
      if (!email) continue;
      const evMs = Date.parse(ev.registeredAtIso || '') || 0;
      const isNew = ev.seen === false || (lastSeenMs > 0 && evMs > lastSeenMs);
      byEmail.set(email, {
        id: ev.id,
        name: ev.name || 'Cliente',
        email,
        phone: ev.phone,
        lockerCode: ev.lockerCode,
        source: ev.source,
        registeredAtIso: ev.registeredAtIso,
        isNew,
      });
    }

    for (const c of clients) {
      const email = (c.email || '').trim().toLowerCase();
      if (!email || !c.portalActive) continue;
      if (byEmail.has(email)) continue;
      const iso = c.activatedAtIso || c.createdAt || '';
      if (!iso) continue;
      const ms = Date.parse(iso) || 0;
      const isNew = lastSeenMs > 0 ? ms > lastSeenMs : Date.now() - ms <= 7 * 86_400_000;
      byEmail.set(email, {
        id: `acct-${email}`,
        name: c.name,
        email,
        phone: c.phone,
        lockerCode: c.lockerName,
        source: 'existing',
        registeredAtIso: iso,
        isNew,
      });
    }

    return Array.from(byEmail.values()).sort(
      (a, b) => (Date.parse(b.registeredAtIso) || 0) - (Date.parse(a.registeredAtIso) || 0)
    );
  }, [recentRegistrations, clients, adminSettings.lastSeenRegistrationsAtIso]);

  const unseenCount = useMemo(
    () => unifiedRegistrations.filter(r => r.isNew).length,
    [unifiedRegistrations]
  );

  const filteredRegistrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const cutoff =
      rangeFilter === '7d'
        ? now - 7 * 86_400_000
        : rangeFilter === '30d'
        ? now - 30 * 86_400_000
        : 0;

    return unifiedRegistrations.filter(r => {
      if (cutoff > 0) {
        const ms = Date.parse(r.registeredAtIso) || 0;
        if (ms < cutoff) return false;
      }
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.phone || '').toLowerCase().includes(q) ||
        (r.lockerCode || '').toLowerCase().includes(q)
      );
    });
  }, [unifiedRegistrations, search, rangeFilter]);

  const excludedRows = useMemo(() => {
    const list: Array<{ trackingNumber: string; clientKey: string }> = [];
    for (const [trk, keys] of Object.entries(excludedPackages || {})) {
      if (!Array.isArray(keys)) continue;
      for (const clientKey of keys) {
        list.push({ trackingNumber: trk, clientKey });
      }
    }
    return list.sort((a, b) => a.trackingNumber.localeCompare(b.trackingNumber));
  }, [excludedPackages]);

  const handleMarkSeen = async () => {
    setMarkingSeen(true);
    setToast('');
    setToastError('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_registrations_seen' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRecentRegistrations(
          Array.isArray(data.recentRegistrations)
            ? (data.recentRegistrations as PortalRegistrationEvent[])
            : []
        );
        if (data.adminSettings) setAdminSettings(data.adminSettings as PortalAdminSettings);
        invalidatePortalClientCache('portal_admin');
        setToast('Todos los registros recientes fueron marcados como vistos.');
      } else {
        setToastError(data.error || 'No se pudo actualizar.');
      }
    } catch {
      setToastError('Error de conexión.');
    } finally {
      setMarkingSeen(false);
    }
  };

  const handleTogglePause = async () => {
    setTogglingPause(true);
    setToast('');
    setToastError('');
    try {
      const nextPaused = !paused;
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_notifications_paused', paused: nextPaused }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPaused(Boolean(data.notificationsPaused));
        invalidatePortalClientCache('portal_admin');
        setToast(data.message || 'Estado actualizado.');
      } else {
        setToastError(data.error || 'No se pudo actualizar.');
      }
    } catch {
      setToastError('Error de conexión.');
    } finally {
      setTogglingPause(false);
    }
  };

  const handleToggleChristmasNotice = async () => {
    setTogglingChristmasNotice(true);
    setToast('');
    setToastError('');
    try {
      const nextEnabled = !christmasNoticeEnabled;
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_christmas_notice', enabled: nextEnabled }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setChristmasNoticeEnabled(Boolean(data.christmasPackageNoticeEnabled));
        if (data.adminSettings) setAdminSettings(data.adminSettings as PortalAdminSettings);
        invalidatePortalClientCache('portal_admin');
        setToast(data.message || 'Estado del aviso actualizado.');
      } else {
        setToastError(data.error || 'No se pudo actualizar el aviso.');
      }
    } catch {
      setToastError('Error de conexión.');
    } finally {
      setTogglingChristmasNotice(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setToast('');
    setToastError('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_admin_settings',
          notifyAdminOnNewRegistration: notifyNewReg,
          adminAlertEmail: adminAlertEmail.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.adminSettings) setAdminSettings(data.adminSettings as PortalAdminSettings);
        invalidatePortalClientCache('portal_admin');
        setToast(data.message || 'Ajustes guardados.');
      } else {
        setToastError(data.error || 'No se pudieron guardar los ajustes.');
      }
    } catch {
      setToastError('Error de conexión.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRestoreExcluded = async (trackingNumber: string, clientKey: string) => {
    const id = `${trackingNumber}::${clientKey}`;
    setRestoringKey(id);
    setToast('');
    setToastError('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'restore_client_package',
          trackingNumber,
          clientKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setExcludedPackages((data.excludedPackages || {}) as Record<string, string[]>);
        invalidatePortalClientCache('portal_admin');
        setToast(data.message || `Paquete ${trackingNumber} restaurado.`);
      } else {
        setToastError(data.error || 'No se pudo restaurar el paquete.');
      }
    } catch {
      setToastError('Error de conexión.');
    } finally {
      setRestoringKey('');
    }
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return new Intl.DateTimeFormat('es-CR', {
        timeZone: 'America/Costa_Rica',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(d);
    } catch {
      return iso;
    }
  };

  if (forbidden) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-3">
        <ShieldAlert size={36} className="text-[#EF4444] mx-auto" />
        <h1 className="text-lg font-bold text-[#0B2737]">Acceso exclusivo para Administración</h1>
        <p className="text-xs text-slate-500">Esta vista solo está disponible para el administrador del portal.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight flex items-center gap-2">
            <Settings size={22} className="text-[#12435E]" />
            <span>Ajustes y Notificaciones</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Revisa los clientes recién registrados en el portal y configura los ajustes generales de administración.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData(true)}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Actualizar</span>
        </button>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-semibold flex items-center gap-2">
          <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
      {toastError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-semibold flex items-center gap-2">
          <AlertCircle size={15} className="text-red-600 shrink-0" />
          <span>{toastError}</span>
        </div>
      )}

      {/* Pestañas principales */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('registrations')}
            className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'registrations' ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
            }`}
          >
            <Bell size={13} className={activeTab === 'registrations' ? 'text-[#FACC15]' : ''} />
            <span>Clientes recién registrados ({unifiedRegistrations.length})</span>
            {unseenCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#0B2737] text-[10px] font-extrabold">
                {unseenCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              activeTab === 'settings' ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
            }`}
          >
            <Settings size={13} className={activeTab === 'settings' ? 'text-[#FACC15]' : ''} />
            <span>Ajustes del Portal</span>
          </button>
        </div>

        {activeTab === 'registrations' && unseenCount > 0 && (
          <button
            type="button"
            disabled={markingSeen}
            onClick={handleMarkSeen}
            className="h-8 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B2737] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 self-start sm:self-auto"
          >
            <CheckCheck size={13} />
            <span>{markingSeen ? 'Marcando...' : 'Marcar todos como vistos'}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
          Cargando actividad y ajustes del portal...
        </div>
      ) : activeTab === 'registrations' ? (
        <div className="space-y-4">
          {/* Filtros de fecha y búsqueda */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: '7d', label: 'Últimos 7 días' },
                  { key: '30d', label: 'Últimos 30 días' },
                  { key: 'all', label: 'Todos' },
                ] as Array<{ key: RangeFilter; label: string }>
              ).map(item => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setRangeFilter(item.key)}
                  className={`h-7 px-3 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    rangeFilter === item.key
                      ? 'bg-[#0B2737] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 sm:max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar nombre, correo o teléfono..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#12435E]/20"
              />
            </div>
          </div>

          {filteredRegistrations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
              <UserPlus size={28} className="text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#0B2737]">No hay registros en este periodo</p>
              <p className="text-xs text-slate-500">
                Cuando un cliente nuevo cree su cuenta en el portal aparecerá aquí automáticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredRegistrations.map(row => (
                <div
                  key={row.id}
                  className={`bg-white rounded-2xl border p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    row.isNew ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200/80'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-[#0B2737]">{row.name}</span>
                      {row.isNew && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200">
                          Nuevo
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          row.source === 'register'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-sky-50 text-sky-800 border-sky-200'
                        }`}
                      >
                        {row.source === 'register' ? 'Registro en Portal' : 'Cuenta activa en Portal'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="font-mono">{row.email}</span>
                      {row.phone && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Phone size={11} /> {row.phone}
                        </span>
                      )}
                      {row.lockerCode && (
                        <span className="text-slate-500 font-medium">{row.lockerCode}</span>
                      )}
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 shrink-0 self-start sm:self-center">
                    <Clock size={12} className="text-slate-400" />
                    {formatDate(row.registeredAtIso)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* 0. Aviso informativo emergente de temporada navideña */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${
              christmasNoticeEnabled
                ? 'bg-amber-50/70 border-amber-200'
                : 'bg-slate-50/80 border-slate-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  christmasNoticeEnabled
                    ? 'bg-[#0B2737] text-[#FACC15]'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                <Megaphone size={19} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-extrabold text-[#0B2737]">
                    Aviso emergente: Registro de paquetes (Temporada Navideña)
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      christmasNoticeEnabled
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {christmasNoticeEnabled ? 'Activo' : 'Desactivado'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Se muestra automáticamente una vez por sesión cuando un cliente ingresa al portal (plazo de 1 a 2 semanas y meta antes del 24 de diciembre). Vigente automáticamente hasta el <strong>24 de diciembre a las 23:00</strong> (hora Costa Rica).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => setPreviewNoticeOpen(true)}
                className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0B2737] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eye size={14} />
                <span>Vista previa</span>
              </button>
              <button
                type="button"
                disabled={togglingChristmasNotice}
                onClick={handleToggleChristmasNotice}
                className={`h-9 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  christmasNoticeEnabled
                    ? 'bg-slate-700 hover:bg-slate-800 text-white'
                    : 'bg-[#0B2737] hover:bg-[#12435E] text-white'
                }`}
              >
                {christmasNoticeEnabled ? <PauseCircle size={14} /> : <PlayCircle size={14} />}
                <span>
                  {togglingChristmasNotice
                    ? 'Actualizando...'
                    : christmasNoticeEnabled
                    ? 'Desactivar aviso'
                    : 'Activar aviso'}
                </span>
              </button>
            </div>
          </div>

          {/* 1. Control maestro de envíos automáticos */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${
              paused ? 'bg-red-50/80 border-red-200' : 'bg-emerald-50/70 border-emerald-200'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  paused ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {paused ? <PauseCircle size={20} /> : <PlayCircle size={20} />}
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-[#0B2737]">
                  {paused ? 'Envíos automáticos a clientes DETENIDOS' : 'Envíos automáticos a clientes ACTIVOS'}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Controla si el sistema envía correos automáticos de Bodega Miami, En Tránsito y Listo en CR.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={togglingPause}
              onClick={handleTogglePause}
              className={`h-9 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 ${
                paused
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {paused ? <PlayCircle size={14} /> : <PauseCircle size={14} />}
              <span>{paused ? 'Reactivar envíos' : 'Detener envíos'}</span>
            </button>
          </div>

          {/* 2. Alertas administrativas por nuevos registros */}
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2">
              <Mail size={16} className="text-[#12435E]" />
              <h2 className="text-sm font-extrabold text-[#0B2737]">
                Avisos administrativos por nuevos registros
              </h2>
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
              <input
                type="checkbox"
                checked={notifyNewReg}
                onChange={e => setNotifyNewReg(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0B2737]"
              />
              <div>
                <p className="text-xs font-bold text-[#0B2737]">
                  Enviar correo al administrador cuando un cliente nuevo se registre en el portal
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Recibirás nombre, correo, teléfono y casillero del cliente recién registrado.
                </p>
              </div>
            </label>

            <div className="max-w-md">
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Correo receptor de alertas administrativas
              </label>
              <input
                type="email"
                value={adminAlertEmail}
                onChange={e => setAdminAlertEmail(e.target.value)}
                placeholder="info@jrscargocr.com"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#12435E]/20"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Save size={13} />
              <span>{savingSettings ? 'Guardando...' : 'Guardar ajustes'}</span>
            </button>
          </form>

          {/* 3. Paquetes quitados (excluidos) de clientes */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PackageX size={16} className="text-rose-600" />
                <h2 className="text-sm font-extrabold text-[#0B2737]">
                  Paquetes quitados del portal de clientes ({excludedRows.length})
                </h2>
              </div>
            </div>

            {excludedRows.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                No hay paquetes excluidos actualmente. Si quitas un paquete desde el perfil de un cliente, aparecerá aquí por si necesitas restaurarlo.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {excludedRows.map(item => {
                  const key = `${item.trackingNumber}::${item.clientKey}`;
                  const isRestoring = restoringKey === key;
                  return (
                    <div
                      key={key}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="text-xs">
                        <span className="font-mono font-bold text-[#0B2737]">{item.trackingNumber}</span>
                        <span className="text-slate-400 mx-2">&rarr;</span>
                        <span className="font-mono text-slate-600">{item.clientKey}</span>
                      </div>
                      <button
                        type="button"
                        disabled={isRestoring}
                        onClick={() => handleRestoreExcluded(item.trackingNumber, item.clientKey)}
                        className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B2737] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center disabled:opacity-60"
                      >
                        <RotateCcw size={12} />
                        <span>{isRestoring ? 'Restaurando...' : 'Restaurar'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <ChristmasPackageNoticePopup
        forceOpen={previewNoticeOpen}
        onForceClose={() => setPreviewNoticeOpen(false)}
      />
    </div>
  );
}
