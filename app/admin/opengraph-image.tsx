import { ImageResponse } from 'next/og';
import { getJrsLogoDataUri } from '@/lib/og-logo';

export const runtime = 'nodejs';
export const alt = 'Panel Administrativo | JRS CARGO';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function AdminOpenGraphImage() {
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
          background: 'linear-gradient(135deg, #040E17 0%, #0B2737 60%, #10354A 100%)',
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
            top: -120,
            right: -100,
            width: 420,
            height: 420,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(250,204,21,0.18) 0%, rgba(250,204,21,0) 70%)',
          }}
        />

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
              background: 'rgba(239,68,68,0.18)',
              border: '1px solid rgba(239,68,68,0.45)',
              color: '#FCA5A5',
              fontSize: 19,
              fontWeight: 800,
              letterSpacing: '2px',
            }}
          >
            ACCESO INTERNO · ADMIN
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 64, fontWeight: 900, lineHeight: 1.05, letterSpacing: '-1.5px' }}>
            Panel Administrativo
          </div>
          <div style={{ fontSize: 29, color: '#CBD5E1', lineHeight: 1.35 }}>
            Gestión integral de bodega, facturación, inventario Costa Rica y cuentas por cobrar.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 14 }}>
            {['Bodega & Inventario', 'Facturación', 'Contabilidad'].map(item => (
              <div
                key={item}
                style={{
                  display: 'flex',
                  padding: '12px 22px',
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  fontSize: 19,
                  fontWeight: 700,
                  color: '#E2E8F0',
                }}
              >
                {item}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', fontSize: 20, fontWeight: 700, color: '#94A3B8' }}>
            jrscargocr.com/admin
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
