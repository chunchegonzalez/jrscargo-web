import { useEffect, useState } from 'react';

// Vigencia de la Edición Navideña: hasta el 30 de diciembre de 2026 a las 23:59:59 hora Costa Rica (UTC-6)
export const CHRISTMAS_END_ISO = '2026-12-30T23:59:59-06:00';

export function isChristmasSeason(nowMs: number = Date.now()): boolean {
  const endMs = Date.parse(CHRISTMAS_END_ISO);
  if (Number.isNaN(endMs)) return false;
  return nowMs <= endMs;
}

/**
 * Hook seguro para hidratación SSR/CSR que activa la edición navideña
 * automáticamente hasta el 30 de diciembre de 2026 (hora Costa Rica).
 */
export function useChristmasSeason(): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(isChristmasSeason());
  }, []);

  return active;
}
