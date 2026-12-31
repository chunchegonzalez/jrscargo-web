'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  ArrowUpRight,
  ShieldCheck,
  Clock,
  Package,
  Plane,
  Ship,
  Globe,
  Lock,
  Search,
  Loader2,
  CheckCircle2,
  Calculator,
  Building2,
  Send,
  UserPlus,
  ShoppingBag,
  Warehouse,
  Truck,
  ChevronDown,
  Star,
  Sparkles,
  Zap,
  Tag,
  AlertCircle,
  Box,
  Scale,
} from 'lucide-react';
import { rates, kgToLb, cmToCubicFeet, WHATSAPP_NUMBER, EMAIL, INSTAGRAM_URL } from '@/data/rates';
import { getActiveSeasonalCampaign, type SeasonalCampaign } from '@/lib/campaigns';
import DynamicOrbitalHub, { type HubOriginKey } from '@/components/pruebaweb/DynamicOrbitalHub';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const STORE_BRANDS = [
  { name: 'Amazon', src: '/brands/amazon.png' },
  { name: 'Apple', src: '/brands/apple.svg' },
  { name: 'Nike', src: '/brands/nike.svg' },
  { name: 'eBay', src: '/brands/ebay.svg' },
  { name: 'Shein', src: '/brands/shein.png' },
  { name: 'Zara', src: '/brands/zara.svg' },
  { name: 'Sephora', src: '/brands/sephora.png' },
  { name: 'Gymshark', src: '/brands/gymshark.png' },
  { name: 'YoungLA', src: '/brands/youngla.png' },
];

const TICKER_ITEMS = [
  { icon: Zap, text: 'CONEXIÓN DIRECTA A COSTA RICA' },
  { icon: ShieldCheck, text: 'ENVÍOS 100% GARANTIZADOS' },
  { icon: ShieldCheck, text: 'DESPACHOS PRIORITARIOS EN MIAMI' },
  { icon: Tag, text: 'TARIFAS EXCLUSIVAS DE IMPORTACIÓN' },
];

const TESTIMONIALS = [
  {
    name: 'Carlos M.',
    role: 'Cliente frecuente · Heredia',
    quote:
      'Mis paquetes de Amazon llegan rapidísimo y siempre puedo ver en qué etapa están desde el portal. Cero cobros sorpresa.',
  },
  {
    name: 'Andrea V.',
    role: 'Emprendedora · Tienda en línea',
    quote:
      'Traemos inventario semanal por aéreo y marítimo. La atención por WhatsApp y el orden en las facturas hacen toda la diferencia.',
  },
  {
    name: 'Roberto S.',
    role: 'Importador comercial · San José',
    quote:
      'Consolidamos carga pesada desde Miami por marítimo y ahorramos mucho frente a envíos individuales. Muy cumplidos.',
  },
];

const FAQS = [
  {
    q: '¿Tiene algún costo abrir o mantener mi casillero en JRS Cargo?',
    a: 'No. Abrir y mantener tu casillero en Miami, Madrid y China es 100% gratis ($0). Solo pagas cuando traes tus paquetes.',
  },
  {
    q: '¿Cuánto tarda en llegar un paquete aéreo desde Miami a Costa Rica?',
    a: 'El tiempo estimado de tránsito aéreo desde que el paquete ingresa a nuestra bodega en Miami es de 3 a 5 días hábiles.',
  },
  {
    q: '¿Cuándo conviene elegir envío marítimo en lugar de aéreo?',
    a: `El servicio marítimo desde Miami ($${rates.usaSea}/ft³) es ideal para cajas grandes, repuestos, equipo pesado o compras voluminosas.`,
  },
  {
    q: '¿Cómo sé cuándo llega mi paquete a bodega?',
    a: 'Desde el Portal de Clientes ves tus paquetes en tiempo real, recibes avisos por correo y puedes consultar el tracking aquí mismo.',
  },
  {
    q: '¿Puedo comprar en tiendas de China?',
    a: 'Sí. Antes de enviar tu compra a nuestra bodega en China, contacta a un agente de JRS Cargo por WhatsApp para validar que el producto pueda transportarse.',
  },
];

export default function PruebaWebEditorialPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [campaign, setCampaign] = useState<SeasonalCampaign | null>(null);

  // Rastreo en vivo
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState<{
    found: boolean;
    tracking?: string;
    status?: string;
    description?: string;
    weight?: string;
    date?: string;
    message?: string;
  } | null>(null);

  // Filtro tarifas
  const [rateFilter, setRateFilter] = useState<'all' | 'air' | 'sea'>('all');

  // Cotizador interactivo real (conectado a data/rates.ts + /api/exchange-rate)
  const [origin, setOrigin] = useState<HubOriginKey>('USA');
  const [service, setService] = useState<'Air' | 'Sea'>('Air');
  const [weightUnit, setWeightUnit] = useState<'lb' | 'kg'>('lb');
  const [weight, setWeight] = useState('3');
  const [seaMethod, setSeaMethod] = useState<'ft3' | 'dimensions'>('ft3');
  const [ft3, setFt3] = useState('2');
  const [dimL, setDimL] = useState('40');
  const [dimW, setDimW] = useState('35');
  const [dimH, setDimH] = useState('30');
  const [exchangeRate, setExchangeRate] = useState(505);

  // FAQ y Contacto
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setCampaign(getActiveSeasonalCampaign());
    fetch('/api/exchange-rate')
      .then(r => r.json())
      .then(d => {
        if (d?.success && Number(d.rate) > 0) setExchangeRate(Number(d.rate));
      })
      .catch(() => {});
  }, []);

  // Revelado dinámico al scroll con GSAP ScrollTrigger
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const blocks = gsap.utils.toArray<HTMLElement>('[data-reveal]');
      blocks.forEach(el => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.7,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const handleSelectRoute = (nextOrigin: HubOriginKey, nextService: 'Air' | 'Sea') => {
    setOrigin(nextOrigin);
    setService(nextOrigin === 'USA' ? nextService : 'Air');
    const el = document.getElementById('cotizador');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const quoteResult = useMemo(() => {
    if (service === 'Air') {
      const raw = Math.max(0, parseFloat(weight) || 0);
      const lb = weightUnit === 'kg' ? kgToLb(raw) : raw;
      const rate =
        origin === 'USA'
          ? rates.usaAir
          : origin === 'Spain'
          ? rates.spainAir
          : rates.chinaAir;
      const usd = lb * rate;
      return {
        usd,
        crc: Math.round(usd * exchangeRate),
        rate,
        unitLabel: 'USD / lb',
        detail: weightUnit === 'kg' ? `${raw} kg (≈ ${lb.toFixed(2)} lb)` : `${raw} lb`,
        eta:
          origin === 'USA'
            ? '3–5 días hábiles'
            : origin === 'Spain'
            ? '5–8 días hábiles'
            : '7–12 días hábiles',
      };
    } else {
      const vol =
        seaMethod === 'ft3'
          ? Math.max(0, parseFloat(ft3) || 0)
          : cmToCubicFeet(
              Math.max(0, parseFloat(dimL) || 0),
              Math.max(0, parseFloat(dimW) || 0),
              Math.max(0, parseFloat(dimH) || 0)
            );
      const usd = vol * rates.usaSea;
      return {
        usd,
        crc: Math.round(usd * exchangeRate),
        rate: rates.usaSea,
        unitLabel: 'USD / ft³',
        detail:
          seaMethod === 'ft3'
            ? `${vol.toFixed(2)} ft³`
            : `${dimL || 0}×${dimW || 0}×${dimH || 0} cm (≈ ${vol.toFixed(2)} ft³)`,
        eta: '12–18 días hábiles',
      };
    }
  }, [origin, service, weight, weightUnit, seaMethod, ft3, dimL, dimW, dimH, exchangeRate]);

  const originLabel =
    origin === 'USA' ? 'Estados Unidos (Miami)' : origin === 'Spain' ? 'España (Madrid)' : 'China';

  const waQuoteUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola JRS CARGO, quiero confirmar una cotización:\n• Origen: ${originLabel}\n• Servicio: ${
      service === 'Air' ? 'Aéreo' : 'Marítimo'
    }\n• Medida: ${quoteResult.detail}\n• Tarifa: $${quoteResult.rate} ${
      quoteResult.unitLabel
    }\n• Estimado web: $${quoteResult.usd.toFixed(2)} USD`
  )}`;

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackingQuery.trim();
    if (!clean) return;
    setTrackingLoading(true);
    setTrackingResult(null);
    try {
      const res = await fetch(`/api/tracking-public?tracking=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data.found) {
        setTrackingResult({
          found: true,
          tracking: data.trackingNumber || clean,
          status: data.status || 'En proceso',
          description: data.description || data.consignee || 'Paquete registrado en JRS Cargo',
          weight: data.weight ? String(data.weight) : undefined,
          date: data.updatedAt || data.receivedDate || undefined,
        });
      } else {
        setTrackingResult({
          found: false,
          message:
            'Aún no encontramos este tracking registrado en bodega. Si ya compraste, puedes prealertarlo desde tu portal.',
        });
      }
    } catch {
      setTrackingResult({
        found: false,
        message: 'No pudimos consultar en este momento. Intenta de nuevo en unos segundos.',
      });
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) return;
    setContactSending(true);
    setContactFeedback(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      if (res.ok) {
        setContactFeedback({
          ok: true,
          text: 'Mensaje enviado correctamente. Un asesor de JRS Cargo te responderá pronto.',
        });
        setContactForm({ name: '', email: '', phone: '', message: '' });
      } else {
        setContactFeedback({
          ok: false,
          text: 'No pudimos enviar el mensaje. Escríbenos directo por WhatsApp al +506 7260 1238.',
        });
      }
    } catch {
      setContactFeedback({
        ok: false,
        text: 'Error de conexión. Contáctanos por WhatsApp al +506 7260 1238.',
      });
    } finally {
      setContactSending(false);
    }
  };

  const rateCards = [
    {
      id: 'usa-air',
      origin: 'USA' as HubOriginKey,
      service: 'Air' as const,
      type: 'air' as const,
      badge: 'Más popular',
      title: 'Aéreo Estados Unidos',
      price: `$${rates.usaAir}`,
      unit: '/ lb',
      eta: '3–5 días hábiles',
      desc: 'Casillero en Miami con vuelos frecuentes y entregas ágiles en Costa Rica.',
      featured: true,
    },
    {
      id: 'usa-sea',
      origin: 'USA' as HubOriginKey,
      service: 'Sea' as const,
      type: 'sea' as const,
      badge: 'Carga pesada',
      title: 'Marítimo Estados Unidos',
      price: `$${rates.usaSea}`,
      unit: '/ ft³',
      eta: '12–18 días hábiles',
      desc: 'Ideal para cajas grandes, repuestos, mobiliario y compras voluminosas.',
      featured: false,
    },
    {
      id: 'spain-air',
      origin: 'Spain' as HubOriginKey,
      service: 'Air' as const,
      type: 'air' as const,
      badge: 'Europa',
      title: 'Aéreo España',
      price: `$${rates.spainAir}`,
      unit: '/ lb',
      eta: '5–8 días hábiles',
      desc: 'Compra en Zara, El Corte Inglés, Mango y tiendas europeas directo a CR.',
      featured: false,
    },
    {
      id: 'china-air',
      origin: 'China' as HubOriginKey,
      service: 'Air' as const,
      type: 'air' as const,
      badge: 'Asia',
      title: 'Aéreo China',
      price: `$${rates.chinaAir}`,
      unit: '/ lb',
      eta: '7–12 días hábiles',
      desc: 'Validación previa del producto con un agente JRS antes de despachar.',
      featured: false,
    },
  ].filter(r => rateFilter === 'all' || r.type === rateFilter);

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-white text-slate-900 antialiased selection:bg-[#FFCC5A] selection:text-[#0F4763]"
    >
      <style jsx>{`
        @keyframes jrsMarquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .jrs-marquee-track {
          display: flex;
          width: max-content;
          animation: jrsMarquee 26s linear infinite;
        }
        .jrs-marquee-track:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-marquee-track {
            animation: none;
          }
        }
      `}</style>

      {/* Banner de campaña temporal si hay alguna activa */}
      {campaign && (
        <div className="bg-[#0F4763] text-white px-4 py-2 text-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase text-[#0F4763]"
                style={{ backgroundColor: campaign.accentColor }}
              >
                {campaign.badge}
              </span>
              <Sparkles size={13} style={{ color: campaign.accentColor }} className="shrink-0" />
              <span className="font-medium text-white/95">{campaign.headline}</span>
            </div>
            <Link
              href={campaign.ctaHref}
              className="font-bold text-[#FFCC5A] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>{campaign.ctaLabel}</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      )}

      {/* ==================== NAVBAR BLANCA EDITORIAL ==================== */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <Link href="/pruebaweb" className="inline-flex items-center shrink-0">
            <Image
              src="/logo.png"
              alt="JRS Cargo"
              width={118}
              height={40}
              className="h-8 sm:h-9 w-auto object-contain"
              priority
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-xs sm:text-[13px] font-semibold text-slate-600">
            <a href="#inicio" className="text-[#0F4763] font-bold">Inicio</a>
            <a href="#rastreo" className="hover:text-[#0F4763] transition-colors">Rastreo</a>
            <a href="#tarifas" className="hover:text-[#0F4763] transition-colors">Tarifas</a>
            <a href="#cotizador" className="hover:text-[#0F4763] transition-colors">Cotizador</a>
            <a href="#como-funciona" className="hover:text-[#0F4763] transition-colors">Cómo funciona</a>
            <a href="#contacto" className="hover:text-[#0F4763] transition-colors">Contacto</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/portal/login"
              className="h-10 px-3.5 rounded-full text-xs font-bold text-[#0F4763] hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Iniciar sesión</span>
            </Link>
            <Link
              href="/portal/registro"
              className="h-10 px-4 sm:px-5 rounded-full bg-[#0F4763] hover:bg-[#14597B] text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-all hover:-translate-y-0.5"
            >
              <Package size={14} className="text-[#FFCC5A]" />
              <span>Crear casillero</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ==================== 1. HERO BLANCO EDITORIAL + HUB ORBITAL DINÁMICO ==================== */}
      <section id="inicio" className="relative overflow-hidden pt-10 sm:pt-16 pb-14 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Izquierda: Titular bold editorial + CTAs + Confianza (6 cols) */}
            <div className="lg:col-span-6 space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-black tracking-tight leading-[1.03] text-[#0F4763]">
                Tus compras del mundo,{' '}
                <span className="text-[#FF5062]">más cerca de</span>{' '}
                Costa Rica.
              </h1>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-0.5 text-[#FF5062]">
                  {[0, 1, 2, 3, 4].map(i => (
                    <Star key={i} size={15} fill="#FF5062" />
                  ))}
                </div>
                <span className="text-xs sm:text-sm font-semibold text-slate-600">
                  +10,000 entregas exitosas
                </span>
              </div>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
                Compra en Estados Unidos, España o China y nosotros nos encargamos de traer tus paquetes a Costa Rica de forma sencilla, rápida y segura.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/portal/registro"
                  className="h-12 px-6 rounded-xl bg-[#0F4763] hover:bg-[#14597B] text-white font-bold text-sm inline-flex items-center gap-2 shadow-[0_12px_28px_rgba(15,71,99,0.22)] transition-all hover:-translate-y-0.5"
                >
                  <span>Crear casillero gratis</span>
                  <ArrowRight size={15} />
                </Link>
                <a
                  href="#cotizador"
                  className="h-12 px-6 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0F4763] font-bold text-sm inline-flex items-center gap-2 shadow-sm transition-all hover:-translate-y-0.5"
                >
                  <Calculator size={15} />
                  <span>Calcular mi envío</span>
                </a>
              </div>

              {/* Tiendas destacadas */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-base font-extrabold text-slate-400 tracking-tight">
                <span className="hover:text-[#0F4763] transition-colors">Amazon</span>
                <span className="hover:text-[#0F4763] transition-colors">eBay</span>
                <span className="hover:text-[#0F4763] transition-colors">AliExpress</span>
                <span className="hover:text-[#0F4763] transition-colors">SHEIN</span>
              </div>

              {/* WhatsApp directo */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-slate-500">
                <span>¿Tienes dudas?</span>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-slate-700 hover:text-emerald-800 font-semibold transition-colors"
                >
                  <Phone size={13} className="text-emerald-600" />
                  <span>Hablar por WhatsApp (+506 7260 1238)</span>
                </a>
              </div>
            </div>

            {/* Derecha: Hub Orbital Interactivo Dinámico (6 cols) */}
            <div className="lg:col-span-6">
              <DynamicOrbitalHub onSelectRoute={handleSelectRoute} />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== CINTA / MARQUESINA ANIMADA ==================== */}
      <div className="bg-[#061824] text-white py-3.5 overflow-hidden border-y border-white/10">
        <div className="jrs-marquee-track items-center gap-10">
          {[...TICKER_ITEMS, ...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={`${item.text}-${idx}`}
                className="inline-flex items-center gap-2.5 text-[11px] font-bold tracking-[0.16em] text-slate-200 whitespace-nowrap"
              >
                <Icon size={13} className="text-[#FFCC5A] shrink-0" />
                <span>{item.text}</span>
                <span className="text-white/20 pl-6">|</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================== 2. RASTREO EN VIVO ==================== */}
      <section id="rastreo" data-reveal className="py-14 sm:py-16 bg-[#F8FAFC] border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_14px_40px_-15px_rgba(15,71,99,0.1)] p-6 sm:p-9 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                  Rastreo en tiempo real
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#0F4763] mt-1">
                  ¿Dónde viene tu paquete?
                </h2>
              </div>
              <Link
                href="/portal/login"
                className="text-xs font-bold text-[#0F4763] hover:underline inline-flex items-center gap-1"
              >
                <span>Ver todos mis paquetes</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>

            <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={trackingQuery}
                  onChange={e => setTrackingQuery(e.target.value)}
                  placeholder="Ingresa tu tracking (Amazon, USPS, UPS, FedEx o guía JRS)..."
                  className="w-full h-12 pl-11 pr-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 outline-none transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={trackingLoading}
                className="h-12 px-7 rounded-xl bg-[#0F4763] hover:bg-[#14597B] text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 shrink-0 transition-colors"
              >
                {trackingLoading ? <Loader2 size={16} className="animate-spin" /> : <Package size={16} className="text-[#FFCC5A]" />}
                <span>Rastrear paquete</span>
              </button>
            </form>

            {trackingResult && (
              <div
                className={`p-4 rounded-2xl border text-xs sm:text-sm ${
                  trackingResult.found
                    ? 'bg-emerald-50/70 border-emerald-200 text-slate-800'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {trackingResult.found ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-[#0F4763]">{trackingResult.tracking}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#0F4763] text-[#FFCC5A] text-xs font-bold">
                          {trackingResult.status}
                        </span>
                      </div>
                      <p className="text-slate-700">{trackingResult.description}</p>
                    </div>
                    <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
                  </div>
                ) : (
                  <p>{trackingResult.message}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 3. TARIFAS OFICIALES ==================== */}
      <section id="tarifas" data-reveal className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                Tarifas claras
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0F4763]">
                Elige la modalidad ideal para tu envío
              </h2>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200/80">
              {(
                [
                  { id: 'all' as const, label: 'Todas' },
                  { id: 'air' as const, label: 'Aéreo' },
                  { id: 'sea' as const, label: 'Marítimo' },
                ]
              ).map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRateFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    rateFilter === f.id
                      ? 'bg-[#0F4763] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#0F4763]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {rateCards.map(item => (
              <div
                key={item.id}
                className={`rounded-3xl p-6 flex flex-col justify-between gap-6 border transition-all duration-200 hover:-translate-y-1.5 ${
                  item.featured
                    ? 'bg-[#0F4763] text-white border-[#0F4763] shadow-[0_20px_50px_-15px_rgba(15,71,99,0.45)]'
                    : 'bg-white text-slate-900 border-slate-200/90 hover:border-[#0F4763]/40 shadow-sm hover:shadow-lg'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        item.featured
                          ? 'bg-white/15 text-[#FFCC5A]'
                          : 'bg-slate-100 text-[#0F4763]'
                      }`}
                    >
                      {item.type === 'sea' ? <Ship size={18} /> : item.origin === 'USA' ? <Plane size={18} /> : <Globe size={18} />}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                        item.featured
                          ? 'bg-[#FFCC5A] text-[#0F4763]'
                          : 'bg-[#FF5062]/10 text-[#FF5062]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className={`text-base font-bold ${item.featured ? 'text-white' : 'text-[#0F4763]'}`}>
                      {item.title}
                    </h3>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-3xl font-black tabular-nums">{item.price}</span>
                      <span className={`text-xs font-semibold ${item.featured ? 'text-sky-200' : 'text-slate-400'}`}>
                        {item.unit}
                      </span>
                    </div>
                    <p className={`text-[11px] font-bold mt-1 ${item.featured ? 'text-[#FFCC5A]' : 'text-[#FF5062]'}`}>
                      {item.eta}
                    </p>
                  </div>

                  <p className={`text-xs leading-relaxed ${item.featured ? 'text-sky-100/85' : 'text-slate-500'}`}>
                    {item.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectRoute(item.origin, item.service)}
                  className={`h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    item.featured
                      ? 'bg-[#FF5062] hover:bg-[#ff3b4f] text-white'
                      : 'bg-slate-100 hover:bg-[#0F4763] text-[#0F4763] hover:text-white'
                  }`}
                >
                  <span>Cotizar esta tarifa</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 4. COTIZADOR VISUAL INTERACTIVO ==================== */}
      <section id="cotizador" data-reveal className="py-16 sm:py-20 bg-[#F8FAFC] border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-white border border-slate-200/90 shadow-[0_20px_60px_-20px_rgba(15,71,99,0.12)] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                  Cotizador en vivo
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0F4763]">
                  Calcula el costo de tu envío
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Selecciona origen, modalidad y peso o dimensiones para obtener tu estimado al instante.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'USA' as const, label: 'Estados Unidos', sub: 'Miami' },
                    { id: 'Spain' as const, label: 'España', sub: 'Madrid' },
                    { id: 'China' as const, label: 'China', sub: 'Asia' },
                  ]
                ).map(o => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setOrigin(o.id);
                      if (o.id !== 'USA') setService('Air');
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      origin === o.id
                        ? 'bg-[#0F4763] text-white border-[#0F4763] shadow-sm'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-[#0F4763]/40'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-extrabold">{o.label}</span>
                    <span className={`block text-[11px] ${origin === o.id ? 'text-[#FFCC5A]' : 'text-slate-400'}`}>
                      {o.sub}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setService('Air')}
                  className={`h-11 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    service === 'Air'
                      ? 'bg-[#0F4763]/10 border-[#0F4763] text-[#0F4763]'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Plane size={15} />
                  <span>Aéreo</span>
                </button>
                <button
                  type="button"
                  disabled={origin !== 'USA'}
                  onClick={() => setService('Sea')}
                  className={`h-11 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
                    origin !== 'USA'
                      ? 'bg-slate-50 border-slate-200 text-slate-300 cursor-not-allowed'
                      : service === 'Sea'
                      ? 'bg-[#0F4763]/10 border-[#0F4763] text-[#0F4763] cursor-pointer'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 cursor-pointer'
                  }`}
                >
                  <Ship size={15} />
                  <span>Marítimo {origin !== 'USA' ? '(Solo USA)' : ''}</span>
                </button>
              </div>

              {service === 'Air' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                      <Scale size={13} className="text-[#0F4763]" /> Peso estimado
                    </span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                      {(['lb', 'kg'] as const).map(u => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setWeightUnit(u)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase cursor-pointer ${
                            weightUnit === u ? 'bg-[#0F4763] text-white' : 'text-slate-500'
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min="1"
                      max="50"
                      step="1"
                      value={Math.min(50, Math.max(1, parseFloat(weight) || 1))}
                      onChange={e => setWeight(e.target.value)}
                      className="flex-1 accent-[#FF5062] cursor-pointer"
                    />
                    <div className="relative w-28 shrink-0">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={weight}
                        onChange={e => setWeight(e.target.value.replace(/[^0-9.]/g, ''))}
                        className="w-full h-11 pl-3 pr-9 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-base font-black text-[#0F4763] tabular-nums outline-none"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 uppercase">
                        {weightUnit}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                      <Box size={13} className="text-[#0F4763]" /> Volumen marítimo
                    </span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setSeaMethod('ft3')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          seaMethod === 'ft3' ? 'bg-[#0F4763] text-white' : 'text-slate-500'
                        }`}
                      >
                        Pies³
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeaMethod('dimensions')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          seaMethod === 'dimensions' ? 'bg-[#0F4763] text-white' : 'text-slate-500'
                        }`}
                      >
                        Medidas (cm)
                      </button>
                    </div>
                  </div>

                  {seaMethod === 'ft3' ? (
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="1"
                        max="20"
                        step="0.5"
                        value={Math.min(20, Math.max(1, parseFloat(ft3) || 1))}
                        onChange={e => setFt3(e.target.value)}
                        className="flex-1 accent-[#FF5062] cursor-pointer"
                      />
                      <div className="relative w-28 shrink-0">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ft3}
                          onChange={e => setFt3(e.target.value.replace(/[^0-9.]/g, ''))}
                          className="w-full h-11 pl-3 pr-9 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-base font-black text-[#0F4763] tabular-nums outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                          ft³
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { label: 'Largo (cm)', val: dimL, set: setDimL },
                        { label: 'Ancho (cm)', val: dimW, set: setDimW },
                        { label: 'Alto (cm)', val: dimH, set: setDimH },
                      ].map(d => (
                        <div key={d.label}>
                          <span className="block text-[10.5px] font-semibold text-slate-500 mb-1">{d.label}</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={d.val}
                            onChange={e => d.set(e.target.value.replace(/[^0-9.]/g, ''))}
                            className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-sm font-bold text-[#0F4763] tabular-nums outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {origin === 'China' && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    Para envíos desde China contacta primero a un agente de JRS Cargo para validar si el producto puede transportarse.
                  </span>
                </div>
              )}
            </div>

            {/* Resultado en bloque azul corporativo #0F4763 */}
            <div className="lg:col-span-5 rounded-2xl bg-[#0F4763] text-white p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-sky-100/80 pb-3 border-b border-white/15">
                  <span>{originLabel}</span>
                  <span className="font-bold text-[#FFCC5A]">
                    ${quoteResult.rate} {quoteResult.unitLabel}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-sky-100/75">Total estimado</span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-black tabular-nums">
                      ${quoteResult.usd.toFixed(2)}
                    </span>
                    <span className="text-sm font-bold text-[#FFCC5A]">USD</span>
                  </div>
                  <p className="text-xs text-sky-100/75 mt-1 tabular-nums">
                    ≈ ₡{quoteResult.crc.toLocaleString('es-CR')} CRC · T.C. ₡{exchangeRate}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/15 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-sky-100/75">Medida</span>
                    <span className="font-bold tabular-nums">{quoteResult.detail}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sky-100/75">Tránsito estimado</span>
                    <span className="font-bold text-[#FFCC5A]">{quoteResult.eta}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={waQuoteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <Phone size={15} />
                  <span>Confirmar por WhatsApp</span>
                </a>
                <Link
                  href="/portal/registro"
                  className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Crear casillero gratis</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 5. CÓMO FUNCIONA + TIENDAS REALES ==================== */}
      <section id="como-funciona" data-reveal className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
              Así de simple
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0F4763]">
              Cómo funciona tu casillero JRS Cargo
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { num: '01', icon: UserPlus, title: 'Abre tu casillero', desc: 'Regístrate gratis y obtén tus direcciones en Miami, Madrid y China.' },
              { num: '02', icon: ShoppingBag, title: 'Compra en línea', desc: 'Usa tu dirección JRS en Amazon, Apple, Nike, Shein, Zara y miles más.' },
              { num: '03', icon: Warehouse, title: 'Recibimos y despachamos', desc: 'Notificamos llegada a bodega y gestionamos aduanas hacia Costa Rica.' },
              { num: '04', icon: Truck, title: 'Recibe en Costa Rica', desc: 'Retira en Heredia o solicita entrega a domicilio en todo el país.' },
            ].map(step => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-3xl bg-[#F8FAFC] border border-slate-200/80 hover:border-[#0F4763]/35 p-6 space-y-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-2xl bg-[#0F4763] text-[#FFCC5A] flex items-center justify-center shadow-sm">
                      <Icon size={20} />
                    </span>
                    <span className="font-mono text-2xl font-black text-slate-200">{step.num}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#0F4763]">{step.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>

          {/* 9 Logos reales de tiendas */}
          <div className="pt-4 space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-slate-400 text-center">
              Compra en tus tiendas favoritas
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
              {STORE_BRANDS.map(brand => (
                <div
                  key={brand.name}
                  className="h-14 rounded-2xl bg-white border border-slate-200/80 px-3 py-2 flex items-center justify-center shadow-sm transition-transform duration-200 hover:-translate-y-1"
                  title={brand.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={brand.src} alt={brand.name} className="max-h-7 max-w-full object-contain" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 6. EMPRESAS & MAYORISTAS ==================== */}
      <section data-reveal className="py-14 sm:py-16 bg-[#F8FAFC] border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0F4763] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 shadow-xl">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-[#FFCC5A]">
                <Building2 size={13} />
                <span>Empresas y Mayoristas</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
                ¿Importas mercancía para tu negocio?
              </h2>
              <p className="text-sm text-sky-100/85 leading-relaxed">
                Ofrecemos tarifas preferenciales por volumen, consolidación aérea y marítima, facturación electrónica y asesoría dedicada para empresas en Costa Rica.
              </p>
            </div>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                'Hola JRS Cargo, deseo información sobre tarifas corporativas / mayoristas.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-6 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#0F4763] font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shrink-0 transition-transform hover:-translate-y-0.5"
            >
              <span>Solicitar tarifa corporativa</span>
              <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </section>

      {/* ==================== 7. TESTIMONIOS + FAQ ==================== */}
      <section data-reveal className="py-16 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                Opiniones reales
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0F4763]">
                La confianza de nuestros clientes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {TESTIMONIALS.map(item => (
                <div
                  key={item.name}
                  className="rounded-3xl bg-[#F8FAFC] border border-slate-200/80 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-[#FF5062]">
                      {[0, 1, 2, 3, 4].map(i => (
                        <Star key={i} size={13} fill="#FF5062" />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200/80">
                    <p className="text-xs font-extrabold text-[#0F4763]">{item.name}</p>
                    <p className="text-[11px] text-slate-400">{item.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="max-w-4xl mx-auto rounded-3xl bg-[#F8FAFC] border border-slate-200/80 p-6 sm:p-10 space-y-5">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                Preguntas frecuentes
              </span>
              <h3 className="text-2xl font-black text-[#0F4763]">Resolvemos tus dudas</h3>
            </div>
            <div className="divide-y divide-slate-200/80">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-sm font-bold text-[#0F4763]">{item.q}</span>
                      <ChevronDown
                        size={16}
                        className={`text-[#FF5062] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed pr-6">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 8. CONTACTO + MAPA HEREDIA ==================== */}
      <section id="contacto" data-reveal className="py-16 sm:py-20 bg-[#F8FAFC] border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-9 space-y-5 shadow-sm">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                Contacto
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#0F4763]">Escríbenos</h2>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={e => setContactForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Tu nombre"
                  className="h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-sm text-slate-900 outline-none"
                />
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={e => setContactForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="Correo electrónico"
                  className="h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-sm text-slate-900 outline-none"
                />
              </div>
              <input
                type="tel"
                value={contactForm.phone}
                onChange={e => setContactForm(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="Teléfono / WhatsApp (opcional)"
                className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-sm text-slate-900 outline-none"
              />
              <textarea
                rows={4}
                required
                value={contactForm.message}
                onChange={e => setContactForm(prev => ({ ...prev, message: e.target.value }))}
                placeholder="¿En qué podemos ayudarte?"
                className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0F4763] text-sm text-slate-900 outline-none resize-none"
              />
              {contactFeedback && (
                <p
                  className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl border ${
                    contactFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {contactFeedback.text}
                </p>
              )}
              <button
                type="submit"
                disabled={contactSending}
                className="h-11 px-6 rounded-xl bg-[#0F4763] hover:bg-[#14597B] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
              >
                {contactSending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                <span>Enviar mensaje</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 rounded-3xl bg-white border border-slate-200/90 p-6 sm:p-9 flex flex-col justify-between gap-5 shadow-sm">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF5062]">
                Ubicación
              </span>
              <h3 className="text-2xl font-black text-[#0F4763]">San Pablo de Heredia, CR</h3>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 h-60 bg-slate-100">
              <iframe
                title="Ubicación JRS Cargo Heredia"
                src="https://www.google.com/maps?q=San%20Pablo%20de%20Heredia%2C%20Costa%20Rica&output=embed"
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-2.5 font-semibold text-[#0F4763] transition-colors"
              >
                <Phone size={15} className="text-emerald-600 shrink-0" />
                <span>+506 7260 1238</span>
              </a>
              <a
                href={`mailto:${EMAIL}`}
                className="p-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center gap-2.5 font-semibold text-[#0F4763] transition-colors"
              >
                <Mail size={15} className="text-[#FF5062] shrink-0" />
                <span>{EMAIL}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER EJECUTIVO ==================== */}
      <footer className="bg-[#061824] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="lg:col-span-4 space-y-4">
              <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white shadow-md">
                <Image
                  src="/logo.png"
                  alt="JRS CARGO"
                  width={120}
                  height={40}
                  className="h-8 w-auto object-contain"
                />
                <div className="border-l border-slate-200 pl-3">
                  <span className="block text-sm font-black tracking-tight text-[#0F4763] leading-none">
                    JRS CARGO
                  </span>
                  <span className="block text-[11px] font-semibold text-slate-500 mt-0.5">
                    Logística Internacional
                  </span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm">
                Conectamos Costa Rica con el mundo mediante soluciones de transporte aéreo y marítimo diseñadas para hacer tus compras internacionales más simples.
              </p>
              <div className="flex items-center gap-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[#FF5062]" /> Seguro y directo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} className="text-[#FFCC5A]" /> Rastreo 24/7
                </span>
              </div>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A] mb-4">
                Servicios
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li><a href="#tarifas" className="hover:text-white transition-colors">Aéreo Estados Unidos</a></li>
                <li><a href="#tarifas" className="hover:text-white transition-colors">Marítimo Estados Unidos</a></li>
                <li><a href="#tarifas" className="hover:text-white transition-colors">Aéreo España</a></li>
                <li><a href="#tarifas" className="hover:text-white transition-colors">Aéreo China</a></li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A] mb-4">
                Clientes
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li><Link href="/casillero" className="hover:text-white transition-colors">Casillero en Miami</Link></li>
                <li><Link href="/portal/registro" className="hover:text-white transition-colors">Crear casillero</Link></li>
                <li><Link href="/portal/login" className="hover:text-white transition-colors">Iniciar sesión</Link></li>
                <li><a href="#rastreo" className="hover:text-white transition-colors">Rastreo</a></li>
                <li><a href="#cotizador" className="hover:text-white transition-colors">Cotizador</a></li>
              </ul>
            </div>

            <div className="lg:col-span-4">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A] mb-4">
                Contacto
              </h3>
              <div className="space-y-2">
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Phone size={14} className="text-[#FFCC5A] shrink-0" />
                    <span>+506 7260 1238</span>
                  </span>
                  <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                </a>
                <a
                  href={`mailto:${EMAIL}`}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Mail size={14} className="text-[#FF5062] shrink-0" />
                    <span>{EMAIL}</span>
                  </span>
                  <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <MapPin size={14} className="text-[#FFCC5A] shrink-0" />
                    <span>San Pablo de Heredia · @jrscargocr</span>
                  </span>
                  <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>JRS CARGO S.A. © 2026–2027. Todos los derechos reservados.</p>
            <div className="flex flex-wrap items-center gap-5">
              <Link href="/politica-de-privacidad" className="hover:text-white transition-colors">
                Política de privacidad
              </Link>
              <Link href="/terminos-y-condiciones" className="hover:text-white transition-colors">
                Términos y condiciones
              </Link>
              <Link href="/admin/login" className="inline-flex items-center gap-1 hover:text-[#FFCC5A] transition-colors">
                <Lock size={11} />
                <span>Admin</span>
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
