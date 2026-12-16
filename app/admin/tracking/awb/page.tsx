'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Plane,
  Search,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  Globe,
  Tag,
} from 'lucide-react';

interface AirlineInfo {
  name: string;
  code: string;
  color: string;
  buildUrl?: (prefix: string, serial: string) => string;
  portalName?: string;
}

const AIRLINE_PREFIXES: Record<string, AirlineInfo> = {
  '729': {
    name: 'Avianca Cargo (Tampa)',
    code: 'QT',
    color: 'bg-rose-50 text-rose-700 border-rose-200',
    portalName: 'Avianca Cargo',
    buildUrl: (p, s) => `https://cargoapps.aviancacargo.com/#/e-tracking/details/${p}-${s}`,
  },
  '134': {
    name: 'Avianca Cargo',
    code: 'AV',
    color: 'bg-rose-50 text-rose-700 border-rose-200',
    portalName: 'Avianca Cargo',
    buildUrl: (p, s) => `https://cargoapps.aviancacargo.com/#/e-tracking/details/${p}-${s}`,
  },
  '547': {
    name: 'Avianca Cargo (AeroUnion)',
    code: '6R',
    color: 'bg-rose-50 text-rose-700 border-rose-200',
    portalName: 'Avianca Cargo',
    buildUrl: (p, s) => `https://cargoapps.aviancacargo.com/#/e-tracking/details/${p}-${s}`,
  },
  '992': {
    name: 'DHL Aviation (Aero Expreso)',
    code: 'D5',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    portalName: 'DHL Aviation',
    buildUrl: (p, s) => `https://aviationcargo.dhl.com/track/${p}${s}`,
  },
  '155': {
    name: 'DHL Aviation',
    code: 'D0',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    portalName: 'DHL Aviation',
    buildUrl: (p, s) => `https://aviationcargo.dhl.com/track/${p}${s}`,
  },
  '615': {
    name: 'DHL Aviation (EAT)',
    code: 'QY',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    portalName: 'DHL Aviation',
    buildUrl: (p, s) => `https://aviationcargo.dhl.com/track/${p}${s}`,
  },
  '936': {
    name: 'DHL Aviation',
    code: 'ES',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    portalName: 'DHL Aviation',
    buildUrl: (p, s) => `https://aviationcargo.dhl.com/track/${p}${s}`,
  },
  '810': {
    name: 'Amerijet International',
    code: 'M6',
    color: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  '230': {
    name: 'Copa Airlines Cargo',
    code: 'CM',
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  '001': {
    name: 'American Airlines Cargo',
    code: 'AA',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  '016': {
    name: 'United Cargo',
    code: 'UA',
    color: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  '006': {
    name: 'Delta Cargo',
    code: 'DL',
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  '145': {
    name: 'LATAM Cargo',
    code: 'LA',
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  '075': {
    name: 'Iberia / IAG Cargo',
    code: 'IB',
    color: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  '057': {
    name: 'Air France KLM Cargo',
    code: 'AF',
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  '020': {
    name: 'Lufthansa Cargo',
    code: 'LH',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  '406': {
    name: 'UPS Air Cargo',
    code: '5X',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  '023': {
    name: 'FedEx Express',
    code: 'FX',
    color: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  '369': {
    name: 'Atlas Air',
    code: '5Y',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  '403': {
    name: 'Polar Air Cargo',
    code: 'PO',
    color: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

interface AwbHistoryItem {
  awb: string;
  compact: string;
  prefix: string;
  serial: string;
  airlineName: string;
  note?: string;
  searchedAt: string;
}

const STORAGE_KEY = 'jrs_awb_history_v1';

function parseAwbInput(raw: string) {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length < 11) {
    return {
      isComplete: false,
      digits,
      prefix: digits.slice(0, 3),
      serial: digits.slice(3, 11),
      formatted: digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3, 11)}` : digits,
      compact: digits.slice(0, 11),
      checkDigitValid: false,
      airline: digits.length >= 3 ? AIRLINE_PREFIXES[digits.slice(0, 3)] || null : null,
    };
  }
  const clean11 = digits.slice(0, 11);
  const prefix = clean11.slice(0, 3);
  const serial = clean11.slice(3, 11);
  const base7 = Number(serial.slice(0, 7));
  const check = Number(serial.slice(7, 8));
  const checkDigitValid = !isNaN(base7) && !isNaN(check) && base7 % 7 === check;

  return {
    isComplete: true,
    digits: clean11,
    prefix,
    serial,
    formatted: `${prefix}-${serial}`,
    compact: clean11,
    checkDigitValid,
    airline: AIRLINE_PREFIXES[prefix] || null,
  };
}

export default function AwbTrackingPage() {
  const [awbInput, setAwbInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [history, setHistory] = useState<AwbHistoryItem[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistHistory = (next: AwbHistoryItem[]) => {
    setHistory(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const parsed = useMemo(() => parseAwbInput(awbInput), [awbInput]);

  const aviancaUrl = parsed.isComplete
    ? `https://cargoapps.aviancacargo.com/#/e-tracking/details/${parsed.prefix}-${parsed.serial}`
    : 'https://cargoapps.aviancacargo.com/#/e-tracking';

  const dhlUrl = parsed.isComplete
    ? `https://aviationcargo.dhl.com/track/${parsed.prefix}${parsed.serial}`
    : 'https://aviationcargo.dhl.com/track';

  const trackTraceUrl = 'https://www.track-trace.com/aircargo';

  const saveToHistory = (prefix: string, serial: string, note?: string) => {
    const formatted = `${prefix}-${serial}`;
    const compact = `${prefix}${serial}`;
    const airlineName = AIRLINE_PREFIXES[prefix]?.name || `Aerolínea (Prefijo ${prefix})`;
    const now = new Date().toLocaleString('es-CR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const filtered = history.filter(item => item.compact !== compact);
    const existing = history.find(item => item.compact === compact);
    const entry: AwbHistoryItem = {
      awb: formatted,
      compact,
      prefix,
      serial,
      airlineName,
      note: (note ?? existing?.note ?? '').trim() || undefined,
      searchedAt: now,
    };
    persistHistory([entry, ...filtered].slice(0, 30));
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleOpenPortal = (portal: 'auto' | 'avianca' | 'dhl' | 'tracktrace', override?: { prefix: string; serial: string; note?: string }) => {
    const p = override?.prefix || parsed.prefix;
    const s = override?.serial || parsed.serial;
    if (!p || !s || p.length < 3 || s.length < 8) return;

    saveToHistory(p, s, override ? override.note : noteInput);

    let url = trackTraceUrl;
    if (portal === 'avianca') {
      url = `https://cargoapps.aviancacargo.com/#/e-tracking/details/${p}-${s}`;
    } else if (portal === 'dhl') {
      url = `https://aviationcargo.dhl.com/track/${p}${s}`;
    } else if (portal === 'tracktrace') {
      copyText(`${p}-${s}`, `tt-${p}${s}`);
      url = trackTraceUrl;
    } else {
      const detected = AIRLINE_PREFIXES[p];
      if (detected?.buildUrl) {
        url = detected.buildUrl(p, s);
      } else {
        copyText(`${p}-${s}`, `auto-${p}${s}`);
        url = trackTraceUrl;
      }
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.isComplete) return;
    handleOpenPortal('auto');
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      item =>
        item.awb.toLowerCase().includes(q) ||
        item.compact.toLowerCase().includes(q) ||
        item.airlineName.toLowerCase().includes(q) ||
        (item.note || '').toLowerCase().includes(q)
    );
  }, [history, historySearch]);

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* Encabezado */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#0B2737] text-[#FACC15] flex items-center justify-center shrink-0 shadow-sm">
            <Plane className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Rastreo Aéreo (AWB)
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-[#12435E] border border-sky-200">
                Avianca · DHL · Track-Trace
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Consulta guías aéreas (Air Waybill) con detección automática de aerolínea y acceso directo al estado del vuelo.
            </p>
          </div>
        </div>
      </div>

      {/* Buscador Principal + Accesos Directos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Número de AWB (11 dígitos)
                </label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={awbInput}
                    onChange={e => setAwbInput(e.target.value)}
                    placeholder="Ej: 729-95962086 o 99216624672"
                    className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#12435E] text-sm font-mono font-bold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Nota / Referencia (Opcional)
                </label>
                <div className="relative">
                  <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={noteInput}
                    onChange={e => setNoteInput(e.target.value)}
                    placeholder="Ej: Vuelo MIA 16/12"
                    className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#12435E] text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Panel de detección automática en tiempo real */}
            {parsed.digits.length >= 3 && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-black text-[#0B2737]">
                      {parsed.formatted}
                    </span>
                    {parsed.airline ? (
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${parsed.airline.color}`}>
                        {parsed.airline.name} ({parsed.airline.code})
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200/70 text-slate-700">
                        Prefijo IATA: {parsed.prefix}
                      </span>
                    )}

                    {parsed.isComplete && (
                      parsed.checkDigitValid ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 size={12} /> AWB válido (Mod-7)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <AlertTriangle size={12} /> Verificar último dígito
                        </span>
                      )
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {parsed.isComplete
                      ? 'Listo para abrir directamente en el portal oficial de la aerolínea.'
                      : `Faltan ${11 - parsed.digits.length} dígitos para completar el AWB de 11 dígitos.`}
                  </p>
                </div>

                {parsed.isComplete && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(parsed.formatted, 'fmt')}
                      className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'fmt' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      <span>{parsed.formatted}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(parsed.compact, 'cmp')}
                      className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'cmp' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      <span>Sin guión</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Botones de acción */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 pt-1">
              <button
                type="submit"
                disabled={!parsed.isComplete}
                className="h-10 px-4 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm transition-colors"
              >
                <Plane size={14} />
                <span>
                  {parsed.airline?.portalName
                    ? `Rastrear en ${parsed.airline.portalName}`
                    : 'Rastrear AWB'}
                </span>
                <ExternalLink size={12} />
              </button>

              <button
                type="button"
                disabled={!parsed.isComplete}
                onClick={() => handleOpenPortal('avianca')}
                className="h-10 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors"
              >
                <span>Avianca Cargo</span>
                <ExternalLink size={12} />
              </button>

              <button
                type="button"
                disabled={!parsed.isComplete}
                onClick={() => handleOpenPortal('dhl')}
                className="h-10 px-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors"
              >
                <span>DHL Aviation</span>
                <ExternalLink size={12} />
              </button>

              <button
                type="button"
                disabled={!parsed.isComplete}
                onClick={() => handleOpenPortal('tracktrace')}
                className="h-10 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 transition-colors"
                title="Copia tu AWB y abre Track-Trace Air Cargo"
              >
                <Globe size={13} />
                <span>Track-Trace</span>
                <ExternalLink size={12} />
              </button>
            </div>
          </form>
        </div>

        {/* Columna derecha: Portales directos y referencia rápida de prefijos */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Portales de carga aérea
            </h2>
            <div className="space-y-2">
              <a
                href={aviancaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl border border-slate-200/80 hover:border-rose-300 hover:bg-rose-50/40 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Avianca Cargo e-Tracking</p>
                  <p className="text-[11px] text-slate-500 truncate">Prefijos: 729 · 134 · 547</p>
                </div>
                <ExternalLink size={14} className="text-rose-600 shrink-0" />
              </a>

              <a
                href={dhlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl border border-slate-200/80 hover:border-amber-300 hover:bg-amber-50/40 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">DHL Aviation Cargo</p>
                  <p className="text-[11px] text-slate-500 truncate">Prefijos: 992 · 155 · 615</p>
                </div>
                <ExternalLink size={14} className="text-amber-700 shrink-0" />
              </a>

              <a
                href={trackTraceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:bg-sky-50/40 flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">Track-Trace Air Cargo</p>
                  <p className="text-[11px] text-slate-500 truncate">Más de 230 aerolíneas globales</p>
                </div>
                <ExternalLink size={14} className="text-[#12435E] shrink-0" />
              </a>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
            Al abrir <strong className="text-slate-600">Track-Trace</strong>, el AWB se copia automáticamente para pegarlo directo.
          </p>
        </div>
      </div>

      {/* Historial de AWBs consultados */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock size={15} className="text-[#12435E]" />
            <h2 className="text-sm font-bold text-slate-900">
              Historial de AWBs consultados ({history.length})
            </h2>
          </div>

          {history.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={e => setHistorySearch(e.target.value)}
                  placeholder="Filtrar AWB, aerolínea o nota..."
                  className="h-8 pl-8 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#12435E] outline-none w-52 sm:w-64"
                />
              </div>
              <button
                type="button"
                onClick={() => persistHistory([])}
                className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">AWB</th>
                <th className="py-2.5 px-3">Aerolínea</th>
                <th className="py-2.5 px-3">Nota</th>
                <th className="py-2.5 px-3">Última consulta</th>
                <th className="py-2.5 px-4 text-right">Abrir en</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map(item => {
                const info = AIRLINE_PREFIXES[item.prefix];
                return (
                  <tr key={item.compact} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setAwbInput(item.awb);
                          setNoteInput(item.note || '');
                        }}
                        className="font-mono font-bold text-[#0B2737] hover:underline cursor-pointer"
                      >
                        {item.awb}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          info?.color || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {item.airlineName}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 max-w-[220px] truncate">
                      {item.note || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 tabular-nums whitespace-nowrap">
                      {item.searchedAt}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenPortal('avianca', item)}
                          className="h-7 px-2 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] cursor-pointer"
                        >
                          Avianca
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPortal('dhl', item)}
                          className="h-7 px-2 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px] cursor-pointer"
                        >
                          DHL
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenPortal('tracktrace', item)}
                          className="h-7 px-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
                        >
                          Track-Trace
                        </button>
                        <button
                          type="button"
                          onClick={() => persistHistory(history.filter(h => h.compact !== item.compact))}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer"
                          title="Eliminar del historial"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    {history.length === 0
                      ? 'Aún no has consultado ningún AWB. Ingresa uno arriba (ej. 729-95962086 o 99216624672) para comenzar.'
                      : 'No hay AWBs que coincidan con tu búsqueda.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
