'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface InteractiveBrandLogoProps {
  className?: string;
  showSantaHat?: boolean;
  priority?: boolean;
}

/**
 * Logo interactivo de JRS CARGO:
 * - Conserva 100% intacta la tipografía original ("JRS CARGO") de /logo.png mediante clipPath SVG.
 * - Vectoriza con precisión sub-píxel el círculo coral y las dos alas de la flecha/avión
 *   para animarlos a 60 fps sin deformar las letras.
 * - En reposo: planeo suave diagonal + destello especular periódico sobre las alas.
 * - Al pasar el mouse o tocar: impulso hacia atrás + lanzamiento diagonal con estela punteada
 *   y pulso tipo radar en el círculo coral.
 * - En temporada navideña (showSantaHat): el gorrito de Santa viaja integrado sobre el ala azul.
 */
export default function InteractiveBrandLogo({
  className = 'h-7 w-auto',
  showSantaHat = false,
}: InteractiveBrandLogoProps) {
  const uid = React.useId().replace(/:/g, '');
  const [launching, setLaunching] = useState(false);
  const [launchCount, setLaunchCount] = useState(0);
  const lastTriggerRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerLaunch = () => {
    const now = Date.now();
    // Evitar re-disparos bruscos si el cursor vibra en el borde (< 420ms)
    if (now - lastTriggerRef.current < 420) return;
    lastTriggerRef.current = now;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setLaunching(true);
    setLaunchCount((c) => c + 1);
    timeoutRef.current = setTimeout(() => {
      setLaunching(false);
    }, 960);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const wordmarkClipId = `jrsWordClip-${uid}`;
  const arrowClipId = `jrsArrowClip-${uid}`;
  const shimmerGradId = `jrsArrowShimmer-${uid}`;
  const hatGradId = `jrsLogoHatRed-${uid}`;

  return (
    <>
      <style jsx global>{`
        @keyframes jrsArrowIdleFloat {
          0%, 100% {
            transform: translate(0px, 0px);
          }
          50% {
            transform: translate(5px, -3.2px);
          }
        }
        @keyframes jrsArrowSpringLaunch {
          0% {
            transform: translate(0px, 0px) rotate(0deg) scale(1);
          }
          22% {
            transform: translate(-17px, 8px) rotate(1.3deg) scale(0.97);
          }
          56% {
            transform: translate(32px, -17px) rotate(-2.2deg) scale(1.045);
          }
          78% {
            transform: translate(-4px, 2px) rotate(0.4deg) scale(0.995);
          }
          100% {
            transform: translate(0px, 0px) rotate(0deg) scale(1);
          }
        }
        @keyframes jrsCoralRadarRing {
          0% {
            transform: scale(0.96);
            opacity: 0;
          }
          24% {
            transform: scale(1.02);
            opacity: 0.58;
          }
          100% {
            transform: scale(1.44);
            opacity: 0;
          }
        }
        @keyframes jrsCoralCoreBeat {
          0%, 100% {
            transform: scale(1);
          }
          32% {
            transform: scale(0.97);
          }
          58% {
            transform: scale(1.045);
          }
        }
        @keyframes jrsFlightTrailBurst {
          0%, 18% {
            opacity: 0;
            stroke-dashoffset: 48;
          }
          38% {
            opacity: 0.95;
          }
          100% {
            opacity: 0;
            stroke-dashoffset: -36;
          }
        }
        @keyframes jrsFlightSpark {
          0%, 24% {
            opacity: 0;
            transform: translate(8px, -4px) scale(0.4);
          }
          48% {
            opacity: 1;
            transform: translate(-10px, 5px) scale(1.1);
          }
          100% {
            opacity: 0;
            transform: translate(-28px, 14px) scale(0.3);
          }
        }
        @keyframes jrsWingShimmerSweep {
          0%, 76% {
            transform: translateX(-260px);
            opacity: 0;
          }
          82% {
            opacity: 0.85;
          }
          96% {
            transform: translateX(460px);
            opacity: 0;
          }
          100% {
            transform: translateX(460px);
            opacity: 0;
          }
        }
        .jrs-brand-arrow-idle {
          animation: jrsArrowIdleFloat 3.6s ease-in-out infinite;
          will-change: transform;
        }
        .jrs-brand-arrow-launch {
          transform-origin: 360px 395px;
          animation: jrsArrowSpringLaunch 0.92s cubic-bezier(0.22, 1, 0.36, 1) both;
          will-change: transform;
        }
        .jrs-brand-radar-ring {
          transform-origin: 420px 415px;
          animation: jrsCoralRadarRing 0.92s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .jrs-brand-coral-beat {
          transform-origin: 420px 415px;
          animation: jrsCoralCoreBeat 0.88s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .jrs-brand-trail-line {
          stroke-dasharray: 12 13;
          animation: jrsFlightTrailBurst 0.9s ease-out both;
        }
        .jrs-brand-trail-spark {
          transform-origin: 115px 460px;
          animation: jrsFlightSpark 0.85s ease-out both;
        }
        .jrs-brand-wing-shimmer {
          animation: jrsWingShimmerSweep 6.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-brand-arrow-idle,
          .jrs-brand-arrow-launch,
          .jrs-brand-radar-ring,
          .jrs-brand-coral-beat,
          .jrs-brand-trail-line,
          .jrs-brand-trail-spark,
          .jrs-brand-wing-shimmer {
            animation: none !important;
          }
        }
      `}</style>

      <svg
        viewBox="15 245 790 448"
        width={790}
        height={448}
        role="img"
        aria-label="JRS CARGO"
        onMouseEnter={triggerLaunch}
        onTouchStart={triggerLaunch}
        style={{ overflow: 'visible' }}
        className={`block shrink-0 select-none ${className}`}
        fill="none"
      >
        <defs>
          {/* Máscara que conserva únicamente las letras originales "JRS" y "CARGO" */}
          <clipPath id={wordmarkClipId}>
            <rect x="45" y="490" width="145" height="48" />
            <rect x="25" y="537" width="770" height="150" />
          </clipPath>

          {/* Silueta completa de la flecha para recortar el brillo especular */}
          <clipPath id={arrowClipId}>
            <polygon points="130,452 533,280 444.5,503.5 405,431.5" />
          </clipPath>

          <linearGradient id={shimmerGradId} x1="180" y1="300" x2="290" y2="410" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {showSantaHat && (
            <linearGradient id={hatGradId} x1="-42" y1="-74" x2="52" y2="-10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#EF2B39" />
              <stop offset="65%" stopColor="#DC202E" />
              <stop offset="100%" stopColor="#B91824" />
            </linearGradient>
          )}
        </defs>

        {/* 1. Anillo de pulso tipo radar al interactuar */}
        {launching && (
          <circle
            key={`radar-${launchCount}`}
            cx="420"
            cy="415"
            r="114.5"
            stroke="#FF4F62"
            strokeWidth="7"
            fill="none"
            className="jrs-brand-radar-ring"
          />
        )}

        {/* 2. Círculo coral vectorizado con precisión exacta */}
        <circle
          key={`core-${launching ? launchCount : 0}`}
          cx="420"
          cy="415"
          r="114.5"
          fill="#FF4F62"
          className={launching ? 'jrs-brand-coral-beat' : undefined}
        />

        {/* 3. Estela dinámica detrás de la flecha durante el impulso */}
        {launching && (
          <g key={`trail-${launchCount}`} pointerEvents="none">
            <path
              d="M 28 498 Q 92 470 154 442"
              stroke="#FFCB5A"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              className="jrs-brand-trail-line"
            />
            <path
              d="M 52 512 Q 112 486 172 456"
              stroke="#FF4F62"
              strokeOpacity="0.7"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
              className="jrs-brand-trail-line"
            />
            <circle cx="96" cy="468" r="7.5" fill="#FFCB5A" className="jrs-brand-trail-spark" />
            <circle cx="64" cy="485" r="5" fill="#FF4F62" className="jrs-brand-trail-spark" />
          </g>
        )}

        {/* 4. Flecha / avión animado (reposo + impulso spring) */}
        <g className="jrs-brand-arrow-idle">
          <g
            key={`arrow-${launching ? launchCount : 0}`}
            className={launching ? 'jrs-brand-arrow-launch' : undefined}
          >
            {/* Ala dorada inferior */}
            <polygon points="533,280 403.5,431 444.5,503.5" fill="#FFCB5A" />

            {/* Ala azul marino superior */}
            <polygon points="130,452 533,280 405,431.5" fill="#114864" />

            {/* Destello especular periódico sobre la flecha */}
            <g clipPath={`url(#${arrowClipId})`} pointerEvents="none">
              <rect
                x="160"
                y="260"
                width="130"
                height="270"
                transform="skewX(-24)"
                fill={`url(#${shimmerGradId})`}
                className="jrs-brand-wing-shimmer"
              />
            </g>

            {/* Gorro de Santa integrado sobre el ala azul (solo temporada navideña) */}
            {showSantaHat && (
              <g transform="translate(208 419.2) rotate(-23.1)">
                <path
                  d="M -39 -15 C -35 -50, -8 -74, 21 -70 C 40 -67, 54 -53, 58 -35 C 48 -41, 37 -37, 34 -24 C 33 -20, 34 -17, 36 -15 Z"
                  fill={`url(#${hatGradId})`}
                />
                <path
                  d="M 10 -69 C 28 -65, 39 -52, 42 -36 C 35 -36, 31 -28, 33 -16 L 20 -16 C 19 -34, 16 -52, 10 -69 Z"
                  fill="#991B1B"
                  fillOpacity="0.18"
                />
                <circle
                  cx="59"
                  cy="-30"
                  r="11"
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth="2.2"
                />
                <path
                  d="M -44 -9 C -44 -16, -38 -20, -28 -20 L 28 -20 C 38 -20, 44 -16, 44 -9 L 44 -4 C 44 1, 39 3, 30 3 L -30 3 C -39 3 -44 1 -44 -4 Z"
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </g>
            )}
          </g>
        </g>

        {/* 5. Tipografía original "JRS CARGO" intacta encima */}
        <image
          href="/logo.png"
          x="0"
          y="0"
          width="819"
          height="1024"
          preserveAspectRatio="xMidYMid meet"
          clipPath={`url(#${wordmarkClipId})`}
        />
      </svg>
    </>
  );
}
