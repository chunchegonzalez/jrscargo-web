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
  Plane,
  Ship,
  MapPin,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useChristmasSeason } from '@/lib/holiday';
import { SantaHatSvg } from '@/components/ui/ChristmasDecor';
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
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#061521] via-[#0B2737] to-[#10384F] sm:bg-none sm:bg-[#F2F6FA] flex flex-col lg:items-center lg:justify-center sm:p-5 lg:p-8 relative overflow-hidden">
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
        @keyframes jrsBgDrift {
          0% { transform: scale(1.03) translate3d(-0.9%, -0.4%, 0); }
          50% { transform: scale(1.08) translate3d(0.9%, 0.4%, 0); }
          100% { transform: scale(1.05) translate3d(-0.4%, 0.7%, 0); }
        }
        @keyframes jrsSkyPlane {
          0% { transform: translate3d(-60px, 24px, 0) rotate(-14deg); opacity: 0; }
          12% { opacity: 0.75; }
          85% { opacity: 0.75; }
          100% { transform: translate3d(420px, -110px, 0) rotate(-14deg); opacity: 0; }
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
        .jrs-bg-drift {
          will-change: transform;
          animation: jrsBgDrift 30s ease-in-out infinite alternate;
        }
        .jrs-sky-plane {
          will-change: transform, opacity;
          animation: jrsSkyPlane 14s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-login-route,
          .jrs-login-route-slow,
          .jrs-sheet-in,
          .jrs-hero-in,
          .jrs-hub-pulse,
          .jrs-paper-plane,
          .jrs-bg-drift,
          .jrs-sky-plane {
            animation: none;
          }
        }
      `}</style>

      {/* Fondo Corporativo Claro Vivo (solo tablet / escritorio; móvil conserva cabecera navy limpia) */}
      <div aria-hidden="true" className="hidden sm:block pointer-events-none absolute inset-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/portal-login-bg.jpg"
          alt=""
          className="jrs-bg-drift w-full h-full object-cover object-center"
        />
        {/* Velo perlado muy sutil para suavizar el contraste detrás de la tarjeta */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-[#0B2737]/15" />

        {/* Capa SVG dinámica 60fps: rutas luminosas animadas + pulsos + avión cruzando el cielo */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
        >
          {/* Arcos luminosos convergiendo hacia América Central / Costa Rica */}
          <path
            d="M 540 370 Q 740 240 960 420"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
            className="jrs-login-route"
          />
          <path
            d="M 1320 220 Q 1120 260 960 420"
            fill="none"
            stroke="#FF4F64"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.65"
            className="jrs-login-route-slow"
          />
          <path
            d="M 650 580 Q 810 470 960 420"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.55"
            className="jrs-login-route"
          />

          {/* Pulsos dorados en nodos del globo */}
          <circle cx="960" cy="420" r="14" fill="#F59E0B" opacity="0.28" className="jrs-hub-pulse" />
          <circle cx="960" cy="420" r="5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="860" cy="215" r="9" fill="#F59E0B" opacity="0.24" className="jrs-hub-pulse" />
          <circle cx="1320" cy="220" r="9" fill="#FF4F64" opacity="0.24" className="jrs-hub-pulse" />

          {/* Avión sutil con estela cruzando el cielo superior izquierdo */}
          <g className="jrs-sky-plane" transform="translate(260, 210)">
            <line x1="-70" y1="8" x2="-6" y2="2" stroke="url(#skyTrail)" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 0 0 L 18 -4 L 8 4 L 11 10 L 5 5 L -4 6 Z" fill="#0B2737" opacity="0.55" />
          </g>
          <defs>
            <linearGradient id="skyTrail" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.85" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Destellos sutiles en móvil */}
      <div
        aria-hidden="true"
        className="sm:hidden pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="sm:hidden pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(245,158,11,0) 70%)',
        }}
      />

      {/* Cabecera tipo App en Móvil (fuera de la tarjeta blanca para sensación nativa + safe-area) */}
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

      {/* Contenedor Principal: Bottom Sheet en móvil / Split-Screen Logístico Premium en escritorio */}
      <div className="jrs-sheet-in relative z-10 w-full sm:max-w-[460px] lg:max-w-[1040px] sm:mx-auto flex-1 sm:flex-none rounded-t-[2rem] sm:rounded-[2rem] bg-white shadow-[0_-12px_40px_rgba(0,0,0,0.35)] sm:shadow-[0_28px_80px_-20px_rgba(11,39,55,0.32)] border-t sm:border border-slate-200/80 overflow-hidden flex flex-col">
        {/* Barra tricolor corporativa superior (tablet / escritorio) */}
        <div className="hidden sm:flex h-1 w-full shrink-0">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#FF4F64]" />
        </div>

        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[1.12fr_1fr]">
          {/* COLUMNA IZQUIERDA (Solo Escritorio): Panel Hero Logístico Dinámico */}
          <section className="hidden lg:flex flex-col justify-between p-9 bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#113C54] text-white relative overflow-hidden">
            {/* Brillos sutiles internos */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(250,204,21,0.16) 0%, rgba(250,204,21,0) 70%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 w-80 h-80 rounded-full"
              style={{
                background: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(56,189,248,0) 70%)',
              }}
            />

            {/* Marca */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <Link href="/" className="flex items-center gap-3 group">
                <div className="relative w-12 h-12 rounded-2xl bg-white p-1.5 flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform">
                  {isChristmas && (
                    <SantaHatSvg className="pointer-events-none absolute -top-2.5 -left-2 w-6 h-6 -rotate-[18deg]" />
                  )}
                  <Image src="/logo.png" alt="JRS Cargo" width={36} height={36} className="object-contain" priority />
                </div>
                <div>
                  <p className="font-extrabold text-base tracking-tight leading-none">JRS CARGO</p>
                  <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#FACC15] mt-1">
                    {isEn ? 'Client Portal · Costa Rica' : 'Portal de Clientes · Costa Rica'}
                  </p>
                </div>
              </Link>
            </div>

            {/* Titular + Mapa animado de rutas internacionales hacia Costa Rica */}
            <div className="relative z-10 space-y-5 my-6">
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
              <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-4 backdrop-blur-sm relative overflow-hidden">
                <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-300 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Plane size={12} className="text-[#FACC15]" />
                    <span>{isEn ? 'Active Cargo Corridors' : 'Rutas Activas hacia CR'}</span>
                  </span>
                  <span className="text-[#FACC15]">USA · ES · CN → CR</span>
                </div>

                <svg
                  viewBox="0 0 460 132"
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

                  {/* Destino Costa Rica con el logo oficial JRS Cargo (círculo fijo + flecha volando como avión de papel) */}
                  <circle cx="248" cy="86" r="19" fill="#FACC15" opacity="0.16" className="jrs-hub-pulse" />
                  <circle cx="248" cy="86" r="15.5" fill="#0B2737" stroke="#FACC15" strokeWidth="1.8" />
                  <circle cx="249.5" cy="86" r="8.2" fill="#FF4F64" />
                  <g className="jrs-paper-plane">
                    <path d="M 237 90.5 L 259.5 78.5 L 249.5 88.2 L 237 90.5 Z" fill="#FFFFFF" />
                    <path d="M 259.5 78.5 L 252 95 L 249.5 88.2 L 259.5 78.5 Z" fill="#FBC547" />
                  </g>

                  <rect x="200" y="108" width="96" height="20" rx="10" fill="#0B2737" fillOpacity="0.85" stroke="#FACC15" strokeOpacity="0.55" />
                  <text x="248" y="121.5" textAnchor="middle" fill="#FEF9C3" fontSize="10.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                    Costa Rica · CR
                  </text>
                </svg>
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
            {/* Indicador táctil sutil solo móvil */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <span className="w-10 h-1 rounded-full bg-slate-200" />
            </div>

            {/* Header compacto solo tablet (sm..md, cuando la columna izquierda está oculta) */}
            <div className="hidden sm:flex lg:hidden bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#12435E] px-6 py-4 text-white items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
                  {isChristmas && (
                    <SantaHatSvg className="pointer-events-none absolute -top-2.5 -left-2 w-6 h-6 -rotate-[18deg]" />
                  )}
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
          </section>
        </div>
      </div>
    </div>
  );
}
