'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plane,
  Ship,
  Calculator,
  Phone,
  ArrowRight,
  AlertCircle,
  Box,
  Scale,
} from 'lucide-react';
import { rates, kgToLb, cmToCubicFeet, WHATSAPP_NUMBER } from '@/data/rates';
import type { RouteOriginKey } from './GlobalRoutesMap';

export default function InteractiveQuoteStudio({
  externalSelection,
}: {
  externalSelection?: { origin: RouteOriginKey; service: 'Air' | 'Sea'; tick: number } | null;
}) {
  const [origin, setOrigin] = useState<RouteOriginKey>('USA');
  const [service, setService] = useState<'Air' | 'Sea'>('Air');
  const [weightUnit, setWeightUnit] = useState<'lb' | 'kg'>('lb');
  const [weight, setWeight] = useState<string>('3');

  const [seaMethod, setSeaMethod] = useState<'ft3' | 'dimensions'>('ft3');
  const [ft3, setFt3] = useState<string>('2');
  const [dimL, setDimL] = useState<string>('40');
  const [dimW, setDimW] = useState<string>('35');
  const [dimH, setDimH] = useState<string>('30');
  const [exchangeRate, setExchangeRate] = useState<number>(505);

  useEffect(() => {
    fetch('/api/exchange-rate')
      .then(r => r.json())
      .then(d => {
        if (d?.success && Number(d.rate) > 0) setExchangeRate(Number(d.rate));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!externalSelection) return;
    setOrigin(externalSelection.origin);
    setService(externalSelection.origin === 'USA' ? externalSelection.service : 'Air');
  }, [externalSelection]);

  const handleOriginChange = (next: RouteOriginKey) => {
    setOrigin(next);
    if (next !== 'USA') setService('Air');
  };

  const result = useMemo(() => {
    if (service === 'Air') {
      const raw = Math.max(0, parseFloat(weight) || 0);
      const lb = weightUnit === 'kg' ? kgToLb(raw) : raw;
      const rate =
        origin === 'USA'
          ? rates.usaAir
          : origin === 'Spain'
          ? rates.spainAir
          : rates.chinaAir;
      const usd = lb * rate;
      const detail =
        weightUnit === 'kg'
          ? `${raw} kg (≈ ${lb.toFixed(2)} lb)`
          : `${raw} lb`;
      return {
        usd,
        crc: Math.round(usd * exchangeRate),
        rate,
        unitLabel: 'USD / lb',
        detail,
        eta:
          origin === 'USA'
            ? '3–5 días hábiles'
            : origin === 'Spain'
            ? '5–8 días hábiles'
            : '7–12 días hábiles',
      };
    } else {
      const vol =
        seaMethod === 'ft3'
          ? Math.max(0, parseFloat(ft3) || 0)
          : cmToCubicFeet(
              Math.max(0, parseFloat(dimL) || 0),
              Math.max(0, parseFloat(dimW) || 0),
              Math.max(0, parseFloat(dimH) || 0)
            );
      const usd = vol * rates.usaSea;
      const detail =
        seaMethod === 'ft3'
          ? `${vol.toFixed(2)} ft³`
          : `${dimL || 0}×${dimW || 0}×${dimH || 0} cm (≈ ${vol.toFixed(2)} ft³)`;
      return {
        usd,
        crc: Math.round(usd * exchangeRate),
        rate: rates.usaSea,
        unitLabel: 'USD / ft³',
        detail,
        eta: '12–18 días hábiles',
      };
    }
  }, [origin, service, weight, weightUnit, seaMethod, ft3, dimL, dimW, dimH, exchangeRate]);

  const originLabel =
    origin === 'USA' ? 'Estados Unidos (Miami)' : origin === 'Spain' ? 'España (Madrid)' : 'China';

  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hola JRS CARGO, quiero confirmar una cotización:\n• Origen: ${originLabel}\n• Servicio: ${
      service === 'Air' ? 'Aéreo' : 'Marítimo'
    }\n• Medida: ${result.detail}\n• Tarifa: $${result.rate} ${result.unitLabel}\n• Estimado web: $${result.usd.toFixed(
      2
    )} USD`
  )}`;

  return (
    <div className="rounded-3xl bg-[#0A2D40]/75 backdrop-blur-xl border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_24px_70px_rgba(0,0,0,0.38)] p-6 sm:p-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Controles interactivos (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-[#FFCC5A]">
              <Calculator size={13} />
              <span>Cotizador Interactivo en Vivo</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Calcula tu envío en segundos
            </h2>
            <p className="text-xs sm:text-sm text-white/75">
              Tarifas oficiales sin cargos ocultos. Selecciona origen, modalidad y peso o dimensiones.
            </p>
          </div>

          {/* 1. Origen */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70">
              1. Origen del envío
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'USA' as const, label: 'Estados Unidos', sub: 'Miami Hub' },
                  { id: 'Spain' as const, label: 'España', sub: 'Madrid Hub' },
                  { id: 'China' as const, label: 'China', sub: 'Asia Hub' },
                ]
              ).map(o => {
                const active = origin === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => handleOriginChange(o.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FFCC5A] text-[#0F4763] border-[#FFCC5A] shadow-md'
                        : 'bg-white/[0.06] text-white border-white/15 hover:bg-white/[0.12]'
                    }`}
                  >
                    <span className="block text-xs sm:text-sm font-extrabold">{o.label}</span>
                    <span
                      className={`block text-[10.5px] font-medium mt-0.5 ${
                        active ? 'text-[#0F4763]/80' : 'text-white/60'
                      }`}
                    >
                      {o.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Modalidad */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-white/70">
              2. Modalidad de transporte
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setService('Air')}
                className={`h-11 px-4 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  service === 'Air'
                    ? 'bg-white text-[#0F4763] border-white shadow-sm'
                    : 'bg-white/[0.06] text-white border-white/15 hover:bg-white/[0.12]'
                }`}
              >
                <Plane size={15} />
                <span>Transporte Aéreo</span>
              </button>

              <button
                type="button"
                disabled={origin !== 'USA'}
                onClick={() => setService('Sea')}
                className={`h-11 px-4 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
                  origin !== 'USA'
                    ? 'bg-white/[0.03] text-white/35 border-white/10 cursor-not-allowed'
                    : service === 'Sea'
                    ? 'bg-white text-[#0F4763] border-white shadow-sm cursor-pointer'
                    : 'bg-white/[0.06] text-white border-white/15 hover:bg-white/[0.12] cursor-pointer'
                }`}
              >
                <Ship size={15} />
                <span>Marítimo {origin !== 'USA' ? '(Solo USA)' : ''}</span>
              </button>
            </div>
          </div>

          {/* 3. Peso o Volumen */}
          {service === 'Air' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-white/70 inline-flex items-center gap-1.5">
                  <Scale size={12} className="text-[#FFCC5A]" />
                  <span>3. Peso estimado</span>
                </label>
                <div className="inline-flex rounded-lg bg-white/10 p-0.5 border border-white/15">
                  {(['lb', 'kg'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setWeightUnit(u)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase cursor-pointer ${
                        weightUnit === u ? 'bg-[#FFCC5A] text-[#0F4763]' : 'text-white/75'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1"
                  max="50"
                  step="1"
                  value={Math.min(50, Math.max(1, parseFloat(weight) || 1))}
                  onChange={e => setWeight(e.target.value)}
                  className="flex-1 accent-[#FFCC5A] cursor-pointer"
                />
                <div className="relative w-28 shrink-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={weight}
                    onChange={e => setWeight(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="0"
                    className="w-full h-11 pl-3 pr-9 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-base font-black text-white tabular-nums outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-white/60 uppercase">
                    {weightUnit}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-white/70 inline-flex items-center gap-1.5">
                  <Box size={12} className="text-[#FFCC5A]" />
                  <span>3. Volumen marítimo</span>
                </label>
                <div className="inline-flex rounded-lg bg-white/10 p-0.5 border border-white/15">
                  <button
                    type="button"
                    onClick={() => setSeaMethod('ft3')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      seaMethod === 'ft3' ? 'bg-[#FFCC5A] text-[#0F4763]' : 'text-white/75'
                    }`}
                  >
                    Pies³ (ft³)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeaMethod('dimensions')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      seaMethod === 'dimensions' ? 'bg-[#FFCC5A] text-[#0F4763]' : 'text-white/75'
                    }`}
                  >
                    Medidas (cm)
                  </button>
                </div>
              </div>

              {seaMethod === 'ft3' ? (
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="0.5"
                    value={Math.min(20, Math.max(1, parseFloat(ft3) || 1))}
                    onChange={e => setFt3(e.target.value)}
                    className="flex-1 accent-[#FFCC5A] cursor-pointer"
                  />
                  <div className="relative w-28 shrink-0">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={ft3}
                      onChange={e => setFt3(e.target.value.replace(/[^0-9.]/g, ''))}
                      placeholder="0"
                      className="w-full h-11 pl-3 pr-9 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-base font-black text-white tabular-nums outline-none"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-white/60">
                      ft³
                    </span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { label: 'Largo (cm)', val: dimL, set: setDimL },
                    { label: 'Ancho (cm)', val: dimW, set: setDimW },
                    { label: 'Alto (cm)', val: dimH, set: setDimH },
                  ].map(d => (
                    <div key={d.label}>
                      <span className="block text-[10.5px] text-white/65 mb-1">{d.label}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={d.val}
                        onChange={e => d.set(e.target.value.replace(/[^0-9.]/g, ''))}
                        className="w-full h-10 px-3 rounded-xl bg-white/10 border border-white/20 focus:border-[#FFCC5A] text-sm font-bold text-white tabular-nums outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {origin === 'China' && (
            <div className="p-3.5 rounded-xl bg-[#FFCC5A]/15 border border-[#FFCC5A]/40 text-xs text-[#FFCC5A] flex items-start gap-2.5">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>
                Para envíos desde China es indispensable validar el producto con un agente de JRS Cargo antes de enviarlo a bodega.
              </span>
            </div>
          )}
        </div>

        {/* Tarjeta de resultado en tiempo real (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-[#061C29]/90 border border-white/15 p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-white/70 pb-3 border-b border-white/10">
              <span>{originLabel}</span>
              <span className="font-bold text-[#FFCC5A]">
                ${result.rate} {result.unitLabel}
              </span>
            </div>

            <div>
              <span className="text-xs font-semibold text-white/65">Estimado de transporte</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-white tabular-nums">
                  ${result.usd.toFixed(2)}
                </span>
                <span className="text-sm font-bold text-[#FFCC5A]">USD</span>
              </div>
              <p className="text-xs text-white/70 mt-1.5 tabular-nums">
                ≈ ₡{result.crc.toLocaleString('es-CR')} CRC · T.C. ₡{exchangeRate}
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10 text-xs">
              <div className="flex items-center justify-between text-white/80">
                <span>Medida aplicada</span>
                <span className="font-bold text-white tabular-nums">{result.detail}</span>
              </div>
              <div className="flex items-center justify-between text-white/80">
                <span>Tránsito estimado</span>
                <span className="font-bold text-[#FFCC5A]">{result.eta}</span>
              </div>
              <div className="flex items-center justify-between text-white/80">
                <span>Apertura de casillero</span>
                <span className="font-bold text-emerald-300">Gratis ($0)</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 rounded-xl bg-[#FF5062] hover:bg-[#ff3b4f] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg transition-colors"
            >
              <Phone size={15} />
              <span>Confirmar cotización por WhatsApp</span>
            </a>
            <Link
              href="/portal/registro"
              className="w-full h-10 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Crear mi casillero gratis</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
