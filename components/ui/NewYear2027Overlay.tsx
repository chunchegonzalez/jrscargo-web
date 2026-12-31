'use client';

import React, { useEffect, useRef, useState } from 'react';
import { isNewYear2027Season } from '@/lib/holiday';

const SESSION_KEY = 'jrs_new_year_2027_seen_v1';
const TOTAL_DURATION_MS = 9000;

interface TrailPoint {
  x: number;
  y: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: TrailPoint[];
  exploded: boolean;
  scale: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  gravity: number;
  drag: number;
  trail: TrailPoint[];
  twinkle: boolean;
  phase: number;
}

interface ConvergeParticle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  size: number;
  color: string;
  alpha: number;
  delay: number;
}

interface GoldDust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const FIREWORK_PALETTE = [
  '#ffcc5a', // Amarillo corporativo JRS
  '#ff5062', // Coral corporativo JRS
  '#0f4763', // Azul corporativo JRS
  '#38bdf8', // Destello azul luminoso complementario
  '#ffe599', // Dorado metálico
  '#ffffff', // Blanco puro
];

export default function NewYear2027Overlay() {
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [dismissing, setDismissing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isNewYear2027Season()) return;

    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Si sessionStorage está bloqueado, mostrar igualmente una vez en este montaje
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);
    setVisible(true);
    startTimeRef.current = performance.now();
  }, []);

  // Secuencia controlada de 0 a 9 segundos (y cierre limpio)
  useEffect(() => {
    if (!visible) return;

    if (reducedMotion) {
      // Versión accesible de movimiento reducido (sin explosiones ni parpadeos, cierre suave a los 6s)
      setElapsedMs(3600);
      const tFade = setTimeout(() => setDismissing(true), 5200);
      const tEnd = setTimeout(() => setVisible(false), 6000);
      return () => {
        clearTimeout(tFade);
        clearTimeout(tEnd);
      };
    }

    let raf = 0;
    const tick = (now: number) => {
      const ms = now - startTimeRef.current;
      setElapsedMs(ms);
      if (ms >= TOTAL_DURATION_MS) {
        setVisible(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, reducedMotion]);

  // Motor Canvas 60 FPS: fuegos artificiales realistas + partículas convergentes 2027 + destellos dorados
  useEffect(() => {
    if (!visible || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const convergeParticles: ConvergeParticle[] = [];
    const goldDust: GoldDust[] = [];

    // Partículas que convergen cinematográficamente hacia el centro (2027) entre s 2.7 y s 4.4
    const convergeCount = isMobile ? 48 : 95;
    for (let i = 0; i < convergeCount; i++) {
      const angle = (Math.PI * 2 * i) / convergeCount + (Math.random() - 0.5) * 0.25;
      const dist = Math.max(width, height) * (0.32 + Math.random() * 0.28);
      const tx = width * 0.5 + (Math.random() - 0.5) * Math.min(width * 0.52, 380);
      const ty = height * 0.47 + (Math.random() - 0.5) * Math.min(height * 0.16, 110);
      convergeParticles.push({
        x: width * 0.5 + Math.cos(angle) * dist,
        y: height * 0.47 + Math.sin(angle) * dist,
        tx,
        ty,
        size: 1.4 + Math.random() * 2.2,
        color: i % 5 === 0 ? '#ff5062' : i % 3 === 0 ? '#ffffff' : '#ffcc5a',
        alpha: 0,
        delay: Math.random() * 0.45,
      });
    }

    // Destellos dorados ambientales para la celebración final (s 5-8)
    const dustCount = isMobile ? 35 : 75;
    for (let i = 0; i < dustCount; i++) {
      goldDust.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.25 - Math.random() * 0.55,
        size: 1.2 + Math.random() * 2.4,
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const launchRocket = (xRatio: number, targetYRatio: number, color: string, scale = 1) => {
      const startX = width * xRatio;
      const startY = height + 12;
      const targetY = height * targetYRatio;
      const flightFrames = 30 + Math.random() * 14;
      const gravity = 0.14;
      const vy = -((startY - targetY) / flightFrames + 0.5 * gravity * flightFrames);
      const vx = (Math.random() - 0.5) * 1.4;
      rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY,
        color,
        trail: [],
        exploded: false,
        scale,
      });
    };

    const explodeRocket = (r: Rocket) => {
      const count = Math.floor((isMobile ? 48 : 88) * r.scale);
      const secondaryColor =
        r.color === '#ffcc5a'
          ? '#ffffff'
          : r.color === '#ff5062'
          ? '#ffcc5a'
          : '#ffcc5a';

      // Anillo exterior principal
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = (2.1 + Math.random() * 4.4) * r.scale * (isMobile ? 0.82 : 1);
        const depthScale = 0.65 + Math.random() * 0.6;
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 4 === 0 ? secondaryColor : r.color,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.01,
          size: (1.5 + Math.random() * 1.9) * depthScale,
          gravity: 0.048,
          drag: 0.968,
          trail: [],
          twinkle: i % 3 === 0,
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Núcleo brillante dorado/blanco
      const coreCount = isMobile ? 14 : 26;
      for (let i = 0; i < coreCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.6 + Math.random() * 1.9) * r.scale;
        sparks.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 2 === 0 ? '#ffffff' : '#ffe599',
          alpha: 1,
          decay: 0.02 + Math.random() * 0.012,
          size: 1.4 + Math.random() * 1.4,
          gravity: 0.03,
          drag: 0.95,
          trail: [],
          twinkle: true,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    // Coreografía temporal de lanzamientos (en ms desde inicio)
    const schedule: { atMs: number; x: number; y: number; color: string; scale: number; fired: boolean }[] = [
      // Fase 1-3s: espectáculo principal de bienvenida
      { atMs: 850, x: 0.24, y: 0.28, color: '#ffcc5a', scale: 1.05, fired: false },
      { atMs: 1150, x: 0.76, y: 0.26, color: '#ff5062', scale: 1.0, fired: false },
      { atMs: 1500, x: 0.5, y: 0.22, color: '#0f4763', scale: 1.15, fired: false },
      { atMs: 1850, x: 0.34, y: 0.34, color: '#ffe599', scale: 0.95, fired: false },
      { atMs: 2150, x: 0.68, y: 0.32, color: '#38bdf8', scale: 1.0, fired: false },
      { atMs: 2450, x: 0.18, y: 0.38, color: '#ff5062', scale: 0.9, fired: false },
      { atMs: 2650, x: 0.82, y: 0.36, color: '#ffcc5a', scale: 0.95, fired: false },
      // Fase 5-7.4s: destellos dorados y celebración final elegante
      { atMs: 5100, x: 0.22, y: 0.25, color: '#ffcc5a', scale: 1.1, fired: false },
      { atMs: 5450, x: 0.78, y: 0.24, color: '#ff5062', scale: 1.1, fired: false },
      { atMs: 5900, x: 0.5, y: 0.2, color: '#ffe599', scale: 1.2, fired: false },
      { atMs: 6350, x: 0.32, y: 0.3, color: '#38bdf8', scale: 0.95, fired: false },
      { atMs: 6650, x: 0.7, y: 0.29, color: '#ffcc5a', scale: 1.0, fired: false },
    ];

    let rafId = 0;

    const render = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const sec = elapsed / 1000;

      // Limpiar frame con desvanecimiento suave para estelas sedosas
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);

      // Disparar cohetes programados
      for (let i = 0; i < schedule.length; i++) {
        const item = schedule[i];
        if (!item.fired && elapsed >= item.atMs) {
          item.fired = true;
          launchRocket(item.x, item.y, item.color, item.scale);
        }
      }

      ctx.globalCompositeOperation = 'lighter';

      // Actualizar y dibujar cohetes ascendiendo
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.14;

        // Estela luminosa del cohete
        if (r.trail.length > 1) {
          for (let j = 1; j < r.trail.length; j++) {
            const frac = j / r.trail.length;
            ctx.beginPath();
            ctx.moveTo(r.trail[j - 1].x, r.trail[j - 1].y);
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
            ctx.strokeStyle = r.color;
            ctx.globalAlpha = frac * 0.85;
            ctx.lineWidth = frac * 2.6;
            ctx.stroke();
          }
        }

        // Cabeza del cohete
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -0.6 || r.y <= r.targetY) {
          explodeRocket(r);
          rockets.splice(i, 1);
        }
      }

      // Actualizar y dibujar chispas de explosión con estela y destello
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 7) s.trail.shift();

        s.vx *= s.drag;
        s.vy *= s.drag;
        s.vy += s.gravity;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle ? 0.65 + 0.35 * Math.sin(sec * 24 + s.phase) : 1;
        const drawAlpha = Math.max(0, s.alpha * flicker);

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let j = 1; j < s.trail.length; j++) {
            ctx.lineTo(s.trail[j].x, s.trail[j].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = drawAlpha * 0.65;
          ctx.lineWidth = s.size * 0.85;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.globalAlpha = drawAlpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Partículas convergentes hacia el 2027 (segundos 2.6 a 4.6)
      if (sec >= 2.5 && sec <= 4.9) {
        for (let i = 0; i < convergeParticles.length; i++) {
          const p = convergeParticles[i];
          const localT = (sec - 2.5 - p.delay) / 1.45;
          if (localT <= 0 || localT >= 1.25) continue;

          const clamped = Math.min(1, localT);
          const ease = 1 - Math.pow(1 - clamped, 3);
          const cx = p.x + (p.tx - p.x) * ease;
          const cy = p.y + (p.ty - p.y) * ease;
          const fade =
            localT < 0.25
              ? localT / 0.25
              : localT > 0.85
              ? Math.max(0, 1 - (localT - 0.85) / 0.4)
              : 1;

          ctx.globalAlpha = fade * 0.9;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(cx, cy, p.size * (1.2 - ease * 0.35), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Destellos dorados suaves (segundos 4.5 a 8.5)
      if (sec >= 4.4 && sec <= 8.8) {
        const dustEnv =
          sec < 5.2
            ? (sec - 4.4) / 0.8
            : sec > 7.8
            ? Math.max(0, 1 - (sec - 7.8))
            : 1;
        for (let i = 0; i < goldDust.length; i++) {
          const d = goldDust[i];
          d.x += d.vx;
          d.y += d.vy;
          if (d.y < -10) d.y = height + 10;
          if (d.x < -10) d.x = width + 10;
          if (d.x > width + 10) d.x = -10;

          const glow = 0.5 + 0.5 * Math.sin(sec * 4.5 + d.phase);
          ctx.globalAlpha = d.alpha * dustEnv * glow * 0.85;
          ctx.fillStyle = i % 4 === 0 ? '#ffffff' : FIREWORK_PALETTE[0];
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      if (elapsed < TOTAL_DURATION_MS) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [visible, reducedMotion]);

  if (!visible) return null;

  const sec = elapsedMs / 1000;

  // 0-1s oscurecimiento progresivo | 8-9s desaparición gradual
  const backdropOpacity = dismissing
    ? 0
    : reducedMotion
    ? 1
    : sec < 1
    ? Math.min(1, sec)
    : sec >= 8
    ? Math.max(0, 1 - (sec - 8))
    : 1;

  // 3-5s aparición animada del 2027 y mensaje | 8-9s salida suave
  const titleVisible = reducedMotion ? !dismissing : sec >= 3.0 && sec < 8.15;
  const subVisible = reducedMotion ? !dismissing : sec >= 3.65 && sec < 8.15;
  const climaxGlow = !reducedMotion && sec >= 5.0 && sec < 8.1;

  const handleSkip = () => {
    setDismissing(true);
    setTimeout(() => setVisible(false), 320);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Celebración de Año Nuevo 2027 JRS Cargo"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden select-none transition-opacity duration-500"
      style={{
        opacity: backdropOpacity,
        pointerEvents: backdropOpacity < 0.08 ? 'none' : 'auto',
      }}
    >
      <style jsx>{`
        @keyframes jrsGoldShimmer {
          0% {
            background-position: -180% center;
          }
          100% {
            background-position: 180% center;
          }
        }
        .jrs-2027-gold {
          background-image: linear-gradient(
            110deg,
            #b88224 0%,
            #ffcc5a 24%,
            #fff7d6 45%,
            #ffcc5a 62%,
            #d99826 82%,
            #fff1b8 100%
          );
          background-size: 220% auto;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: jrsGoldShimmer 3.6s linear infinite;
          filter: drop-shadow(0 0 28px rgba(255, 204, 90, 0.45))
            drop-shadow(0 8px 24px rgba(0, 0, 0, 0.65));
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-2027-gold {
            animation: none;
          }
        }
      `}</style>

      {/* Fondo cinematográfico oscurecido con profundidad azul JRS */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(15, 71, 99, 0.84) 0%, rgba(5, 19, 30, 0.93) 62%, rgba(2, 9, 15, 0.96) 100%)',
        }}
      />

      {/* Resplandor dorado sutil detrás del 2027 durante el clímax */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full transition-opacity duration-1000"
        style={{
          opacity: climaxGlow ? 0.5 : titleVisible ? 0.28 : 0,
          background:
            'radial-gradient(circle, rgba(255,204,90,0.34) 0%, rgba(255,80,98,0.14) 45%, rgba(15,71,99,0) 72%)',
        }}
      />

      {/* Canvas a pantalla completa para fuegos artificiales y partículas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        />
      )}

      {/* Botón discreto para omitir */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed top-5 right-5 z-20 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white/80 hover:text-white text-xs font-medium tracking-wide backdrop-blur-md transition-colors cursor-pointer"
      >
        Omitir
      </button>

      {/* Mensaje central cinematográfico */}
      <div className="relative z-10 max-w-3xl mx-auto px-6 text-center flex flex-col items-center">
        <p
          className="text-sm sm:text-base md:text-lg font-semibold uppercase tracking-[0.3em] text-[#FFCC5A] transition-all duration-1000 ease-out"
          style={{
            opacity: titleVisible ? 1 : 0,
            transform: titleVisible ? 'translateY(0px)' : 'translateY(14px)',
          }}
        >
          ¡Feliz Año Nuevo!
        </p>

        <h1
          className="jrs-2027-gold font-black tracking-tight leading-none my-2 sm:my-3 transition-all duration-1000 ease-out"
          style={{
            fontSize: 'clamp(4.75rem, 17vw, 11.5rem)',
            opacity: titleVisible ? 1 : 0,
            transform: titleVisible ? 'scale(1) translateY(0px)' : 'scale(0.86) translateY(20px)',
          }}
        >
          2027
        </h1>

        <div
          className="w-24 h-[2px] rounded-full my-4 sm:my-5 transition-all duration-1000 ease-out"
          style={{
            background: 'linear-gradient(90deg, transparent, #FF5062, #FFCC5A, transparent)',
            opacity: subVisible ? 1 : 0,
            transform: subVisible ? 'scaleX(1)' : 'scaleX(0.2)',
          }}
        />

        <div
          className="space-y-1.5 transition-all duration-1000 ease-out"
          style={{
            opacity: subVisible ? 1 : 0,
            transform: subVisible ? 'translateY(0px)' : 'translateY(16px)',
          }}
        >
          <p className="text-base sm:text-xl md:text-2xl font-medium text-white/95 tracking-tight">
            Gracias por confiar en nosotros.
          </p>
          <p className="text-sm sm:text-base md:text-lg text-slate-200/85 font-normal">
            Un nuevo año, más destinos y nuevas oportunidades.
          </p>
        </div>

        <div
          className="mt-7 sm:mt-9 flex items-center gap-2.5 transition-all duration-1000 ease-out"
          style={{
            opacity: subVisible ? 1 : 0,
            transform: subVisible ? 'translateY(0px)' : 'translateY(12px)',
          }}
        >
          <span className="h-[1px] w-6 bg-white/30" />
          <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.26em] text-white">
            JRS Cargo
          </span>
          <span className="h-[1px] w-6 bg-white/30" />
        </div>
      </div>
    </div>
  );
}
