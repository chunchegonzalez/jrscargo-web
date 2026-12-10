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
    <div className="min-h-[100dvh] bg-[#F5F7FA] text-slate-900 flex overflow-x-hidden">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 max-w-[82vw] h-[100dvh] bg-[#0B2737] text-white flex flex-col z-50 transform transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <Link href="/portal" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
              <Image src="/logo.png" alt="JRS Cargo" width={26} height={26} className="object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <p className="font-bold text-sm leading-none tracking-tight">JRS CARGO</p>
                {client && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider leading-none ${
                      isAdmin
                        ? 'bg-[#F59E0B] text-[#0B2737]'
                        : 'bg-white/15 text-slate-200'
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
            className="lg:hidden p-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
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
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                      active
                        ? 'bg-white/[0.12] text-white border-l-2 border-[#F59E0B]'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon size={16} className={active ? 'text-[#FACC15]' : 'text-slate-400'} />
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
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                      active
                        ? 'bg-white/[0.12] text-white border-l-2 border-[#F59E0B]'
                        : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon size={16} className={active ? 'text-[#FACC15]' : 'text-slate-400'} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {client?.clientId && (
                <Link
                  href="/portal/estado-cuenta"
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                    pathname.startsWith('/portal/estado-cuenta')
                      ? 'bg-white/[0.12] text-white border-l-2 border-[#F59E0B]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <FileText
                    size={16}
                    className={pathname.startsWith('/portal/estado-cuenta') ? 'text-[#FACC15]' : 'text-slate-400'}
                  />
                  <span>{isEn ? 'My Account Statement' : 'Mi estado de cuenta'}</span>
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          {!isAdmin && (
            <a
              href="https://wa.me/50672601238?text=Hola%20JRS%20Cargo%2C%20necesito%20ayuda%20en%20el%20portal%20de%20clientes."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:bg-white/[0.06] transition-colors"
            >
              <MessageCircle size={15} />
              <span>{isEn ? 'WhatsApp Support' : 'Soporte WhatsApp'}</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <LogOut size={15} />
            <span>{isEn ? 'Sign Out' : 'Cerrar Sesión'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col min-h-[100dvh]">
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-30">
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
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          <PortalSessionProvider client={client} setClient={setClient} loadingSession={loadingSession}>
            {children}
          </PortalSessionProvider>
        </main>
      </div>
    </div>
  );
}
