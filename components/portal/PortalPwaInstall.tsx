'use client';

import React, { useEffect, useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, X, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let swRegisteredOnce = false;

export default function PortalPwaInstall({
  variant = 'login',
}: {
  variant?: 'login' | 'sidebar';
}) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true); // ocultar hasta confirmar en cliente
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Registrar Service Worker del portal (habilita instalación nativa en Android)
    if (!swRegisteredOnce && 'serviceWorker' in navigator) {
      swRegisteredOnce = true;
      navigator.serviceWorker
        .register('/sw-portal.js', { scope: '/portal' })
        .catch(() => {
          // ignore SW registration failure in private browsing
        });
    }

    const nav = window.navigator as Navigator & { standalone?: boolean };
    const standalone =
      Boolean(nav.standalone) ||
      window.matchMedia('(display-mode: standalone)').matches;
    setIsStandalone(standalone);

    const ua = nav.userAgent || '';
    const iosDetected =
      /iPhone|iPad|iPod/i.test(ua) ||
      (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    setIsIos(iosDetected);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalledNow(true);
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (isStandalone && !installedNow) return null;

  // Solo mostrar si es Android con prompt listo o iPhone/iPad (o recién instalada)
  const canInstall = Boolean(deferredPrompt) || isIos;
  if (!canInstall && !installedNow) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setInstalledNow(true);
          setDeferredPrompt(null);
        }
      } catch {
        // ignore
      }
      return;
    }
    if (isIos) {
      setShowIosGuide(true);
    }
  };

  if (installedNow) {
    return (
      <div
        className={
          variant === 'sidebar'
            ? 'w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-200 bg-emerald-500/15 border border-emerald-400/25'
            : 'w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200'
        }
      >
        <CheckCircle2 size={14} className="shrink-0" />
        <span>{isEn ? 'JRS Cargo App installed!' : '¡App JRS Cargo instalada!'}</span>
      </div>
    );
  }

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#FDE047] bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#FACC15]/25 transition-colors cursor-pointer"
        >
          <Download size={15} className="text-[#FACC15] shrink-0" />
          <span>{isEn ? 'Install Mobile App' : 'Instalar App en Celular'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#0B2737]/[0.06] hover:bg-[#0B2737]/10 border border-[#0B2737]/15 text-left transition-colors active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#0B2737] text-[#FACC15] flex items-center justify-center shrink-0 shadow-sm">
              <Smartphone size={15} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#0B2737] leading-tight">
                {isEn ? 'Install JRS Cargo App' : 'Instalar App JRS Cargo'}
              </p>
              <p className="text-[10.5px] text-slate-500 truncate">
                {isIos
                  ? isEn
                    ? 'Add to iPhone Home Screen'
                    : 'Agregala a tu pantalla de inicio en iPhone'
                  : isEn
                  ? '1-tap install for Android'
                  : 'Instalación rápida en Android (1 toque)'}
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#0B2737] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
            <Download size={11} className="text-[#FACC15]" />
            <span>{isEn ? 'Install' : 'Instalar'}</span>
          </span>
        </button>
      )}

      {/* Guía visual rápida para iPhone / iPad (iOS Safari) */}
      {showIosGuide && (
        <div
          className="fixed inset-0 z-[100] bg-[#071B27]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-200 text-slate-900"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0B2737] to-[#12435E] px-5 py-4 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Smartphone size={18} className="text-[#FACC15]" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">
                    {isEn ? 'Install on iPhone / iPad' : 'Instalar en iPhone / iPad'}
                  </h3>
                  <p className="text-[10.5px] text-slate-300">Safari · 2 pasos rápidos</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs text-slate-700">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="w-8 h-8 rounded-xl bg-sky-100 text-[#12435E] flex items-center justify-center shrink-0">
                  <Share size={16} />
                </span>
                <div>
                  <p className="font-bold text-[#0B2737]">
                    {isEn ? '1. Tap the Share button' : '1. Tocá el botón Compartir'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isEn
                      ? 'Located at the bottom bar of Safari (square with an arrow pointing up).'
                      : 'Está en la barra inferior de Safari (el cuadrado con la flecha hacia arriba).'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <PlusSquare size={16} />
                </span>
                <div>
                  <p className="font-bold text-[#0B2737]">
                    {isEn ? '2. Tap "Add to Home Screen"' : '2. Tocá "Agregar a pantalla de inicio"'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {isEn
                      ? 'Then tap "Add" and JRS Cargo will open full-screen like a native app.'
                      : 'Luego tocá "Agregar" y JRS Cargo abrirá a pantalla completa como una app.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="w-full h-10 rounded-xl bg-[#0B2737] text-white font-bold text-xs cursor-pointer"
              >
                {isEn ? 'Got it' : 'Entendido'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
