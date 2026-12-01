'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Search,
  Calendar,
  AlertCircle,
  MessageCircle,
  Package,
  Plane,
  CheckCircle2,
  Warehouse,
  Truck,
  MapPin,
  Image as ImageIcon,
  ChevronRight,
} from 'lucide-react';

interface PackagePhoto {
  id: number | string;
  url: string;
}

interface PackageInfo {
  tracking: string;
  status?: string;
  statusLabel: string;
  weight: number | string;
  weightUnit?: string;
  description?: string;
  provider?: string;
  consignatario?: string;
  fotos?: PackagePhoto[];
  images?: PackagePhoto[];
}

interface TimelineEvent {
  date: string;
  status: string;
  description?: string;
  icon?: string;
}

interface TrackingData {
  trackingNumber: string;
  status: 'PENDING_INTEGRATION' | 'SUCCESS' | 'NOT_FOUND';
  error?: string;
  rawData?: {
    package?: PackageInfo;
    timeline?: TimelineEvent[];
  };
}

export default function PortalRastreoPage() {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TrackingData | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const runSearch = useCallback(async (rawNumber: string) => {
    const clean = rawNumber.trim();
    if (!clean) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/tracking?number=${encodeURIComponent(clean)}`, {
        cache: 'no-store',
      });
      const data = await response.json();

      if (!response.ok || data.error) {
        setResult({
          trackingNumber: clean,
          status: 'PENDING_INTEGRATION',
          error: data.error,
        });
      } else {
        setResult(data);
      }

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch {
      setResult({
        trackingNumber: clean,
        status: 'PENDING_INTEGRATION',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const num = new URLSearchParams(window.location.search).get('number');
      if (num) {
        setTrackingNumber(num);
        runSearch(num);
      }
    }
  }, [runSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(trackingNumber);
  };

  const renderIcon = (iconName?: string, statusText?: string) => {
    const s = (statusText || '').toLowerCase();
    if (s.includes('entregado') && !s.includes('por entregar')) return <CheckCircle2 size={18} />;
    if (s.includes('bodega central') || s.includes('por entregar') || s.includes('disponible')) return <MapPin size={18} />;
    if (s.includes('tránsito') || s.includes('transito') || s.includes('camino')) return <Truck size={18} />;
    if (s.includes('bodega') || s.includes('warehouse') || s.includes('recibido')) return <Warehouse size={18} />;

    switch (iconName) {
      case 'plane':
        return <Plane size={18} />;
      case 'truck':
        return <Truck size={18} />;
      case 'warehouse':
        return <Warehouse size={18} />;
      case 'package':
        return <Package size={18} />;
      case 'circle':
        return <CheckCircle2 size={18} />;
      default:
        return <Package size={18} />;
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return new Intl.DateTimeFormat('es-CR', {
        timeZone: 'America/Costa_Rica',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(d);
    } catch {
      return isoString;
    }
  };

  const pkg = result?.rawData?.package;
  const photos = pkg?.fotos && pkg.fotos.length > 0 ? pkg.fotos : pkg?.images || [];

  return (
    <div className="space-y-6">
      {/* Cabecera estilo página web de Tracking */}
      <div className="text-center max-w-2xl mx-auto pt-2">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white shadow-2xs border border-slate-200/90 text-[#0B2737] font-bold text-xs mb-3">
          <Package size={14} className="text-[#EF4444]" />
          <span>Rastreo</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-[#0B2737] tracking-tight">
          ¿Dónde está mi <span className="text-[#EF4444]">paquete?</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-2">
          Ingresa tu número de guía o rastreo internacional para conocer el estado exacto de tu envío.
        </p>
      </div>

      {/* Buscador */}
      <div className="max-w-3xl mx-auto">
        <form
          onSubmit={handleSearch}
          className="bg-white flex flex-col sm:flex-row gap-2.5 p-2.5 rounded-[1.75rem] shadow-[0_4px_24px_rgba(18,67,94,0.08)] items-center border border-slate-200/90"
        >
          <div className="relative flex-1 w-full">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <Search size={20} className="text-slate-400" />
            </div>
            <input
              type="text"
              value={trackingNumber}
              onChange={e => setTrackingNumber(e.target.value)}
              placeholder="Número de guía o rastreo"
              className="w-full pl-13 pr-4 py-3.5 rounded-2xl bg-transparent text-[#0B2737] font-bold text-base placeholder:text-slate-400 placeholder:font-medium focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !trackingNumber.trim()}
            className="w-full sm:w-auto h-12 px-7 rounded-2xl bg-[#12435E] hover:bg-[#0B2737] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-60 transition-all cursor-pointer shrink-0"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Rastrear paquete</span>
                <ChevronRight size={17} />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Resultados */}
      {result && (
        <div ref={resultsRef} className="scroll-mt-24">
          {result.status === 'PENDING_INTEGRATION' && (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-7 sm:p-9 text-center max-w-2xl mx-auto shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#F59E0B] via-[#EF4444] to-[#0B2737]" />

              <div className="w-16 h-16 bg-slate-50 border border-slate-200 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-5 relative">
                <Package size={30} className="opacity-50" />
                <div className="absolute -bottom-1.5 -right-1.5 bg-[#F59E0B] text-white w-7 h-7 rounded-full flex items-center justify-center border-4 border-white">
                  <AlertCircle size={14} strokeWidth={3} />
                </div>
              </div>

              <h3 className="text-xl font-black text-[#0B2737] mb-3">Paquete aún no registrado</h3>
              <p className="text-slate-600 text-sm sm:text-base mb-5">
                El paquete <strong className="font-mono text-[#0B2737]">{result.trackingNumber}</strong> aún no ha llegado a nuestras bodegas en Miami o está en proceso de registro.
              </p>

              <div className="bg-[#0B2737]/5 border border-[#0B2737]/10 rounded-2xl p-3.5 sm:px-5 mb-6 inline-block max-w-md mx-auto">
                <p className="text-xs sm:text-sm text-[#0B2737] font-semibold flex items-center gap-2.5 text-left">
                  <Calendar size={20} className="shrink-0 text-[#12435E]" />
                  <span>El registro dura aproximadamente 72h en visualizarse en nuestro sistema.</span>
                </p>
              </div>

              <div>
                <a
                  href={`https://wa.me/50672601238?text=${encodeURIComponent(
                    `Hola, me gustaría averiguar sobre mi paquete con tracking: ${result.trackingNumber}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-colors"
                >
                  <MessageCircle size={18} />
                  <span>Consultar por WhatsApp</span>
                </a>
              </div>
            </div>
          )}

          {result.status === 'SUCCESS' && pkg && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Columna de Timeline (idéntica a la web de tracking) */}
              <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
                <div className="bg-[#0B2737] p-6 text-white grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-slate-300 text-xs mb-1 uppercase font-semibold">Tracking</p>
                    <p className="font-mono font-bold truncate text-lg" title={pkg.tracking}>
                      {pkg.tracking}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-300 text-xs mb-1 uppercase font-semibold">Estado Actual</p>
                    <p className="font-bold flex items-center gap-2 text-lg text-[#FACC15]">
                      <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-pulse shrink-0" />
                      <span>{pkg.statusLabel || pkg.status || 'Registrado'}</span>
                    </p>
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <h4 className="text-lg font-black text-[#0B2737] mb-7">Historial de eventos</h4>
                  <div className="relative border-l-2 border-slate-100 ml-4 space-y-6">
                    {result.rawData?.timeline?.map((event, index) => {
                      const isLatest = index === 0;
                      const displayStatus = event.status;
                      const displayDesc =
                        event.description &&
                        event.description.trim().toLowerCase() !== event.status.trim().toLowerCase()
                          ? event.description
                          : '';

                      return (
                        <div key={index} className="relative pl-9">
                          <div
                            className={`absolute -left-[17px] top-0 w-8 h-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${
                              isLatest ? 'bg-[#0B2737] text-white' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            {renderIcon(event.icon, displayStatus)}
                          </div>

                          <div
                            className={`${
                              isLatest ? 'text-[#0B2737]' : 'text-slate-500'
                            } bg-slate-50/70 p-4 rounded-2xl border border-slate-100`}
                          >
                            <p className="font-bold text-base mb-1">{displayStatus}</p>
                            {displayDesc && <p className="text-xs sm:text-sm opacity-85 mb-2.5">{displayDesc}</p>}

                            {event.date && (
                              <div className="flex flex-wrap gap-3 text-[11px] font-semibold uppercase tracking-wider opacity-75">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar size={13} />
                                  {formatDate(event.date)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Barra lateral de Detalles y Fotos (idéntica a la web de tracking) */}
              <div className="space-y-5">
                <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6">
                  <h4 className="font-bold text-[#0B2737] mb-4 flex items-center gap-2">
                    <Package size={18} className="text-[#EF4444]" />
                    Detalles del paquete
                  </h4>

                  <div className="space-y-4 text-sm">
                    {pkg.consignatario && (
                      <div>
                        <p className="text-[11px] text-slate-400 uppercase font-semibold">Consignatario</p>
                        <p className="font-semibold text-slate-700 mt-0.5">
                          {pkg.consignatario.replace(/jrs\s*cargo/i, '').trim() || pkg.consignatario}
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-[11px] text-slate-400 uppercase font-semibold">Peso</p>
                      <p className="font-semibold text-slate-700 mt-0.5">
                        {(() => {
                          const num = parseFloat(String(pkg.weight));
                          const unit = (pkg.weightUnit || 'lbs').toLowerCase();
                          if (isNaN(num)) return `${pkg.weight} ${pkg.weightUnit || 'lbs'}`;
                          if (unit.includes('kg')) {
                            const lbs = (num * 2.20462).toFixed(2);
                            return `${num} kg (${lbs} lbs)`;
                          }
                          const kg = (num * 0.453592).toFixed(2);
                          return `${num} lbs (${kg} kg)`;
                        })()}
                      </p>
                    </div>
                    {pkg.description && (
                      <div>
                        <p className="text-[11px] text-slate-400 uppercase font-semibold">Descripción</p>
                        <p className="font-medium text-slate-700 mt-0.5">{pkg.description}</p>
                      </div>
                    )}
                  </div>
                </div>

                {photos.length > 0 && (
                  <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 p-6">
                    <h4 className="font-bold text-[#0B2737] mb-4 flex items-center gap-2">
                      <ImageIcon size={18} className="text-[#12435E]" />
                      Evidencia fotográfica
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      {photos.map((foto, i) => (
                        <a
                          key={foto.id ?? i}
                          href={foto.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 block group hover:shadow-md transition-all bg-slate-50"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={foto.url}
                            alt={`Foto de paquete ${i + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
