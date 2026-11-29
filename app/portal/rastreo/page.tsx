'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Search, MapPin, CheckCircle2, AlertCircle, Package } from 'lucide-react';

type TimelineEvent = {
  date?: string;
  status?: string;
  description?: string;
};

type TrackingResult = {
  trackingNumber?: string;
  statusLabel?: string;
  weight?: string | number;
  origin?: string;
  timeline?: TimelineEvent[];
  images?: Array<{ id?: number | string; url: string }>;
};

export default function PortalRastreoPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackingResult | null>(null);

  const runSearch = useCallback(async (trk: string) => {
    const clean = trk.trim();
    if (!clean) return;
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(`/api/tracking?number=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data && (data.status === 'SUCCESS' || data.rawData)) {
        const pkg = data.rawData?.package || {};
        const timeline: TimelineEvent[] = Array.isArray(data.rawData?.timeline)
          ? data.rawData.timeline
          : Array.isArray(data.timeline)
            ? data.timeline
            : [];
        setResult({
          trackingNumber: data.trackingNumber || clean,
          statusLabel: pkg.statusLabel || pkg.status || data.localItem?.status || 'Registrado',
          weight: pkg.weight !== undefined && pkg.weight !== null ? `${pkg.weight} ${pkg.weightUnit || ''}`.trim() : data.localItem?.weight || '—',
          origin: pkg.originWarehouse || pkg.origin || 'Bodega Internacional',
          timeline,
          images: Array.isArray(pkg.fotos)
            ? pkg.fotos
            : Array.isArray(pkg.images)
              ? pkg.images
              : undefined,
        });
      } else {
        setError(data.error || 'No encontramos información para ese número de guía.');
      }
    } catch {
      setError('No se pudo consultar el servicio de rastreo en este momento.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const num = new URLSearchParams(window.location.search).get('number');
      if (num) {
        setQuery(num);
        runSearch(num);
      }
    }
  }, [runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Rastreo de Paquetes</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Consulta el estado actualizado y el historial de movimientos de tu guía.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row gap-2.5 shadow-2xs"
      >
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            required
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Ingresa el número de tracking o guía..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-11 px-6 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
        >
          {loading ? 'Buscando...' : 'Rastrear guía'}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs sm:text-sm text-red-800 font-medium">
          <AlertCircle size={17} className="text-[#EF4444] shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
          <div className="bg-[#0B2737] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b-4 border-[#F59E0B]">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#FACC15]">Guía consultada</p>
              <p className="text-lg font-mono font-bold mt-0.5">{result.trackingNumber}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold">
                Peso: {result.weight}
              </span>
              <span className="px-3 py-1 rounded-full bg-[#F59E0B] text-[#0B2737] text-xs font-extrabold">
                {result.statusLabel}
              </span>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-6">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4 flex items-center gap-1.5">
                <MapPin size={14} className="text-[#12435E]" />
                Historial de estados
              </h2>

              {result.timeline && result.timeline.length > 0 ? (
                <div className="space-y-4 border-l-2 border-slate-200 ml-2.5 pl-5">
                  {result.timeline.map((evt, idx) => (
                    <div key={idx} className="relative">
                      <span
                        className={`absolute -left-[27px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center ${
                          idx === 0 ? 'bg-[#0B2737] text-[#FACC15]' : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        <CheckCircle2 size={11} />
                      </span>
                      <p className="text-sm font-bold text-[#0B2737]">{evt.status || 'Actualización'}</p>
                      {evt.description && (
                        <p className="text-xs text-slate-600 mt-0.5">{evt.description}</p>
                      )}
                      {evt.date && (
                        <p className="text-[11px] font-mono text-slate-400 mt-1">{evt.date}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                  <Package size={15} />
                  <span>Paquete encontrado. Aún no registra eventos adicionales en el historial.</span>
                </div>
              )}
            </div>

            {result.images && result.images.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Fotografías registradas
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {result.images.map((img, i) => (
                    <a
                      key={i}
                      href={img.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.url} alt={`Paquete ${i + 1}`} className="w-full h-36 object-cover" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
