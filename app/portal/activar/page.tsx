'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, Send, UserPlus } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function PortalActivarPage() {
  const { language, setLanguage } = useLanguage();
  const isEn = language === 'en';
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notFoundClient, setNotFoundClient] = useState(false);
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setNotFoundClient(false);
    setSentMessage('');

    try {
      const res = await fetch('/api/portal/auth/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), purpose: 'activate' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSentMessage(data.message);
      } else if (data.notFound) {
        setNotFoundClient(true);
        setError(
          data.error ||
            (isEn
              ? 'We do not recognize this email as a registered client.'
              : 'No reconocemos este correo como cliente registrado.')
        );
      } else {
        setError(data.error || (isEn ? 'Could not process your request.' : 'No se pudo procesar tu solicitud.'));
      }
    } catch {
      setError(isEn ? 'Connection error. Please try again.' : 'Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] bg-[#040D14] flex flex-col items-center justify-center px-4 sm:px-6"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top) + 1rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)',
      }}
    >
      <div className="w-full max-w-[440px] rounded-[2rem] bg-white shadow-2xl border border-white/15 overflow-hidden">
        <div className="flex h-1 w-full">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#EF4444]" />
        </div>

        <div className="bg-[#0B2737] px-6 py-5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
              <Image src="/logo.png" alt="JRS Cargo" width={28} height={28} className="object-contain" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base leading-none truncate">
                {isEn ? 'Activate existing account' : 'Activar cuenta existente'}
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FACC15] mt-1">
                {isEn ? 'JRS Cargo Portal' : 'Portal JRS Cargo'}
              </p>
            </div>
          </div>
          <div className="flex items-center rounded-full bg-white/10 p-0.5 border border-white/15 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage('es')}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                language === 'es' ? 'bg-white text-[#0B2737]' : 'text-slate-200 hover:text-white'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                language === 'en' ? 'bg-white text-[#0B2737]' : 'text-slate-200 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {sentMessage ? (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={26} />
              </div>
              <h2 className="text-lg font-bold text-[#0B2737]">
                {isEn ? 'Check your email' : 'Revisa tu correo electrónico'}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">{sentMessage}</p>
              <Link
                href="/portal/login"
                className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#0B2737] text-white text-xs font-semibold"
              >
                {isEn ? 'Back to Sign In' : 'Volver a Iniciar Sesión'}
              </Link>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEn ? (
                  <>
                    Enter the <strong>email address</strong> registered with JRS Cargo (or your locker code{' '}
                    <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-[#0B2737]">JRS-XXXX</code>). We
                    will send you a secure link to set your new password.
                  </>
                ) : (
                  <>
                    Ingresa el <strong>correo electrónico</strong> registrado con JRS Cargo (o tu código de casillero{' '}
                    <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-[#0B2737]">JRS-XXXX</code>). Te
                    enviaremos un enlace seguro para crear tu nueva contraseña.
                  </>
                )}
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                    {isEn ? 'Registered email or JRS code' : 'Correo registrado o código JRS'}
                  </label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={e => setIdentifier(e.target.value)}
                      placeholder={isEn ? 'you@example.com or JRS-1001' : 'tucorreo@ejemplo.com o JRS-1001'}
                      className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                    />
                  </div>
                </div>

                {notFoundClient ? (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-3">
                    <div className="flex items-start gap-2 text-xs text-amber-950 font-medium">
                      <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        {isEn
                          ? 'We do not recognize this email as a registered JRS Cargo client. Create your account with email and password right now.'
                          : 'No reconocemos este correo como cliente registrado en JRS Cargo. Crea tu usuario y contraseña para abrir tu cuenta ahora mismo.'}
                      </span>
                    </div>
                    <Link
                      href="/portal/registro"
                      className="w-full h-10 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <UserPlus size={14} className="text-[#FACC15]" />
                      <span>
                        {isEn ? 'Create account with email & password →' : 'Crear cuenta con usuario y contraseña →'}
                      </span>
                    </Link>
                  </div>
                ) : (
                  error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-800 font-medium">
                      <AlertCircle size={15} className="text-[#EF4444] shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Send size={15} className="text-[#FACC15]" />
                  <span>
                    {loading
                      ? isEn
                        ? 'Sending link...'
                        : 'Enviando enlace...'
                      : isEn
                      ? 'Send activation link'
                      : 'Enviar enlace de activación'}
                  </span>
                </button>
              </form>

              <div className="pt-2 text-center">
                <Link
                  href="/portal/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0B2737]"
                >
                  <ArrowLeft size={13} />
                  <span>{isEn ? 'Back to Sign In' : 'Volver a Iniciar Sesión'}</span>
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
