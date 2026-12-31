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
    let height = wrapper.clientHeight || 128;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);

    const resize = () => {
      width = wrapper.clientWidth || window.innerWidth;
      height = wrapper.clientHeight || 128;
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

    // Destellos dorados suaves distribuidos en los lados libres de la franja superior
    const glintCount = isMobile ? 14 : 28;
    for (let i = 0; i < glintCount; i++) {
      const isLeft = i % 2 === 0;
      const xRatio = isLeft ? 0.04 + Math.random() * 0.34 : 0.62 + Math.random() * 0.34;
      glints.push({
        x: xRatio * width,
        y: Math.random() * height,
        vy: -0.14 - Math.random() * 0.22,
        size: 1.6 + Math.random() * 2.2,
        color: BRAND_COLORS[i % BRAND_COLORS.length],
        phase: Math.random() * Math.PI * 2,
      });
    }

    const spawnBurst = (cx: number, cy: number, mainColor: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
        const speed = (1.3 + Math.random() * 2.8) * (isMobile ? 0.72 : 1);
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? '#FFCC5A' : mainColor,
          alpha: 0.95,
          decay: 0.015 + Math.random() * 0.012,
          size: 1.5 + Math.random() * 1.9,
          gravity: 0.035,
          drag: 0.958,
          trail: [],
        });
      }
    };

    // Secuencia de explosiones en la franja superior limpia cuando el 6 pasa a 7
    burstTriggerRef.current = () => {
      const burstCount = isMobile ? 24 : 42;
      // 1. Destello justo alrededor del dígito 6 -> 7
      spawnBurst(width * 0.55, height * 0.45, '#FF5062', burstCount);
      // 2. Lados izquierdo y derecho libres
      setTimeout(() => spawnBurst(width * 0.18, height * 0.48, '#FFCC5A', burstCount - 6), 200);
      setTimeout(() => spawnBurst(width * 0.82, height * 0.46, '#0F4763', burstCount - 6), 400);
      // 3. Ráfagas secundarias simétricas
      setTimeout(() => spawnBurst(width * 0.31, height * 0.36, '#FF5062', burstCount - 10), 720);
      setTimeout(() => spawnBurst(width * 0.69, height * 0.38, '#FFCC5A', burstCount - 10), 940);
      // 4. Destello dorado final en el centro
      setTimeout(() => spawnBurst(width * 0.5, height * 0.44, '#FFCC5A', burstCount), 1300);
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
      className="pointer-events-none relative z-10 w-full overflow-hidden select-none bg-white pt-1 pb-4 sm:pt-2 sm:pb-5 mb-4 sm:mb-6"
    >
      <style jsx>{`
        .jrs-ny-3d-num {
          text-shadow:
            0 1px 0 rgba(15, 71, 99, 0.16),
            0 2px 0 rgba(15, 71, 99, 0.13),
            0 3px 0 rgba(15, 71, 99, 0.1),
            0 4px 0 rgba(15, 71, 99, 0.07),
            0 12px 24px rgba(15, 71, 99, 0.12);
        }
        .jrs-ny-7-gold {
          background-image: linear-gradient(135deg, #0F4763 0%, #FF5062 48%, #FFCC5A 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter: drop-shadow(0 6px 16px rgba(255, 80, 98, 0.28));
        }
      `}</style>

      {/* Canvas de partículas luminosas y fuegos artificiales en los espacios laterales libres */}
      {!reducedMotion && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      )}

      {/* Franja limpia centrada para el número 3D (2026 -> 2027), 0% traslape con texto o mapa */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 flex flex-col items-center justify-center">
        <div
          className="flex flex-col items-center transition-transform duration-300 ease-out"
          style={{
            transform: `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
          }}
        >
          <div
            className="flex items-baseline font-black tracking-tighter leading-none"
            style={{ fontSize: 'clamp(2.85rem, 6.4vw, 4.75rem)' }}
          >
            <span
              className="jrs-ny-3d-num transition-colors duration-700"
              style={{
                color: is2027 ? 'rgba(15, 71, 99, 0.9)' : 'rgba(15, 71, 99, 0.26)',
              }}
            >
              202
            </span>

            {/* Dígito 6 -> 7 con rotación 3D cinematográfica */}
            <span
              className="relative inline-block w-[0.66em] h-[1em] align-baseline"
              style={{ perspective: '700px' }}
            >
              {/* Dígito 6 saliente */}
              <span
                className="jrs-ny-3d-num absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-in-out"
                style={{
                  color: 'rgba(15, 71, 99, 0.3)',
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
                  opacity: is2027 ? 1 : isMorph ? 0.72 : 0,
                  transform:
                    is2027
                      ? 'rotateX(0deg) translateY(0%) scale(1.06)'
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

          {/* Mensaje elegante «¡Feliz Año Nuevo!» con altura reservada para evitar saltos de layout */}
          <div className="mt-1.5 h-6 flex items-center justify-center">
            <div
              className="inline-flex items-center gap-2 px-3.5 py-0.5 rounded-full border transition-all duration-700"
              style={{
                opacity: is2027 ? 1 : 0,
                transform: is2027 ? 'translateY(0px) scale(1)' : 'translateY(6px) scale(0.95)',
                backgroundColor: 'rgba(255, 255, 255, 0.94)',
                borderColor: 'rgba(255, 204, 90, 0.65)',
                boxShadow: '0 6px 18px rgba(15, 71, 99, 0.08)',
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
      </div>

      {/* Línea divisoria muy sutil para separar la franja del contenido del Hero */}
      <div className="mt-3 sm:mt-4 max-w-4xl mx-auto h-px bg-gradient-to-r from-transparent via-slate-200/80 to-transparent" />
    </div>
  );
}
