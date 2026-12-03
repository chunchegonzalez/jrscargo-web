'use client';

import React, { useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePortalSession } from '@/context/PortalSessionContext';
import EstadoCuentaView from '@/app/estado-cuenta/[id]/EstadoCuentaView';

export default function PortalEstadoCuentaPage() {
  const { language } = useLanguage();
  const { client, loadingSession } = usePortalSession();
  const isEn = language === 'en';
  const clientId = client?.clientId ? String(client.clientId) : '';
  const loading = loadingSession && !clientId;
  const [refreshKey, setRefreshKey] = useState(0);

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
      <div className="flex items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">
            {isEn ? 'My Account Statement' : 'Mi Estado de Cuenta'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isEn
              ? 'View your invoices, pending balances, and report payments directly in the portal.'
              : 'Consulta tus facturas, saldos pendientes y reporta tus pagos directamente en el portal.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey(k => k + 1)}
          className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw size={13} />
          <span>{isEn ? 'Refresh' : 'Actualizar'}</span>
        </button>
      </div>

      <EstadoCuentaView key={refreshKey} clientIdOverride={clientId} embeddedInPortal />
    </div>
  );
}
