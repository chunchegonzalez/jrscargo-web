'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mail,
  Send,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Plane,
  Package,
  Warehouse,
  ShieldAlert,
  RotateCw,
  Layers,
  Clock,
  Eye,
  X,
  Bot,
  UserCheck,
  Loader2,
} from 'lucide-react';
import {
  PortalNotificationLog,
  PortalNotificationLogPackage,
  PortalNotificationStage,
} from '@/lib/portal-auth';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type PendingNotificationGroup = {
  id: string;
  to: string;
  clientName: string;
  stage: PortalNotificationStage;
  packages: PortalNotificationLogPackage[];
};

type StageFilter = 'all' | PortalNotificationStage;
type TriggerFilter = 'all' | 'auto' | 'admin' | 'error';

function getStageMeta(stage: PortalNotificationStage) {
  if (stage === 'disponible') {
    return {
      label: 'Listo para retirar en CR',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      icon: Package,
    };
  }
  if (stage === 'bodega_origen') {
    return {
      label: 'Recibido en Bodega Miami',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
      icon: Warehouse,
    };
  }
  return {
    label: 'En Tránsito',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Plane,
  };
}

function getDefaultEmailContent(log: PortalNotificationLog) {
  const count = log.packages.length;
  const isMulti = count > 1;
  const firstName = (log.clientName || 'Cliente').trim().split(' ')[0] || 'Cliente';

  if (log.stage === 'disponible') {
    const subject =
      log.subject ||
      (isMulti
        ? `Tus ${count} paquetes están Listos para retirar en CR`
        : 'Tu paquete está Listo para retirar en CR');
    const body = isMulti
      ? `Te confirmamos que tus ${count} paquetes fueron recibidos en nuestra bodega en Costa Rica y ya se encuentran listos para retirar o coordinar entrega.`
      : 'Te confirmamos que tu paquete fue recibido en nuestra bodega en Costa Rica y ya se encuentra listo para retirar o coordinar entrega.';
    return { firstName, subject, body };
  }

  if (log.stage === 'bodega_origen') {
    const subject =
      log.subject ||
      (isMulti
        ? `Tus ${count} paquetes fueron recibidos en Bodega Miami`
        : 'Tu paquete fue recibido en Bodega Miami');
    const body = isMulti
      ? `Te confirmamos que tus ${count} paquetes fueron recibidos en nuestra bodega en Miami y pronto serán despachados hacia Costa Rica.`
      : 'Te confirmamos que tu paquete fue recibido en nuestra bodega en Miami y pronto será despachado hacia Costa Rica.';
    return { firstName, subject, body };
  }

  const subject =
    log.subject ||
    (isMulti
      ? `Tus ${count} paquetes están En Tránsito hacia Costa Rica`
      : 'Tu paquete está En Tránsito hacia Costa Rica');
  const body = isMulti
    ? `Te informamos que tus ${count} paquetes salieron de nuestra bodega de origen y ya se encuentran en tránsito hacia Costa Rica.`
    : 'Te informamos que tu paquete salió de nuestra bodega de origen y ya se encuentra en tránsito hacia Costa Rica.';
  return { firstName, subject, body };
}

export default function PortalAdminNotificacionesPage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [paused, setPaused] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);
  const [logs, setLogs] = useState<PortalNotificationLog[]>([]);
  const [pendingGroups, setPendingGroups] = useState<PendingNotificationGroup[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'sent'>('pending');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [triggerFilter, setTriggerFilter] = useState<TriggerFilter>('all');
  const [search, setSearch] = useState('');
  const [sendingId, setSendingId] = useState('');
  const [sendingAll, setSendingAll] = useState(false);
  const [autoDispatching, setAutoDispatching] = useState(false);
  const [selectedLog, setSelectedLog] = useState<PortalNotificationLog | null>(null);
  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState('');
  const lastAutoDispatchedSigRef = useRef<string>('');

  const loadData = async (force = false) => {
    if (force) invalidatePortalClientCache('portal_admin');
    const cached = !force ? getCachedPortalData<Record<string, unknown>>('portal_admin') : null;
    if (cached && cached.success) {
      setPaused(Boolean(cached.notificationsPaused));
      setLogs(Array.isArray(cached.notificationLogs) ? (cached.notificationLogs as PortalNotificationLog[]) : []);
      setPendingGroups(
        Array.isArray(cached.pendingNotificationGroups)
          ? (cached.pendingNotificationGroups as PendingNotificationGroup[])
          : []
      );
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
        setPaused(Boolean(data.notificationsPaused));
        setLogs(Array.isArray(data.notificationLogs) ? (data.notificationLogs as PortalNotificationLog[]) : []);
        setPendingGroups(
          Array.isArray(data.pendingNotificationGroups)
            ? (data.pendingNotificationGroups as PendingNotificationGroup[])
            : []
        );
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadData(true);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enviar automáticamente apenas se detecten correos pendientes (si envíos automáticos están activos)
  useEffect(() => {
    if (loading || forbidden || paused || autoDispatching || sendingAll || Boolean(sendingId)) return;
    if (pendingGroups.length === 0) {
      lastAutoDispatchedSigRef.current = '';
      return;
    }

    const sig = pendingGroups.map(g => g.id).sort().join('|');
    if (sig === lastAutoDispatchedSigRef.current) return;
    lastAutoDispatchedSigRef.current = sig;

    let cancelled = false;
    const runAuto = async () => {
      setAutoDispatching(true);
      try {
        const res = await fetch('/api/cron/portal-notifications', { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && data.success) {
          if (Number(data.sentCount || 0) > 0) {
            setToast(
              `Envío automático completado: ${data.sentCount} ${
                data.sentCount === 1 ? 'correo enviado' : 'correos enviados'
              }${Number(data.errorCount || 0) > 0 ? ` (${data.errorCount} con error)` : ''}.`
            );
          }
          await loadData(true);
        }
      } catch {
        // ignore network glitch
      } finally {
        if (!cancelled) setAutoDispatching(false);
      }
    };

    void runAuto();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, forbidden, paused, pendingGroups, autoDispatching, sendingAll, sendingId]);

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
        setToast(data.message || (nextPaused ? 'Envíos detenidos.' : 'Envíos reactivados.'));
      } else {
        setToastError(data.error || 'No se pudo cambiar el estado de los envíos.');
      }
    } catch {
      setToastError('Error de conexión.');
    } finally {
      setTogglingPause(false);
    }
  };

  const postAdminWithTimeout = async (
    payload: Record<string, unknown>,
    timeoutMs = 22000
  ): Promise<{ ok: boolean; data: Record<string, unknown> }> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const text = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
      } catch {
        data = {
          success: false,
          error: `El servidor respondió con código ${res.status}. Intenta nuevamente.`,
        };
      }
      return { ok: res.ok, data };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          ok: false,
          data: {
            success: false,
            error: 'El envío tardó demasiado (timeout de 22s). Verifica la conexión SMTP e intenta de nuevo.',
          },
        };
      }
      return {
        ok: false,
        data: { success: false, error: 'Error de conexión al enviar correo.' },
      };
    } finally {
      clearTimeout(timer);
    }
  };

  const handleSendGroup = async (group: PendingNotificationGroup) => {
    setSendingId(group.id);
    setToast('');
    setToastError('');
    try {
      const { ok, data } = await postAdminWithTimeout({
        action: 'send_notification_group',
        to: group.to,
        clientName: group.clientName,
        stage: group.stage,
        packages: group.packages,
      });
      if (ok && data.success) {
        setToast(String(data.message || `Correo enviado a ${group.to}.`));
        setPendingGroups(prev => prev.filter(g => g.id !== group.id));
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
        invalidatePortalClientCache('portal_admin');
      } else {
        setToastError(String(data.error || 'No se pudo enviar el correo.'));
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
      }
    } finally {
      setSendingId('');
    }
  };

  const handleSendAllPending = async () => {
    const queue = [...filteredPending];
    if (queue.length === 0) return;
    setSendingAll(true);
    setToast('');
    setToastError('');
    let sentCount = 0;
    let errCount = 0;
    for (const group of queue) {
      setSendingId(group.id);
      const { ok, data } = await postAdminWithTimeout({
        action: 'send_notification_group',
        to: group.to,
        clientName: group.clientName,
        stage: group.stage,
        packages: group.packages,
      });
      if (ok && data.success) {
        sentCount++;
        setPendingGroups(prev => prev.filter(g => g.id !== group.id));
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
      } else {
        errCount++;
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
      }
    }
    setSendingId('');
    setSendingAll(false);
    invalidatePortalClientCache('portal_admin');
    if (sentCount > 0) {
      setToast(`Se enviaron ${sentCount} correos consolidados${errCount > 0 ? ` (${errCount} con error)` : ''}.`);
    } else if (errCount > 0) {
      setToastError(`No se pudieron enviar ${errCount} correos. Revisa la configuración SMTP.`);
    }
  };

  const handleResendLog = async (log: PortalNotificationLog) => {
    setSendingId(log.id);
    setToast('');
    setToastError('');
    try {
      const { ok, data } = await postAdminWithTimeout({
        action: 'resend_notification_log',
        logId: log.id,
      });
      if (ok && data.success) {
        setToast(String(data.message || `Correo reenviado a ${log.to}.`));
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
        invalidatePortalClientCache('portal_admin');
      } else {
        setToastError(String(data.error || 'No se pudo reenviar el correo.'));
      }
    } finally {
      setSendingId('');
    }
  };

  const filteredPending = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pendingGroups.filter(g => {
      if (stageFilter !== 'all' && g.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        g.clientName.toLowerCase().includes(q) ||
        g.to.toLowerCase().includes(q) ||
        g.packages.some(p => p.trackingNumber.toLowerCase().includes(q))
      );
    });
  }, [pendingGroups, search, stageFilter]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(l => {
      if (stageFilter !== 'all' && l.stage !== stageFilter) return false;
      if (triggerFilter === 'auto' && l.trigger !== 'auto') return false;
      if (triggerFilter === 'admin' && l.trigger !== 'admin') return false;
      if (triggerFilter === 'error' && l.status !== 'error') return false;
      if (!q) return true;
      return (
        l.clientName.toLowerCase().includes(q) ||
        l.to.toLowerCase().includes(q) ||
        (l.subject || '').toLowerCase().includes(q) ||
        l.packages.some(p => p.trackingNumber.toLowerCase().includes(q))
      );
    });
  }, [logs, search, stageFilter, triggerFilter]);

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

  const sentOkCount = logs.filter(l => l.status === 'sent').length;
  const sentAutoCount = logs.filter(l => l.status === 'sent' && l.trigger === 'auto').length;
  const sentManualCount = logs.filter(l => l.status === 'sent' && l.trigger === 'admin').length;
  const sentErrCount = logs.filter(l => l.status === 'error').length;

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight flex items-center gap-2">
            <Mail size={22} className="text-[#12435E]" />
            <span>Correos y Alertas a Clientes</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Los paquetes del mismo lote/bodega se agrupan automáticamente en un solo correo por cliente (sin mencionar el número de manifiesto).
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

      {/* Control maestro: Detener / Reactivar envíos automáticos */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm ${
          paused
            ? 'bg-red-50/80 border-red-200'
            : 'bg-emerald-50/70 border-emerald-200'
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
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-extrabold text-[#0B2737]">
                {paused ? 'Envíos automáticos DETENIDOS' : 'Envíos automáticos ACTIVOS'}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider ${
                  paused ? 'bg-red-200/80 text-red-900' : 'bg-emerald-200/80 text-emerald-900'
                }`}
              >
                {paused ? 'Pausado' : 'En funcionamiento'}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {paused
                ? 'El sistema no enviará correos automáticos de cambio de estado hasta que los reactives. Aún puedes enviar correos manualmente desde esta pantalla.'
                : 'Los clientes reciben alertas consolidadas automáticamente al pasar a Bodega Miami, En Tránsito o Listo para retirar en CR (salvo quienes las desactivaron en su perfil).'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={togglingPause}
          onClick={handleTogglePause}
          className={`h-10 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 disabled:opacity-60 ${
            paused
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          {paused ? <PlayCircle size={15} /> : <PauseCircle size={15} />}
          <span>
            {togglingPause
              ? 'Guardando...'
              : paused
              ? 'Reactivar envíos automáticos'
              : 'Detener envíos automáticos'}
          </span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Pendientes (agrupados)
          </span>
          <p className="text-2xl font-extrabold text-[#0B2737] mt-1 tabular-nums">{pendingGroups.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Total enviados
          </span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{sentOkCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#12435E]">
            Automáticos / Manuales
          </span>
          <p className="text-2xl font-extrabold text-[#0B2737] mt-1 tabular-nums">
            {sentAutoCount} <span className="text-slate-300 font-normal">/</span> {sentManualCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
            Con error de envío
          </span>
          <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{sentErrCount}</p>
        </div>
      </div>

      {autoDispatching && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-semibold flex items-center gap-2">
          <Loader2 size={15} className="text-[#12435E] animate-spin shrink-0" />
          <span>Correos pendientes detectados — enviando automáticamente...</span>
        </div>
      )}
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

      {/* Pestañas + buscador + filtros */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 self-start">
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'pending' ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
              }`}
            >
              <Send size={13} className={activeTab === 'pending' ? 'text-[#FACC15]' : ''} />
              <span>Pendientes ({pendingGroups.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sent')}
              className={`h-8 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'sent' ? 'bg-[#0B2737] text-white' : 'text-slate-600 hover:text-[#0B2737]'
              }`}
            >
              <Mail size={13} className={activeTab === 'sent' ? 'text-[#FACC15]' : ''} />
              <span>Historial enviados ({logs.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 md:max-w-md justify-end">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar cliente, correo o tracking..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#12435E]/20"
              />
            </div>
            {activeTab === 'pending' && filteredPending.length > 0 && (
              <button
                type="button"
                disabled={sendingAll}
                onClick={handleSendAllPending}
                className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
              >
                <Send size={13} />
                <span>{sendingAll ? 'Enviando...' : `Enviar todos (${filteredPending.length})`}</span>
              </button>
            )}
          </div>
        </div>

        {/* Filtros de etapa y origen */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: 'Todos los estados' },
                { key: 'bodega_origen', label: 'Bodega Miami' },
                { key: 'en_transito', label: 'En Tránsito' },
                { key: 'disponible', label: 'Listo en CR' },
              ] as Array<{ key: StageFilter; label: string }>
            ).map(item => (
              <button
                key={item.key}
                type="button"
                onClick={() => setStageFilter(item.key)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  stageFilter === item.key
                    ? 'bg-[#0B2737] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeTab === 'sent' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: 'all', label: 'Todos' },
                  { key: 'auto', label: 'Automáticos' },
                  { key: 'admin', label: 'Manuales' },
                  { key: 'error', label: 'Con error' },
                ] as Array<{ key: TriggerFilter; label: string }>
              ).map(item => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTriggerFilter(item.key)}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    triggerFilter === item.key
                      ? 'bg-[#12435E] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lista según pestaña */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
          Cargando historial y cola de correos...
        </div>
      ) : activeTab === 'pending' ? (
        filteredPending.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
            <CheckCircle2 size={28} className="text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-[#0B2737]">No hay correos pendientes de enviar</p>
            <p className="text-xs text-slate-500">
              Todos los paquetes en Bodega Miami, En Tránsito o Listos en Costa Rica ya fueron notificados.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPending.map(group => {
              const stageMeta = getStageMeta(group.stage);
              const StageIcon = stageMeta.icon;
              const isSendingThis = sendingId === group.id;
              return (
                <div
                  key={group.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-[#0B2737]">{group.clientName}</span>
                      <span className="text-xs text-slate-500 font-mono">{group.to}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${stageMeta.badgeClass}`}
                      >
                        <StageIcon size={11} />
                        {stageMeta.label}
                      </span>
                      {group.packages.length > 1 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Layers size={10} />
                          1 correo con {group.packages.length} paquetes
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {group.packages.map(pkg => (
                        <span
                          key={pkg.trackingNumber}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
                        >
                          <strong className="font-mono text-[#0B2737]">{pkg.trackingNumber}</strong>
                          {pkg.description && <span className="text-slate-500">· {pkg.description}</span>}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSendingThis || sendingAll}
                    onClick={() => handleSendGroup(group)}
                    className="h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {isSendingThis ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    <span>{isSendingThis ? 'Enviando...' : 'Enviar correo'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : filteredLogs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <Mail size={28} className="text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#0B2737]">No hay correos en esta vista</p>
          <p className="text-xs text-slate-500">
            Aquí aparecerán todos los correos de estado enviados automáticamente o de forma manual.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map(log => {
            const stageMeta = getStageMeta(log.stage);
            const StageIcon = stageMeta.icon;
            const isResending = sendingId === log.id;
            const isManual = log.trigger === 'admin';
            const isTest = log.trigger === 'test';
            const contentPreview = getDefaultEmailContent(log);

            return (
              <div
                key={log.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-[#0B2737]">{log.clientName}</span>
                    <span className="text-xs text-slate-500 font-mono">{log.to}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        log.status === 'sent'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {log.status === 'sent' ? <CheckCircle2 size={10} /> : <AlertCircle size={10} />}
                      {log.status === 'sent' ? 'Enviado' : 'Error'}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${stageMeta.badgeClass}`}
                    >
                      <StageIcon size={10} />
                      {stageMeta.label}
                    </span>

                    {/* Badge explícito: Manual vs Automático */}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        isManual
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : isTest
                          ? 'bg-slate-100 text-slate-700 border-slate-200'
                          : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                      }`}
                    >
                      {isManual ? <UserCheck size={10} /> : <Bot size={10} />}
                      {isManual ? 'Manual (Admin)' : isTest ? 'Prueba' : 'Automático'}
                    </span>

                    {/* Fecha y hora exacta CR */}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700">
                      <Clock size={11} className="text-slate-400" />
                      {formatDate(log.sentAtIso)}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-slate-700">
                    Asunto: <span className="font-normal text-slate-600">{contentPreview.subject}</span>
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {log.packages.map(pkg => (
                      <span
                        key={pkg.trackingNumber}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
                      >
                        <strong className="font-mono text-[#0B2737]">{pkg.trackingNumber}</strong>
                        {pkg.description && <span className="text-slate-500">· {pkg.description}</span>}
                        {pkg.weight && <span className="text-slate-400">({pkg.weight})</span>}
                      </span>
                    ))}
                  </div>

                  {log.errorMessage && (
                    <p className="text-[11px] text-red-600 font-medium">Detalle: {log.errorMessage}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedLog(log)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#0B2737] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye size={13} />
                    <span>Ver correo</span>
                  </button>
                  <button
                    type="button"
                    disabled={isResending}
                    onClick={() => handleResendLog(log)}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B2737] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RotateCw size={12} className={isResending ? 'animate-spin' : ''} />
                    <span>{isResending ? 'Reenviando...' : 'Reenviar'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de vista completa del correo enviado */}
      {selectedLog && (() => {
        const stageMeta = getStageMeta(selectedLog.stage);
        const StageIcon = stageMeta.icon;
        const preview = getDefaultEmailContent(selectedLog);
        const isManual = selectedLog.trigger === 'admin';
        const isTest = selectedLog.trigger === 'test';

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setSelectedLog(null)}
          >
            <div
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
                <div className="flex items-center gap-2 min-w-0">
                  <Mail size={18} className="text-[#0B2737] shrink-0" />
                  <h3 className="text-sm sm:text-base font-extrabold text-[#0B2737] truncate">
                    Detalle completo del correo enviado
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                {/* Metadatos completos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                  <div>
                    <span className="text-[10.5px] font-bold uppercase text-slate-400 block">Cliente</span>
                    <span className="font-bold text-[#0B2737]">{selectedLog.clientName}</span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-bold uppercase text-slate-400 block">Destinatario</span>
                    <span className="font-mono text-slate-700">{selectedLog.to}</span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-bold uppercase text-slate-400 block">Fecha y hora de envío (CR)</span>
                    <span className="font-semibold text-slate-800 inline-flex items-center gap-1 mt-0.5">
                      <Clock size={12} className="text-slate-400" />
                      {formatDate(selectedLog.sentAtIso)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10.5px] font-bold uppercase text-slate-400 block">Tipo de envío y estado</span>
                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                          isManual
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : isTest
                            ? 'bg-slate-100 text-slate-700 border-slate-200'
                            : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                        }`}
                      >
                        {isManual ? <UserCheck size={10} /> : <Bot size={10} />}
                        {isManual ? 'Manual (Admin)' : isTest ? 'Prueba' : 'Automático'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${stageMeta.badgeClass}`}
                      >
                        <StageIcon size={10} />
                        {stageMeta.label}
                      </span>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[10.5px] font-bold uppercase text-slate-400 block">Asunto</span>
                    <span className="font-semibold text-slate-900">{preview.subject}</span>
                  </div>
                </div>

                {/* Vista previa del contenido enviado */}
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-[#0B2737] text-white px-4 py-3 text-center border-b-2 border-[#F59E0B]">
                    <span className="text-xs font-extrabold tracking-wide uppercase">JRS CARGO S.A.</span>
                  </div>
                  <div className="p-5 space-y-3 bg-white">
                    <p className="text-sm font-bold text-[#0B2737]">Hola, {preview.firstName}:</p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{preview.body}</p>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                        Paquetes incluidos ({selectedLog.packages.length})
                      </p>
                      <div className="divide-y divide-slate-200/70">
                        {selectedLog.packages.map(pkg => (
                          <div key={pkg.trackingNumber} className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                            <span className="font-mono font-bold text-[#0B2737]">{pkg.trackingNumber}</span>
                            <span className="text-slate-600">
                              {pkg.description || 'Paquete'}
                              {pkg.weight ? ` · ${pkg.weight}` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {selectedLog.errorMessage && (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                        Error registrado: {selectedLog.errorMessage}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={sendingId === selectedLog.id}
                    onClick={() => handleResendLog(selectedLog)}
                    className="h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RotateCw size={13} className={sendingId === selectedLog.id ? 'animate-spin' : ''} />
                    <span>Reenviar correo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedLog(null)}
                    className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
