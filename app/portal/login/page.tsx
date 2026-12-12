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
  Loader2,
  Package,
  Bell,
  Globe,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useChristmasSeason } from '@/lib/holiday';
import { AnimatedSnowfall, SantaHatSvg } from '@/components/ui/ChristmasDecor';
import PortalPwaInstall from '@/components/portal/PortalPwaInstall';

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

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const cleanEmail = email.trim();
      const res = await fetch('/api/portal/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, remember: rememberCredentials }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        try {
          localStorage.setItem('jrs_portal_last_activity', String(Date.now()));
          if (rememberCredentials) {
            localStorage.setItem('jrs_portal_saved_email', cleanEmail);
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
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError(
          isEn
            ? 'Connection is taking too long. Check your signal and try again.'
            : 'La conexión está tardando demasiado. Verifica tu señal e intenta nuevamente.'
        );
      } else {
        setError(isEn ? 'Connection error. Please try again.' : 'Error de conexión. Intenta nuevamente.');
      }
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b sm:bg-gradient-to-br from-[#061521] via-[#0B2737] to-[#10384F] flex flex-col sm:items-center sm:justify-center sm:p-6 relative overflow-hidden">
      {/* Animaciones livianas GPU (60fps en móvil y escritorio) */}
      <style jsx global>{`
        @keyframes jrsLoginRouteFlow {
          from { stroke-dashoffset: 64; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes jrsSheetRise {
          from { opacity: 0; transform: translate3d(0, 18px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes jrsHeroFade {
          from { opacity: 0; transform: translate3d(0, -10px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .jrs-login-route {
          stroke-dasharray: 6 10;
          animation: jrsLoginRouteFlow 3.5s linear infinite;
        }
        .jrs-sheet-in {
          animation: jrsSheetRise 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .jrs-hero-in {
          animation: jrsHeroFade 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-login-route, .jrs-sheet-in, .jrs-hero-in { animation: none; }
        }
      `}</style>

      {/* Nieve en temporada navideña (solo escritorio o liviana) */}
      {isChristmas && (
        <div className="hidden sm:block">
          <AnimatedSnowfall variant="dark" />
        </div>
      )}

      {/* Cuadrícula sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Destellos ambientales sin blur pesado en móvil (radial-gradient puro = 0 lag) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 sm:w-[32rem] sm:h-[32rem] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 sm:w-[28rem] sm:h-[28rem] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0) 70%)',
        }}
      />

      {/* Rutas logísticas animadas */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-30"
      >
        <path
          d="M -60 220 Q 340 80 720 460 T 1500 280"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.5"
          className="jrs-login-route"
        />
        <path
          d="M -40 720 Q 420 520 760 460 T 1490 660"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.3"
          className="jrs-login-route"
        />
        <path
          d="M 180 -40 Q 480 280 720 460 T 1240 940"
          fill="none"
          stroke="#EF4444"
          strokeWidth="1.2"
          opacity="0.65"
          className="jrs-login-route"
        />
      </svg>

      {/* Cabecera tipo App en Móvil (fuera de la tarjeta blanca para dar sensación nativa) */}
      <div
        className="sm:hidden relative z-10 px-5 pb-5 text-white space-y-3.5 jrs-hero-in"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1rem)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-10 h-10 rounded-2xl bg-white p-1.5 flex items-center justify-center shadow-lg shrink-0">
              {isChristmas && (
                <SantaHatSvg className="pointer-events-none absolute -top-2.5 -left-2 w-6 h-6 -rotate-[18deg]" />
              )}
              <Image src="/logo.png" alt="JRS Cargo" width={28} height={28} className="object-contain" priority />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm tracking-tight leading-none truncate">JRS CARGO</p>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#FACC15] mt-1">
                {isEn ? 'Client Portal' : 'Portal de Clientes'}
              </p>
            </div>
          </Link>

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
                  language === 'es' ? 'bg-white text-[#0B2737]' : 'text-slate-200'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0B2737]' : 'text-slate-200'
                }`}
              >
                EN
              </button>
            </div>
            <Link
              href="/"
              className="h-7 px-2.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Home' : 'Inicio'}</span>
              <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>

        {/* Píldoras dinámicas de beneficios en móvil */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-sky-100 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <Package size={11} className="text-[#FACC15]" />
            {isEn ? 'Live Tracking' : 'Rastreo en vivo'}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-sky-100 whitespace-nowrap">
            <Bell size={11} className="text-[#FACC15]" />
            {isEn ? 'Pre-alerts' : 'Prealertas'}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold text-sky-100 whitespace-nowrap">
            <Globe size={11} className="text-sky-300" />
            USA · ES · CN
          </span>
        </div>
      </div>

      {/* Tarjeta principal (Bottom Sheet en móvil / Tarjeta flotante en escritorio) */}
      <div className="jrs-sheet-in relative z-10 w-full sm:max-w-[440px] flex-1 sm:flex-none rounded-t-[2rem] sm:rounded-[2rem] bg-white shadow-[0_-12px_40px_rgba(0,0,0,0.35)] sm:shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] border-t sm:border border-white/20 overflow-hidden flex flex-col">
        {/* Indicador táctil sutil solo móvil */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        {/* Barra tricolor corporativa + Header de escritorio */}
        <div className="hidden sm:flex h-1 w-full">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#EF4444]" />
        </div>

        <div className="hidden sm:flex bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#12435E] px-6 py-5 text-white items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
              {isChristmas && (
                <SantaHatSvg className="pointer-events-none absolute -top-2.5 -left-2 w-6 h-6 -rotate-[18deg]" />
              )}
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

        {/* Contenido del Formulario */}
        <div className="p-5 sm:p-7 space-y-5 flex-1 flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2737] tracking-tight">
                {isEn ? 'Sign In' : 'Iniciar Sesión'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isEn
                  ? 'Track your packages, submit pre-alerts, and view your locker addresses.'
                  : 'Consulta tus paquetes, crea prealertas y revisa tus direcciones de casillero.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} autoComplete="on" className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="portal-email" className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  {isEn ? 'Email address' : 'Correo electrónico'}
                </label>
                <div className="relative group">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#12435E] transition-colors" />
                  <input
                    id="portal-email"
                    name="username"
                    type="email"
                    required
                    autoComplete="username"
                    inputMode="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder={isEn ? 'you@example.com' : 'tucorreo@ejemplo.com'}
                    className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-2xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="portal-pass" className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {isEn ? 'Password' : 'Contraseña'}
                  </label>
                  <Link
                    href="/portal/recuperar"
                    className="text-[11px] font-semibold text-[#12435E] hover:underline inline-flex items-center gap-1"
                  >
                    <KeyRound size={11} />
                    <span>{isEn ? 'Forgot password?' : 'Olvidé mi contraseña'}</span>
                  </Link>
                </div>
                <div className="relative group">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#12435E] transition-colors" />
                  <input
                    id="portal-pass"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-12 pl-10 pr-12 bg-slate-50 border border-slate-200 rounded-2xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-[#0B2737] hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none py-0.5">
                <input
                  type="checkbox"
                  checked={rememberCredentials}
                  onChange={e => setRememberCredentials(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E]"
                />
                <span className="font-medium">
                  {isEn ? 'Remember email & password' : 'Recordar usuario y contraseña'}
                </span>
              </label>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-xs text-red-800 font-medium">
                  <AlertCircle size={15} className="text-[#EF4444] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group w-full h-12 rounded-2xl bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#0B2737] text-white font-bold text-sm shadow-lg shadow-[#0B2737]/20 hover:shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin text-[#FACC15]" />
                    <span>{isEn ? 'Signing in...' : 'Ingresando...'}</span>
                  </>
                ) : (
                  <>
                    <span>{isEn ? 'Sign in to my Portal' : 'Ingresar a mi Portal'}</span>
                    <ArrowRight size={16} className="text-[#FACC15] transition-transform duration-200 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            {/* Botón inteligente para instalar como App en iPhone y Android */}
            <PortalPwaInstall variant="login" />

            {/* Acciones secundarias compactas y claras */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/portal/registro"
                className="group p-3 rounded-2xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/90 transition-all active:scale-[0.98] flex flex-col justify-between gap-1"
              >
                <span className="text-[11px] font-semibold text-slate-500">
                  {isEn ? 'New here?' : '¿Nuevo en JRS?'}
                </span>
                <span className="text-xs font-extrabold text-[#0B2737] inline-flex items-center justify-between gap-1">
                  <span>{isEn ? 'Create account' : 'Crear cuenta'}</span>
                  <ArrowRight size={13} className="text-[#F59E0B] transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>

              <Link
                href="/portal/activar"
                className="group p-3 rounded-2xl bg-amber-50/75 hover:bg-amber-50 border border-amber-200/80 transition-all active:scale-[0.98] flex flex-col justify-between gap-1"
              >
                <span className="text-[11px] font-semibold text-amber-800/80 inline-flex items-center gap-1">
                  <UserCheck size={12} className="text-amber-600" />
                  {isEn ? 'Have a locker?' : '¿Ya tienes casillero?'}
                </span>
                <span className="text-xs font-extrabold text-[#0B2737] inline-flex items-center justify-between gap-1">
                  <span>{isEn ? 'Activate access' : 'Activar acceso'}</span>
                  <ArrowRight size={13} className="text-amber-600 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </div>
          </div>

          <div
            className="pt-4 mt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
              <ShieldCheck size={13} className="text-emerald-500" />
              {isEn ? 'SSL Secure' : 'Conexión segura SSL'}
            </span>
            <span>&copy; {new Date().getFullYear()} JRS Cargo</span>
          </div>
        </div>
      </div>
    </div>
  );
}
