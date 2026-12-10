import type { Metadata } from 'next';
import PortalLayoutClient from './PortalLayoutClient';

export const metadata: Metadata = {
  title: 'Portal de Clientes | JRS CARGO Costa Rica',
  description:
    'Ingresá a tu casillero JRS CARGO para ver tus paquetes, hacer prealertas, rastrear envíos y consultar tus direcciones en Miami, Madrid y China.',
  openGraph: {
    title: 'Portal de Clientes | JRS CARGO Costa Rica',
    description:
      'Ingresá a tu casillero JRS CARGO para ver tus paquetes, hacer prealertas, rastrear envíos y consultar tus direcciones en Miami, Madrid y China.',
    url: 'https://www.jrscargocr.com/portal',
    siteName: 'Portal JRS CARGO CR',
    locale: 'es_CR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Portal de Clientes | JRS CARGO Costa Rica',
    description:
      'Ingresá a tu casillero JRS CARGO para ver tus paquetes, hacer prealertas, rastrear envíos y consultar tus direcciones en Miami, Madrid y China.',
  },
  alternates: {
    canonical: 'https://www.jrscargocr.com/portal',
  },
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <PortalLayoutClient>{children}</PortalLayoutClient>;
}
