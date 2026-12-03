'use client';

import React, { useEffect, useMemo, useState } from 'react';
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
  ShieldAlert,
  RotateCw,
  Layers,
} from 'lucide-react';
import { PortalNotificationLog, PortalNotificationLogPackage } from '@/lib/portal-auth';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type PendingNotificationGroup = {
  id: string;
  to: string;
  clientName: string;
  stage: 'en_transito' | 'disponible';
  packages: PortalNotificationLogPackage[];
};

export default function PortalAdminNotificacionesPage() {
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [paused, setPaused] = useState(false);
  const [togglingPause, setTogglingPause] = useState(false);
  const [logs, setLogs] = useState<PortalNotificationLog[]>([]);
  const [pendingGroups, setPendingGroups] = useState<PendingNotificationGroup[]>([]);
  const [activeTab, setActiveTab] = useState<'pending' | 'sent'>('pending');
  const [search, setSearch] = useState('');
  const [sendingId, setSendingId] = useState('');
  const [sendingAll, setSendingAll] = useState(false);
  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState('');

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
  }, []);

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

  const handleSendGroup = async (group: PendingNotificationGroup) => {
    setSendingId(group.id);
    setToast('');
    setToastError('');
    try {
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_notification_group',
          to: group.to,
          clientName: group.clientName,
          stage: group.stage,
          packages: group.packages,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToast(data.message || `Correo enviado a ${group.to}.`);
        setPendingGroups(prev => prev.filter(g => g.id !== group.id));
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
        invalidatePortalClientCache('portal_admin');
      } else {
        setToastError(data.error || 'No se pudo enviar el correo.');
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
      }
    } catch {
      setToastError('Error de conexión al enviar correo.');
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
      try {
        const res = await fetch('/api/portal/admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send_notification_group',
            to: group.to,
            clientName: group.clientName,
            stage: group.stage,
            packages: group.packages,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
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
      } catch {
        errCount++;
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
      const res = await fetch('/api/portal/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resend_notification_log', logId: log.id }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToast(data.message || `Correo reenviado a ${log.to}.`);
        if (data.log) {
          setLogs(prev => [data.log as PortalNotificationLog, ...prev]);
        }
        invalidatePortalClientCache('portal_admin');
      } else {
        setToastError(data.error || 'No se pudo reenviar el correo.');
      }
    } catch {
      setToastError('Error de conexión al reenviar correo.');
    } finally {
      setSendingId('');
    }
  };

  const filteredPending = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pendingGroups;
    return pendingGroups.filter(
      g =>
        g.clientName.toLowerCase().includes(q) ||
        g.to.toLowerCase().includes(q) ||
        g.packages.some(p => p.trackingNumber.toLowerCase().includes(q))
    );
  }, [pendingGroups, search]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      l =>
        l.clientName.toLowerCase().includes(q) ||
        l.to.toLowerCase().includes(q) ||
        l.packages.some(p => p.trackingNumber.toLowerCase().includes(q))
    );
  }, [logs, search]);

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
            Los paquetes del mismo lote/vuelo se agrupan automáticamente en un solo correo por cliente (sin mencionar el número de manifiesto).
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
                : 'Los clientes reciben alertas consolidadas automáticamente al pasar a En Tránsito o Listo para retirar en CR (salvo quienes las desactivaron en su perfil).'}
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Correos pendientes (agrupados)
          </span>
          <p className="text-2xl font-extrabold text-[#0B2737] mt-1 tabular-nums">{pendingGroups.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Correos enviados
          </span>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{sentOkCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
            Con error de envío
          </span>
          <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{sentErrCount}</p>
        </div>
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

      {/* Pestañas + buscador */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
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
              Todos los paquetes recientes en tránsito o listos en Costa Rica ya fueron notificados.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPending.map(group => {
              const isReadyCr = group.stage === 'disponible';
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
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isReadyCr
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {isReadyCr ? <Package size={11} /> : <Plane size={11} />}
                        {isReadyCr ? 'Listo para retirar en CR' : 'En Tránsito'}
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
                          {pkg.description && <span className="text-slate-500 truncate max-w-[180px]">· {pkg.description}</span>}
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
                    <Send size={13} />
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
          <p className="text-sm font-bold text-[#0B2737]">Aún no hay correos registrados</p>
          <p className="text-xs text-slate-500">
            Aquí aparecerán todos los correos de estado enviados automáticamente o desde administración.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map(log => {
            const isReadyCr = log.stage === 'disponible';
            const isResending = sendingId === log.id;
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
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        isReadyCr
                          ? 'bg-emerald-50/60 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50/70 text-amber-800 border-amber-200'
                      }`}
                    >
                      {isReadyCr ? 'Listo para retirar en CR' : 'En Tránsito'}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatDate(log.sentAtIso)} ·{' '}
                      {log.trigger === 'admin' ? 'Enviado por Admin' : log.trigger === 'test' ? 'Prueba' : 'Automático'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {log.packages.map(pkg => (
                      <span
                        key={pkg.trackingNumber}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
                      >
                        <strong className="font-mono text-[#0B2737]">{pkg.trackingNumber}</strong>
                        {pkg.description && <span className="text-slate-500 truncate max-w-[180px]">· {pkg.description}</span>}
                      </span>
                    ))}
                  </div>

                  {log.errorMessage && (
                    <p className="text-[11px] text-red-600 font-medium">Detalle: {log.errorMessage}</p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isResending}
                  onClick={() => handleResendLog(log)}
                  className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#0B2737] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  <RotateCw size={13} className={isResending ? 'animate-spin' : ''} />
                  <span>{isResending ? 'Reenviando...' : 'Reenviar'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
