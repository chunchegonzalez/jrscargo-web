'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Loader2,
  Warehouse,
  Plane,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Download,
  Trash2,
  ClipboardPaste,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import {
  BulkTrackingExportColumn,
  BulkTrackingExportRow,
  generateBulkTrackingXlsx,
} from '@/lib/excel-export';

type BulkStatusCategory =
  | 'worldbox_bodega'
  | 'en_transito'
  | 'bodega_cr'
  | 'entregado'
  | 'no_recibido';

type BulkTrackingResultItem = {
  input: string;
  matchedTracking?: string;
  statusCategory: BulkStatusCategory;
  statusLabel: string;
  clientName?: string;
  company?: string;
  originWarehouse?: string;
  weight?: string;
  manifestCode?: string;
  manifestAwb?: string;
  description?: string;
  updatedAt?: string;
};

type BulkSummary = {
  total: number;
  worldbox_bodega: number;
  en_transito: number;
  bodega_cr: number;
  entregado: number;
  no_recibido: number;
};

function parseTrackingList(raw: string): string[] {
  const tokens = raw
    .split(/[\r\n,;\t\s]+/)
    .map(t => t.trim())
    .filter(t => t.length >= 4);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const t of tokens) {
    const key = t.toUpperCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(t);
  }
  return unique;
}

const ALL_EXPORT_COLUMNS: BulkTrackingExportColumn[] = [
  { key: 'tracking', label: 'Tracking', width: 32 },
  { key: 'status', label: 'Estado', width: 24 },
  { key: 'client', label: 'Cliente / Consignatario', width: 28 },
  { key: 'company', label: 'Empresa', width: 20 },
  { key: 'origin', label: 'Bodega / Origen', width: 18 },
  { key: 'weight', label: 'Peso', width: 14 },
  { key: 'manifest', label: 'Manifiesto / AWB', width: 20 },
  { key: 'description', label: 'Descripción', width: 32 },
];

const STATUS_EXPORT_OPTIONS: Array<{ key: BulkStatusCategory; label: string }> = [
  { key: 'worldbox_bodega', label: 'Recibido en Bodega Miami' },
  { key: 'en_transito', label: 'En Tránsito a CR' },
  { key: 'bodega_cr', label: 'En Bodega CR' },
  { key: 'entregado', label: 'Entregados en CR' },
  { key: 'no_recibido', label: 'Aún no recibidos' },
];

export default function BulkTrackingPanel({
  onInspectTracking,
}: {
  onInspectTracking: (tracking: string) => void;
}) {
  const [rawInput, setRawInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifyingMissing, setVerifyingMissing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [error, setError] = useState('');
  const [apiWarning, setApiWarning] = useState('');
  const [results, setResults] = useState<BulkTrackingResultItem[]>([]);
  const [summary, setSummary] = useState<BulkSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | BulkStatusCategory | 'cr_all'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [copiedFiltered, setCopiedFiltered] = useState(false);

  // Modal de exportación personalizada a Excel (.xlsx)
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportStatuses, setExportStatuses] = useState<Record<BulkStatusCategory, boolean>>({
    worldbox_bodega: true,
    en_transito: true,
    bodega_cr: true,
    entregado: true,
    no_recibido: true,
  });
  const [exportCols, setExportCols] = useState<Record<BulkTrackingExportColumn['key'], boolean>>({
    tracking: true,
    status: true,
    client: true,
    company: true,
    origin: true,
    weight: true,
    manifest: true,
    description: true,
  });

  const parsedTrackings = useMemo(() => parseTrackingList(rawInput), [rawInput]);

  const computeSummary = (list: BulkTrackingResultItem[]): BulkSummary => ({
    total: list.length,
    worldbox_bodega: list.filter(r => r.statusCategory === 'worldbox_bodega').length,
    en_transito: list.filter(r => r.statusCategory === 'en_transito').length,
    bodega_cr: list.filter(r => r.statusCategory === 'bodega_cr').length,
    entregado: list.filter(r => r.statusCategory === 'entregado').length,
    no_recibido: list.filter(r => r.statusCategory === 'no_recibido').length,
  });

  const runBulkLookup = async (opts?: { forceRefresh?: boolean; verifyMissing?: boolean }) => {
    if (parsedTrackings.length === 0) {
      setError('Pega al menos un número de tracking para consultar.');
      return;
    }
    if (opts?.verifyMissing) {
      setVerifyingMissing(true);
    } else {
      setLoading(true);
    }
    setError('');
    setApiWarning('');
    setProgressPct(8);
    setProgressLabel(
      `Consultando ${parsedTrackings.length} trackings en Worldbox e inventario CR...`
    );

    try {
      // Fase 1: cruce instantáneo contra Worldbox /packages e inventario CR
      let workingResults: BulkTrackingResultItem[] = [];
      if (opts?.verifyMissing && results.length > 0) {
        workingResults = [...results];
        setProgressPct(25);
      } else {
        const res = await fetch('/api/tracking/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trackings: parsedTrackings,
            forceRefresh: Boolean(opts?.forceRefresh),
            verifyMissing: false,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.error || 'No se pudo consultar la lista de trackings.');
          return;
        }
        workingResults = Array.isArray(data.results) ? data.results : [];
        setResults(workingResults);
        setSummary(computeSummary(workingResults));
        setApiWarning(data.apiWarning || '');
        setStatusFilter('all');
        setProgressPct(35);
      }

      // Fase 2: verificar en lotes de 15 los trackings aún no encontrados contra /tracking/{number}
      const missingTrackings = workingResults
        .filter(r => r.statusCategory === 'no_recibido')
        .map(r => r.input);

      if (missingTrackings.length === 0) {
        setProgressPct(100);
        setProgressLabel('Consulta completada al 100%.');
        return;
      }

      const CHUNK_SIZE = 15;
      let checked = 0;
      const basePct = opts?.verifyMissing ? 25 : 35;

      for (let start = 0; start < missingTrackings.length; start += CHUNK_SIZE) {
        const chunk = missingTrackings.slice(start, start + CHUNK_SIZE);
        setProgressLabel(
          `Verificando recepción en Bodega Miami: ${checked} de ${missingTrackings.length}...`
        );

        const chunkRes = await fetch('/api/tracking/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trackings: chunk,
            forceRefresh: Boolean(opts?.forceRefresh),
            verifyMissing: true,
          }),
        });
        const chunkData = await chunkRes.json().catch(() => null);
        if (chunkRes.ok && chunkData?.success && Array.isArray(chunkData.results)) {
          const updatesMap = new Map<string, BulkTrackingResultItem>();
          for (const item of chunkData.results as BulkTrackingResultItem[]) {
            updatesMap.set(item.input.toUpperCase(), item);
          }
          workingResults = workingResults.map(row => {
            const updated = updatesMap.get(row.input.toUpperCase());
            return updated || row;
          });
          setResults(workingResults);
          setSummary(computeSummary(workingResults));
        }

        checked = Math.min(missingTrackings.length, start + chunk.length);
        const pct = Math.min(
          100,
          basePct + Math.round((checked / missingTrackings.length) * (100 - basePct))
        );
        setProgressPct(pct);
      }

      setProgressPct(100);
      setProgressLabel('Consulta completada al 100%.');
    } catch {
      setError('Error de conexión al consultar los trackings.');
    } finally {
      setLoading(false);
      setVerifyingMissing(false);
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setRawInput(prev => (prev.trim() ? `${prev.trim()}\n${text.trim()}` : text.trim()));
      }
    } catch {
      // ignore clipboard permission denied
    }
  };

  const filteredResults = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return results.filter(r => {
      if (statusFilter === 'cr_all') {
        if (r.statusCategory !== 'bodega_cr' && r.statusCategory !== 'entregado') return false;
      } else if (statusFilter !== 'all' && r.statusCategory !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.input.toLowerCase().includes(q) ||
        (r.matchedTracking || '').toLowerCase().includes(q) ||
        (r.clientName || '').toLowerCase().includes(q) ||
        (r.company || '').toLowerCase().includes(q) ||
        (r.manifestAwb || '').toLowerCase().includes(q) ||
        (r.manifestCode || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
      );
    });
  }, [results, statusFilter, searchFilter]);

  const handleCopyFiltered = async () => {
    if (filteredResults.length === 0) return;
    const text = filteredResults.map(r => r.input).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFiltered(true);
      setTimeout(() => setCopiedFiltered(false), 2000);
    } catch {
      // ignore
    }
  };

  const openExportModal = () => {
    // Preseleccionar los estados según el filtro activo actual (el usuario puede ajustarlo libremente)
    if (statusFilter === 'all') {
      setExportStatuses({
        worldbox_bodega: true,
        en_transito: true,
        bodega_cr: true,
        entregado: true,
        no_recibido: true,
      });
    } else if (statusFilter === 'cr_all') {
      setExportStatuses({
        worldbox_bodega: false,
        en_transito: false,
        bodega_cr: true,
        entregado: true,
        no_recibido: false,
      });
    } else {
      setExportStatuses({
        worldbox_bodega: statusFilter === 'worldbox_bodega',
        en_transito: statusFilter === 'en_transito',
        bodega_cr: statusFilter === 'bodega_cr',
        entregado: statusFilter === 'entregado',
        no_recibido: statusFilter === 'no_recibido',
      });
    }
    setExportModalOpen(true);
  };

  const rowsToExport = useMemo(
    () => results.filter(r => exportStatuses[r.statusCategory]),
    [results, exportStatuses]
  );

  const selectedExportColumns = useMemo(
    () => ALL_EXPORT_COLUMNS.filter(c => exportCols[c.key]),
    [exportCols]
  );

  const handleConfirmExcelExport = () => {
    if (rowsToExport.length === 0 || selectedExportColumns.length === 0) return;
    const exportRows: BulkTrackingExportRow[] = rowsToExport.map(r => ({
      tracking: r.input,
      status: r.statusLabel,
      client: r.clientName || '',
      company: r.company || '',
      origin: r.originWarehouse || '',
      weight: r.weight || '',
      manifest: r.manifestAwb || r.manifestCode || '',
      description: r.description || '',
    }));
    const activeLabels = STATUS_EXPORT_OPTIONS.filter(opt => exportStatuses[opt.key]).map(opt => opt.label);
    const subtitle =
      activeLabels.length === STATUS_EXPORT_OPTIONS.length
        ? 'Todos los estados'
        : activeLabels.join(', ');
    generateBulkTrackingXlsx(exportRows, selectedExportColumns, subtitle);
    setExportModalOpen(false);
  };

  const renderBadge = (cat: BulkStatusCategory, label: string) => {
    if (cat === 'en_transito') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <Plane size={11} />
          {label}
        </span>
      );
    }
    if (cat === 'worldbox_bodega') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#0B2737] border border-sky-200 whitespace-nowrap">
          <Warehouse size={11} />
          {label}
        </span>
      );
    }
    if (cat === 'bodega_cr' || cat === 'entregado') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
          <CheckCircle2 size={11} />
          {label}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
        <Clock size={11} />
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Caja de pegado masivo */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Pegar lista de trackings</h2>
            <p className="text-xs text-slate-500">
              Pega uno por línea o separados por comas/espacios (hasta 1,000 trackings por consulta).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePasteClipboard}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardPaste size={13} />
              <span>Pegar</span>
            </button>
            {rawInput && (
              <button
                type="button"
                onClick={() => {
                  setRawInput('');
                  setResults([]);
                  setSummary(null);
                  setError('');
                  setApiWarning('');
                }}
                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Limpiar</span>
              </button>
            )}
          </div>
        </div>

        <textarea
          rows={6}
          value={rawInput}
          onChange={e => setRawInput(e.target.value)}
          placeholder={'TBA336768304135\n1ZX272710390478171\n9622001900009798163000385058085962\n...'}
          className="w-full p-3 bg-slate-50/70 focus:bg-white rounded-lg border border-slate-200 focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/15 focus:outline-none text-xs font-mono text-slate-900 placeholder:text-slate-400 resize-y"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-xs text-slate-500">
            Trackings únicos detectados:{' '}
            <strong className="text-slate-900 tabular-nums">{parsedTrackings.length}</strong>
          </p>
          <div className="flex items-center gap-2">
            {results.length > 0 && (
              <button
                type="button"
                disabled={loading || verifyingMissing || parsedTrackings.length === 0}
                onClick={() => runBulkLookup({ forceRefresh: true })}
                className="h-10 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Forzar consulta fresca a Worldbox y Bodega CR"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                <span>Refrescar</span>
              </button>
            )}
            <button
              type="button"
              disabled={loading || verifyingMissing || parsedTrackings.length === 0}
              onClick={() => runBulkLookup()}
              className="h-10 px-5 rounded-lg bg-[#0B2737] hover:bg-brand-blue text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
              <span>
                {loading
                  ? 'Consultando...'
                  : `Consultar ${parsedTrackings.length > 0 ? `(${parsedTrackings.length})` : 'lista'}`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Barra de porcentaje de progreso en vivo */}
      {(loading || verifyingMissing) && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 inline-flex items-center gap-2">
              <Loader2 size={14} className="animate-spin text-[#0B2737]" />
              <span>{progressLabel || 'Consultando trackings...'}</span>
            </span>
            <span className="font-extrabold text-[#0B2737] tabular-nums">{progressPct}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0B2737] via-[#12435E] to-emerald-600 transition-all duration-300 ease-out"
              style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {apiWarning && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0 text-amber-600" />
          <span>{apiWarning}</span>
        </div>
      )}

      {/* KPIs interactivos de resumen */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-sm'
                : 'bg-white border-slate-200/80 hover:border-slate-300'
            }`}
          >
            <span className={`text-[10.5px] font-bold uppercase tracking-wider ${statusFilter === 'all' ? 'text-slate-300' : 'text-slate-500'}`}>
              Total consultados
            </span>
            <p className="text-2xl font-extrabold mt-1 tabular-nums">{summary.total}</p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'worldbox_bodega' ? 'all' : 'worldbox_bodega')}
            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'worldbox_bodega'
                ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-sm'
                : 'bg-white border-slate-200/80 hover:border-sky-300'
            }`}
          >
            <span className={`text-[10.5px] font-bold uppercase tracking-wider ${statusFilter === 'worldbox_bodega' ? 'text-sky-200' : 'text-sky-700'}`}>
              Recibido en Bodega Miami
            </span>
            <p className={`text-2xl font-extrabold mt-1 tabular-nums ${statusFilter === 'worldbox_bodega' ? 'text-white' : 'text-[#0B2737]'}`}>
              {summary.worldbox_bodega}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'en_transito' ? 'all' : 'en_transito')}
            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'en_transito'
                ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-sm'
                : 'bg-white border-slate-200/80 hover:border-amber-300'
            }`}
          >
            <span className={`text-[10.5px] font-bold uppercase tracking-wider ${statusFilter === 'en_transito' ? 'text-amber-200' : 'text-amber-700'}`}>
              En Tránsito a CR
            </span>
            <p className={`text-2xl font-extrabold mt-1 tabular-nums ${statusFilter === 'en_transito' ? 'text-white' : 'text-amber-600'}`}>
              {summary.en_transito}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'cr_all' ? 'all' : 'cr_all')}
            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'cr_all'
                ? 'bg-[#0B2737] text-white border-[#0B2737] shadow-sm'
                : 'bg-white border-slate-200/80 hover:border-emerald-300'
            }`}
          >
            <span className={`text-[10.5px] font-bold uppercase tracking-wider ${statusFilter === 'cr_all' ? 'text-emerald-200' : 'text-emerald-700'}`}>
              Bodega CR / Entregados
            </span>
            <p className={`text-2xl font-extrabold mt-1 tabular-nums ${statusFilter === 'cr_all' ? 'text-white' : 'text-emerald-700'}`}>
              {summary.bodega_cr + summary.entregado}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter(statusFilter === 'no_recibido' ? 'all' : 'no_recibido')}
            className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
              statusFilter === 'no_recibido'
                ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
                : 'bg-white border-slate-200/80 hover:border-rose-300'
            }`}
          >
            <span className={`text-[10.5px] font-bold uppercase tracking-wider ${statusFilter === 'no_recibido' ? 'text-rose-100' : 'text-rose-700'}`}>
              Aún no recibidos
            </span>
            <p className={`text-2xl font-extrabold mt-1 tabular-nums ${statusFilter === 'no_recibido' ? 'text-white' : 'text-rose-600'}`}>
              {summary.no_recibido}
            </p>
          </button>
        </div>
      )}

      {/* Tabla de resultados */}
      {results.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="p-3.5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-2.5 bg-slate-50/50">
            <div className="relative flex-1 max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchFilter}
                onChange={e => setSearchFilter(e.target.value)}
                placeholder="Filtrar resultados por tracking, cliente o manifiesto..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {summary && summary.no_recibido > 0 && (
                <button
                  type="button"
                  disabled={verifyingMissing || loading}
                  onClick={() => runBulkLookup({ verifyMissing: true })}
                  className="h-9 px-3 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Consulta directamente /tracking en Worldbox para los paquetes marcados como Aún no recibidos (hasta 30 por vez)"
                >
                  {verifyingMissing ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                  <span>
                    {verifyingMissing ? 'Verificando...' : `Verificar no recibidos (${Math.min(summary.no_recibido, 30)})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyFiltered}
                disabled={filteredResults.length === 0}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {copiedFiltered ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                <span>{copiedFiltered ? 'Copiados' : `Copiar (${filteredResults.length})`}</span>
              </button>

              <button
                type="button"
                onClick={openExportModal}
                disabled={results.length === 0}
                className="h-9 px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <FileSpreadsheet size={14} />
                <span>Exportar Excel</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">#</th>
                  <th className="py-2.5 px-4">Tracking</th>
                  <th className="py-2.5 px-4">Estado</th>
                  <th className="py-2.5 px-4">Cliente / Consignatario</th>
                  <th className="py-2.5 px-4">Empresa</th>
                  <th className="py-2.5 px-4">Peso</th>
                  <th className="py-2.5 px-4">Manifiesto / AWB</th>
                  <th className="py-2.5 px-4 text-right">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredResults.map((row, idx) => (
                  <tr key={`${row.input}-${idx}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-4 text-slate-400 tabular-nums">{idx + 1}</td>
                    <td className="py-2.5 px-4">
                      <p className="font-mono font-bold text-slate-900 break-all">{row.input}</p>
                      {row.description && (
                        <p className="text-[11px] text-slate-500 truncate max-w-[240px]">{row.description}</p>
                      )}
                    </td>
                    <td className="py-2.5 px-4">{renderBadge(row.statusCategory, row.statusLabel)}</td>
                    <td className="py-2.5 px-4 text-slate-700 font-medium">
                      {row.clientName || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {row.company || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                      {row.weight || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                      {row.manifestAwb || row.manifestCode || <span className="text-slate-400">—</span>}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onInspectTracking(row.matchedTracking || row.input)}
                        className="h-7 px-2.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ExternalLink size={11} />
                        <span>Ver</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal elegir qué exportar a Excel (.xlsx) */}
      {exportModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setExportModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-[#0B2737] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet size={18} className="text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold">Exportar a Excel (.xlsx)</h3>
                  <p className="text-[11px] text-slate-300">
                    Elige los estados y columnas que deseas incluir en tu archivo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[75dvh] overflow-y-auto">
              {/* Selección de estados */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    1. Estados a incluir
                  </p>
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() =>
                        setExportStatuses({
                          worldbox_bodega: true,
                          en_transito: true,
                          bodega_cr: true,
                          entregado: true,
                          no_recibido: true,
                        })
                      }
                      className="text-brand-blue hover:underline cursor-pointer"
                    >
                      Todos
                    </button>
                    <span className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        setExportStatuses({
                          worldbox_bodega: false,
                          en_transito: false,
                          bodega_cr: false,
                          entregado: false,
                          no_recibido: false,
                        })
                      }
                      className="text-slate-500 hover:underline cursor-pointer"
                    >
                      Ninguno
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STATUS_EXPORT_OPTIONS.map(opt => {
                    const count = summary ? summary[opt.key] : 0;
                    const checked = exportStatuses[opt.key];
                    return (
                      <label
                        key={opt.key}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-emerald-50/70 border-emerald-200 text-slate-900 font-semibold'
                            : 'bg-slate-50/70 border-slate-200 text-slate-600'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={e =>
                              setExportStatuses(prev => ({ ...prev, [opt.key]: e.target.checked }))
                            }
                            className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-500"
                          />
                          <span>{opt.label}</span>
                        </span>
                        <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold tabular-nums text-slate-700">
                          {count}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Selección de columnas */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    2. Columnas del Excel
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setExportCols({
                        tracking: true,
                        status: true,
                        client: true,
                        company: true,
                        origin: true,
                        weight: true,
                        manifest: true,
                        description: true,
                      })
                    }
                    className="text-[11px] font-semibold text-brand-blue hover:underline cursor-pointer"
                  >
                    Marcar todas
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {ALL_EXPORT_COLUMNS.map(col => {
                    const checked = exportCols[col.key];
                    return (
                      <label
                        key={col.key}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-slate-900/5 border-slate-300 text-slate-900 font-semibold'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e =>
                            setExportCols(prev => ({ ...prev, [col.key]: e.target.checked }))
                          }
                          className="w-4 h-4 rounded border-slate-300 text-[#0B2737] focus:ring-[#0B2737]"
                        />
                        <span>{col.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                Se exportarán{' '}
                <strong className="text-slate-900 tabular-nums">{rowsToExport.length}</strong>{' '}
                {rowsToExport.length === 1 ? 'tracking' : 'trackings'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setExportModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={rowsToExport.length === 0 || selectedExportColumns.length === 0}
                  onClick={handleConfirmExcelExport}
                  className="h-9 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Download size={13} />
                  <span>Descargar .xlsx</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
