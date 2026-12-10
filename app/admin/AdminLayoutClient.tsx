'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { LogOut, Settings, Menu, X, ChevronDown, ChevronRight, Briefcase, Calculator, Building2, Home, ShieldCheck, Package, Users, Bell, FileSpreadsheet, MapPin, Ship, Plane, Link2 } from 'lucide-react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { ModalProvider } from '../components/ModalProvider';
import GlobalSearch from '../components/GlobalSearch';
import { useChristmasSeason } from '@/lib/holiday';
import { SantaHatSvg } from '@/components/ui/ChristmasDecor';
import {
  canAccessAdminPath,
  getRoleDisplayName,
  isAccountingUser,
  isAdminOrPro,
  isFullAccessUser,
  isMasterUser,
  SESSION_IDLE_TIMEOUT_MS,
} from '@/lib/auth';

function getAdminPageTitle(pathname: string): string {
  if (!pathname) return 'Panel de JRS';
  if (pathname === '/admin') return 'Vista General | Panel de JRS';
  if (pathname.startsWith('/admin/bodega/comparar-cargos')) return 'Comparación de Cargos | Panel de JRS';
  if (pathname.startsWith('/admin/bodega/masivo')) return 'Acción Masiva | Panel de JRS';
  if (pathname.startsWith('/admin/bodega')) return 'Escanear Individual | Panel de JRS';
  if (pathname.startsWith('/admin/inventario')) return 'Inventario CR | Panel de JRS';
  if (pathname.startsWith('/admin/prealertas-maritimas')) return 'Prealertas Marítimas | Panel de JRS';
  if (pathname.startsWith('/admin/prealertas-aereas')) return 'Prealertas Aéreas | Panel de JRS';
  if (pathname.startsWith('/admin/tracking')) return 'Tracking de Paquetes | Panel de JRS';
  if (pathname.startsWith('/admin/entregas/masivo')) return 'Entregas Masivas | Panel de JRS';
  if (pathname.startsWith('/admin/facturacion/nueva')) return 'Nueva Factura | Facturas a Clientes | Panel de JRS';
  if (pathname.startsWith('/admin/facturacion/') && pathname.endsWith('/editar')) return 'Editar Factura | Facturas a Clientes | Panel de JRS';
  if (pathname.startsWith('/admin/facturacion')) return 'Facturas a Clientes | Panel de JRS';
  if (pathname.startsWith('/admin/compra-en-sitio-web')) return 'Compra en sitio web | Panel de JRS';
  if (pathname.startsWith('/admin/reporte-maritimo')) return 'Reporte de Productos Marítimos | Panel de JRS';
  if (pathname.startsWith('/admin/cuentas-por-cobrar/recibir')) return 'Recibir Pago | Cuentas por cobrar | Panel de JRS';
  if (pathname.startsWith('/admin/cuentas-por-cobrar/estado-cuenta')) return 'Estado de Cuenta | Cuentas por cobrar | Panel de JRS';
  if (pathname.startsWith('/admin/cuentas-por-cobrar')) return 'Cuentas por cobrar | Panel de JRS';
  if (pathname.startsWith('/admin/gastos/nuevo')) return 'Nuevo Gasto | Gastos y Compras | Panel de JRS';
  if (pathname.startsWith('/admin/gastos')) return 'Gastos y Compras | Panel de JRS';
  if (pathname.startsWith('/admin/contabilidad/pagos')) return 'Historial de Pagos | Panel de JRS';
  if (pathname.startsWith('/admin/clientes')) return 'Clientes | Panel de JRS';
  if (pathname.startsWith('/admin/chat-bot')) return 'Chat Bot (Clari) | Panel de JRS';
  if (pathname.startsWith('/admin/correos')) return 'Actividad de Correos | Panel de JRS';
  if (pathname.startsWith('/admin/campanas')) return 'Campañas de Correo | Panel de JRS';
  if (pathname.startsWith('/admin/reportes-cobros')) return 'Reporte Diario de Cobros | Panel de JRS';
  if (pathname.startsWith('/admin/monitor')) return 'Monitoreo Web | Panel de JRS';
  if (pathname.startsWith('/admin/ajustes')) return 'Ajustes de Sistema | Panel de JRS';
  if (pathname.startsWith('/admin/servicios')) return 'Servicios y Tarifas | Panel de JRS';
  if (pathname.startsWith('/admin/login')) return 'Iniciar Sesión | Panel de JRS';
  return 'Panel de JRS';
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isChristmas = useChristmasSeason();
  const isLoginPage = pathname === '/admin/login';
  
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<{username: string, role: string} | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const pathnameRef = useRef(pathname);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  const activePath = pendingPath || pathname;
  const isNavigating = Boolean(pendingPath && pendingPath !== pathname);

  // Live Bot Consultation Alerts across Admin Panel
  const [botUnreadCount, setBotUnreadCount] = useState(0);
  const [latestBotAlert, setLatestBotAlert] = useState<{
    dbId: string;
    name: string;
    email: string;
    preview: string;
  } | null>(null);
  const prevBotUnreadRef = useRef<number>(0);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem('sidebar_open');
    if (saved !== null) {
      setIsDesktopSidebarOpen(saved === 'true');
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem('sidebar_open', String(isDesktopSidebarOpen));
    }
  }, [isDesktopSidebarOpen, mounted]);
  
  const [openSections, setOpenSections] = useState({
    operaciones: false,
    tracking: false,
    contabilidad: false,
    reportes: false,
    clientes: false,
    ajustes: false,
    enlaces: false,
    perfil: false
  });

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Al iniciar sesión (transición desde /admin/login), mostrar los títulos de sección visibles y los subtítulos ocultos
  useEffect(() => {
    if (isLoginPage) {
      setOpenSections({
        operaciones: false,
        tracking: false,
        contabilidad: false,
        reportes: false,
        clientes: false,
        ajustes: false,
        enlaces: false,
        perfil: false
      });
    }
  }, [isLoginPage]);

  // Close mobile menu on route change, clear optimistic pendingPath, auto-open active section, and set tab title
  useEffect(() => {
    pathnameRef.current = pathname;
    setPendingPath(null);
    setIsMobileMenuOpen(false);
    setIsProfileDropdownOpen(false);
    if (typeof document !== 'undefined') {
      document.title = getAdminPageTitle(pathname);
    }
    if (!pathname || pathname === '/admin/login') return;
    setOpenSections(prev => ({
      ...prev,
      operaciones:
        prev.operaciones ||
        pathname.startsWith('/admin/bodega') ||
        pathname.startsWith('/admin/inventario'),
      tracking: prev.tracking || pathname.startsWith('/admin/tracking'),
      contabilidad:
        prev.contabilidad ||
        pathname.startsWith('/admin/compra-en-sitio-web') ||
        pathname.startsWith('/admin/cuentas-por-cobrar') ||
        pathname.startsWith('/admin/facturacion') ||
        pathname.startsWith('/admin/gastos') ||
        pathname.startsWith('/admin/contabilidad'),
      reportes:
        prev.reportes ||
        pathname.startsWith('/admin/reportes-cobros') ||
        pathname.startsWith('/admin/reporte-maritimo') ||
        pathname.startsWith('/admin/monitor') ||
        pathname.startsWith('/admin/chat-bot') ||
        pathname.startsWith('/admin/correos') ||
        pathname.startsWith('/admin/campanas'),
      ajustes:
        prev.ajustes ||
        pathname.startsWith('/admin/ajustes') ||
        pathname.startsWith('/admin/servicios'),
    }));
  }, [pathname]);

  // Lock background scroll while mobile sidebar drawer is open
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isMobileMenuOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isMobileMenuOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsProfileDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isLoginPage) return;

    const LAST_ACTIVITY_KEY = 'jrs_last_activity_at';
    const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000; // Renovar cookie en servidor cada 5 min si hubo actividad real
    let lastHeartbeatAt = Date.now();
    let hasRecentActivity = false;
    let isLoggingOut = false;

    const getLastActivity = (): number => {
      try {
        const stored = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
        if (stored && !Number.isNaN(stored)) return stored;
      } catch {
        // ignore
      }
      return Date.now();
    };

    const recordActivity = () => {
      const now = Date.now();
      hasRecentActivity = true;
      try {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
      } catch {
        // ignore
      }
    };

    // Inicializar marca de actividad si no existe
    try {
      if (!localStorage.getItem(LAST_ACTIVITY_KEY)) {
        localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
      }
    } catch {
      // ignore
    }

    const forceInactiveLogout = async () => {
      if (isLoggingOut) return;
      isLoggingOut = true;
      try {
        localStorage.removeItem(LAST_ACTIVITY_KEY);
        localStorage.removeItem('jrs_device_quick_access');
        await fetch('/api/auth/logout', { method: 'POST' });
      } catch {
        // ignore
      }
      window.location.href = '/admin/login?inactive=1';
    };

    const checkSession = async () => {
      const idleMs = Date.now() - getLastActivity();
      if (idleMs >= SESSION_IDLE_TIMEOUT_MS) {
        await forceInactiveLogout();
        return;
      }

      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data.authenticated) {
            setCurrentUser(data.user);
          } else {
            window.location.href = '/admin/login?inactive=1';
          }
        } else if (res.status === 401) {
          window.location.href = '/admin/login?inactive=1';
        }
      } catch {
        // Ignore network glitch
      }
    };

    const checkInactivityAndHeartbeat = async () => {
      const now = Date.now();
      const idleMs = now - getLastActivity();
      if (idleMs >= SESSION_IDLE_TIMEOUT_MS) {
        await forceInactiveLogout();
        return;
      }

      // Solo renovar la cookie de 6h en el servidor si el usuario interactuó realmente
      if (hasRecentActivity && now - lastHeartbeatAt >= HEARTBEAT_INTERVAL_MS) {
        hasRecentActivity = false;
        lastHeartbeatAt = now;
        try {
          const res = await fetch('/api/auth/me', { method: 'POST', cache: 'no-store' });
          if (res.status === 401) {
            window.location.href = '/admin/login?inactive=1';
          }
        } catch {
          // Ignore network glitch
        }
      }
    };

    // Throttle de eventos de actividad del usuario (máximo 1 escritura cada 15s)
    let lastRecorded = 0;
    const onUserActivity = () => {
      const now = Date.now();
      if (now - lastRecorded >= 15000) {
        lastRecorded = now;
        recordActivity();
      } else {
        hasRecentActivity = true;
      }
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'scroll',
      'click',
    ];
    activityEvents.forEach(ev => window.addEventListener(ev, onUserActivity, { passive: true }));

    checkSession();
    const sessionTimer = setInterval(checkSession, 2 * 60 * 1000);
    const idleTimer = setInterval(checkInactivityAndHeartbeat, 30 * 1000);
    const onFocus = () => {
      checkInactivityAndHeartbeat();
      checkSession();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkInactivityAndHeartbeat();
        checkSession();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(sessionTimer);
      clearInterval(idleTimer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      activityEvents.forEach(ev => window.removeEventListener(ev, onUserActivity));
    };
  }, [isLoginPage]);

  const fullAccess = isFullAccessUser(currentUser);
  const accountingOnly = isAccountingUser(currentUser);
  const canSeeAccounting = isAdminOrPro(currentUser) || accountingOnly;
  const isMaster = isMasterUser(currentUser?.username);

  // Redirigir automáticamente si el usuario intenta abrir una sección fuera de su rol
  useEffect(() => {
    if (!isLoginPage && currentUser && !canAccessAdminPath(pathname, currentUser)) {
      router.replace(accountingOnly ? '/admin' : '/admin/bodega');
    }
  }, [isLoginPage, currentUser, pathname, router, accountingOnly]);

  // Poll /api/bot-sessions for live alerts sin disparar peticiones extra en cada clic del menú
  useEffect(() => {
    if (isLoginPage || !fullAccess) return;

    const checkBotAlerts = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/bot-sessions', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const unread = Number(data.unreadCount || 0);
        setBotUnreadCount(unread);

        if (unread > prevBotUnreadRef.current && Array.isArray(data.sessions)) {
          const newestUnread = data.sessions.find((s: { unreadForAdmin?: number }) => (s.unreadForAdmin || 0) > 0);
          if (newestUnread && !pathnameRef.current.startsWith('/admin/chat-bot')) {
            const msgs = Array.isArray(newestUnread.messages) ? newestUnread.messages : [];
            const lastMsg = msgs.length > 0 ? msgs[msgs.length - 1].content : 'Inició una consulta en el bot';
            setLatestBotAlert({
              dbId: String(newestUnread.dbId),
              name: newestUnread.name,
              email: newestUnread.email || '',
              preview: String(lastMsg).replace(/\*/g, '').slice(0, 90),
            });
          }
        }
        prevBotUnreadRef.current = unread;
      } catch {
        // Ignore polling error
      }
    };

    const initTimer = setTimeout(checkBotAlerts, 1500);
    const interval = setInterval(checkBotAlerts, 18000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, [isLoginPage, fullAccess]);

  // Verificación silenciosa del Reporte Diario Automático y Recordatorios de Pago (4 días)
  useEffect(() => {
    if (isLoginPage || !currentUser || !fullAccess) return;
    const triggerAutoChecks = () => {
      fetch('/api/reports/accounts-receivable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auto_check' }),
      }).catch(() => {});
      fetch('/api/invoices/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auto_check' }),
      }).catch(() => {});
      fetch('/api/cron/portal-notifications', { method: 'POST' }).catch(() => {});
    };
    const initialTimer = setTimeout(triggerAutoChecks, 3500);
    const periodicTimer = setInterval(triggerAutoChecks, 10 * 60 * 1000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(periodicTimer);
    };
  }, [isLoginPage, currentUser, fullAccess]);

  const handleLogout = async () => {
    try {
      localStorage.removeItem('jrs_last_activity_at');
      localStorage.removeItem('jrs_device_quick_access');
    } catch {
      // ignore
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  return (
    <ModalProvider>
      <div className="min-h-[100dvh] overflow-x-hidden bg-gradient-to-br from-slate-50 via-[#F4F8FB] to-[#ECF3FA] print:bg-white print:h-auto print:min-h-0 print:block flex text-slate-900 selection:bg-brand-accent selection:text-white">
        {/* Mobile overlay */}
        {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-[#071B27]/50 backdrop-blur-sm z-40 lg:hidden print:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Glass Flotante (Azul JRS Cargo, 60fps sin lag) */}
      <aside className={`fixed inset-y-0 left-0 lg:top-3 lg:bottom-3 lg:left-3 w-64 max-w-[85vw] h-[100dvh] lg:h-[calc(100dvh-1.5rem)] lg:rounded-3xl bg-gradient-to-b from-[#0B2737] via-[#0E3247] to-[#081D29] border-r lg:border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_20px_45px_-12px_rgba(11,39,55,0.55)] overflow-hidden flex flex-col z-50 transform transition-transform duration-200 ease-out ${
        isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      } ${isDesktopSidebarOpen ? 'lg:translate-x-0' : 'lg:-translate-x-[120%]'} print:hidden`}>

        {/* Destellos ambientales suaves (GPU puro, 0 lag) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -left-16 w-56 h-56 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.2) 0%, rgba(56,189,248,0) 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-16 w-56 h-56 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(250,204,21,0.14) 0%, rgba(250,204,21,0) 70%)',
          }}
        />

        {/* Sidebar Header */}
        <div className="relative z-10 h-16 flex items-center justify-between px-4 border-b border-white/10 bg-white/[0.03] shrink-0">
          {isNavigating && (
            <div className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#FACC15] to-transparent animate-pulse" />
          )}
          <Link href="/admin" onClick={() => setPendingPath('/admin')} className="flex items-center gap-2.5 group outline-none">
            <div className="relative w-9 h-9 bg-white/95 shadow-md ring-1 ring-white/40 p-1.5 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              {isChristmas && (
                <SantaHatSvg className="pointer-events-none absolute -top-2.5 -left-2 w-6 h-6 -rotate-[18deg] drop-shadow-sm" />
              )}
              <Image src="/logo.png" alt="JRS Cargo Logo" width={26} height={26} className="object-contain" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-white text-[13.5px] tracking-tight leading-none mb-1">JRS CARGO</span>
              <span className="text-[9.5px] font-bold text-[#FACC15] uppercase tracking-[0.18em] leading-none">Panel Admin</span>
            </div>
          </Link>
          <div className="flex items-center gap-1">
            {/* Desktop collapse button */}
            <button
              onClick={() => setIsDesktopSidebarOpen(false)}
              className="hidden lg:flex w-7 h-7 items-center justify-center text-slate-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 rounded-lg transition-colors duration-150 active:scale-95 cursor-pointer outline-none"
              title="Ocultar menú lateral"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 17l-5-5 5-5" />
                <path d="M18 17l-5-5 5-5" />
              </svg>
            </button>
            {/* Mobile close button */}
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="lg:hidden w-8 h-8 flex items-center justify-center text-slate-200 hover:text-white rounded-xl bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Sidebar Navigation */}
        <nav className="relative z-10 flex-1 overflow-y-auto py-3.5 px-3 space-y-1 scrollbar-hide">

          {/* Vista General (Master, Administrador Pro y Contabilidad) */}
          {(fullAccess || accountingOnly) && (
            <Link
              href="/admin"
              onClick={() => setPendingPath('/admin')}
              className={`group relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] ${
                activePath === '/admin'
                  ? 'bg-white/[0.14] text-white font-semibold border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                  : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10 font-medium'
              }`}
            >
              {activePath === '/admin' && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
              )}
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                activePath === '/admin'
                  ? 'bg-[#FACC15]/20 text-[#FACC15]'
                  : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
              }`}>
                <Home size={15} />
              </span>
              <span className="transition-transform duration-150 group-hover:translate-x-0.5">Vista General</span>
            </Link>
          )}

          {/* Separador: Operaciones (oculto para rol Contabilidad) */}
          {!accountingOnly && (
          <>
          <div className="pt-3.5 pb-1 px-2.5">
            <p className="text-[10px] font-bold text-[#FACC15]/80 uppercase tracking-[0.16em]">Operaciones</p>
          </div>

          <button
            onClick={() => toggleSection('operaciones')}
            className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] font-medium outline-none cursor-pointer ${
              openSections.operaciones ? 'text-white bg-white/[0.08] border border-white/10' : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                openSections.operaciones ? 'bg-[#FACC15]/20 text-[#FACC15]' : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
              }`}>
                <Briefcase size={15} />
              </span>
              <span className="transition-transform duration-150 group-hover:translate-x-0.5">Bodega</span>
            </div>
            <ChevronRight size={14} className={`text-slate-400 transition-transform duration-150 ${openSections.operaciones ? 'rotate-90 text-[#FACC15]' : ''}`} />
          </button>

          <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${openSections.operaciones ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
            <div className="overflow-hidden">
              <div className="flex flex-col gap-0.5 ml-5 pl-3 border-l border-white/15">
                {[
                  { href: '/admin/bodega/masivo', label: 'Acción masiva' },
                  { href: '/admin/bodega', label: 'Escanear individual', exact: true },
                  { href: '/admin/inventario', label: 'Inventario CR' },
                ].map(link => {
                  const isActive = link.exact ? activePath === link.href : activePath.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setPendingPath(link.href)}
                      className={`group/sub flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[12px] outline-none transition-colors duration-150 ${
                        isActive
                          ? 'text-[#FDE047] font-semibold bg-white/[0.12] border border-white/15'
                          : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06] font-normal'
                      }`}
                    >
                      <span className="transition-transform duration-150 group-hover/sub:translate-x-1">{link.label}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          <Link
            href="/admin/prealertas-maritimas"
            onClick={() => setPendingPath('/admin/prealertas-maritimas')}
            className={`group relative w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 ${
              activePath.startsWith('/admin/prealertas-maritimas')
                ? 'bg-white/[0.14] text-white font-semibold border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10 font-medium'
            }`}
          >
            {activePath.startsWith('/admin/prealertas-maritimas') && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
            )}
            <div className="flex items-center gap-2.5">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                activePath.startsWith('/admin/prealertas-maritimas')
                  ? 'bg-[#FACC15]/20 text-[#FACC15]'
                  : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
              }`}>
                <Ship size={15} />
              </span>
              <span className="transition-transform duration-150 group-hover:translate-x-0.5">Prealertas marítimas</span>
            </div>
          </Link>

          <Link
            href="/admin/prealertas-aereas"
            onClick={() => setPendingPath('/admin/prealertas-aereas')}
            className={`group relative w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 ${
              activePath.startsWith('/admin/prealertas-aereas')
                ? 'bg-white/[0.14] text-white font-semibold border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10 font-medium'
            }`}
          >
            {activePath.startsWith('/admin/prealertas-aereas') && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
            )}
            <div className="flex items-center gap-2.5">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                activePath.startsWith('/admin/prealertas-aereas')
                  ? 'bg-[#FACC15]/20 text-[#FACC15]'
                  : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
              }`}>
                <Plane size={15} />
              </span>
              <span className="transition-transform duration-150 group-hover:translate-x-0.5">Prealertas aéreas</span>
            </div>
          </Link>

          {/* Separador: Tracking */}
          <div className="pt-3.5 pb-1 px-2.5">
            <p className="text-[10px] font-bold text-[#FACC15]/80 uppercase tracking-[0.16em]">Tracking</p>
          </div>

          <button
            onClick={() => toggleSection('tracking')}
            className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] font-medium outline-none cursor-pointer ${
              openSections.tracking || activePath.startsWith('/admin/tracking')
                ? 'text-white bg-white/[0.08] border border-white/10'
                : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.07]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                openSections.tracking || activePath.startsWith('/admin/tracking')
                  ? 'bg-[#FACC15]/20 text-[#FACC15]'
                  : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
              }`}>
                <MapPin size={15} />
              </span>
              <span className="transition-transform duration-150 group-hover:translate-x-0.5">Tracking</span>
            </div>
            <ChevronRight size={14} className={`text-slate-400 transition-transform duration-150 ${openSections.tracking ? 'rotate-90 text-[#FACC15]' : ''}`} />
          </button>

          <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${openSections.tracking ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
            <div className="overflow-hidden">
              <div className="flex flex-col gap-0.5 ml-5 pl-3 border-l border-white/15">
                {[
                  { href: '/admin/tracking', label: 'Tracking de paquetes' },
                ].map(link => {
                  const isActive = activePath.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setPendingPath(link.href)}
                      className={`group/sub flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[12px] outline-none transition-colors duration-150 ${
                        isActive
                          ? 'text-[#FDE047] font-semibold bg-white/[0.12] border border-white/15'
                          : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06] font-normal'
                      }`}
                    >
                      <span className="transition-transform duration-150 group-hover/sub:translate-x-1">{link.label}</span>
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
          </>
          )}

          {/* Separador: Finanzas (Administrador, Administrador Pro, Master y Contabilidad) */}
          {canSeeAccounting && (
            <>
              <div className="pt-3.5 pb-1 px-2.5">
                <p className="text-[10px] font-bold text-[#FACC15]/80 uppercase tracking-[0.16em]">Finanzas</p>
              </div>

              <button
                onClick={() => toggleSection('contabilidad')}
                className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] font-medium outline-none cursor-pointer ${
                  openSections.contabilidad ? 'text-white bg-white/[0.08] border border-white/10' : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                    openSections.contabilidad ? 'bg-[#FACC15]/20 text-[#FACC15]' : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                  }`}>
                    <Calculator size={15} />
                  </span>
                  <span className="transition-transform duration-150 group-hover:translate-x-0.5">Contabilidad</span>
                </div>
                <ChevronRight size={14} className={`text-slate-400 transition-transform duration-150 ${openSections.contabilidad ? 'rotate-90 text-[#FACC15]' : ''}`} />
              </button>

              <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${openSections.contabilidad ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-0.5 ml-5 pl-3 border-l border-white/15">
                    {[
                      { href: '/admin/compra-en-sitio-web', label: 'Compra en sitio web', exact: false, proOnly: false },
                      { href: '/admin/cuentas-por-cobrar', label: 'Cuentas por cobrar', exact: false, proOnly: false },
                      { href: '/admin/facturacion', label: 'Facturas a Clientes', exact: true, proOnly: false },
                      { href: '/admin/gastos', label: 'Gastos y Compras', exact: false, proOnly: true },
                      { href: '/admin/contabilidad/pagos', label: 'Historial de Pagos', exact: false, proOnly: true },
                    ].filter(link => !link.proOnly || fullAccess || accountingOnly).map(link => {
                      const isActive = link.exact ? activePath === link.href : activePath.startsWith(link.href);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setPendingPath(link.href)}
                          className={`group/sub flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[12px] outline-none transition-colors duration-150 ${
                            isActive
                              ? 'text-[#FDE047] font-semibold bg-white/[0.12] border border-white/15'
                              : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06] font-normal'
                          }`}
                        >
                          <span className="transition-transform duration-150 group-hover/sub:translate-x-1">{link.label}</span>
                          {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Separador: Reportes y Gestión (solo Master y Administrador Pro) */}
          {fullAccess && (
            <>
              <div className="pt-3.5 pb-1 px-2.5 flex items-center justify-between">
                <p className="text-[10px] font-bold text-[#FACC15]/80 uppercase tracking-[0.16em]">Reportes</p>
                {botUnreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[9px] font-bold">
                    {botUnreadCount} nueva{botUnreadCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>

              <button
                onClick={() => toggleSection('reportes')}
                className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] font-medium outline-none cursor-pointer ${
                  openSections.reportes ||
                  activePath.startsWith('/admin/reportes-cobros') ||
                  activePath.startsWith('/admin/reporte-maritimo') ||
                  activePath.startsWith('/admin/monitor') ||
                  activePath.startsWith('/admin/chat-bot') ||
                  activePath.startsWith('/admin/correos') ||
                  activePath.startsWith('/admin/campanas')
                    ? 'text-white bg-white/[0.08] border border-white/10'
                    : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                    openSections.reportes ||
                    activePath.startsWith('/admin/reportes-cobros') ||
                    activePath.startsWith('/admin/reporte-maritimo') ||
                    activePath.startsWith('/admin/monitor') ||
                    activePath.startsWith('/admin/chat-bot') ||
                    activePath.startsWith('/admin/correos') ||
                    activePath.startsWith('/admin/campanas')
                      ? 'bg-[#FACC15]/20 text-[#FACC15]'
                      : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                  }`}>
                    <FileSpreadsheet size={15} />
                  </span>
                  <span className="transition-transform duration-150 group-hover:translate-x-0.5">Reportes</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {botUnreadCount > 0 && !openSections.reportes && (
                    <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold shrink-0">
                      {botUnreadCount}
                    </span>
                  )}
                  <ChevronRight size={14} className={`text-slate-400 transition-transform duration-150 ${openSections.reportes ? 'rotate-90 text-[#FACC15]' : ''}`} />
                </div>
              </button>

              <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${openSections.reportes ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-0.5 ml-5 pl-3 border-l border-white/15">
                    {[
                      { href: '/admin/correos', label: 'Actividad de correos', isBot: false, masterOnly: false },
                      { href: '/admin/campanas', label: 'Campañas de correo', isBot: false, masterOnly: true },
                      { href: '/admin/chat-bot', label: 'Chat Bot (Clari)', isBot: true, masterOnly: false },
                      { href: '/admin/monitor', label: 'Monitoreo web', isBot: false, masterOnly: false },
                      { href: '/admin/reportes-cobros', label: 'Reporte diario de cobros', isBot: false, masterOnly: false },
                      { href: '/admin/reporte-maritimo', label: 'Reporte marítimo', isBot: false, masterOnly: false },
                    ].filter(link => !link.masterOnly || isMaster).map(link => {
                      const isActive = activePath.startsWith(link.href);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setPendingPath(link.href)}
                          className={`group/sub flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[12px] outline-none transition-colors duration-150 ${
                            isActive
                              ? 'text-[#FDE047] font-semibold bg-white/[0.12] border border-white/15'
                              : link.isBot && botUnreadCount > 0
                                ? 'text-white bg-red-500/20 border border-red-400/35 font-semibold'
                                : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06] font-normal'
                          }`}
                        >
                          <span className="truncate transition-transform duration-150 group-hover/sub:translate-x-1">{link.label}</span>
                          {link.isBot && botUnreadCount > 0 ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold shrink-0">
                              {botUnreadCount}
                            </span>
                          ) : (
                            isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Separador: Gestión (Administrador, Administrador Pro y Master) */}
          {canSeeAccounting && (
            <>
              <div className="pt-3.5 pb-1 px-2.5 flex items-center justify-between">
                <p className="text-[10px] font-bold text-[#FACC15]/80 uppercase tracking-[0.16em]">Gestión</p>
              </div>

              <Link
                href="/admin/clientes"
                onClick={() => setPendingPath('/admin/clientes')}
                className={`group relative flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/50 transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] ${
                  activePath.startsWith('/admin/clientes')
                    ? 'bg-white/[0.14] text-white font-semibold border border-white/20 shadow-[0_6px_16px_-6px_rgba(0,0,0,0.45)]'
                    : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10 font-medium'
                }`}
              >
                {activePath.startsWith('/admin/clientes') && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-[#FDE047] to-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
                )}
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                  activePath.startsWith('/admin/clientes')
                    ? 'bg-[#FACC15]/20 text-[#FACC15]'
                    : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                }`}>
                  <Building2 size={15} />
                </span>
                <span className="transition-transform duration-150 group-hover:translate-x-0.5">Clientes</span>
              </Link>

              {fullAccess && (
                <>
                  <button
                    onClick={() => toggleSection('ajustes')}
                    className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] font-medium outline-none cursor-pointer ${
                      openSections.ajustes ? 'text-white bg-white/[0.08] border border-white/10' : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.07]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                        openSections.ajustes ? 'bg-[#FACC15]/20 text-[#FACC15]' : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                      }`}>
                        <Settings size={15} />
                      </span>
                      <span className="transition-transform duration-150 group-hover:translate-x-0.5">Configuración</span>
                    </div>
                    <ChevronRight size={14} className={`text-slate-400 transition-transform duration-150 ${openSections.ajustes ? 'rotate-90 text-[#FACC15]' : ''}`} />
                  </button>

                  <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${openSections.ajustes ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
                    <div className="overflow-hidden">
                      <div className="flex flex-col gap-0.5 ml-5 pl-3 border-l border-white/15">
                        {[
                          { href: '/admin/ajustes', label: 'Ajustes de Sistema' },
                          { href: '/admin/servicios', label: 'Servicios y Tarifas' },
                        ].map(link => {
                          const isActive = activePath.startsWith(link.href);
                          return (
                            <Link
                              key={link.href}
                              href={link.href}
                              onClick={() => setPendingPath(link.href)}
                              className={`group/sub flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[12px] outline-none transition-colors duration-150 ${
                                isActive
                                  ? 'text-[#FDE047] font-semibold bg-white/[0.12] border border-white/15'
                                  : 'text-slate-300/90 hover:text-white hover:bg-white/[0.06] font-normal'
                              }`}
                            >
                              <span className="transition-transform duration-150 group-hover/sub:translate-x-1">{link.label}</span>
                              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] shrink-0" />}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}

              <a
                href="https://jrs.gaelabscr.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.08] hover:border-white/10 font-medium"
              >
                <span className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                </span>
                <span className="transition-transform duration-150 group-hover:translate-x-0.5">WhatsApp</span>
                <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" className="ml-auto opacity-45 group-hover:opacity-90 group-hover:text-[#FACC15] transition-colors">
                  <path d="M7 17L17 7M17 7H7M17 7V17"/>
                </svg>
              </a>

              <button
                type="button"
                onClick={() => toggleSection('enlaces')}
                className={`group w-full flex items-center justify-between px-2.5 py-2 rounded-xl transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] text-[13px] font-medium outline-none cursor-pointer ${
                  openSections.enlaces ? 'text-white bg-white/[0.08] border border-white/10' : 'text-slate-300 border border-transparent hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-[background-color,color,transform] duration-150 group-hover:scale-105 ${
                    openSections.enlaces ? 'bg-[#FACC15]/20 text-[#FACC15]' : 'bg-white/[0.06] text-slate-300 group-hover:bg-white/[0.12] group-hover:text-white'
                  }`}>
                    <Link2 size={15} />
                  </span>
                  <span className="transition-transform duration-150 group-hover:translate-x-0.5">Enlaces de uso</span>
                </div>
                <ChevronRight size={14} className={`text-slate-400 transition-transform duration-150 ${openSections.enlaces ? 'rotate-90 text-[#FACC15]' : ''}`} />
              </button>

              <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${openSections.enlaces ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0 pointer-events-none'}`}>
                <div className="overflow-hidden">
                  <div className="flex flex-col gap-0.5 ml-5 pl-3 border-l border-white/15">
                    {[
                      { href: 'https://tracking.magaya.com/#livetrack', label: 'Magaya' },
                      { href: 'https://worldboxcr.com/jrscargo/dashboard', label: 'worldboxcr' },
                      { href: 'https://www.jrscargocr.com/portal/login', label: 'Portal' },
                      { href: 'https://www.track-trace.com/aircargo', label: 'Manifiesto tracking' },
                    ].map(item => (
                      <a
                        key={item.href}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/sub flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[12px] text-slate-300/90 hover:text-white hover:bg-white/[0.06] transition-colors duration-150"
                      >
                        <span className="inline-flex items-center gap-2 transition-transform duration-150 group-hover/sub:translate-x-1">
                          <span className="w-1 h-1 rounded-full bg-white/40 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" className="opacity-45 shrink-0">
                          <path d="M7 17L17 7M17 7H7M17 7V17"/>
                        </svg>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

        </nav>

        {/* Pie dinámico Glass con usuario conectado y cierre de sesión rápido */}
        <div className="relative z-10 p-3 border-t border-white/10 bg-white/[0.03] shrink-0">
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-white/[0.06] border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-8 h-8 rounded-xl bg-[#FACC15]/20 border border-[#FACC15]/30 text-[#FDE047] font-extrabold text-xs flex items-center justify-center shrink-0 uppercase">
                {(currentUser?.username || 'A').charAt(0)}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0A2535]" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate leading-tight">
                  {currentUser?.username || 'Conectando...'}
                </p>
                <p className="text-[10px] font-medium text-slate-300/80 truncate">
                  {currentUser ? getRoleDisplayName(currentUser) : 'Sesión activa'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Cerrar sesión"
              className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-red-500/25 border border-white/10 hover:border-red-400/30 text-slate-300 hover:text-red-200 flex items-center justify-center shrink-0 transition-colors duration-150 active:scale-95 cursor-pointer outline-none"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={`flex-1 min-w-0 flex flex-col min-h-screen ${
        isDesktopSidebarOpen ? 'lg:ml-[16.75rem]' : 'lg:ml-0'
      } print:ml-0 print:block print:h-auto print:min-h-0`}>

        {/* Top Header (Flotante Glass alineado con la barra lateral en escritorio) */}
        <header className="bg-white/85 backdrop-blur-md border-b lg:border border-slate-200/80 lg:mt-3 lg:mx-4 lg:rounded-2xl lg:shadow-[0_6px_24px_-12px_rgba(11,39,55,0.18)] h-16 flex items-center px-3 sm:px-4 md:px-5 justify-between gap-2 sm:gap-3 sticky top-0 lg:top-3 z-30 print:hidden">
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Sidebar Toggle (Mobile & Desktop) — se oculta dinámicamente si el menú está desplegado */}
            <button 
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setIsDesktopSidebarOpen(prev => !prev);
                } else {
                  setIsMobileMenuOpen(true);
                }
              }}
              tabIndex={isDesktopSidebarOpen ? -1 : 0}
              className={`h-10 sm:h-8 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 ease-out transform-gpu ${
                isMobileMenuOpen
                  ? 'w-0 opacity-0 scale-75 -mr-2 pointer-events-none overflow-hidden'
                  : 'w-10 sm:w-8 opacity-100 scale-100 hover:scale-105 active:scale-95 cursor-pointer'
              } ${
                isDesktopSidebarOpen
                  ? 'lg:w-0 lg:opacity-0 lg:scale-75 lg:-mr-2.5 lg:pointer-events-none lg:overflow-hidden'
                  : 'lg:w-8 lg:opacity-100 lg:scale-100 lg:mr-0 lg:pointer-events-auto lg:cursor-pointer'
              }`}
              title="Mostrar menú lateral"
              aria-label="Abrir menú lateral"
              aria-hidden={isDesktopSidebarOpen}
            >
              <Menu size={20} className="sm:w-[18px] sm:h-[18px] shrink-0" />
            </button>
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">Sistema de Gestión</span>
              <span className="text-slate-300 text-xs">/</span>
              <span className="text-xs font-bold text-slate-800 bg-slate-100/90 border border-slate-200/70 px-2 py-0.5 rounded-md">
                {getAdminPageTitle(pathname).split(' | ')[0]}
              </span>
            </div>
          </div>
          
          <div className="flex-1 max-w-xl px-0.5 sm:px-3">
            <GlobalSearch role={fullAccess ? 'admin_pro' : currentUser?.role} />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Live Bot Alert Pill in Top Header */}
            <Link
              href="/admin/chat-bot"
              className={`relative h-9 px-2 sm:px-2.5 rounded-lg border transition-all flex items-center justify-center gap-1.5 ${
                botUnreadCount > 0
                  ? 'bg-red-50 border-red-200 text-red-600 shadow-sm animate-pulse'
                  : 'bg-white border-slate-200/80 text-slate-500 hover:text-brand-blue hover:bg-slate-50'
              }`}
              title="Consultas en vivo del Bot Clari"
            >
              <Bell size={15} />
              {botUnreadCount > 0 && (
                <>
                  <span className="text-[11px] font-bold hidden sm:inline">
                    {botUnreadCount} {botUnreadCount === 1 ? 'Consulta' : 'Consultas'}
                  </span>
                  <span className="sm:hidden text-[10px] font-bold bg-red-600 text-white rounded-full px-1.5 py-0.5 leading-none">
                    {botUnreadCount}
                  </span>
                </>
              )}
            </Link>

            {/* User Profile Capsule with Interactive Dropdown */}
            <div ref={profileDropdownRef} className="relative shrink-0">
              <button
                onClick={() => setIsProfileDropdownOpen(prev => !prev)}
                className={`group flex items-center gap-2.5 h-9 pl-1.5 pr-2 sm:pl-2.5 sm:pr-2 rounded-lg transition-all duration-150 border cursor-pointer select-none ${
                  isProfileDropdownOpen 
                    ? 'bg-slate-50 border-brand-blue/30 ring-2 ring-brand-blue/10' 
                    : 'bg-white hover:bg-slate-50 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="text-right hidden sm:flex flex-col justify-center">
                  <p className="text-xs font-bold text-slate-800 leading-none group-hover:text-brand-blue transition-colors">
                    {currentUser?.username || 'Cargando...'}
                  </p>
                  <p className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider mt-0.5 leading-none">
                    {getRoleDisplayName(currentUser)}
                  </p>
                </div>

                <div className="w-7 h-7 rounded-md bg-[#0B1D2B] flex items-center justify-center text-brand-yellow font-bold text-[11px] tracking-wider shrink-0">
                  {currentUser?.username ? currentUser.username.substring(0, 2).toUpperCase() : 'AD'}
                </div>

                <ChevronDown 
                  size={13} 
                  className={`text-slate-400 hidden sm:block transition-transform duration-150 ${
                    isProfileDropdownOpen ? 'rotate-180 text-brand-blue' : 'group-hover:text-slate-600'
                  }`} 
                />
              </button>

              {/* Dropdown Menu */}
              {isProfileDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200/90 p-1.5 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                  {/* Header inside dropdown */}
                  <div className="p-2.5 border-b border-slate-100 bg-slate-50/70 rounded-lg mb-1">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#0B1D2B] text-brand-yellow font-bold flex items-center justify-center text-xs shrink-0">
                        {currentUser?.username ? currentUser.username.substring(0, 2).toUpperCase() : 'AD'}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 text-xs truncate">
                          {currentUser?.username || 'Usuario'}
                        </p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <ShieldCheck size={11} className="text-brand-blue shrink-0" />
                          <span className="text-[10px] font-medium text-slate-500">
                            {getRoleDisplayName(currentUser)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick actions */}
                  <div className="space-y-0.5 py-0.5">
                    <Link
                      href="/admin/ajustes"
                      onClick={() => setIsProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-brand-blue hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <Settings size={14} className="text-slate-400" />
                      <span>{fullAccess ? 'Ajustes del Sistema' : 'Mi Contraseña'}</span>
                    </Link>
                    {!accountingOnly && (
                      <Link
                        href="/admin/inventario"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-brand-blue hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        <Package size={14} className="text-slate-400" />
                        <span>Inventario Costa Rica</span>
                      </Link>
                    )}
                    {canSeeAccounting && !accountingOnly && (
                      <Link
                        href="/admin/clientes"
                        onClick={() => setIsProfileDropdownOpen(false)}
                        className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-brand-blue hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        <Users size={14} className="text-slate-400" />
                        <span>Directorio de Clientes</span>
                      </Link>
                    )}
                  </div>

                  {/* Logout Button */}
                  <div className="border-t border-slate-100 pt-1 mt-1">
                    <button
                      onClick={() => { setIsProfileDropdownOpen(false); handleLogout(); }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Live Floating Toast Alert when a new Bot Consultation arrives */}
        {latestBotAlert && !pathname.startsWith('/admin/chat-bot') && (
          <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-5 sm:right-5 z-50 sm:max-w-sm bg-[#0B1D2B] text-white p-4 rounded-xl shadow-2xl border border-brand-yellow/40 animate-slide-up print:hidden">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-red-500 text-white flex items-center justify-center shrink-0 animate-bounce">
                  <Bell size={15} />
                </span>
                <div>
                  <p className="text-xs font-bold text-brand-yellow uppercase tracking-wider">
                    🔔 Nueva Consulta en Clari Bot
                  </p>
                  <p className="text-xs font-semibold text-white truncate">
                    {latestBotAlert.name} ({latestBotAlert.email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setLatestBotAlert(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X size={15} />
              </button>
            </div>
            <p className="text-xs text-slate-300 bg-white/5 p-2.5 rounded-lg mb-3 line-clamp-2">
              &quot;{latestBotAlert.preview}&quot;
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setLatestBotAlert(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Cerrar
              </button>
              <Link
                href="/admin/chat-bot"
                onClick={() => setLatestBotAlert(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm"
              >
                Ir y Tomar el Mando →
              </Link>
            </div>
          </div>
        )}

        <div className="p-3 md:p-4 lg:px-4 lg:py-4 flex-1 flex flex-col min-w-0 min-h-0 print:p-0 print:overflow-visible">
          {children}
        </div>
      </main>
    </div>
    </ModalProvider>
  );
}
