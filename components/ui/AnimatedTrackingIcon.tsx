'use client';

import React from 'react';
import {
  CheckCircle2,
  MapPin,
  Package,
  Plane,
  Truck,
  Warehouse,
} from 'lucide-react';

interface AnimatedTrackingIconProps {
  iconName?: string;
  statusText?: string;
  isActive?: boolean;
  size?: number;
}

function AnimatedWarehouseSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Estructura de bodega (idéntica a Lucide Warehouse) */}
      <path d="M22 8.35V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.35A2 2 0 0 1 3.26 6.5l8-3.2a2 2 0 0 1 1.48 0l8 3.2A2 2 0 0 1 22 8.35Z" />
      {/* Marco de la puerta */}
      <path d="M6 22V11a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v11" />

      {/* Paquetes entrando por la puerta abierta */}
      <g className="jrs-wh-pkg-1">
        <rect x="9" y="16.2" width="4.4" height="4.4" rx="0.8" fill="#FACC15" stroke="none" />
        <path d="M11.2 16.2v4.4" stroke="#0B2737" strokeWidth="0.9" />
      </g>
      <g className="jrs-wh-pkg-2">
        <rect x="11.5" y="13.8" width="3.8" height="3.8" rx="0.7" fill="#FF4F64" stroke="none" />
      </g>

      {/* Cortina metálica que se enrolla hacia arriba */}
      <g className="jrs-wh-door">
        <line x1="6.5" y1="13.5" x2="17.5" y2="13.5" />
        <line x1="6.5" y1="16.8" x2="17.5" y2="16.8" />
        <line x1="6.5" y1="20" x2="17.5" y2="20" />
      </g>
    </svg>
  );
}

function AnimatedOpeningPackageSvg({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Destello dorado saliendo al abrir la caja */}
      <g className="jrs-box-glow">
        <circle cx="12" cy="8.2" r="2.1" fill="#FACC15" stroke="none" />
        <path d="M12 4.2v1.6M9.2 6l1 1M14.8 6l-1 1" stroke="#FACC15" strokeWidth="1.4" />
      </g>

      {/* Solapa superior izquierda que se abre */}
      <path
        d="M3.5 9.8 L12 5.4 L12 13.8 L3.5 9.8 Z"
        className="jrs-box-flap-left"
      />

      {/* Solapa superior derecha que se abre */}
      <path
        d="M20.5 9.8 L12 5.4 L12 13.8 L20.5 9.8 Z"
        className="jrs-box-flap-right"
      />

      {/* Cuerpo inferior de la caja */}
      <path d="M3.5 9.8 V17.4 L12 21.6 L20.5 17.4 V9.8" />
      <path d="M12 13.8 V21.6" />
    </svg>
  );
}

export default function AnimatedTrackingIcon({
  iconName,
  statusText,
  isActive = false,
  size = 18,
}: AnimatedTrackingIconProps) {
  const s = (statusText || '').toLowerCase();
  const motionSize = isActive ? Math.max(11, Math.round(size * 0.78)) : size;

  const wrapMotion = (node: React.ReactNode) => (
    <span className="inline-flex items-center justify-center w-full h-full rounded-full overflow-hidden">
      {node}
    </span>
  );

  // 1. Entregado final (estático y nítido)
  if (s.includes('entregad') && !s.includes('por entregar')) {
    return <CheckCircle2 size={size} />;
  }

  // 2. Disponible / Listo en Bodega Central CR
  if (
    s.includes('bodega central') ||
    s.includes('por entregar') ||
    s.includes('bodega costa rica') ||
    s.includes('disponible')
  ) {
    return (
      <MapPin
        size={size}
        className={isActive ? 'jrs-track-pulse' : undefined}
      />
    );
  }

  // 3. Paquete nacionalizado — En tránsito a Bodega JRS / reparto terrestre (Camión rodando)
  if (
    (s.includes('nacionalizado') &&
      (s.includes('tránsito') || s.includes('transito') || s.includes('bodega') || s.includes('camino'))) ||
    s.includes('bodega jrs') ||
    s.includes('en ruta') ||
    s.includes('reparto')
  ) {
    return isActive
      ? wrapMotion(<Truck size={motionSize} className="jrs-track-truck" />)
      : <Truck size={size} />;
  }

  // 4. Aduanas / Nacionalización (caja abriéndose para revisión)
  if (s.includes('aduana') || s.includes('nacionalizado')) {
    return isActive ? (
      <AnimatedOpeningPackageSvg size={size} />
    ) : (
      <Package size={size} />
    );
  }

  // 5. En tránsito hacia Costa Rica / Vuelo aéreo (Avión volando)
  if (
    s.includes('tránsito') ||
    s.includes('transito') ||
    s.includes('vuelo') ||
    s.includes('camino')
  ) {
    return isActive
      ? wrapMotion(<Plane size={motionSize} className="jrs-track-plane" />)
      : <Plane size={size} />;
  }

  // 6. Recibido / En Bodega origen (puerta enrollable abriéndose + paquetes entrando)
  if (s.includes('bodega') || s.includes('warehouse') || s.includes('recibido')) {
    return isActive ? (
      <AnimatedWarehouseSvg size={size} />
    ) : (
      <Warehouse size={size} />
    );
  }

  // Fallback por nombre de ícono del API
  switch (iconName) {
    case 'plane':
      return isActive
        ? wrapMotion(<Plane size={motionSize} className="jrs-track-plane" />)
        : <Plane size={size} />;
    case 'truck':
      return isActive
        ? wrapMotion(<Truck size={motionSize} className="jrs-track-truck" />)
        : <Truck size={size} />;
    case 'warehouse':
      return isActive ? (
        <AnimatedWarehouseSvg size={size} />
      ) : (
        <Warehouse size={size} />
      );
    case 'circle':
      return <CheckCircle2 size={size} />;
    case 'package':
    default:
      return isActive ? (
        <AnimatedOpeningPackageSvg size={size} />
      ) : (
        <Package size={size} />
      );
  }
}
