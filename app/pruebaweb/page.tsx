'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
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
  Building2,
  Send,
  UserPlus,
  ShoppingBag,
  Warehouse,
  Truck,
  ChevronDown,
  Star,
  Sparkles,
  FileCheck2,
  Headphones,
} from 'lucide-react';
import { rates, WHATSAPP_NUMBER, EMAIL, INSTAGRAM_URL } from '@/data/rates';
import { getActiveSeasonalCampaign, type SeasonalCampaign } from '@/lib/campaigns';
import GlobalRoutesMap, { type RouteOriginKey } from '@/components/pruebaweb/GlobalRoutesMap';
import InteractiveQuoteStudio from '@/components/pruebaweb/InteractiveQuoteStudio';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

const Hero3DStage = dynamic(
  () => import('@/components/pruebaweb/Hero3DStage'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[360px] sm:h-[430px] lg:h-[470px] rounded-3xl bg-[#0A2D40]/75 border border-white/15 animate-pulse" />
    ),
  }
);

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

const TESTIMONIALS = [
  {
    name: 'Carlos M.',
    role: 'Cliente frecuente · Heredia',
    quote:
      'Mis paquetes de Amazon llegan súper rápido y siempre sé exactamente en qué etapa están desde el portal. Cero cobros sorpresa.',
  },
  {
    name: 'Andrea V.',
    role: 'Emprendedora · Tienda en línea',
    quote:
      'Usamos el servicio aéreo y marítimo para traer inventario semanal. La atención por WhatsApp y la claridad en las facturas hacen toda la diferencia.',
  },
  {
    name: 'Roberto S.',
    role: 'Importador comercial · San José',
    quote:
      'Consolidamos carga pesada desde Miami por vía marítima y ahorramos muchísimo frente a envíos individuales. Muy ordenados y cumplidos.',
  },
];

const FAQS = [
  {
    q: '¿Tiene algún costo abrir o mantener mi casillero en JRS Cargo?',
    a: 'No. La apertura y mantenimiento de tu casillero en Miami, Madrid y China es 100% gratis ($0). Únicamente pagas cuando traes tus paquetes.',
  },
  {
    q: '¿Cuánto tarda en llegar un paquete aéreo desde Miami a Costa Rica?',
    a: 'El tiempo estimado de tránsito aéreo desde que el paquete ingresa a nuestra bodega en Miami es de 3 a 5 días hábiles.',
  },
  {
    q: '¿Cuándo conviene elegir envío marítimo en lugar de aéreo?',
    a: 'El servicio marítimo desde Miami ($30/ft³) es ideal para cajas grandes, repuestos, equipo pesado o compras voluminosas donde el costo por libra sería más alto.',
  },
  {
    q: '¿Cómo sé cuándo llega mi paquete a bodega?',
    a: 'Desde el Portal de Clientes puedes ver tus paquetes en tiempo real, recibir notificaciones por correo y consultar el estado exacto en cualquier momento.',
  },
  {
    q: '¿Puedo comprar en tiendas de China?',
    a: 'Sí. Antes de enviar tu compra a nuestra bodega en China, contacta a un agente de JRS Cargo por WhatsApp para validar que el producto pueda transportarse sin inconvenientes.',
  },
];

const GLASS_CARD =
  'rounded-3xl bg-[#0A2D40]/70 backdrop-blur-xl border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.34)]';

export default function PruebaWebNextGenPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);

  // Campaña temporal activa según fecha en Costa Rica
  const [campaign, setCampaign] = useState<SeasonalCampaign | null>(null);

  // Rastreo directo en la primera pantalla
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

  // Filtro de tarifas y sincronización con cotizador
  const [rateFilter, setRateFilter] = useState<'all' | 'air' | 'sea'>('all');
  const [quoteSelection, setQuoteSelection] = useState<{
    origin: RouteOriginKey;
    service: 'Air' | 'Sea';
    tick: number;
  } | null>(null);

  // FAQ acordeón
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Formulario de contacto real (/api/contact)
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setCampaign(getActiveSeasonalCampaign());
  }, []);

  // Animaciones cinematográficas vinculadas al scroll con GSAP ScrollTrigger
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const blocks = gsap.utils.toArray<HTMLElement>('[data-reveal]');
      blocks.forEach(el => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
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
            'Aún no encontramos este tracking en bodega. Si ya compraste, puedes prealertarlo desde tu portal de clientes.',
        });
      }
    } catch {
      setTrackingResult({
        found: false,
        message: 'No pudimos consultar en este momento. Inténtalo nuevamente en unos segundos.',
      });
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleJumpToQuote = (origin: RouteOriginKey, service: 'Air' | 'Sea') => {
    setQuoteSelection({ origin, service, tick: Date.now() });
    const el = document.getElementById('cotizador');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
          text: 'No pudimos enviar el mensaje. Escríbenos por WhatsApp al +506 7260 1238.',
        });
      }
    } catch {
      setContactFeedback({
        ok: false,
        text: 'Error de conexión. Contáctanos directo por WhatsApp al +506 7260 1238.',
      });
    } finally {
      setContactSending(false);
    }
  };

  const rateCards = [
    {
      id: 'usa-air',
      origin: 'USA' as RouteOriginKey,
      service: 'Air' as const,
      type: 'air' as const,
      badge: 'Más popular',
      title: 'Aéreo Estados Unidos',
      price: `$${rates.usaAir}`,
      unit: '/ lb',
      eta: '3–5 días hábiles',
      desc: 'Casillero en Miami con vuelos frecuentes y trámites aduanales simplificados.',
      featured: true,
    },
    {
      id: 'usa-sea',
      origin: 'USA' as RouteOriginKey,
      service: 'Sea' as const,
      type: 'sea' as const,
      badge: 'Carga grande',
      title: 'Marítimo Estados Unidos',
      price: `$${rates.usaSea}`,
      unit: '/ ft³',
      eta: '12–18 días hábiles',
      desc: 'Optimizado para cajas voluminosas, repuestos, equipo y compras pesadas.',
      featured: false,
    },
    {
      id: 'spain-air',
      origin: 'Spain' as RouteOriginKey,
      service: 'Air' as const,
      type: 'air' as const,
      badge: 'Europa',
      title: 'Aéreo España',
      price: `$${rates.spainAir}`,
      unit: '/ lb',
      eta: '5–8 días hábiles',
      desc: 'Compras en Madrid y tiendas europeas directo a nuestra bodega en Costa Rica.',
      featured: false,
    },
    {
      id: 'china-air',
      origin: 'China' as RouteOriginKey,
      service: 'Air' as const,
      type: 'air' as const,
      badge: 'Asia',
      title: 'Aéreo China',
      price: `$${rates.chinaAir}`,
      unit: '/ lb',
      eta: '7–12 días hábiles',
      desc: 'Requiere validación previa del producto con un agente JRS antes de despachar.',
      featured: false,
    },
  ].filter(r => rateFilter === 'all' || r.type === rateFilter);

  return (
    <div
      ref={rootRef}
      className="min-h-screen text-white antialiased selection:bg-[#FFCC5A] selection:text-[#0F4763]"
      style={{
        background:
          'linear-gradient(180deg, #0F4763 0%, #0B364C 38%, #072434 75%, #051A26 100%)',
      }}
    >
      {/* ==================== SISTEMA DE CAMPAÑAS TEMPORALES ==================== */}
      {campaign && (
        <div className="bg-[#061D2A] border-b border-white/10 px-4 py-2 text-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-2">
            <div className="flex items-center gap-2 text-white/90">
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider text-[#061D2A]"
                style={{ backgroundColor: campaign.accentColor }}
              >
                {campaign.badge}
              </span>
              <Sparkles size={13} style={{ color: campaign.accentColor }} className="shrink-0" />
              <span className="font-medium">{campaign.headline}</span>
            </div>
            <Link
              href={campaign.ctaHref}
              className="font-extrabold text-[#FFCC5A] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>{campaign.ctaLabel}</span>
              <ArrowRight size={12} />
            </Link>
          </div>
        </div>
      )}

      {/* ==================== NAVBAR GLASS ==================== */}
      <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-3.5">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 rounded-2xl bg-[#072434]/80 backdrop-blur-xl border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.32)] flex items-center justify-between gap-4">
          <Link href="/pruebaweb" className="inline-flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-white shadow-sm">
              <Image
                src="/logo.png"
                alt="JRS Cargo"
                width={104}
                height={34}
                className="h-6 w-auto object-contain"
              />
            </span>
            <span className="hidden sm:inline text-sm font-black tracking-tight text-white">
              JRS CARGO
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-white/80">
            <a href="#rutas" className="hover:text-[#FFCC5A] transition-colors">Rutas</a>
            <a href="#tarifas" className="hover:text-[#FFCC5A] transition-colors">Tarifas</a>
            <a href="#cotizador" className="hover:text-[#FFCC5A] transition-colors">Cotizador</a>
            <a href="#como-funciona" className="hover:text-[#FFCC5A] transition-colors">Cómo funciona</a>
            <a href="#empresas" className="hover:text-[#FFCC5A] transition-colors">Empresas</a>
            <a href="#faq" className="hover:text-[#FFCC5A] transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/portal/login"
              className="h-9 px-3.5 rounded-xl border border-white/20 bg-white/[0.07] hover:bg-white/[0.15] text-xs font-semibold text-white inline-flex items-center transition-colors"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/portal/registro"
              className="h-9 px-4 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition-transform hover:-translate-y-0.5"
            >
              <span>Crear casillero</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </header>

      {/* ==================== 1. HERO 3D + RASTREO EN PRIMERA PANTALLA ==================== */}
      <section id="tracking" className="pt-10 sm:pt-14 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Izquierda: Mensaje + Rastreo inmediato + Conversión (6 cols) */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#FFCC5A]">
                <span className="w-2 h-2 rounded-full bg-[#FF5062] animate-pulse" />
                <span>Plataforma Logística Internacional · Costa Rica</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black tracking-tight leading-[1.06] text-white">
                Logística internacional{' '}
                <span className="text-[#FFCC5A]">de próxima generación.</span>
              </h1>

              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
                Compra en Estados Unidos, España y China con tu casillero gratuito. Rastrea cada movimiento en vivo, cotiza al instante y recibe en Costa Rica sin complicaciones.
              </p>

              {/* Rastreo directo desde la primera pantalla */}
              <form
                onSubmit={handleTrackSubmit}
                className="p-2 rounded-2xl bg-[#061C29]/85 border border-white/20 focus-within:border-[#FFCC5A] shadow-xl space-y-2 transition-colors"
              >
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/55" />
                    <input
                      type="text"
                      value={trackingQuery}
                      onChange={e => setTrackingQuery(e.target.value)}
                      placeholder="Rastrea tu tracking aquí (Amazon, USPS, UPS, FedEx)..."
                      className="w-full h-11 pl-10 pr-3 bg-transparent text-sm font-mono text-white placeholder:font-sans placeholder:text-white/50 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    className="h-11 px-5 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#0F4763] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0 transition-colors"
                  >
                    {trackingLoading ? <Loader2 size={15} className="animate-spin" /> : <Package size={15} />}
                    <span>Rastrear</span>
                  </button>
                </div>

                {trackingResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs ${
                      trackingResult.found
                        ? 'bg-[#0F4763]/70 border-[#FFCC5A]/50 text-white'
                        : 'bg-white/[0.06] border-white/15 text-white/85'
                    }`}
                  >
                    {trackingResult.found ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-bold text-white">{trackingResult.tracking}</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#FFCC5A] text-[#0F4763] text-[11px] font-extrabold">
                              {trackingResult.status}
                            </span>
                          </div>
                          <p className="text-white/85">{trackingResult.description}</p>
                        </div>
                        <CheckCircle2 size={20} className="text-[#FFCC5A] shrink-0" />
                      </div>
                    ) : (
                      <p>{trackingResult.message}</p>
                    )}
                  </div>
                )}
              </form>

              {/* CTAs de conversión */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/portal/registro"
                  className="h-12 px-6 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <span>Abrir casillero gratis</span>
                  <ArrowRight size={15} />
                </Link>
                <a
                  href="#cotizador"
                  className="h-12 px-5 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white font-bold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>Cotizar envío</span>
                </a>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <Phone size={14} className="text-[#FFCC5A]" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {/* Barra de indicadores de confianza */}
              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
                <div>
                  <p className="text-xl sm:text-2xl font-black text-[#FFCC5A] tabular-nums">
                    ${rates.usaAir} / lb
                  </p>
                  <p className="text-[11px] text-white/70">Aéreo Miami → CR</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white tabular-nums">3–5 días</p>
                  <p className="text-[11px] text-white/70">Tránsito estimado</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-[#FF5062] tabular-nums">$0</p>
                  <p className="text-[11px] text-white/70">Apertura casillero</p>
                </div>
              </div>
            </div>

            {/* Derecha: Escenario 3D Interactivo (Avión, Contenedor y Paquetes) (6 cols) */}
            <div className="lg:col-span-6">
              <Hero3DStage />
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 2. MAPA MUNDIAL INTERACTIVO ==================== */}
      <section id="rutas" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <GlobalRoutesMap onSelectRoute={handleJumpToQuote} />
        </div>
      </section>

      {/* ==================== 3. TARIFAS OFICIALES ==================== */}
      <section id="tarifas" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFCC5A]">
                Tarifas oficiales
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Precios claros para cada destino
              </h2>
            </div>

            <div className="inline-flex rounded-xl bg-white/[0.07] border border-white/15 p-1">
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
                      ? 'bg-[#FFCC5A] text-[#0F4763] shadow-sm'
                      : 'text-white/75 hover:text-white'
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
                    ? 'bg-[#0A2D40]/90 border-[#FFCC5A]/60 shadow-[0_24px_60px_rgba(0,0,0,0.4)]'
                    : 'bg-[#0A2D40]/65 border-white/15 hover:border-white/30 shadow-xl'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 text-[#FFCC5A] flex items-center justify-center">
                      {item.type === 'sea' ? <Ship size={18} /> : item.origin === 'USA' ? <Plane size={18} /> : <Globe size={18} />}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                        item.featured ? 'bg-[#FFCC5A] text-[#0F4763]' : 'bg-white/10 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-white">{item.title}</h3>
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white tabular-nums">{item.price}</span>
                      <span className="text-xs font-semibold text-white/70">{item.unit}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#FFCC5A] mt-1">{item.eta}</p>
                  </div>

                  <p className="text-xs text-white/75 leading-relaxed">{item.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleJumpToQuote(item.origin, item.service)}
                  className={`h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    item.featured
                      ? 'bg-[#FF5062] hover:bg-[#ff3b4f] text-white'
                      : 'bg-white/10 hover:bg-white/18 text-white border border-white/15'
                  }`}
                >
                  <span>Cotizar ahora</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 4. COTIZADOR VISUAL INTERACTIVO ==================== */}
      <section id="cotizador" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <InteractiveQuoteStudio externalSelection={quoteSelection} />
        </div>
      </section>

      {/* ==================== 5. CÓMO FUNCIONA + TIENDAS REALES ==================== */}
      <section id="como-funciona" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-1.5 max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFCC5A]">
              Experiencia simplificada
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              De la tienda a tus manos en 4 pasos
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                icon: UserPlus,
                title: 'Crea tu casillero',
                desc: 'Regístrate gratis y obtén tus direcciones en Miami, Madrid y China.',
              },
              {
                num: '02',
                icon: ShoppingBag,
                title: 'Compra en línea',
                desc: 'Usa tu dirección JRS en Amazon, Apple, Nike, Shein, Zara y miles más.',
              },
              {
                num: '03',
                icon: Warehouse,
                title: 'Recibimos y despachamos',
                desc: 'Te avisamos cuando ingresa a bodega y gestionamos todo el trámite aduanal.',
              },
              {
                num: '04',
                icon: Truck,
                title: 'Retira o recibe en CR',
                desc: 'Retira en Heredia o solicita entrega a domicilio en todo Costa Rica.',
              },
            ].map(step => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`p-6 space-y-4 transition-transform duration-200 hover:-translate-y-1 ${GLASS_CARD}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 text-[#FFCC5A] flex items-center justify-center">
                      <Icon size={20} />
                    </span>
                    <span className="font-mono text-2xl font-black text-white/20">{step.num}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{step.title}</h3>
                  <p className="text-xs text-white/75 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>

          <div className={`p-6 sm:p-8 space-y-5 ${GLASS_CARD}`}>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A] text-center">
              Compra en tus tiendas favoritas alrededor del mundo
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-3">
              {STORE_BRANDS.map(brand => (
                <div
                  key={brand.name}
                  className="h-14 rounded-2xl bg-white px-3 py-2 flex items-center justify-center shadow-sm transition-transform duration-200 hover:-translate-y-1"
                  title={brand.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={brand.src}
                    alt={brand.name}
                    className="max-h-7 max-w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 6. EMPRESAS & MAYORISTAS ==================== */}
      <section id="empresas" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className={`p-7 sm:p-11 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${GLASS_CARD}`}>
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#FFCC5A]">
                <Building2 size={13} />
                <span>Empresas y Mayoristas</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Escala tus importaciones con respaldo corporativo
              </h2>
              <p className="text-sm text-white/80 leading-relaxed">
                Diseñamos soluciones a la medida para tiendas, emprendedores y empresas en Costa Rica que importan mercancía de forma recurrente desde Estados Unidos, España y China.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {[
                  { icon: FileCheck2, label: 'Facturación y respaldo' },
                  { icon: Ship, label: 'Consolidación aérea y marítima' },
                  { icon: Headphones, label: 'Asesor dedicado' },
                ].map(b => {
                  const Icon = b.icon;
                  return (
                    <div
                      key={b.label}
                      className="p-3 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center gap-2.5 text-xs font-semibold text-white"
                    >
                      <Icon size={15} className="text-[#FFCC5A] shrink-0" />
                      <span>{b.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#061C29]/90 border border-white/15 p-6 space-y-4">
              <h3 className="text-base font-extrabold text-white">
                Solicita una tarifa preferencial por volumen
              </h3>
              <p className="text-xs text-white/75 leading-relaxed">
                Cuéntanos el tipo de carga, frecuencia mensual y origen para enviarte una propuesta personalizada hoy mismo.
              </p>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                  'Hola JRS Cargo, deseo solicitar información sobre tarifas corporativas / mayoristas.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#0F4763] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <span>Hablar con asesor corporativo</span>
                <ArrowRight size={14} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 7. TESTIMONIOS + PREGUNTAS FRECUENTES ==================== */}
      <section id="faq" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Testimonios */}
          <div className="space-y-6">
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFCC5A]">
                Confianza comprobada
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Lo que dicen nuestros clientes
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {TESTIMONIALS.map(item => (
                <div key={item.name} className={`p-6 flex flex-col justify-between gap-5 ${GLASS_CARD}`}>
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-[#FFCC5A]">
                      {[0, 1, 2, 3, 4].map(i => (
                        <Star key={i} size={13} fill="#FFCC5A" />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10">
                    <p className="text-xs font-extrabold text-white">{item.name}</p>
                    <p className="text-[11px] text-white/60">{item.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FAQ Acordeón */}
          <div className={`p-6 sm:p-10 space-y-6 ${GLASS_CARD}`}>
            <div className="space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFCC5A]">
                Preguntas frecuentes
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Resolvemos tus dudas al instante
              </h2>
            </div>

            <div className="divide-y divide-white/10">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className="text-sm font-bold text-white">{item.q}</span>
                      <ChevronDown
                        size={16}
                        className={`text-[#FFCC5A] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-xs sm:text-sm text-white/75 leading-relaxed pr-6">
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

      {/* ==================== 8. CONTACTO + UBICACIÓN HEREDIA ==================== */}
      <section id="contacto" data-reveal className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className={`lg:col-span-6 p-6 sm:p-9 space-y-5 ${GLASS_CARD}`}>
              <div className="space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A]">
                  Contacto directo
                </span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  Hablemos de tu próximo envío
                </h2>
              </div>

              <form onSubmit={handleContactSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={e => setContactForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Tu nombre"
                    className="h-11 px-4 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm text-white placeholder:text-white/55 outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={e => setContactForm(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Correo electrónico"
                    className="h-11 px-4 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm text-white placeholder:text-white/55 outline-none"
                  />
                </div>
                <input
                  type="tel"
                  value={contactForm.phone}
                  onChange={e => setContactForm(prev => ({ ...prev, phone: e.target.value }))}
                  placeholder="Teléfono / WhatsApp (opcional)"
                  className="w-full h-11 px-4 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm text-white placeholder:text-white/55 outline-none"
                />
                <textarea
                  rows={4}
                  required
                  value={contactForm.message}
                  onChange={e => setContactForm(prev => ({ ...prev, message: e.target.value }))}
                  placeholder="¿En qué podemos ayudarte?"
                  className="w-full p-4 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm text-white placeholder:text-white/55 outline-none resize-none"
                />

                {contactFeedback && (
                  <p
                    className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl border ${
                      contactFeedback.ok
                        ? 'bg-white/10 border-[#FFCC5A]/50 text-[#FFCC5A]'
                        : 'bg-[#FF5062]/20 border-[#FF5062]/50 text-white'
                    }`}
                  >
                    {contactFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={contactSending}
                  className="h-11 px-6 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {contactSending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  <span>Enviar mensaje</span>
                </button>
              </form>
            </div>

            <div className={`lg:col-span-6 p-6 sm:p-9 flex flex-col justify-between gap-5 ${GLASS_CARD}`}>
              <div className="space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A]">
                  Sucursal Costa Rica
                </span>
                <h3 className="text-2xl font-black tracking-tight text-white">
                  Bodega en Heredia
                </h3>
                <p className="text-xs sm:text-sm text-white/75">
                  Retiro ágil de paquetes y coordinación de envíos a todo el país.
                </p>
              </div>

              <div className="rounded-2xl overflow-hidden border border-white/15 h-60 bg-[#061C29]">
                <iframe
                  title="Ubicación JRS Cargo Heredia"
                  src="https://www.google.com/maps?q=Heredia%2C%20Costa%20Rica&output=embed"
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
                  className="p-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 flex items-center gap-2.5 transition-colors"
                >
                  <Phone size={15} className="text-[#FFCC5A] shrink-0" />
                  <span className="font-semibold text-white whitespace-nowrap">+506 7260 1238</span>
                </a>
                <a
                  href={`mailto:${EMAIL}`}
                  className="p-3.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 flex items-center gap-2.5 transition-colors"
                >
                  <Mail size={15} className="text-[#FF5062] shrink-0" />
                  <span className="font-semibold text-white whitespace-nowrap">{EMAIL}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER PREMIUM ==================== */}
      <footer className="mt-8 bg-[#051823] border-t border-white/10 text-white">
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
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-sm">
                Conectamos Costa Rica con el mundo mediante soluciones de transporte aéreo y marítimo diseñadas para hacer tus compras internacionales más simples.
              </p>
              <div className="flex items-center gap-4 text-xs text-white/75">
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
              <ul className="space-y-2.5 text-sm text-white/75">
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
              <ul className="space-y-2.5 text-sm text-white/75">
                <li><Link href="/casillero" className="hover:text-white transition-colors">Casillero en Miami</Link></li>
                <li><Link href="/portal/registro" className="hover:text-white transition-colors">Crear casillero</Link></li>
                <li><Link href="/portal/login" className="hover:text-white transition-colors">Iniciar sesión</Link></li>
                <li><a href="#tracking" className="hover:text-white transition-colors">Rastreo</a></li>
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
                  <ArrowUpRight size={14} className="text-white/55 shrink-0" />
                </a>
                <a
                  href={`mailto:${EMAIL}`}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Mail size={14} className="text-[#FF5062] shrink-0" />
                    <span>{EMAIL}</span>
                  </span>
                  <ArrowUpRight size={14} className="text-white/55 shrink-0" />
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <MapPin size={14} className="text-[#FFCC5A] shrink-0" />
                    <span>Heredia, Costa Rica · @jrscargocr</span>
                  </span>
                  <ArrowUpRight size={14} className="text-white/55 shrink-0" />
                </a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <p>JRS CARGO CR © 2026–2027. Todos los derechos reservados.</p>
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
