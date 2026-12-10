import { ImageResponse } from 'next/og';
import { getJrsLogoDataUri } from '@/lib/og-logo';

export const runtime = 'nodejs';
export const alt = 'JRS CARGO Costa Rica — Tu casillero internacional';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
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
          background: 'linear-gradient(135deg, #05131E 0%, #0B2737 52%, #134865 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
          position: 'relative',
          padding: '54px 64px',
        }}
      >
        {/* Barra tricolor superior */}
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
          <div style={{ width: '55%', height: '100%', background: '#12435E' }} />
          <div style={{ width: '27%', height: '100%', background: '#FACC15' }} />
          <div style={{ width: '18%', height: '100%', background: '#EF4444' }} />
        </div>

        {/* Orbes ambientales */}
        <div
          style={{
            position: 'absolute',
            top: -120,
            right: -100,
            width: 440,
            height: 440,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(250,204,21,0.22) 0%, rgba(250,204,21,0) 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -140,
            left: -80,
            width: 420,
            height: 420,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(56,189,248,0) 70%)',
          }}
        />

        {/* Top row: Logo badge + Pill */}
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
              alignItems: 'center',
              gap: 10,
              padding: '10px 22px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              fontSize: 20,
              fontWeight: 700,
              color: '#FDE047',
            }}
          >
            <span>MIAMI · MADRID · CHINA → COSTA RICA</span>
          </div>
        </div>

        {/* Center content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 66, fontWeight: 900, lineHeight: 1.04, letterSpacing: '-1.5px' }}>
            Tu casillero internacional
          </div>
          <div style={{ fontSize: 30, color: '#CBD5E1', lineHeight: 1.35 }}>
            Comprá en USA, España y China con tracking en vivo y entregas rápidas en Costa Rica.
          </div>
        </div>

        {/* Bottom glass rate pills + domain */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
          <div style={{ display: 'flex', gap: 14 }}>
            {[
              { label: 'Miami Aéreo', price: '$7/lb' },
              { label: 'Miami Marítimo', price: '$30/ft³' },
              { label: 'España', price: '$15/lb' },
              { label: 'China', price: '$17/lb' },
            ].map(r => (
              <div
                key={r.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '12px 20px',
                  borderRadius: 18,
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(255,255,255,0.18)',
                }}
              >
                <span style={{ fontSize: 16, color: '#94A3B8', fontWeight: 600 }}>{r.label}</span>
                <span style={{ fontSize: 26, color: '#FACC15', fontWeight: 900, marginTop: 2 }}>{r.price}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              fontSize: 22,
              fontWeight: 800,
              color: '#FFFFFF',
              padding: '12px 22px',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.15)',
            }}
          >
            jrscargocr.com
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
