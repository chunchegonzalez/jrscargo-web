'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Package,
  MapPin,
  Bell,
  Building2,
  User,
  FileText,
  LogOut,
  Menu,
  X,
  MessageCircle,
  Plane,
  Users,
  ShieldCheck,
  Mail,
  Settings,
} from 'lucide-react';
import { CLIENT_IDLE_TIMEOUT_MS, isPortalAdminSession } from '@/lib/portal-auth';
import { useLanguage } from '@/context/LanguageContext';
import {
  PORTAL_SESSION_CACHE_KEY,
  PortalClientSessionInfo,
  PortalSessionProvider,
} from '@/context/PortalSessionContext';
import { invalidatePortalClientCache } from '@/lib/portal-client-cache';
import { useChristmasSeason } from '@/lib/holiday';
import { SantaHatSvg } from '@/components/ui/ChristmasDecor';
import PortalPwaInstall from '@/components/portal/PortalPwaInstall';

const SIDEBAR_FLAKES = [
  { left: 10, size: 3, dur: 9, delay: -1 },
  { left: 24, size: 4, dur: 11, delay: -4 },
  { left: 38, size: 2.5, dur: 8.5, delay: -2.5 },
  { left: 52, size: 3.5, dur: 12, delay: -6 },
  { left: 66, size: 2.5, dur: 9.5, delay: -3.2 },
  { left: 80, size: 4, dur: 10.5, delay: -5.5 },
  { left: 90, size: 3, dur: 8.8, delay: -1.8 },
  { left: 16, size: 2.5, dur: 13, delay: -7.5 },
  { left: 45, size: 3, dur: 10, delay: -8.2 },
  { left: 74, size: 3.5, dur: 11.5, delay: -0.7 },
];

const SIDEBAR_BULBS = [
  { x: 24, y: 11, color: '#EF4444', phase: 0 },
  { x: 60, y: 15, color: '#FBBF24', phase: 1 },
  { x: 96, y: 13, color: '#22C55E', phase: 2 },
  { x: 132, y: 10, color: '#38BDF8', phase: 3 },
  { x: 168, y: 14, color: '#A855F7', phase: 0 },
  { x: 204, y: 15, color: '#F97316', phase: 1 },
  { x: 236, y: 11, color: '#EF4444', phase: 2 },
];

type PortalClient = {
  clientId: string;
  email: string;
  name: string;
  lockerCode: string;
  role?: 'client' | 'admin';
};

const PUBLIC_PATHS = ['/portal/login', '/portal/registro', '/portal/activar', '/portal/recuperar', '/portal/restablecer'];

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const isEn = language === 'en';
  const isChristmas = useChristmasSeason();
  const isPublicPage = PUBLIC_PATHS.some(p => pathname === p || pathname.startsWith(p + '/'));

  const [client, setClient] = useState<PortalClient | null>(null);
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [greetingHour, setGreetingHour] = useState<number>(10);

  useEffect(() => {
    if (isPublicPage) {
      setLoadingSession(false);
      return;
    }
    try {
      const cached = sessionStorage.getItem(PORTAL_SESSION_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as PortalClientSessionInfo;
        if (parsed?.clientId && parsed?.email) {
          setClient(parsed);
          setLoadingSession(false);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [isPublicPage]);

  useEffect(() => {
    const computeHour = () => {
      try {
        const hourStr = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/Costa_Rica',
          hour: '2-digit',
          hour12: false,
        }).format(new Date());
        return parseInt(hourStr, 10);
      } catch {
        return new Date().getHours();
      }
    };
    setGreetingHour(computeHour());
    const id = setInterval(() => setGreetingHour(computeHour()), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const greeting =
    greetingHour >= 5 && greetingHour < 12
      ? isEn
        ? 'Good morning'
        : 'Buenos días'
      : greetingHour >= 12 && greetingHour < 18
      ? isEn
        ? 'Good afternoon'
        : 'Buenas tardes'
      : isEn
      ? 'Good evening'
      : 'Buenas noches';

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Sincronizar el título de la pestaña del navegador con la sección activa del portal
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const isAdm = isPortalAdminSession(client);
    let section = '';

    if (pathname === '/portal' || pathname === '/portal/') {
      section = isAdm
        ? isEn
          ? 'Overview & Stats'
          : 'Resumen y Estadísticas'
        : isEn
        ? 'Home'
        : 'Inicio';
    } else if (pathname.startsWith('/portal/paquetes')) {
      section = isEn ? 'My Packages' : 'Mis paquetes';
    } else if (pathname.startsWith('/portal/rastreo')) {
      section = isEn ? 'Tracking' : 'Rastreo';
    } else if (pathname.startsWith('/portal/prealertas')) {
      section = isAdm
        ? isEn
          ? 'Client Pre-alerts'
          : 'Prealertas de Clientes'
        : isEn
        ? 'Pre-alerts'
        : 'Prealertas';
    } else if (pathname.startsWith('/portal/direcciones')) {
      section = isEn ? 'My Addresses' : 'Mis direcciones';
    } else if (pathname.startsWith('/portal/perfil')) {
      section = isEn ? 'My Profile' : 'Mi perfil';
    } else if (pathname.startsWith('/portal/estado-cuenta')) {
      section = isEn ? 'My Account Statement' : 'Mi estado de cuenta';
    } else if (pathname.startsWith('/portal/transito')) {
      section = isEn ? 'In Transit (Air / Ocean)' : 'Tránsito (Aéreo / Marítimo)';
    } else if (pathname.startsWith('/portal/clientes')) {
      section = isEn ? 'Clients & Requests' : 'Clientes y Solicitudes';
    } else if (pathname.startsWith('/portal/notificaciones')) {
      section = isEn ? 'Emails & Alerts' : 'Correos y Alertas';
    } else if (pathname.startsWith('/portal/ajustes')) {
      section = isEn ? 'Settings & Activity' : 'Ajustes y Notificaciones';
    } else if (pathname.startsWith('/portal/login')) {
      section = isEn ? 'Sign In' : 'Iniciar Sesión';
    } else if (pathname.startsWith('/portal/registro')) {
      section = isEn ? 'Create Account' : 'Crear Cuenta';
    } else if (pathname.startsWith('/portal/activar')) {
      section = isEn ? 'Activate Account' : 'Activar Cuenta';
    } else if (pathname.startsWith('/portal/recuperar')) {
      section = isEn ? 'Recover Password' : 'Recuperar Contraseña';
    } else if (pathname.startsWith('/portal/restablecer')) {
      section = isEn ? 'Reset Password' : 'Restablecer Contraseña';
    }

    document.title = section ? `JRS CARGO CR - ${section}` : 'JRS CARGO CR';
  }, [pathname, client, isEn]);

  useEffect(() => {
    if (isPublicPage) return;

    const LAST_KEY = 'jrs_portal_last_activity';
    const HEARTBEAT_MS = 5 * 60 * 1000;
    let lastHeartbeat = Date.now();
    let recentActivity = false;
    let loggingOut = false;

    const getLast = () => {
      try {
        const v = Number(localStorage.getItem(LAST_KEY));
        if (v && !Number.isNaN(v)) return v;
      } catch {
        // ignore
      }
      return Date.now();
    };

    try {
      if (!localStorage.getItem(LAST_KEY)) {
        localStorage.setItem(LAST_KEY, String(Date.now()));
      }
    } catch {
      // ignore
    }

    const forceInactive = async () => {
      if (loggingOut) return;
      loggingOut = true;
      try {
        localStorage.removeItem(LAST_KEY);
        await fetch('/api/portal/auth/logout', { method: 'POST' });
      } catch {
        // ignore
      }
      window.location.href = '/portal/login?inactive=1';
    };

    const checkSession = async () => {
      if (Date.now() - getLast() >= CLIENT_IDLE_TIMEOUT_MS) {
        await forceInactive();
        return;
      }
      try {
        const res = await fetch('/api/portal/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated && data.client) {
            setClient(data.client);
            try {
              sessionStorage.setItem(PORTAL_SESSION_CACHE_KEY, JSON.stringify(data.client));
            } catch {
              // ignore
            }
          } else {
            try {
              sessionStorage.removeItem(PORTAL_SESSION_CACHE_KEY);
            } catch {
              // ignore
            }
            window.location.href = '/portal/login?inactive=1';
          }
        } else if (res.status === 401) {
          try {
            sessionStorage.removeItem(PORTAL_SESSION_CACHE_KEY);
          } catch {
            // ignore
          }
          window.location.href = '/portal/login?inactive=1';
        }
      } catch {
        // ignore network glitch
      } finally {
        setLoadingSession(false);
      }
    };

    const checkIdle = async () => {
      const now = Date.now();
      if (now - getLast() >= CLIENT_IDLE_TIMEOUT_MS) {
        await forceInactive();
        return;
      }
      if (recentActivity && now - lastHeartbeat >= HEARTBEAT_MS) {
        recentActivity = false;
        lastHeartbeat = now;
        try {
          const res = await fetch('/api/portal/auth/me', { method: 'POST', cache: 'no-store' });
          if (res.status === 401) window.location.href = '/portal/login?inactive=1';
        } catch {
          // ignore
        }
      }
    };

    let lastWrite = 0;
    const onAct = () => {
      const now = Date.now();
      recentActivity = true;
      if (now - lastWrite >= 15000) {
        lastWrite = now;
        try {
          localStorage.setItem(LAST_KEY, String(now));
        } catch {
          // ignore
        }
      }
    };

    const events: Array<keyof WindowEventMap> = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach(ev => window.addEventListener(ev, onAct, { passive: true }));

    checkSession();
    const t1 = setInterval(checkSession, 2 * 60 * 1000);
    const t2 = setInterval(checkIdle, 30 * 1000);

    return () => {
      clearInterval(t1);
      clearInterval(t2);
      events.forEach(ev => window.removeEventListener(ev, onAct));
    };
  }, [isPublicPage]);

  const handleLogout = async () => {
    invalidatePortalClientCache();
    try {
      localStorage.removeItem('jrs_portal_last_activity');
      sessionStorage.removeItem(PORTAL_SESSION_CACHE_KEY);
    } catch {
      // ignore
    }
    await fetch('/api/portal/auth/logout', { method: 'POST' });
    router.push('/portal/login');
    router.refresh();
  };

  const isAdmin = isPortalAdminSession(client);

  // Revisión automática en segundo plano para enviar alertas pendientes apenas se detecten
  useEffect(() => {
    if (isPublicPage || !isAdmin) return;
    const triggerAutoNotifications = () => {
      fetch('/api/cron/portal-notifications', { method: 'POST' }).catch(() => {});
    };
    const initialTimer = setTimeout(triggerAutoNotifications, 4000);
    const periodicTimer = setInterval(triggerAutoNotifications, 10 * 60 * 1000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(periodicTimer);
    };
  }, [isPublicPage, isAdmin]);

  if (isPublicPage) {
    return (
      <PortalSessionProvider client={client} setClient={setClient} loadingSession={loadingSession}>
        {children}
      </PortalSessionProvider>
    );
  }

  const clientNavItems = [
    { href: '/portal', label: isEn ? 'Home' : 'Inicio', icon: Home, exact: true },
    { href: '/portal/paquetes', label: isEn ? 'My Packages' : 'Mis paquetes', icon: Package, exact: false },
    { href: '/portal/rastreo', label: isEn ? 'Tracking' : 'Rastreo', icon: MapPin, exact: false },
    { href: '/portal/prealertas', label: isEn ? 'Pre-alerts' : 'Prealertas', icon: Bell, exact: false },
    { href: '/portal/direcciones', label: isEn ? 'My Addresses' : 'Mis direcciones', icon: Building2, exact: false },
    { href: '/portal/perfil', label: isEn ? 'My Profile' : 'Mi perfil', icon: User, exact: false },
  ];

  const adminNavItems = [
    { href: '/portal', label: isEn ? 'Overview & Stats' : 'Resumen y Estadísticas', icon: Home, exact: true },
    { href: '/portal/transito', label: isEn ? 'In Transit (Air / Ocean)' : 'Tránsito (Aéreo / Marítimo)', icon: Plane, exact: false },
    { href: '/portal/prealertas', label: isEn ? 'Client Pre-alerts' : 'Prealertas de Clientes', icon: Bell, exact: false },
    { href: '/portal/clientes', label: isEn ? 'Clients & Requests' : 'Clientes y Solicitudes', icon: Users, exact: false },
    { href: '/portal/notificaciones', label: isEn ? 'Emails & Alerts' : 'Correos y Alertas', icon: Mail, exact: false },
    { href: '/portal/ajustes', label: isEn ? 'Settings & Alerts' : 'Ajustes y Notificaciones', icon: Settings, exact: false },
  ];

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-50 via-[#F4F8FB] to-[#EAF2FA] text-slate-900 flex overflow-x-hidden">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#071B27]/50 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Glass Flotante (Azul JRS Cargo, 60fps sin lag) */}
      <aside
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
        className={`fixed inset-y-0 left-0 lg:top-3 lg:bottom-3 lg:left-3 w-64 max-w-[82vw] h-[100dvh] lg:h-[calc(100dvh-1.5rem)] lg:rounded-3xl bg-gradient-to-b from-[#0B2737] via-[#0E3247] to-[#081D29] text-white flex flex-col z-50 border-r lg:border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_20px_45px_-12px_rgba(11,39,55,0.55)] overflow-hidden transform transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Destellos ambientales suaves para profundidad glass */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-16 w-56 h-56 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-16 w-60 h-60 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(250,204,21,0.16) 0%, rgba(250,204,21,0) 70%)',
          }}
        />

        {/* Efecto navideño sutil en la barra lateral (solo temporada navideña) */}
        {isChristmas && (
          <>
            <style jsx global>{`
              @keyframes jrsSideSnow {
                0% { transform: translate3d(0, -10px, 0); opacity: 0; }
                12% { opacity: 0.45; }
                88% { opacity: 0.35; }
                100% { transform: translate3d(8px, 100vh, 0); opacity: 0; }
              }
              @keyframes jrsSideBulb {
                0%, 100% { opacity: 1; }
                35% { opacity: 0.25; }
                60% { opacity: 1; }
              }
              .jrs-side-flake {
                position: absolute;
                top: 0;
                border-radius: 9999px;
                background: rgba(255, 255, 255, 0.85);
                pointer-events: none;
                will-change: transform;
                animation: jrsSideSnow 10s linear infinite;
              }
              .jrs-side-bulb-0 { animation: jrsSideBulb 1.8s ease-in-out 0s infinite; }
              .jrs-side-bulb-1 { animation: jrsSideBulb 1.8s ease-in-out 0.45s infinite; }
              .jrs-side-bulb-2 { animation: jrsSideBulb 1.8s ease-in-out 0.9s infinite; }
              .jrs-side-bulb-3 { animation: jrsSideBulb 1.8s ease-in-out 1.35s infinite; }
              @media (prefers-reduced-motion: reduce) {
                .jrs-side-flake, .jrs-side-bulb-0, .jrs-side-bulb-1, .jrs-side-bulb-2, .jrs-side-bulb-3 {
                  animation: none;
                }
              }
            `}</style>
            {/* Mini guirnalda de luces en el borde superior */}
            <svg
              viewBox="0 0 256 26"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 w-full h-6 z-20"
            >
              <path
                d="M0 3 Q64 18 128 7 Q192 18 256 3"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.2"
                fill="none"
              />
              {SIDEBAR_BULBS.map((b, idx) => (
                <g key={idx}>
                  <g className={`jrs-side-bulb-${b.phase}`}>
                    <circle cx={b.x} cy={b.y + 3} r="6.5" fill={b.color} fillOpacity="0.28" />
                    <ellipse cx={b.x} cy={b.y + 3} rx="2.4" ry="3.4" fill={b.color} />
                  </g>
                  <rect x={b.x - 1.2} y={b.y - 1.4} width="2.4" height="2.2" rx="0.6" fill="#94A3B8" />
                </g>
              ))}
            </svg>
            {/* Copos sutiles cayendo */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[5]">
              {SIDEBAR_FLAKES.map((f, idx) => (
                <span
                  key={idx}
                  className="jrs-side-flake"
                  style={{
                    left: `${f.left}%`,
                    width: `${f.size}px`,
                    height: `${f.size}px`,
                    animationDuration: `${f.dur}s`,
                    animationDelay: `${f.delay}s`,
                  }}
                />
              ))}
            </div>
          </>
        )}

        <div className="relative z-10 h-16 px-4 border-b border-white/10 bg-white/[0.03] flex items-center justify-between shrink-0">
          <Link href="/portal" className="flex items-center gap-2.5 group">
            <div className="relative w-9 h-9 rounded-xl bg-white/95 shadow-md ring-1 ring-white/40 p-1.5 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              {isChristmas && (
                <SantaHatSvg
                  className="pointer-events-none absolute -top-2.5 -left-2 w-6 h-6 -rotate-[18deg] drop-shadow-sm"
                />
              )}
              <Image src="/logo.png" alt="JRS Cargo" width={26} height={26} className="object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="font-bold text-sm leading-none tracking-tight text-white">JRS CARGO</p>
                {client && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider leading-none border ${
                      isAdmin
                        ? 'bg-[#F59E0B]/90 text-[#0B2737] border-[#FACC15]/50'
                        : 'bg-white/10 text-sky-100 border-white/15 backdrop-blur-md'
                    }`}
                  >
                    {isAdmin ? 'Admin' : isEn ? 'Client' : 'Cliente'}
                  </span>
                )}
              </div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#FACC15] mt-1">
                {isAdmin
                  ? isEn
                    ? 'Admin Portal'
                    : 'Portal Administrativo'
                  : isEn
                  ? 'Client Portal'
                  : 'Portal Clientes'}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
          {isAdmin ? (
            <>
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FACC15]/85">
                Administración Portal
              </p>
              {adminNavItems.map(item => {
                const Icon = item.icon;
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 transition-colors duration-150 ${
                      active
                        ? 'bg-white/[0.14] text-white border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                        : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
                    )}
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                        active
                          ? 'bg-[#FACC15]/20 text-[#FACC15] shadow-inner'
                          : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                      }`}
                    >
                      <Icon size={15} />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </>
          ) : (
            <>
              {clientNavItems.map(item => {
                const Icon = item.icon;
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 transition-colors duration-150 ${
                      active
                        ? 'bg-white/[0.14] text-white border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                        : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
                    )}
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                        active
                          ? 'bg-[#FACC15]/20 text-[#FACC15] shadow-inner'
                          : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                      }`}
                    >
                      <Icon size={15} />
                    </span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {client?.clientId && (
                <Link
                  href="/portal/estado-cuenta"
                  className={`group relative flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 transition-colors duration-150 ${
                    pathname.startsWith('/portal/estado-cuenta')
                      ? 'bg-white/[0.14] text-white border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                      : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10'
                  }`}
                >
                  {pathname.startsWith('/portal/estado-cuenta') && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
                  )}
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                      pathname.startsWith('/portal/estado-cuenta')
                        ? 'bg-[#FACC15]/20 text-[#FACC15] shadow-inner'
                        : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                    }`}
                  >
                    <FileText size={15} />
                  </span>
                  <span>{isEn ? 'My Account Statement' : 'Mi estado de cuenta'}</span>
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="relative z-10 p-3 border-t border-white/10 bg-white/[0.03] space-y-1.5">
          <PortalPwaInstall variant="sidebar" />
          {!isAdmin && (
            <a
              href="https://wa.me/50672601238?text=Hola%20JRS%20Cargo%2C%20necesito%20ayuda%20en%20el%20portal%20de%20clientes."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-200 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/20 transition-all duration-200 active:scale-[0.98]"
            >
              <MessageCircle size={15} className="text-emerald-300" />
              <span>{isEn ? 'WhatsApp Support' : 'Soporte WhatsApp'}</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-200 bg-white/[0.04] hover:bg-red-500/20 border border-white/10 hover:border-red-400/30 transition-all duration-200 active:scale-[0.98] cursor-pointer"
          >
            <LogOut size={15} className="text-red-300" />
            <span>{isEn ? 'Sign Out' : 'Cerrar Sesión'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-[17.25rem] min-w-0 flex flex-col min-h-[100dvh]">
        <header
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
          className="bg-white/85 backdrop-blur-xl border-b border-slate-200/70 px-3.5 sm:px-6 sticky top-0 z-30"
        >
          <div className="h-16 w-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              aria-label="Abrir menú"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-[11px] sm:text-xs font-semibold text-slate-400 leading-none">
                  {isAdmin
                    ? isEn
                      ? 'Admin Portal'
                      : 'Portal Administrativo'
                    : isEn
                    ? 'Client Portal'
                    : 'Portal de Clientes'}
                </p>
                {client && (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold uppercase tracking-wider leading-none ${
                      isAdmin
                        ? 'bg-[#0B2737] text-[#FACC15]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isAdmin && <ShieldCheck size={10} />}
                    {isAdmin
                      ? isEn
                        ? 'Administrator'
                        : 'Administrador'
                      : isEn
                      ? 'Client'
                      : 'Cliente'}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#0B2737] mt-0.5 truncate">
                {client?.name
                  ? `${greeting}, ${client.name.trim().split(/\s+/).slice(0, 2).join(' ')}`
                  : 'JRS Cargo'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Selector de idioma ES / EN sincronizado con jrscargocr.com */}
            <div className="inline-flex items-center bg-slate-100 rounded-full p-0.5 border border-slate-200 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLanguage('es')}
                className={`px-2 py-1 rounded-full transition-colors cursor-pointer ${
                  language === 'es' ? 'bg-white text-[#0B2737] shadow-sm' : 'text-slate-500 hover:text-[#0B2737]'
                }`}
                title="Español"
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-1 rounded-full transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0B2737] shadow-sm' : 'text-slate-500 hover:text-[#0B2737]'
                }`}
                title="English"
              >
                EN
              </button>
            </div>

            {isAdmin ? (
              <Link
                href="/portal/clientes"
                className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Users size={13} className="text-[#FACC15]" />
                <span className="hidden sm:inline">{isEn ? 'Clients & Requests' : 'Clientes y Solicitudes'}</span>
                <span className="sm:hidden">{isEn ? 'Clients' : 'Clientes'}</span>
              </Link>
            ) : (
              <Link
                href="/portal/prealertas"
                className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Bell size={13} className="text-[#FACC15]" />
                <span className="hidden sm:inline">{isEn ? 'New Pre-alert' : 'Nueva prealerta'}</span>
                <span className="sm:hidden">{isEn ? 'Pre-alert' : 'Prealertar'}</span>
              </Link>
            )}
          </div>
          </div>
        </header>

        <main className="flex-1 w-full px-4 sm:px-6 py-4 sm:py-5 pb-24 lg:pb-6">
          <PortalSessionProvider client={client} setClient={setClient} loadingSession={loadingSession}>
            {children}
          </PortalSessionProvider>
        </main>

        {/* Barra de navegación inferior estilo App nativa (solo celular / tablet) */}
        <nav
          aria-label="Navegación rápida móvil"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(11,39,55,0.08)]"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
            {(isAdmin
              ? [
                  { href: '/portal', label: isEn ? 'Home' : 'Inicio', icon: Home, exact: true },
                  { href: '/portal/transito', label: isEn ? 'Transit' : 'Tránsito', icon: Plane, exact: false },
                  { href: '/portal/prealertas', label: isEn ? 'Alerts' : 'Prealertas', icon: Bell, exact: false },
                  { href: '/portal/clientes', label: isEn ? 'Clients' : 'Clientes', icon: Users, exact: false },
                ]
              : [
                  { href: '/portal', label: isEn ? 'Home' : 'Inicio', icon: Home, exact: true },
                  { href: '/portal/paquetes', label: isEn ? 'Packages' : 'Paquetes', icon: Package, exact: false },
                  { href: '/portal/rastreo', label: isEn ? 'Track' : 'Rastreo', icon: MapPin, exact: false },
                  { href: '/portal/prealertas', label: isEn ? 'Pre-alert' : 'Prealertas', icon: Bell, exact: false },
                ]
            ).map(item => {
              const Icon = item.icon;
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                    active ? 'text-[#0B2737]' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <span
                    className={`w-9 h-7 rounded-xl flex items-center justify-center transition-colors ${
                      active ? 'bg-[#0B2737] text-[#FACC15]' : 'text-current'
                    }`}
                  >
                    <Icon size={17} />
                  </span>
                  <span className="truncate max-w-[64px]">{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-400 hover:text-[#0B2737] transition-colors cursor-pointer"
            >
              <span className="w-9 h-7 rounded-xl flex items-center justify-center">
                <Menu size={17} />
              </span>
              <span>{isEn ? 'More' : 'Más'}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
