'use client';

import React, { useEffect, useRef, useState } from 'react';
import { isNewYear2027Season } from '@/lib/holiday';

const CYCLE_MS = 20000;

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
  trail: { x: number; y: number }[];
}

interface AmbientGlint {
  x: number;
  y: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
}

const BRAND_COLORS = ['#0F4763', '#FF5062', '#FFCC5A', '#E5A620'];

export default function HeroNewYear2027Backdrop() {
  const [active, setActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [phase, setPhase] = useState<'2026' | 'morph' | '2027'>('2026');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const burstTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isNewYear2027Season()) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);
    setActive(true);
    if (prefersReduced) {
      setPhase('2027');
    }
  }, []);

  // Paralaje 3D sutil con el puntero en escritorio
  useEffect(() => {
    if (!active || reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      if (window.innerWidth < 1024) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      setTilt({ rx: -ny * 8, ry: nx * 10 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [active, reducedMotion]);

  // Ciclo automático cada 20 segundos: 2026 -> transición 6->7 + fuegos -> 2027 + ¡Feliz Año Nuevo! -> reinicio
  useEffect(() => {
    if (!active || reducedMotion) return;

    let tMorph: ReturnType<typeof setTimeout>;
    let t2027: ReturnType<typeof setTimeout>;
    let tReset: ReturnType<typeof setTimeout>;

    const runCycle = () => {
      setPhase('2026');

      // Al segundo 8.5 (primera vez más ágil) o 11.0 inicia la transformación 6 -> 7
      tMorph = setTimeout(() => {
        setPhase('morph');
        burstTriggerRef.current?.();
      }, 10500);

      // Segundo 12.1: consolidar 2027 + "¡Feliz Año Nuevo!"
      t2027 = setTimeout(() => {
        setPhase('2027');
      }, 12100);

      // Segundo 18.8: transición suave de regreso antes de cerrar el ciclo de 20s
      tReset = setTimeout(() => {
        setPhase('2026');
      }, 18800);
    };

    runCycle();
    const interval = setInterval(runCycle, CYCLE_MS);

    return () => {
      clearInterval(interval);
      clearTimeout(tMorph);
      clearTimeout(t2027);
      clearTimeout(tReset);
    };
  }, [active, reducedMotion]);

  // Motor Canvas liviano para partículas luminosas y explosiones en los extremos del Hero
  useEffect(() => {
    if (!active || reducedMotion) return;
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    let width = wrapper.clientWidth || window.innerWidth;
    let height = wrapper.clientHeight || 620;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);

    const resize = () => {
      width = wrapper.clientWidth || window.innerWidth;
      height = wrapper.clientHeight || 620;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const sparks: Spark[] = [];
    const glints: AmbientGlint[] = [];

    // Destellos dorados suaves distribuidos en los extremos y espacios libres
    const glintCount = isMobile ? 16 : 32;
    for (let i = 0; i < glintCount; i++) {
      // Favorecer bordes izquierdo/derecho y franja superior
      const edgeBand = i % 3 === 0 ? Math.random() * 0.14 : i % 3 === 1 ? 0.86 + Math.random() * 0.14 : Math.random();
      const yPos = i % 3 === 2 ? Math.random() * 0.24 * height : Math.random() * height;
      glints.push({
        x: edgeBand * width,
        y: yPos,
        vy: -0.18 - Math.random() * 0.25,
        size: 1.8 + Math.random() * 2.4,
        color: BRAND_COLORS[i % BRAND_COLORS.length],
        phase: Math.random() * Math.PI * 2,
      });
    }

    const spawnBurst = (cx: number, cy: number, mainColor: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.22;
        const speed = (1.6 + Math.random() * 3.6) * (isMobile ? 0.78 : 1);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? '#FFCC5A' : mainColor,
          alpha: 0.95,
          decay: 0.013 + Math.random() * 0.01,
          size: 1.6 + Math.random() * 2.1,
          gravity: 0.045,
          drag: 0.962,
          trail: [],
        });
      }
    };

    // Secuencia de explosiones en los espacios libres y extremos cuando el 6 pasa a 7
    burstTriggerRef.current = () => {
      const burstCount = isMobile ? 28 : 48;
      // 1. Destello justo alrededor del dígito 6->7 (zona superior-centro-derecha)
      spawnBurst(width * 0.52, height * 0.18, '#FF5062', burstCount);
      // 2. Extremos superiores libres
      setTimeout(() => spawnBurst(width * 0.1, height * 0.16, '#FFCC5A', burstCount - 8), 220);
      setTimeout(() => spawnBurst(width * 0.91, height * 0.18, '#0F4763', burstCount - 8), 420);
      // 3. Extremos medios/inferiores
      setTimeout(() => spawnBurst(width * 0.93, height * 0.72, '#FF5062', burstCount - 10), 760);
      setTimeout(() => spawnBurst(width * 0.08, height * 0.78, '#FFCC5A', burstCount - 10), 980);
      // 4. Ráfaga final dorada
      setTimeout(() => spawnBurst(width * 0.48, height * 0.14, '#FFCC5A', burstCount), 1350);
    };

    let rafId = 0;
    let tick = 0;

    const render = () => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) return;
      tick += 0.025;

      ctx.clearRect(0, 0, width, height);

      // Destellos ambientales sutiles en bordes
      for (let i = 0; i < glints.length; i++) {
        const g = glints[i];
        g.y += g.vy;
        if (g.y < -8) g.y = height + 8;

        const twinkle = 0.22 + 0.38 * ((Math.sin(tick * 2.2 + g.phase) + 1) * 0.5);
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Chispas y estelas de fuegos artificiales (diseñadas para verse nítidas sobre blanco)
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

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let j = 1; j < s.trail.length; j++) {
            ctx.lineTo(s.trail[j].x, s.trail[j].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = s.alpha * 0.55;
          ctx.lineWidth = s.size * 0.9;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.globalAlpha = s.alpha * 0.9;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      burstTriggerRef.current = null;
    };
  }, [active, reducedMotion]);

  if (!active) return null;

  const is2027 = phase === '2027';
  const isMorph = phase === 'morph';

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      <style jsx>{`
        .jrs-ny-3d-num {
          text-shadow:
            0 1px 0 rgba(15, 71, 99, 0.08),
            0 2px 0 rgba(15, 71, 99, 0.07),
            0 3px 0 rgba(15, 71, 99, 0.06),
            0 4px 0 rgba(15, 71, 99, 0.05),
            0 14px 28px rgba(15, 71, 99, 0.08);
        }
        .jrs-ny-7-gold {
          background-image: linear-gradient(135deg, #0F4763 0%, #FF5062 48%, #FFCC5A 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter: drop-shadow(0 8px 20px rgba(255, 80, 98, 0.22));
        }
      `}</style>

      {/* Canvas de partículas luminosas y fuegos artificiales en los extremos */}
      {!reducedMotion && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      )}

      {/* Número 3D de fondo (2026 -> 2027) ubicado en la zona libre superior sin tapar el texto */}
      <div
        className="absolute left-1/2 top-2 sm:top-4 -translate-x-1/2 flex flex-col items-center transition-transform duration-300 ease-out"
        style={{
          transform: `translateX(-50%) perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
        }}
      >
        <div
          className="flex items-baseline font-black tracking-tighter leading-none"
          style={{ fontSize: 'clamp(4.2rem, 11vw, 9.5rem)' }}
        >
          <span
            className="jrs-ny-3d-num transition-colors duration-700"
            style={{
              color: is2027 ? 'rgba(15, 71, 99, 0.11)' : 'rgba(15, 71, 99, 0.065)',
            }}
          >
            202
          </span>

          {/* Dígito 6 -> 7 con rotación 3D cinematográfica */}
          <span className="relative inline-block w-[0.65em] h-[1em] align-baseline" style={{ perspective: '700px' }}>
            {/* Dígito 6 saliente */}
            <span
              className="jrs-ny-3d-num absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-in-out"
              style={{
                color: 'rgba(15, 71, 99, 0.075)',
                opacity: is2027 || isMorph ? 0 : 1,
                transform:
                  is2027 || isMorph
                    ? 'rotateX(-92deg) translateY(-18%) scale(0.75)'
                    : 'rotateX(0deg) translateY(0%) scale(1)',
                transformOrigin: 'center center',
              }}
            >
              6
            </span>

            {/* Dígito 7 entrante con acabado corporativo dorado/coral */}
            <span
              className="jrs-ny-7-gold absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-out"
              style={{
                opacity: is2027 ? 0.32 : isMorph ? 0.24 : 0,
                transform:
                  is2027
                    ? 'rotateX(0deg) translateY(0%) scale(1.04)'
                    : isMorph
                    ? 'rotateX(22deg) translateY(6%) scale(0.96)'
                    : 'rotateX(92deg) translateY(20%) scale(0.75)',
                transformOrigin: 'center center',
              }}
            >
              7
            </span>
          </span>
        </div>

        {/* Mensaje elegante «¡Feliz Año Nuevo!» al completar 2027 */}
        <div
          className="mt-0.5 inline-flex items-center gap-2 px-3 py-0.5 rounded-full border transition-all duration-700"
          style={{
            opacity: is2027 ? 1 : 0,
            transform: is2027 ? 'translateY(0px) scale(1)' : 'translateY(8px) scale(0.95)',
            backgroundColor: 'rgba(255, 255, 255, 0.85)',
            borderColor: 'rgba(255, 204, 90, 0.55)',
            boxShadow: '0 6px 20px rgba(15, 71, 99, 0.08)',
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF5062]" />
          <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-[#0F4763]">
            ¡Feliz Año Nuevo!
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#FFCC5A]" />
        </div>
      </div>
    </div>
  );
}
