'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  ArrowUpRight,
  UserCheck,
  KeyRound,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useChristmasSeason } from '@/lib/holiday';
import { AnimatedSnowfall } from '@/components/ui/ChristmasDecor';

export default function PortalLoginPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const isChristmas = useChristmasSeason();
  const isEn = language === 'en';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberCredentials, setRememberCredentials] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = isEn ? 'Client Portal | JRS Cargo' : 'Portal de Clientes | JRS Cargo';
    }
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('inactive') === '1') {
        setError(
          isEn
            ? 'Your session closed automatically due to inactivity. Please sign in again.'
            : 'Tu sesión se cerró automáticamente por inactividad. Ingresa de nuevo.'
        );
      }
      try {
        const savedEmail = localStorage.getItem('jrs_portal_saved_email');
        if (savedEmail) {
          setEmail(savedEmail);
          setRememberCredentials(true);
        }
      } catch {
        // ignore
      }
    }
  }, [isEn]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const cleanEmail = email.trim();
      const res = await fetch('/api/portal/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, remember: rememberCredentials }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        try {
          localStorage.setItem('jrs_portal_last_activity', String(Date.now()));
          if (rememberCredentials) {
            localStorage.setItem('jrs_portal_saved_email', cleanEmail);
            // Guardar de forma cifrada en el gestor de contraseñas del navegador (Chrome / Edge / Safari)
            const w = window as unknown as {
              PasswordCredential?: new (data: { id: string; password: string; name?: string }) => Credential;
            };
            if (typeof w.PasswordCredential === 'function' && navigator.credentials?.store) {
              const cred = new w.PasswordCredential({
                id: cleanEmail,
                password,
                name: data.client?.name || cleanEmail,
              });
              await navigator.credentials.store(cred).catch(() => {});
            }
          } else {
            localStorage.removeItem('jrs_portal_saved_email');
          }
        } catch {
          // ignore storage errors
        }
        router.push('/portal');
        router.refresh();
      } else {
        setError(
          data.error ||
            (isEn ? 'Could not sign in. Please check your credentials.' : 'No se pudo iniciar sesión. Verifica tus datos.')
        );
      }
    } catch {
      setError(isEn ? 'Connection error. Please try again.' : 'Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-[#040E17] via-[#092132] to-[#0E3349] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Animaciones CSS puras para el fondo dinámico */}
      <style jsx>{`
        @keyframes jrsFloatSlow {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(28px, -22px, 0) scale(1.08); }
        }
        @keyframes jrsFloatReverse {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-26px, 20px, 0) scale(1.06); }
        }
        @keyframes jrsRouteFlow {
          from { stroke-dashoffset: 64; }
          to { stroke-dashoffset: 0; }
        }
        .jrs-orb-1 { animation: jrsFloatSlow 14s ease-in-out infinite; }
        .jrs-orb-2 { animation: jrsFloatReverse 17s ease-in-out infinite; }
        .jrs-orb-3 { animation: jrsFloatSlow 20s ease-in-out infinite; }
        .jrs-route { stroke-dasharray: 6 10; animation: jrsRouteFlow 3.5s linear infinite; }
      `}</style>

      {/* Cuadrícula sutil de fondo */}
      {isChristmas && <AnimatedSnowfall variant="dark" />}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Orbes luminosos corporativos animados */}
      <div className="jrs-orb-1 pointer-events-none absolute -top-36 -left-28 w-[30rem] h-[30rem] rounded-full bg-[#12435E]/55 blur-[120px]" />
      <div className="jrs-orb-2 pointer-events-none absolute -bottom-40 -right-28 w-[28rem] h-[28rem] rounded-full bg-[#F59E0B]/20 blur-[130px]" />
      <div className="jrs-orb-3 pointer-events-none absolute top-1/3 right-[12%] w-[18rem] h-[18rem] rounded-full bg-[#EF4444]/15 blur-[110px]" />

      {/* Rutas logísticas internacionales animadas (Miami · Madrid · China -> Costa Rica) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
      >
        <path
          d="M -60 220 Q 340 80 720 460 T 1500 280"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.5"
          className="jrs-route"
        />
        <path
          d="M -40 720 Q 420 520 760 460 T 1490 660"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.3"
          className="jrs-route"
        />
        <path
          d="M 180 -40 Q 480 280 720 460 T 1240 940"
          fill="none"
          stroke="#EF4444"
          strokeWidth="1.2"
          opacity="0.7"
          className="jrs-route"
        />
        <circle cx="240" cy="185" r="4" fill="#FACC15" opacity="0.85" />
        <circle cx="1180" cy="310" r="4" fill="#38BDF8" opacity="0.85" />
        <circle cx="1120" cy="650" r="3.5" fill="#EF4444" opacity="0.8" />
      </svg>

      <div className="relative z-10 w-full max-w-[440px] rounded-[2rem] bg-white shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] border border-white/20 overflow-hidden">
        <div className="flex h-1 w-full">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#EF4444]" />
        </div>

        <div className="bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#12435E] px-6 py-5 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
              <Image src="/logo.png" alt="JRS Cargo" width={32} height={32} className="object-contain" priority />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base tracking-tight leading-none truncate">
                {isEn ? 'Client Portal' : 'Portal de Clientes'}
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FACC15] mt-1">
                JRS Cargo Costa Rica
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center rounded-full bg-white/10 p-0.5 border border-white/15"
              role="group"
              aria-label="Language"
            >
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
            <Link
              href="/"
              className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Home' : 'Inicio'}</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-[#0B2737] tracking-tight">
              {isEn ? 'Sign In' : 'Iniciar Sesión'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {isEn
                ? 'Track your packages, submit pre-alerts, and view your locker addresses.'
                : 'Consulta tus paquetes, crea prealertas y revisa tus direcciones de casillero.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} autoComplete="on" className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="portal-email" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                {isEn ? 'Email address' : 'Correo electrónico'}
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="portal-email"
                  name="username"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={isEn ? 'you@example.com' : 'tucorreo@ejemplo.com'}
                  className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="portal-pass" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {isEn ? 'Password' : 'Contraseña'}
                </label>
                <Link
                  href="/portal/recuperar"
                  className="text-[11px] font-semibold text-[#12435E] hover:underline inline-flex items-center gap-1"
                >
                  <KeyRound size={11} />
                  <span>{isEn ? 'Forgot or change password' : 'Cambiar u olvidé mi contraseña'}</span>
                </Link>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="portal-pass"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pl-10 pr-11 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2737] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Recordar usuario y contraseña (gestor cifrado del navegador) */}
            <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberCredentials}
                onChange={e => setRememberCredentials(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E]"
              />
              <span className="font-medium">
                {isEn ? 'Remember email & password in this browser' : 'Recordar usuario y contraseña en este navegador'}
              </span>
            </label>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800 font-medium">
                <AlertCircle size={15} className="text-[#EF4444] shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#0B2737] text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span>
                {loading
                  ? isEn
                    ? 'Signing in...'
                    : 'Ingresando...'
                  : isEn
                  ? 'Sign in to my Portal'
                  : 'Ingresar a mi Portal'}
              </span>
              {!loading && <ArrowRight size={16} className="text-[#FACC15]" />}
            </button>
          </form>

          {/* Crear cuenta nueva + Activación para clientes existentes */}
          <div className="space-y-3">
            <Link
              href="/portal/registro"
              className="w-full h-11 rounded-xl bg-white hover:bg-slate-50 border-2 border-[#0B2737]/15 hover:border-[#0B2737]/40 text-[#0B2737] font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
            >
              <span>{isEn ? 'New to JRS Cargo? Create an account' : '¿Nuevo en JRS Cargo? Crear una cuenta'}</span>
              <ArrowRight size={15} className="text-[#F59E0B]" />
            </Link>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1.5">
              <p className="text-xs font-bold text-[#0B2737] flex items-center gap-1.5">
                <UserCheck size={15} className="text-amber-600" />
                {isEn ? 'Already a JRS Cargo client?' : '¿Ya eres cliente de JRS Cargo?'}
              </p>
              <p className="text-[11.5px] text-slate-600 leading-relaxed">
                {isEn
                  ? 'If you already have a locker and this is your first time on this portal, activate your access with your registered email.'
                  : 'Si ya tienes casillero y es tu primera vez en este portal, activa tu acceso con tu correo registrado.'}
              </p>
              <Link
                href="/portal/activar"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2737] hover:text-[#12435E] underline"
              >
                {isEn ? 'Activate my account now →' : 'Activar mi cuenta ahora →'}
              </Link>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
              <ShieldCheck size={13} className="text-emerald-500" />
              {isEn ? 'SSL Secure Connection' : 'Conexión segura SSL'}
            </span>
            <span>&copy; {new Date().getFullYear()} JRS Cargo</span>
          </div>
        </div>
      </div>
    </div>
  );
}
