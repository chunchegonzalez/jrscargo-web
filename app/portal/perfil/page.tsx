'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Lock, MessageCircle, Mail, MapPin, FileText } from 'lucide-react';

type PortalClient = {
  clientId: string;
  email: string;
  name: string;
  lockerCode: string;
};

export default function PortalPerfilPage() {
  const [client, setClient] = useState<PortalClient | null>(null);

  useEffect(() => {
    fetch('/api/portal/auth/me', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.authenticated && d.client) setClient(d.client);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Perfil y Soporte</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Información de tu cuenta, seguridad y canales directos de atención de JRS Cargo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Datos del cliente */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
          <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
            <User size={16} className="text-[#12435E]" />
            Datos de tu cuenta
          </h2>
          <div className="space-y-3 text-xs sm:text-sm">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Nombre</p>
              <p className="font-bold text-[#0B2737] mt-0.5">{client?.name || 'Cargando...'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Correo electrónico</p>
              <p className="font-semibold text-slate-800 mt-0.5">{client?.email || '—'}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <p className="text-[10.5px] font-bold uppercase text-slate-400">Código de casillero</p>
              <p className="font-mono font-bold text-[#0B2737] mt-0.5">{client?.lockerCode || '—'}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              href="/portal/recuperar"
              className="h-9 px-3.5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Lock size={13} className="text-[#FACC15]" />
              <span>Cambiar mi contraseña</span>
            </Link>
            {client?.clientId && (
              <a
                href={`/estado-cuenta/${encodeURIComponent(client.clientId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <FileText size={13} />
                <span>Ver estado de cuenta</span>
              </a>
            )}
          </div>
        </div>

        {/* Soporte JRS Cargo */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
          <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
            <MessageCircle size={16} className="text-emerald-600" />
            Contacto y Soporte JRS Cargo
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            ¿Tienes dudas sobre un paquete, tarifas, prealertas o comprobantes? Nuestro equipo en Costa Rica te atiende directamente.
          </p>
          <div className="space-y-2.5 text-xs">
            <a
              href="https://wa.me/50672601238?text=Hola%20JRS%20Cargo%2C%20necesito%20ayuda%20con%20mi%20cuenta."
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle size={16} className="text-emerald-600 shrink-0" />
              <span>WhatsApp directo: +506 7260-1238</span>
            </a>
            <a
              href="mailto:info@jrscargocr.com"
              className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 font-semibold hover:bg-slate-100 transition-colors"
            >
              <Mail size={16} className="text-[#12435E] shrink-0" />
              <span>Correo: info@jrscargocr.com</span>
            </a>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
              <MapPin size={16} className="text-amber-600 shrink-0" />
              <span>Bodega: San Pablo de Heredia, Costa Rica</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
