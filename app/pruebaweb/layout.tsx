import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JRS Cargo · Entorno de Pruebas',
  description: 'Entorno privado de pruebas de la página principal de JRS Cargo Costa Rica.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function PruebaWebLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
