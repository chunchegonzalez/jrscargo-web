'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { Plane, Ship, ArrowRight, Clock } from 'lucide-react';
import { rates } from '@/data/rates';

export type HubOriginKey = 'USA' | 'Spain' | 'China';

interface HubRoute {
  id: string;
  origin: HubOriginKey;
  service: 'Air' | 'Sea';
  routeLabel: string;
  modeLabel: string;
  price: string;
  eta: string;
  iconBg: string;
  iconColor: string;
  strokeColor: string;
  pathD: string;
  posClass: string;
}

const HUB_ROUTES: HubRoute[] = [
  {
    id: 'mia-air',
    origin: 'USA',
    service: 'Air',
    routeLabel: 'MIAMI → SJ',
    modeLabel: 'Aéreo',
    price: `$${rates.usaAir} / lb`,
    eta: '3–5 días hábiles',
    iconBg: 'bg-[#0F4763]',
    iconColor: 'text-[#FFCC5A]',
    strokeColor: '#0F4763',
    pathD: 'M 385 110 L 250 235',
    posClass: 'top-7 right-5 sm:top-9 sm:right-8',
  },
  {
    id: 'esp-air',
    origin: 'Spain',
    service: 'Air',
    routeLabel: 'ESPAÑA → SJ',
    modeLabel: 'Aéreo',
    price: `$${rates.spainAir} / lb`,
    eta: '5–8 días hábiles',
    iconBg: 'bg-[#FFCC5A]',
    iconColor: 'text-[#0F4763]',
    strokeColor: '#E5A933',
    pathD: 'M 110 140 L 250 235',
    posClass: 'top-16 left-4 sm:top-20 sm:left-6',
  },
  {
    id: 'chn-air',
    origin: 'China',
    service: 'Air',
    routeLabel: 'CHINA → SJ',
    modeLabel: 'Aéreo',
    price: `$${rates.chinaAir} / lb`,
    eta: '7–12 días hábiles',
    iconBg: 'bg-[#FF5062]',
    iconColor: 'text-white',
    strokeColor: '#FF5062',
    pathD: 'M 115 340 L 250 235',
    posClass: 'bottom-24 left-4 sm:bottom-24 sm:left-6',
  },
  {
    id: 'mia-sea',
    origin: 'USA',
    service: 'Sea',
    routeLabel: 'MIAMI → SJ',
    modeLabel: 'Marítimo',
    price: `$${rates.usaSea} / ft³`,
    eta: '12–18 días hábiles',
    iconBg: 'bg-[#0F4763]',
    iconColor: 'text-white',
    strokeColor: '#0F4763',
    pathD: 'M 385 375 L 250 235',
    posClass: 'bottom-20 right-5 sm:bottom-20 sm:right-8',
  },
];

export default function DynamicOrbitalHub({
  onSelectRoute,
}: {
  onSelectRoute?: (origin: HubOriginKey, service: 'Air' | 'Sea') => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [activeId, setActiveId] = useState<string>('mia-air');
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const activeRoute = HUB_ROUTES.find(r => r.id === activeId) || HUB_ROUTES[0];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 8 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
      }}
      className="relative w-full max-w-[520px] mx-auto rounded-[2rem] bg-gradient-to-b from-white via-[#F9FBFD] to-[#F2F6FA] border border-slate-200/90 shadow-[0_24px_65px_-20px_rgba(15,71,99,0.16)] overflow-hidden transition-transform duration-200 ease-out will-change-transform"
    >
      <style jsx>{`
        @keyframes jrsDashFlow {
          to {
            stroke-dashoffset: -24;
          }
        }
        @keyframes jrsOrbSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .jrs-dash-flow {
          animation: jrsDashFlow 1.4s linear infinite;
        }
        .jrs-orb-spin {
          transform-origin: 250px 235px;
          animation: jrsOrbSpin 48s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .jrs-dash-flow,
          .jrs-orb-spin {
            animation: none;
          }
        }
      `}</style>

      {/* Área orbital interactiva */}
      <div className="relative w-full h-[430px] sm:h-[470px] select-none">
        {/* SVG de órbitas y trayectorias animadas */}
        <svg
          viewBox="0 0 500 470"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Anillos concéntricos sutiles */}
          <g className="jrs-orb-spin">
            <circle
              cx="250"
              cy="235"
              r="188"
              fill="none"
              stroke="rgba(255,80,98,0.16)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
            <circle
              cx="250"
              cy="235"
              r="134"
              fill="none"
              stroke="rgba(255,204,90,0.28)"
              strokeWidth="1.2"
              strokeDasharray="4 6"
            />
          </g>
          <circle
            cx="250"
            cy="235"
            r="86"
            fill="none"
            stroke="rgba(15,71,99,0.12)"
            strokeWidth="1"
          />

          {/* Rutas punteadas con paquetes/destellos viajando hacia el centro */}
          {HUB_ROUTES.map(route => {
            const isActive = route.id === activeId;
            return (
              <g key={route.id}>
                <path
                  d={route.pathD}
                  fill="none"
                  stroke={route.strokeColor}
                  strokeOpacity={isActive ? 0.65 : 0.22}
                  strokeWidth={isActive ? 2.2 : 1.4}
                  strokeDasharray="6 6"
                  className={isActive ? 'jrs-dash-flow' : ''}
                />
                <circle r={isActive ? 5 : 3.2} fill={route.strokeColor}>
                  <animateMotion
                    dur={isActive ? '2.1s' : '3.6s'}
                    repeatCount="indefinite"
                    path={route.pathD}
                  />
                </circle>
              </g>
            );
          })}
        </svg>

        {/* Disco central con Logo Oficial JRS Cargo + ondas de pulso */}
        <div className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
          <span className="absolute w-32 h-32 rounded-full bg-[#0F4763]/10 animate-ping" style={{ animationDuration: '3.2s' }} />
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white border border-slate-200/80 shadow-[0_14px_40px_rgba(15,71,99,0.14)] flex items-center justify-center p-4 transition-transform duration-300 hover:scale-105">
            <Image
              src="/logo.png"
              alt="JRS Cargo"
              width={110}
              height={46}
              className="w-full h-auto object-contain"
              priority
            />
          </div>
        </div>

        {/* 4 Tarjetas de rutas interactivas */}
        {HUB_ROUTES.map(route => {
          const isActive = route.id === activeId;
          return (
            <button
              key={route.id}
              type="button"
              onMouseEnter={() => setActiveId(route.id)}
              onClick={() => setActiveId(route.id)}
              className={`absolute ${route.posClass} text-left rounded-2xl bg-white px-3 py-2.5 sm:px-3.5 sm:py-3 border transition-all duration-200 cursor-pointer flex items-center gap-2.5 ${
                isActive
                  ? 'border-[#0F4763] shadow-[0_14px_32px_rgba(15,71,99,0.18)] scale-[1.04] z-20'
                  : 'border-slate-200/90 shadow-[0_8px_22px_rgba(15,23,42,0.06)] hover:border-slate-300 z-10'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl ${route.iconBg} ${route.iconColor} flex items-center justify-center shrink-0 shadow-sm`}
              >
                {route.service === 'Sea' ? <Ship size={16} /> : <Plane size={16} />}
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold tracking-wider text-slate-400 uppercase leading-none">
                  {route.routeLabel}
                </span>
                <span className="block text-xs sm:text-sm font-extrabold text-[#0F4763] mt-1 leading-none">
                  {route.modeLabel}
                </span>
              </div>
            </button>
          );
        })}

        {/* Barra inferior interactiva con la info real de la ruta activa */}
        <div className="absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 px-4 py-2.5 shadow-sm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-[#0F4763] truncate">
                {activeRoute.routeLabel} · {activeRoute.modeLabel}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FF5062]/10 text-[#FF5062] text-[11px] font-extrabold tabular-nums">
                {activeRoute.price}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <Clock size={11} className="text-slate-400 shrink-0" />
              <span>{activeRoute.eta}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectRoute?.(activeRoute.origin, activeRoute.service)}
            className="h-8 px-3 rounded-lg bg-[#0F4763] hover:bg-[#14597B] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
          >
            <span>Cotizar</span>
            <ArrowRight size={12} className="text-[#FFCC5A]" />
          </button>
        </div>
      </div>
    </div>
  );
}
