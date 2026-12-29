'use client';

import React, { useRef, useState } from 'react';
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
} from 'lucide-react';
import TrackingSearch from '@/components/sections/TrackingSearch';
import QuoteCalculator from '@/components/sections/QuoteCalculator';
import HowItWorks from '@/components/sections/HowItWorks';
import CorporateClients from '@/components/sections/CorporateClients';
import ContactSection from '@/components/sections/ContactSection';
import LocationMap from '@/components/sections/LocationMap';

const JrsCinematic3DScene = dynamic(
  () => import('@/components/pruebaweb/JrsCinematic3DScene'),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-0 bg-[#061926]" aria-hidden="true" />
    ),
  }
);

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
    const rx = (0.5 - y) * 9;
    const ry = (x - 0.5) * 10;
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
  return (
    <div
      id="pruebaweb-scroll-root"
      className="relative min-h-screen text-white antialiased selection:bg-[#FFCC5A] selection:text-[#061926]"
    >
      {/* Fondo 3D Minimalista de Vidrio (Three.js + GSAP ScrollTrigger) */}
      <JrsCinematic3DScene />

      <div className="relative z-10">
        {/* Navbar Glass Minimalista */}
        <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-4">
          <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 rounded-2xl bg-[#061926]/65 backdrop-blur-xl border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.35)] flex items-center justify-between gap-4">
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

            <nav className="hidden lg:flex items-center gap-7 text-xs font-semibold text-slate-200">
              <a href="#tarifas" className="hover:text-[#FFCC5A] transition-colors">Tarifas</a>
              <a href="#tracking" className="hover:text-[#FFCC5A] transition-colors">Rastreo</a>
              <a href="#cotizador" className="hover:text-[#FFCC5A] transition-colors">Cotizador</a>
              <a href="#como-funciona" className="hover:text-[#FFCC5A] transition-colors">Cómo funciona</a>
              <a href="#contacto" className="hover:text-[#FFCC5A] transition-colors">Contacto</a>
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/portal/login"
                className="h-9 px-3.5 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white inline-flex items-center transition-colors"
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

        {/* ==================== HERO GLASS MINIMALISTA ==================== */}
        <section className="min-h-[82vh] flex items-center py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="max-w-2xl rounded-3xl bg-white/[0.06] backdrop-blur-xl border border-white/15 ring-1 ring-inset ring-white/10 p-7 sm:p-11 shadow-[0_24px_80px_rgba(0,0,0,0.45)] space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0F4763]/70 border border-white/15 text-xs font-semibold text-[#FFCC5A]">
                <span className="w-2 h-2 rounded-full bg-[#FF5062] animate-pulse" />
                <span>Miami · Madrid · China → Costa Rica</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.06] text-white">
                Tu casillero internacional,{' '}
                <span className="text-[#FFCC5A]">simple y sin complicaciones.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed">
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
                  className="h-12 px-5 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#061926] font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <Package size={15} />
                  <span>Rastrear paquete</span>
                </a>
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-white font-bold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <Phone size={14} className="text-[#FFCC5A]" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/10">
                <div>
                  <p className="text-xl sm:text-2xl font-black text-[#FFCC5A] tabular-nums">$7 / lb</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Aéreo Miami → CR</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white tabular-nums">3–5 días</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Entrega estimada</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-[#FF5062] tabular-nums">$0</p>
                  <p className="text-[11px] text-slate-300 mt-0.5">Costo de apertura</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== TARIFAS GLASS CON EFECTO 3D TILT ==================== */}
        <section id="tarifas" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFCC5A]">
                  Tarifas transparentes
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                  Elige la modalidad ideal para tus envíos
                </h2>
              </div>
              <a
                href="#cotizador"
                className="text-xs font-bold text-[#FFCC5A] hover:underline inline-flex items-center gap-1"
              >
                <span>Ir al cotizador interactivo</span>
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
                  desc: 'Entregas en 3 a 5 días hábiles desde nuestra bodega en Miami.',
                  featured: true,
                },
                {
                  icon: Ship,
                  tag: 'Carga pesada',
                  title: 'Marítimo Miami',
                  price: '$25',
                  unit: '/ pie³',
                  desc: 'Ideal para cajas grandes, repuestos y compras voluminosas.',
                  featured: false,
                },
                {
                  icon: Globe,
                  tag: 'Europa',
                  title: 'Aéreo España',
                  price: '$15',
                  unit: '/ kg',
                  desc: 'Compras en tiendas de Madrid y Europa directo a Costa Rica.',
                  featured: false,
                },
                {
                  icon: Globe,
                  tag: 'Asia',
                  title: 'Aéreo China',
                  price: '$17',
                  unit: '/ lb',
                  desc: 'Validación previa con agente JRS Cargo antes de despachar.',
                  featured: false,
                },
              ].map(item => {
                const Icon = item.icon;
                return (
                  <GlassTiltCard
                    key={item.title}
                    className={`rounded-3xl backdrop-blur-xl p-6 flex flex-col justify-between gap-6 border ring-1 ring-inset ring-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.35)] ${
                      item.featured
                        ? 'bg-[#0F4763]/65 border-[#FFCC5A]/45'
                        : 'bg-white/[0.06] border-white/15 hover:border-white/30'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 text-[#FFCC5A] flex items-center justify-center">
                          <Icon size={18} />
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                            item.featured
                              ? 'bg-[#FFCC5A] text-[#061926]'
                              : 'bg-white/10 text-slate-200'
                          }`}
                        >
                          {item.tag}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white">{item.title}</h3>
                        <div className="mt-2 flex items-baseline gap-1">
                          <span className="text-3xl font-black text-white tabular-nums">{item.price}</span>
                          <span className="text-xs font-semibold text-slate-300">{item.unit}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                    </div>

                    <Link
                      href="/portal/registro"
                      className={`h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        item.featured
                          ? 'bg-[#FF5062] hover:bg-[#ff3b4f] text-white'
                          : 'bg-white/[0.09] hover:bg-white/[0.16] text-white border border-white/15'
                      }`}
                    >
                      <span>Empezar ahora</span>
                      <ArrowRight size={13} />
                    </Link>
                  </GlassTiltCard>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==================== SECCIONES REALES DE JRS CARGO ==================== */}
        <div className="relative bg-white/95 backdrop-blur-md text-slate-900 rounded-t-[2.25rem] shadow-[0_-20px_60px_rgba(4,19,29,0.5)] overflow-hidden">
          <TrackingSearch />
          <QuoteCalculator />
          <HowItWorks />
          <CorporateClients />
          <ContactSection />
          <LocationMap />
        </div>

        {/* ==================== FOOTER GLASS CLEAN ==================== */}
        <footer className="bg-[#061926]/90 backdrop-blur-xl border-t border-white/10 text-white">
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
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs sm:text-sm transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <Phone size={14} className="text-emerald-400 shrink-0" />
                      <span>+506 7260 1238</span>
                    </span>
                    <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                  </a>
                  <a
                    href="mailto:info@jrscargocr.com"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs sm:text-sm transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <Mail size={14} className="text-[#FFCC5A] shrink-0" />
                      <span>info@jrscargocr.com</span>
                    </span>
                    <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                  </a>
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs sm:text-sm">
                    <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                      <MapPin size={14} className="text-[#FF5062] shrink-0" />
                      <span>Heredia, Costa Rica</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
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
