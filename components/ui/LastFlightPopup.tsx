'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, Plane, Calendar, ArrowRight, Bell, Sparkles } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { useLanguage } from '@/context/LanguageContext';

// Vigente hasta el 18 de diciembre de 2026 23:59:59 hora Costa Rica (UTC-6)
const LAST_FLIGHT_DEADLINE_MS = Date.parse('2026-12-18T23:59:59-06:00');
const SEEN_DATE_STORAGE_KEY = 'jrs_last_flight_2026_seen_date';
const WHATSAPP_NUMBER = '50672601238';

function getCostaRicaTodayKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Costa_Rica',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const cr = new Date(Date.now() - 6 * 60 * 60 * 1000);
    return cr.toISOString().slice(0, 10);
  }
}

function computeCountdown(): { days: string; hours: string; minutes: string; seconds: string; expired: boolean } {
  const diff = LAST_FLIGHT_DEADLINE_MS - Date.now();
  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', expired: true };
  }
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return { days: pad(d), hours: pad(h), minutes: pad(m), seconds: pad(s), expired: false };
}

export default function LastFlightPopup() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [isOpen, setIsOpen] = useState(false);
  const [countdown, setCountdown] = useState(() => computeCountdown());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (Date.now() > LAST_FLIGHT_DEADLINE_MS) return;

    const todayKey = getCostaRicaTodayKey();
    try {
      const lastSeen = window.localStorage.getItem(SEEN_DATE_STORAGE_KEY);
      if (lastSeen === todayKey) return;
    } catch {
      // ignore storage read errors
    }

    const showTimer = window.setTimeout(() => {
      if (Date.now() > LAST_FLIGHT_DEADLINE_MS) return;
      setCountdown(computeCountdown());
      setIsOpen(true);
      try {
        window.localStorage.setItem(SEEN_DATE_STORAGE_KEY, todayKey);
      } catch {
        // ignore storage write errors
      }
    }, 1200);

    return () => window.clearTimeout(showTimer);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => {
      const next = computeCountdown();
      setCountdown(next);
      if (next.expired) {
        setIsOpen(false);
      }
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  if (!isOpen || countdown.expired) return null;

  const whatsappMsg = isEn
    ? 'Hi JRS Cargo! I saw the Last Flight of the Year (December 18) announcement and would like to know the cutoff date to receive my packages in Miami.'
    : '¡Hola JRS Cargo! Vi el aviso del Último Vuelo del Año (18 de diciembre) y quisiera consultar la fecha límite de recepción en bodega Miami.';
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappMsg)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jrs-last-flight-title"
      className="fixed inset-0 z-[90] bg-[#041019]/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setIsOpen(false)}
    >
      <style jsx global>{`
        @keyframes jrsPopupEnter {
          from { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.96); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes jrsPopupPlaneFly {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(-14deg); }
          50% { transform: translate3d(10px, -8px, 0) rotate(-11deg); }
        }
        @keyframes jrsPopupDash {
          from { stroke-dashoffset: 36; }
          to { stroke-dashoffset: 0; }
        }
        .jrs-popup-enter {
          animation: jrsPopupEnter 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .jrs-popup-plane {
          animation: jrsPopupPlaneFly 3.2s ease-in-out infinite;
        }
        .jrs-popup-dash {
          stroke-dasharray: 5 7;
          animation: jrsPopupDash 2s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-popup-enter, .jrs-popup-plane, .jrs-popup-dash { animation: none; }
        }
      `}</style>

      <div
        className="jrs-popup-enter relative w-full max-w-[440px] rounded-[2rem] bg-gradient-to-br from-[#061621] via-[#0B2737] to-[#12435E] text-white border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Barra tricolor superior */}
        <div className="flex h-1.5 w-full">
          <div className="w-[52%] bg-[#12435E]" />
          <div className="w-[28%] bg-[#FACC15]" />
          <div className="w-[20%] bg-[#EF4444]" />
        </div>

        {/* Destellos ambientales suaves */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(250,204,21,0.22) 0%, rgba(250,204,21,0) 70%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(239,68,68,0.16) 0%, rgba(239,68,68,0) 70%)',
          }}
        />

        {/* Ruta aérea animada de fondo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 440 220"
          fill="none"
          className="pointer-events-none absolute top-14 inset-x-0 w-full h-44 opacity-35"
        >
          <path
            d="M -10 190 Q 170 155 405 38"
            stroke="#FACC15"
            strokeWidth="2"
            strokeLinecap="round"
            className="jrs-popup-dash"
          />
        </svg>

        {/* Botón cerrar */}
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label={isEn ? 'Close announcement' : 'Cerrar aviso'}
          className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        <div className="relative z-10 p-6 sm:p-7 text-center space-y-5">
          {/* Logo + Badge Aviso Importante */}
          <div className="flex flex-col items-center gap-3">
            <div className="inline-flex items-center px-3.5 py-2 rounded-2xl bg-white/95 shadow-lg ring-1 ring-white/40">
              <Image
                src="/logo.png"
                alt="JRS CARGO"
                width={118}
                height={42}
                className="w-auto h-7 object-contain"
              />
            </div>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EF4444] text-white text-[11px] font-extrabold uppercase tracking-[0.14em] shadow-md shadow-red-500/30">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              {isEn ? 'Important Notice' : 'Aviso Importante'}
            </span>
          </div>

          {/* Titular + Fecha Protagonista con Avión Animado */}
          <div className="space-y-1.5">
            <h2
              id="jrs-last-flight-title"
              className="text-lg sm:text-xl font-black uppercase tracking-wider text-white"
            >
              {isEn ? 'Last Flight of the Year' : 'Último Vuelo del Año'}
            </h2>

            <div className="relative inline-flex items-center justify-center gap-3 py-1">
              <div className="text-center">
                <p className="text-6xl sm:text-7xl font-black leading-none tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#F59E0B] drop-shadow-[0_6px_18px_rgba(250,204,21,0.3)] tabular-nums">
                  18
                </p>
                <p className="text-base sm:text-lg font-black uppercase tracking-[0.22em] text-[#FDE047] mt-1">
                  {isEn ? 'December' : 'De Diciembre'}
                </p>
              </div>

              <div className="jrs-popup-plane w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-lg">
                <Plane size={24} className="text-[#FACC15]" />
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xs mx-auto pt-1">
              {isEn
                ? 'Plan your shipments ahead of time. Ask us about the cutoff date for Miami warehouse reception.'
                : 'Planificá tus envíos con anticipación. Consultanos la fecha límite de recepción en bodega Miami.'}
            </p>
          </div>

          {/* Cuenta regresiva en vivo */}
          <div className="rounded-2xl bg-white/[0.07] border border-white/15 p-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200 mb-2 inline-flex items-center gap-1.5">
              <Calendar size={11} className="text-[#FACC15]" />
              <span>{isEn ? 'Time remaining for last flight' : 'Tiempo restante para el último vuelo'}</span>
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { value: countdown.days, label: isEn ? 'Days' : 'Días' },
                { value: countdown.hours, label: isEn ? 'Hrs' : 'Horas' },
                { value: countdown.minutes, label: isEn ? 'Min' : 'Min' },
                { value: countdown.seconds, label: isEn ? 'Sec' : 'Seg' },
              ].map(unit => (
                <div
                  key={unit.label}
                  className="rounded-xl bg-[#061621]/70 border border-white/10 py-2 px-1"
                >
                  <p className="text-lg sm:text-xl font-black text-white tabular-nums leading-none">
                    {unit.value}
                  </p>
                  <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 mt-1">
                    {unit.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Acciones directas */}
          <div className="space-y-2.5 pt-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="group w-full h-11 rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] hover:from-[#16A34A] hover:to-[#15803D] text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-600/25 inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            >
              <FaWhatsapp size={17} />
              <span>{isEn ? 'Check Cutoff Date on WhatsApp' : 'Consultar fecha límite por WhatsApp'}</span>
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/portal/prealertas"
                onClick={() => setIsOpen(false)}
                className="h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Bell size={13} className="text-[#FACC15]" />
                <span>{isEn ? 'Pre-alert now' : 'Hacer prealerta'}</span>
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="h-10 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Sparkles size={13} className="text-sky-300" />
                <span>{isEn ? 'Got it' : 'Entendido'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
