'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Clock,
  AlertCircle,
  ArrowUpRight,
  Plane,
  Package,
  Radio,
} from 'lucide-react';

const ROUTE_TELEMETRY = [
  {
    originCode: 'MIA',
    originCity: 'Miami, USA',
    destCode: 'SJO',
    destCity: 'San Pablo, CR',
    channel: 'Carga Aérea & Marítima',
    status: 'Sincronización activa',
  },
  {
    originCode: 'MAD',
    originCity: 'Madrid, ESP',
    destCode: 'SJO',
    destCity: 'San Pablo, CR',
    channel: 'Puente Europa Express',
    status: 'Tracking en línea 24/7',
  },
  {
    originCode: 'CHN',
    originCity: 'Guangzhou, CHN',
    destCode: 'SJO',
    destCity: 'San Pablo, CR',
    channel: 'Consolidación Directa',
    status: 'Bodega CR lista',
  },
];

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [routeIndex, setRouteIndex] = useState(0);
  const [crTime, setCrTime] = useState('');
  const [greeting, setGreeting] = useState('Bienvenido');
  const [focusedField, setFocusedField] = useState<'user' | 'pass' | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const router = useRouter();

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Panel de JRS';
    }

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('inactive') === '1') {
        setError('Tu sesión se cerró automáticamente tras 6 horas de inactividad. Ingresa de nuevo.');
      } else if (params.get('expired') === '1') {
        setError('Tu sesión ha finalizado. Por favor, ingresa de nuevo.');
      }
    }

    // Limpiar cualquier perfil biométrico / acceso rápido antiguo del dispositivo
    try {
      localStorage.removeItem('jrs_device_quick_access');
      localStorage.removeItem('jrs_saved_username');
    } catch {
      // ignore storage errors
    }

    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('es-CR', {
        timeZone: 'America/Costa_Rica',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setCrTime(timeStr);

      const hourStr = now.toLocaleTimeString('en-US', {
        timeZone: 'America/Costa_Rica',
        hour: 'numeric',
        hour12: false,
      });
      const hour = parseInt(hourStr, 10);
      if (hour >= 5 && hour < 12) setGreeting('Buenos días');
      else if (hour >= 12 && hour < 19) setGreeting('Buenas tardes');
      else setGreeting('Buenas noches');
    };

    updateClock();
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const clockTimer = setInterval(updateClock, isDesktop ? 1000 : 30000);
    const routeTimer = isDesktop
      ? setInterval(() => {
          setRouteIndex(prev => (prev + 1) % ROUTE_TELEMETRY.length);
        }, 4500)
      : null;

    return () => {
      clearInterval(clockTimer);
      if (routeTimer) clearInterval(routeTimer);
    };
  }, []);

  // Iluminación interactiva estilo Apple (solo desktop con mouse, evita trabajo innecesario en táctil)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const checkCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
        signal: controller.signal,
      });

      if (res.ok) {
        const loginData = await res.json().catch(() => ({}));
        try {
          localStorage.removeItem('jrs_device_quick_access');
          localStorage.setItem('jrs_last_activity_at', String(Date.now()));
        } catch {
          // ignore storage errors
        }

        const loggedRole = String(loginData?.user?.role || '');
        let targetPath = loggedRole === 'contabilidad' ? '/admin' : '/admin/bodega';
        if (typeof window !== 'undefined') {
          const redirectParam = new URLSearchParams(window.location.search).get('redirect');
          if (redirectParam && redirectParam.startsWith('/admin')) {
            targetPath = redirectParam;
          }
        }
        router.push(targetPath);
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Credenciales inválidas. Verifica tu usuario y contraseña.');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('La conexión tardó demasiado. Verifica tu internet e intenta nuevamente.');
      } else {
        setError('Error de conexión. Intenta nuevamente.');
      }
    } finally {
      clearTimeout(timer);
      setIsLoading(false);
    }
  };

  const activeRoute = ROUTE_TELEMETRY[routeIndex];

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      style={
        {
          '--mx': '50%',
          '--my': '35%',
        } as React.CSSProperties
      }
      className="min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 bg-[#030A11] relative overflow-hidden selection:bg-[#F59E0B] selection:text-[#0B2737]"
    >
      {/* ==================== FONDO AMBIENTAL (ALIGERADO EN MÓVIL) ==================== */}
      {/* Spotlight interactivo sutil que sigue el cursor (solo desktop) */}
      <div
        className="hidden lg:block pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background:
            'radial-gradient(640px circle at var(--mx) var(--my), rgba(28, 98, 137, 0.20), transparent 65%)',
        }}
      />

      {/* Orbes luminosos solo en desktop para evitar bloqueos de GPU en móvil */}
      <div className="hidden lg:block jrs-orb-a pointer-events-none absolute -top-44 -left-32 w-[34rem] h-[34rem] rounded-full bg-[#12435E]/45 blur-[130px]" />
      <div className="hidden lg:block jrs-orb-b pointer-events-none absolute -bottom-48 -right-36 w-[32rem] h-[32rem] rounded-full bg-[#F59E0B]/16 blur-[140px]" />
      <div className="hidden lg:block jrs-orb-a pointer-events-none absolute top-1/3 right-[12%] w-[20rem] h-[20rem] rounded-full bg-[#EF4444]/10 blur-[130px]" />

      {/* Malla geométrica de precisión ultrafina (solo desktop) */}
      <div
        className="hidden lg:block pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.55) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, black 35%, transparent 100%)',
        }}
      />

      {/* ==================== MONOLITO GLASS ESTILO APPLE ==================== */}
      <div className="jrs-card-enter relative z-10 w-full max-w-[440px] lg:max-w-[920px] rounded-[2rem] lg:rounded-[2.4rem] p-[1px] bg-gradient-to-b from-white/25 via-white/10 to-white/[0.04] shadow-2xl lg:shadow-[0_40px_110px_-20px_rgba(0,0,0,0.88)]">
        <div className="relative w-full rounded-[calc(2rem-1px)] lg:rounded-[calc(2.4rem-1px)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-[#071824] lg:bg-[#071824]/90 lg:backdrop-blur-2xl">
          {/* Franja luminosa ultrafina tricolor del logo JRS Cargo en el borde superior */}
          <div className="absolute top-0 inset-x-0 h-[2.5px] z-30 flex">
            <div className="w-[54%] bg-gradient-to-r from-[#12435E] via-[#1C6289] to-[#0B2737]" />
            <div className="w-[28%] bg-gradient-to-r from-[#F59E0B] to-[#FACC15]" />
            <div className="w-[18%] bg-gradient-to-r from-[#EF4444] to-[#F43F5E]" />
          </div>

          {/* ==================== PANEL IZQUIERDO: TELEMETRÍA & MARCA (DESKTOP) ==================== */}
          <div className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 text-white overflow-hidden bg-gradient-to-br from-[#061520] via-[#0B2737] to-[#0F364C]">
            {/* Reflejo especular interno */}
            <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#F59E0B]/12 blur-[80px]" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#EF4444]/10 blur-[90px]" />

            {/* Top: Emblema Apple Squircle + Reloj CR en vivo */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-[1rem] bg-white p-2 shadow-[0_10px_30px_rgba(0,0,0,0.35)] ring-1 ring-white/40 flex items-center justify-center shrink-0">
                  <Image
                    src="/logo.png"
                    alt="JRS Cargo"
                    width={36}
                    height={36}
                    className="object-contain"
                    priority
                  />
                </div>
                <div>
                  <p className="font-bold text-[15px] tracking-tight text-white leading-none">
                    JRS Cargo
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FACC15]/90 mt-1.5">
                    Control Center
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span className="text-[11px] font-mono font-semibold text-slate-200 tabular-nums">
                  {crTime ? `CR ${crTime}` : 'ONLINE'}
                </span>
              </div>
            </div>

            {/* Centro: Titular minimalista estilo Apple + Tarjeta de Telemetría Viva */}
            <div className="relative z-10 my-8 space-y-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400 mb-2.5">
                  Plataforma Operativa
                </p>
                <h2 className="text-[32px] font-semibold tracking-[-0.03em] leading-[1.12] text-white">
                  Logística precisa,{' '}
                  <span className="bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#F87171] bg-clip-text text-transparent">
                    en tiempo real.
                  </span>
                </h2>
                <p className="text-[13.5px] text-slate-300/80 leading-relaxed mt-3 max-w-[340px]">
                  Gestiona bodega, tracking internacional, facturación y clientes desde un entorno rápido y seguro.
                </p>
              </div>

              {/* Widget Glass de Ruta Aérea / Marítima */}
              <div className="rounded-2xl bg-white/[0.05] border border-white/[0.11] p-4 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                <div className="flex items-center justify-between text-[11px] text-slate-300/90 mb-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <Radio size={12} className="text-[#FACC15]" />
                    {activeRoute.channel}
                  </span>
                  <span className="text-[10.5px] font-medium text-emerald-300/90">
                    {activeRoute.status}
                  </span>
                </div>

                {/* Línea de vuelo animada */}
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xl font-bold tracking-tight text-white leading-none font-mono">
                      {activeRoute.originCode}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">{activeRoute.originCity}</p>
                  </div>

                  <div className="flex-1 flex flex-col items-center px-1">
                    <div className="relative w-full h-[2px] bg-white/15 rounded-full overflow-hidden">
                      <div className="jrs-flight-beam absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#FACC15] to-[#EF4444]" />
                    </div>
                    <Plane size={13} className="text-[#FACC15] mt-1.5 rotate-45" />
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-bold tracking-tight text-white leading-none font-mono">
                      {activeRoute.destCode}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">{activeRoute.destCity}</p>
                  </div>
                </div>

                {/* Indicadores de ruta */}
                <div className="flex items-center justify-center gap-1.5 mt-3.5">
                  {ROUTE_TELEMETRY.map((r, i) => (
                    <button
                      key={r.originCode}
                      type="button"
                      onClick={() => setRouteIndex(i)}
                      aria-label={`Ver ruta ${r.originCode}`}
                      className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                        i === routeIndex
                          ? 'w-6 bg-gradient-to-r from-[#F59E0B] to-[#EF4444]'
                          : 'w-1.5 bg-white/20 hover:bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Footer del panel izquierdo: 3 micro-indicadores */}
            <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/[0.08] text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                <Package size={13} className="text-[#F59E0B]" />
                Bodega San Pablo, Heredia
              </span>
              <span className="font-mono text-[10.5px] text-slate-400">
                v2.6 &middot; SSL
              </span>
            </div>
          </div>

          {/* ==================== ENCABEZADO COMPACTO SOLO MÓVIL ==================== */}
          <div className="lg:hidden relative bg-gradient-to-br from-[#061520] via-[#0B2737] to-[#12435E] px-6 pt-6 pb-5 text-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center shrink-0">
                  <Image
                    src="/logo.png"
                    alt="JRS Cargo"
                    width={28}
                    height={28}
                    className="object-contain"
                    priority
                  />
                </div>
                <div>
                  <h1 className="font-bold text-base tracking-tight text-white leading-none">
                    Panel de JRS
                  </h1>
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#FACC15] mt-1">
                    JRS Cargo Costa Rica
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.08] border border-white/10">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-[10.5px] font-mono font-semibold text-slate-200 tabular-nums">
                  {crTime ? crTime.slice(0, 5) : 'CR'}
                </span>
              </div>
            </div>
          </div>

          {/* ==================== PANEL DERECHO: FORMULARIO MINIMALISTA APPLE ==================== */}
          <div className="lg:col-span-6 bg-white/[0.97] p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              {/* Barra superior: Saludo + enlace a sitio web */}
              <div className="flex items-center justify-between mb-7">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 border border-slate-200/70 text-slate-600 text-[11px] font-semibold">
                  <Clock size={12} className="text-[#12435E]" />
                  <span>{greeting}</span>
                </div>

                <Link
                  href="/"
                  className="text-xs font-semibold text-slate-400 hover:text-[#0B2737] transition-colors inline-flex items-center gap-1 group"
                >
                  <span>Sitio web</span>
                  <ArrowUpRight
                    size={13}
                    className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Link>
              </div>

              {/* Título */}
              <div className="mb-7">
                <h1 className="text-[28px] font-bold text-[#0B2737] tracking-[-0.03em] leading-tight">
                  Iniciar Sesión
                </h1>
                <p className="text-[13px] text-slate-500 mt-1.5">
                  Ingresa tu usuario y contraseña para continuar.
                </p>
              </div>

              {/* Formulario */}
              <form onSubmit={handleFormSubmit} className="space-y-4">
                {/* Campo Usuario */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="username"
                    className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.12em] ml-0.5 block"
                  >
                    Usuario
                  </label>
                  <div
                    className={`relative rounded-2xl transition-all duration-200 ${
                      focusedField === 'user'
                        ? 'ring-4 ring-[#12435E]/12 shadow-[0_2px_12px_rgba(18,67,94,0.08)]'
                        : ''
                    }`}
                  >
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <User
                        size={17}
                        className={`transition-colors duration-200 ${
                          focusedField === 'user' ? 'text-[#0B2737]' : 'text-slate-400'
                        }`}
                      />
                    </div>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      value={username}
                      onFocus={() => setFocusedField('user')}
                      onBlur={() => setFocusedField(null)}
                      onChange={e => setUsername(e.target.value)}
                      className="w-full h-[52px] pl-11 pr-4 bg-slate-50/90 border border-slate-200/90 rounded-2xl focus:bg-white focus:border-[#12435E] transition-all duration-200 font-semibold text-[#0B2737] placeholder:text-slate-400 placeholder:font-normal text-base sm:text-[15px] outline-none"
                      placeholder="Nombre de usuario"
                      autoComplete="username"
                      autoCapitalize="words"
                      enterKeyHint="next"
                      required
                    />
                  </div>
                </div>

                {/* Campo Contraseña */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center ml-0.5">
                    <label
                      htmlFor="password"
                      className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.12em]"
                    >
                      Contraseña
                    </label>
                    {capsLockOn && (
                      <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80 inline-flex items-center gap-1">
                        <AlertCircle size={10} /> Bloq Mayús
                      </span>
                    )}
                  </div>
                  <div
                    className={`relative rounded-2xl transition-all duration-200 ${
                      focusedField === 'pass'
                        ? 'ring-4 ring-[#12435E]/12 shadow-[0_2px_12px_rgba(18,67,94,0.08)]'
                        : ''
                    }`}
                  >
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock
                        size={17}
                        className={`transition-colors duration-200 ${
                          focusedField === 'pass' ? 'text-[#0B2737]' : 'text-slate-400'
                        }`}
                      />
                    </div>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onFocus={() => setFocusedField('pass')}
                      onBlur={() => setFocusedField(null)}
                      onKeyUp={checkCapsLock}
                      onKeyDown={checkCapsLock}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full h-[52px] pl-11 pr-12 bg-slate-50/90 border border-slate-200/90 rounded-2xl focus:bg-white focus:border-[#12435E] transition-all duration-200 font-semibold text-[#0B2737] placeholder:text-slate-400 placeholder:font-normal text-base sm:text-[15px] outline-none"
                      placeholder="••••••••"
                      autoComplete="current-password"
                      enterKeyHint="go"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-[#0B2737] transition-colors cursor-pointer"
                      tabIndex={-1}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {/* Mensaje de error / inactividad */}
                {error && (
                  <div className="p-3.5 bg-red-50/90 border border-red-200/80 rounded-2xl flex items-start gap-2.5">
                    <AlertCircle size={16} className="text-[#EF4444] shrink-0 mt-0.5" />
                    <p className="text-red-800 text-xs font-semibold leading-relaxed">{error}</p>
                  </div>
                )}

                {/* Botón principal con brillo sutil estilo Apple */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="group relative w-full h-[54px] rounded-2xl overflow-hidden bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#0B2737] text-white font-semibold text-[15px] tracking-[-0.01em] shadow-[0_14px_32px_-10px_rgba(11,39,55,0.65)] hover:shadow-[0_18px_38px_-10px_rgba(18,67,94,0.78)] active:scale-[0.985] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                  >
                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out" />
                    {isLoading ? (
                      <div className="relative flex items-center gap-2.5">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-[#FACC15] rounded-full animate-spin" />
                        <span>Verificando acceso...</span>
                      </div>
                    ) : (
                      <div className="relative flex items-center gap-2">
                        <span>Entrar al Panel</span>
                        <ArrowRight
                          size={17}
                          className="text-[#FACC15] transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </div>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Pie minimalista de seguridad */}
            <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                <ShieldCheck size={13} className="text-emerald-500 shrink-0" />
                SSL &middot; Cierre auto 6h
              </span>
              <span className="font-mono text-slate-400">
                &copy; {new Date().getFullYear()} JRS Cargo
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
