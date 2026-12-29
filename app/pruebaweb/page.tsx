'use client';

import React, { useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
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
} from 'lucide-react';

const JrsCinematic3DScene = dynamic(
  () => import('@/components/pruebaweb/JrsCinematic3DScene'),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-0 bg-[#0F4763]" aria-hidden="true" />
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

type QuoteServiceKey = 'air_usa' | 'sea_usa' | 'air_spain' | 'air_china';

const QUOTE_OPTIONS: Record<
  QuoteServiceKey,
  { label: string; unit: string; rate: number; eta: string }
> = {
  air_usa: { label: 'Aéreo Miami (USA)', unit: 'libras (lb)', rate: 7, eta: '3–5 días hábiles' },
  sea_usa: { label: 'Marítimo Miami (USA)', unit: 'pies cúbicos (ft³)', rate: 25, eta: '12–18 días hábiles' },
  air_spain: { label: 'Aéreo España (Madrid)', unit: 'kilos (kg)', rate: 15, eta: '5–8 días hábiles' },
  air_china: { label: 'Aéreo China', unit: 'libras (lb)', rate: 17, eta: '7–12 días hábiles' },
};

const GLASS_PANEL =
  'rounded-3xl bg-[#0A2F42]/55 backdrop-blur-xl border border-white/20 ring-1 ring-inset ring-white/10 shadow-[0_24px_70px_rgba(4,20,30,0.38)]';

function GlassTiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - y) * 8;
    const ry = (x - 0.5) * 9;
    setStyle({
      transform: `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`,
    });
  };

  const onLeave = () => {
    setStyle({
      transform: 'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)',
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={style}
      className={`transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

export default function PruebaWebPage() {
  // 1. Estado de rastreo real (/api/tracking-public)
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

  // 2. Estado de cotizador interactivo
  const [quoteService, setQuoteService] = useState<QuoteServiceKey>('air_usa');
  const [quoteMeasure, setQuoteMeasure] = useState('2');

  // 3. Estado de formulario de contacto (/api/contact)
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [contactSending, setContactSending] = useState(false);
  const [contactFeedback, setContactFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const quoteEstimate = useMemo(() => {
    const opt = QUOTE_OPTIONS[quoteService];
    const qty = Math.max(0, parseFloat(quoteMeasure) || 0);
    const usd = qty * opt.rate;
    const crc = Math.round(usd * 505);
    return { opt, qty, usd, crc };
  }, [quoteService, quoteMeasure]);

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
            'Aún no vemos este tracking registrado en bodega. Si ya compraste, puedes prealertarlo desde tu portal de clientes.',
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
          text: 'Mensaje enviado correctamente. Un asesor de JRS Cargo te responderá muy pronto.',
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
        text: 'Error de conexión. Puedes contactarnos directo por WhatsApp al +506 7260 1238.',
      });
    } finally {
      setContactSending(false);
    }
  };

  const whatsappQuoteHref = `https://wa.me/50672601238?text=${encodeURIComponent(
    `Hola JRS Cargo, quiero cotizar un envío de ${quoteEstimate.qty} ${quoteEstimate.opt.unit} por ${quoteEstimate.opt.label} (estimado $${quoteEstimate.usd.toFixed(2)} USD).`
  )}`;

  return (
    <div
      id="pruebaweb-scroll-root"
      className="relative min-h-screen bg-[#0F4763] text-white antialiased selection:bg-[#FFCC5A] selection:text-[#0F4763]"
    >
      {/* Fondo 3D Minimalista en Azul #0F4763 con Vidrio + Paleta del Logo */}
      <JrsCinematic3DScene />

      <div className="relative z-10">
        {/* ==================== NAVBAR GLASS ==================== */}
        <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-4">
          <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 rounded-2xl bg-[#0A2F42]/70 backdrop-blur-xl border border-white/20 ring-1 ring-inset ring-white/10 shadow-[0_12px_40px_rgba(4,20,30,0.35)] flex items-center justify-between gap-4">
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

            <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-white/85">
              <a href="#tracking" className="hover:text-[#FFCC5A] transition-colors">Rastreo</a>
              <a href="#tarifas" className="hover:text-[#FFCC5A] transition-colors">Tarifas</a>
              <a href="#cotizador" className="hover:text-[#FFCC5A] transition-colors">Cotizador</a>
              <a href="#como-funciona" className="hover:text-[#FFCC5A] transition-colors">Cómo funciona</a>
              <a href="#corporativo" className="hover:text-[#FFCC5A] transition-colors">Empresas</a>
              <a href="#contacto" className="hover:text-[#FFCC5A] transition-colors">Contacto</a>
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/portal/login"
                className="h-9 px-3.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center transition-colors"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/portal/registro"
                className="h-9 px-4 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md transition-colors"
              >
                <span>Crear casillero</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </header>

        {/* ==================== 1. HERO GLASS ==================== */}
        <section className="min-h-[82vh] flex items-center py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className={`max-w-2xl p-7 sm:p-11 space-y-6 ${GLASS_PANEL}`}>
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-[#FFCC5A]">
                <span className="w-2 h-2 rounded-full bg-[#FF5062] animate-pulse" />
                <span>Miami · Madrid · China → Costa Rica</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.06] text-white">
                Tu casillero internacional,{' '}
                <span className="text-[#FFCC5A]">simple y sin complicaciones.</span>
              </h1>

              <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                Compra en Estados Unidos, España y China. Nosotros recibimos tus paquetes en bodega, gestionamos aduanas y los entregamos en Costa Rica con tarifas claras y rastreo en vivo.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/portal/registro"
                  className="h-12 px-6 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <span>Crear casillero gratis</span>
                  <ArrowRight size={15} />
                </Link>
                <a
                  href="#tracking"
                  className="h-12 px-5 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#0F4763] font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <Package size={15} />
                  <span>Rastrear paquete</span>
                </a>
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <Phone size={14} className="text-[#FFCC5A]" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
                <div>
                  <p className="text-xl sm:text-2xl font-black text-[#FFCC5A] tabular-nums">$7 / lb</p>
                  <p className="text-[11px] text-white/75 mt-0.5">Aéreo Miami → CR</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white tabular-nums">3–5 días</p>
                  <p className="text-[11px] text-white/75 mt-0.5">Entrega estimada</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-[#FF5062] tabular-nums">$0</p>
                  <p className="text-[11px] text-white/75 mt-0.5">Costo de apertura</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 2. RASTREO EN VIVO GLASS ==================== */}
        <section id="tracking" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className={`p-6 sm:p-10 space-y-6 ${GLASS_PANEL}`}>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-[#FFCC5A]">
                    <Search size={12} />
                    <span>Rastreo en tiempo real</span>
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    Consulta el estado de tu paquete
                  </h2>
                  <p className="text-xs sm:text-sm text-white/80 max-w-xl">
                    Ingresa tu número de tracking (Amazon, USPS, UPS, FedEx o guía JRS) para conocer su ubicación actual.
                  </p>
                </div>
                <Link
                  href="/portal/login"
                  className="text-xs font-bold text-[#FFCC5A] hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Ver todos mis paquetes en el portal</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>

              <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/60" />
                  <input
                    type="text"
                    value={trackingQuery}
                    onChange={e => setTrackingQuery(e.target.value)}
                    placeholder="Ej: TBA337100072967, 1Z..., 9200..."
                    className="w-full h-13 py-3.5 pl-11 pr-4 rounded-2xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm font-mono text-white placeholder:font-sans placeholder:text-white/55 outline-none transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  disabled={trackingLoading}
                  className="h-13 py-3.5 px-7 rounded-2xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60 shrink-0 transition-colors"
                >
                  {trackingLoading ? <Loader2 size={16} className="animate-spin" /> : <Package size={16} />}
                  <span>Rastrear paquete</span>
                </button>
              </form>

              {trackingResult && (
                <div
                  className={`p-5 rounded-2xl border ${
                    trackingResult.found
                      ? 'bg-white/12 border-[#FFCC5A]/50'
                      : 'bg-white/8 border-white/20'
                  }`}
                >
                  {trackingResult.found ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-black text-white">
                            {trackingResult.tracking}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FFCC5A] text-[#0F4763] text-xs font-extrabold">
                            {trackingResult.status}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-white/85">{trackingResult.description}</p>
                        {(trackingResult.weight || trackingResult.date) && (
                          <p className="text-[11px] text-white/65">
                            {trackingResult.weight ? `Peso: ${trackingResult.weight}` : ''}
                            {trackingResult.weight && trackingResult.date ? ' · ' : ''}
                            {trackingResult.date ? `Actualizado: ${trackingResult.date}` : ''}
                          </p>
                        )}
                      </div>
                      <CheckCircle2 size={26} className="text-[#FFCC5A] shrink-0" />
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm text-white/85">{trackingResult.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ==================== 3. TARIFAS GLASS CON 3D TILT ==================== */}
        <section id="tarifas" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-[#FFCC5A]">
                  <span>Tarifas claras</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  Elige tu modalidad de envío
                </h2>
              </div>
              <a
                href="#cotizador"
                className="text-xs font-bold text-[#FFCC5A] hover:underline inline-flex items-center gap-1"
              >
                <span>Calcular costo estimado</span>
                <ArrowUpRight size={14} />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Plane,
                  tag: 'Más popular',
                  title: 'Aéreo Miami',
                  price: '$7',
                  unit: '/ lb',
                  desc: 'Entregas rápidas en 3 a 5 días hábiles desde nuestra bodega en Miami.',
                  featured: true,
                },
                {
                  icon: Ship,
                  tag: 'Carga pesada',
                  title: 'Marítimo Miami',
                  price: '$25',
                  unit: '/ pie³',
                  desc: 'Ideal para cajas grandes, repuestos, mobiliario y compras pesadas.',
                  featured: false,
                },
                {
                  icon: Globe,
                  tag: 'Europa',
                  title: 'Aéreo España',
                  price: '$15',
                  unit: '/ kg',
                  desc: 'Compra en tiendas de Madrid y toda Europa con entrega en Costa Rica.',
                  featured: false,
                },
                {
                  icon: Globe,
                  tag: 'Asia',
                  title: 'Aéreo China',
                  price: '$17',
                  unit: '/ lb',
                  desc: 'Validación previa con un agente JRS Cargo antes de despachar.',
                  featured: false,
                },
              ].map(item => {
                const Icon = item.icon;
                return (
                  <GlassTiltCard
                    key={item.title}
                    className={`rounded-3xl backdrop-blur-xl p-6 flex flex-col justify-between gap-6 border ring-1 ring-inset ring-white/10 shadow-[0_20px_50px_rgba(4,20,30,0.35)] ${
                      item.featured
                        ? 'bg-[#0A2F42]/75 border-[#FFCC5A]/60'
                        : 'bg-[#0A2F42]/50 border-white/20 hover:border-white/35'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-10 h-10 rounded-2xl bg-white/12 border border-white/20 text-[#FFCC5A] flex items-center justify-center">
                          <Icon size={18} />
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                            item.featured
                              ? 'bg-[#FFCC5A] text-[#0F4763]'
                              : 'bg-white/12 text-white'
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white">{item.title}</h3>
                        <div className="mt-2 flex items-baseline gap-1">
                          <span className="text-3xl font-black text-white tabular-nums">{item.price}</span>
                          <span className="text-xs font-semibold text-white/75">{item.unit}</span>
                        </div>
                      </div>

                      <p className="text-xs text-white/80 leading-relaxed">{item.desc}</p>
                    </div>

                    <Link
                      href="/portal/registro"
                      className={`h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        item.featured
                          ? 'bg-[#FF5062] hover:bg-[#ff3b4f] text-white'
                          : 'bg-white/12 hover:bg-white/22 text-white border border-white/20'
                      }`}
                    >
                      <span>Usar este servicio</span>
                      <ArrowRight size={13} />
                    </Link>
                  </GlassTiltCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== 4. COTIZADOR INTERACTIVO GLASS ==================== */}
        <section id="cotizador" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className={`p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center ${GLASS_PANEL}`}>
              <div className="lg:col-span-7 space-y-5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-[#FFCC5A]">
                  <Calculator size={13} />
                  <span>Cotizador rápido</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  Calcula tu envío en segundos
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(Object.keys(QUOTE_OPTIONS) as QuoteServiceKey[]).map(key => {
                    const active = quoteService === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setQuoteService(key)}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-left ${
                          active
                            ? 'bg-[#FFCC5A] text-[#0F4763] border-[#FFCC5A] shadow-md'
                            : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                        }`}
                      >
                        {QUOTE_OPTIONS[key].label}
                      </button>
                    );
                  })}
                </div>

                <div className="max-w-xs space-y-1.5">
                  <label className="block text-xs font-bold text-white/85">
                    Cantidad en {quoteEstimate.opt.unit}
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={quoteMeasure}
                    onChange={e => setQuoteMeasure(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-base font-black text-white tabular-nums outline-none"
                  />
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-white/10 border border-white/20 p-6 space-y-5">
                <div className="flex items-center justify-between text-xs text-white/75 pb-3 border-b border-white/15">
                  <span>{quoteEstimate.opt.label}</span>
                  <span className="font-bold text-[#FFCC5A]">${quoteEstimate.opt.rate} / unidad</span>
                </div>

                <div>
                  <p className="text-xs font-semibold text-white/75">Total estimado</p>
                  <p className="text-4xl font-black text-white tabular-nums mt-1">
                    ${quoteEstimate.usd.toFixed(2)}{' '}
                    <span className="text-sm font-bold text-[#FFCC5A]">USD</span>
                  </p>
                  <p className="text-xs text-white/70 mt-1 tabular-nums">
                    ≈ ₡{quoteEstimate.crc.toLocaleString('es-CR')} CRC · Tránsito: {quoteEstimate.opt.eta}
                  </p>
                </div>

                <a
                  href={whatsappQuoteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <Phone size={14} />
                  <span>Confirmar cotización por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. CÓMO FUNCIONA + TIENDAS REALES GLASS ==================== */}
        <section id="como-funciona" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-[#FFCC5A]">
                <span>Proceso en 4 pasos</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Cómo funciona tu casillero JRS Cargo
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  num: '01',
                  icon: UserPlus,
                  title: 'Abre tu casillero',
                  desc: 'Regístrate gratis y obtén al instante tus direcciones en Miami, Madrid y China.',
                },
                {
                  num: '02',
                  icon: ShoppingBag,
                  title: 'Compra en línea',
                  desc: 'Usa la dirección de tu casillero en tus tiendas favoritas alrededor del mundo.',
                },
                {
                  num: '03',
                  icon: Warehouse,
                  title: 'Recibimos y despachamos',
                  desc: 'Notificamos la llegada a bodega, gestionamos aduanas y enviamos a Costa Rica.',
                },
                {
                  num: '04',
                  icon: Truck,
                  title: 'Recibe en Costa Rica',
                  desc: 'Retira en nuestra oficina en Heredia o coordina entrega a todo el país.',
                },
              ].map(step => {
                const Icon = step.icon;
                return (
                  <GlassTiltCard
                    key={step.num}
                    className={`p-6 space-y-4 ${GLASS_PANEL}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-11 h-11 rounded-2xl bg-white/12 border border-white/20 text-[#FFCC5A] flex items-center justify-center">
                        <Icon size={20} />
                      </span>
                      <span className="font-mono text-2xl font-black text-white/20">{step.num}</span>
                    </div>
                    <h3 className="text-base font-bold text-white">{step.title}</h3>
                    <p className="text-xs text-white/80 leading-relaxed">{step.desc}</p>
                  </GlassTiltCard>
                );
              })}
            </div>

            {/* Tiendas favoritas con logos reales */}
            <div className={`p-6 sm:p-8 space-y-5 ${GLASS_PANEL}`}>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A] text-center">
                Compra en las mejores tiendas del mundo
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

        {/* ==================== 6. CLIENTES CORPORATIVOS GLASS ==================== */}
        <section id="corporativo" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className={`p-7 sm:p-11 flex flex-col lg:flex-row lg:items-center justify-between gap-8 ${GLASS_PANEL}`}>
              <div className="space-y-4 max-w-2xl">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-[#FFCC5A]">
                  <Building2 size={13} />
                  <span>Empresas y Mayoristas</span>
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  Soluciones logísticas a la medida de tu negocio
                </h2>
                <p className="text-sm text-white/80 leading-relaxed">
                  Tarifas preferenciales por volumen, consolidación de carga aérea y marítima, facturación electrónica y asesoría personalizada para importadores frecuentes en Costa Rica.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <a
                  href="https://wa.me/50672601238?text=Hola%20JRS%20Cargo%2C%20deseo%20informaci%C3%B3n%20sobre%20tarifas%20corporativas%20y%20mayoristas."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-6 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#0F4763] font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <span>Solicitar tarifa corporativa</span>
                  <ArrowRight size={15} />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 7. CONTACTO Y UBICACIÓN GLASS ==================== */}
        <section id="contacto" className="py-12 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Formulario de contacto Glass */}
              <div className={`lg:col-span-6 p-6 sm:p-9 space-y-5 ${GLASS_PANEL}`}>
                <div className="space-y-1.5">
                  <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A]">
                    Contacto directo
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    ¿Tienes alguna consulta?
                  </h2>
                  <p className="text-xs sm:text-sm text-white/80">
                    Escríbenos y nuestro equipo en Heredia te asesorará con tu envío.
                  </p>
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
                    placeholder="Cuéntanos qué deseas traer o en qué podemos ayudarte..."
                    className="w-full p-4 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm text-white placeholder:text-white/55 outline-none resize-none"
                  />

                  {contactFeedback && (
                    <p
                      className={`text-xs font-semibold px-3.5 py-2.5 rounded-xl border ${
                        contactFeedback.ok
                          ? 'bg-white/12 border-[#FFCC5A]/50 text-[#FFCC5A]'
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

              {/* Ubicación + Mapa Heredia Glass */}
              <div className={`lg:col-span-6 p-6 sm:p-9 flex flex-col justify-between gap-5 ${GLASS_PANEL}`}>
                <div className="space-y-1.5">
                  <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FFCC5A]">
                    Bodega en Costa Rica
                  </span>
                  <h3 className="text-2xl font-black tracking-tight text-white">
                    Visítanos en Heredia
                  </h3>
                  <p className="text-xs sm:text-sm text-white/80">
                    Retiro ágil de paquetes y atención directa de nuestro equipo.
                  </p>
                </div>

                <div className="rounded-2xl overflow-hidden border border-white/20 h-60 sm:h-64 bg-[#0A2F42]">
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
                    href="https://wa.me/50672601238"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 flex items-center gap-2.5 transition-colors"
                  >
                    <Phone size={15} className="text-[#FFCC5A] shrink-0" />
                    <span className="font-semibold text-white whitespace-nowrap">+506 7260 1238</span>
                  </a>
                  <a
                    href="mailto:info@jrscargocr.com"
                    className="p-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 flex items-center gap-2.5 transition-colors"
                  >
                    <Mail size={15} className="text-[#FF5062] shrink-0" />
                    <span className="font-semibold text-white whitespace-nowrap">info@jrscargocr.com</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 8. FOOTER GLASS ==================== */}
        <footer className="mt-8 bg-[#0A2F42]/75 backdrop-blur-xl border-t border-white/15 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/15">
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
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-sm">
                  Conectamos Costa Rica con el mundo mediante soluciones de transporte aéreo y marítimo diseñadas para hacer tus compras internacionales más simples.
                </p>
                <div className="flex items-center gap-4 text-xs text-white/80">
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
                <ul className="space-y-2.5 text-sm text-white/80">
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
                <ul className="space-y-2.5 text-sm text-white/80">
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
                    href="https://wa.me/50672601238"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs sm:text-sm transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <Phone size={14} className="text-[#FFCC5A] shrink-0" />
                      <span>+506 7260 1238</span>
                    </span>
                    <ArrowUpRight size={14} className="text-white/60 shrink-0" />
                  </a>
                  <a
                    href="mailto:info@jrscargocr.com"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs sm:text-sm transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <Mail size={14} className="text-[#FF5062] shrink-0" />
                      <span>info@jrscargocr.com</span>
                    </span>
                    <ArrowUpRight size={14} className="text-white/60 shrink-0" />
                  </a>
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <MapPin size={14} className="text-[#FFCC5A] shrink-0" />
                      <span>Heredia, Costa Rica</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
              <p>JRS CARGO CR © 2026. Todos los derechos reservados.</p>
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
    </div>
  );
}
