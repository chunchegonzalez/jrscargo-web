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

export default function AnimatedTrackingIcon({
  iconName,
  statusText,
  isActive = false,
  size = 18,
}: AnimatedTrackingIconProps) {
  const s = (statusText || '').toLowerCase();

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
    return (
      <Truck
        size={size}
        className={isActive ? 'jrs-track-truck' : undefined}
      />
    );
  }

  // 4. Aduanas / Nacionalización
  if (s.includes('aduana') || s.includes('nacionalizado')) {
    return (
      <Package
        size={size}
        className={isActive ? 'jrs-track-pulse' : undefined}
      />
    );
  }

  // 5. En tránsito hacia Costa Rica / Vuelo aéreo (Avión volando)
  if (
    s.includes('tránsito') ||
    s.includes('transito') ||
    s.includes('vuelo') ||
    s.includes('camino')
  ) {
    return (
      <Plane
        size={size}
        className={isActive ? 'jrs-track-plane' : undefined}
      />
    );
  }

  // 6. Recibido / En Bodega origen
  if (s.includes('bodega') || s.includes('warehouse') || s.includes('recibido')) {
    return (
      <Warehouse
        size={size}
        className={isActive ? 'jrs-track-pulse' : undefined}
      />
    );
  }

  // Fallback por nombre de ícono del API
  switch (iconName) {
    case 'plane':
      return <Plane size={size} className={isActive ? 'jrs-track-plane' : undefined} />;
    case 'truck':
      return <Truck size={size} className={isActive ? 'jrs-track-truck' : undefined} />;
    case 'warehouse':
      return <Warehouse size={size} className={isActive ? 'jrs-track-pulse' : undefined} />;
    case 'circle':
      return <CheckCircle2 size={size} />;
    case 'package':
    default:
      return <Package size={size} className={isActive ? 'jrs-track-pulse' : undefined} />;
  }
}
