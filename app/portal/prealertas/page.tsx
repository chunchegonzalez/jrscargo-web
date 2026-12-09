'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Upload,
  FileText,
  Search,
  Download,
  User,
  RefreshCw,
  Plane,
  Ship,
  UserCheck,
  PauseCircle,
  Calendar,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePortalSession } from '@/context/PortalSessionContext';
import { isPortalAdminSession } from '@/lib/portal-auth';
import {
  fetchPortalCached,
  getCachedPortalData,
  invalidatePortalClientCache,
} from '@/lib/portal-client-cache';

type PrealertStatus = 'Registrada' | 'Procesada' | 'Recibida en Bodega' | 'Cancelada';
type PrealertServiceType = 'Aéreo' | 'Marítimo';

type Prealert = {
  id: string;
  clientId?: string;
  clientEmail?: string;
  clientName?: string;
  lockerCode?: string;
  trackingNumber: string;
  storeName: string;
  description: string;
  declaredValueUsd: number;
  estimatedWeightLbs: number;
  warehouse: 'Miami' | 'Madrid' | 'China';
  serviceType?: PrealertServiceType;
  expectedArrivalDate?: string;
  warehouseReceivedAtIso?: string;
  worldboxSynced?: boolean;
  worldboxSyncNote?: string;
  otherConsignee?: string;
  holdPackage?: boolean;
  invoiceFileName?: string;
  invoiceFileData?: string;
  status: PrealertStatus;
  processedAtIso?: string;
  createdAtIso: string;
};

export default function PortalPrealertasPage() {
  const { language } = useLanguage();
  const { client: sessionClient } = usePortalSession();
  const isEn = language === 'en';
  const [prealerts, setPrealerts] = useState<Prealert[]>([]);
  const [apiIsAdmin, setApiIsAdmin] = useState(false);
  const isAdmin = isPortalAdminSession(sessionClient) || apiIsAdmin;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [syncingWbId, setSyncingWbId] = useState('');
  const [wbFeedback, setWbFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters (especially useful for admin)
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<'all' | 'Miami' | 'Madrid' | 'China'>('all');
  const [serviceFilter, setServiceFilter] = useState<'all' | PrealertServiceType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PrealertStatus>('all');
  const [onlyHoldFilter, setOnlyHoldFilter] = useState(false);

  // Form state
  const [trackingNumber, setTrackingNumber] = useState('');
  const [storeName, setStoreName] = useState('');
  const [description, setDescription] = useState('');
  const [declaredValueUsd, setDeclaredValueUsd] = useState('');
  const [estimatedWeightLbs, setEstimatedWeightLbs] = useState('');
  const [warehouse, setWarehouse] = useState<'Miami' | 'Madrid' | 'China'>('Miami');
  const [serviceType, setServiceType] = useState<PrealertServiceType>('Aéreo');
  const [expectedArrivalDate, setExpectedArrivalDate] = useState('');
  const [otherConsignee, setOtherConsignee] = useState('');
  const [holdPackage, setHoldPackage] = useState(false);
  const [invoiceFileName, setInvoiceFileName] = useState('');
  const [invoiceFileData, setInvoiceFileData] = useState('');

  const loadPrealerts = async (force = false) => {
    if (force) {
      invalidatePortalClientCache('portal_prealerts');
      invalidatePortalClientCache('portal_admin');
    }
    const cachedPre = !force ? getCachedPortalData<Record<string, unknown>>('portal_prealerts') : null;
    const cachedAdmin =
      !force && !cachedPre && isPortalAdminSession(sessionClient)
        ? getCachedPortalData<Record<string, unknown>>('portal_admin')
        : null;

    if (cachedPre && cachedPre.success) {
      setPrealerts(Array.isArray(cachedPre.prealerts) ? (cachedPre.prealerts as Prealert[]) : []);
      setApiIsAdmin(Boolean(cachedPre.isAdmin));
      setLoading(false);
    } else if (cachedAdmin && cachedAdmin.success && Array.isArray(cachedAdmin.prealerts)) {
      setPrealerts(cachedAdmin.prealerts as Prealert[]);
      setApiIsAdmin(true);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const { ok, data } = await fetchPortalCached<Record<string, unknown>>(
        'portal_prealerts',
        '/api/portal/prealerts',
        { force }
      );
      if (ok && data && data.success) {
        setPrealerts(Array.isArray(data.prealerts) ? (data.prealerts as Prealert[]) : []);
        setApiIsAdmin(Boolean(data.isAdmin));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrealerts();
  }, []);

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setInvoiceFileName('');
      setInvoiceFileData('');
      return;
    }
    if (file.size > 320 * 1024) {
      setError(
        isEn
          ? 'The invoice file must be under 320 KB (PDF or image).'
          : 'El archivo de factura debe pesar menos de 320 KB (PDF o imagen).'
      );
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setInvoiceFileName(file.name);
      setInvoiceFileData(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/portal/prealerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingNumber: trackingNumber.trim(),
          storeName: storeName.trim(),
          description: description.trim(),
          declaredValueUsd: Number(declaredValueUsd) || 0,
          estimatedWeightLbs: Number(estimatedWeightLbs) || 0,
          warehouse,
          serviceType,
          expectedArrivalDate: expectedArrivalDate || undefined,
          otherConsignee: otherConsignee.trim() || undefined,
          holdPackage,
          invoiceFileName: invoiceFileName || undefined,
          invoiceFileData: invoiceFileData || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (isAdmin) {
          await loadPrealerts(true);
        } else {
          setPrealerts(Array.isArray(data.prealerts) ? data.prealerts : []);
        }
        setTrackingNumber('');
        setStoreName('');
        setDescription('');
        setDeclaredValueUsd('');
        setEstimatedWeightLbs('');
        setServiceType('Aéreo');
        setExpectedArrivalDate('');
        setOtherConsignee('');
        setHoldPackage(false);
        setInvoiceFileName('');
        setInvoiceFileData('');
        setSuccessMsg(
          isEn
            ? 'Pre-alert successfully registered with JRS Cargo.'
            : 'Prealerta registrada correctamente en JRS Cargo.'
        );
      } else {
        setError(
          data.error ||
            (isEn ? 'Could not register the pre-alert.' : 'No se pudo registrar la prealerta.')
        );
      }
    } catch {
      setError(
        isEn
          ? 'Connection error while registering the pre-alert.'
          : 'Error de conexión al registrar la prealerta.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/portal/prealerts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPrealerts(prev => prev.filter(p => p.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const handleStatusChange = async (id: string, status: PrealertStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch('/api/portal/prealerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.prealerts)) {
        setPrealerts(data.prealerts);
      }
    } catch {
      // ignore
    } finally {
      setUpdatingId('');
    }
  };

  const handleSyncWorldbox = async (id: string, tracking: string) => {
    setSyncingWbId(id);
    setWbFeedback(null);
    try {
      const res = await fetch('/api/portal/prealerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'sync_worldbox' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        if (Array.isArray(data.prealerts)) {
          setPrealerts(data.prealerts);
        }
        invalidatePortalClientCache('portal_prealerts');
        if (data.synced) {
          setWbFeedback({
            type: 'ok',
            text: isEn
              ? `Pre-alert ${tracking} created in Worldbox.`
              : `Prealerta ${tracking} enviada y creada en Worldbox.`,
          });
        } else {
          setWbFeedback({
            type: 'err',
            text:
              data.note ||
              (isEn
                ? `Could not create ${tracking} in Worldbox.`
                : `No se pudo crear ${tracking} en Worldbox.`),
          });
        }
      } else {
        setWbFeedback({
          type: 'err',
          text:
            data.error ||
            (isEn ? 'Could not sync with Worldbox.' : 'No se pudo sincronizar con Worldbox.'),
        });
      }
    } catch {
      setWbFeedback({
        type: 'err',
        text: isEn ? 'Connection error with Worldbox.' : 'Error de conexión con Worldbox.',
      });
    } finally {
      setSyncingWbId('');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prealerts.filter(p => {
      if (warehouseFilter !== 'all' && p.warehouse !== warehouseFilter) return false;
      if (serviceFilter !== 'all' && (p.serviceType || 'Aéreo') !== serviceFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (onlyHoldFilter && !p.holdPackage) return false;
      if (!q) return true;
      return (
        p.trackingNumber.toLowerCase().includes(q) ||
        p.storeName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.clientEmail || '').toLowerCase().includes(q) ||
        (p.otherConsignee || '').toLowerCase().includes(q)
      );
    });
  }, [prealerts, search, warehouseFilter, serviceFilter, statusFilter, onlyHoldFilter]);

  const statusBadgeClass = (st: string) => {
    if (st === 'Procesada') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (st === 'Recibida en Bodega') return 'bg-sky-50 text-[#12435E] border-sky-200';
    if (st === 'Cancelada') return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">
            {isAdmin ? (isEn ? 'Client Pre-alerts' : 'Prealertas de Clientes') : isEn ? 'Pre-alerts' : 'Prealertas'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isAdmin
              ? isEn
                ? 'Admin view: review pre-alerts submitted by all clients, download invoices, and update status.'
                : 'Vista administrativa: revisa las prealertas registradas por todos los clientes, descarga facturas y actualiza su estado.'
              : isEn
              ? 'Register your purchases before they arrive at our warehouses to speed up processing.'
              : 'Registra tus compras antes de que lleguen a nuestras bodegas para agilizar el procesamiento.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadPrealerts(true)}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>{isEn ? 'Refresh' : 'Actualizar'}</span>
        </button>
      </div>

      {/* Resumen administrativo (solo para Admin) o Formulario (solo para Clientes) */}
      {isAdmin ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {isEn ? 'Total Pre-alerts' : 'Total Prealertas'}
            </span>
            <p className="text-2xl font-extrabold text-[#0B2737] mt-1">{prealerts.length}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {prealerts.filter(p => p.status === 'Registrada').length} {isEn ? 'pending' : 'pendientes'}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              {isEn ? 'Air / Maritime' : 'Aéreo / Marítimo'}
            </span>
            <p className="text-2xl font-extrabold text-[#0B2737] mt-1">
              {prealerts.filter(p => (p.serviceType || 'Aéreo') === 'Aéreo').length}
              <span className="text-slate-300 font-normal mx-1.5">/</span>
              <span className="text-[#12435E]">{prealerts.filter(p => p.serviceType === 'Marítimo').length}</span>
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isEn ? 'Air vs Maritime' : 'Aéreas vs Marítimas'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyHoldFilter(prev => !prev)}
            className={`text-left rounded-2xl border p-4 shadow-sm transition-colors cursor-pointer ${
              onlyHoldFilter
                ? 'bg-red-50 border-red-300'
                : 'bg-white border-slate-200/80 hover:border-red-300'
            }`}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#EF4444]">
              {isEn ? 'Hold Requests' : 'Solicitan Retener'}
            </span>
            <p className="text-2xl font-extrabold text-[#EF4444] mt-1">
              {prealerts.filter(p => p.holdPackage).length}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {onlyHoldFilter
                ? isEn
                  ? 'Showing holds only'
                  : 'Mostrando solo retenciones'
                : isEn
                ? 'Click to filter'
                : 'Clic para filtrar'}
            </p>
          </button>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#12435E]">
              {isEn ? 'Other Consignee' : 'Otro Consignatario'}
            </span>
            <p className="text-2xl font-extrabold text-[#12435E] mt-1">
              {prealerts.filter(p => Boolean(p.otherConsignee)).length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isEn ? 'Third-party recipient' : 'A nombre de un tercero'}
            </p>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4"
        >
        <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
          <Bell size={16} className="text-amber-500" />
          {isEn ? 'New package pre-alert' : 'Nueva prealerta de paquete'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Tracking number *' : 'Número de tracking *'}
            </label>
            <input
              type="text"
              required
              value={trackingNumber}
              onChange={e => setTrackingNumber(e.target.value)}
              placeholder={isEn ? 'e.g. 1Z999AA10123456784' : 'Ej: 1Z999AA10123456784'}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-mono font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Store / Vendor *' : 'Tienda o proveedor *'}
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={e => setStoreName(e.target.value)}
              placeholder={isEn ? 'e.g. Amazon, SHEIN, eBay...' : 'Ej: Amazon, SHEIN, eBay...'}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Destination warehouse *' : 'Bodega de destino *'}
            </label>
            <select
              value={warehouse}
              onChange={e => setWarehouse(e.target.value as 'Miami' | 'Madrid' | 'China')}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            >
              <option value="Miami">Miami (USA)</option>
              <option value="Madrid">{isEn ? 'Madrid (Spain)' : 'Madrid (España)'}</option>
              <option value="China">China</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Content description *' : 'Descripción del contenido *'}
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={isEn ? 'e.g. Sportswear, headphones...' : 'Ej: Ropa deportiva, audífonos...'}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Declared value (USD) *' : 'Valor declarado (USD) *'}
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={declaredValueUsd}
              onChange={e => setDeclaredValueUsd(e.target.value)}
              placeholder="0.00"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Estimated weight (lb)' : 'Peso estimado (lb)'}
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={estimatedWeightLbs}
              onChange={e => setEstimatedWeightLbs(e.target.value)}
              placeholder={isEn ? 'Optional' : 'Opcional'}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Shipping method *' : 'Tipo de envío *'}
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 h-10 rounded-xl bg-slate-100 border border-slate-200">
              {(['Aéreo', 'Marítimo'] as const).map(opt => {
                const active = serviceType === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setServiceType(opt)}
                    className={`rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#0B2737] text-white shadow-sm'
                        : 'text-slate-600 hover:text-[#0B2737]'
                    }`}
                  >
                    {opt === 'Aéreo' ? (
                      <Plane size={13} className={active ? 'text-[#FACC15]' : 'text-slate-400'} />
                    ) : (
                      <Ship size={13} className={active ? 'text-[#FACC15]' : 'text-slate-400'} />
                    )}
                    <span>{opt === 'Aéreo' ? (isEn ? 'Air' : 'Aéreo') : isEn ? 'Maritime' : 'Marítimo'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Estimated Arrival Date' : 'Fecha estimada de llegada'}
            </label>
            <input
              type="date"
              value={expectedArrivalDate}
              onChange={e => setExpectedArrivalDate(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              {isEn ? 'Other consignee' : 'Otro consignatario'}
            </label>
            <input
              type="text"
              value={otherConsignee}
              onChange={e => setOtherConsignee(e.target.value)}
              placeholder={
                isEn ? 'Optional, if addressed to another person' : 'Opcional, si va a nombre de otra persona'
              }
              maxLength={120}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>
        </div>

        {/* Retener Paquete (opcional) */}
        <button
          type="button"
          role="switch"
          aria-checked={holdPackage}
          onClick={() => setHoldPackage(prev => !prev)}
          className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-4 cursor-pointer ${
            holdPackage
              ? 'bg-amber-50/80 border-amber-300 shadow-sm'
              : 'bg-slate-50/80 border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                holdPackage ? 'bg-amber-500 text-white' : 'bg-white border border-slate-200 text-slate-400'
              }`}
            >
              <PauseCircle size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B2737]">
                  {isEn ? 'Hold Package' : 'Retener Paquete'}
                </span>
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500">
                  {isEn ? 'Optional' : 'Opcional'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {holdPackage
                  ? isEn
                    ? 'Enabled: we will hold this package at the warehouse until you ask us to dispatch it.'
                    : 'Activado: mantendremos este paquete retenido en bodega hasta que nos indiques despacharlo.'
                  : isEn
                  ? 'Enable this option if you want us to hold the package at the warehouse before shipping to Costa Rica.'
                  : 'Activa esta opción si deseas retener el paquete en bodega antes de enviarlo hacia Costa Rica.'}
              </p>
            </div>
          </div>

          <div
            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
              holdPackage ? 'bg-[#0B2737] justify-end' : 'bg-slate-300 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
          </div>
        </button>

        {/* Factura adjunta */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload size={14} className="text-[#12435E]" />
            <span>
              {invoiceFileName
                ? `${isEn ? 'Invoice' : 'Factura'}: ${invoiceFileName}`
                : isEn
                ? 'Attach invoice (PDF or image, optional)'
                : 'Adjuntar factura (PDF o imagen, opcional)'}
            </span>
            <input
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={e => handleFileChange(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="h-10 px-5 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
          >
            <Plus size={15} className="text-[#FACC15]" />
            <span>
              {submitting
                ? isEn
                  ? 'Submitting...'
                  : 'Registrando...'
                : isEn
                ? 'Register Pre-alert'
                : 'Registrar Prealerta'}
            </span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-800 font-medium">
            <AlertCircle size={15} className="text-[#EF4444] shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800 font-medium">
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </form>
      )}

      {isAdmin && wbFeedback && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            wbFeedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {wbFeedback.type === 'ok' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            {wbFeedback.text}
          </span>
          <button
            type="button"
            onClick={() => setWbFeedback(null)}
            className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Listado */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[#0B2737]">
            {isAdmin
              ? isEn
                ? `All pre-alerts (${filtered.length})`
                : `Todas las prealertas (${filtered.length})`
              : isEn
              ? `My registered pre-alerts (${filtered.length})`
              : `Mis prealertas registradas (${filtered.length})`}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={
                  isAdmin
                    ? isEn
                      ? 'Search client, tracking, or store...'
                      : 'Buscar cliente, tracking o tienda...'
                    : isEn
                    ? 'Search tracking or store...'
                    : 'Buscar tracking o tienda...'
                }
                className="h-8 pl-8 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-base sm:text-xs text-slate-800 focus:bg-white focus:border-[#12435E] outline-none w-full sm:w-52"
              />
            </div>

            <select
              value={serviceFilter}
              onChange={e => setServiceFilter(e.target.value as 'all' | PrealertServiceType)}
              className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{isEn ? 'Air + Maritime' : 'Aéreo + Marítimo'}</option>
              <option value="Aéreo">{isEn ? 'Air' : 'Aéreo'}</option>
              <option value="Marítimo">{isEn ? 'Maritime' : 'Marítimo'}</option>
            </select>

            <select
              value={warehouseFilter}
              onChange={e => setWarehouseFilter(e.target.value as 'all' | 'Miami' | 'Madrid' | 'China')}
              className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{isEn ? 'All warehouses' : 'Todas las bodegas'}</option>
              <option value="Miami">Miami</option>
              <option value="Madrid">Madrid</option>
              <option value="China">China</option>
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'all' | PrealertStatus)}
              className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{isEn ? 'All statuses' : 'Todos los estados'}</option>
              <option value="Registrada">{isEn ? 'Registered' : 'Registrada'}</option>
              <option value="Procesada">{isEn ? 'Processed' : 'Procesada'}</option>
              <option value="Recibida en Bodega">{isEn ? 'Received at Warehouse' : 'Recibida en Bodega'}</option>
              <option value="Cancelada">{isEn ? 'Cancelled' : 'Cancelada'}</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {isEn ? 'Loading pre-alerts...' : 'Cargando prealertas...'}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {isEn
              ? 'No pre-alerts found with the current filters.'
              : 'No se encontraron prealertas con los filtros actuales.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map(p => (
              <div
                key={p.id}
                className="px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#0B2737]">{p.trackingNumber}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${
                        p.serviceType === 'Marítimo'
                          ? 'bg-sky-50 text-[#12435E] border-sky-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {p.serviceType === 'Marítimo' ? <Ship size={10} /> : <Plane size={10} />}
                      {p.serviceType === 'Marítimo'
                        ? isEn
                          ? 'Maritime'
                          : 'Marítimo'
                        : isEn
                        ? 'Air'
                        : 'Aéreo'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      {p.warehouse}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${statusBadgeClass(
                        p.status
                      )}`}
                    >
                      {p.status === 'Procesada' && <CheckCircle2 size={10} />}
                      {p.status === 'Procesada'
                        ? isEn
                          ? 'Processed by JRS Cargo'
                          : 'Procesada por JRS Cargo'
                        : p.status === 'Registrada'
                        ? isEn
                          ? 'Registered'
                          : 'Registrada'
                        : p.status === 'Recibida en Bodega'
                        ? isEn
                          ? 'Received at Warehouse'
                          : 'Recibida en Bodega'
                        : p.status === 'Cancelada'
                        ? isEn
                          ? 'Cancelled'
                          : 'Cancelada'
                        : p.status}
                    </span>
                    {p.worldboxSynced && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 size={10} />
                        {isEn ? 'Synced in Worldbox' : 'En Worldbox'}
                      </span>
                    )}
                    {isAdmin && !p.worldboxSynced && p.worldboxSyncNote && (
                      <span
                        title={p.worldboxSyncNote}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-red-50 text-red-700 border border-red-200 max-w-xs truncate"
                      >
                        <AlertCircle size={10} className="shrink-0" />
                        <span className="truncate">Worldbox: {p.worldboxSyncNote}</span>
                      </span>
                    )}
                    {p.holdPackage && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-red-50 text-[#EF4444] border border-red-200">
                        <PauseCircle size={10} />
                        {isEn ? 'Hold package' : 'Retener paquete'}
                      </span>
                    )}
                    {p.createdAtIso && (
                      <span className="text-[11px] text-slate-400">
                        {new Date(p.createdAtIso).toLocaleDateString(isEn ? 'en-US' : 'es-CR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    )}
                    {p.expectedArrivalDate && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        <Calendar size={10} />
                        {isEn ? 'Est. arrival:' : 'Llegada est.:'}{' '}
                        {new Date(`${p.expectedArrivalDate}T12:00:00`).toLocaleDateString(
                          isEn ? 'en-US' : 'es-CR',
                          {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          }
                        )}
                      </span>
                    )}
                    {p.warehouseReceivedAtIso && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Calendar size={10} />
                        {isEn ? 'Arrived at warehouse:' : 'Llegó a bodega:'}{' '}
                        {new Date(p.warehouseReceivedAtIso).toLocaleDateString(
                          isEn ? 'en-US' : 'es-CR',
                          {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          }
                        )}
                      </span>
                    )}
                  </div>

                  {isAdmin && (p.clientName || p.clientEmail) && (
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[#12435E] font-semibold">
                      <User size={12} className="shrink-0" />
                      <span>{p.clientName || (isEn ? 'Client' : 'Cliente')}</span>
                      {p.clientEmail && <span className="text-slate-400 font-normal">({p.clientEmail})</span>}
                      {p.clientName && (
                        <span className="text-[10.5px] font-mono bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">
                          JRS CARGO {p.clientName}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-slate-600">
                    <strong>{p.storeName}</strong> &middot; {p.description} &middot; {isEn ? 'Value' : 'Valor'}: $
                    {Number(p.declaredValueUsd || 0).toFixed(2)}
                    {p.estimatedWeightLbs > 0 ? ` · ${p.estimatedWeightLbs} lb` : ''}
                  </p>

                  {p.otherConsignee && (
                    <p className="text-[11.5px] text-slate-700 inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-md">
                      <UserCheck size={12} className="text-[#12435E] shrink-0" />
                      <span>
                        {isEn ? 'Other consignee:' : 'Otro consignatario:'} <strong>{p.otherConsignee}</strong>
                      </span>
                    </p>
                  )}

                  {p.invoiceFileName && (
                    <div className="flex items-center gap-2">
                      {p.invoiceFileData ? (
                        <a
                          href={p.invoiceFileData}
                          download={p.invoiceFileName}
                          className="text-[11px] font-semibold text-[#12435E] hover:underline inline-flex items-center gap-1"
                        >
                          <Download size={11} />
                          <span>
                            {isEn ? 'Download invoice:' : 'Descargar factura:'} {p.invoiceFileName}
                          </span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-[#12435E] inline-flex items-center gap-1">
                          <FileText size={11} />
                          <span>
                            {isEn ? 'Invoice:' : 'Factura:'} {p.invoiceFileName}
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 self-start lg:self-center shrink-0 flex-wrap">
                  {isAdmin && (p.serviceType || 'Aéreo') === 'Aéreo' && !p.worldboxSynced && (
                    <button
                      type="button"
                      disabled={syncingWbId === p.id}
                      onClick={() => handleSyncWorldbox(p.id, p.trackingNumber)}
                      className="h-8 px-3 rounded-lg bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Upload size={12} className={syncingWbId === p.id ? 'animate-pulse' : ''} />
                      <span>
                        {syncingWbId === p.id
                          ? isEn
                            ? 'Sending...'
                            : 'Enviando...'
                          : isEn
                          ? 'Send to Worldbox'
                          : 'Enviar a Worldbox'}
                      </span>
                    </button>
                  )}

                  {isAdmin && p.status === 'Registrada' && (
                    <button
                      type="button"
                      disabled={updatingId === p.id}
                      onClick={() => handleStatusChange(p.id, 'Procesada')}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 size={13} />
                      <span>{isEn ? 'Mark processed' : 'Marcar procesada'}</span>
                    </button>
                  )}

                  {isAdmin && (
                    <select
                      value={p.status}
                      disabled={updatingId === p.id}
                      onChange={e => handleStatusChange(p.id, e.target.value as PrealertStatus)}
                      className="h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:border-[#12435E] outline-none cursor-pointer disabled:opacity-50"
                    >
                      <option value="Registrada">{isEn ? 'Registered' : 'Registrada'}</option>
                      <option value="Procesada">{isEn ? 'Processed' : 'Procesada'}</option>
                      <option value="Recibida en Bodega">{isEn ? 'Received at Warehouse' : 'Recibida en Bodega'}</option>
                      <option value="Cancelada">{isEn ? 'Cancelled' : 'Cancelada'}</option>
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 size={13} />
                    <span>{isEn ? 'Delete' : 'Eliminar'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
