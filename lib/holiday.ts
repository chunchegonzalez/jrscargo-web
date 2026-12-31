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

// Experiencia de Año Nuevo 2027: activa hasta el 2 de enero de 2027 inclusive (se desactiva el 3 ene 2027 00:00 hora Costa Rica, UTC-6)
export const NEW_YEAR_2027_END_ISO = '2027-01-03T00:00:00-06:00';

export function isNewYear2027Season(nowMs: number = Date.now()): boolean {
  const endMs = Date.parse(NEW_YEAR_2027_END_ISO);
  if (Number.isNaN(endMs)) return false;
  return nowMs < endMs;
}
