'use client';

import React from 'react';

type SnowFlake = {
  left: string;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  drift: number;
  blur?: boolean;
};

const HERO_FLAKES: SnowFlake[] = [
  { left: '3%', size: 5, duration: 11, delay: -2, opacity: 0.75, drift: 18 },
  { left: '8%', size: 3, duration: 14, delay: -7, opacity: 0.55, drift: -14 },
  { left: '13%', size: 6, duration: 12.5, delay: -4, opacity: 0.8, drift: 22 },
  { left: '18%', size: 4, duration: 16, delay: -10, opacity: 0.5, drift: -18 },
  { left: '23%', size: 5, duration: 10.5, delay: -1, opacity: 0.7, drift: 16 },
  { left: '28%', size: 7, duration: 13.5, delay: -6, opacity: 0.65, drift: -20, blur: true },
  { left: '33%', size: 3.5, duration: 15, delay: -11, opacity: 0.55, drift: 12 },
  { left: '38%', size: 5, duration: 11.8, delay: -3, opacity: 0.75, drift: -15 },
  { left: '44%', size: 4, duration: 14.2, delay: -8, opacity: 0.6, drift: 20 },
  { left: '49%', size: 6, duration: 12, delay: -5, opacity: 0.7, drift: -16 },
  { left: '54%', size: 3, duration: 16.5, delay: -12, opacity: 0.5, drift: 14 },
  { left: '60%', size: 5.5, duration: 10.8, delay: -2.5, opacity: 0.8, drift: -22 },
  { left: '65%', size: 4, duration: 13.2, delay: -9, opacity: 0.6, drift: 18 },
  { left: '70%', size: 7, duration: 14.8, delay: -4.5, opacity: 0.6, drift: -14, blur: true },
  { left: '75%', size: 3.5, duration: 12.2, delay: -7.5, opacity: 0.65, drift: 16 },
  { left: '80%', size: 5, duration: 11.4, delay: -1.5, opacity: 0.75, drift: -18 },
  { left: '85%', size: 4.5, duration: 15.2, delay: -10.5, opacity: 0.6, drift: 20 },
  { left: '90%', size: 6, duration: 12.8, delay: -6.2, opacity: 0.75, drift: -16 },
  { left: '95%', size: 3.5, duration: 13.8, delay: -3.4, opacity: 0.55, drift: 12 },
  { left: '21%', size: 4, duration: 17, delay: -13, opacity: 0.45, drift: -12 },
  { left: '52%', size: 4.5, duration: 15.5, delay: -9.5, opacity: 0.5, drift: 15 },
  { left: '78%', size: 4, duration: 16.2, delay: -14, opacity: 0.5, drift: -15 },
];

/**
 * Gorro de Santa Claus vectorial minimalista para el logo y Clari AI
 */
export function SantaHatSvg({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 52"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Cuerpo rojo del gorro con degradado */}
      <path
        d="M11 36 C13 18, 28 7, 45 10 C51 11, 55 15, 56 21 C50 19, 44 21, 41 26 C40 30, 41 34, 42 36 Z"
        fill="url(#jrsSantaRed)"
      />
      {/* Sombra interior sutil */}
      <path
        d="M14 35 C18 22, 30 14, 43 16 C39 20, 38 27, 40 35 Z"
        fill="rgba(127, 29, 29, 0.18)"
      />
      {/* Borde blanco esponjoso */}
      <rect
        x="7"
        y="33"
        width="38"
        height="10"
        rx="5"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1.2"
      />
      {/* Pompón blanco */}
      <circle
        cx="56"
        cy="23"
        r="5.5"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1.2"
      />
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

/**
 * Nieve animada en CSS puro (fluida en móvil y escritorio, respeta prefers-reduced-motion)
 */
export function AnimatedSnowfall({
  variant = 'light',
}: {
  variant?: 'light' | 'dark';
}) {
  const flakeColor = variant === 'dark' ? '#FFFFFF' : '#FFFFFF';
  const flakeShadow =
    variant === 'dark'
      ? '0 0 8px rgba(255, 255, 255, 0.65)'
      : '0 0 6px rgba(14, 116, 144, 0.22), 0 0 2px rgba(255, 255, 255, 0.95)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[1]"
    >
      <style jsx>{`
        @keyframes jrsSnowFall {
          0% {
            transform: translate3d(0, -12%, 0) rotate(0deg);
          }
          25% {
            transform: translate3d(var(--drift), 24%, 0) rotate(90deg);
          }
          50% {
            transform: translate3d(calc(var(--drift) * -0.6), 52%, 0) rotate(180deg);
          }
          75% {
            transform: translate3d(calc(var(--drift) * 0.7), 80%, 0) rotate(270deg);
          }
          100% {
            transform: translate3d(0, 112%, 0) rotate(360deg);
          }
        }
        .jrs-snowflake {
          position: absolute;
          top: -16px;
          border-radius: 9999px;
          will-change: transform;
          animation-name: jrsSnowFall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-snowflake {
            animation: none;
            opacity: 0.25;
            top: 20%;
          }
        }
      `}</style>

      {HERO_FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="jrs-snowflake"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: variant === 'dark' ? flake.opacity * 0.7 : flake.opacity,
              backgroundColor: flakeColor,
              boxShadow: flakeShadow,
              filter: flake.blur ? 'blur(0.7px)' : undefined,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              '--drift': `${flake.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/**
 * Ramas de pino dinámicas en las esquinas superiores con balanceo suave tipo brisa
 * y lucecitas cálidas doradas titilando de forma alternada.
 */
export function DynamicPineBranches() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-[2] overflow-hidden h-44 sm:h-52"
    >
      <style jsx>{`
        @keyframes jrsBranchSwayLeft {
          0%, 100% { transform: rotate(0deg) translate3d(0, 0, 0); }
          50% { transform: rotate(2.4deg) translate3d(2px, 2px, 0); }
        }
        @keyframes jrsBranchSwayRight {
          0%, 100% { transform: scaleX(-1) rotate(0deg) translate3d(0, 0, 0); }
          50% { transform: scaleX(-1) rotate(2.4deg) translate3d(2px, 2px, 0); }
        }
        @keyframes jrsFairyTwinkle {
          0%, 100% { opacity: 0.35; transform: scale(0.82); }
          50% { opacity: 1; transform: scale(1.22); }
        }
        .jrs-pine-left {
          transform-origin: top left;
          will-change: transform;
          animation: jrsBranchSwayLeft 5.8s ease-in-out infinite;
        }
        .jrs-pine-right {
          transform-origin: top right;
          will-change: transform;
          animation: jrsBranchSwayRight 6.4s ease-in-out infinite;
        }
        .jrs-fairy-1 { animation: jrsFairyTwinkle 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        .jrs-fairy-2 { animation: jrsFairyTwinkle 3.1s ease-in-out 0.8s infinite; transform-box: fill-box; transform-origin: center; }
        .jrs-fairy-3 { animation: jrsFairyTwinkle 2.7s ease-in-out 1.5s infinite; transform-box: fill-box; transform-origin: center; }
        @media (prefers-reduced-motion: reduce) {
          .jrs-pine-left, .jrs-pine-right, .jrs-fairy-1, .jrs-fairy-2, .jrs-fairy-3 {
            animation: none;
          }
        }
      `}</style>

      {/* Rama superior izquierda */}
      <svg
        viewBox="0 0 260 150"
        fill="none"
        className="jrs-pine-left absolute -top-2 -left-4 w-36 sm:w-52 lg:w-64 h-auto opacity-85"
      >
        {/* Hilo dorado sutil de luces */}
        <path
          d="M0 10 Q 90 42, 220 18"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          fill="none"
        />
        {/* Tallo principal */}
        <path d="M-8 6 Q 55 24, 138 14" stroke="#1E4638" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M0 10 Q 38 48, 86 92" stroke="#1E4638" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8 14 Q 18 68, 30 124" stroke="#245443" strokeWidth="1.8" strokeLinecap="round" />

        {/* Agujas de pino superiores */}
        <g stroke="#2C6450" strokeWidth="1.5" strokeLinecap="round">
          <path d="M22 14 L34 2" /><path d="M36 17 L50 4" /><path d="M52 18 L66 5" />
          <path d="M68 18 L82 6" /><path d="M84 18 L99 6" /><path d="M100 17 L115 7" />
          <path d="M116 16 L130 9" /><path d="M28 16 L40 30" /><path d="M46 18 L59 33" />
          <path d="M64 19 L77 34" /><path d="M82 19 L95 33" /><path d="M102 18 L113 30" />
        </g>

        {/* Agujas de pino diagonales */}
        <g stroke="#3A7A63" strokeWidth="1.4" strokeLinecap="round">
          <path d="M24 32 L44 28" /><path d="M36 44 L58 40" /><path d="M48 56 L70 54" />
          <path d="M60 68 L82 68" /><path d="M72 80 L92 82" />
          <path d="M22 34 L12 52" /><path d="M34 46 L22 66" /><path d="M46 58 L35 78" />
          <path d="M58 70 L48 90" /><path d="M70 82 L63 102" />
        </g>

        {/* Agujas de pino verticales suaves */}
        <g stroke="#4E8D76" strokeWidth="1.2" strokeLinecap="round">
          <path d="M14 48 L3 62" /><path d="M18 66 L6 80" /><path d="M22 84 L10 98" />
          <path d="M26 102 L16 116" /><path d="M16 54 L28 66" /><path d="M20 74 L33 85" />
          <path d="M24 94 L37 104" />
        </g>

        {/* Lucecitas cálidas doradas titilando */}
        <g>
          <circle cx="62" cy="24" r="6" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-1" />
          <circle cx="62" cy="24" r="2.4" fill="#F59E0B" className="jrs-fairy-1" />

          <circle cx="132" cy="24" r="7" fill="#FDE68A" fillOpacity="0.4" className="jrs-fairy-2" />
          <circle cx="132" cy="24" r="2.6" fill="#FBBF24" className="jrs-fairy-2" />

          <circle cx="195" cy="20" r="5.5" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-3" />
          <circle cx="195" cy="20" r="2.2" fill="#F59E0B" className="jrs-fairy-3" />

          <circle cx="66" cy="72" r="6" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-2" />
          <circle cx="66" cy="72" r="2.3" fill="#FBBF24" className="jrs-fairy-2" />

          <circle cx="24" cy="96" r="5" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-1" />
          <circle cx="24" cy="96" r="2" fill="#F59E0B" className="jrs-fairy-1" />
        </g>
      </svg>

      {/* Rama superior derecha (espejo dinámico) */}
      <svg
        viewBox="0 0 260 150"
        fill="none"
        className="jrs-pine-right absolute -top-2 -right-4 w-36 sm:w-52 lg:w-64 h-auto opacity-85"
      >
        <path
          d="M0 10 Q 90 42, 220 18"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="1.2"
          fill="none"
        />
        <path d="M-8 6 Q 55 24, 138 14" stroke="#1E4638" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M0 10 Q 38 48, 86 92" stroke="#1E4638" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8 14 Q 18 68, 30 124" stroke="#245443" strokeWidth="1.8" strokeLinecap="round" />

        <g stroke="#2C6450" strokeWidth="1.5" strokeLinecap="round">
          <path d="M22 14 L34 2" /><path d="M36 17 L50 4" /><path d="M52 18 L66 5" />
          <path d="M68 18 L82 6" /><path d="M84 18 L99 6" /><path d="M100 17 L115 7" />
          <path d="M116 16 L130 9" /><path d="M28 16 L40 30" /><path d="M46 18 L59 33" />
          <path d="M64 19 L77 34" /><path d="M82 19 L95 33" /><path d="M102 18 L113 30" />
        </g>

        <g stroke="#3A7A63" strokeWidth="1.4" strokeLinecap="round">
          <path d="M24 32 L44 28" /><path d="M36 44 L58 40" /><path d="M48 56 L70 54" />
          <path d="M60 68 L82 68" /><path d="M72 80 L92 82" />
          <path d="M22 34 L12 52" /><path d="M34 46 L22 66" /><path d="M46 58 L35 78" />
          <path d="M58 70 L48 90" /><path d="M70 82 L63 102" />
        </g>

        <g stroke="#4E8D76" strokeWidth="1.2" strokeLinecap="round">
          <path d="M14 48 L3 62" /><path d="M18 66 L6 80" /><path d="M22 84 L10 98" />
          <path d="M26 102 L16 116" /><path d="M16 54 L28 66" /><path d="M20 74 L33 85" />
          <path d="M24 94 L37 104" />
        </g>

        <g>
          <circle cx="62" cy="24" r="6" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-3" />
          <circle cx="62" cy="24" r="2.4" fill="#F59E0B" className="jrs-fairy-3" />

          <circle cx="132" cy="24" r="7" fill="#FDE68A" fillOpacity="0.4" className="jrs-fairy-1" />
          <circle cx="132" cy="24" r="2.6" fill="#FBBF24" className="jrs-fairy-1" />

          <circle cx="195" cy="20" r="5.5" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-2" />
          <circle cx="195" cy="20" r="2.2" fill="#F59E0B" className="jrs-fairy-2" />

          <circle cx="66" cy="72" r="6" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-1" />
          <circle cx="66" cy="72" r="2.3" fill="#FBBF24" className="jrs-fairy-1" />

          <circle cx="24" cy="96" r="5" fill="#FDE68A" fillOpacity="0.35" className="jrs-fairy-3" />
          <circle cx="24" cy="96" r="2" fill="#F59E0B" className="jrs-fairy-3" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Corona minimalista dorada y de pino para el núcleo central del Hero
 */
export function HolidayWreathRing() {
  const leafAngles = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute w-[12.2rem] h-[12.2rem] flex items-center justify-center z-10"
    >
      <style jsx>{`
        @keyframes jrsWreathPulse {
          0%, 100% { transform: scale(1) rotate(0deg); }
          50% { transform: scale(1.018) rotate(3deg); }
        }
        .jrs-wreath-spin {
          will-change: transform;
          animation: jrsWreathPulse 9s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-wreath-spin { animation: none; }
        }
      `}</style>
      <svg viewBox="0 0 220 220" fill="none" className="w-full h-full jrs-wreath-spin">
        {/* Aro dorado sutil */}
        <circle cx="110" cy="110" r="90" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="1.8" />
        <circle cx="110" cy="110" r="85" stroke="#1E5641" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="3 5" />

        {/* Hojitas de pino minimalistas alrededor del círculo */}
        {leafAngles.map((deg, idx) => (
          <g key={deg} transform={`rotate(${deg} 110 110)`}>
            <path
              d="M110 18 L116 26 M110 18 L104 26 M110 22 L117 30 M110 22 L103 30"
              stroke={idx % 2 === 0 ? '#2C6B54' : '#438A70'}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {idx % 3 === 0 && (
              <circle cx="110" cy="20" r="2.3" fill={idx % 6 === 0 ? '#EF4444' : '#F59E0B'} />
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Cajita de regalo minimalista para adornar las rutas de la órbita del Hero
 */
export function MiniGiftBadge({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-7 h-7 rounded-lg bg-white/95 border border-amber-200/80 shadow-sm flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4">
        <rect x="4" y="10" width="16" height="10" rx="2" fill="#EF4444" />
        <rect x="3" y="7" width="18" height="4" rx="1.2" fill="#DC2626" />
        <rect x="10.7" y="7" width="2.6" height="13" fill="#FACC15" />
        <path
          d="M12 7 C10 4, 6.5 4, 7.5 6.5 C8.2 7.5, 10.5 7.2, 12 7 Z M12 7 C14 4, 17.5 4, 16.5 6.5 C15.8 7.5, 13.5 7.2, 12 7 Z"
          fill="#F59E0B"
        />
      </svg>
    </div>
  );
}
