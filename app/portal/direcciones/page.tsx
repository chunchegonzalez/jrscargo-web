'use client';

import React, { useState } from 'react';
import { Copy, Check, MapPin, Clock, ClipboardCopy, AlertTriangle, MessageCircle } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { usePortalSession } from '@/context/PortalSessionContext';

type AddressField = {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
};

type WarehouseCard = {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  schedule: string;
  fields: AddressField[];
};

export default function PortalDireccionesPage() {
  const { language } = useLanguage();
  const { client } = usePortalSession();
  const isEn = language === 'en';
  const [copiedKey, setCopiedKey] = useState('');

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // ignore
    }
  };

  const clientDisplayName = client?.name ? `JRS CARGO ${client.name}` : 'JRS CARGO';

  const warehouses: WarehouseCard[] = [
    {
      id: 'miami',
      title: 'Miami, Florida',
      subtitle: 'Estados Unidos · Aéreo y Marítimo',
      accentColor: '#0B2737',
      schedule: 'Horario: de lunes a viernes de 8:00 am a 5:00 pm',
      fields: [
        { key: 'mia-name', label: 'Nombre de Cliente / Name', value: clientDisplayName },
        {
          key: 'mia-addr1',
          label: 'Dirección 1 / Address 1',
          value: '8028 NW 14TH ST DORAL MIAMI, FL 33126-1612',
        },
        { key: 'mia-city', label: 'Ciudad / City', value: 'Miami' },
        { key: 'mia-state', label: 'Estado / State', value: 'Florida' },
        { key: 'mia-zip', label: 'Código Postal / Zip Code', value: '33126-1612' },
        { key: 'mia-phone', label: 'Teléfono / PH', value: '+1 (786) 4233562' },
      ],
    },
    {
      id: 'china',
      title: 'China',
      subtitle: 'Guangzhou / Shenzhen · Consolidación',
      accentColor: '#F59E0B',
      schedule: 'Horario: de lunes a viernes de 08:00 am a 09:00 pm',
      fields: [
        { key: 'chn-name', label: 'Nombre de Cliente / Name', value: clientDisplayName },
        {
          key: 'chn-addr1',
          label: 'Dirección 1 / Address 1',
          value: '广州市白云区人和镇黄榜岭西二路46号3号仓 CR2656',
          multiline: true,
        },
        {
          key: 'chn-alt',
          label: 'Dirección Alternativa / Alternative Address',
          value:
            'shipping mark: CR2656-GYYT-ABM\n地址: 深圳市宝安区福永街道美华路68号同心工业区5栋104号一号集运仓\n联系人: 冠誉 19926550381',
          multiline: true,
        },
        {
          key: 'chn-trans',
          label: 'Traducción / Translation',
          value:
            "Shipping mark / Marca de envío: CR2656-GYYT-ABM\nDirección: Ciudad de Shenzhen, Distrito de Bao'an, Calle Fuyong, Av. Meihua No. 68, Zona Industrial Tongxin, Edificio 5, No. 104, Bodega de Consolidación No. 1\nContacto: Guanyu (冠誉) - 19926550381",
          multiline: true,
        },
        { key: 'chn-city', label: 'Ciudad / City', value: '广州市 (Guangzhou)' },
        { key: 'chn-state', label: 'Estado / State', value: '广东省 (Guangdong Province)' },
        { key: 'chn-zip', label: 'Código Postal / Zip Code', value: '510440' },
        { key: 'chn-phone', label: 'Teléfono / PH', value: '13316111825 / 18148635554' },
      ],
    },
    {
      id: 'madrid',
      title: 'Madrid',
      subtitle: 'España · Envíos desde Europa',
      accentColor: '#EF4444',
      schedule: 'Horario de atención: Lunes a viernes: 10:00h a 19:00h · Sábados: 11:00h a 15:00h',
      fields: [
        { key: 'mad-name', label: 'Nombre de Cliente / Name', value: clientDisplayName },
        {
          key: 'mad-addr1',
          label: 'Dirección 1 / Address 1',
          value: 'Avenida de Gumersindo Llorente 21',
        },
        { key: 'mad-city', label: 'Ciudad / City', value: 'Madrid' },
        { key: 'mad-state', label: 'Estado / State', value: 'Madrid' },
        { key: 'mad-zip', label: 'Código Postal / Zip Code', value: '28022' },
        { key: 'mad-phone', label: 'Teléfono / PH', value: '+34 646 48 48 81' },
      ],
    },
  ];

  const handleCopyAll = (wh: WarehouseCard) => {
    const allText = wh.fields.map(f => `${f.label}: ${f.value}`).join('\n');
    copyText(`all-${wh.id}`, allText);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B2737] tracking-tight">
          {isEn ? 'My Locker Addresses' : 'Mis Direcciones de Casillero'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          {isEn
            ? 'Use these exact details when shopping online for Miami, China, or Madrid.'
            : 'Usa exactamente estos datos al realizar tus compras en Miami, China o Madrid.'}
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        {warehouses.map(wh => (
          <div
            key={wh.id}
            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm flex flex-col"
          >
            {/* Header */}
            <div
              className="bg-[#0B2737] text-white px-5 py-4 flex items-center justify-between gap-2"
              style={{ borderBottom: `4px solid ${wh.accentColor}` }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <MapPin size={17} className="text-[#FACC15]" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold truncate">{wh.title}</h2>
                  <p className="text-[11px] text-slate-300 truncate">{wh.subtitle}</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold shrink-0">
                Activa
              </span>
            </div>

            {/* Fields */}
            <div className="p-4 space-y-2.5 flex-1">
              {wh.id === 'china' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-950 space-y-2">
                  <div className="flex items-start gap-2 text-[11.5px] leading-snug">
                    <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                    <p>
                      <strong className="font-bold">
                        {isEn ? 'Important before shipping from China: ' : 'Importante antes de enviar desde China: '}
                      </strong>
                      {isEn
                        ? 'Please contact a JRS Cargo agent first to verify whether your product can be shipped and confirm transport requirements.'
                        : 'Contacta primero a un agente de JRS Cargo para validar si tu producto puede transportarse y confirmar los requisitos de envío.'}
                    </p>
                  </div>
                  <a
                    href={`https://wa.me/50672601238?text=${encodeURIComponent(
                      isEn
                        ? 'Hello JRS Cargo, I want to verify if a product can be shipped from China.'
                        : 'Hola JRS Cargo, quiero validar con un agente si un producto se puede enviar desde China.'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B2737] hover:bg-[#12435E] text-white text-[11px] font-bold transition-colors"
                  >
                    <MessageCircle size={12} className="text-[#FACC15]" />
                    <span>{isEn ? 'Verify with an agent' : 'Validar con un agente'}</span>
                  </a>
                </div>
              )}
              {wh.fields.map(field => (
                <div
                  key={field.key}
                  className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-start justify-between gap-2 group hover:border-[#12435E]/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {field.label}
                    </p>
                    <p
                      className={`text-xs font-semibold text-[#0B2737] mt-0.5 break-words ${
                        field.multiline ? 'whitespace-pre-line leading-relaxed' : 'font-mono'
                      }`}
                    >
                      {field.value}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(field.key, field.value)}
                    className="h-7 px-2 rounded-lg bg-white border border-slate-200 hover:border-[#0B2737] text-slate-500 hover:text-[#0B2737] text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                    title={`Copiar ${field.label}`}
                  >
                    {copiedKey === field.key ? (
                      <>
                        <Check size={11} className="text-emerald-600" />
                        <span className="text-emerald-700">Listo</span>
                      </>
                    ) : (
                      <Copy size={11} />
                    )}
                  </button>
                </div>
              ))}
            </div>

            {/* Footer: Copiar Todo + Horario */}
            <div className="px-4 pb-4 pt-1 space-y-3">
              <button
                type="button"
                onClick={() => handleCopyAll(wh)}
                className="w-full h-10 rounded-xl bg-[#0B2737] hover:bg-[#12435E] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copiedKey === `all-${wh.id}` ? (
                  <>
                    <Check size={14} className="text-emerald-400" />
                    <span>¡Dirección completa copiada!</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy size={14} className="text-[#FACC15]" />
                    <span>Copiar Todo / Copy All</span>
                  </>
                )}
              </button>

              <p className="text-[11px] font-semibold text-[#EF4444] text-center flex items-start justify-center gap-1.5 leading-snug px-1">
                <Clock size={12} className="shrink-0 mt-0.5" />
                <span>{wh.schedule}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
