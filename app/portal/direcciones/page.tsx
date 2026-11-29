'use client';

import React, { useEffect, useState } from 'react';
import { Copy, Check, MapPin, MessageCircle } from 'lucide-react';

type PortalClient = {
  clientId: string;
  email: string;
  name: string;
  lockerCode: string;
};

export default function PortalDireccionesPage() {
  const [client, setClient] = useState<PortalClient | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    fetch('/api/portal/auth/me', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.authenticated && d.client) setClient(d.client);
      })
      .catch(() => {});
  }, []);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // ignore
    }
  };

  const fullNameWithCode = client
    ? `${client.name} (${client.lockerCode})`
    : 'Tu Nombre (Código JRS)';

  const miamiFields = [
    { key: 'name', label: 'Full Name / Destinatario', value: fullNameWithCode },
    { key: 'addr1', label: 'Address Line 1', value: '8280 NW 64th St' },
    { key: 'city', label: 'City', value: 'Miami' },
    { key: 'state', label: 'State', value: 'Florida (FL)' },
    { key: 'zip', label: 'ZIP Code', value: '33166' },
    { key: 'phone', label: 'Phone', value: '+1 (786) 388-7100' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Mis Direcciones de Casillero</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Usa exactamente estos datos al realizar tus compras en tiendas internacionales.
        </p>
      </div>

      {/* Dirección Oficial Miami */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
        <div className="bg-[#0B2737] text-white px-5 py-4 border-b-4 border-[#F59E0B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MapPin size={18} className="text-[#FACC15]" />
            <div>
              <h2 className="text-sm font-bold">Casillero Miami — Estados Unidos</h2>
              <p className="text-[11px] text-slate-300">Servicio Aéreo y Marítimo hacia Costa Rica</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
            Activa
          </span>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {miamiFields.map(field => (
            <div
              key={field.key}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                  {field.label}
                </p>
                <p className="text-xs sm:text-sm font-mono font-bold text-[#0B2737] truncate mt-0.5">
                  {field.value}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyText(field.key, field.value)}
                className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:border-[#0B2737] text-slate-600 hover:text-[#0B2737] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedKey === field.key ? (
                  <>
                    <Check size={12} className="text-emerald-600" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Madrid y China (sin inventar direcciones) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            title: 'Casillero Madrid — España',
            subtitle: 'Envíos aéreos desde Europa a Costa Rica',
            waText: `Hola JRS Cargo, deseo confirmar la dirección de mi casillero en Madrid para mi código ${client?.lockerCode || ''}.`,
          },
          {
            title: 'Casillero China',
            subtitle: 'Compras y consolidación desde Asia',
            waText: `Hola JRS Cargo, deseo confirmar la dirección de mi casillero en China para mi código ${client?.lockerCode || ''}.`,
          },
        ].map(hub => (
          <div
            key={hub.title}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-2xs"
          >
            <div>
              <h3 className="text-sm font-bold text-[#0B2737]">{hub.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{hub.subtitle}</p>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200/80">
              Para compras hacia esta bodega, solicita a nuestro equipo la etiqueta exacta actualizada para tu casillero{' '}
              <strong className="font-mono text-[#0B2737]">{client?.lockerCode || 'JRS'}</strong>.
            </p>
            <a
              href={`https://wa.me/50672601238?text=${encodeURIComponent(hub.waText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold transition-colors"
            >
              <MessageCircle size={14} className="text-[#FACC15]" />
              <span>Solicitar dirección por WhatsApp</span>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
