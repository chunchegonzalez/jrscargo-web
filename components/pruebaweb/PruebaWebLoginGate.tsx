'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, ArrowRight, ShieldCheck, LogOut } from 'lucide-react';

export function PruebaWebLoginGate() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/pruebaweb/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setError(data.error || 'Contraseña incorrecta.');
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError('No se pudo verificar el acceso. Intenta de nuevo.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-900/5 overflow-hidden">
        {/* Barra superior corporativa */}
        <div className="h-1.5 w-full flex">
          <div className="flex-1 bg-[#0F4763]" />
          <div className="flex-1 bg-[#FF5062]" />
          <div className="flex-1 bg-[#FFCC5A]" />
        </div>

        <div className="p-8 sm:p-10">
          <div className="flex flex-col items-center text-center mb-7">
            <img
              src="/logo.png"
              alt="JRS Cargo"
              className="h-11 w-auto object-contain mb-5"
            />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-[#0F4763] text-xs font-bold uppercase tracking-wider mb-3">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF5062]" />
              Entorno Privado
            </div>
            <h1 className="text-2xl font-black text-[#0F4763] tracking-tight">
              Acceso a Pruebas Web
            </h1>
            <p className="text-sm text-slate-500 mt-1.5">
              Ingresa la contraseña de administrador para visualizar y editar la versión de pruebas.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="pruebaweb-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pruebaweb-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Ingresa la contraseña"
                  autoFocus
                  autoComplete="current-password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-[#0F4763] font-semibold placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:bg-white focus:border-[#0F4763] focus:ring-2 focus:ring-[#0F4763]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0F4763] transition"
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-xs font-semibold text-[#FF5062] bg-[#FF5062]/10 border border-[#FF5062]/20 rounded-xl px-3.5 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !password.trim()}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0F4763] hover:bg-[#0B354A] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md shadow-[#0F4763]/20 transition"
            >
              <span>{loading ? 'Verificando...' : 'Ingresar a /pruebaweb'}</span>
              {!loading && <ArrowRight className="w-4 h-4 text-[#FFCC5A]" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function PruebaWebLogoutBadge() {
  const router = useRouter();
  const [closing, setClosing] = useState(false);

  const handleLogout = async () => {
    if (closing) return;
    setClosing(true);
    try {
      await fetch('/api/pruebaweb/auth', { method: 'DELETE' });
    } finally {
      router.refresh();
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-[60] inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#0F4763]/95 text-white text-xs font-semibold shadow-lg shadow-slate-900/20 border border-white/15 backdrop-blur-md">
      <span className="w-2 h-2 rounded-full bg-[#FFCC5A] animate-pulse" />
      <span>Modo Pruebas (/pruebaweb)</span>
      <button
        type="button"
        onClick={handleLogout}
        disabled={closing}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 hover:bg-[#FF5062] text-white transition"
        title="Bloquear entorno de pruebas"
      >
        <LogOut className="w-3 h-3" />
        <span>{closing ? '...' : 'Bloquear'}</span>
      </button>
    </div>
  );
}
