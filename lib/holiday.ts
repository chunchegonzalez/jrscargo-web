import { useState } from 'react';

// Edición Navideña desactivada manualmente el 28 de diciembre de 2026
export const CHRISTMAS_ENABLED = false;
export const CHRISTMAS_END_ISO = '2026-12-28T00:00:00-06:00';

export function isChristmasSeason(nowMs: number = Date.now()): boolean {
  if (!CHRISTMAS_ENABLED) return false;
  const endMs = Date.parse(CHRISTMAS_END_ISO);
  if (Number.isNaN(endMs)) return false;
  return nowMs <= endMs;
}

/**
 * Hook seguro para hidratación SSR/CSR para la edición navideña.
 */
export function useChristmasSeason(): boolean {
  const [active] = useState(false);
  return active;
}
