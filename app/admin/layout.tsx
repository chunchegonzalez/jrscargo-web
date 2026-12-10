import type { Metadata } from 'next';
import AdminLayoutClient from './AdminLayoutClient';

export const metadata: Metadata = {
  title: 'Panel Administrativo | JRS CARGO',
  description:
    'Acceso exclusivo para el equipo de JRS CARGO. Gestión de bodega, facturación, inventario y cuentas por cobrar.',
  openGraph: {
    title: 'Panel Administrativo | JRS CARGO',
    description:
      'Acceso exclusivo para el equipo de JRS CARGO. Gestión de bodega, facturación, inventario y cuentas por cobrar.',
    url: 'https://www.jrscargocr.com/admin/login',
    siteName: 'JRS CARGO Admin',
    locale: 'es_CR',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Panel Administrativo | JRS CARGO',
    description:
      'Acceso exclusivo para el equipo de JRS CARGO. Gestión de bodega, facturación, inventario y cuentas por cobrar.',
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  icons: {
    icon: [
      { url: '/favicon-jrs.svg', type: 'image/svg+xml' },
      { url: '/portal-icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/favicon-jrs.svg',
    apple: '/portal-apple-touch-icon.png',
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
