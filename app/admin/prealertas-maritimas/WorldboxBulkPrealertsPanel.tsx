'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ship,
  Plane,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Play,
  Square,
  RotateCw,
  LogIn,
  LogOut,
  Trash2,
  Calendar,
  Lock,
  FileSpreadsheet,
  RefreshCw,
  ClipboardPaste,
  Download,
  Info,
} from 'lucide-react';
import {
  extractMaritimePrealertsFromRows,
  parseDelimitedText,
  readSpreadsheetRows,
} from '@/lib/xlsx-reader';
import { generatePrealertTemplateXlsx } from '@/lib/excel-export';

export type WorldboxPrealertMode = 'maritimo' | 'aereo';

type RowStatus = 'pending' | 'already_exists' | 'creating' | 'created' | 'error';

type QueueRow = {
  id: string;
  trackingNumber: string;
  courier: string;
  occurrences: number;
  selected: boolean;
  status: RowStatus;
  errorMessage?: string;
};

const WB_SESSION_STORAGE_KEY = 'jrs_wb_maritime_session';

function getDefaultExpectedDate(): string {
  const now = new Date();
  const cr = new Date(now.getTime() - 6 * 60 * 60 * 1000);
  cr.setUTCDate(cr.getUTCDate() + 1);
  return cr.toISOString().slice(0, 10);
}

export default function WorldboxBulkPrealertsPanel({
  mode,
}: {
  mode: WorldboxPrealertMode;
}) {
  const isMaritime = mode === 'maritimo';

  // 1. Sesión Worldbox
  const [wbIdentifier, setWbIdentifier] = useState('');
  const [wbPassword, setWbPassword] = useState('');
  const [wbToken, setWbToken] = useState('');
  const [wbUserLabel, setWbUserLabel] = useState('');
  const [connectingWb, setConnectingWb] = useState(false);
  const [autoConnecting, setAutoConnecting] = useState(false);
  const [wbAuthError, setWbAuthError] = useState('');
  const [existingSet, setExistingSet] = useState<Set<string>>(new Set());
  const [syncingExisting, setSyncingExisting] = useState(false);

  // 2. Configuración del lote
  const [expectedDate, setExpectedDate] = useState(getDefaultExpectedDate);
  const [createdDate, setCreatedDate] = useState('');
  const [consignatario, setConsignatario] = useState('');
  const [fileName, setFileName] = useState('');
  const [totalRowsRead, setTotalRowsRead] = useState(0);
  const [parseError, setParseError] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // 3. Cola y ejecución 1x1
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [running, setRunning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
  const stopRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const tryAutoConnectWb = async () => {
    setAutoConnecting(true);
    setWbAuthError('');
    try {
      const res = await fetch('/api/admin/worldbox-prealerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'auto_login' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.token) {
        const label = data.user?.email || data.user?.name || 'Worldbox';
        setWbToken(data.token);
        setWbUserLabel(label);
        try {
          sessionStorage.setItem(
            WB_SESSION_STORAGE_KEY,
            JSON.stringify({ token: data.token, label })
          );
        } catch {
          // ignore
        }
        const nextSet = new Set<string>(
          Array.isArray(data.existingTrackings)
            ? (data.existingTrackings as string[]).map(t => t.toUpperCase())
            : []
        );
        setExistingSet(nextSet);
        setRows(prev => applyExistingFlags(nextSet, prev));
      }
    } catch {
      // Fall back to manual form if auto_login fails
    } finally {
      setAutoConnecting(false);
    }
  };

  // Restaurar sesión Worldbox de esta pestaña o conectar automáticamente con las credenciales de Vercel
  useEffect(() => {
    let restored = false;
    try {
      const saved = sessionStorage.getItem(WB_SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { token?: string; label?: string };
        if (parsed?.token) {
          restored = true;
          setWbToken(parsed.token);
          setWbUserLabel(parsed.label || 'Worldbox');
          syncExistingTrackings(parsed.token);
        }
      }
    } catch {
      // ignore
    }
    if (!restored) {
      void tryAutoConnectWb();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyExistingFlags = (
    nextExisting: Set<string>,
    currentRows: QueueRow[]
  ): QueueRow[] =>
    currentRows.map(row => {
      if (row.status === 'created' || row.status === 'creating') return row;
      const exists = nextExisting.has(row.trackingNumber.toUpperCase());
      const nextStatus: RowStatus = exists ? 'already_exists' : 'pending';
      return {
        ...row,
        status: nextStatus,
        selected: exists ? false : row.selected,
      };
    });

  const syncExistingTrackings = async (tokenToUse: string) => {
    if (!tokenToUse) return;
    setSyncingExisting(true);
    try {
      const res = await fetch('/api/admin/worldbox-prealerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check_existing', wbToken: tokenToUse }),
      });
      const data = await res.json();
      if (data.tokenExpired) {
        handleDisconnectWb();
        setWbAuthError('Tu sesión de Worldbox expiró. Vuelve a iniciar sesión.');
        return;
      }
      if (res.ok && data.success && Array.isArray(data.existingTrackings)) {
        const nextSet = new Set<string>(
          (data.existingTrackings as string[]).map(t => t.toUpperCase())
        );
        setExistingSet(nextSet);
        setRows(prev => applyExistingFlags(nextSet, prev));
      }
    } catch {
      // ignore
    } finally {
      setSyncingExisting(false);
    }
  };

  const handleConnectWb = async (e: React.FormEvent) => {
    e.preventDefault();
    setWbAuthError('');
    if (!wbIdentifier.trim() || !wbPassword) {
      setWbAuthError('Ingresa tu correo/usuario y contraseña de Worldbox.');
      return;
    }
    setConnectingWb(true);
    try {
      const res = await fetch('/api/admin/worldbox-prealerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          identifier: wbIdentifier.trim(),
          password: wbPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.token) {
        setWbAuthError(data.error || 'No se pudo iniciar sesión en Worldbox.');
        return;
      }
      const label = data.user?.email || data.user?.name || wbIdentifier.trim();
      setWbToken(data.token);
      setWbUserLabel(label);
      setWbPassword('');
      try {
        sessionStorage.setItem(
          WB_SESSION_STORAGE_KEY,
          JSON.stringify({ token: data.token, label })
        );
      } catch {
        // ignore
      }
      const nextSet = new Set<string>(
        Array.isArray(data.existingTrackings)
          ? (data.existingTrackings as string[]).map(t => t.toUpperCase())
          : []
      );
      setExistingSet(nextSet);
      setRows(prev => applyExistingFlags(nextSet, prev));
    } catch {
      setWbAuthError('Error de conexión al intentar iniciar sesión en Worldbox.');
    } finally {
      setConnectingWb(false);
    }
  };

  const handleDisconnectWb = () => {
    setWbToken('');
    setWbUserLabel('');
    setExistingSet(new Set());
    try {
      sessionStorage.removeItem(WB_SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const loadRowsFromParsed = (
    items: Array<{ trackingNumber: string; courier: string; occurrences: number }>,
    rowsCount: number,
    sourceLabel: string
  ) => {
    if (items.length === 0) {
      setParseError(
        'No se encontraron números de tracking válidos en el archivo. Verifica que exista la columna "Tracking" o "N.º de seguimiento del transportista".'
      );
      return;
    }
    setParseError('');
    setFileName(sourceLabel);
    setTotalRowsRead(rowsCount);
    const built: QueueRow[] = items.map((item, idx) => {
      const exists = existingSet.has(item.trackingNumber.toUpperCase());
      const nextStatus: RowStatus = exists ? 'already_exists' : 'pending';
      return {
        id: `${mode}-${idx}-${item.trackingNumber}`,
        trackingNumber: item.trackingNumber,
        courier: item.courier || 'Amazon Logistics',
        occurrences: item.occurrences,
        selected: !exists,
        status: nextStatus,
      };
    });
    setRows(built);
    setProgressPct(0);
    setProgressText('');
  };

  const handleFileUpload = async (file: File | null) => {
    if (!file) return;
    setParseError('');
    try {
      const rawRows = await readSpreadsheetRows(file);
      const { totalRowsRead: count, items } = extractMaritimePrealertsFromRows(rawRows);
      loadRowsFromParsed(items, count, file.name);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'No se pudo leer el archivo Excel/CSV.'
      );
    }
  };

  const handleParsePasted = () => {
    if (!pasteText.trim()) return;
    const rawRows = parseDelimitedText(pasteText);
    const { totalRowsRead: count, items } = extractMaritimePrealertsFromRows(rawRows);
    loadRowsFromParsed(items, count, 'Texto pegado');
    setPasteMode(false);
  };

  const selectedPendingRows = useMemo(
    () => rows.filter(r => r.selected && (r.status === 'pending' || r.status === 'error')),
    [rows]
  );

  const failedRows = useMemo(() => rows.filter(r => r.status === 'error'), [rows]);
  const createdCount = useMemo(() => rows.filter(r => r.status === 'created').length, [rows]);
  const existsCount = useMemo(() => rows.filter(r => r.status === 'already_exists').length, [rows]);

  const runQueue = async (targetRows: QueueRow[]) => {
    if (!wbToken) {
      setWbAuthError('Conecta primero tu cuenta de Worldbox para poder crear las prealertas.');
      return;
    }
    if (!expectedDate || !/^\d{4}-\d{2}-\d{2}$/.test(expectedDate)) {
      setParseError('Selecciona una Fecha Estimada de Llegada válida.');
      return;
    }
    if (targetRows.length === 0) return;

    stopRef.current = false;
    setRunning(true);
    setParseError('');
    setProgressPct(0);

    let done = 0;
    const total = targetRows.length;

    for (const item of targetRows) {
      if (stopRef.current) {
        setProgressText(`Detenido por el usuario (${done} de ${total} procesadas).`);
        break;
      }

      setProgressText(`Creando prealerta ${done + 1} de ${total}: ${item.trackingNumber}...`);
      setRows(prev =>
        prev.map(r => (r.id === item.id ? { ...r, status: 'creating', errorMessage: undefined } : r))
      );

      try {
        const res = await fetch('/api/admin/worldbox-prealerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_one',
            wbToken,
            trackingNumber: item.trackingNumber,
            courier: item.courier,
            expectedDate,
            createdDate: createdDate || undefined,
            consignatario: consignatario.trim(),
            tipoEnvio: mode,
            retener: isMaritime,
            notes: isMaritime ? 'MAGAYA JRS CARGO' : '',
            notaRetencion: isMaritime ? 'MAGAYA JRS CARGO' : '',
          }),
        });
        const data = await res.json();

        if (data.tokenExpired) {
          handleDisconnectWb();
          setWbAuthError('La sesión de Worldbox expiró durante el envío. Inicia sesión nuevamente.');
          setRows(prev =>
            prev.map(r => (r.id === item.id ? { ...r, status: 'pending' } : r))
          );
          break;
        }

        if (res.ok && data.success) {
          setExistingSet(prev => {
            const next = new Set(prev);
            next.add(item.trackingNumber.toUpperCase());
            return next;
          });
          setRows(prev =>
            prev.map(r =>
              r.id === item.id
                ? { ...r, status: 'created', selected: false, errorMessage: undefined }
                : r
            )
          );
        } else if (data.alreadyExists) {
          setRows(prev =>
            prev.map(r =>
              r.id === item.id
                ? { ...r, status: 'already_exists', selected: false, errorMessage: undefined }
                : r
            )
          );
        } else {
          setRows(prev =>
            prev.map(r =>
              r.id === item.id
                ? {
                    ...r,
                    status: 'error',
                    errorMessage: data.error || 'Error al guardar en Worldbox',
                  }
                : r
            )
          );
        }
      } catch {
        setRows(prev =>
          prev.map(r =>
            r.id === item.id
              ? { ...r, status: 'error', errorMessage: 'Error de red al conectar con Worldbox' }
              : r
          )
        );
      }

      done++;
      setProgressPct(Math.round((done / total) * 100));
    }

    if (!stopRef.current) {
      setProgressText(`Proceso finalizado: ${done} de ${total} prealertas procesadas.`);
    }
    setRunning(false);
  };

  const toggleAllSelect = (checked: boolean) => {
    setRows(prev =>
      prev.map(r =>
        r.status === 'created' || r.status === 'creating' ? r : { ...r, selected: checked }
      )
    );
  };

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* Encabezado + Estado Worldbox Integrado */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                isMaritime
                  ? 'bg-[#0B2737] text-[#F59E0B]'
                  : 'bg-[#0B2737] text-sky-300'
              }`}
            >
              {isMaritime ? <Ship className="w-5 h-5" /> : <Plane className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {isMaritime ? 'Prealertas Marítimas Masivas' : 'Prealertas Aéreas Masivas'}
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-[#12435E] border border-sky-200">
                  Worldbox Directo
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {isMaritime
                  ? 'Carga tu Excel o pega filas para crear prealertas marítimas en Worldbox automáticamente.'
                  : 'Carga tu Excel con tracking y transportista para crear prealertas aéreas en Worldbox automáticamente.'}
              </p>
            </div>
          </div>

          {wbToken && (
            <div className="flex flex-wrap items-center gap-2 bg-slate-50/90 border border-slate-200/80 rounded-xl px-3 py-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 size={14} className="shrink-0" />
                <span className="truncate max-w-[180px]">{wbUserLabel}</span>
              </span>
              <span className="text-[11px] font-semibold text-slate-500 bg-white border border-slate-200 rounded-md px-2 py-0.5 tabular-nums">
                {existingSet.size} registradas
              </span>
              <div className="h-4 w-px bg-slate-200 hidden sm:block" />
              <button
                type="button"
                disabled={syncingExisting || running}
                onClick={() => syncExistingTrackings(wbToken)}
                className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11.5px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Volver a verificar qué trackings ya existen en Worldbox"
              >
                <RefreshCw size={11} className={syncingExisting ? 'animate-spin' : ''} />
                <span>Sincronizar</span>
              </button>
              <button
                type="button"
                disabled={running}
                onClick={handleDisconnectWb}
                className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-[11.5px] font-semibold text-slate-600 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <LogOut size={11} />
                <span>Salir</span>
              </button>
            </div>
          )}
        </div>

        {/* Formulario de conexión solo si no hay sesión activa */}
        {!wbToken && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            {autoConnecting ? (
              <div className="flex items-center gap-2.5 py-1 text-xs font-semibold text-slate-600">
                <Loader2 size={15} className="animate-spin text-[#0B2737]" />
                <span>Conectando automáticamente con Worldbox...</span>
              </div>
            ) : (
              <form onSubmit={handleConnectWb} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Usuario o correo de Worldbox
                  </label>
                  <input
                    type="text"
                    value={wbIdentifier}
                    onChange={e => setWbIdentifier(e.target.value)}
                    placeholder="usuario@correo.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Contraseña de Worldbox
                  </label>
                  <input
                    type="password"
                    value={wbPassword}
                    onChange={e => setWbPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={connectingWb}
                    className="w-full h-10 px-4 rounded-lg bg-[#0B2737] hover:bg-brand-blue text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                  >
                    {connectingWb ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
                    <span>{connectingWb ? 'Conectando...' : 'Conectar a Worldbox'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {wbAuthError && (
          <div className="mt-3 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
            <AlertCircle size={14} className="shrink-0" />
            <span>{wbAuthError}</span>
          </div>
        )}
      </div>

      {/* Layout Principal en 2 Columnas: Datos del envío (Izq) + Carga de Excel (Der) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Columna Izquierda: Datos del envío y valores fijos */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#0B2737] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Datos del envío</h2>
                  <p className="text-[11px] text-slate-500">
                    Configura fechas y consignatario antes de subir el listado.
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  isMaritime
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-sky-50 text-[#12435E] border-sky-200'
                }`}
              >
                {isMaritime ? 'Vía Marítima' : 'Vía Aérea'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Calendar size={12} className="text-brand-blue" />
                  Fecha Estimada de Llegada *
                </label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={e => setExpectedDate(e.target.value)}
                  disabled={running}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                  <Calendar size={12} className="text-slate-400" />
                  Fecha de creación (Opcional)
                </label>
                <input
                  type="date"
                  value={createdDate}
                  onChange={e => setCreatedDate(e.target.value)}
                  disabled={running}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                  Otro Consignatario (Opcional)
                </label>
                <input
                  type="text"
                  value={consignatario}
                  onChange={e => setConsignatario(e.target.value)}
                  disabled={running}
                  placeholder="Dejar vacío para usar el consignatario por defecto o escribir nombre..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
                />
              </div>
            </div>
          </div>

          {/* Resumen ordenado de valores fijos Worldbox */}
          <div className="pt-3 border-t border-slate-100">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Valores automáticos en Worldbox
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-700">
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-medium">
                USA · {isMaritime ? 'Marítimo' : 'Aéreo'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-medium">
                Retirar en Sucursal
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-medium">
                PRODUCTO · 1 · $1.00
              </span>
              {isMaritime ? (
                <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-semibold inline-flex items-center gap-1">
                  <Lock size={10} /> Retener: MAGAYA JRS CARGO
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                  Sin retención
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Carga de archivo / Pegar filas + Guía colapsable */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-[#0B2737] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Archivo de Excel</h2>
                  <p className="text-[11px] text-slate-500">
                    Formatos .xlsx, .csv o reporte Amazon Business
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(prev => !prev)}
                className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showGuide
                    ? 'bg-sky-50 border-sky-200 text-[#0B2737]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Info size={12} />
                <span>{showGuide ? 'Ocultar guía' : 'Guía Excel'}</span>
              </button>
            </div>

            {/* Guía colapsable */}
            {showGuide && (
              <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80 text-[11.5px] text-slate-700 space-y-2">
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">
                    1. Tracking <span className="text-rose-600 font-semibold">(Obligatoria)</span>
                  </p>
                  <p className="text-slate-600">
                    Encabezado: <code className="font-mono bg-white px-1 rounded">Tracking</code> o{' '}
                    <code className="font-mono bg-white px-1 rounded">N.º de seguimiento del transportista</code>.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-bold text-slate-900">
                    2. Transportista <span className="text-sky-700 font-semibold">(Recomendada)</span>
                  </p>
                  <p className="text-slate-600">
                    Encabezado: <code className="font-mono bg-white px-1 rounded">Transportista</code>,{' '}
                    <code className="font-mono bg-white px-1 rounded">Courier</code> o{' '}
                    <code className="font-mono bg-white px-1 rounded">Nombre del transportista</code>.
                  </p>
                </div>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-sky-200/60">
                  También acepta el reporte completo de <strong>Amazon Business</strong> sin borrar columnas y agrupa repetidos automáticamente.
                </p>
              </div>
            )}

            {!pasteMode ? (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.csv,.tsv,.txt"
                  onChange={e => handleFileUpload(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <div
                  onDragOver={e => {
                    e.preventDefault();
                    if (!running) setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (running) return;
                    const dropped = e.dataTransfer.files?.[0] || null;
                    if (dropped) handleFileUpload(dropped);
                  }}
                  onClick={() => !running && fileInputRef.current?.click()}
                  className={`rounded-xl border-2 border-dashed p-5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 min-h-[146px] ${
                    isDragging
                      ? 'border-[#12435E] bg-sky-50/70'
                      : 'border-slate-300/90 bg-slate-50/60 hover:border-[#12435E] hover:bg-slate-50'
                  } ${running ? 'opacity-60 pointer-events-none' : ''}`}
                >
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#0B2737]">
                    <Upload size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0B2737]">
                      {fileName ? fileName : 'Haz clic o arrastra tu Excel aquí'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {fileName
                        ? 'Haz clic para reemplazar el archivo cargado'
                        : 'Soporta .xlsx, .csv y .tsv'}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <textarea
                  rows={5}
                  value={pasteText}
                  onChange={e => setPasteText(e.target.value)}
                  placeholder="Pega aquí las filas copiadas desde Excel (Tracking + Transportista)..."
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-blue/15"
                />
                <button
                  type="button"
                  onClick={handleParsePasted}
                  disabled={!pasteText.trim()}
                  className="w-full h-9 px-4 rounded-xl bg-[#0B2737] hover:bg-brand-blue text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FileSpreadsheet size={13} />
                  <span>Procesar filas pegadas</span>
                </button>
              </div>
            )}

            {parseError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0" />
                <span>{parseError}</span>
              </div>
            )}
          </div>

          {/* Botones secundarios ordenados */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => generatePrealertTemplateXlsx(mode)}
              className="h-9 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download size={13} />
              <span>Plantilla Excel</span>
            </button>

            <button
              type="button"
              onClick={() => setPasteMode(prev => !prev)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ClipboardPaste size={13} />
              <span>{pasteMode ? 'Subir archivo' : 'Pegar filas'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Paso 3: Tabla previa + barra de progreso + ejecución 1x1 */}
      {rows.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-6 h-6 rounded-full bg-[#0B2737] text-white text-xs font-bold flex items-center justify-center">
                  3
                </span>
                <h2 className="text-sm font-bold text-slate-900">
                  Lista deduplicada ({rows.length} trackings únicos)
                </h2>
                <span className="text-xs text-slate-500">
                  de {totalRowsRead} filas leídas
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] pl-8">
                <span className="text-slate-600 font-semibold">
                  Seleccionadas para crear: <strong className="text-[#0B2737]">{selectedPendingRows.length}</strong>
                </span>
                {createdCount > 0 && (
                  <span className="text-emerald-700 font-bold">· Creadas: {createdCount}</span>
                )}
                {existsCount > 0 && (
                  <span className="text-amber-700 font-semibold">· Ya existían en Worldbox: {existsCount}</span>
                )}
                {failedRows.length > 0 && (
                  <span className="text-rose-600 font-bold">· Con error: {failedRows.length}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {failedRows.length > 0 && !running && (
                <button
                  type="button"
                  onClick={() => runQueue(failedRows)}
                  className="h-9 px-3.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw size={13} />
                  <span>Reintentar fallidas ({failedRows.length})</span>
                </button>
              )}

              {!running && (
                <button
                  type="button"
                  onClick={() => {
                    setRows([]);
                    setFileName('');
                    setTotalRowsRead(0);
                    setProgressPct(0);
                    setProgressText('');
                  }}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Limpiar</span>
                </button>
              )}

              {running ? (
                <button
                  type="button"
                  onClick={() => {
                    stopRef.current = true;
                  }}
                  className="h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Square size={13} />
                  <span>Detener</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!wbToken || selectedPendingRows.length === 0}
                  onClick={() => runQueue(selectedPendingRows)}
                  className="h-9 px-4 rounded-lg bg-[#0B2737] hover:bg-brand-blue disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Play size={13} />
                  <span>
                    Crear {selectedPendingRows.length} prealertas {isMaritime ? 'marítimas' : 'aéreas'} en Worldbox
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Barra de progreso en vivo */}
          {(running || progressPct > 0) && (
            <div className="px-4 py-3 bg-white border-b border-slate-100 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 inline-flex items-center gap-2">
                  {running ? (
                    <Loader2 size={13} className="animate-spin text-[#0B2737]" />
                  ) : (
                    <CheckCircle2 size={13} className="text-emerald-600" />
                  )}
                  <span>{progressText}</span>
                </span>
                <span className="font-extrabold text-[#0B2737] tabular-nums">{progressPct}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0B2737] via-[#12435E] to-emerald-600 transition-all duration-300"
                  style={{ width: `${Math.max(2, Math.min(100, progressPct))}%` }}
                />
              </div>
            </div>
          )}

          {/* Tabla de trackings */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4 w-10">
                    <input
                      type="checkbox"
                      disabled={running}
                      checked={
                        rows.some(r => r.status !== 'created') &&
                        rows
                          .filter(r => r.status !== 'created')
                          .every(r => r.selected)
                      }
                      onChange={e => toggleAllSelect(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-[#0B2737]"
                    />
                  </th>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-4">Tracking</th>
                  <th className="py-2.5 px-4">Transportista / Courier</th>
                  <th className="py-2.5 px-4">Filas Excel</th>
                  <th className="py-2.5 px-4">Estado en Worldbox</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {rows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4">
                      <input
                        type="checkbox"
                        disabled={running || row.status === 'created' || row.status === 'creating'}
                        checked={row.selected}
                        onChange={e =>
                          setRows(prev =>
                            prev.map(r => (r.id === row.id ? { ...r, selected: e.target.checked } : r))
                          )
                        }
                        className="w-4 h-4 rounded border-slate-300 text-[#0B2737]"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 tabular-nums">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                      {row.trackingNumber}
                    </td>
                    <td className="py-2.5 px-4">
                      <input
                        type="text"
                        disabled={running || row.status === 'created'}
                        value={row.courier}
                        onChange={e =>
                          setRows(prev =>
                            prev.map(r => (r.id === row.id ? { ...r, courier: e.target.value } : r))
                          )
                        }
                        className="w-full max-w-[210px] h-8 px-2.5 rounded-md border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-blue/15 disabled:opacity-60"
                      />
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 tabular-nums">
                      {row.occurrences > 1 ? `${row.occurrences} ítems agrupados` : '1 ítem'}
                    </td>
                    <td className="py-2.5 px-4">
                      {row.status === 'created' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 size={11} /> Creada en Worldbox
                        </span>
                      ) : row.status === 'creating' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                          <Loader2 size={11} className="animate-spin" /> Creando...
                        </span>
                      ) : row.status === 'already_exists' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          Ya existe en Worldbox
                        </span>
                      ) : row.status === 'error' ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <AlertCircle size={11} /> Error
                          </span>
                          {row.errorMessage && (
                            <p className="text-[11px] text-rose-600">{row.errorMessage}</p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          Pendiente
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
