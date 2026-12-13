'use client';

import React, { useEffect, useState, useRef } from 'react';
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
  Plane,
  Ship,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import PortalPwaInstall from '@/components/portal/PortalPwaInstall';

export default function PortalLoginPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const isEn = language === 'en';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberCredentials, setRememberCredentials] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevBodyBg = document.body.style.backgroundColor;
    document.documentElement.style.backgroundColor = '#061521';
    document.body.style.backgroundColor = '#061521';
    return () => {
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.body.style.backgroundColor = prevBodyBg;
    };
  }, []);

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
        setRedirecting(true);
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
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      style={
        {
          '--mx': '50%',
          '--my': '38%',
        } as React.CSSProperties
      }
      className="min-h-[100dvh] bg-gradient-to-b from-[#061521] via-[#0B2737] to-[#10384F] sm:bg-none sm:bg-[#030A11] flex flex-col lg:items-center lg:justify-center sm:p-5 lg:p-8 relative overflow-hidden selection:bg-[#F59E0B] selection:text-[#0B2737]"
    >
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
        @keyframes jrsHubPulse {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.75); opacity: 0; }
        }
        @keyframes jrsPaperPlaneFly {
          0% { transform: translate3d(0, 0, 0) rotate(0deg); }
          25% { transform: translate3d(2.4px, -2.6px, 0) rotate(-5deg); }
          55% { transform: translate3d(3.8px, -1.2px, 0) rotate(2deg); }
          80% { transform: translate3d(1.2px, -2px, 0) rotate(-3deg); }
          100% { transform: translate3d(0, 0, 0) rotate(0deg); }
        }
        @keyframes jrsOrbDriftA {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(28px, 22px, 0) scale(1.06); }
        }
        @keyframes jrsOrbDriftB {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-26px, -20px, 0) scale(1.08); }
        }
        @keyframes jrsSplashPop {
          0% { opacity: 0; transform: scale(0.84) translate3d(0, 10px, 0); }
          100% { opacity: 1; transform: scale(1) translate3d(0, 0, 0); }
        }
        @keyframes jrsSplashBarLoop {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
        .jrs-splash-pop {
          animation: jrsSplashPop 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .jrs-splash-bar-loop {
          animation: jrsSplashBarLoop 1.15s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
        @keyframes jrsRadarWave {
          0% { transform: scale(0.85); opacity: 0.75; }
          100% { transform: scale(2.1); opacity: 0; }
        }
        @keyframes jrsCrFloat {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -2.5px, 0); }
        }
        @keyframes jrsCrShimmer {
          0%, 62% { transform: translateX(-140%) skewX(-22deg); opacity: 0; }
          74% { opacity: 0.65; }
          100% { transform: translateX(180%) skewX(-22deg); opacity: 0; }
        }
        .jrs-radar-wave {
          transform-box: fill-box;
          transform-origin: center;
          animation: jrsRadarWave 2.8s cubic-bezier(0.2, 0.8, 0.2, 1) infinite;
        }
        .jrs-radar-wave-delay {
          transform-box: fill-box;
          transform-origin: center;
          animation: jrsRadarWave 2.8s cubic-bezier(0.2, 0.8, 0.2, 1) 1.4s infinite;
        }
        .jrs-cr-float {
          animation: jrsCrFloat 3.4s ease-in-out infinite;
        }
        .jrs-cr-shimmer {
          animation: jrsCrShimmer 4.2s ease-in-out infinite;
        }
        .jrs-login-route {
          stroke-dasharray: 6 10;
          animation: jrsLoginRouteFlow 3.2s linear infinite;
        }
        .jrs-login-route-slow {
          stroke-dasharray: 5 9;
          animation: jrsLoginRouteFlow 4.6s linear infinite;
        }
        .jrs-sheet-in {
          animation: jrsSheetRise 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .jrs-hero-in {
          animation: jrsHeroFade 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .jrs-hub-pulse {
          transform-box: fill-box;
          transform-origin: center;
          animation: jrsHubPulse 2.4s ease-out infinite;
        }
        .jrs-paper-plane {
          transform-box: fill-box;
          transform-origin: center;
          animation: jrsPaperPlaneFly 2.8s ease-in-out infinite;
        }
        .jrs-orb-a {
          will-change: transform;
          animation: jrsOrbDriftA 18s ease-in-out infinite;
        }
        .jrs-orb-b {
          will-change: transform;
          animation: jrsOrbDriftB 22s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-login-route,
          .jrs-login-route-slow,
          .jrs-sheet-in,
          .jrs-hero-in,
          .jrs-hub-pulse,
          .jrs-paper-plane,
          .jrs-orb-a,
          .jrs-orb-b,
          .jrs-radar-wave,
          .jrs-radar-wave-delay,
          .jrs-cr-float,
          .jrs-cr-shimmer,
          .jrs-splash-pop,
          .jrs-splash-bar-loop {
            animation: none;
          }
        }
      `}</style>

      {/* Pantalla de carga con el logo oficial de JRS Cargo al iniciar sesión */}
      {(loading || redirecting) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 bg-[#030A11]/95 backdrop-blur-md flex flex-col items-center justify-center px-6"
        >
          <div className="relative flex flex-col items-center jrs-splash-pop">
            <div className="relative flex items-center justify-center">
              <span className="absolute w-24 h-24 rounded-3xl border border-[#FACC15]/45 jrs-radar-wave" />
              <span className="absolute w-24 h-24 rounded-3xl border border-white/25 jrs-radar-wave-delay" />
              <div className="relative w-20 h-20 rounded-3xl bg-white p-3 flex items-center justify-center shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/85 overflow-hidden">
                <Image
                  src="/logo.png"
                  alt="JRS Cargo"
                  width={60}
                  height={60}
                  className="object-contain relative z-10"
                  priority
                />
                <span className="jrs-cr-shimmer pointer-events-none absolute inset-y-0 w-7 bg-gradient-to-r from-transparent via-amber-200/80 to-transparent z-20" />
              </div>
            </div>

            <p className="mt-5 font-extrabold text-lg tracking-tight text-white">JRS CARGO</p>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#FACC15] mt-1">
              {redirecting
                ? isEn
                  ? 'Opening your Portal...'
                  : 'Abriendo tu Portal...'
                : isEn
                ? 'Signing you in...'
                : 'Ingresando a tu Portal...'}
            </p>

            <div className="mt-5 w-36 h-[2.5px] rounded-full bg-white/10 overflow-hidden relative">
              {redirecting ? (
                <div className="w-full h-full bg-gradient-to-r from-[#38BDF8] via-[#FACC15] to-[#10B981]" />
              ) : (
                <div className="w-1/2 h-full bg-gradient-to-r from-[#38BDF8] via-[#FACC15] to-[#FF4F64] jrs-splash-bar-loop" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fondo Ambiental Obsidiana limpio estilo Apple (solo tablet / escritorio, sin bolas de colores) */}
      <div aria-hidden="true" className="hidden sm:block pointer-events-none absolute inset-0 overflow-hidden">
        {/* Spotlight interactivo sutil que sigue el cursor */}
        <div
          className="fixed inset-0 z-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(620px circle at var(--mx) var(--my), rgba(28, 98, 137, 0.20), transparent 65%)',
          }}
        />

        {/* Malla punteada geométrica de precisión con viñeta radial */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse 78% 78% at 50% 50%, black 35%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 78% 78% at 50% 50%, black 35%, transparent 100%)',
          }}
        />

        {/* Estelas de luz ultrafinas fluyendo silenciosamente en el fondo */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full opacity-[0.14]"
        >
          <path
            d="M -60 220 Q 340 80 720 460 T 1500 280"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1.2"
            className="jrs-login-route"
          />
          <path
            d="M -40 720 Q 420 520 760 460 T 1490 660"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.1"
            className="jrs-login-route-slow"
          />
        </svg>
      </div>

      {/* Franja sólida superior en iPhone/Android para que la isla dinámica y hora se fundan en #061521 sin velo gris */}
      <div
        aria-hidden="true"
        className="sm:hidden fixed top-0 inset-x-0 z-40 bg-[#061521] pointer-events-none"
        style={{ height: 'env(safe-area-inset-top)' }}
      />

      {/* Cabecera tipo App en Móvil (con zona segura exacta para todos los iPhone) */}
      <div
        className="sm:hidden relative z-10 px-5 pb-4 text-white space-y-3 jrs-hero-in shrink-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.85rem)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-10 h-10 rounded-2xl bg-white p-1.5 flex items-center justify-center shadow-lg shrink-0">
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

      {/* Contenedor Principal: Tarjeta flotante proporcionada en iPhone / Monolito Split-Screen en escritorio */}
      <div
        className="jrs-sheet-in relative z-10 w-full px-4 sm:px-0 sm:max-w-[460px] lg:max-w-[1040px] sm:mx-auto my-auto sm:my-0 flex flex-col"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.25rem)' }}
      >
        <div className="sm:p-[1px] rounded-[1.75rem] sm:rounded-[2rem] sm:bg-gradient-to-b sm:from-white/25 sm:via-white/10 sm:to-white/[0.04] shadow-[0_24px_60px_rgba(0,0,0,0.45)] sm:shadow-[0_40px_110px_-20px_rgba(0,0,0,0.88)] flex flex-col">
        <div className="rounded-[1.75rem] sm:rounded-[calc(2rem-1px)] bg-white overflow-hidden flex flex-col">
        {/* Barra tricolor corporativa superior (tablet / escritorio) */}
        <div className="hidden sm:flex h-1 w-full shrink-0">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#FF4F64]" />
        </div>

        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[1.12fr_1fr]">
          {/* COLUMNA IZQUIERDA (Solo Escritorio): Panel Hero Logístico Limpio */}
          <section className="hidden lg:flex flex-col justify-between p-9 bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#113C54] text-white relative overflow-hidden">
            {/* Titular + Mapa animado de rutas internacionales hacia Costa Rica */}
            <div className="relative z-10 space-y-6 my-auto py-2">
              <div className="space-y-2.5">
                <h1 className="text-3xl font-extrabold tracking-tight leading-[1.15] text-white">
                  {isEn ? (
                    <>
                      Your international locker,{' '}
                      <span className="text-[#FACC15]">always in control.</span>
                    </>
                  ) : (
                    <>
                      Tu casillero internacional,{' '}
                      <span className="text-[#FACC15]">siempre bajo control.</span>
                    </>
                  )}
                </h1>
                <p className="text-sm text-slate-300/90 leading-relaxed max-w-md">
                  {isEn
                    ? 'Track every package from Miami, Madrid, or China all the way to Costa Rica with real-time updates and instant pre-alerts.'
                    : 'Sigue cada paquete desde Miami, Madrid o China hasta Costa Rica con actualizaciones en vivo y prealertas al instante.'}
                </p>
              </div>

              {/* Tarjeta visual de rutas logísticas animadas */}
              <div className="group/routes rounded-2xl bg-white/[0.06] hover:bg-white/[0.08] border border-white/12 hover:border-white/20 p-4 backdrop-blur-sm relative overflow-hidden transition-colors duration-300">
                <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Plane size={12} className="text-[#FACC15]" />
                    <span>{isEn ? 'Active Cargo Corridors' : 'Rutas Activas hacia CR'}</span>
                  </span>
                  <span className="text-[#FACC15]">USA · ES · CN → CR</span>
                </div>

                <div className="relative">
                  <svg
                    viewBox="0 0 460 144"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-auto"
                    aria-hidden="true"
                  >
                    {/* Arcos animados desde Miami, Madrid y China hacia Costa Rica */}
                    <path
                      d="M 52 34 Q 145 12 248 86"
                      stroke="#FACC15"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="jrs-login-route"
                    />
                    <path
                      d="M 278 24 Q 272 52 248 86"
                      stroke="#38BDF8"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      className="jrs-login-route-slow"
                    />
                    <path
                      d="M 408 42 Q 340 28 248 86"
                      stroke="#FF4F64"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      className="jrs-login-route"
                    />

                    {/* Hub Miami */}
                    <circle cx="52" cy="34" r="7" fill="#FACC15" opacity="0.25" className="jrs-hub-pulse" />
                    <circle cx="52" cy="34" r="4.5" fill="#FACC15" stroke="#071824" strokeWidth="1.5" />
                    <text x="52" y="54" textAnchor="middle" fill="#E2E8F0" fontSize="10.5" fontWeight="700" fontFamily="system-ui, sans-serif">
                      Miami, USA
                    </text>

                    {/* Hub Madrid */}
                    <circle cx="278" cy="24" r="6.5" fill="#38BDF8" opacity="0.25" className="jrs-hub-pulse" />
                    <circle cx="278" cy="24" r="4" fill="#38BDF8" stroke="#071824" strokeWidth="1.5" />
                    <text x="278" y="13" textAnchor="middle" fill="#BAE6FD" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
                      Madrid, ES
                    </text>

                    {/* Hub China */}
                    <circle cx="408" cy="42" r="6.5" fill="#FF4F64" opacity="0.25" className="jrs-hub-pulse" />
                    <circle cx="408" cy="42" r="4" fill="#FF4F64" stroke="#071824" strokeWidth="1.5" />
                    <text x="408" y="61" textAnchor="middle" fill="#FECDD3" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">
                      China, CN
                    </text>

                    {/* Ondas de radar ultrafinas (1px) alrededor de Costa Rica */}
                    <circle cx="248" cy="86" r="18" stroke="#FACC15" strokeWidth="1.1" fill="none" className="jrs-radar-wave" />
                    <circle cx="248" cy="86" r="18" stroke="#FFFFFF" strokeWidth="1" fill="none" className="jrs-radar-wave-delay" />
                  </svg>

                  {/* Escudo blanco oficial JRS Cargo + shimmer + levitación en Costa Rica */}
                  <div
                    className="absolute flex flex-col items-center pointer-events-none"
                    style={{ left: '53.9%', top: '59.7%', transform: 'translate(-50%, -50%)' }}
                  >
                    <div className="jrs-cr-float">
                      <div className="relative w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-[0_8px_22px_rgba(0,0,0,0.45)] ring-1 ring-white/90 overflow-hidden transition-transform duration-300 group-hover/routes:scale-110">
                        <Image
                          src="/logo.png"
                          alt="JRS Cargo Costa Rica"
                          width={30}
                          height={30}
                          className="object-contain relative z-10"
                        />
                        <span
                          aria-hidden="true"
                          className="jrs-cr-shimmer pointer-events-none absolute inset-y-0 w-5 bg-gradient-to-r from-transparent via-amber-200/80 to-transparent z-20"
                        />
                      </div>
                    </div>
                    <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-[#071824]/92 border border-white/20 group-hover/routes:border-[#FACC15]/70 text-[10px] font-bold text-white tracking-wide whitespace-nowrap shadow-md transition-colors duration-300">
                      Costa Rica · CR
                    </span>
                  </div>
                </div>
              </div>

              {/* 3 Tarjetas Glass de Beneficios Interactivas */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="group p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-[#FACC15]/40 transition-all duration-200 hover:-translate-y-0.5">
                  <div className="w-8 h-8 rounded-xl bg-[#FACC15]/15 text-[#FACC15] flex items-center justify-center mb-2">
                    <Package size={15} />
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">
                    {isEn ? 'Live Tracking' : 'Rastreo 24/7'}
                  </p>
                  <p className="text-[10.5px] text-slate-300/80 mt-0.5 leading-snug">
                    {isEn ? 'Photos & timeline' : 'Fotos y avance real'}
                  </p>
                </div>

                <div className="group p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-sky-300/40 transition-all duration-200 hover:-translate-y-0.5">
                  <div className="w-8 h-8 rounded-xl bg-sky-400/15 text-sky-300 flex items-center justify-center mb-2">
                    <Globe size={15} />
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">
                    {isEn ? '3 Global Hubs' : '3 Bodegas'}
                  </p>
                  <p className="text-[10.5px] text-slate-300/80 mt-0.5 leading-snug">
                    Miami · Madrid · China
                  </p>
                </div>

                <div className="group p-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-emerald-300/40 transition-all duration-200 hover:-translate-y-0.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-400/15 text-emerald-300 flex items-center justify-center mb-2">
                    <Bell size={15} />
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">
                    {isEn ? 'Fast Pre-alerts' : 'Prealertas'}
                  </p>
                  <p className="text-[10.5px] text-slate-300/80 mt-0.5 leading-snug">
                    {isEn ? 'Register in 1 click' : 'Aéreas y marítimas'}
                  </p>
                </div>
              </div>
            </div>

            {/* Pie de confianza izquierdo */}
            <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300/85">
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <Plane size={12} className="text-[#FACC15]" />
                  {isEn ? 'Air' : 'Aéreo'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Ship size={12} className="text-sky-300" />
                  {isEn ? 'Maritime' : 'Marítimo'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} className="text-emerald-300" />
                <span>{isEn ? 'Nationwide CR delivery' : 'Entregas en todo Costa Rica'}</span>
              </span>
            </div>
          </section>

          {/* COLUMNA DERECHA (Móvil + Tablet + Escritorio): Formulario de Acceso */}
          <section className="flex-1 flex flex-col justify-between bg-white">
            {/* Barra tricolor sutil superior en móvil */}
            <div className="sm:hidden flex h-1 w-full shrink-0">
              <div className="w-[55%] bg-[#0B2737]" />
              <div className="w-[27%] bg-[#F59E0B]" />
              <div className="w-[18%] bg-[#FF4F64]" />
            </div>

            {/* Header compacto solo tablet (sm..md, cuando la columna izquierda está oculta) */}
            <div className="hidden sm:flex lg:hidden bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#12435E] px-6 py-4 text-white items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
                  <Image src="/logo.png" alt="JRS Cargo" width={30} height={30} className="object-contain" priority />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm tracking-tight leading-none truncate">
                    {isEn ? 'Client Portal' : 'Portal de Clientes'}
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FACC15] mt-1">
                    JRS Cargo Costa Rica
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center rounded-full bg-white/10 p-0.5 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setLanguage('es')}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      language === 'es' ? 'bg-white text-[#0B2737]' : 'text-slate-200'
                    }`}
                  >
                    ES
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                      language === 'en' ? 'bg-white text-[#0B2737]' : 'text-slate-200'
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
            <div className="p-5 sm:p-7 lg:p-9 space-y-5 flex-1 flex flex-col justify-between">
              <div className="space-y-5">
                {/* Barra superior de utilidades (solo escritorio) */}
                <div className="hidden lg:flex items-center justify-between gap-2 pb-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B2737]/[0.06] text-[#0B2737] text-[11px] font-bold">
                    <ShieldCheck size={13} className="text-emerald-600" />
                    <span>{isEn ? 'Secure Client Access' : 'Acceso Seguro de Clientes'}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <div
                      className="flex items-center rounded-full bg-slate-100 p-0.5 border border-slate-200"
                      role="group"
                      aria-label="Language"
                    >
                      <button
                        type="button"
                        onClick={() => setLanguage('es')}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                          language === 'es' ? 'bg-[#0B2737] text-white' : 'text-slate-500 hover:text-[#0B2737]'
                        }`}
                      >
                        ES
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('en')}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                          language === 'en' ? 'bg-[#0B2737] text-white' : 'text-slate-500 hover:text-[#0B2737]'
                        }`}
                      >
                        EN
                      </button>
                    </div>
                    <Link
                      href="/"
                      className="text-xs font-semibold text-slate-500 hover:text-[#0B2737] inline-flex items-center gap-0.5 transition-colors"
                    >
                      <span>{isEn ? 'Home' : 'Inicio'}</span>
                      <ArrowUpRight size={13} />
                    </Link>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B2737] tracking-tight">
                    {isEn ? 'Sign In' : 'Iniciar Sesión'}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-slate-500 mt-1">
                    {isEn
                      ? 'Track your packages, submit pre-alerts, and view your locker addresses.'
                      : 'Consulta tus paquetes, crea prealertas y revisa tus direcciones de casillero.'}
                  </p>
                </div>

                <form onSubmit={handleSubmit} autoComplete="on" className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="portal-email"
                      className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block"
                    >
                      {isEn ? 'Email address' : 'Correo electrónico'}
                    </label>
                    <div className="relative group">
                      <Mail
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#12435E] transition-colors"
                      />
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
                        className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-2xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="portal-pass"
                        className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                      >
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
                      <Lock
                        size={16}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#12435E] transition-colors"
                      />
                      <input
                        id="portal-pass"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-12 pl-10 pr-12 bg-slate-50 border border-slate-200 rounded-2xl text-base sm:text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-all"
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
                      className="w-4 h-4 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E] accent-[#0B2737]"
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
                    className="group relative overflow-hidden w-full h-12 rounded-2xl bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#0B2737] text-white font-bold text-sm shadow-lg shadow-[#0B2737]/20 hover:shadow-xl hover:-translate-y-[1px] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin text-[#FACC15]" />
                        <span>{isEn ? 'Signing in...' : 'Ingresando...'}</span>
                      </>
                    ) : (
                      <>
                        <span>{isEn ? 'Sign in to my Portal' : 'Ingresar a mi Portal'}</span>
                        <ArrowRight
                          size={16}
                          className="text-[#FACC15] transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </>
                    )}
                  </button>
                </form>

                {/* Botón inteligente para instalar como App en iPhone y Android */}
                <PortalPwaInstall variant="login" />

                {/* Acciones secundarias compactas en 2 columnas también en iPhone */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/portal/registro"
                    className="group p-3 rounded-2xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/90 transition-all active:scale-[0.98] flex flex-col justify-between gap-1"
                  >
                    <span className="text-[11px] font-semibold text-slate-500">
                      {isEn ? 'New here?' : '¿Nuevo en JRS?'}
                    </span>
                    <span className="text-xs font-extrabold text-[#0B2737] inline-flex items-center justify-between gap-1">
                      <span>{isEn ? 'Create account' : 'Crear cuenta'}</span>
                      <ArrowRight
                        size={13}
                        className="text-[#F59E0B] transition-transform group-hover:translate-x-0.5"
                      />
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
                      <ArrowRight
                        size={13}
                        className="text-amber-600 transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </Link>
                </div>
              </div>

              <div className="pt-3.5 mt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                  <ShieldCheck size={13} className="text-emerald-500" />
                  {isEn ? 'SSL Secure' : 'Conexión segura SSL'}
                </span>
                <span>&copy; {new Date().getFullYear()} JRS Cargo</span>
              </div>
            </div>
          </section>
        </div>
        </div>
        </div>
      </div>
    </div>
  );
}
