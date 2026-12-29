'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import {
  Plane,
  Ship,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  ArrowUpRight,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Package,
  Sparkles,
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
      <div className="fixed inset-0 z-0 bg-[#04131D]" aria-hidden="true" />
    ),
  }
);

export default function PruebaWeb3DPage() {
  return (
    <div
      id="pruebaweb-scroll-root"
      className="relative min-h-screen text-white antialiased selection:bg-[#FFCC5A] selection:text-[#04131D]"
    >
      {/* Escena 3D Cinematográfica Three.js + GSAP ScrollTrigger */}
      <JrsCinematic3DScene />

      {/* Capa de contenido interactivo sobre el escenario 3D */}
      <div className="relative z-10">
        {/* Banner discreto de versión de prueba */}
        <div className="bg-[#0F4763]/90 backdrop-blur-md border-b border-white/10 px-4 py-1.5 text-center text-[11px] font-semibold text-sky-100 flex items-center justify-center gap-2">
          <Sparkles size={12} className="text-[#FFCC5A] shrink-0" />
          <span>Versión de prueba 3D · JRS Cargo Costa Rica</span>
        </div>

        {/* Navbar Glass Corporativa */}
        <header className="sticky top-0 z-40 bg-[#04131D]/75 backdrop-blur-md border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <Link href="/pruebaweb" className="inline-flex items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-white shadow-sm">
                <Image
                  src="/logo.png"
                  alt="JRS Cargo"
                  width={104}
                  height={34}
                  className="h-6 sm:h-7 w-auto object-contain"
                />
              </span>
              <span className="hidden sm:inline text-sm font-black tracking-tight text-white">
                JRS CARGO
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-6 text-xs font-semibold text-slate-200">
              <a href="#scene-air" className="hover:text-[#FFCC5A] transition-colors">Aéreo</a>
              <a href="#scene-sea" className="hover:text-[#FFCC5A] transition-colors">Marítimo</a>
              <a href="#tracking" className="hover:text-[#FFCC5A] transition-colors">Rastreo</a>
              <a href="#cotizador" className="hover:text-[#FFCC5A] transition-colors">Cotizador</a>
              <a href="#como-funciona" className="hover:text-[#FFCC5A] transition-colors">Cómo funciona</a>
              <a href="#contacto" className="hover:text-[#FFCC5A] transition-colors">Contacto</a>
            </nav>

            <div className="flex items-center gap-2">
              <Link
                href="/portal/login"
                className="h-9 px-3 sm:px-3.5 rounded-lg border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white inline-flex items-center transition-colors"
              >
                Iniciar sesión
              </Link>
              <Link
                href="/portal/registro"
                className="h-9 px-3 sm:px-4 rounded-lg bg-[#FF5062] hover:bg-[#ff3b4f] text-white text-xs font-extrabold inline-flex items-center gap-1 shadow-md transition-colors"
              >
                <span>Crear casillero</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </header>

        {/* ==================== ESCENA 1: HERO CINEMATOGRÁFICO (DESPEGUE) ==================== */}
        <section
          id="scene-hero"
          className="min-h-[88vh] flex items-center py-14 sm:py-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="max-w-2xl space-y-6 bg-[#04131D]/55 backdrop-blur-md border border-white/12 rounded-3xl p-6 sm:p-10 shadow-[0_24px_70px_rgba(0,0,0,0.45)]">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F4763]/70 border border-white/15 text-xs font-bold text-[#FFCC5A]">
                <span className="w-2 h-2 rounded-full bg-[#FF5062] animate-pulse" />
                <span>Casillero Internacional · Miami · Madrid · China → Costa Rica</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-black tracking-tight leading-[1.06] text-white">
                Tus compras del mundo,{' '}
                <span className="text-[#FFCC5A]">directo a Costa Rica.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                Abre tu casillero gratis en Estados Unidos, España y China. Traemos tus paquetes por vía aérea o marítima con tarifas transparentes, trámites aduanales incluidos y rastreo en tiempo real.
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
                  className="h-12 px-5 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#04131D] font-extrabold text-sm inline-flex items-center gap-2 shadow-lg transition-transform hover:-translate-y-0.5"
                >
                  <Package size={15} />
                  <span>Rastrear paquete</span>
                </a>
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-white font-bold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <Phone size={14} className="text-emerald-400" />
                  <span>WhatsApp</span>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10">
                <div>
                  <p className="text-lg sm:text-xl font-black text-[#FFCC5A] tabular-nums">$7 / lb</p>
                  <p className="text-[11px] text-slate-300">Aéreo Miami → CR</p>
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-black text-white tabular-nums">3–5 días</p>
                  <p className="text-[11px] text-slate-300">Tránsito aéreo</p>
                </div>
                <div>
                  <p className="text-lg sm:text-xl font-black text-[#FF5062] tabular-nums">$0</p>
                  <p className="text-[11px] text-slate-300">Apertura casillero</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== ESCENA 2: TRANSPORTE AÉREO 3D ==================== */}
        <section
          id="scene-air"
          className="min-h-[82vh] flex items-center py-16 sm:py-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex justify-end">
            <div className="w-full max-w-2xl bg-[#04131D]/65 backdrop-blur-md border border-white/15 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F4763]/80 border border-sky-300/25 text-xs font-extrabold uppercase tracking-wider text-[#FFCC5A]">
                  <Plane size={13} />
                  <span>Transporte Aéreo Internacional</span>
                </span>
                <span className="text-xs font-bold text-[#FF5062]">Vuelos frecuentes</span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Velocidad aérea desde <span className="text-[#FFCC5A]">Miami, Madrid y China</span>
              </h2>

              <p className="text-sm text-slate-200 leading-relaxed">
                Tus paquetes pasan directamente de nuestra bodega al avión de carga. Recibe notificaciones automáticas en cada etapa hasta llegar a nuestra bodega en Heredia.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#0F4763]/55 border border-[#FFCC5A]/40 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFCC5A]">Estados Unidos</p>
                  <p className="text-2xl font-black text-white tabular-nums">$7 <span className="text-xs font-semibold text-slate-300">/ lb</span></p>
                  <p className="text-[11px] text-slate-300">3 a 5 días hábiles desde Miami</p>
                </div>

                <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">España (Madrid)</p>
                  <p className="text-2xl font-black text-white tabular-nums">$15 <span className="text-xs font-semibold text-slate-300">/ kg</span></p>
                  <p className="text-[11px] text-slate-300">Compras de Zara, El Corte Inglés y más</p>
                </div>

                <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF5062]">China</p>
                  <p className="text-2xl font-black text-white tabular-nums">$17 <span className="text-xs font-semibold text-slate-300">/ lb</span></p>
                  <p className="text-[11px] text-slate-300">Validación previa con agente JRS</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#FFCC5A]" /> Sin cobro por peso volumétrico estándar
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-[#FF5062]" /> Consolidación y prealerta en portal
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== ESCENA 3: TRANSPORTE MARÍTIMO 3D (CONTENEDOR ABIERTO) ==================== */}
        <section
          id="scene-sea"
          className="min-h-[82vh] flex items-center py-16 sm:py-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <div className="w-full max-w-2xl bg-[#04131D]/65 backdrop-blur-md border border-white/15 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F4763]/80 border border-sky-300/25 text-xs font-extrabold uppercase tracking-wider text-[#FFCC5A]">
                  <Ship size={13} />
                  <span>Carga Marítima Consolidada</span>
                </span>
                <span className="text-xs font-bold text-[#FFCC5A]">Miami → Costa Rica</span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Contenedores seguros para <span className="text-[#FF5062]">carga grande y pesada</span>
              </h2>

              <p className="text-sm text-slate-200 leading-relaxed">
                ¿Traes repuestos, mobiliario, equipo comercial o cajas de alto peso? Nuestro servicio marítimo desde Miami optimiza tu costo por pie cúbico con consolidación directa en bodega.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-2xl bg-[#0F4763]/60 border border-[#FF5062]/45 p-5 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFCC5A]">Tarifa Marítima</p>
                  <p className="text-3xl font-black text-white tabular-nums">
                    $25 <span className="text-xs font-semibold text-slate-300">/ pie³</span>
                  </p>
                  <p className="text-xs text-slate-300">Ideal para compras voluminosas o pesadas</p>
                </div>

                <div className="rounded-2xl bg-white/[0.05] border border-white/15 p-5 flex flex-col justify-between gap-3">
                  <ul className="space-y-2 text-xs text-slate-200">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={13} className="text-[#FFCC5A] shrink-0" />
                      <span>Salidas semanales consolidadas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={13} className="text-[#FFCC5A] shrink-0" />
                      <span>Manejo de carga personal y comercial</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={13} className="text-[#FFCC5A] shrink-0" />
                      <span>Entrega en bodega Heredia o envío CR</span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#cotizador"
                  className="h-11 px-5 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#04131D] font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>Calcular envío marítimo</span>
                  <ArrowRight size={14} />
                </a>
                <Link
                  href="/casillero"
                  className="h-11 px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>Ver dirección de casillero</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== ESCENA 4: FUNCIONALIDADES REALES DE JRS CARGO ==================== */}
        <div
          id="scene-services"
          className="relative bg-white/95 backdrop-blur-sm text-slate-900 rounded-t-[2.25rem] shadow-[0_-20px_60px_rgba(4,19,29,0.55)] overflow-hidden"
        >
          <TrackingSearch />
          <QuoteCalculator />
          <HowItWorks />
          <CorporateClients />
          <ContactSection />
          <LocationMap />
        </div>

        {/* ==================== FOOTER CORPORATIVO FULL-WIDTH ==================== */}
        <footer className="bg-[#04131D]/95 backdrop-blur-md border-t border-white/10 text-white">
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
                  <li><a href="#scene-air" className="hover:text-white transition-colors">Aéreo Estados Unidos</a></li>
                  <li><a href="#scene-sea" className="hover:text-white transition-colors">Marítimo Estados Unidos</a></li>
                  <li><a href="#scene-air" className="hover:text-white transition-colors">Aéreo España</a></li>
                  <li><a href="#scene-air" className="hover:text-white transition-colors">Aéreo China</a></li>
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
