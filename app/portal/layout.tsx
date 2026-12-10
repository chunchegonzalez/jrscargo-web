import type { Metadata, Viewport } from 'next';
import PortalLayoutClient from './PortalLayoutClient';

export const viewport: Viewport = {
  themeColor: '#0B2737',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'Portal de Clientes | JRS CARGO Costa Rica',
  description:
    'Ingresá a tu casillero JRS CARGO para ver tus paquetes, hacer prealertas, rastrear envíos y consultar tus direcciones en Miami, Madrid y China.',
  manifest: '/manifest-portal.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'JRS Cargo',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/favicon-jrs.svg', type: 'image/svg+xml' },
      { url: '/portal-icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/portal-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon-jrs.svg',
    apple: [{ url: '/portal-apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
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
