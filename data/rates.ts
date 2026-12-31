// Cambio programado de tarifas: 1 de enero de 2027 a las 00:00 hora Costa Rica (UTC-6)
export const RATES_2027_EFFECTIVE_ISO = '2027-01-01T00:00:00-06:00';

export function isRates2027Active(nowMs: number = Date.now()): boolean {
  const startMs = Date.parse(RATES_2027_EFFECTIVE_ISO);
  if (Number.isNaN(startMs)) return false;
  return nowMs >= startMs;
}

export interface ActiveRatesConfig {
  usaAir: number;
  usaSea: number;
  spainAir: number;
  chinaAir: number;
  usaAirIncludesVat: boolean;
  usaSeaIncludesVat: boolean;
  spainAirIncludesVat: boolean;
  chinaAirIncludesVat: boolean;
}

export function getActiveRates(nowMs: number = Date.now()): ActiveRatesConfig {
  const is2027 = isRates2027Active(nowMs);
  return {
    usaAir: is2027 ? 8 : 7, // USD/lb
    usaSea: 30, // USD/ft³
    spainAir: 15, // USD/lb
    chinaAir: 17, // USD/lb
    usaAirIncludesVat: is2027,
    usaSeaIncludesVat: is2027,
    spainAirIncludesVat: false,
    chinaAirIncludesVat: false,
  };
}

export const rates = {
  usaAir: 7, // USD/lb (base previa al 1 ene 2027)
  usaSea: 30, // USD/ft³
  spainAir: 15, // USD/lb
  chinaAir: 17, // USD/lb
};

export const WHATSAPP_NUMBER = '50672601238';
export const EMAIL = 'info@jrscargocr.com';
export const INSTAGRAM_URL = 'https://www.instagram.com/jrscargocr/';
export const PORTAL_REGISTER_URL = 'https://worldboxcr.com/jrscargo/register';
export const PORTAL_LOGIN_URL = 'https://worldboxcr.com/jrscargo/login';
export const MAPS_URL = 'https://maps.google.com';

export const RATES = {
  USA_AIR: { label: 'Aéreo USA', origin: 'Estados Unidos', price: rates.usaAir },
  USA_SEA: { label: 'Marítimo USA', origin: 'Estados Unidos', price: rates.usaSea },
  SPAIN_AIR: { label: 'Aéreo España', origin: 'España', price: rates.spainAir },
  CHINA_AIR: { label: 'Aéreo China', origin: 'China', price: rates.chinaAir },
};

export function kgToLb(kg: number): number {
  return kg * 2.20462;
}

export function cmToCubicFeet(l: number, w: number, h: number): number {
  return (l * w * h) / 28316.8;
}

export function calculateWeightCost(rateKey: 'USA_AIR' | 'SPAIN_AIR' | 'CHINA_AIR', lb: number): number {
  return lb * RATES[rateKey].price;
}

export function calculateSeaCost(ft3: number): number {
  return ft3 * RATES.USA_SEA.price;
}
