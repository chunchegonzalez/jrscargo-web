'use client';

import React, { useEffect, useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function PortalEstadoCuentaPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [clientId, setClientId] = useState('');
  const [loading, setLoading] = useState(true);
  const [frameKey, setFrameKey] = useState(0);

  useEffect(() => {
    fetch('/api/portal/auth/me', { cache: 'no-store' })
      .then(r => r.json())
      .then(d => {
        if (d.authenticated && d.client?.clientId) {
          setClientId(String(d.client.clientId));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-400">
        {isEn ? 'Loading your account statement...' : 'Cargando tu estado de cuenta...'}
      </div>
    );
  }

  if (!clientId) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
        <FileText size={24} className="text-slate-300 mx-auto" />
        <p className="text-sm font-bold text-[#0B2737]">
          {isEn ? 'Account statement unavailable' : 'Estado de cuenta no disponible'}
        </p>
        <p className="text-xs text-slate-500">
          {isEn
            ? 'No billing profile is linked to this session.'
            : 'No se encontró un perfil de facturación vinculado a esta sesión.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">
            {isEn ? 'My Account Statement' : 'Mi Estado de Cuenta'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isEn
              ? 'View your invoices, pending balances, and report payments without leaving the portal.'
              : 'Consulta tus facturas, saldos pendientes y reporta tus pagos sin salir del portal.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFrameKey(k => k + 1)}
          className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw size={13} />
          <span>{isEn ? 'Refresh' : 'Actualizar'}</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <iframe
          key={frameKey}
          src={`/estado-cuenta/${encodeURIComponent(clientId)}`}
          title="Mi Estado de Cuenta - JRS Cargo"
          className="w-full h-[calc(100dvh-10.5rem)] min-h-[540px] border-0 bg-white"
        />
      </div>
    </div>
  );
}
