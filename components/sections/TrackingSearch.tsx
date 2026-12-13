'use client';

import { useState, useRef } from 'react';
import { Search, Calendar, AlertCircle, MessageCircle, Package, Image as ImageIcon, ChevronRight } from 'lucide-react';
import AnimatedTrackingIcon from '@/components/ui/AnimatedTrackingIcon';
import Image from 'next/image';
import { useLanguage } from '@/context/LanguageContext';

interface PackagePhoto {
  id: number;
  url: string;
}

interface PackageInfo {
  tracking: string;
  status: string;
  statusLabel: string;
  weight: number;
  weightUnit: string;
  description: string;
  provider: string;
  consignatario: string;
  fotos?: PackagePhoto[];
  manifestCode?: string;
  manifestAwb?: string;
}

interface TimelineEvent {
  date: string;
  status: string;
  description: string;
  icon: string;
}

interface TrackingData {
  trackingNumber: string;
  status: 'PENDING_INTEGRATION' | 'SUCCESS' | 'NOT_FOUND';
  rawData?: {
    package?: PackageInfo;
    timeline?: TimelineEvent[];
  };
}

export default function TrackingSearch() {
  const { t, language } = useLanguage();
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TrackingData | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber.trim()) return;

    if (typeof document !== 'undefined') {
      document.title = `JRS CARGO CR - Tracking ${trackingNumber.trim().toUpperCase()}`;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`/api/tracking-public?number=${encodeURIComponent(trackingNumber.trim())}`, {
        cache: 'no-store'
      });
      const data = await response.json();
      
      if (!response.ok || data.error) {
        setResult({
          trackingNumber,
          status: 'PENDING_INTEGRATION'
        });
      } else {
        setResult(data);
      }
      
      // Auto-scroll to results after a short delay for DOM to render
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
      
    } catch (error) {
      console.error('Error fetching tracking:', error);
      setResult({
        trackingNumber,
        status: 'PENDING_INTEGRATION',
      });
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    } finally {
      setIsLoading(false);
    }
  };

  const renderIcon = (iconName: string, statusText?: string, isActive = false) => (
    <AnimatedTrackingIcon iconName={iconName} statusText={statusText} isActive={isActive} size={20} />
  );

  // Format date helper (Costa Rica timezone)
  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'es-CR', {
        timeZone: 'America/Costa_Rica',
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
      }).format(d);
    } catch {
      return isoString;
    }
  };

  return (
    <section id="tracking" className="py-12 lg:py-16 bg-white relative overflow-hidden">
      <div className="container-max max-w-5xl mx-auto relative z-10">
        <div data-parallax-header className="text-center mb-8 sm:mb-10 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white shadow-sm border border-slate-200/90 text-brand-blue font-bold text-xs sm:text-sm mb-4">
            <Package size={15} className="text-brand-red" />
            <span>{t.nav.tracking}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#0B2737] tracking-tight mb-2">
            {language === 'en' ? (
              <>Where is my <span className="text-brand-red">package?</span></>
            ) : (
              <>¿Dónde está mi <span className="text-brand-red">paquete?</span></>
            )}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed text-balance">
            {t.tracking.subtitle}
          </p>
        </div>

        {/* Clean Search Form */}
        <div data-parallax-content className={`relative max-w-3xl mx-auto ${result ? 'mb-10 sm:mb-12' : 'mb-0'}`}>
          <form onSubmit={handleSearch} className="group/form relative bg-white flex flex-col sm:flex-row gap-2.5 p-2.5 sm:p-3 rounded-[2rem] shadow-[0_8px_30px_-8px_rgba(11,39,55,0.12)] focus-within:shadow-[0_14px_40px_-10px_rgba(18,67,94,0.22)] focus-within:border-[#12435E]/40 items-center border border-slate-200/90 transition-all duration-300">
            <div className="relative flex-1 w-full">
              <div className="absolute inset-y-0 left-0 pl-5 sm:pl-6 flex items-center pointer-events-none">
                <Search size={22} className="text-slate-400 group-focus-within/form:text-[#12435E] transition-colors" />
              </div>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder={t.tracking.inputPlaceholder}
                className="w-full pl-14 sm:pl-16 pr-5 py-4 rounded-2xl bg-transparent border-transparent text-[#0B2737] font-bold text-base sm:text-lg placeholder:text-slate-400 placeholder:font-medium focus:ring-0 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading || !trackingNumber.trim()}
              className="group/btn relative overflow-hidden w-full sm:w-auto h-14 px-6 sm:px-7 rounded-2xl bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#0B2737] text-white font-bold text-sm sm:text-base tracking-tight shadow-[0_10px_28px_-8px_rgba(11,39,55,0.6)] hover:shadow-[0_14px_34px_-8px_rgba(18,67,94,0.7)] ring-1 ring-inset ring-white/15 flex items-center justify-center gap-3 disabled:opacity-55 disabled:cursor-not-allowed hover:-translate-y-[1px] active:scale-[0.98] transition-all duration-200 cursor-pointer shrink-0"
            >
              {/* Brillo diagonal especular al pasar el mouse */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-24 group-hover/btn:translate-x-[260px] transition-transform duration-700 ease-out"
              />

              {isLoading ? (
                <>
                  <span className="w-5 h-5 border-2 border-[#FACC15] border-t-transparent rounded-full animate-spin shrink-0" />
                  <span className="relative z-10">
                    {language === 'en' ? 'Tracking...' : 'Buscando...'}
                  </span>
                </>
              ) : (
                <>
                  <span className="relative z-10">{t.tracking.searchBtn}</span>
                  <span className="relative z-10 w-7 h-7 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/30 text-[#FACC15] flex items-center justify-center group-hover/btn:bg-[#FACC15] group-hover/btn:text-[#0B2737] transition-all duration-200">
                    <ChevronRight size={16} strokeWidth={2.7} className="group-hover/btn:translate-x-0.5 transition-transform" />
                  </span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Results Area */}
        {result && (
          <div ref={resultsRef} className="animate-fade-in scroll-mt-28">
            {result.status === 'PENDING_INTEGRATION' && (
              <div className="bg-white border border-gray-100 rounded-3xl p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-brand-yellow via-brand-red to-brand-blue"></div>
                
                <div className="w-20 h-20 bg-gray-50 border border-gray-100 text-brand-text-gray rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm relative">
                  <Package size={36} className="opacity-40" />
                  <div className="absolute -bottom-2 -right-2 bg-brand-yellow text-white w-8 h-8 rounded-full flex items-center justify-center border-4 border-white">
                    <AlertCircle size={16} strokeWidth={3} />
                  </div>
                </div>
                
                <h3 className="text-2xl font-black text-brand-blue mb-4">{t.tracking.notFoundTitle}</h3>
                
                <p className="text-brand-text-gray mb-6 text-balance text-lg">
                  {language === 'en'
                    ? <>Package <strong>{result.trackingNumber}</strong> has not arrived at our Miami warehouse yet or the number is being processed.</>
                    : <>El paquete <strong>{result.trackingNumber}</strong> aún no ha llegado a nuestras bodegas en Miami.</>}
                </p>
                
                <div className="bg-brand-blue/5 border border-brand-blue/10 rounded-2xl p-4 sm:px-6 mb-8 inline-block max-w-md mx-auto">
                  <p className="text-sm text-brand-blue font-semibold flex items-start sm:items-center gap-3 text-left">
                    <Calendar size={24} className="shrink-0 text-brand-blue/60" /> 
                    {language === 'en'
                      ? 'Package check-in takes approximately 24 to 48 hours to appear in our system.'
                      : 'El registro dura aproximadamente 72h en visualizarse en nuestro sistema.'}
                  </p>
                </div>
                
                <div className="space-y-4">
                  <p className="text-brand-text-light text-sm font-medium">
                    {language === 'en' ? 'Or contact an advisor directly for immediate support:' : 'O bien, consulta con un ejecutivo para averiguar sobre el paquete:'}
                  </p>
                  <a
                    href={`https://wa.me/50672601238?text=${encodeURIComponent(
                      language === 'en'
                        ? `Hello, I would like to inquire about my package with tracking: ${result.trackingNumber}`
                        : `Hola, me gustaría averiguar sobre mi paquete con tracking: ${result.trackingNumber}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp inline-flex w-full sm:w-auto text-base shadow-lg hover:shadow-xl wa-pulse"
                  >
                    <MessageCircle size={22} />
                    {language === 'en' ? 'Inquire on WhatsApp' : 'Consultar por WhatsApp'}
                  </a>
                </div>
              </div>
            )}

            {result.status === 'SUCCESS' && result.rawData?.package && (
              <div className="grid lg:grid-cols-3 gap-8">
                
                {/* Timeline Column */}
                <div className="lg:col-span-2 bg-white rounded-3xl shadow-card border border-gray-100 overflow-hidden">
                  {/* Header info */}
                  <div className="bg-brand-blue p-6 text-white grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="col-span-2 md:col-span-2">
                      <p className="text-brand-light/70 text-xs mb-1 uppercase font-semibold">Tracking</p>
                      <p className="font-bold truncate text-lg" title={result.rawData.package.tracking}>{result.rawData.package.tracking}</p>
                    </div>
                    <div className="col-span-2 md:col-span-2">
                      <p className="text-brand-light/70 text-xs mb-1 uppercase font-semibold">Estado Actual</p>
                      <p className="font-bold flex items-center gap-2 text-lg text-brand-yellow">
                        <span className="w-2 h-2 rounded-full bg-brand-yellow animate-pulse"></span>
                        {result.rawData.package.statusLabel}
                      </p>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="p-6 sm:p-10">
                    <h4 className="text-xl font-black text-brand-blue mb-8">Historial de eventos</h4>
                    <div className="relative border-l-2 border-gray-100 ml-4 space-y-8">
                      {result.rawData.timeline?.map((event, index) => {
                        const isLatest = index === 0;
                        const displayStatus = event.status;
                        const displayDesc =
                          event.description &&
                          event.description.trim().toLowerCase() !== event.status.trim().toLowerCase()
                            ? event.description
                            : '';

                        return (
                          <div key={index} className="relative pl-10">
                            {/* Icon / Dot */}
                            <div className={`absolute -left-[17px] top-0 w-8 h-8 rounded-full flex items-center justify-center border-4 border-white shadow-sm ${
                              isLatest 
                                ? 'bg-brand-blue text-white' 
                                : 'bg-gray-100 text-gray-400'
                            }`}>
                              {renderIcon(event.icon, displayStatus, isLatest)}
                            </div>
                            
                            <div className={`${isLatest ? 'text-brand-blue' : 'text-brand-text-light'} bg-gray-50/50 p-4 rounded-2xl border border-gray-50`}>
                              <p className="font-bold text-lg mb-1">{displayStatus}</p>
                              {displayDesc && <p className="text-sm opacity-80 mb-3">{displayDesc}</p>}
                              
                              <div className="flex flex-wrap gap-4 text-xs font-semibold uppercase tracking-wider opacity-70">
                                <span className="flex items-center gap-1">
                                  <Calendar size={14} /> {formatDate(event.date)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Package Details Sidebar */}
                <div className="space-y-6">
                  {/* Package Info */}
                  <div className="bg-white rounded-3xl shadow-soft border border-gray-100 p-6">
                    <h4 className="font-bold text-brand-blue mb-4 flex items-center gap-2">
                      <Package size={20} className="text-brand-red" />
                      Detalles del paquete
                    </h4>
                    
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-brand-text-light uppercase font-semibold">Descripción</p>
                        <p className="font-medium text-brand-text-gray">{result.rawData.package.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Photos */}
                  {result.rawData.package.fotos && result.rawData.package.fotos.length > 0 && (
                    <div className="bg-white rounded-3xl shadow-soft border border-gray-100 p-6">
                      <h4 className="font-bold text-brand-blue mb-4 flex items-center gap-2">
                        <ImageIcon size={20} className="text-brand-blue" />
                        Evidencia fotográfica
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        {result.rawData.package.fotos.map((foto) => (
                          <a 
                            key={foto.id} 
                            href={foto.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="relative aspect-square rounded-xl overflow-hidden border border-gray-100 block group hover:shadow-md transition-all"
                          >
                            <Image 
                              src={foto.url} 
                              alt={`Foto de paquete ${foto.id}`}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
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
    </section>
  );
}
