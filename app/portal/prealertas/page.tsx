'use client';

import React, { useEffect, useState } from 'react';
import { Bell, Plus, Trash2, CheckCircle2, AlertCircle, Upload, FileText } from 'lucide-react';

type Prealert = {
  id: string;
  trackingNumber: string;
  storeName: string;
  description: string;
  declaredValueUsd: number;
  estimatedWeightLbs: number;
  warehouse: 'Miami' | 'Madrid' | 'China';
  invoiceFileName?: string;
  status: string;
  createdAtIso: string;
};

export default function PortalPrealertasPage() {
  const [prealerts, setPrealerts] = useState<Prealert[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [trackingNumber, setTrackingNumber] = useState('');
  const [storeName, setStoreName] = useState('');
  const [description, setDescription] = useState('');
  const [declaredValueUsd, setDeclaredValueUsd] = useState('');
  const [estimatedWeightLbs, setEstimatedWeightLbs] = useState('');
  const [warehouse, setWarehouse] = useState<'Miami' | 'Madrid' | 'China'>('Miami');
  const [invoiceFileName, setInvoiceFileName] = useState('');
  const [invoiceFileData, setInvoiceFileData] = useState('');

  const loadPrealerts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portal/prealerts', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success) {
        setPrealerts(Array.isArray(data.prealerts) ? data.prealerts : []);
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
      setError('El archivo de factura debe pesar menos de 320 KB (PDF o imagen).');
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
          invoiceFileName: invoiceFileName || undefined,
          invoiceFileData: invoiceFileData || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPrealerts(Array.isArray(data.prealerts) ? data.prealerts : []);
        setTrackingNumber('');
        setStoreName('');
        setDescription('');
        setDeclaredValueUsd('');
        setEstimatedWeightLbs('');
        setInvoiceFileName('');
        setInvoiceFileData('');
        setSuccessMsg('Prealerta registrada correctamente en JRS Cargo.');
      } else {
        setError(data.error || 'No se pudo registrar la prealerta.');
      }
    } catch {
      setError('Error de conexión al registrar la prealerta.');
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">Prealertas</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Registra tus compras antes de que lleguen a nuestras bodegas para agilizar el procesamiento.
        </p>
      </div>

      {/* Formulario */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <h2 className="text-sm font-bold text-[#0B2737] flex items-center gap-2">
          <Bell size={16} className="text-amber-500" />
          Nueva prealerta de paquete
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Número de tracking *
            </label>
            <input
              type="text"
              required
              value={trackingNumber}
              onChange={e => setTrackingNumber(e.target.value)}
              placeholder="Ej: 1Z999AA10123456784"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Tienda o proveedor *
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={e => setStoreName(e.target.value)}
              placeholder="Ej: Amazon, SHEIN, eBay..."
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Bodega de destino *
            </label>
            <select
              value={warehouse}
              onChange={e => setWarehouse(e.target.value as 'Miami' | 'Madrid' | 'China')}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            >
              <option value="Miami">Miami (USA)</option>
              <option value="Madrid">Madrid (España)</option>
              <option value="China">China</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Descripción del contenido *
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Ej: Ropa deportiva, audífonos..."
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Valor declarado (USD) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={declaredValueUsd}
              onChange={e => setDeclaredValueUsd(e.target.value)}
              placeholder="0.00"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Peso estimado (lb)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={estimatedWeightLbs}
              onChange={e => setEstimatedWeightLbs(e.target.value)}
              placeholder="Opcional"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
            />
          </div>
        </div>

        {/* Factura adjunta */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer">
            <Upload size={14} className="text-[#12435E]" />
            <span>{invoiceFileName ? `Factura: ${invoiceFileName}` : 'Adjuntar factura (PDF o imagen, opcional)'}</span>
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
            <span>{submitting ? 'Registrando...' : 'Registrar Prealerta'}</span>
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

      {/* Listado */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-[#0B2737]">Mis prealertas registradas ({prealerts.length})</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Cargando prealertas...</div>
        ) : prealerts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Aún no has registrado ninguna prealerta.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {prealerts.map(p => (
              <div
                key={p.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-[#0B2737]">{p.trackingNumber}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      {p.warehouse}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    <strong>{p.storeName}</strong> &middot; {p.description} &middot; Valor: ${p.declaredValueUsd.toFixed(2)}
                    {p.estimatedWeightLbs > 0 ? ` · ${p.estimatedWeightLbs} lb` : ''}
                  </p>
                  {p.invoiceFileName && (
                    <p className="text-[11px] text-[#12435E] inline-flex items-center gap-1 mt-0.5">
                      <FileText size={11} />
                      <span>Factura: {p.invoiceFileName}</span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 text-xs inline-flex items-center gap-1 self-start sm:self-center cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Eliminar</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
