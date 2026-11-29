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
} from 'lucide-react';

export default function PortalLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Portal de Clientes | JRS Cargo';
    }
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('inactive') === '1') {
        setError('Tu sesión se cerró automáticamente por inactividad. Ingresa de nuevo.');
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/portal/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        try {
          localStorage.setItem('jrs_portal_last_activity', String(Date.now()));
        } catch {
          // ignore
        }
        router.push('/portal');
        router.refresh();
      } else {
        setError(data.error || 'No se pudo iniciar sesión. Verifica tus datos.');
      }
    } catch {
      setError('Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#040D14] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-32 w-[30rem] h-[30rem] rounded-full bg-[#12435E]/40 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-44 -right-32 w-[30rem] h-[30rem] rounded-full bg-[#F59E0B]/14 blur-[140px]" />

      <div className="relative z-10 w-full max-w-[440px] rounded-[2rem] bg-white shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] border border-white/15 overflow-hidden">
        <div className="flex h-1 w-full">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#EF4444]" />
        </div>

        <div className="bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#12435E] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm">
              <Image src="/logo.png" alt="JRS Cargo" width={32} height={32} className="object-contain" priority />
            </div>
            <div>
              <h1 className="font-bold text-base tracking-tight leading-none">Portal de Clientes</h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FACC15] mt-1">
                JRS Cargo Costa Rica
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1"
          >
            <span>Inicio</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-[#0B2737] tracking-tight">Iniciar Sesión</h2>
            <p className="text-xs text-slate-500 mt-1">
              Consulta tus paquetes, crea prealertas y revisa tus direcciones de casillero.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label htmlFor="portal-email" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="portal-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="portal-pass" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Contraseña
                </label>
                <Link
                  href="/portal/recuperar"
                  className="text-[11px] font-semibold text-[#12435E] hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="portal-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pl-10 pr-11 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none transition-all"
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
              <span>{loading ? 'Ingresando...' : 'Ingresar a mi Portal'}</span>
              {!loading && <ArrowRight size={16} className="text-[#FACC15]" />}
            </button>
          </form>

          {/* Activación para clientes existentes */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
            <p className="text-xs font-bold text-[#0B2737] flex items-center gap-1.5">
              <UserCheck size={15} className="text-amber-600" />
              ¿Ya eres cliente de JRS Cargo?
            </p>
            <p className="text-[11.5px] text-slate-600 leading-relaxed">
              Si es tu primera vez en el nuevo portal, activa tu cuenta con tu correo registrado para crear tu contraseña segura.
            </p>
            <Link
              href="/portal/activar"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2737] hover:text-[#12435E] underline"
            >
              Activar mi cuenta ahora →
            </Link>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
              <ShieldCheck size={13} className="text-emerald-500" />
              Conexión segura SSL
            </span>
            <span>&copy; {new Date().getFullYear()} JRS Cargo</span>
          </div>
        </div>
      </div>
    </div>
  );
}
