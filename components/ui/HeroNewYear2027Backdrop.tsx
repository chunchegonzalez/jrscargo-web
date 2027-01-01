'use client';

import React, { useEffect, useRef, useState } from 'react';
import { isNewYear2027Season } from '@/lib/holiday';
import { useLanguage } from '@/context/LanguageContext';

const CYCLE_MS = 20000;

type ShapeType = 'package' | 'plane' | 'ship' | 'star' | 'year2027';

interface ShapedSpark {
  side: 'left' | 'right';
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
  expandDuration: number;
  holdDuration: number;
  maxAge: number;
  twinklePhase: number;
  trail: { x: number; y: number }[];
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  trail: { x: number; y: number }[];
}

interface FlashRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface Rocket {
  side: 'left' | 'right';
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  color: string;
  shape: ShapeType | 'classic';
  flipX: boolean;
  scale: number;
  trail: { x: number; y: number }[];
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
    // Caja / Paquete 3D isométrico con cinta coral
    const top = { x: 0, y: -0.95 };
    const left = { x: -0.88, y: -0.45 };
    const right = { x: 0.88, y: -0.45 };
    const mid = { x: 0, y: 0.05 };
    const botLeft = { x: -0.88, y: 0.55 };
    const botRight = { x: 0.88, y: 0.55 };
    const bot = { x: 0, y: 1.0 };

    sampleSegment(raw, top.x, top.y, right.x, right.y, 7, '#E5A620');
    sampleSegment(raw, right.x, right.y, mid.x, mid.y, 7, '#E5A620');
    sampleSegment(raw, mid.x, mid.y, left.x, left.y, 7, '#E5A620');
    sampleSegment(raw, left.x, left.y, top.x, top.y, 7, '#E5A620');
    sampleSegment(raw, left.x, left.y, botLeft.x, botLeft.y, 6, '#0F4763');
    sampleSegment(raw, right.x, right.y, botRight.x, botRight.y, 6, '#0F4763');
    sampleSegment(raw, mid.x, mid.y, bot.x, bot.y, 6, '#0F4763');
    sampleSegment(raw, botLeft.x, botLeft.y, bot.x, bot.y, 7, '#0F4763');
    sampleSegment(raw, botRight.x, botRight.y, bot.x, bot.y, 7, '#0F4763');
    sampleSegment(raw, -0.44, -0.7, 0.44, -0.2, 6, '#FF5062');
  } else if (shape === 'plane') {
    // Avión de carga estilizado
    sampleSegment(raw, -0.95, 0.25, 0.95, -0.35, 14, '#0F4763');
    sampleSegment(raw, 0.12, -0.08, -0.32, -0.88, 9, '#FF5062');
    sampleSegment(raw, -0.32, -0.88, -0.52, -0.76, 3, '#FF5062');
    sampleSegment(raw, -0.52, -0.76, -0.18, 0.02, 7, '#FF5062');
    sampleSegment(raw, 0.08, -0.05, 0.46, 0.68, 9, '#FF5062');
    sampleSegment(raw, 0.46, 0.68, 0.24, 0.78, 3, '#FF5062');
    sampleSegment(raw, 0.24, 0.78, -0.16, 0.04, 7, '#FF5062');
    sampleSegment(raw, -0.76, 0.19, -0.98, -0.22, 5, '#E5A620');
    sampleSegment(raw, -0.98, -0.22, -0.62, 0.12, 4, '#E5A620');
  } else if (shape === 'ship') {
    // Barco porta-contenedores
    sampleSegment(raw, -0.98, 0.18, 0.98, 0.18, 12, '#0F4763');
    sampleSegment(raw, -0.98, 0.18, -0.72, 0.62, 5, '#0F4763');
    sampleSegment(raw, 0.98, 0.18, 0.76, 0.62, 5, '#0F4763');
    sampleSegment(raw, -0.72, 0.62, 0.76, 0.62, 10, '#0F4763');
    sampleSegment(raw, -0.68, 0.14, -0.68, -0.28, 4, '#FF5062');
    sampleSegment(raw, -0.68, -0.28, -0.08, -0.28, 5, '#FF5062');
    sampleSegment(raw, -0.08, -0.28, -0.08, 0.14, 4, '#FF5062');
    sampleSegment(raw, -0.52, -0.28, -0.52, -0.62, 3, '#E5A620');
    sampleSegment(raw, -0.52, -0.62, 0.06, -0.62, 5, '#E5A620');
    sampleSegment(raw, 0.06, -0.62, 0.06, -0.28, 3, '#E5A620');
    sampleSegment(raw, 0.24, 0.14, 0.24, -0.52, 5, '#0F4763');
    sampleSegment(raw, 0.24, -0.52, 0.66, -0.52, 4, '#0F4763');
    sampleSegment(raw, 0.66, -0.52, 0.66, 0.14, 5, '#0F4763');
    sampleSegment(raw, -0.82, 0.84, 0.82, 0.84, 8, '#FFCC5A');
  } else if (shape === 'year2027') {
    // Fuego artificial que dibuja "2027" con chispas luminosas (2-0-2 en azul/dorado, 7 en coral/dorado)
    // Dígito 2 (izquierda)
    sampleSegment(raw, -1.65, -0.52, -1.05, -0.52, 5, '#0F4763');
    sampleSegment(raw, -1.05, -0.52, -1.05, 0.0, 4, '#0F4763');
    sampleSegment(raw, -1.05, 0.0, -1.65, 0.0, 5, '#0F4763');
    sampleSegment(raw, -1.65, 0.0, -1.65, 0.52, 4, '#0F4763');
    sampleSegment(raw, -1.65, 0.52, -1.05, 0.52, 5, '#0F4763');
    // Dígito 0
    sampleSegment(raw, -0.78, -0.52, -0.22, -0.52, 5, '#E5A620');
    sampleSegment(raw, -0.22, -0.52, -0.22, 0.52, 7, '#E5A620');
    sampleSegment(raw, -0.22, 0.52, -0.78, 0.52, 5, '#E5A620');
    sampleSegment(raw, -0.78, 0.52, -0.78, -0.52, 7, '#E5A620');
    // Dígito 2 (tercero)
    sampleSegment(raw, 0.08, -0.52, 0.68, -0.52, 5, '#0F4763');
    sampleSegment(raw, 0.68, -0.52, 0.68, 0.0, 4, '#0F4763');
    sampleSegment(raw, 0.68, 0.0, 0.08, 0.0, 5, '#0F4763');
    sampleSegment(raw, 0.08, 0.0, 0.08, 0.52, 4, '#0F4763');
    sampleSegment(raw, 0.08, 0.52, 0.68, 0.52, 5, '#0F4763');
    // Dígito 7 (protagonista coral)
    sampleSegment(raw, 0.96, -0.52, 1.62, -0.52, 6, '#FF5062');
    sampleSegment(raw, 1.62, -0.52, 1.15, 0.52, 9, '#FF5062');
    sampleSegment(raw, 1.12, 0.02, 1.5, 0.02, 4, '#FFCC5A');
  } else {
    // Estrella festiva de 5 puntas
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
      sampleSegment(raw, p1.x, p1.y, p2.x, p2.y, 4, i % 2 === 0 ? '#E5A620' : '#FF5062');
    }
  }

  return raw.map((p, idx) => ({
    x: flipX ? -p.x : p.x,
    y: p.y,
    color: p.color || BRAND_COLORS[idx % BRAND_COLORS.length],
  }));
}

export default function HeroNewYear2027Backdrop() {
  const { language } = useLanguage();
  const [active, setActive] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [phase, setPhase] = useState<'2026' | 'morph' | '2027'>('2026');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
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

  // Ciclo automático cada 20 segundos: 2026 -> transición 6->7 -> 2027 + ¡Feliz Año Nuevo! -> reinicio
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

  // Motor Canvas a altura completa del Hero: cohetes subiendo desde abajo por las esquinas sin chocar entre sí
  useEffect(() => {
    if (!active || reducedMotion) return;
    const canvas = canvasRef.current;
    const host = canvasHostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    let width = host.clientWidth || window.innerWidth;
    let height = host.clientHeight || 680;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);

    const resize = () => {
      width = host.clientWidth || window.innerWidth;
      height = host.clientHeight || 680;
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
    const shapedSparks: ShapedSpark[] = [];
    const burstSparks: BurstSpark[] = [];
    const flashRings: FlashRing[] = [];

    const spawnClassicFirework = (cx: number, cy: number, mainColor: string, intensity = 1) => {
      flashRings.push({
        x: cx,
        y: cy,
        radius: 4,
        maxRadius: (isMobile ? 42 : 66) * intensity,
        color: '#FFCC5A',
        alpha: 0.78,
      });

      const count = Math.round((isMobile ? 28 : 48) * intensity);
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = (2.4 + Math.random() * 4.8) * (isMobile ? 0.72 : 1) * intensity;
        burstSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? '#FFCC5A' : mainColor,
          size: 1.5 + Math.random() * 1.8,
          alpha: 0.96,
          decay: 0.015 + Math.random() * 0.011,
          gravity: 0.055,
          drag: 0.955,
          trail: [],
        });
      }
    };

    const spawnPyroBurst = (
      side: 'left' | 'right',
      cx: number,
      cy: number,
      shape: ShapeType | 'classic',
      flipX: boolean,
      scale: number
    ) => {
      if (shape === 'classic') {
        spawnClassicFirework(cx, cy, side === 'left' ? '#FF5062' : '#0F4763', 1.05);
        return;
      }

      // 1. Onda expansiva y destello central de explosión
      flashRings.push({
        x: cx,
        y: cy,
        radius: 4,
        maxRadius: scale * 1.65,
        color: '#FFCC5A',
        alpha: 0.72,
      });

      // 2. Rayos radiales explosivos de fuego artificial real
      const radialCount = isMobile ? 20 : 34;
      for (let i = 0; i < radialCount; i++) {
        const angle = (Math.PI * 2 * i) / radialCount + (Math.random() - 0.5) * 0.18;
        const speed = (2.1 + Math.random() * 4.0) * (isMobile ? 0.72 : 1);
        burstSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? '#FFCC5A' : i % 3 === 1 ? '#FF5062' : '#0F4763',
          size: 1.4 + Math.random() * 1.5,
          alpha: 0.92,
          decay: 0.018 + Math.random() * 0.012,
          gravity: 0.055,
          drag: 0.955,
          trail: [],
        });
      }

      // 3. Partículas con estela que se disparan y forman la figura (o "2027")
      const pts = buildShapePoints(shape, flipX);
      const step = isMobile && shape !== 'year2027' ? 2 : 1;
      for (let i = 0; i < pts.length; i += step) {
        const p = pts[i];
        const jitterX = (Math.random() - 0.5) * 1.8;
        const jitterY = (Math.random() - 0.5) * 1.8;
        const outAngle = Math.atan2(p.y, p.x);
        shapedSparks.push({
          side,
          cx,
          cy,
          tx: cx + p.x * scale + jitterX,
          ty: cy + p.y * scale + jitterY,
          x: cx,
          y: cy,
          vx: Math.cos(outAngle) * (0.35 + Math.random() * 0.45),
          vy: 0.3 + Math.random() * 0.6,
          color: p.color,
          size: shape === 'year2027' ? (isMobile ? 1.8 : 2.2) : isMobile ? 1.85 : 2.15,
          age: 0,
          expandDuration: 0.36 + Math.random() * 0.08,
          holdDuration: shape === 'year2027' ? 1.65 : 1.25 + Math.random() * 0.15,
          maxAge: shape === 'year2027' ? 2.65 : 2.25 + Math.random() * 0.25,
          twinklePhase: Math.random() * Math.PI * 2,
          trail: [],
        });
      }
    };

    // Verifica estrictamente que NO exista ninguna figura ni cohete activo en esa esquina
    const isSideBusyWithShape = (side: 'left' | 'right') => {
      for (let i = 0; i < rockets.length; i++) {
        if (rockets[i].side === side && rockets[i].shape !== 'classic') return true;
      }
      for (let i = 0; i < shapedSparks.length; i++) {
        if (shapedSparks[i].side === side) return true;
      }
      return false;
    };

    let lastGlobalShapeLaunch = 0;

    const launchFromBottom = (
      side: 'left' | 'right',
      shape: ShapeType | 'classic',
      opts?: { xRatioOverride?: number; yOverride?: number; force?: boolean }
    ) => {
      const now = performance.now();
      if (shape !== 'classic') {
        // Nunca encimar una figura sobre otra en la misma esquina
        if (isSideBusyWithShape(side)) return false;
        if (!opts?.force && now - lastGlobalShapeLaunch < 3200) return false;
        lastGlobalShapeLaunch = now;
      }

      const defaultX =
        side === 'left'
          ? isMobile
            ? 0.16
            : shape === 'year2027'
            ? 0.15
            : 0.1 + Math.random() * 0.045
          : isMobile
          ? 0.84
          : shape === 'year2027'
          ? 0.85
          : 0.855 + Math.random() * 0.045;

      const xRatio = opts?.xRatioOverride ?? defaultX;
      const startX = width * xRatio + (side === 'left' ? -12 : 12);
      const targetX = width * xRatio;
      const startY = height * 0.98;
      const targetY =
        opts?.yOverride ??
        Math.min(128, Math.max(70, height * 0.14)) + (Math.random() - 0.5) * 16;
      const scale =
        shape === 'year2027'
          ? isMobile
            ? 20
            : 34
          : isMobile
          ? 24
          : 38;

      rockets.push({
        side,
        x: startX,
        y: startY,
        startX,
        startY,
        targetX,
        targetY,
        progress: 0,
        duration: shape === 'classic' ? 0.65 + Math.random() * 0.15 : 0.92 + Math.random() * 0.12,
        color: side === 'left' ? '#FF5062' : '#0F4763',
        shape,
        flipX: side === 'right' && shape === 'plane',
        scale,
        trail: [],
      });
      return true;
    };

    // Secuencia escalonada: 1 figura limpia a la vez alternando esquinas (incluyendo "2027")
    const shapeOrder: ShapeType[] = ['package', 'year2027', 'plane', 'ship', 'star'];
    let seqIdx = 0;
    let nextTimer: ReturnType<typeof setTimeout> | null = null;
    const volleyTimers: ReturnType<typeof setTimeout>[] = [];

    const scheduleNext = (delayMs: number) => {
      if (nextTimer) clearTimeout(nextTimer);
      nextTimer = setTimeout(() => {
        if (!document.hidden) {
          const side = seqIdx % 2 === 0 ? 'left' : 'right';
          const shape = shapeOrder[seqIdx % shapeOrder.length];
          const launched = launchFromBottom(side, shape);
          if (launched) {
            seqIdx += 1;
          }
        }
        scheduleNext(4400);
      }, delayMs);
    };

    // Primer lanzamiento desde abajo apenas carga la página
    scheduleNext(750);

    // RÁFAGA CELEBRATORIA cuando cambia de 2026 a 2027:
    // 1) Ráfaga escalonada de fuegos artificiales clásicos en ambos costados (posiciones distintas)
    // 2) Fuego artificial que escribe "2027" en una esquina limpia (sin encimar ninguna figura)
    burstTriggerRef.current = () => {
      while (volleyTimers.length) {
        const t = volleyTimers.pop();
        if (t) clearTimeout(t);
      }

      const volleyPlan: Array<{
        delay: number;
        side: 'left' | 'right';
        xRatio: number;
        y: number;
      }> = [
        { delay: 0, side: 'left', xRatio: isMobile ? 0.14 : 0.09, y: 88 },
        { delay: 320, side: 'right', xRatio: isMobile ? 0.86 : 0.91, y: 96 },
        { delay: 680, side: 'left', xRatio: isMobile ? 0.2 : 0.18, y: 120 },
        { delay: 1020, side: 'right', xRatio: isMobile ? 0.8 : 0.82, y: 118 },
        { delay: 1380, side: 'left', xRatio: isMobile ? 0.12 : 0.12, y: 74 },
        { delay: 1720, side: 'right', xRatio: isMobile ? 0.88 : 0.88, y: 78 },
      ];

      volleyPlan.forEach(v => {
        volleyTimers.push(
          setTimeout(() => {
            if (!document.hidden) {
              launchFromBottom(v.side, 'classic', {
                xRatioOverride: v.xRatio,
                yOverride: v.y,
                force: true,
              });
            }
          }, v.delay)
        );
      });

      // Fuego artificial "2027" justo al consolidarse el nuevo año (espera a que la esquina esté libre)
      volleyTimers.push(
        setTimeout(() => {
          if (document.hidden) return;
          if (!launchFromBottom('right', 'year2027', { force: true })) {
            launchFromBottom('left', 'year2027', { force: true });
          }
        }, 2150)
      );

      // Reanudar secuencia normal después de la ráfaga para evitar cualquier encimado
      scheduleNext(6200);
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

      // 1. Cohetes subiendo desde abajo con estela ardiente y chispitas
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.progress += dt / r.duration;
        const p = Math.min(r.progress, 1);
        const easeY = 1 - Math.pow(1 - p, 2.4);
        const wobble = Math.sin(p * Math.PI * 3) * 3.5 * (1 - p);
        r.x = r.startX + (r.targetX - r.startX) * p + wobble;
        r.y = r.startY + (r.targetY - r.startY) * easeY;

        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 16) r.trail.shift();

        // Chispas finas cayendo de la cola del cohete al subir
        if (Math.random() < 0.55) {
          burstSparks.push({
            x: r.x + (Math.random() - 0.5) * 2,
            y: r.y + 4,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 0.9 + Math.random() * 1.1,
            color: Math.random() < 0.65 ? '#FFCC5A' : '#FF5062',
            size: 1.3,
            alpha: 0.78,
            decay: 0.045,
            gravity: 0.04,
            drag: 0.96,
            trail: [],
          });
        }

        // Estela brillante degradada
        if (r.trail.length > 1) {
          for (let j = 1; j < r.trail.length; j++) {
            const frac = j / r.trail.length;
            ctx.beginPath();
            ctx.moveTo(r.trail[j - 1].x, r.trail[j - 1].y);
            ctx.lineTo(r.trail[j].x, r.trail[j].y);
            ctx.strokeStyle = frac > 0.6 ? '#FF5062' : '#FFCC5A';
            ctx.globalAlpha = frac * 0.75;
            ctx.lineWidth = 1.2 + frac * 1.8;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
        }

        // Cabeza luminosa del cohete
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
        ctx.fill();

        if (r.progress >= 1) {
          spawnPyroBurst(r.side, r.targetX, r.targetY, r.shape, r.flipX, r.scale);
          rockets.splice(i, 1);
        }
      }

      // 2. Ondas expansivas de explosión
      for (let i = flashRings.length - 1; i >= 0; i--) {
        const ring = flashRings[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.14;
        ring.alpha -= 0.032;
        if (ring.alpha <= 0.01) {
          flashRings.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = ring.alpha;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Chispas radiales explosivas (estela clásica de fuego artificial)
      for (let i = burstSparks.length - 1; i >= 0; i--) {
        const s = burstSparks[i];
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 8) s.trail.shift();

        s.vx *= s.drag;
        s.vy *= s.drag;
        s.vy += s.gravity;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          burstSparks.splice(i, 1);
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

        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Partículas pirotécnicas formando las figuras (con estela al expandirse y al caer)
      for (let i = shapedSparks.length - 1; i >= 0; i--) {
        const s = shapedSparks[i];
        s.age += dt;
        if (s.age >= s.maxAge) {
          shapedSparks.splice(i, 1);
          continue;
        }

        let alpha = 1;

        if (s.age < s.expandDuration) {
          const t = s.age / s.expandDuration;
          const ease = 1 - Math.pow(1 - t, 3);
          s.x = s.cx + (s.tx - s.cx) * ease;
          s.y = s.cy + (s.ty - s.cy) * ease;
          alpha = 0.96;
        } else if (s.age < s.holdDuration) {
          const drift = (s.age - s.expandDuration) * 4.5;
          s.x = s.tx + Math.sin(tick * 2.4 + s.twinklePhase) * 0.6;
          s.y = s.ty + drift;
          alpha = 0.65 + 0.35 * ((Math.sin(tick * 5.5 + s.twinklePhase) + 1) * 0.5);
        } else {
          const fallT = (s.age - s.holdDuration) / (s.maxAge - s.holdDuration);
          s.vy += 2.2 * dt;
          s.x += s.vx;
          s.y += s.vy;
          alpha = Math.max(0, (1 - fallT) * 0.88);

          // Pequeño chisporroteo secundario al desvanecerse
          if (fallT > 0.2 && fallT < 0.32 && Math.random() < 0.04) {
            burstSparks.push({
              x: s.x,
              y: s.y,
              vx: (Math.random() - 0.5) * 1.6,
              vy: (Math.random() - 0.5) * 1.6,
              color: '#FFCC5A',
              size: 1.2,
              alpha: 0.85,
              decay: 0.045,
              gravity: 0.05,
              drag: 0.95,
              trail: [],
            });
          }
        }

        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 6) s.trail.shift();

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let j = 1; j < s.trail.length; j++) {
            ctx.lineTo(s.trail[j].x, s.trail[j].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = alpha * (s.age < s.expandDuration ? 0.55 : 0.4);
          ctx.lineWidth = s.size * 0.85;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Halo suave + núcleo brillante
        ctx.globalAlpha = alpha * 0.22;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 2.1, 0, Math.PI * 2);
        ctx.fill();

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
      if (nextTimer) clearTimeout(nextTimer);
      while (volleyTimers.length) {
        const t = volleyTimers.pop();
        if (t) clearTimeout(t);
      }
      window.removeEventListener('resize', resize);
      burstTriggerRef.current = null;
    };
  }, [active, reducedMotion]);

  if (!active) return null;

  const is2027 = phase === '2027';
  const isMorph = phase === 'morph';

  return (
    <>
      {/* Canvas a altura completa del Hero para que los cohetes suban desde abajo por las esquinas */}
      <div
        ref={canvasHostRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      >
        {!reducedMotion && (
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        )}
      </div>

      {/* Franja limpia centrada arriba del Hero para el número 3D (2026 -> 2027), 0% traslape */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 w-full overflow-hidden select-none pt-1 pb-3 sm:pt-2 sm:pb-4 mb-4 sm:mb-6"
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

        <div className="relative z-10 max-w-6xl mx-auto px-4 flex flex-col items-center justify-center">
          <div
            className="flex flex-col items-center transition-transform duration-300 ease-out"
            style={{
              transform: `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            }}
          >
            <div
              className="flex items-center font-black tracking-tighter leading-none"
              style={{ fontSize: 'clamp(2.85rem, 6.4vw, 4.75rem)' }}
            >
              <span
                className="jrs-ny-3d-num inline-flex items-center h-[1em] leading-none transition-colors duration-700"
                style={{
                  color: is2027 ? 'rgba(15, 71, 99, 0.9)' : 'rgba(15, 71, 99, 0.26)',
                }}
              >
                202
              </span>

              {/* Dígito 6 -> 7 perfectamente alineado con 202 */}
              <span
                className="relative inline-flex items-center justify-center w-[0.66em] h-[1em] leading-none"
                style={{ perspective: '700px' }}
              >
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

            {/* Mensaje elegante «¡Feliz Año Nuevo!» con altura reservada */}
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
                  {language === 'en' ? 'Happy New Year!' : '¡Feliz Año Nuevo!'}
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFCC5A]" />
              </div>
            </div>
          </div>
        </div>

        {/* Línea divisoria muy sutil */}
        <div className="mt-3 sm:mt-4 max-w-4xl mx-auto w-full h-px bg-gradient-to-r from-transparent via-slate-200/80 to-transparent" />
      </div>
    </>
  );
}
