export interface SeasonalCampaign {
  id: string;
  name: string;
  badge: string;
  headline: string;
  ctaLabel: string;
  ctaHref: string;
  accentColor: string;
  /** ISO con zona horaria Costa Rica (-06:00) */
  startIso: string;
  endIso: string;
  effect: 'fireworks' | 'sparkle' | 'pulse' | 'none';
}

export const SEASONAL_CAMPAIGNS: SeasonalCampaign[] = [
  {
    id: 'new-year-2027',
    name: 'Año Nuevo 2027',
    badge: '2027',
    headline: 'Feliz Año Nuevo 2027 · Más destinos, vuelos frecuentes y nuevas oportunidades con JRS Cargo.',
    ctaLabel: 'Abrir casillero gratis',
    ctaHref: '/portal/registro',
    accentColor: '#FFCC5A',
    startIso: '2026-12-31T00:00:00-06:00',
    endIso: '2027-01-05T00:00:00-06:00',
    effect: 'fireworks',
  },
  {
    id: 'valentines-2027',
    name: 'San Valentín',
    badge: 'Temporada',
    headline: 'Adelanta tus compras de San Valentín en USA y España con entregas aéreas de 3 a 5 días.',
    ctaLabel: 'Cotizar envío',
    ctaHref: '#cotizador',
    accentColor: '#FF5062',
    startIso: '2027-01-25T00:00:00-06:00',
    endIso: '2027-02-14T23:59:59-06:00',
    effect: 'sparkle',
  },
  {
    id: 'prime-day-2027',
    name: 'Prime Day',
    badge: 'Prime Day',
    headline: 'Aprovecha las ofertas de Amazon Prime Day con tu casillero gratuito en Miami.',
    ctaLabel: 'Crear casillero',
    ctaHref: '/portal/registro',
    accentColor: '#FFCC5A',
    startIso: '2027-07-08T00:00:00-06:00',
    endIso: '2027-07-18T23:59:59-06:00',
    effect: 'pulse',
  },
  {
    id: 'black-friday-2027',
    name: 'Black Friday & Cyber Monday',
    badge: 'Black Friday',
    headline: 'Prepárate para Black Friday: prealerta tus paquetes y consolida envíos sin complicaciones.',
    ctaLabel: 'Ir al portal',
    ctaHref: '/portal/login',
    accentColor: '#FF5062',
    startIso: '2027-11-18T00:00:00-06:00',
    endIso: '2027-12-03T23:59:59-06:00',
    effect: 'pulse',
  },
];

export function getActiveSeasonalCampaign(nowMs: number = Date.now()): SeasonalCampaign | null {
  for (let i = 0; i < SEASONAL_CAMPAIGNS.length; i++) {
    const c = SEASONAL_CAMPAIGNS[i];
    const start = Date.parse(c.startIso);
    const end = Date.parse(c.endIso);
    if (!Number.isNaN(start) && !Number.isNaN(end) && nowMs >= start && nowMs < end) {
      return c;
    }
  }
  return null;
}
