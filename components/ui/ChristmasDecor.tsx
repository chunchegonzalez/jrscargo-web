'use client';

import React from 'react';

/* ───────────────────────────── Utilidades ───────────────────────────── */

const r1 = (n: number) => Math.round(n * 10) / 10;

type Pt = { x: number; y: number };

function bez(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x, y: a * p0.y + b * p1.y + c * p2.y };
}

function bezTan(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const x = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const y = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const len = Math.sqrt(x * x + y * y) || 1;
  return { x: x / len, y: y / len };
}

const NEEDLE_COLORS = ['#1F5A3E', '#2B7352', '#3E8F68', '#174A33'];

function needlesAlong(p0: Pt, p1: Pt, p2: Pt, count: number, baseLen: number, keyPrefix: string) {
  const out: React.ReactNode[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const pt = bez(p0, p1, p2, t);
    const tan = bezTan(p0, p1, p2, t);
    const nrm = { x: -tan.y, y: tan.x };
    const len = baseLen * (1 - 0.45 * t) + (i % 3) * 3;
    [-1, 1].forEach(side => {
      [0.9, 1.5].forEach((spread, k) => {
        const dx = tan.x * 0.62 + nrm.x * side * spread * 0.78;
        const dy = tan.y * 0.62 + nrm.y * side * spread * 0.78;
        const mag = Math.sqrt(dx * dx + dy * dy) || 1;
        const l = len * (k === 0 ? 1 : 0.72);
        out.push(
          <line
            key={`${keyPrefix}-${i}-${side}-${k}`}
            x1={r1(pt.x)}
            y1={r1(pt.y)}
            x2={r1(pt.x + (dx / mag) * l)}
            y2={r1(pt.y + (dy / mag) * l)}
            stroke={NEEDLE_COLORS[(i + k + (side > 0 ? 1 : 0)) % NEEDLE_COLORS.length]}
            strokeWidth={k === 0 ? 2.6 : 2.1}
            strokeLinecap="round"
          />
        );
      });
    });
  }
  return out;
}

/* ───────────────────── Logo navideño integrado (logo original + gorro) ───────────────────── */

/**
 * Muestra el logo ORIGINAL (sin modificarlo) dentro de un SVG recortado a su área útil
 * con fondo 100% transparente, integrando un gorro de Santa discreto apoyado de forma
 * paralela sobre el ala azul (-23.1°), sin tapar ni deformar las letras.
 *
 * Área útil del PNG original (819x1024): x 38..781, y 279..675.
 */
export function ChristmasBrandLogo({
  className = 'h-7 w-auto',
}: {
  className?: string;
  priority?: boolean;
}) {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      viewBox="30 270 760 415"
      width={760}
      height={415}
      role="img"
      aria-label="JRS CARGO"
      className={`block shrink-0 select-none ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id={`jrsLogoHatRed-${uid}`} x1="-42" y1="-74" x2="52" y2="-10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF2B39" />
          <stop offset="65%" stopColor="#DC202E" />
          <stop offset="100%" stopColor="#B91824" />
        </linearGradient>
      </defs>

      {/* Logo original intacto (sin deformar ni alterar letras/colores) */}
      <image
        href="/logo.png"
        x="0"
        y="0"
        width="819"
        height="1024"
        preserveAspectRatio="xMidYMid meet"
      />

      {/* Gorro de Santa discreto e integrado sobre el ala azul (-23.1°) */}
      <g transform="translate(208 419.2) rotate(-23.1)">
        {/* Cuerpo rojo del gorro */}
        <path
          d="M -39 -15 C -35 -50, -8 -74, 21 -70 C 40 -67, 54 -53, 58 -35 C 48 -41, 37 -37, 34 -24 C 33 -20, 34 -17, 36 -15 Z"
          fill={`url(#jrsLogoHatRed-${uid})`}
        />
        {/* Pliegue sutil interior */}
        <path
          d="M 10 -69 C 28 -65, 39 -52, 42 -36 C 35 -36, 31 -28, 33 -16 L 20 -16 C 19 -34, 16 -52, 10 -69 Z"
          fill="#991B1B"
          fillOpacity="0.18"
        />
        {/* Pompón blanco */}
        <circle
          cx="59"
          cy="-30"
          r="11"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="2.2"
        />
        {/* Borde blanco acolchado apoyado sobre el ala */}
        <path
          d="M -44 -9 C -44 -16, -38 -20, -28 -20 L 28 -20 C 38 -20, 44 -16, 44 -9 L 44 -4 C 44 1, 39 3, 30 3 L -30 3 C -39 3 -44 1 -44 -4 Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/* ───────────────────────── Gorro de Santa Claus ───────────────────────── */

export function SantaHatSvg({
  className = 'w-7 h-7',
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg viewBox="0 0 64 52" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M11 36 C13 18, 28 7, 45 10 C51 11, 55 15, 56 21 C50 19, 44 21, 41 26 C40 30, 41 34, 42 36 Z"
        fill="url(#jrsSantaRed)"
      />
      <path d="M14 35 C18 22, 30 14, 43 16 C39 20, 38 27, 40 35 Z" fill="rgba(127, 29, 29, 0.18)" />
      <rect x="7" y="33" width="38" height="10" rx="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
      <circle cx="56" cy="23" r="5.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
      <defs>
        <linearGradient id="jrsSantaRed" x1="12" y1="10" x2="54" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="60%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ───────────────────── Nieve animada VISIBLE (cristales + bokeh) ───────────────────── */

type Flake = {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  kind: 'crystal' | 'dot';
  opacity: number;
};

const FLAKES: Flake[] = [
  { left: 2, size: 20, duration: 17, delay: -3, drift: 24, kind: 'crystal', opacity: 0.95 },
  { left: 5, size: 10, duration: 13, delay: -8, drift: -16, kind: 'dot', opacity: 0.9 },
  { left: 9, size: 14, duration: 15, delay: -1, drift: 18, kind: 'crystal', opacity: 0.85 },
  { left: 13, size: 26, duration: 21, delay: -12, drift: -26, kind: 'dot', opacity: 0.5 },
  { left: 17, size: 16, duration: 16, delay: -6, drift: 20, kind: 'crystal', opacity: 0.9 },
  { left: 21, size: 9, duration: 12, delay: -4, drift: -14, kind: 'dot', opacity: 0.95 },
  { left: 25, size: 22, duration: 19, delay: -10, drift: 26, kind: 'crystal', opacity: 0.9 },
  { left: 29, size: 12, duration: 14, delay: -2, drift: -18, kind: 'crystal', opacity: 0.8 },
  { left: 33, size: 18, duration: 22, delay: -15, drift: 22, kind: 'dot', opacity: 0.55 },
  { left: 37, size: 15, duration: 16.5, delay: -7, drift: -20, kind: 'crystal', opacity: 0.9 },
  { left: 41, size: 8, duration: 11.5, delay: -5, drift: 12, kind: 'dot', opacity: 0.95 },
  { left: 45, size: 24, duration: 20, delay: -13, drift: -24, kind: 'crystal', opacity: 0.9 },
  { left: 49, size: 11, duration: 13.5, delay: -9, drift: 16, kind: 'crystal', opacity: 0.8 },
  { left: 53, size: 20, duration: 23, delay: -17, drift: -22, kind: 'dot', opacity: 0.5 },
  { left: 57, size: 14, duration: 15.5, delay: -3.5, drift: 20, kind: 'crystal', opacity: 0.9 },
  { left: 61, size: 9, duration: 12.5, delay: -6.5, drift: -12, kind: 'dot', opacity: 0.95 },
  { left: 65, size: 22, duration: 18.5, delay: -11, drift: 24, kind: 'crystal', opacity: 0.9 },
  { left: 69, size: 13, duration: 14.5, delay: -1.5, drift: -16, kind: 'crystal', opacity: 0.85 },
  { left: 73, size: 28, duration: 24, delay: -14, drift: 28, kind: 'dot', opacity: 0.45 },
  { left: 77, size: 16, duration: 16, delay: -8.5, drift: -20, kind: 'crystal', opacity: 0.9 },
  { left: 81, size: 10, duration: 12, delay: -2.5, drift: 14, kind: 'dot', opacity: 0.95 },
  { left: 85, size: 21, duration: 19.5, delay: -10.5, drift: -24, kind: 'crystal', opacity: 0.9 },
  { left: 89, size: 12, duration: 14, delay: -5.5, drift: 18, kind: 'crystal', opacity: 0.85 },
  { left: 93, size: 17, duration: 21, delay: -16, drift: -18, kind: 'dot', opacity: 0.55 },
  { left: 97, size: 15, duration: 17.5, delay: -7.5, drift: 20, kind: 'crystal', opacity: 0.9 },
  { left: 31, size: 11, duration: 18, delay: -19, drift: 14, kind: 'crystal', opacity: 0.8 },
  { left: 63, size: 12, duration: 17, delay: -20, drift: -14, kind: 'crystal', opacity: 0.8 },
  { left: 87, size: 8, duration: 13, delay: -21, drift: 10, kind: 'dot', opacity: 0.9 },
];

function CrystalIcon({ size, color }: { size: number; color: string }) {
  const arms = [0, 60, 120];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      {arms.map(deg => (
        <g key={deg} transform={`rotate(${deg} 12 12)`} stroke={color} strokeWidth="1.7" strokeLinecap="round">
          <line x1="12" y1="2" x2="12" y2="22" />
          <polyline points="9,5 12,8 15,5" />
          <polyline points="9,19 12,16 15,19" />
        </g>
      ))}
      <circle cx="12" cy="12" r="1.8" fill={color} />
    </svg>
  );
}

export function AnimatedSnowfall({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const isDark = variant === 'dark';
  const crystalColor = isDark ? '#FFFFFF' : '#5E9BD1';
  const crystalGlow = isDark
    ? 'drop-shadow(0 0 4px rgba(255,255,255,0.7))'
    : 'drop-shadow(0 0 2px rgba(255,255,255,0.95)) drop-shadow(0 1px 2px rgba(60,120,190,0.35))';
  const dotBg = isDark
    ? 'radial-gradient(circle at 35% 30%, #FFFFFF, rgba(255,255,255,0.55) 65%, rgba(255,255,255,0.15))'
    : 'radial-gradient(circle at 35% 30%, #FFFFFF, #D3E8F8 55%, #A5CBEA)';
  const dotBorder = isDark ? '1px solid rgba(255,255,255,0.5)' : '1px solid rgba(120,175,225,0.7)';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[1]">
      <style jsx>{`
        @keyframes jrsSnowFall {
          0% { transform: translate3d(0, -8vh, 0) rotate(0deg); }
          25% { transform: translate3d(var(--drift), 22%, 0) rotate(70deg); }
          50% { transform: translate3d(calc(var(--drift) * -0.7), 50%, 0) rotate(150deg); }
          75% { transform: translate3d(calc(var(--drift) * 0.8), 78%, 0) rotate(230deg); }
          100% { transform: translate3d(0, 112%, 0) rotate(320deg); }
        }
        .jrs-flake {
          position: absolute;
          top: -40px;
          will-change: transform;
          animation-name: jrsSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-flake { animation: none; top: 18%; }
        }
      `}</style>

      {FLAKES.map((f, idx) => (
        <span
          key={idx}
          className="jrs-flake"
          style={
            {
              left: `${f.left}%`,
              opacity: f.opacity,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
            } as React.CSSProperties
          }
        >
          {f.kind === 'crystal' ? (
            <span style={{ display: 'block', filter: crystalGlow }}>
              <CrystalIcon size={f.size} color={crystalColor} />
            </span>
          ) : (
            <span
              style={{
                display: 'block',
                width: f.size,
                height: f.size,
                borderRadius: '9999px',
                background: dotBg,
                border: dotBorder,
                filter: f.size > 17 ? 'blur(1.2px)' : undefined,
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

/* ───────────────────── Guirnalda de luces navideñas ───────────────────── */

const BULB_COLORS = ['#EF4444', '#FBBF24', '#A855F7', '#38BDF8', '#F97316', '#22C55E'];

export function StringLights() {
  const swags = 6;
  const swagW = 240;
  const items: React.ReactNode[] = [];
  const wires: React.ReactNode[] = [];

  for (let s = 0; s < swags; s++) {
    const p0 = { x: s * swagW, y: 4 };
    const p1 = { x: s * swagW + swagW / 2, y: 54 };
    const p2 = { x: (s + 1) * swagW, y: 4 };
    wires.push(
      <path
        key={`w-${s}`}
        d={`M${p0.x} ${p0.y} Q${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
        stroke="#2F4F43"
        strokeWidth="1.6"
        fill="none"
      />
    );
    for (let b = 1; b <= 5; b++) {
      const t = b / 6;
      const pt = bez(p0, p1, p2, t);
      const color = BULB_COLORS[(s * 5 + b) % BULB_COLORS.length];
      const phase = (s * 5 + b) % 4;
      items.push(
        <g key={`b-${s}-${b}`}>
          <g className={`jrs-xmas-bulb jrs-xmas-bulb-${phase}`}>
            <circle cx={r1(pt.x)} cy={r1(pt.y + 6)} r="11" fill={color} fillOpacity="0.32" />
            <ellipse cx={r1(pt.x)} cy={r1(pt.y + 6)} rx="3.8" ry="5.4" fill={color} />
            <ellipse cx={r1(pt.x - 1.2)} cy={r1(pt.y + 4.2)} rx="1.1" ry="1.9" fill="#FFFFFF" fillOpacity="0.75" />
          </g>
          <rect x={r1(pt.x - 2)} y={r1(pt.y - 1)} width="4" height="3.5" rx="1" fill="#475569" />
        </g>
      );
    }
  }

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[60px] sm:top-[74px] z-[3] h-12 sm:h-16 overflow-hidden">
      <style jsx global>{`
        @keyframes jrsXmasBulbBlink {
          0%, 100% { opacity: 1; }
          8% { opacity: 1; }
          14% { opacity: 0.18; }
          38% { opacity: 0.18; }
          44% { opacity: 1; }
          58% { opacity: 0.85; }
          62% { opacity: 1; }
        }
        .jrs-xmas-bulb { will-change: opacity; }
        .jrs-xmas-bulb-0 { animation: jrsXmasBulbBlink 1.6s ease-in-out 0s infinite; }
        .jrs-xmas-bulb-1 { animation: jrsXmasBulbBlink 1.6s ease-in-out 0.4s infinite; }
        .jrs-xmas-bulb-2 { animation: jrsXmasBulbBlink 1.6s ease-in-out 0.8s infinite; }
        .jrs-xmas-bulb-3 { animation: jrsXmasBulbBlink 1.6s ease-in-out 1.2s infinite; }
        @media (prefers-reduced-motion: reduce) {
          .jrs-xmas-bulb-0, .jrs-xmas-bulb-1, .jrs-xmas-bulb-2, .jrs-xmas-bulb-3 { animation: none; }
        }
      `}</style>
      <svg
        viewBox="0 0 1440 70"
        preserveAspectRatio="xMidYMin slice"
        className="w-full h-full"
        fill="none"
      >
        {wires}
        {items}
      </svg>
    </div>
  );
}

/* ───────────────────── Ramas de pino completas y dinámicas ───────────────────── */

function PineBranchArt() {
  const m0 = { x: 4, y: 12 };
  const m1 = { x: 150, y: 14 };
  const m2 = { x: 318, y: 96 };

  const bAt = (t: number) => bez(m0, m1, m2, t);
  const s1a = bAt(0.28);
  const s1 = { p0: s1a, p1: { x: s1a.x + 6, y: s1a.y + 60 }, p2: { x: s1a.x - 18, y: s1a.y + 128 } };
  const s2a = bAt(0.6);
  const s2 = { p0: s2a, p1: { x: s2a.x + 18, y: s2a.y + 52 }, p2: { x: s2a.x + 6, y: s2a.y + 112 } };

  const cone = bAt(0.46);
  const berry1 = bAt(0.2);
  const berry2 = bAt(0.72);
  const orn = bAt(0.88);
  const snowTs = [0.06, 0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.88];

  return (
    <svg viewBox="0 0 340 250" fill="none" className="w-full h-auto" aria-hidden="true">
      {/* Troncos */}
      <path d={`M${m0.x} ${m0.y} Q${m1.x} ${m1.y} ${m2.x} ${m2.y}`} stroke="#4A3425" strokeWidth="4.5" strokeLinecap="round" />
      <path d={`M${s1.p0.x} ${s1.p0.y} Q${s1.p1.x} ${s1.p1.y} ${s1.p2.x} ${s1.p2.y}`} stroke="#4A3425" strokeWidth="3.4" strokeLinecap="round" />
      <path d={`M${s2.p0.x} ${s2.p0.y} Q${s2.p1.x} ${s2.p1.y} ${s2.p2.x} ${s2.p2.y}`} stroke="#4A3425" strokeWidth="3.2" strokeLinecap="round" />

      {/* Agujas */}
      {needlesAlong(s1.p0, s1.p1, s1.p2, 16, 30, 's1')}
      {needlesAlong(s2.p0, s2.p1, s2.p2, 14, 28, 's2')}
      {needlesAlong(m0, m1, m2, 30, 42, 'm')}

      {/* Nieve acumulada sobre la rama */}
      {snowTs.map((t, i) => {
        const p = bAt(t);
        return (
          <ellipse
            key={`sn-${i}`}
            cx={r1(p.x)}
            cy={r1(p.y - 7)}
            rx={9 + (i % 3) * 3}
            ry={3.6}
            fill="#FFFFFF"
            fillOpacity="0.95"
            transform={`rotate(${r1(i % 2 === 0 ? 8 : 18)} ${r1(p.x)} ${r1(p.y - 7)})`}
          />
        );
      })}

      {/* Piña */}
      <g transform={`translate(${r1(cone.x)} ${r1(cone.y + 8)})`}>
        <line x1="0" y1="-8" x2="0" y2="2" stroke="#3B2A1E" strokeWidth="2" />
        <ellipse cx="0" cy="18" rx="10" ry="17" fill="#7A4B2A" />
        {[6, 12, 18, 24, 30].map(y => (
          <path key={y} d={`M-9 ${y - 2} Q0 ${y + 6} 9 ${y - 2}`} stroke="#4A2D17" strokeWidth="1.6" fill="none" />
        ))}
        <ellipse cx="-3" cy="10" rx="3" ry="6" fill="#A06B42" fillOpacity="0.55" />
      </g>

      {/* Bayas rojas */}
      {[berry1, berry2].map((b, i) => (
        <g key={`by-${i}`}>
          {[
            [0, 4, 5.4],
            [9, 9, 5],
            [-8, 10, 4.8],
          ].map(([dx, dy, r], k) => (
            <g key={k}>
              <circle cx={r1(b.x + dx)} cy={r1(b.y + dy)} r={r} fill="#D41F3A" />
              <circle cx={r1(b.x + dx - 1.6)} cy={r1(b.y + dy - 1.8)} r={1.5} fill="#FFFFFF" fillOpacity="0.75" />
            </g>
          ))}
        </g>
      ))}

      {/* Esfera dorada colgante */}
      <g>
        <line x1={r1(orn.x)} y1={r1(orn.y)} x2={r1(orn.x)} y2={r1(orn.y + 12)} stroke="#B8860B" strokeWidth="1.4" />
        <rect x={r1(orn.x - 3.5)} y={r1(orn.y + 11)} width="7" height="4" rx="1" fill="#C98F12" />
        <circle cx={r1(orn.x)} cy={r1(orn.y + 25)} r="11" fill="url(#jrsBranchGold)" />
        <ellipse cx={r1(orn.x - 3.4)} cy={r1(orn.y + 20)} rx="3" ry="4.4" fill="#FFFFFF" fillOpacity="0.6" />
      </g>

      <defs>
        <radialGradient id="jrsBranchGold" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0%" stopColor="#FFF3B0" />
          <stop offset="55%" stopColor="#F5B820" />
          <stop offset="100%" stopColor="#B7791F" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function DynamicPineBranches() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[56px] sm:top-[70px] z-[4] h-80 pt-2 overflow-hidden">
      <style jsx>{`
        @keyframes jrsBranchSway {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(2.6deg); }
        }
        .jrs-branch-sway {
          transform-origin: 0% 0%;
          will-change: transform;
          animation: jrsBranchSway 6s ease-in-out infinite;
        }
        .jrs-branch-sway-b {
          animation-duration: 7.2s;
          animation-delay: -2s;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-branch-sway { animation: none; }
        }
      `}</style>

      <div className="absolute left-0 top-0 w-36 sm:w-48 lg:w-64 xl:w-80 -translate-x-2 -translate-y-1">
        <div className="jrs-branch-sway">
          <PineBranchArt />
        </div>
      </div>

      <div
        className="absolute right-0 top-0 w-36 sm:w-48 lg:w-64 xl:w-80"
        style={{ transform: 'translate(0.5rem, -0.25rem) scaleX(-1)' }}
      >
        <div className="jrs-branch-sway jrs-branch-sway-b">
          <PineBranchArt />
        </div>
      </div>
    </div>
  );
}

/* ───────────────────── Nieve acumulada (borde inferior y tarjeta) ───────────────────── */

export function SnowDrift() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-10 sm:h-14">
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="w-full h-full" fill="none">
        <path
          d="M0 40 C120 10 220 14 340 34 C470 56 560 18 700 22 C840 26 930 58 1070 36 C1190 18 1320 8 1440 34 L1440 80 L0 80 Z"
          fill="#CFE5F6"
        />
        <path
          d="M0 52 C130 28 240 30 360 48 C480 66 580 36 720 40 C860 44 950 68 1090 52 C1210 38 1330 30 1440 50 L1440 80 L0 80 Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}

export function SnowCap() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-12 top-0 z-[40] h-8">
      <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="w-full h-full" fill="none">
        <path
          d="M0 0 H400 V12 C392 12 392 28 384 28 C376 28 374 14 364 14 C346 14 348 34 336 34 C322 34 326 16 308 16 C288 16 292 30 276 30 C258 30 262 12 240 12 C218 12 222 26 204 26 C186 26 190 10 168 10 C146 10 150 32 132 32 C114 32 118 14 96 14 C74 14 78 28 60 28 C42 28 46 12 28 12 C14 12 12 22 0 22 Z"
          fill="#FFFFFF"
          stroke="#D3E7F7"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

/* ───────────────────── Corona navideña grande con moño ───────────────────── */

export function HolidayWreathRing() {
  const sprigs: React.ReactNode[] = [];
  const total = 40;
  for (let i = 0; i < total; i++) {
    const deg = (i / total) * 360;
    const inner = i % 2 === 0;
    const c1 = NEEDLE_COLORS[i % NEEDLE_COLORS.length];
    const c2 = NEEDLE_COLORS[(i + 2) % NEEDLE_COLORS.length];
    const baseR = inner ? 80 : 92;
    sprigs.push(
      <g key={`sp-${i}`} transform={`rotate(${r1(deg)} 120 120)`}>
        <line x1="120" y1={120 - baseR + 12} x2="120" y2={120 - baseR - 14} stroke={c1} strokeWidth="2.6" strokeLinecap="round" />
        <line x1="120" y1={120 - baseR + 4} x2="112" y2={120 - baseR - 10} stroke={c2} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="120" y1={120 - baseR + 4} x2="128" y2={120 - baseR - 10} stroke={c2} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="120" y1={120 - baseR - 2} x2="114" y2={120 - baseR - 16} stroke={c1} strokeWidth="2.2" strokeLinecap="round" />
        <line x1="120" y1={120 - baseR - 2} x2="126" y2={120 - baseR - 16} stroke={c1} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  const berries: React.ReactNode[] = [];
  for (let i = 0; i < 12; i++) {
    const deg = i * 30 + 12;
    berries.push(
      <g key={`br-${i}`} transform={`rotate(${deg} 120 120)`}>
        <circle cx="120" cy="22" r="4.6" fill="#D41F3A" />
        <circle cx="127" cy="26" r="3.8" fill="#C41B35" />
        <circle cx="118.4" cy="20.6" r="1.3" fill="#FFFFFF" fillOpacity="0.8" />
      </g>
    );
  }

  const balls = [50, 170, 280].map(deg => (
    <g key={`gb-${deg}`} transform={`rotate(${deg} 120 120)`}>
      <circle cx="120" cy="24" r="7" fill="url(#jrsWreathGold)" />
      <ellipse cx="117.6" cy="21.4" rx="2" ry="2.8" fill="#FFFFFF" fillOpacity="0.65" />
    </g>
  ));

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute w-[14.5rem] h-[14.5rem] flex items-center justify-center z-10"
    >
      <style jsx>{`
        @keyframes jrsWreathBreath {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.02); }
        }
        @keyframes jrsWreathGlow {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 0.95; }
        }
        .jrs-wreath-sway {
          transform-origin: 120px 120px;
          animation: jrsWreathBreath 7s ease-in-out infinite;
        }
        .jrs-wreath-glow {
          animation: jrsWreathGlow 3.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-wreath-sway, .jrs-wreath-glow { animation: none; }
        }
      `}</style>
      <svg viewBox="0 0 240 240" fill="none" className="w-full h-full overflow-visible">
        <circle cx="120" cy="120" r="112" fill="url(#jrsWreathHalo)" className="jrs-wreath-glow" />
        <circle cx="120" cy="120" r="74" stroke="#F5B820" strokeWidth="2.2" strokeOpacity="0.85" />
        <g className="jrs-wreath-sway">
          {sprigs}
          {berries}
          {balls}
        </g>

        {/* Moño de terciopelo rojo */}
        <g transform="translate(120 212)">
          <path d="M0 0 C-10 14 -16 26 -22 38 L-10 32 L-2 40 Z" fill="#B3112B" />
          <path d="M0 0 C10 14 16 26 22 38 L10 32 L2 40 Z" fill="#9E0E25" />
          <path d="M0 0 C-14 -16 -40 -18 -44 -4 C-46 8 -22 12 0 0 Z" fill="url(#jrsBowRed)" />
          <path d="M0 0 C14 -16 40 -18 44 -4 C46 8 22 12 0 0 Z" fill="url(#jrsBowRed)" />
          <path d="M-30 -6 C-20 -9 -12 -6 -4 -1" stroke="#7F0A1E" strokeWidth="1.4" fill="none" />
          <path d="M30 -6 C20 -9 12 -6 4 -1" stroke="#7F0A1E" strokeWidth="1.4" fill="none" />
          <ellipse cx="0" cy="0" rx="7" ry="8" fill="#C8102E" />
          <ellipse cx="-2" cy="-2.4" rx="2.4" ry="3" fill="#FFFFFF" fillOpacity="0.4" />
        </g>

        <defs>
          <radialGradient id="jrsWreathHalo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="55%" stopColor="#FDE68A" stopOpacity="0" />
            <stop offset="80%" stopColor="#FDE68A" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="jrsWreathGold" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0%" stopColor="#FFF3B0" />
            <stop offset="60%" stopColor="#F5B820" />
            <stop offset="100%" stopColor="#B7791F" />
          </radialGradient>
          <linearGradient id="jrsBowRed" x1="0" y1="-18" x2="0" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#A50F2A" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/* ───────────────────── Regalos y esferas flotando en la órbita ───────────────────── */

function GiftBoxArt({ body, ribbon }: { body: string; ribbon: string }) {
  return (
    <svg viewBox="0 0 48 52" fill="none" className="w-full h-full drop-shadow-md" aria-hidden="true">
      <rect x="6" y="22" width="36" height="26" rx="3" fill={body} />
      <rect x="3" y="15" width="42" height="11" rx="3" fill={body} />
      <rect x="3" y="15" width="42" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.22" />
      <rect x="21" y="15" width="6" height="33" fill={ribbon} />
      <path
        d="M24 15 C16 3 5 7 11 13 C15 16 21 15 24 15 Z M24 15 C32 3 43 7 37 13 C33 16 27 15 24 15 Z"
        fill={ribbon}
        stroke="#00000022"
        strokeWidth="0.8"
      />
      <circle cx="24" cy="14" r="3" fill={ribbon} />
    </svg>
  );
}

function OrnamentArt({ c1, c2 }: { c1: string; c2: string }) {
  return (
    <svg viewBox="0 0 40 54" fill="none" className="w-full h-full drop-shadow-md" aria-hidden="true">
      <line x1="20" y1="0" x2="20" y2="10" stroke="#B8860B" strokeWidth="1.4" />
      <rect x="15.5" y="9" width="9" height="6" rx="1.5" fill="#D4A017" />
      <circle cx="20" cy="33" r="17" fill={`url(#jrsOrn-${c1.replace('#', '')})`} />
      <ellipse cx="14" cy="26" rx="4.4" ry="7" fill="#FFFFFF" fillOpacity="0.5" />
      <path d="M5 33 Q20 41 35 33" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.8" fill="none" />
      <defs>
        <radialGradient id={`jrsOrn-${c1.replace('#', '')}`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </radialGradient>
      </defs>
    </svg>
  );
}

type Floater = {
  top: string;
  left: string;
  size: string;
  delay: number;
  dur: number;
  kind: 'gift-red' | 'gift-gold' | 'orn-red' | 'orn-gold';
};

const FLOATERS: Floater[] = [
  { top: '7%', left: '45%', size: '2.9rem', delay: 0, dur: 4.6, kind: 'gift-red' },
  { top: '44%', left: '84%', size: '2.4rem', delay: -1.2, dur: 5.2, kind: 'orn-gold' },
  { top: '84%', left: '43%', size: '2.8rem', delay: -2.4, dur: 4.9, kind: 'gift-gold' },
  { top: '44%', left: '8%', size: '2.4rem', delay: -3.1, dur: 5.6, kind: 'orn-red' },
  { top: '30%', left: '67%', size: '1.9rem', delay: -0.6, dur: 4.2, kind: 'gift-gold' },
  { top: '66%', left: '24%', size: '1.9rem', delay: -1.9, dur: 4.8, kind: 'gift-red' },
];

export function OrbitFestiveDecor() {
  return (
    <>
      <style jsx>{`
        @keyframes jrsFloatBob {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(-4deg); }
          50% { transform: translate3d(0, -9px, 0) rotate(4deg); }
        }
        .jrs-floater {
          will-change: transform;
          animation: jrsFloatBob 5s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-floater { animation: none; }
        }
      `}</style>
      {FLOATERS.map((f, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute z-[25]"
          style={{ top: f.top, left: f.left, width: f.size }}
        >
          <div
            className="jrs-floater"
            style={{ animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
          >
            {f.kind === 'gift-red' && <GiftBoxArt body="#DC2626" ribbon="#FBBF24" />}
            {f.kind === 'gift-gold' && <GiftBoxArt body="#E8A317" ribbon="#DC2626" />}
            {f.kind === 'orn-red' && <OrnamentArt c1="#FF6B7F" c2="#A50F2A" />}
            {f.kind === 'orn-gold' && <OrnamentArt c1="#FFE08A" c2="#B7791F" />}
          </div>
        </div>
      ))}
    </>
  );
}

/* ───────────────────── Regalo para las rutas del Hero ───────────────────── */

export function RouteGiftArt({
  body = '#DC2626',
  ribbon = '#FBBF24',
  className = '',
}: {
  body?: string;
  ribbon?: string;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${className}`}>
      <GiftBoxArt body={body} ribbon={ribbon} />
    </div>
  );
}

/* ───────────────────── Trineo de Santa con renos (mira a la izquierda) ───────────────────── */

export function SantaSleighArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 56"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none drop-shadow-md ${className}`}
    >
      {/* Riendas */}
      <path d="M30 27 Q52 22 74 30" stroke="#B45309" strokeWidth="1.3" fill="none" />
      <path d="M10 25 Q20 22 30 27" stroke="#B45309" strokeWidth="1.3" fill="none" />

      {/* Reno delantero */}
      <g>
        <ellipse cx="13" cy="30" rx="8" ry="4.6" fill="#8B5A2B" />
        <path d="M7 28 L3 22 L6 21 L9 26 Z" fill="#8B5A2B" />
        <circle cx="3.2" cy="21.3" r="1.6" fill="#EF4444" />
        <path d="M5.5 20 L4 15 M5.5 20 L8 16 M4.7 17.3 L2.5 16" stroke="#7C4A1E" strokeWidth="1" strokeLinecap="round" />
        <path d="M8 34 L6 40 M12 34 L11 40 M16 34 L18 40 M19 33 L22 39" stroke="#6B3F1A" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Reno trasero */}
      <g>
        <ellipse cx="32" cy="31" rx="8" ry="4.6" fill="#9A6634" />
        <path d="M26 29 L22 23 L25 22 L28 27 Z" fill="#9A6634" />
        <circle cx="22.3" cy="22.4" r="1.2" fill="#3F2A14" />
        <path d="M24.5 21 L23 16 M24.5 21 L27 17 M23.7 18.3 L21.5 17" stroke="#7C4A1E" strokeWidth="1" strokeLinecap="round" />
        <path d="M27 35 L25 41 M31 35 L30 41 M35 35 L37 41 M38 34 L41 40" stroke="#6B3F1A" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Saco de regalos */}
      <path d="M92 26 Q88 12 100 10 Q112 12 108 26 Z" fill="#7C2D12" />
      <rect x="95" y="14" width="8" height="7" rx="1" fill="#16A34A" />
      <rect x="98" y="14" width="2" height="7" fill="#FBBF24" />

      {/* Santa */}
      <circle cx="84" cy="17" r="5" fill="#FDE1C7" />
      <path d="M79 15 Q84 5 92 12 L89 14 Z" fill="#DC2626" />
      <circle cx="92.5" cy="12.5" r="1.8" fill="#FFFFFF" />
      <rect x="78.6" y="14" width="10.6" height="2.4" rx="1.2" fill="#FFFFFF" />
      <path d="M79.5 19 Q84 26 88.5 19 Z" fill="#FFFFFF" />
      <path d="M77 24 Q84 20 91 24 L91 32 L77 32 Z" fill="#DC2626" />

      {/* Trineo */}
      <path
        d="M70 26 L108 26 Q112 26 111 32 L108 38 Q106 41 100 41 L76 41 Q70 41 70 35 Z"
        fill="#DC2626"
      />
      <path d="M70 29 L111 29" stroke="#FBBF24" strokeWidth="2" />
      <path
        d="M66 46 L106 46 Q114 46 114 40"
        stroke="#D4A017"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M66 46 Q62 46 63 42" stroke="#D4A017" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M78 41 L78 46 M100 41 L100 46" stroke="#D4A017" strokeWidth="2" />

      {/* Estela de destellos */}
      <circle cx="116" cy="22" r="1.4" fill="#FBBF24" />
      <circle cx="118" cy="30" r="1" fill="#FDE68A" />
      <circle cx="114" cy="14" r="0.9" fill="#FDE68A" />
    </svg>
  );
}

/* ───────────────────── Santa volando de fondo (cielo del Hero) ───────────────────── */

function GoldReindeer({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Patas delanteras (galope) */}
      <g className="jrs-sky-leg-a">
        <path d="M18 37 C14 42 10 44 4 45" />
        <path d="M23 38 C21 44 17 48 12 50" />
      </g>
      {/* Patas traseras (galope) */}
      <g className="jrs-sky-leg-b">
        <path d="M50 37 C56 41 62 44 69 44" />
        <path d="M54 36 C60 38 66 38 72 35" />
      </g>
      {/* Cuerpo */}
      <path d="M14 30 C22 22 44 22 56 27 C61 29 61 35 55 37 C44 40 26 40 16 37 C12 36 11 32 14 30 Z" />
      {/* Cuello y cabeza */}
      <path d="M15 30 C12 24 10 18 9 14" />
      <path d="M21 27 C18 22 16 17 14 13" />
      <path d="M14 13 C12 9 5 8 1 11.5 C0 13.5 3 15 8 14.6 C10 14.4 12 14 14 13" />
      <path d="M12 10 L16 7" />
      {/* Cornamenta */}
      <path d="M10 9 C9 4 11 0 15 -4 M11.4 4 L7 1 M12.8 0 L17 -1.4 M12 9 C14 5 18 3 21 -1 M16.2 4.4 L20.4 5" />
      {/* Arnés y collar */}
      <path d="M17 25 C20 28 22 31 21 35" />
      <path d="M21 30 C31 33 41 33 52 29" />
      {/* Cola */}
      <path d="M57 28 L62 25" />
    </g>
  );
}

function star4(cx: number, cy: number, s: number): string {
  const k = s * 0.24;
  return `M${cx} ${cy - s} L${r1(cx + k)} ${r1(cy - k)} L${cx + s} ${cy} L${r1(cx + k)} ${r1(cy + k)} L${cx} ${cy + s} L${r1(cx - k)} ${r1(cy + k)} L${cx - s} ${cy} L${r1(cx - k)} ${r1(cy - k)} Z`;
}

const TRAIL_P0 = { x: 404, y: 92 };
const TRAIL_P1 = { x: 472, y: 40 };
const TRAIL_P2 = { x: 560, y: 58 };
const STARDUST = Array.from({ length: 34 }, (_, i) => {
  const t = (i + 0.5) / 34;
  const pt = bez(TRAIL_P0, TRAIL_P1, TRAIL_P2, t);
  const spread = 4 + t * 16;
  const off = Math.sin(i * 2.39) * spread;
  return {
    cx: r1(pt.x + Math.cos(i * 1.7) * 3),
    cy: r1(pt.y + off),
    r: r1(Math.max(0.5, (1 - t) * 1.9 * (0.6 + ((i * 37) % 10) / 20))),
    op: r1(Math.max(0.2, 1 - t * 0.85)),
    cls: `jrs-sky-spark jrs-sky-spark-${(i % 4) + 1}`,
  };
});
const TRAIL_STARS = [
  { cx: 432, cy: 70, s: 5 },
  { cx: 468, cy: 82, s: 3.6 },
  { cx: 490, cy: 42, s: 4.4 },
  { cx: 520, cy: 72, s: 3 },
  { cx: 548, cy: 46, s: 3.4 },
];

function SkySleighArt() {
  return (
    <svg viewBox="-6 -10 572 130" fill="none" aria-hidden="true" className="w-full h-auto overflow-visible">
      <defs>
        <linearGradient id="jrsGoldLine" x1="0" y1="0" x2="560" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0A00E" />
          <stop offset="45%" stopColor="#F5B82E" />
          <stop offset="75%" stopColor="#D99A0B" />
          <stop offset="100%" stopColor="#FCD34D" />
        </linearGradient>
        <radialGradient id="jrsGoldDust" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF7D6" />
          <stop offset="60%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F5B82E" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g stroke="url(#jrsGoldLine)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        {/* Riendas */}
        <path d="M22 60 C110 72 200 58 304 76" strokeWidth="1.4" />
        <path d="M22 56 C110 66 200 52 304 70" strokeWidth="1" opacity="0.7" />

        {/* 4 renos */}
        <GoldReindeer x={0} y={28} />
        <GoldReindeer x={74} y={22} />
        <GoldReindeer x={148} y={28} />
        <GoldReindeer x={222} y={22} />

        {/* Saco de regalos */}
        <path d="M368 62 C364 48 372 40 382 42 C392 44 394 56 388 68" />
        <path d="M378 42 L381 35 L386 39" />

        {/* Santa */}
        <circle cx="352" cy="42" r="8" />
        <path d="M344 39 C346 27 358 23 366 31 L370 37" />
        <circle cx="371.5" cy="38" r="2.6" />
        <path d="M343 39 L361 39" />
        <path d="M345 44 C344 56 360 56 359 44" />
        <path d="M340 75 C338 62 344 54 352 54 C362 54 368 62 366 75" />
        <path d="M341 67 L366 67" />
        {/* Brazo saludando */}
        <g className="jrs-sky-wave">
          <path d="M345 60 C337 56 333 48 331 40" />
          <circle cx="330" cy="36.5" r="3.6" />
        </g>

        {/* Trineo con volutas */}
        <path d="M300 72 C298 86 310 94 330 94 L380 94 C394 94 400 84 398 66" />
        <path d="M300 72 C300 62 306 58 314 60 L318 76 L372 76 C378 62 384 52 396 50 C404 49 408 56 402 62 C398 66 392 64 393 59" />
        <path d="M300 72 C292 70 290 62 296 60 C300 59 302 63 299 65" />
        <path d="M322 86 C330 80 338 92 346 86 C354 80 362 92 370 86" strokeWidth="1.5" />
        <circle cx="384" cy="84" r="3" strokeWidth="1.5" />

        {/* Patines */}
        <path d="M288 106 L392 106 C403 106 409 99 406 93" />
        <path d="M288 106 C280 106 277 98 284 96 C290 95 291 102 286 102" />
        <path d="M318 94 L318 106 M374 94 L374 106" />
      </g>

      {/* Estela de polvo de estrellas */}
      <path
        d={`M${TRAIL_P0.x} ${TRAIL_P0.y} Q${TRAIL_P1.x} ${TRAIL_P1.y} ${TRAIL_P2.x} ${TRAIL_P2.y}`}
        stroke="url(#jrsGoldLine)"
        strokeWidth="1.2"
        strokeDasharray="1 6"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d={`M${TRAIL_P0.x} ${TRAIL_P0.y + 6} Q${TRAIL_P1.x + 10} ${TRAIL_P1.y + 22} ${TRAIL_P2.x} ${TRAIL_P2.y + 18}`}
        stroke="url(#jrsGoldLine)"
        strokeWidth="0.9"
        strokeDasharray="1 8"
        strokeLinecap="round"
        opacity="0.5"
      />
      {STARDUST.map((d, i) => (
        <circle key={`d-${i}`} cx={d.cx} cy={d.cy} r={d.r} fill="#FCD34D" opacity={d.op} className={d.cls} />
      ))}
      {TRAIL_STARS.map((s, i) => (
        <g key={`s-${i}`} className={`jrs-sky-spark jrs-sky-spark-${(i % 4) + 1}`}>
          <circle cx={s.cx} cy={s.cy} r={s.s * 1.6} fill="url(#jrsGoldDust)" opacity="0.6" />
          <path d={star4(s.cx, s.cy, s.s)} fill="#FCD34D" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Santa con trineo volando por el cielo del Hero como "video de fondo".
 * Usa animaciones con duraciones que no coinciden entre sí (52s, 19s, 23s, 3.7s y 71s)
 * para que cada pasada salga con distinta altura, tamaño y dirección y no se note la repetición.
 */
export function SantaSkyFlight() {
  return (
    <div
      aria-hidden="true"
      className="jrs-sky-root pointer-events-none absolute inset-x-0 top-[70px] sm:top-[88px] h-[58%] z-[2] overflow-hidden"
    >
      <style jsx global>{`
        /* Recorrido principal: derecha→izquierda, pausa, izquierda→derecha, pausa */
        @keyframes jrsSkyTrackMain {
          0% { transform: translate3d(0, 0, 0); }
          29% { transform: translate3d(calc(-100% - 520px), 0, 0); }
          50% { transform: translate3d(calc(-100% - 520px), 0, 0); }
          79% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes jrsSkyFlipMain {
          0%, 49.99% { transform: scaleX(1); }
          50%, 100% { transform: scaleX(-1); }
        }
        /* Recorrido lejano: izquierda→derecha, pausa, derecha→izquierda, pausa */
        @keyframes jrsSkyTrackFar {
          0% { transform: translate3d(0, 0, 0); }
          34% { transform: translate3d(calc(100% + 300px), 0, 0); }
          52% { transform: translate3d(calc(100% + 300px), 0, 0); }
          86% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes jrsSkyFlipFar {
          0%, 51.99% { transform: scaleX(-1); }
          52%, 100% { transform: scaleX(1); }
        }
        /* Cambios de altura lentos (curva irregular) */
        @keyframes jrsSkyAltitude {
          0% { transform: translate3d(0, 0, 0); }
          21% { transform: translate3d(0, 110px, 0); }
          47% { transform: translate3d(0, 36px, 0); }
          68% { transform: translate3d(0, 150px, 0); }
          84% { transform: translate3d(0, 64px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        /* Vaivén e inclinación del vuelo */
        @keyframes jrsSkyBob {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(-3deg); }
          30% { transform: translate3d(0, -14px, 0) rotate(2deg); }
          62% { transform: translate3d(0, 8px, 0) rotate(-5deg); }
        }
        /* Cambios de tamaño (cercanía) */
        @keyframes jrsSkyScale {
          0%, 100% { transform: scale(0.82); }
          33% { transform: scale(1.08); }
          58% { transform: scale(0.7); }
          80% { transform: scale(0.96); }
        }
        @keyframes jrsSkyLegA {
          0%, 100% { transform: rotate(16deg); }
          50% { transform: rotate(-14deg); }
        }
        @keyframes jrsSkyLegB {
          0%, 100% { transform: rotate(-14deg); }
          50% { transform: rotate(16deg); }
        }
        @keyframes jrsSkySpark {
          0%, 100% { opacity: 0.15; transform: scale(0.6); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        @keyframes jrsSkyNose {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }

        .jrs-sky-track {
          position: absolute;
          inset: 0;
          will-change: transform;
        }
        .jrs-sky-track-main { animation: jrsSkyTrackMain 52s linear -6s infinite; }
        .jrs-sky-track-far { animation: jrsSkyTrackFar 71s linear -27s infinite; }
        .jrs-sky-flip-main { animation: jrsSkyFlipMain 52s linear -6s infinite; }
        .jrs-sky-flip-far { animation: jrsSkyFlipFar 71s linear -27s infinite; }
        .jrs-sky-alt-main { animation: jrsSkyAltitude 19s ease-in-out infinite; will-change: transform; }
        .jrs-sky-alt-far { animation: jrsSkyAltitude 29s ease-in-out -11s infinite reverse; will-change: transform; }
        .jrs-sky-bob-main { animation: jrsSkyBob 3.7s ease-in-out infinite; will-change: transform; }
        .jrs-sky-bob-far { animation: jrsSkyBob 4.9s ease-in-out -1.3s infinite; will-change: transform; }
        .jrs-sky-scale-main { animation: jrsSkyScale 23s ease-in-out infinite; transform-origin: center; }
        .jrs-sky-scale-far { animation: jrsSkyScale 37s ease-in-out -9s infinite; transform-origin: center; }
        .jrs-sky-leg-a, .jrs-sky-leg-b {
          transform-box: fill-box;
          transform-origin: 50% 0%;
        }
        .jrs-sky-leg-a { animation: jrsSkyLegA 0.55s ease-in-out infinite; }
        .jrs-sky-leg-b { animation: jrsSkyLegB 0.55s ease-in-out infinite; }
        .jrs-sky-spark {
          transform-box: fill-box;
          transform-origin: center;
          animation: jrsSkySpark 1.4s ease-in-out infinite;
        }
        .jrs-sky-spark-2 { animation-delay: 0.35s; animation-duration: 1.7s; }
        .jrs-sky-spark-3 { animation-delay: 0.7s; animation-duration: 1.2s; }
        .jrs-sky-spark-4 { animation-delay: 1.05s; animation-duration: 1.9s; }
        .jrs-sky-nose { animation: jrsSkyNose 1.1s ease-in-out infinite; }
        @keyframes jrsSkyWave {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-16deg); }
        }
        .jrs-sky-wave {
          transform-box: fill-box;
          transform-origin: 100% 100%;
          animation: jrsSkyWave 1.3s ease-in-out infinite;
        }
        .jrs-sky-gold {
          filter: drop-shadow(0 0 2px rgba(245, 184, 46, 0.9)) drop-shadow(0 0 8px rgba(252, 211, 77, 0.55));
        }

        @media (prefers-reduced-motion: reduce) {
          .jrs-sky-root { display: none; }
        }
      `}</style>

      {/* Trineo lejano (más pequeño y transparente, al fondo) */}
      <div className="jrs-sky-track jrs-sky-track-far">
        <div className="absolute right-full top-[46%] w-[150px] sm:w-[230px] opacity-[0.45] jrs-sky-gold">
          <div className="jrs-sky-alt-far">
            <div className="jrs-sky-bob-far">
              <div className="jrs-sky-scale-far">
                <div className="jrs-sky-flip-far">
                  <SkySleighArt />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trineo principal */}
      <div className="jrs-sky-track jrs-sky-track-main">
        <div className="absolute left-full top-[2%] w-[270px] sm:w-[440px] opacity-[0.95] jrs-sky-gold">
          <div className="jrs-sky-alt-main">
            <div className="jrs-sky-bob-main">
              <div className="jrs-sky-scale-main">
                <div className="jrs-sky-flip-main">
                  <SkySleighArt />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Compatibilidad con versión anterior */
export function MiniGiftBadge({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none w-9 h-9 ${className}`}>
      <GiftBoxArt body="#DC2626" ribbon="#FBBF24" />
    </div>
  );
}
