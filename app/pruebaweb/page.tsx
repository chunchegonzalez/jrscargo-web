'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Plane,
  Ship,
  Package,
  Search,
  ArrowRight,
  ShieldCheck,
  Clock,
  Globe,
  CheckCircle2,
  MapPin,
  Mail,
  Phone,
  ArrowUpRight,
  Sparkles,
  Loader2,
  Box,
} from 'lucide-react';

interface HubPoint {
  id: string;
  label: string;
  sub: string;
  lat: number;
  lon: number;
  color: string;
  isDest?: boolean;
}

const HUBS: HubPoint[] = [
  { id: 'cr', label: 'Costa Rica', sub: 'Bodega SJO / Heredia', lat: 9.93, lon: -84.08, color: '#FACC15', isDest: true },
  { id: 'mia', label: 'Miami, USA', sub: 'Aéreo y Marítimo', lat: 25.76, lon: -80.19, color: '#38BDF8' },
  { id: 'mad', label: 'Madrid, España', sub: 'Vuelos Semanales', lat: 40.42, lon: -3.7, color: '#A78BFA' },
  { id: 'chn', label: 'China', sub: 'Carga Aérea', lat: 31.23, lon: 121.47, color: '#34D399' },
];

function latLonToVec3(latDeg: number, lonDeg: number) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return {
    x: Math.cos(lat) * Math.sin(lon),
    y: -Math.sin(lat),
    z: Math.cos(lat) * Math.cos(lon),
  };
}

function rotatePoint(
  p: { x: number; y: number; z: number },
  rotY: number,
  rotX: number
) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function Interactive3DGlobe() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    rotY: 1.15,
    rotX: 0.22,
    velY: 0.0028,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Generar esfera de puntos Fibonacci (aspecto 3D ultra limpio estilo Stripe)
    const dotCount = 520;
    const goldenRatio = (1 + Math.sqrt(5)) / 2;
    const sphereDots: { x: number; y: number; z: number }[] = [];
    for (let i = 0; i < dotCount; i++) {
      const theta = (2 * Math.PI * i) / goldenRatio;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / dotCount);
      sphereDots.push({
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
      });
    }

    const hubVecs = HUBS.map(h => ({ ...h, vec: latLonToVec3(h.lat, h.lon) }));
    const destHub = hubVecs[0];
    const routes = hubVecs.slice(1).map((origin, idx) => ({
      origin,
      dest: destHub,
      phaseOffset: idx * 0.33,
    }));

    let rafId = 0;
    let time = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.38;

      if (!dragRef.current.dragging) {
        dragRef.current.rotY += dragRef.current.velY;
      }
      time += 0.008;

      const rotY = dragRef.current.rotY;
      const rotX = dragRef.current.rotX;

      // Halo atmosférico sutil del globo 3D
      const halo = ctx.createRadialGradient(cx, cy, radius * 0.35, cx, cy, radius * 1.28);
      halo.addColorStop(0, 'rgba(28, 98, 137, 0.28)');
      halo.addColorStop(0.65, 'rgba(11, 39, 55, 0.16)');
      halo.addColorStop(1, 'rgba(4, 16, 25, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();

      // Esfera base oscura con borde fino luminoso
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.3,
        cy - radius * 0.3,
        radius * 0.1,
        cx,
        cy,
        radius
      );
      sphereGrad.addColorStop(0, 'rgba(18, 67, 94, 0.45)');
      sphereGrad.addColorStop(0.75, 'rgba(7, 26, 38, 0.85)');
      sphereGrad.addColorStop(1, 'rgba(4, 15, 24, 0.96)');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Puntos 3D de la esfera
      for (let i = 0; i < sphereDots.length; i++) {
        const r = rotatePoint(sphereDots[i], rotY, rotX);
        if (r.z < -0.15) continue;
        const depth = (r.z + 1) / 2;
        const sx = cx + r.x * radius;
        const sy = cy + r.y * radius;
        ctx.fillStyle = `rgba(148, 210, 246, ${(0.08 + depth * 0.42).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8 + depth * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }

      // Arcos 3D luminosos desde Miami, Madrid y China hacia Costa Rica
      routes.forEach(route => {
        const steps = 36;
        const projected: { x: number; y: number; z: number }[] = [];

        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const ix = route.origin.vec.x * (1 - t) + route.dest.vec.x * t;
          const iy = route.origin.vec.y * (1 - t) + route.dest.vec.y * t;
          const iz = route.origin.vec.z * (1 - t) + route.dest.vec.z * t;
          const len = Math.sqrt(ix * ix + iy * iy + iz * iz) || 1;
          const elevation = 1 + Math.sin(t * Math.PI) * 0.28;
          const nx = (ix / len) * elevation;
          const ny = (iy / len) * elevation;
          const nz = (iz / len) * elevation;
          projected.push(rotatePoint({ x: nx, y: ny, z: nz }, rotY, rotX));
        }

        // Dibujar trayectoria del arco
        ctx.beginPath();
        let started = false;
        for (let s = 0; s < projected.length; s++) {
          const pt = projected[s];
          if (pt.z < -0.25) {
            started = false;
            continue;
          }
          const px = cx + pt.x * radius;
          const py = cy + pt.y * radius;
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.strokeStyle = route.origin.color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Pulso / paquete viajando sobre el arco hacia Costa Rica
        const prog = (time * 0.65 + route.phaseOffset) % 1;
        const idx = Math.min(steps, Math.floor(prog * steps));
        const pulsePt = projected[idx];
        if (pulsePt && pulsePt.z > -0.15) {
          const px = cx + pulsePt.x * radius;
          const py = cy + pulsePt.y * radius;
          ctx.fillStyle = '#FACC15';
          ctx.shadowColor = '#FACC15';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      });

      // Nodos de ciudades (Miami, Madrid, China, Costa Rica)
      hubVecs.forEach(hub => {
        const r = rotatePoint(hub.vec, rotY, rotX);
        if (r.z < -0.12) return;
        const px = cx + r.x * radius;
        const py = cy + r.y * radius;
        const pulse = (Math.sin(time * 4) + 1) * 0.5;

        // Onda radar en el nodo
        ctx.strokeStyle = hub.color;
        ctx.globalAlpha = 0.35 + pulse * 0.35;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, (hub.isDest ? 8 : 5.5) + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Punto central
        ctx.fillStyle = hub.color;
        ctx.beginPath();
        ctx.arc(px, py, hub.isDest ? 5.2 : 3.8, 0, Math.PI * 2);
        ctx.fill();

        // Etiqueta limpia al lado del nodo
        ctx.font = hub.isDest ? '700 12px system-ui, sans-serif' : '600 11px system-ui, sans-serif';
        ctx.fillStyle = hub.isDest ? '#FDE047' : '#E2E8F0';
        ctx.fillText(hub.label, px + 11, py + 4);
      });

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.dragging = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.rotY += dx * 0.008;
    dragRef.current.rotX = Math.max(-0.7, Math.min(0.7, dragRef.current.rotX + dy * 0.006));
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  return (
    <div className="relative w-full h-[360px] sm:h-[440px] lg:h-[500px] select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#071A26]/85 border border-white/15 text-[11px] font-medium text-slate-300 whitespace-nowrap">
        Arrastra el globo 3D para explorar nuestras rutas
      </div>
    </div>
  );
}

function TiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotX = (0.5 - y) * 10;
    const rotY = (x - 0.5) * 12;
    setStyle({
      transform: `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-2px)`,
    });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)',
    });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={style}
      className={`transition-transform duration-200 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}

export default function PruebaWeb3DPage() {
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState<{
    found: boolean;
    status?: string;
    tracking?: string;
    description?: string;
    message?: string;
  } | null>(null);

  const handleQuickTrack = async (e: React.FormEvent) => {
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
        });
      } else {
        setTrackingResult({
          found: false,
          message: 'No encontramos ese tracking todavía en bodega. Si ya lo compraste, puedes prealertarlo desde tu portal.',
        });
      }
    } catch {
      setTrackingResult({
        found: false,
        message: 'No fue posible consultar en este momento. Intenta de nuevo en unos segundos.',
      });
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#041019] text-white antialiased selection:bg-[#FACC15] selection:text-[#041019]">
      {/* Banner discreto de entorno de pruebas */}
      <div className="bg-[#0B2737] border-b border-white/10 px-4 py-1.5 text-center text-[11px] font-semibold text-sky-200 flex items-center justify-center gap-2">
        <Sparkles size={12} className="text-[#FACC15]" />
        <span>Entorno de pruebas · Nueva experiencia Web 3D de Casillero JRS Cargo</span>
      </div>

      {/* Navbar Glass */}
      <header className="sticky top-0 z-40 bg-[#041019]/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/pruebaweb" className="inline-flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-white shadow-sm">
              <Image src="/logo.png" alt="JRS Cargo" width={96} height={32} className="h-6 w-auto object-contain" />
            </span>
            <span className="hidden sm:inline text-sm font-black tracking-tight text-white">JRS CARGO</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#como-funciona" className="hover:text-white transition-colors">Cómo funciona</a>
            <a href="#tarifas" className="hover:text-white transition-colors">Tarifas</a>
            <a href="#rastreo" className="hover:text-white transition-colors">Rastreo</a>
            <a href="#contacto" className="hover:text-white transition-colors">Contacto</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/portal/login"
              className="h-9 px-3.5 rounded-lg border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-white inline-flex items-center transition-colors"
            >
              Iniciar sesión
            </Link>
            <Link
              href="/portal/registro"
              className="h-9 px-3.5 rounded-lg bg-[#FACC15] hover:bg-[#fde047] text-[#041019] text-xs font-extrabold inline-flex items-center gap-1 shadow-sm transition-colors"
            >
              <span>Crear casillero</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO 3D INTERACTIVO */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 55% at 72% 40%, rgba(18, 67, 94, 0.45) 0%, rgba(4, 16, 25, 0) 70%)',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Izquierda: Propuesta de valor + Buscador */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/15 text-xs font-semibold text-[#FACC15]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Casillero Internacional · USA · España · China → Costa Rica</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] text-white">
                Compra en el mundo.{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FACC15] via-amber-300 to-sky-300">
                  Nosotros lo traemos a Costa Rica.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Tu casillero gratuito en Miami, Madrid y China con vuelos frecuentes, tarifas transparentes por libra y rastreo en vivo desde que llega a bodega hasta tus manos.
              </p>

              {/* Rastreo rápido integrado */}
              <form id="rastreo" onSubmit={handleQuickTrack} className="max-w-lg space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2 p-1.5 rounded-2xl bg-white/[0.06] border border-white/15 focus-within:border-[#FACC15]/60 transition-colors">
                  <div className="relative flex-1">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={trackingQuery}
                      onChange={e => setTrackingQuery(e.target.value)}
                      placeholder="Ingresa tu número de tracking..."
                      className="w-full h-11 pl-10 pr-3 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    className="h-11 px-5 rounded-xl bg-[#FACC15] hover:bg-[#fde047] text-[#041019] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0 transition-colors"
                  >
                    {trackingLoading ? <Loader2 size={15} className="animate-spin" /> : <Package size={15} />}
                    <span>Rastrear</span>
                  </button>
                </div>

                {trackingResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs ${
                      trackingResult.found
                        ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-100'
                        : 'bg-white/[0.05] border-white/15 text-slate-300'
                    }`}
                  >
                    {trackingResult.found ? (
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono font-bold text-white">{trackingResult.tracking}</p>
                          <p className="text-emerald-300 font-semibold mt-0.5">{trackingResult.status}</p>
                          <p className="text-slate-300 text-[11px] mt-0.5">{trackingResult.description}</p>
                        </div>
                        <CheckCircle2 size={20} className="text-emerald-400 shrink-0" />
                      </div>
                    ) : (
                      <p>{trackingResult.message}</p>
                    )}
                  </div>
                )}
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/portal/registro"
                  className="h-11 px-5 rounded-xl bg-white text-[#041019] hover:bg-slate-100 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>Abrir casillero gratis</span>
                  <ArrowRight size={14} />
                </Link>
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <Phone size={14} />
                  <span>Cotizar por WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Derecha: Globo 3D Interactivo Real */}
            <div className="lg:col-span-6">
              <Interactive3DGlobe />
            </div>
          </div>
        </div>
      </section>

      {/* CÓMO FUNCIONA (Tarjetas con inclinación 3D al pasar el mouse) */}
      <section id="como-funciona" className="py-16 border-t border-white/10 bg-[#051420]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FACC15]">
              Proceso simple
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Tu casillero internacional en 3 pasos
            </h2>
            <p className="text-sm text-slate-400">
              Sin mensualidades ni costos ocultos. Pagas únicamente por el peso o volumen real de tus paquetes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                icon: Globe,
                title: 'Crea tu casillero gratis',
                desc: 'Regístrate en menos de 1 minuto y obtén tu dirección personalizada en Miami, Madrid y China.',
                accent: 'text-sky-400 bg-sky-500/15 border-sky-400/30',
              },
              {
                step: '02',
                icon: Box,
                title: 'Compra y prealerta',
                desc: 'Compra en Amazon, Shein, eBay, AliExpress o cualquier tienda y envíalo a nuestra bodega.',
                accent: 'text-[#FACC15] bg-amber-500/15 border-amber-400/30',
              },
              {
                step: '03',
                icon: Plane,
                title: 'Recibe en Costa Rica',
                desc: 'Gestionamos el transporte y aduanas. Retira en Heredia o solicita envío a todo el país.',
                accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-400/30',
              },
            ].map(card => {
              const Icon = card.icon;
              return (
                <TiltCard
                  key={card.step}
                  className="rounded-2xl bg-white/[0.04] border border-white/10 hover:border-sky-400/40 p-6 space-y-4 shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <span className={`w-11 h-11 rounded-xl border flex items-center justify-center ${card.accent}`}>
                      <Icon size={20} />
                    </span>
                    <span className="font-mono text-2xl font-black text-white/15">{card.step}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{card.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{card.desc}</p>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* TARIFAS PRINCIPALES */}
      <section id="tarifas" className="py-16 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#FACC15]">
                Tarifas claras
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Modalidades de envío a Costa Rica
              </h2>
            </div>
            <Link
              href="/#cotizador"
              className="text-xs font-bold text-[#FACC15] hover:underline inline-flex items-center gap-1"
            >
              <span>Abrir cotizador completo</span>
              <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Plane,
                badge: 'Más popular',
                title: 'Aéreo Miami',
                price: '$7',
                unit: '/ libra',
                detail: 'Entregas en 3 a 5 días hábiles desde bodega Miami.',
                highlight: true,
              },
              {
                icon: Ship,
                badge: 'Carga grande',
                title: 'Marítimo Miami',
                price: '$25',
                unit: '/ pie³',
                detail: 'Ideal para cajas voluminosas, repuestos y equipo pesado.',
                highlight: false,
              },
              {
                icon: Plane,
                badge: 'Europa',
                title: 'Aéreo España',
                price: '$15',
                unit: '/ kilo',
                detail: 'Compras desde Madrid y tiendas europeas directo a CR.',
                highlight: false,
              },
              {
                icon: Plane,
                badge: 'Asia',
                title: 'Aéreo China',
                price: '$17',
                unit: '/ libra',
                detail: 'Validación previa con agente JRS Cargo antes de despachar.',
                highlight: false,
              },
            ].map(rate => {
              const Icon = rate.icon;
              return (
                <TiltCard
                  key={rate.title}
                  className={`rounded-2xl p-6 border flex flex-col justify-between gap-5 ${
                    rate.highlight
                      ? 'bg-gradient-to-b from-[#0E3347] to-[#071A26] border-[#FACC15]/50 shadow-2xl'
                      : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-9 h-9 rounded-lg bg-white/10 text-[#FACC15] flex items-center justify-center">
                        <Icon size={17} />
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                          rate.highlight
                            ? 'bg-[#FACC15] text-[#041019]'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {rate.badge}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">{rate.title}</h3>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-3xl font-black text-white tabular-nums">{rate.price}</span>
                        <span className="text-xs text-slate-400 font-semibold">{rate.unit}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{rate.detail}</p>
                  </div>

                  <Link
                    href="/portal/registro"
                    className={`h-9 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                      rate.highlight
                        ? 'bg-[#FACC15] hover:bg-[#fde047] text-[#041019]'
                        : 'bg-white/[0.08] hover:bg-white/[0.14] text-white'
                    }`}
                  >
                    <span>Usar este servicio</span>
                    <ArrowRight size={13} />
                  </Link>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER FULL-WIDTH LIMPIO (SIN TEXTOS CORTADOS) */}
      <footer id="contacto" className="border-t border-white/10 bg-[#030C13]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
            <div className="lg:col-span-4 space-y-4">
              <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white shadow-md">
                <Image src="/logo.png" alt="JRS CARGO" width={120} height={40} className="h-8 w-auto object-contain" />
                <div className="border-l border-slate-200 pl-3">
                  <span className="block text-sm font-black tracking-tight text-[#0B2737] leading-none">JRS CARGO</span>
                  <span className="block text-[11px] font-semibold text-slate-500 mt-0.5">Logística Internacional</span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
                Conectamos Costa Rica con el mundo mediante transporte aéreo y marítimo diseñado para hacer tus compras internacionales más simples.
              </p>
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-400" /> Seguro y directo
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} className="text-[#FACC15]" /> Rastreo 24/7
                </span>
              </div>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FACC15] mb-4">Servicios</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li><a href="#tarifas" className="hover:text-white transition-colors">Aéreo Estados Unidos</a></li>
                <li><a href="#tarifas" className="hover:text-white transition-colors">Marítimo Estados Unidos</a></li>
                <li><a href="#tarifas" className="hover:text-white transition-colors">Aéreo España</a></li>
                <li><a href="#tarifas" className="hover:text-white transition-colors">Aéreo China</a></li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FACC15] mb-4">Clientes</h3>
              <ul className="space-y-2.5 text-sm text-slate-300">
                <li><Link href="/casillero" className="hover:text-white transition-colors">Casillero en Miami</Link></li>
                <li><Link href="/portal/registro" className="hover:text-white transition-colors">Crear casillero</Link></li>
                <li><Link href="/portal/login" className="hover:text-white transition-colors">Iniciar sesión</Link></li>
                <li><a href="#rastreo" className="hover:text-white transition-colors">Rastreo</a></li>
              </ul>
            </div>

            <div className="lg:col-span-4">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FACC15] mb-4">Contacto</h3>
              <div className="space-y-2">
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Phone size={14} className="text-emerald-400 shrink-0" />
                    <span>+506 7260 1238</span>
                  </span>
                  <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                </a>
                <a
                  href="mailto:info@jrscargocr.com"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs sm:text-sm transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Mail size={14} className="text-sky-400 shrink-0" />
                    <span>info@jrscargocr.com</span>
                  </span>
                  <ArrowUpRight size={14} className="text-slate-400 shrink-0" />
                </a>
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs sm:text-sm">
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <MapPin size={14} className="text-[#FACC15] shrink-0" />
                    <span>Heredia, Costa Rica</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>JRS CARGO CR © 2026. Todos los derechos reservados.</p>
            <div className="flex items-center gap-5">
              <Link href="/politica-de-privacidad" className="hover:text-slate-300 transition-colors">Política de privacidad</Link>
              <Link href="/terminos-y-condiciones" className="hover:text-slate-300 transition-colors">Términos y condiciones</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
