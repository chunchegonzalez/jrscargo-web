import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'JRS Cargo · Web 3D Casillero (Pruebas)',
  description: 'Entorno de pruebas de la nueva experiencia Web 3D de casillero internacional de JRS Cargo Costa Rica.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function PruebaWebLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
