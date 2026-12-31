'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  RefreshCw,
  Plane,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  Sparkles,
  X,
  CheckCircle2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { useLanguage } from '@/context/LanguageContext';
import { getActiveRates, rates } from '@/data/rates';

type DealCategory = 'Tecnología' | 'Moda' | 'Hogar' | 'Deportes' | 'Belleza' | 'General';

type DailyDealItem = {
  id: string;
  title: string;
  store: string;
  storeBadgeColor: string;
  category: DealCategory;
  priceText: string;
  originalPriceText?: string;
  discountBadge?: string;
  imageUrl?: string;
  url: string;
  publishedAtIso: string;
  estimatedWeightLb: number;
  source: 'live' | 'curated';
};

const WHATSAPP_NUMBER = '50672601238';

function formatRelativeTime(iso: string, isEn: boolean): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return isEn ? 'Today' : 'Hoy';
  const diffMin = Math.max(1, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 60) return isEn ? `${diffMin}m ago` : `Hace ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return isEn ? `${diffHrs}h ago` : `Hace ${diffHrs}h`;
  return isEn ? 'Today' : 'Hoy';
}

export default function DailyDealsSection() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [deals, setDeals] = useState<DailyDealItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAtIso, setUpdatedAtIso] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [showAllDesktop, setShowAllDesktop] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [miamiModalDeal, setMiamiModalDeal] = useState<DailyDealItem | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);

  const loadDeals = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    try {
      const url = force ? '/api/daily-deals?refresh=1' : '/api/daily-deals';
      const res = await fetch(url, { cache: force ? 'no-store' : 'default' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && Array.isArray(data.deals)) {
        setDeals(data.deals);
        setUpdatedAtIso(data.updatedAtIso || new Date().toISOString());
      }
    } catch {
      // ignore network error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDeals(false);
  }, []);

  // Construir píldoras de filtro dinámicas según las categorías y tiendas presentes hoy
  const filterOptions = useMemo(() => {
    const catCounts = new Map<string, number>();
    const storeCounts = new Map<string, number>();
    for (const d of deals) {
      catCounts.set(d.category, (catCounts.get(d.category) || 0) + 1);
      storeCounts.set(d.store, (storeCounts.get(d.store) || 0) + 1);
    }

    const opts: Array<{ id: string; label: string; kind: 'all' | 'category' | 'store'; count: number }> = [
      { id: 'all', label: isEn ? 'All Deals' : 'Todas', kind: 'all', count: deals.length },
    ];

    const topStores = Array.from(storeCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    for (const [store, count] of topStores) {
      opts.push({ id: `store:${store}`, label: store, kind: 'store', count });
    }

    const topCats = Array.from(catCounts.entries())
      .filter(([c]) => c !== 'General')
      .sort((a, b) => b[1] - a[1]);
    for (const [cat, count] of topCats) {
      opts.push({ id: `cat:${cat}`, label: cat, kind: 'category', count });
    }

    return opts;
  }, [deals, isEn]);

  const filteredDeals = useMemo(() => {
    if (selectedFilter === 'all') return deals;
    if (selectedFilter.startsWith('store:')) {
      const st = selectedFilter.slice(6);
      return deals.filter(d => d.store === st);
    }
    if (selectedFilter.startsWith('cat:')) {
      const ct = selectedFilter.slice(4);
      return deals.filter(d => d.category === ct);
    }
    return deals;
  }, [deals, selectedFilter]);

  const visibleDesktopDeals = showAllDesktop ? filteredDeals : filteredDeals.slice(0, 6);

  const scrollCarousel = (dir: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const offset = dir === 'left' ? -300 : 300;
    carouselRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const buildWhatsappUrl = (deal: DailyDealItem) => {
    const msg = isEn
      ? `Hi JRS Cargo! I saw this deal of the day on your website and would like help buying/shipping it to my Miami locker:\n\n• ${deal.title}\n• Store: ${deal.store} (${deal.priceText})\n• Link: ${deal.url}`
      : `¡Hola JRS Cargo! Vi esta oferta del día en su página y me gustaría cotizar o comprarla para enviarla a mi casillero en Miami:\n\n• ${deal.title}\n• Tienda: ${deal.store} (${deal.priceText})\n• Enlace: ${deal.url}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  const renderDealCard = (deal: DailyDealItem, isCarousel = false) => {
    const activeRates = getActiveRates();
    const estShippingUsd = Math.max(activeRates.usaAir, deal.estimatedWeightLb * activeRates.usaAir);
    const hasImage = Boolean(deal.imageUrl) && !failedImages[deal.id];

    return (
      <article
        key={deal.id}
        className={`group bg-white rounded-2xl border border-slate-200/90 hover:border-[#12435E]/40 shadow-sm hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col justify-between ${
          isCarousel ? 'w-[285px] shrink-0 snap-start' : 'w-full'
        }`}
      >
        <div>
          {/* Imagen o banner de marca */}
          <div className="relative h-44 bg-white border-b border-slate-100 overflow-hidden flex items-center justify-center">
            {hasImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={deal.imageUrl}
                alt={deal.title}
                loading="lazy"
                onError={() => setFailedImages(prev => ({ ...prev, [deal.id]: true }))}
                className="w-full h-full object-contain p-4 transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center px-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-md mb-2"
                  style={{ backgroundColor: deal.storeBadgeColor }}
                >
                  <ShoppingBag size={26} />
                </div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  {deal.store} USA
                </span>
              </div>
            )}

            {/* Badges superiores */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
              <span
                className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold text-white shadow-sm"
                style={{ backgroundColor: deal.storeBadgeColor }}
              >
                {deal.store}
              </span>
              {deal.discountBadge && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EF4444] text-white shadow-sm">
                  {deal.discountBadge}
                </span>
              )}
            </div>

            <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-white/90 text-[10px] font-semibold text-slate-600 border border-slate-200/80 inline-flex items-center gap-1">
              <Clock size={10} className="text-amber-600" />
              {formatRelativeTime(deal.publishedAtIso, isEn)}
            </span>
          </div>

          {/* Cuerpo */}
          <div className="p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#12435E] bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                {deal.category}
              </span>
              <span className="text-[10.5px] font-semibold text-emerald-700 inline-flex items-center gap-1">
                <Plane size={11} />
                {isEn ? 'Ships to Miami' : 'Envío a Miami'}
              </span>
            </div>

            <h3 className="text-sm font-bold text-[#0B2737] leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-[#12435E] transition-colors">
              {deal.title}
            </h3>

            {/* Precio + Estimado envío CR */}
            <div className="flex items-baseline justify-between gap-2 pt-1">
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-[#0B2737] tabular-nums">{deal.priceText}</span>
                {deal.originalPriceText && (
                  <span className="text-xs text-slate-400 line-through tabular-nums">
                    {deal.originalPriceText}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {isEn ? `Est. CR ~US$${estShippingUsd}` : `Envío CR ~US$${estShippingUsd}`}{' '}
                <span className="text-[10px] text-slate-400">
                  {activeRates.usaAirIncludesVat
                    ? isEn
                      ? 'VAT incl.'
                      : 'IVA incl.'
                    : isEn
                    ? '+ VAT'
                    : 'más IVA'}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Acciones */}
        <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <a
              href={deal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98]"
            >
              <span>{isEn ? 'View Deal' : 'Ver oferta'}</span>
              <ExternalLink size={12} className="text-[#FACC15]" />
            </a>
            <a
              href={buildWhatsappUrl(deal)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98]"
            >
              <FaWhatsapp size={14} className="text-emerald-600" />
              <span>{isEn ? 'Order via WA' : 'Pedir x WA'}</span>
            </a>
          </div>
          <button
            type="button"
            onClick={() => setMiamiModalDeal(deal)}
            className="w-full py-1.5 text-[11px] font-semibold text-[#12435E] hover:text-[#0B2737] hover:underline inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Sparkles size={11} className="text-amber-500" />
            <span>
              {isEn ? 'How to ship this to my Miami locker?' : '¿Cómo enviarlo a mi casillero en Miami?'}
            </span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <section
      id="ofertas-del-dia"
      className="py-16 sm:py-20 bg-white relative overflow-hidden"
    >
      <div className="container-max px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Encabezado */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#0B2737] tracking-tight">
              {isEn ? (
                <>
                  Today&apos;s Top <span className="text-[#F59E0B]">US Store Deals</span>
                </>
              ) : (
                <>
                  Ofertas del día en <span className="text-[#F59E0B]">tiendas de EE. UU.</span>
                </>
              )}
            </h2>
            <p className="text-sm text-slate-500 mt-1.5 max-w-2xl">
              {isEn
                ? 'Automatically curated daily deals from top US stores ready to ship straight to your free JRS Cargo Miami locker.'
                : 'Descuentos reales actualizados automáticamente en tiendas reconocidas de Estados Unidos listos para enviar directo a tu casillero en Miami.'}
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-end shrink-0">
            {updatedAtIso && (
              <span className="text-[11px] font-semibold text-slate-400">
                {isEn ? 'Updated' : 'Act.'}{' '}
                {new Date(updatedAtIso).toLocaleTimeString('es-CR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
            <button
              type="button"
              onClick={() => loadDeals(true)}
              disabled={refreshing}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#0B2737] inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-amber-600' : 'text-[#12435E]'} />
              <span>{isEn ? 'Refresh' : 'Actualizar'}</span>
            </button>
          </div>
        </div>

        {/* Filtros interactivos */}
        {!loading && filterOptions.length > 1 && (
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {filterOptions.map(opt => {
                const active = selectedFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setSelectedFilter(opt.id);
                      setShowAllDesktop(false);
                    }}
                    className={`h-8 px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-[#0B2737] text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-600 hover:border-[#12435E]/50 hover:text-[#0B2737]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${
                        active ? 'bg-white/20 text-[#FACC15]' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Flechas del carrusel en móvil/tablet */}
            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => scrollCarousel('left')}
                aria-label="Anterior"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0B2737] shadow-sm cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('right')}
                aria-label="Siguiente"
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0B2737] shadow-sm cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Estado de carga (Skeletons) */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden animate-pulse">
                <div className="h-44 bg-slate-100" />
                <div className="p-4 space-y-3">
                  <div className="h-3 w-24 bg-slate-100 rounded" />
                  <div className="h-4 w-full bg-slate-200/80 rounded" />
                  <div className="h-4 w-2/3 bg-slate-200/80 rounded" />
                  <div className="h-9 w-full bg-slate-100 rounded-xl mt-2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredDeals.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            {isEn
              ? 'No deals found in this filter right now. Try selecting All Deals.'
              : 'No hay ofertas en este filtro en este momento. Probá seleccionando "Todas".'}
          </div>
        ) : (
          <>
            {/* Móvil: Carrusel deslizable suave */}
            <div
              ref={carouselRef}
              className="flex md:hidden gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4"
            >
              {filteredDeals.map(deal => renderDealCard(deal, true))}
            </div>

            {/* Escritorio / Tablet: Grilla limpia */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleDesktopDeals.map(deal => renderDealCard(deal, false))}
            </div>

            {filteredDeals.length > 6 && (
              <div className="hidden md:flex justify-center mt-7">
                <button
                  type="button"
                  onClick={() => setShowAllDesktop(prev => !prev)}
                  className="h-10 px-5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs font-extrabold text-[#0B2737] shadow-sm inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  <span>
                    {showAllDesktop
                      ? isEn
                        ? 'Show fewer deals'
                        : 'Ver menos ofertas'
                      : isEn
                      ? `Show all ${filteredDeals.length} deals of the day`
                      : `Ver las ${filteredDeals.length} ofertas del día`}
                  </span>
                  <ArrowRight size={14} className={`transition-transform ${showAllDesktop ? '-rotate-90' : 'rotate-90'}`} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal rápido: Cómo enviarlo al casillero en Miami */}
      {miamiModalDeal && (
        <div
          className="fixed inset-0 z-50 bg-[#071B27]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setMiamiModalDeal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#0B2737] to-[#12435E] px-5 py-4 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FACC15]">
                  {isEn ? 'Miami Locker Guide' : 'Casillero en Miami'}
                </p>
                <h3 className="text-sm font-bold truncate mt-0.5">{miamiModalDeal.store} · {miamiModalDeal.priceText}</h3>
              </div>
              <button
                type="button"
                onClick={() => setMiamiModalDeal(null)}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                {isEn
                  ? 'Buy directly at the US store and ship to your free JRS Cargo Miami address:'
                  : 'Comprá directo en la tienda de EE. UU. y recibilo en Costa Rica en 3 pasos:'}
              </p>
              <ol className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>1.</strong>{' '}
                    {isEn
                      ? 'Open the deal and add the item to your cart.'
                      : 'Abrí la oferta en la tienda y agregá el producto al carrito.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>2.</strong>{' '}
                    {isEn
                      ? 'At checkout, enter your JRS Cargo Miami locker address from your Client Portal.'
                      : 'En dirección de envío poné tu dirección de casillero en Miami (la ves dentro de tu Portal de Clientes).'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>3.</strong>{' '}
                    {(() => {
                      const ar = getActiveRates();
                      if (ar.usaAirIncludesVat) {
                        return isEn
                          ? `Submit a quick pre-alert in your portal and track it all the way to Costa Rica ($${ar.usaAir}/lb VAT included).`
                          : `Hacé tu prealerta en el portal y rastreá tu paquete hasta Costa Rica (US$${ar.usaAir}/lb IVA incluido).`;
                      }
                      return isEn
                        ? `Submit a quick pre-alert in your portal and track it all the way to Costa Rica ($${rates.usaAir}/lb + VAT).`
                        : `Hacé tu prealerta en el portal y rastreá tu paquete hasta Costa Rica (US$${rates.usaAir}/lb más IVA).`;
                    })()}
                  </span>
                </li>
              </ol>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <Link
                  href="/portal/registro"
                  className="h-10 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <span>{isEn ? 'Free Locker' : 'Crear casillero'}</span>
                  <ArrowRight size={13} className="text-[#FACC15]" />
                </Link>
                <Link
                  href="/portal"
                  className="h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0B2737] text-xs font-bold inline-flex items-center justify-center"
                >
                  {isEn ? 'Go to Portal' : 'Ir a mi Portal'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
