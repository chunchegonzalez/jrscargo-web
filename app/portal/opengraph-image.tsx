import { ImageResponse } from 'next/og';
import { getJrsLogoDataUri } from '@/lib/og-logo';

export const runtime = 'nodejs';
export const alt = 'Portal de Clientes | JRS CARGO Costa Rica';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function PortalOpenGraphImage() {
  const logoSrc = getJrsLogoDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #061621 0%, #0B2737 55%, #12435E 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
          position: 'relative',
          padding: '54px 64px',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            display: 'flex',
          }}
        >
          <div style={{ width: '55%', height: '100%', background: '#0B2737' }} />
          <div style={{ width: '27%', height: '100%', background: '#FACC15' }} />
          <div style={{ width: '18%', height: '100%', background: '#EF4444' }} />
        </div>

        <div
          style={{
            position: 'absolute',
            top: -110,
            right: -90,
            width: 420,
            height: 420,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(56,189,248,0.24) 0%, rgba(56,189,248,0) 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -130,
            left: -80,
            width: 420,
            height: 420,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(250,204,21,0.2) 0%, rgba(250,204,21,0) 70%)',
          }}
        />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#FFFFFF',
              padding: '14px 26px',
              borderRadius: 22,
              boxShadow: '0 14px 36px rgba(0,0,0,0.35)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoSrc} alt="JRS CARGO" width={150} height={68} style={{ objectFit: 'contain' }} />
          </div>

          <div
            style={{
              display: 'flex',
              padding: '10px 24px',
              borderRadius: 999,
              background: 'rgba(250,204,21,0.18)',
              border: '1px solid rgba(250,204,21,0.45)',
              color: '#FDE047',
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '2px',
            }}
          >
            PORTAL DE CLIENTES
          </div>
        </div>

        {/* Main copy */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-1.5px' }}>
            Gestioná tus paquetes en vivo
          </div>
          <div style={{ fontSize: 29, color: '#CBD5E1', lineHeight: 1.35 }}>
            Ingresá a tu casillero JRS CARGO para rastrear envíos, crear prealertas y revisar tus facturas.
          </div>
        </div>

        {/* Glass Feature Cards */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', gap: 14 }}>
            {['Mis Paquetes', 'Rastreo en Vivo', 'Prealertas', 'Estado de Cuenta'].map(item => (
              <div
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '14px 22px',
                  borderRadius: 18,
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#F8FAFC',
                }}
              >
                {item}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, color: '#94A3B8' }}>
            jrscargocr.com/portal
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
