'use client';

import React, { useEffect, useState } from 'react';
import { X, Clock, Calendar, CheckCircle2, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { isChristmasNoticeExpired } from '@/lib/portal-auth';

export const CHRISTMAS_NOTICE_SESSION_KEY = 'jrs_portal_christmas_package_notice_seen_v1';

interface ChristmasPackageNoticePopupProps {
  /** Modo vista previa controlada desde el panel administrativo */
  forceOpen?: boolean;
  onForceClose?: () => void;
  /** Solo se muestra automáticamente si el usuario autenticado es cliente */
  enabledForCurrentUser?: boolean;
}

export default function ChristmasPackageNoticePopup({
  forceOpen,
  onForceClose,
  enabledForCurrentUser = true,
}: ChristmasPackageNoticePopupProps) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [autoOpen, setAutoOpen] = useState(false);

  const isPreviewMode = forceOpen !== undefined;
  const isOpen = isPreviewMode ? Boolean(forceOpen) : autoOpen;

  const handleClose = () => {
    if (isPreviewMode) {
      onForceClose?.();
      return;
    }
    try {
      sessionStorage.setItem(CHRISTMAS_NOTICE_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setAutoOpen(false);
  };

  useEffect(() => {
    if (isPreviewMode || !enabledForCurrentUser) return;
    if (typeof window === 'undefined') return;
    if (isChristmasNoticeExpired()) return;

    try {
      if (sessionStorage.getItem(CHRISTMAS_NOTICE_SESSION_KEY) === '1') {
        return;
      }
    } catch {
      // ignore storage read errors
    }

    let cancelled = false;
    let showTimer: number | undefined;

    const checkNoticeStatus = async () => {
      try {
        const res = await fetch('/api/portal/notice', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data?.enabled === true && !isChristmasNoticeExpired()) {
          showTimer = window.setTimeout(() => {
            if (cancelled || isChristmasNoticeExpired()) return;
            try {
              sessionStorage.setItem(CHRISTMAS_NOTICE_SESSION_KEY, '1');
            } catch {
              // ignore storage write errors
            }
            setAutoOpen(true);
          }, 450);
        }
      } catch {
        // fail silently so portal experience is unaffected
      }
    };

    checkNoticeStatus();

    return () => {
      cancelled = true;
      if (showTimer !== undefined) {
        window.clearTimeout(showTimer);
      }
    };
  }, [isPreviewMode, enabledForCurrentUser]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isPreviewMode]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jrs-christmas-notice-title"
      className="fixed inset-0 z-[95] bg-[#041019]/70 backdrop-blur-sm flex items-center justify-center p-3.5 sm:p-5"
      onClick={handleClose}
    >
      <style jsx global>{`
        @keyframes jrsNoticeModalEnter {
          from {
            opacity: 0;
            transform: translate3d(0, 14px, 0) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        .jrs-notice-modal-enter {
          animation: jrsNoticeModalEnter 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-notice-modal-enter {
            animation: none;
          }
        }
      `}</style>

      <div
        className="jrs-notice-modal-enter relative w-full max-w-[520px] max-h-[92dvh] flex flex-col rounded-3xl bg-white border border-slate-200/90 shadow-[0_28px_80px_-16px_rgba(6,22,33,0.55)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Barra tricolor característica de JRS Cargo */}
        <div className="flex h-1.5 w-full shrink-0">
          <div className="w-[54%] bg-[#12435E]" />
          <div className="w-[28%] bg-[#FACC15]" />
          <div className="w-[18%] bg-[#EF4444]" />
        </div>

        {/* Encabezado identidad JRS Cargo */}
        <div className="relative shrink-0 bg-gradient-to-br from-[#061621] via-[#0B2737] to-[#12435E] text-white px-5 sm:px-7 pt-5 pb-5 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(250,204,21,0.20) 0%, rgba(250,204,21,0) 70%)',
            }}
          />

          <button
            type="button"
            onClick={handleClose}
            aria-label={isEn ? 'Close notice' : 'Cerrar aviso'}
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>

          <div className="relative z-10 pr-9 space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/35 text-[#FDE047] text-[10.5px] font-extrabold uppercase tracking-[0.12em]">
              <Sparkles size={11} className="text-[#FACC15]" />
              {isEn ? 'Holiday Season · Miami Warehouse' : 'Temporada Navideña · Bodega Miami'}
            </span>

            <h2
              id="jrs-christmas-notice-title"
              className="text-lg sm:text-[1.3rem] font-extrabold tracking-tight leading-snug text-white"
            >
              {isEn
                ? '📦 Important notice regarding package registration'
                : '📦 Aviso importante sobre el registro de paquetes'}
            </h2>
          </div>
        </div>

        {/* Contenido principal */}
        <div className="px-5 sm:px-7 py-5 space-y-4 overflow-y-auto text-[13.5px] sm:text-sm text-slate-600 leading-relaxed">
          <p>
            {isEn ? (
              <>
                Due to the high volume of packages received during this Christmas season, packages may not appear registered in our system on the same day they arrive at our{' '}
                <strong className="font-bold text-[#0B2737]">Miami warehouse</strong>.
              </>
            ) : (
              <>
                Debido al alto volumen de paquetes recibidos durante esta temporada navideña, es posible que estos no aparezcan registrados en nuestro sistema el mismo día de su recepción en la{' '}
                <strong className="font-bold text-[#0B2737]">bodega de Miami</strong>.
              </>
            )}
          </p>

          {/* Tarjetas destacadas de plazos y fechas importantes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-amber-50/90 border border-amber-200/90 p-3.5 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200/80 flex items-center justify-center text-amber-700 shrink-0">
                <Clock size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800">
                  {isEn ? 'Registration timeframe' : 'Plazo de registro'}
                </p>
                <p className="text-sm font-extrabold text-[#0B2737] mt-0.5">
                  {isEn ? '1 to 2 weeks' : 'Entre 1 y 2 semanas'}
                </p>
                <p className="text-[11px] text-amber-900/75 leading-tight mt-0.5">
                  {isEn ? 'From reception date' : 'A partir de la recepción'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0B2737]/[0.04] border border-[#12435E]/20 p-3.5 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B2737] flex items-center justify-center text-[#FACC15] shrink-0">
                <Calendar size={18} />
              </div>
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#12435E]">
                  {isEn ? 'Delivery goal' : 'Meta prioritaria'}
                </p>
                <p className="text-sm font-extrabold text-[#0B2737] mt-0.5">
                  {isEn ? 'Before December 24' : 'Antes del 24 de diciembre'}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                  {isEn ? 'Maximum operational effort' : 'Agilizando todos los procesos'}
                </p>
              </div>
            </div>
          </div>

          <p>
            {isEn ? (
              <>
                The registration and update process may take{' '}
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-100/90 text-[#0B2737] font-extrabold">
                  between 1 and 2 weeks
                </span>{' '}
                from the date of reception.
              </>
            ) : (
              <>
                El proceso de registro y actualización puede tardar{' '}
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-amber-100/90 text-[#0B2737] font-extrabold">
                  entre 1 y 2 semanas
                </span>{' '}
                a partir de la fecha de recepción.
              </>
            )}
          </p>

          <p>
            {isEn ? (
              <>
                We are making every possible effort to speed up our processes and ensure that as many packages as possible arrive{' '}
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#0B2737]/10 text-[#0B2737] font-extrabold">
                  before December 24
                </span>
                .
              </>
            ) : (
              <>
                Estamos realizando todos los esfuerzos posibles para agilizar nuestros procesos y lograr que la mayor cantidad de paquetes llegue{' '}
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#0B2737]/10 text-[#0B2737] font-extrabold">
                  antes del 24 de diciembre
                </span>
                .
              </>
            )}
          </p>

          <div className="rounded-2xl bg-sky-50/80 border border-sky-200/70 px-4 py-3 text-center">
            <p className="text-[13.5px] sm:text-sm font-bold text-[#0B2737]">
              {isEn
                ? 'Thank you for your patience and understanding. 💙'
                : 'Agradecemos su paciencia y comprensión. 💙'}
            </p>
          </div>
        </div>

        {/* Pie con acción principal */}
        <div className="shrink-0 px-5 sm:px-7 py-4 bg-slate-50/80 border-t border-slate-200/70 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <p className="text-[11px] text-slate-400 text-center sm:text-left">
            {isPreviewMode
              ? 'Vista previa del aviso para clientes'
              : isEn
              ? 'This notice is shown once per session.'
              : 'Este aviso se muestra una vez por sesión.'}
          </p>
          <button
            type="button"
            onClick={handleClose}
            className="w-full sm:w-auto h-11 px-6 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all duration-200 active:scale-[0.98] cursor-pointer"
          >
            <CheckCircle2 size={16} className="text-[#FACC15]" />
            <span>{isEn ? 'Understood' : 'Entendido'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
