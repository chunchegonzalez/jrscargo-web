'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User,
  Lock,
  MessageCircle,
  Mail,
  MapPin,
  FileText,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Bell,
  Plane,
  Warehouse,
  Send,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePortalSession } from '@/context/PortalSessionContext';

export default function PortalPerfilPage() {
  const { language } = useLanguage();
  const { client } = usePortalSession();
  const isEn = language === 'en';
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  // Notification preferences (active by default for all clients; opt-out)
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [notifMiami, setNotifMiami] = useState(true);
  const [notifInTransit, setNotifInTransit] = useState(true);
  const [notifReadyCr, setNotifReadyCr] = useState(true);
  const [loadingNotif, setLoadingNotif] = useState(true);
  const [savingNotif, setSavingNotif] = useState(false);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [notifMsg, setNotifMsg] = useState('');
  const [notifError, setNotifError] = useState('');

  useEffect(() => {
    fetch('/api/portal/notifications', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d?.success && d.notifications) {
          setNotifEnabled(d.notifications.enabled !== false);
          setNotifMiami(d.notifications.onMiamiReceived !== false);
          setNotifInTransit(d.notifications.onInTransit !== false);
          setNotifReadyCr(d.notifications.onReadyInCr !== false);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingNotif(false));
  }, []);

  const handleSendTestEmail = async () => {
    setSendingTestEmail(true);
    setNotifMsg('');
    setNotifError('');
    try {
      const res = await fetch('/api/portal/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: 'disponible' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifMsg(
          data.message ||
            (isEn ? 'Test email sent to your inbox.' : 'Correo de prueba enviado a tu bandeja.')
        );
      } else {
        setNotifError(
          data.error ||
            (isEn ? 'Could not send test email.' : 'No se pudo enviar el correo de prueba.')
        );
      }
    } catch {
      setNotifError(isEn ? 'Connection error.' : 'Error de conexión.');
    } finally {
      setSendingTestEmail(false);
    }
  };

  const saveNotifications = async (
    nextEnabled: boolean,
    nextMiami: boolean,
    nextTransit: boolean,
    nextReadyCr: boolean
  ) => {
    setNotifEnabled(nextEnabled);
    setNotifMiami(nextMiami);
    setNotifInTransit(nextTransit);
    setNotifReadyCr(nextReadyCr);
    setSavingNotif(true);
    setNotifMsg('');
    setNotifError('');
    try {
      const res = await fetch('/api/portal/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: nextEnabled,
          onMiamiReceived: nextMiami,
          onInTransit: nextTransit,
          onReadyInCr: nextReadyCr,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifMsg(
          nextEnabled
            ? isEn
              ? 'Email notifications enabled and saved.'
              : 'Notificaciones por correo activadas y guardadas.'
            : isEn
            ? 'Email notifications paused.'
            : 'Notificaciones por correo desactivadas.'
        );
      } else {
        setNotifError(
          data.error ||
            (isEn ? 'Could not save preferences.' : 'No se pudieron guardar las preferencias.')
        );
      }
    } catch {
      setNotifError(isEn ? 'Connection error.' : 'Error de conexión.');
    } finally {
      setSavingNotif(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (newPassword.length < 8) {
      setPassError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setSavingPass(true);
    try {
      const res = await fetch('/api/portal/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPassSuccess(data.message || 'Contraseña actualizada correctamente.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPassError(data.error || 'No se pudo cambiar la contraseña.');
      }
    } catch {
      setPassError('Error de conexión. Intenta nuevamente.');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">
          {isEn ? 'Profile & Support' : 'Perfil y Soporte'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          {isEn
            ? 'Account information, password change, and direct JRS Cargo support channels.'
            : 'Información de tu cuenta, cambio de contraseña y canales directos de atención de JRS Cargo.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Datos del cliente */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
            <User size={16} className="text-[#12435E]" />
            {isEn ? 'Account Information' : 'Datos de tu cuenta'}
          </h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">{isEn ? 'Name' : 'Nombre'}</p>
              <p className="font-bold text-[#0B2737] mt-0.5">{client?.name || (isEn ? 'Loading...' : 'Cargando...')}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">{isEn ? 'Email' : 'Correo electrónico'}</p>
              <p className="font-semibold text-slate-800 mt-0.5">{client?.email || '—'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">{isEn ? 'Locker Name' : 'Nombre de casillero'}</p>
              <p className="font-mono font-bold text-[#0B2737] mt-0.5">
                {client?.name ? `JRS CARGO ${client.name}` : '—'}
              </p>
            </div>
          </div>

          {client?.clientId && (
            <div className="pt-1">
              <Link
                href="/portal/estado-cuenta"
                className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <FileText size={13} />
                <span>{isEn ? 'View my account statement' : 'Ver mi estado de cuenta'}</span>
              </Link>
            </div>
          )}
        </div>

        {/* Cambio directo de contraseña */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
              <Lock size={16} className="text-amber-500" />
              {isEn ? 'Change my password' : 'Cambiar mi contraseña'}
            </h2>
            <button
              type="button"
              onClick={() => setShowPasswords(p => !p)}
              className="text-xs font-semibold text-slate-500 hover:text-[#0B2737] inline-flex items-center gap-1 cursor-pointer"
            >
              {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showPasswords ? (isEn ? 'Hide' : 'Ocultar') : isEn ? 'Show' : 'Mostrar'}</span>
            </button>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                {isEn ? 'Current password' : 'Contraseña actual'}
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                {isEn ? 'New password (min. 8 characters)' : 'Nueva contraseña (mínimo 8 caracteres)'}
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                {isEn ? 'Confirm new password' : 'Confirmar nueva contraseña'}
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
              />
            </div>

            {passError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium flex items-center gap-2">
                <AlertCircle size={14} className="text-[#EF4444] shrink-0" />
                <span>{passError}</span>
              </div>
            )}
            {passSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                <span>{passSuccess}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                disabled={savingPass}
                className="h-10 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
              >
                {savingPass
                  ? isEn
                    ? 'Updating...'
                    : 'Actualizando...'
                  : isEn
                  ? 'Save new password'
                  : 'Guardar nueva contraseña'}
              </button>
              <Link
                href="/portal/recuperar"
                className="text-xs font-semibold text-[#12435E] hover:underline"
              >
                {isEn ? 'Forgot your password? Reset via email' : '¿Olvidaste tu clave actual? Restablecer por correo'}
              </Link>
            </div>
          </form>
        </div>

        {/* Notificaciones de paquetes por estado */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
                <Bell size={16} className="text-[#F59E0B]" />
                {isEn ? 'Package Notifications' : 'Notificaciones de paquetes'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEn
                  ? 'Receive an automatic email alert when your package updates status.'
                  : 'Recibe alertas automáticas en tu correo cuando un paquete cambie de estado.'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={notifEnabled}
              disabled={loadingNotif || savingNotif}
              onClick={() => saveNotifications(!notifEnabled, notifMiami, notifInTransit, notifReadyCr)}
              className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 self-start sm:self-center ${
                notifEnabled
                  ? 'bg-[#0B2737] text-white border-[#0B2737]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>
                {notifEnabled
                  ? isEn
                    ? 'Notifications active'
                    : 'Notificaciones activas'
                  : isEn
                  ? 'Notifications off'
                  : 'Notificaciones desactivadas'}
              </span>
              <span
                className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                  notifEnabled ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                notifEnabled && notifMiami
                  ? 'bg-sky-50/70 border-sky-200'
                  : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <input
                type="checkbox"
                checked={notifMiami}
                disabled={loadingNotif || savingNotif}
                onChange={e =>
                  saveNotifications(notifEnabled || e.target.checked, e.target.checked, notifInTransit, notifReadyCr)
                }
                className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0B2737] flex items-center gap-1.5">
                  <Warehouse size={13} className="text-[#12435E] shrink-0" />
                  <span>{isEn ? 'Received at Miami Warehouse' : 'Recibido en Bodega Miami'}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isEn
                    ? 'Notify me when my package arrives at the Miami warehouse.'
                    : 'Avísame cuando mi paquete llegue a nuestra bodega en Miami.'}
                </p>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                notifEnabled && notifInTransit
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <input
                type="checkbox"
                checked={notifInTransit}
                disabled={loadingNotif || savingNotif}
                onChange={e =>
                  saveNotifications(notifEnabled || e.target.checked, notifMiami, e.target.checked, notifReadyCr)
                }
                className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0B2737] flex items-center gap-1.5">
                  <Plane size={13} className="text-amber-600 shrink-0" />
                  <span>{isEn ? 'In transit to Costa Rica' : 'En tránsito hacia Costa Rica'}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isEn
                    ? 'Notify me when my package departs from the origin warehouse.'
                    : 'Avísame cuando mi paquete salga de bodega de origen hacia Costa Rica.'}
                </p>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                notifEnabled && notifReadyCr
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-slate-50/80 border-slate-200/80'
              }`}
            >
              <input
                type="checkbox"
                checked={notifReadyCr}
                disabled={loadingNotif || savingNotif}
                onChange={e =>
                  saveNotifications(notifEnabled || e.target.checked, notifMiami, notifInTransit, e.target.checked)
                }
                className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0B2737] flex items-center gap-1.5">
                  <Warehouse size={13} className="text-emerald-600 shrink-0" />
                  <span>{isEn ? 'Ready for pickup in CR' : 'Listo para retirar en CR'}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isEn
                    ? 'Notify me immediately when my package is ready for pickup in Costa Rica.'
                    : 'Avísame de inmediato cuando mi paquete esté listo para retirar en Costa Rica.'}
                </p>
              </div>
            </label>
          </div>

          {client?.email && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
              <p className="text-[11px] text-slate-400">
                {isEn ? 'Alerts are sent to:' : 'Las alertas se envían a:'}{' '}
                <strong className="text-slate-600">{client.email}</strong>
                {' · '}
                <span>
                  {isEn ? 'You can disable them anytime.' : 'Puedes desactivarlas cuando quieras.'}
                </span>
              </p>
              <button
                type="button"
                disabled={sendingTestEmail}
                onClick={handleSendTestEmail}
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-[#0B2737] transition-colors disabled:opacity-60 cursor-pointer shrink-0"
              >
                <Send size={12} />
                <span>
                  {sendingTestEmail
                    ? isEn
                      ? 'Sending...'
                      : 'Enviando...'
                    : isEn
                    ? 'Send test email'
                    : 'Enviar correo de prueba'}
                </span>
              </button>
            </div>
          )}

          {notifMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
              <span>{notifMsg}</span>
            </div>
          )}
          {notifError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium flex items-center gap-2">
              <AlertCircle size={14} className="text-[#EF4444] shrink-0" />
              <span>{notifError}</span>
            </div>
          )}
        </div>

        {/* Soporte JRS Cargo */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-sm">
          <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
            <MessageCircle size={16} className="text-emerald-600" />
            {isEn ? 'JRS Cargo Contact & Support' : 'Contacto y Soporte JRS Cargo'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isEn
              ? 'Questions about a package, rates, pre-alerts, or invoices? Our team in Costa Rica is ready to help.'
              : '¿Tienes dudas sobre un paquete, tarifas, prealertas o comprobantes? Nuestro equipo en Costa Rica te atiende directamente.'}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
            <a
              href="https://wa.me/50672601238?text=Hola%20JRS%20Cargo%2C%20necesito%20ayuda%20con%20mi%20cuenta."
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle size={16} className="text-emerald-600 shrink-0" />
              <span>WhatsApp: +506 7260-1238</span>
            </a>
            <a
              href="mailto:info@jrscargocr.com"
              className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 font-semibold hover:bg-slate-100 transition-colors"
            >
              <Mail size={16} className="text-[#12435E] shrink-0" />
              <span>info@jrscargocr.com</span>
            </a>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
              <MapPin size={16} className="text-amber-600 shrink-0" />
              <span>San Pablo de Heredia, CR</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
