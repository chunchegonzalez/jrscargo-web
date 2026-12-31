'use client';

import React, { useState } from 'react';
import { Plane, Ship, ArrowRight, Clock, MapPin } from 'lucide-react';
import { rates } from '@/data/rates';

export type RouteOriginKey = 'USA' | 'Spain' | 'China';

interface RouteNode {
  id: RouteOriginKey;
  city: string;
  country: string;
  x: number;
  y: number;
  airPrice: string;
  seaPrice?: string;
  eta: string;
  highlight: string;
  pathD: string;
}

const CR_NODE = { x: 256, y: 248, label: 'Costa Rica · Heredia' };

const ROUTES: RouteNode[] = [
  {
    id: 'USA',
    city: 'Miami',
    country: 'Estados Unidos',
    x: 268,
    y: 196,
    airPrice: `$${rates.usaAir} / lb`,
    seaPrice: `$${rates.usaSea} / ft³`,
    eta: '3–5 días hábiles (Aéreo)',
    highlight: 'Vuelos frecuentes y salidas marítimas consolidadas cada semana.',
    pathD: 'M 268 196 Q 290 220 256 248',
  },
  {
    id: 'Spain',
    city: 'Madrid',
    country: 'España · Europa',
    x: 470,
    y: 152,
    airPrice: `$${rates.spainAir} / lb`,
    eta: '5–8 días hábiles',
    highlight: 'Compra en Zara, El Corte Inglés, Mango y tiendas europeas directo a CR.',
    pathD: 'M 470 152 Q 368 168 256 248',
  },
  {
    id: 'China',
    city: 'China Hub',
    country: 'Asia · China',
    x: 785,
    y: 184,
    airPrice: `$${rates.chinaAir} / lb`,
    eta: '7–12 días hábiles',
    highlight: 'Requiere validación previa con agente JRS Cargo antes de despachar.',
    pathD: 'M 785 184 Q 520 82 256 248',
  },
];

export default function GlobalRoutesMap({
  onSelectRoute,
}: {
  onSelectRoute?: (origin: RouteOriginKey, service: 'Air' | 'Sea') => void;
}) {
  const [activeId, setActiveId] = useState<RouteOriginKey>('USA');
  const activeRoute = ROUTES.find(r => r.id === activeId) || ROUTES[0];

  return (
    <div className="rounded-3xl bg-[#0A2D40]/75 backdrop-blur-xl border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.35)] overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Mapa interactivo (8 cols) */}
        <div className="lg:col-span-8 p-5 sm:p-8 relative border-b lg:border-b-0 lg:border-r border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#FFCC5A]">
                Red Logística Global
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                Rutas directas hacia Costa Rica
              </h3>
            </div>
            <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white/[0.06] border border-white/10">
              {ROUTES.map(r => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveId(r.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeId === r.id
                      ? 'bg-[#FFCC5A] text-[#0F4763] shadow-sm'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {r.city}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full aspect-[16/8.5] rounded-2xl bg-[#061C29]/90 border border-white/10 overflow-hidden">
            <svg viewBox="0 0 1000 480" className="w-full h-full" role="img" aria-label="Mapa mundial de rutas JRS Cargo hacia Costa Rica">
              <defs>
                <radialGradient id="mapGlowCR" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFCC5A" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FFCC5A" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="routeActiveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FF5062" />
                  <stop offset="100%" stopColor="#FFCC5A" />
                </linearGradient>
              </defs>

              {/* Retícula sutil de coordenadas */}
              {[96, 192, 288, 384].map(y => (
                <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
              ))}
              {[166, 333, 500, 666, 833].map(x => (
                <line key={x} x1={x} y1="0" x2={x} y2="480" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
              ))}

              {/* Siluetas estilizadas de continentes (limpias y precisas) */}
              <g fill="#0F4763" fillOpacity="0.62" stroke="rgba(255,255,255,0.14)" strokeWidth="1">
                {/* Norteamérica y Centroamérica */}
                <path d="M 85 92 L 245 72 L 322 108 L 298 172 L 274 202 L 252 216 L 266 254 L 246 252 L 214 218 L 166 196 L 118 156 Z" />
                {/* Sudamérica */}
                <path d="M 274 260 L 346 272 L 378 326 L 340 416 L 300 444 L 284 374 L 264 306 Z" />
                {/* Europa */}
                <path d="M 442 158 L 468 112 L 542 96 L 586 122 L 564 162 L 512 168 L 468 164 Z" />
                {/* África */}
                <path d="M 454 178 L 548 176 L 598 232 L 574 342 L 522 396 L 484 328 L 444 246 Z" />
                {/* Asia */}
                <path d="M 588 104 L 784 94 L 882 146 L 844 224 L 764 252 L 688 238 L 622 212 L 584 166 Z" />
                {/* Oceanía */}
                <path d="M 784 322 L 876 318 L 902 376 L 836 404 L 778 372 Z" />
              </g>

              {/* Rutas curvas animadas */}
              {ROUTES.map(route => {
                const isSelected = route.id === activeId;
                return (
                  <g key={route.id}>
                    <path
                      d={route.pathD}
                      fill="none"
                      stroke={isSelected ? 'url(#routeActiveGrad)' : 'rgba(255,255,255,0.2)'}
                      strokeWidth={isSelected ? 3 : 1.5}
                      strokeDasharray={isSelected ? '6 5' : '4 6'}
                    />
                    {isSelected && (
                      <circle r="5" fill="#FFCC5A">
                        <animateMotion dur="2.4s" repeatCount="indefinite" path={route.pathD} />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Nodo destino Costa Rica */}
              <circle cx={CR_NODE.x} cy={CR_NODE.y} r="28" fill="url(#mapGlowCR)" />
              <circle cx={CR_NODE.x} cy={CR_NODE.y} r="7" fill="#FFCC5A" stroke="#061C29" strokeWidth="2.5" />
              <text
                x={CR_NODE.x - 10}
                y={CR_NODE.y + 24}
                textAnchor="middle"
                fill="#FFCC5A"
                fontSize="12"
                fontWeight="800"
              >
                Costa Rica
              </text>

              {/* Nodos clicables de origen */}
              {ROUTES.map(route => {
                const isSelected = route.id === activeId;
                return (
                  <g
                    key={route.id}
                    onClick={() => setActiveId(route.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={route.x}
                      cy={route.y}
                      r={isSelected ? 14 : 10}
                      fill={isSelected ? 'rgba(255,80,98,0.28)' : 'rgba(255,255,255,0.08)'}
                    />
                    <circle
                      cx={route.x}
                      cy={route.y}
                      r={isSelected ? 6.5 : 5}
                      fill={isSelected ? '#FF5062' : '#FFFFFF'}
                      stroke="#061C29"
                      strokeWidth="2"
                    />
                    <text
                      x={route.x}
                      y={route.y - 14}
                      textAnchor="middle"
                      fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                      fontSize="12"
                      fontWeight={isSelected ? '800' : '600'}
                    >
                      {route.city}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Panel de detalle de la ruta seleccionada (4 cols) */}
        <div className="lg:col-span-4 p-5 sm:p-8 flex flex-col justify-between gap-6 bg-white/[0.03]">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5062]/20 border border-[#FF5062]/40 text-xs font-bold text-white">
                <MapPin size={12} className="text-[#FFCC5A]" />
                <span>{activeRoute.country}</span>
              </span>
              <span className="text-xs font-semibold text-white/60">→ SJO / Heredia</span>
            </div>

            <div>
              <h4 className="text-2xl font-black text-white">
                {activeRoute.city} → Costa Rica
              </h4>
              <p className="text-xs sm:text-sm text-white/80 mt-2 leading-relaxed">
                {activeRoute.highlight}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Plane size={16} className="text-[#FFCC5A]" />
                  <span className="text-xs font-bold text-white">Tarifa Aérea</span>
                </div>
                <span className="text-base font-black text-[#FFCC5A] tabular-nums">
                  {activeRoute.airPrice}
                </span>
              </div>

              {activeRoute.seaPrice && (
                <div className="p-3.5 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Ship size={16} className="text-[#FF5062]" />
                    <span className="text-xs font-bold text-white">Tarifa Marítima</span>
                  </div>
                  <span className="text-base font-black text-white tabular-nums">
                    {activeRoute.seaPrice}
                  </span>
                </div>
              )}

              <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Clock size={15} className="text-white/70" />
                  <span className="text-xs font-medium text-white/80">Tiempo estimado</span>
                </div>
                <span className="text-xs font-bold text-white">{activeRoute.eta}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onSelectRoute?.(activeRoute.id, 'Air')}
              className="w-full h-11 rounded-xl bg-[#FFCC5A] hover:bg-[#ffd675] text-[#0F4763] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
            >
              <span>Cotizar ruta {activeRoute.city}</span>
              <ArrowRight size={14} />
            </button>
            {activeRoute.seaPrice && (
              <button
                type="button"
                onClick={() => onSelectRoute?.('USA', 'Sea')}
                className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Ship size={13} className="text-[#FF5062]" />
                <span>Cotizar Marítimo desde Miami</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
