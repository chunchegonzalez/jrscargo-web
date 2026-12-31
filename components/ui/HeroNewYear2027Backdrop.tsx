'use client';

import React, { useEffect, useRef, useState } from 'react';
import { isNewYear2027Season } from '@/lib/holiday';

const CYCLE_MS = 20000;

type ShapeType = 'package' | 'plane' | 'ship' | 'star';

interface ShapedSpark {
  cx: number;
  cy: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  age: number;
  holdDuration: number;
  maxAge: number;
  twinklePhase: number;
  trail: { x: number; y: number }[];
}

interface Rocket {
  x: number;
  y: number;
  startY: number;
  targetY: number;
  progress: number;
  color: string;
  shape: ShapeType;
  flipX: boolean;
  scale: number;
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

function sampleSegment(
  pts: { x: number; y: number; color?: string }[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  steps: number,
  color?: string
) {
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    pts.push({
      x: x1 + (x2 - x1) * t,
      y: y1 + (y2 - y1) * t,
      color,
    });
  }
}

function buildShapePoints(shape: ShapeType, flipX: boolean): { x: number; y: number; color: string }[] {
  const raw: { x: number; y: number; color?: string }[] = [];

  if (shape === 'package') {
    // Caja / Paquete 3D isométrico con cinta superior
    const top = { x: 0, y: -0.95 };
    const left = { x: -0.88, y: -0.45 };
    const right = { x: 0.88, y: -0.45 };
    const mid = { x: 0, y: 0.05 };
    const botLeft = { x: -0.88, y: 0.55 };
    const botRight = { x: 0.88, y: 0.55 };
    const bot = { x: 0, y: 1.0 };

    // Cara superior
    sampleSegment(raw, top.x, top.y, right.x, right.y, 7, '#FFCC5A');
    sampleSegment(raw, right.x, right.y, mid.x, mid.y, 7, '#FFCC5A');
    sampleSegment(raw, mid.x, mid.y, left.x, left.y, 7, '#FFCC5A');
    sampleSegment(raw, left.x, left.y, top.x, top.y, 7, '#FFCC5A');
    // Aristas verticales y base
    sampleSegment(raw, left.x, left.y, botLeft.x, botLeft.y, 6, '#0F4763');
    sampleSegment(raw, right.x, right.y, botRight.x, botRight.y, 6, '#0F4763');
    sampleSegment(raw, mid.x, mid.y, bot.x, bot.y, 6, '#0F4763');
    sampleSegment(raw, botLeft.x, botLeft.y, bot.x, bot.y, 7, '#0F4763');
    sampleSegment(raw, botRight.x, botRight.y, bot.x, bot.y, 7, '#0F4763');
    // Cinta diagonal coral de sellado sobre la tapa
    sampleSegment(raw, -0.44, -0.7, 0.44, -0.2, 6, '#FF5062');
  } else if (shape === 'plane') {
    // Avión de carga estilizado (inclinado hacia arriba)
    // Fuselaje
    sampleSegment(raw, -0.95, 0.25, 0.95, -0.35, 14, '#0F4763');
    // Ala superior
    sampleSegment(raw, 0.12, -0.08, -0.32, -0.88, 9, '#FF5062');
    sampleSegment(raw, -0.32, -0.88, -0.52, -0.76, 3, '#FF5062');
    sampleSegment(raw, -0.52, -0.76, -0.18, 0.02, 7, '#FF5062');
    // Ala inferior
    sampleSegment(raw, 0.08, -0.05, 0.46, 0.68, 9, '#FF5062');
    sampleSegment(raw, 0.46, 0.68, 0.24, 0.78, 3, '#FF5062');
    sampleSegment(raw, 0.24, 0.78, -0.16, 0.04, 7, '#FF5062');
    // Cola vertical
    sampleSegment(raw, -0.76, 0.19, -0.98, -0.22, 5, '#FFCC5A');
    sampleSegment(raw, -0.98, -0.22, -0.62, 0.12, 4, '#FFCC5A');
  } else if (shape === 'ship') {
    // Barco porta-contenedores minimalista
    // Casco
    sampleSegment(raw, -0.98, 0.18, 0.98, 0.18, 12, '#0F4763');
    sampleSegment(raw, -0.98, 0.18, -0.72, 0.62, 5, '#0F4763');
    sampleSegment(raw, 0.98, 0.18, 0.76, 0.62, 5, '#0F4763');
    sampleSegment(raw, -0.72, 0.62, 0.76, 0.62, 10, '#0F4763');
    // Contenedores apilados (coral y amarillo)
    sampleSegment(raw, -0.68, 0.14, -0.68, -0.28, 4, '#FF5062');
    sampleSegment(raw, -0.68, -0.28, -0.08, -0.28, 5, '#FF5062');
    sampleSegment(raw, -0.08, -0.28, -0.08, 0.14, 4, '#FF5062');
    sampleSegment(raw, -0.52, -0.28, -0.52, -0.62, 3, '#FFCC5A');
    sampleSegment(raw, -0.52, -0.62, 0.06, -0.62, 5, '#FFCC5A');
    sampleSegment(raw, 0.06, -0.62, 0.06, -0.28, 3, '#FFCC5A');
    // Cabina / puente
    sampleSegment(raw, 0.24, 0.14, 0.24, -0.52, 5, '#0F4763');
    sampleSegment(raw, 0.24, -0.52, 0.66, -0.52, 4, '#0F4763');
    sampleSegment(raw, 0.66, -0.52, 0.66, 0.14, 5, '#0F4763');
    // Ola sutil debajo
    sampleSegment(raw, -0.82, 0.84, 0.82, 0.84, 8, '#E5A620');
  } else {
    // Estrella festiva de Año Nuevo (5 puntas)
    const outer = 0.96;
    const inner = 0.4;
    const verts: { x: number; y: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (Math.PI * i) / 5;
      verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    for (let i = 0; i < 10; i++) {
      const p1 = verts[i];
      const p2 = verts[(i + 1) % 10];
      sampleSegment(raw, p1.x, p1.y, p2.x, p2.y, 4, i % 2 === 0 ? '#FFCC5A' : '#FF5062');
    }
  }

  return raw.map((p, idx) => ({
    x: flipX ? -p.x : p.x,
    y: p.y,
    color: p.color || BRAND_COLORS[idx % BRAND_COLORS.length],
  }));
}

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

  // Ciclo automático cada 20 segundos: 2026 -> transición 6->7 + gran final -> 2027 + ¡Feliz Año Nuevo! -> reinicio
  useEffect(() => {
    if (!active || reducedMotion) return;

    let tMorph: ReturnType<typeof setTimeout>;
    let t2027: ReturnType<typeof setTimeout>;
    let tReset: ReturnType<typeof setTimeout>;

    const runCycle = () => {
      setPhase('2026');

      tMorph = setTimeout(() => {
        setPhase('morph');
        burstTriggerRef.current?.();
      }, 10500);

      t2027 = setTimeout(() => {
        setPhase('2027');
      }, 12100);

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

  // Motor Canvas para fuegos artificiales continuos en las esquinas formando paquetes, aviones, barcos y estrellas
  useEffect(() => {
    if (!active || reducedMotion) return;
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    let width = wrapper.clientWidth || window.innerWidth;
    let height = wrapper.clientHeight || 144;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);

    const resize = () => {
      width = wrapper.clientWidth || window.innerWidth;
      height = wrapper.clientHeight || 144;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets: Rocket[] = [];
    const sparks: ShapedSpark[] = [];
    const glints: AmbientGlint[] = [];

    // Destellos suaves en los extremos
    const glintCount = isMobile ? 12 : 24;
    for (let i = 0; i < glintCount; i++) {
      const isLeft = i % 2 === 0;
      const xRatio = isLeft ? 0.03 + Math.random() * 0.28 : 0.69 + Math.random() * 0.28;
      glints.push({
        x: xRatio * width,
        y: Math.random() * height,
        vy: -0.12 - Math.random() * 0.18,
        size: 1.4 + Math.random() * 1.8,
        color: BRAND_COLORS[i % BRAND_COLORS.length],
        phase: Math.random() * Math.PI * 2,
      });
    }

    const spawnShapedBurst = (
      cx: number,
      cy: number,
      shape: ShapeType,
      flipX: boolean,
      scale: number
    ) => {
      const pts = buildShapePoints(shape, flipX);
      const step = isMobile ? 2 : 1;
      for (let i = 0; i < pts.length; i += step) {
        const p = pts[i];
        const jitterX = (Math.random() - 0.5) * 2.2;
        const jitterY = (Math.random() - 0.5) * 2.2;
        sparks.push({
          cx,
          cy,
          tx: cx + p.x * scale + jitterX,
          ty: cy + p.y * scale + jitterY,
          x: cx,
          y: cy,
          vx: (Math.random() - 0.5) * 0.55,
          vy: 0.25 + Math.random() * 0.55,
          color: p.color,
          size: isMobile ? 1.8 : 2.1,
          age: 0,
          holdDuration: 1.35 + Math.random() * 0.2,
          maxAge: 2.35 + Math.random() * 0.35,
          twinklePhase: Math.random() * Math.PI * 2,
          trail: [],
        });
      }

      // Chispas de destello alrededor de la figura
      const haloCount = isMobile ? 10 : 18;
      for (let i = 0; i < haloCount; i++) {
        const angle = (Math.PI * 2 * i) / haloCount + Math.random() * 0.3;
        const r = scale * (1.05 + Math.random() * 0.35);
        sparks.push({
          cx,
          cy,
          tx: cx + Math.cos(angle) * r,
          ty: cy + Math.sin(angle) * r,
          x: cx,
          y: cy,
          vx: Math.cos(angle) * 0.4,
          vy: 0.3 + Math.random() * 0.4,
          color: i % 2 === 0 ? '#FFCC5A' : '#FF5062',
          size: 1.4,
          age: 0,
          holdDuration: 0.9,
          maxAge: 1.85,
          twinklePhase: Math.random() * Math.PI * 2,
          trail: [],
        });
      }
    };

    const launchCornerFirework = (side: 'left' | 'right', shape: ShapeType) => {
      const xRatio =
        side === 'left'
          ? isMobile
            ? 0.14
            : 0.1 + Math.random() * 0.08
          : isMobile
          ? 0.86
          : 0.82 + Math.random() * 0.08;
      const targetY = height * (0.44 + (Math.random() - 0.5) * 0.1);
      const scale = isMobile
        ? Math.min(24, height * 0.2)
        : Math.min(36, height * 0.28);

      rockets.push({
        x: width * xRatio,
        y: height * 0.96,
        startY: height * 0.96,
        targetY,
        progress: 0,
        color: side === 'left' ? '#FF5062' : '#0F4763',
        shape,
        flipX: side === 'right' && shape === 'plane',
        scale,
        trail: [],
      });
    };

    // Secuencia continua en las esquinas (alternando izquierda y derecha)
    const shapeOrder: ShapeType[] = ['package', 'plane', 'ship', 'star'];
    let seqIdx = 0;

    const firstTimeout = setTimeout(() => {
      launchCornerFirework('left', 'package');
      setTimeout(() => launchCornerFirework('right', 'plane'), 1100);
      seqIdx = 2;
    }, 650);

    const continuousTimer = setInterval(() => {
      if (document.hidden) return;
      const side = seqIdx % 2 === 0 ? 'left' : 'right';
      const shape = shapeOrder[seqIdx % shapeOrder.length];
      launchCornerFirework(side, shape);
      seqIdx += 1;
    }, 3200);

    // Gran final simultáneo en ambas esquinas al transformar 6 -> 7
    burstTriggerRef.current = () => {
      launchCornerFirework('left', 'package');
      launchCornerFirework('right', 'plane');
      setTimeout(() => {
        launchCornerFirework('left', 'star');
        launchCornerFirework('right', 'ship');
      }, 950);
    };

    let rafId = 0;
    let lastTime = performance.now();
    let tick = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      tick += dt * 3;

      ctx.clearRect(0, 0, width, height);

      // 1. Destellos ambientales suaves
      for (let i = 0; i < glints.length; i++) {
        const g = glints[i];
        g.y += g.vy;
        if (g.y < -8) g.y = height + 8;

        const twinkle = 0.2 + 0.35 * ((Math.sin(tick * 1.4 + g.phase) + 1) * 0.5);
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Cohetes subiendo en las esquinas
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.progress += dt / 0.42;
        const ease = 1 - Math.pow(1 - Math.min(r.progress, 1), 3);
        r.y = r.startY + (r.targetY - r.startY) * ease;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 7) r.trail.shift();

        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let j = 1; j < r.trail.length; j++) {
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
          }
          ctx.strokeStyle = '#FFCC5A';
          ctx.globalAlpha = 0.7;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
        ctx.fill();

        if (r.progress >= 1) {
          spawnShapedBurst(r.x, r.targetY, r.shape, r.flipX, r.scale);
          rockets.splice(i, 1);
        }
      }

      // 3. Partículas formando las figuras logísticas y cayendo con estela
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.maxAge) {
          sparks.splice(i, 1);
          continue;
        }

        let alpha = 1;

        if (s.age < 0.34) {
          // Expansión rápida formando la figura
          const t = s.age / 0.34;
          const ease = 1 - Math.pow(1 - t, 3);
          s.x = s.cx + (s.tx - s.cx) * ease;
          s.y = s.cy + (s.ty - s.cy) * ease;
          alpha = 0.95;
        } else if (s.age < s.holdDuration) {
          // Mantener la figura nítida con leve destello
          const drift = (s.age - 0.34) * 3.2;
          s.x = s.tx + Math.sin(tick * 2 + s.twinklePhase) * 0.45;
          s.y = s.ty + drift;
          alpha = 0.72 + 0.28 * ((Math.sin(tick * 4 + s.twinklePhase) + 1) * 0.5);
        } else {
          // Caída suave con gravedad y desvanecimiento
          const fallT = (s.age - s.holdDuration) / (s.maxAge - s.holdDuration);
          s.vy += 1.9 * dt;
          s.x += s.vx;
          s.y += s.vy;
          alpha = Math.max(0, (1 - fallT) * 0.85);
        }

        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 5) s.trail.shift();

        if (s.trail.length > 1 && s.age >= s.holdDuration * 0.9) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let j = 1; j < s.trail.length; j++) {
            ctx.lineTo(s.trail[j].x, s.trail[j].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = alpha * 0.45;
          ctx.lineWidth = s.size * 0.85;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.globalAlpha = alpha;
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
      clearTimeout(firstTimeout);
      clearInterval(continuousTimer);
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
      className="pointer-events-none relative z-10 w-full overflow-hidden select-none bg-white min-h-[126px] sm:min-h-[144px] flex flex-col justify-center pt-1 pb-3 sm:pt-2 sm:pb-4 mb-4 sm:mb-6"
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

      {/* Canvas de fuegos artificiales continuos en esquinas (paquetes, aviones, barcos y estrellas) */}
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
      <div className="mt-3 sm:mt-4 max-w-4xl mx-auto w-full h-px bg-gradient-to-r from-transparent via-slate-200/80 to-transparent" />
    </div>
  );
}
