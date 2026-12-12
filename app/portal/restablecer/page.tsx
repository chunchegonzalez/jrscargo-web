'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';

export default function PortalRestablecerPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const t = new URLSearchParams(window.location.search).get('token') || '';
      setToken(t);
      if (!t) {
        setError('El enlace no contiene un token válido. Solicita uno nuevo.');
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/portal/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDone(true);
        try {
          localStorage.setItem('jrs_portal_last_activity', String(Date.now()));
        } catch {
          // ignore
        }
        setTimeout(() => {
          router.push('/portal');
          router.refresh();
        }, 1200);
      } else {
        setError(data.error || 'No se pudo actualizar la contraseña.');
      }
    } catch {
      setError('Error de conexión. Intenta nuevamente.');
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

        <div className="bg-[#0B2737] px-6 py-5 text-white flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center">
            <Image src="/logo.png" alt="JRS Cargo" width={28} height={28} className="object-contain" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-none">Definir nueva contraseña</h1>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FACC15] mt-1">
              Portal JRS Cargo
            </p>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {done ? (
            <div className="space-y-3 text-center py-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 size={26} />
              </div>
              <h2 className="text-lg font-bold text-[#0B2737]">¡Cuenta lista!</h2>
              <p className="text-xs text-slate-600">
                Tu contraseña quedó guardada de forma segura. Redirigiendo a tu portal...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                  Nueva contraseña (mínimo 8 caracteres)
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-12 pl-10 pr-11 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2737] cursor-pointer"
                  >
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-12 pl-10 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-800 font-medium">
                  <AlertCircle size={15} className="text-[#EF4444] shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full h-12 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'Guardando...' : 'Guardar y entrar al Portal'}</span>
                {!loading && <ArrowRight size={16} className="text-[#FACC15]" />}
              </button>

              <div className="text-center pt-1">
                <Link href="/portal/activar" className="text-xs font-semibold text-[#12435E] hover:underline">
                  ¿Enlace vencido? Solicitar uno nuevo
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
