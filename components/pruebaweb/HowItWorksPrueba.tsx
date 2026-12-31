'use client';

import React, { useEffect, useState } from 'react';
import {
  UserPlus,
  ShoppingBag,
  Box,
  Truck,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Globe2,
  BellRing,
  MapPin,
  Clock,
  ShieldCheck,
  Plane,
  Copy,
  Check,
  Pause,
  Play,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/context/LanguageContext';

type BrandStore = {
  name: string;
  logoSrc: string;
  logoClassName?: string;
};

const POPULAR_BRANDS: BrandStore[] = [
  { name: 'Amazon', logoSrc: '/brands/amazon.png', logoClassName: 'w-4 h-4 rounded-[4px] object-contain' },
  { name: 'Apple', logoSrc: '/brands/apple.svg', logoClassName: 'w-3.5 h-3.5 object-contain' },
  { name: 'Gymshark', logoSrc: '/brands/gymshark.png', logoClassName: 'w-4 h-4 object-contain' },
  { name: 'YoungLA', logoSrc: '/brands/youngla.png', logoClassName: 'w-4 h-4 object-contain' },
  { name: 'Nike', logoSrc: '/brands/nike.svg', logoClassName: 'w-4 h-3.5 object-contain' },
  { name: 'Sephora', logoSrc: '/brands/sephora.png', logoClassName: 'w-4 h-4 rounded-full object-contain' },
  { name: 'Zara', logoSrc: '/brands/zara.svg', logoClassName: 'w-6 h-3.5 object-contain' },
  { name: 'eBay', logoSrc: '/brands/ebay.svg', logoClassName: 'w-6 h-3.5 object-contain' },
  { name: 'SHEIN', logoSrc: '/brands/shein.png', logoClassName: 'w-4 h-4 rounded-[4px] object-contain' },
];

export default function HowItWorksPrueba() {
  const { t, language } = useLanguage();
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [copiedLocker, setCopiedLocker] = useState<boolean>(false);

  const isEn = language === 'en';

  // Avance automático fluido paso a paso (se pausa en hover o si el usuario pausa)
  useEffect(() => {
    if (isPaused || isHovered) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setActiveStep(prev => (prev + 1) % 4);
    }, 4800);
    return () => clearInterval(timer);
  }, [isPaused, isHovered]);

  const handleCopySample = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard?.writeText('8028 NW 14TH ST DORAL MIAMI, FL 33126-1612');
    } catch {
      // ignore clipboard errors
    }
    setCopiedLocker(true);
    setTimeout(() => setCopiedLocker(false), 1800);
  };

  const steps = [
    {
      stepNum: '1',
      number: '01',
      icon: UserPlus,
      title: t.howItWorks.step1Title,
      subtitle: isEn ? 'Free instant registration.' : 'Registro inmediato y sin costo.',
      tag: isEn ? 'Miami • Spain • China' : 'Miami • España • China',
      accentHex: '#0F4763',
      tagClass: 'bg-[#0F4763]/10 text-[#0F4763] border-[#0F4763]/15',
      iconBg: 'bg-gradient-to-br from-[#0F4763] to-[#176082] text-white shadow-md shadow-[#0F4763]/25',
      activeRing: 'border-[#0F4763]/45 shadow-xl shadow-[#0F4763]/10',
      features: [
        isEn ? '100% free registration' : 'Regístrate 100% gratis',
        isEn ? 'Zero setup fees or maintenance' : 'Sin anualidad ni mensualidad',
        isEn ? 'Immediate activation' : 'Activación al instante',
      ],
      footnote: null,
    },
    {
      stepNum: '2',
      number: '02',
      icon: ShoppingBag,
      title: t.howItWorks.step2Title,
      subtitle: isEn ? 'Shop in your favorite stores.' : 'Compra en tus tiendas favoritas.',
      tag: isEn ? 'Top global brands' : 'Marcas exclusivas y más',
      accentHex: '#FF5062',
      tagClass: 'bg-[#FF5062]/10 text-[#D93648] border-[#FF5062]/20',
      iconBg: 'bg-gradient-to-br from-[#FF5062] to-[#E6394E] text-white shadow-md shadow-[#FF5062]/25',
      activeRing: 'border-[#FF5062]/45 shadow-xl shadow-[#FF5062]/10',
      features: [
        isEn ? 'Shop in your favorite online stores.' : 'Compra en tus tiendas online favoritas.',
        isEn ? 'Put your JRS locker as destination.' : 'Coloca tu casillero como destino.',
        isEn ? 'Access US, Europe & China prices.' : 'Aprovecha ofertas y precios de EE.UU.',
      ],
      footnote: null,
    },
    {
      stepNum: '3',
      number: '03',
      icon: Box,
      title: t.howItWorks.step3Title,
      subtitle: isEn ? 'Check-in, inspection & weigh-in.' : 'Ingreso, inspección y pesaje.',
      tag: isEn ? 'Real-time alert' : 'Aviso en tiempo real',
      accentHex: '#E5A620',
      tagClass: 'bg-[#FFCC5A]/25 text-[#8A5A00] border-[#FFCC5A]/60',
      iconBg: 'bg-gradient-to-br from-[#FFCC5A] to-[#F2AE2E] text-[#0F4763] shadow-md shadow-[#FFCC5A]/35',
      activeRing: 'border-[#F2AE2E]/55 shadow-xl shadow-[#FFCC5A]/15',
      features: [
        isEn ? 'We process and inspect your package.' : 'Procesamos e inspeccionamos tu paquete.',
        isEn ? 'Accurate weight and guide check.' : 'Verificación de peso y guía.',
        isEn ? 'Instant notice to your email and account.' : 'Aviso inmediato a tu correo y cuenta.',
      ],
      footnote: null,
    },
    {
      stepNum: '4',
      number: '04',
      icon: Truck,
      title: t.howItWorks.step4Title,
      subtitle: isEn ? 'Pickup in branch or home delivery.' : 'Retiro en sucursal o entrega a domicilio.',
      tag: isEn ? 'GAM & Countrywide' : 'GAM y todo Costa Rica',
      accentHex: '#059669',
      tagClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25',
      activeRing: 'border-emerald-500/45 shadow-xl shadow-emerald-600/10',
      features: [
        isEn ? 'We bring your package to Costa Rica.' : 'Traemos tu paquete a Costa Rica.',
        isEn ? 'Branch pickup or home delivery*.' : 'Entrega a domicilio* o retiro en sucursal.',
        isEn ? 'Clear invoice with official rate.' : 'Estado de cuenta claro con tarifa oficial.',
      ],
      footnote: isEn
        ? '*Home deliveries have an additional cost.'
        : '*Las entregas a domicilio tienen costo adicional.',
    },
  ];

  const progressPct = (activeStep / (steps.length - 1)) * 100;

  return (
    <section
      id="como-funciona"
      className="relative py-16 sm:py-20 lg:py-24 bg-gradient-to-b from-white via-slate-50/60 to-white overflow-hidden"
    >
      {/* Acentos ambientales muy sutiles en fondo blanco */}
      <div className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#0F4763]/[0.03] blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 right-1/5 w-80 h-80 rounded-full bg-[#FFCC5A]/[0.07] blur-3xl" />

      <div className="container-max relative z-10 px-4 sm:px-6 lg:px-8">
        {/* ================= ENCABEZADO ================= */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-3xl mx-auto mb-10 sm:mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-slate-200/90 shadow-sm text-xs font-bold text-[#0F4763] mb-4">
            <Sparkles className="w-3.5 h-3.5 text-[#FF5062]" />
            <span>{isEn ? 'How it works' : 'Cómo funciona'}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black text-[#0F4763] tracking-tight leading-[1.12]">
            {isEn ? (
              <>
                Bring your purchases in{' '}
                <span className="bg-gradient-to-r from-[#FF5062] via-[#F29F05] to-[#FFCC5A] bg-clip-text text-transparent">
                  4 simple steps
                </span>
              </>
            ) : (
              <>
                Trae tus compras en{' '}
                <span className="bg-gradient-to-r from-[#FF5062] via-[#F29F05] to-[#FFCC5A] bg-clip-text text-transparent">
                  4 simples pasos
                </span>
              </>
            )}
          </h2>

          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            {isEn
              ? 'Follow these 4 steps and receive your packages with home delivery* or branch pickup.'
              : 'Sigue estos 4 pasos y recibe tus paquetes con entrega a domicilio* o retiro en sucursal.'}
          </p>
        </motion.div>

        {/* ================= RIEL DE PROGRESO ANIMADO (ESCRITORIO) ================= */}
        <div
          className="max-w-6xl mx-auto"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div className="hidden lg:flex items-center justify-between pt-6 mb-7 px-14 relative">
            {/* Línea base */}
            <div className="absolute left-14 right-14 top-[calc(50%+12px)] -translate-y-1/2 h-[3px] rounded-full bg-slate-200/80 overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#0F4763] via-[#FF5062] to-[#FFCC5A]"
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.55, ease: 'easeInOut' }}
              />
            </div>

            {/* Avión viajero volando limpio ENCIMA del paso activo (nunca tapado por el nodo) */}
            <motion.div
              className="pointer-events-none absolute -top-1 z-30 flex flex-col items-center"
              animate={{
                left: `calc(3.5rem + (100% - 7rem) * ${activeStep / (steps.length - 1)})`,
              }}
              transition={{ duration: 0.55, ease: 'easeInOut' }}
              style={{ marginLeft: '-16px' }}
            >
              <div className="w-8 h-8 rounded-full bg-white border border-[#FF5062]/25 shadow-md shadow-[#0F4763]/10 flex items-center justify-center">
                <Plane className="w-4 h-4 text-[#FF5062] rotate-45" />
              </div>
            </motion.div>

            {/* Nodos de cada paso */}
            {steps.map((step, idx) => {
              const isCurrent = activeStep === idx;
              const isPassed = idx < activeStep;
              return (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  className="relative z-20 group flex flex-col items-center focus:outline-none"
                  aria-label={`Paso ${step.stepNum}: ${step.title}`}
                >
                  <div className="relative flex items-center justify-center">
                    {isCurrent && (
                      <motion.span
                        layoutId="howItWorksNodePulse"
                        className="absolute -inset-1.5 rounded-full bg-[#FF5062]/15 border border-[#FF5062]/30"
                        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                      />
                    )}
                    <span
                      className={`relative w-9 h-9 rounded-full text-xs font-black flex items-center justify-center transition-all duration-300 ${
                        isCurrent
                          ? 'bg-[#0F4763] text-white scale-110 shadow-lg shadow-[#0F4763]/25'
                          : isPassed
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-white text-slate-500 border border-slate-200 group-hover:border-[#0F4763]/40 group-hover:text-[#0F4763]'
                      }`}
                    >
                      {isPassed ? <Check className="w-4 h-4" /> : step.stepNum}
                    </span>
                  </div>
                </button>
              );
            })}

            {/* Control discreto de pausa/reproducción */}
            <button
              type="button"
              onClick={() => setIsPaused(p => !p)}
              className="absolute -right-1 top-[calc(50%+12px)] -translate-y-1/2 w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-[#0F4763] hover:border-slate-300 shadow-sm flex items-center justify-center transition"
              title={isPaused ? 'Reanudar recorrido automático' : 'Pausar recorrido automático'}
              aria-label={isPaused ? 'Reanudar recorrido' : 'Pausar recorrido'}
            >
              {isPaused ? <Play className="w-3 h-3 ml-0.5" /> : <Pause className="w-3 h-3" />}
            </button>
          </div>

          {/* Selector rápido en móvil/tablet */}
          <div className="flex lg:hidden items-center justify-center gap-2 mb-6">
            {steps.map((step, idx) => (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeStep === idx
                    ? 'bg-[#0F4763] text-white shadow-sm'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {step.number}
              </button>
            ))}
          </div>

          {/* ================= 4 TARJETAS DINÁMICAS ================= */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isCurrent = activeStep === idx;

              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.07 }}
                  onClick={() => setActiveStep(idx)}
                  onMouseEnter={() => setActiveStep(idx)}
                  className={`group relative flex flex-col rounded-3xl bg-white border p-5 sm:p-6 cursor-pointer transition-all duration-300 ${
                    isCurrent
                      ? `${step.activeRing} -translate-y-1.5`
                      : 'border-slate-200/80 shadow-sm hover:border-slate-300 hover:-translate-y-0.5'
                  }`}
                >
                  {/* Barra superior animada en la tarjeta activa */}
                  <div
                    className="absolute top-0 left-6 right-6 h-[3px] rounded-b-full transition-all duration-500"
                    style={{
                      backgroundColor: step.accentHex,
                      opacity: isCurrent ? 1 : 0,
                      transform: isCurrent ? 'scaleX(1)' : 'scaleX(0.35)',
                    }}
                  />

                  {/* Fila superior: ícono + tag en 1 sola línea limpia */}
                  <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
                    <motion.div
                      animate={
                        isCurrent
                          ? { scale: [1, 1.08, 1], rotate: idx === 3 ? [0, -4, 4, 0] : [0, 3, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.65 }}
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${step.iconBg}`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={2.2} />
                    </motion.div>

                    <span
                      className={`text-[10.5px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${step.tagClass}`}
                    >
                      {step.tag}
                    </span>
                  </div>

                  {/* Título y subtítulo con altura alineada */}
                  <div className="relative z-10 mb-4 min-h-[60px]">
                    <h3 className="text-[17px] font-black text-[#0F4763] tracking-tight leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{step.subtitle}</p>
                  </div>

                  {/* ================= MINI-WIDGET DINÁMICO POR PASO ================= */}
                  <div className="relative z-10 mb-5 flex-1 flex flex-col">
                    {/* PASO 1: Pase de casillero interactivo */}
                    {idx === 0 && (
                      <div className="flex-1 flex flex-col justify-between rounded-2xl bg-slate-50/90 border border-slate-200/80 p-3.5 transition-colors group-hover:bg-sky-50/40">
                        <div className="flex items-center justify-between gap-1.5 mb-2.5">
                          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-emerald-700 whitespace-nowrap">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                            {isEn ? 'Instant activation' : 'Activación inmediata'}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopySample}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0F4763] bg-white border border-slate-200 hover:border-[#0F4763]/40 px-2 py-0.5 rounded-full transition shrink-0"
                          >
                            {copiedLocker ? (
                              <>
                                <Check className="w-2.5 h-2.5 text-emerald-600" />
                                <span>{isEn ? 'Copied' : 'Listo'}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-2.5 h-2.5" />
                                <span>{isEn ? 'Copy' : 'Copiar'}</span>
                              </>
                            )}
                          </button>
                        </div>
                        <div className="flex items-start gap-2 pt-2 border-t border-slate-200/60">
                          <MapPin className="w-4 h-4 text-[#0F4763] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#0F4763] truncate">
                              JRS-XXXXX • Miami, FL
                            </p>
                            <p className="text-[10.5px] text-slate-500 leading-relaxed mt-0.5">
                              8028 NW 14TH ST DORAL
                              <br />
                              MIAMI, FL 33126-1612
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* PASO 2: Tiendas reales en grilla simétrica 3x3 sin huecos */}
                    {idx === 1 && (
                      <div className="flex-1 flex items-center rounded-2xl bg-slate-50/90 border border-slate-200/80 p-2.5">
                        <div className="grid grid-cols-3 gap-1.5 w-full">
                          {POPULAR_BRANDS.map((brand, bIdx) => (
                            <motion.div
                              key={brand.name}
                              animate={isCurrent ? { y: [0, -2, 0] } : { y: 0 }}
                              transition={{ duration: 0.4, delay: bIdx * 0.035 }}
                              title={brand.name}
                              className="flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl bg-white border border-slate-200/75 shadow-sm hover:border-[#FF5062]/45 hover:scale-105 transition"
                            >
                              <img
                                src={brand.logoSrc}
                                alt={brand.name}
                                className={brand.logoClassName}
                                loading="lazy"
                              />
                              <span className="text-[9.5px] font-bold text-slate-700 leading-none truncate max-w-full">
                                {brand.name}
                              </span>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* PASO 3: Escaneo y verificación en bodega en vivo */}
                    {idx === 2 && (
                      <div className="flex-1 flex flex-col justify-between relative overflow-hidden rounded-2xl bg-amber-50/75 border border-amber-200/80 p-3.5">
                        {/* Línea de escaneo animada cuando está activo */}
                        {isCurrent && (
                          <motion.div
                            className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-amber-300/35 to-transparent"
                            initial={{ left: '-25%' }}
                            animate={{ left: '115%' }}
                            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                          />
                        )}
                        <div className="relative z-10 flex items-start gap-2.5">
                          <div className="w-7 h-7 rounded-xl bg-amber-400/25 text-amber-800 flex items-center justify-center shrink-0">
                            <BellRing className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="text-[10.5px] font-bold text-amber-900/80">
                              {isEn ? 'Warehouse status' : 'Estado en bodega'}
                            </p>
                            <p className="text-xs font-extrabold text-slate-900 mt-0.5 leading-snug">
                              {isEn ? 'Package verified & ready' : 'Paquete verificado y listo'}
                            </p>
                          </div>
                        </div>

                        <div className="relative z-10 mt-3 grid grid-cols-3 gap-1.5">
                          {[
                            isEn ? 'Weight' : 'Pesaje',
                            isEn ? 'Guide' : 'Guía',
                            isEn ? 'Flight' : 'Vuelo',
                          ].map((chip, cIdx) => (
                            <span
                              key={chip}
                              className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10px] font-bold border transition-all duration-300 whitespace-nowrap ${
                                isCurrent
                                  ? 'bg-white text-[#0F4763] border-amber-300 shadow-sm'
                                  : 'bg-white/75 text-slate-600 border-amber-200/70'
                              }`}
                              style={{ transitionDelay: `${cIdx * 80}ms` }}
                            >
                              <Check className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                              <span>{chip}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* PASO 4: Mini-ruta limpia MIA -> SJO -> CR */}
                    {idx === 3 && (
                      <div className="flex-1 flex flex-col justify-between rounded-2xl bg-emerald-50/75 border border-emerald-200/80 p-3.5">
                        <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-emerald-900">
                          <span className="px-1.5 py-0.5 rounded bg-white border border-emerald-200">MIA</span>
                          <div className="relative flex-1 h-4 flex items-center">
                            <div className="w-full h-0.5 border-t border-dashed border-emerald-400" />
                            <motion.span
                              className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-white shadow-sm"
                              animate={isCurrent ? { left: ['4%', '88%'] } : { left: '88%' }}
                              transition={{ duration: 2.4, repeat: isCurrent ? Infinity : 0, ease: 'easeInOut' }}
                            />
                          </div>
                          <span className="px-1.5 py-0.5 rounded bg-white border border-emerald-200">SJO</span>
                          <div className="w-4 h-0.5 border-t border-dashed border-emerald-400" />
                          <span className="px-1.5 py-0.5 rounded bg-[#0F4763] text-white">CR</span>
                        </div>

                        <div className="flex items-start gap-2 pt-2.5 mt-2.5 border-t border-emerald-200/60">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-[10.5px] font-bold text-emerald-800">
                              {isEn ? 'Final destination' : 'Destino final'}
                            </p>
                            <p className="text-xs font-extrabold text-slate-900 leading-snug">
                              {isEn ? 'Delivered in your hands' : 'Entregado en tus manos'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ================= LISTA DE BENEFICIOS ================= */}
                  <ul className="relative z-10 space-y-2 pt-3 border-t border-slate-100">
                    {step.features.map(feat => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-slate-600 leading-snug"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {step.footnote && (
                    <p className="relative z-10 mt-2.5 text-[10px] italic text-slate-400">
                      {step.footnote}
                    </p>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* ================= BANNER CTA INFERIOR PREMIUM ================= */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="mt-8 lg:mt-10 rounded-3xl bg-gradient-to-br from-[#0B2D40] via-[#0F4763] to-[#0A293A] text-white shadow-xl shadow-[#0F4763]/15 relative overflow-hidden"
          >
            {/* Barra tricolor superior muy fina */}
            <div className="h-1 w-full flex">
              <div className="flex-1 bg-[#0F4763]" />
              <div className="flex-1 bg-[#FF5062]" />
              <div className="flex-1 bg-[#FFCC5A]" />
            </div>

            {/* Brillos ambientales */}
            <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-[#FFCC5A]/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full bg-[#FF5062]/15 blur-3xl" />

            <div className="relative z-10 px-6 py-6 sm:px-8 sm:py-7">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
                <div className="flex flex-col sm:flex-row items-center sm:items-start lg:items-center gap-4 text-center sm:text-left">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 text-[#FFCC5A] flex items-center justify-center shrink-0 shadow-inner">
                    <Box className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-extrabold text-[#FFCC5A] uppercase tracking-[0.16em] block">
                      {isEn ? 'Ready to get started?' : '¿Listo para empezar?'}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-0.5">
                      {isEn ? 'Open your free locker' : 'Abre tu casillero gratis'}
                    </h3>
                    <p className="text-white/80 text-xs sm:text-sm mt-1 max-w-xl">
                      {isEn
                        ? 'Get your shipping addresses in Miami, Spain, and China instantly and start shopping with transparent rates.'
                        : 'Obtén tus direcciones en Miami, España y China al instante y empieza a comprar con tarifas transparentes.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto shrink-0">
                  <a
                    href="/portal/registro"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto h-11 px-6 rounded-xl bg-gradient-to-r from-[#FFCC5A] to-[#FFB422] hover:brightness-105 text-[#0B2D40] font-black text-sm inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/20 active:scale-[0.98]"
                  >
                    <span>{t.footer.createLocker}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>

                  <a
                    href="#cotizador"
                    className="w-full sm:w-auto h-11 px-5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors border border-white/20"
                  >
                    <Clock className="w-4 h-4 text-[#FFCC5A]" />
                    <span>{isEn ? 'Calculate shipping' : 'Calcular mi envío'}</span>
                  </a>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs text-white/85">
                <div className="flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#FFCC5A] shrink-0" />
                  <span>{isEn ? 'Zero monthly fee' : 'Sin mensualidades'}</span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <Globe2 className="w-3.5 h-3.5 text-[#FFCC5A] shrink-0" />
                  <span>{isEn ? 'USA • Spain • China' : 'EE.UU. • España • China'}</span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#FFCC5A] shrink-0" />
                  <span>
                    {isEn ? 'Home delivery*' : 'Entrega a domicilio*'}{' '}
                    <span className="text-[10px] text-white/60 font-normal">
                      ({isEn ? 'extra fee' : 'costo adicional'})
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FFCC5A] shrink-0" />
                  <span>{isEn ? 'Customs advice' : 'Asesoría aduanal'}</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
