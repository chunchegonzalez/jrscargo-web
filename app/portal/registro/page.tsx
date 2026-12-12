'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  FileText,
  UserPlus,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

const CR_CANTONES: Record<string, string[]> = {
  'San José': [
    'San José', 'Escazú', 'Desamparados', 'Puriscal', 'Tarrazú', 'Aserrí', 'Mora', 'Goicoechea',
    'Santa Ana', 'Alajuelita', 'Vázquez de Coronado', 'Acosta', 'Tibás', 'Moravia', 'Montes de Oca',
    'Turrubares', 'Dota', 'Curridabat', 'Pérez Zeledón', 'León Cortés Castro',
  ],
  Alajuela: [
    'Alajuela', 'San Ramón', 'Grecia', 'San Mateo', 'Atenas', 'Naranjo', 'Palmares', 'Poás',
    'Orotina', 'San Carlos', 'Zarcero', 'Sarchí', 'Upala', 'Los Chiles', 'Guatuso', 'Río Cuarto',
  ],
  Cartago: [
    'Cartago', 'Paraíso', 'La Unión', 'Jiménez', 'Turrialba', 'Alvarado', 'Oreamuno', 'El Guarco',
  ],
  Heredia: [
    'Heredia', 'Barva', 'Santo Domingo', 'Santa Bárbara', 'San Rafael', 'San Isidro', 'Belén',
    'Flores', 'San Pablo', 'Sarapiquí',
  ],
  Guanacaste: [
    'Liberia', 'Nicoya', 'Santa Cruz', 'Bagaces', 'Carrillo', 'Cañas', 'Abangares', 'Tilarán',
    'Nandayure', 'La Cruz', 'Hojancha',
  ],
  Puntarenas: [
    'Puntarenas', 'Esparza', 'Buenos Aires', 'Montes de Oro', 'Osa', 'Quepos', 'Golfito',
    'Coto Brus', 'Parrita', 'Corredores', 'Garabito', 'Monteverde', 'Puerto Jiménez',
  ],
  Limón: ['Limón', 'Pococí', 'Siquirres', 'Talamanca', 'Matina', 'Guácimo'],
};

const PROVINCES = Object.keys(CR_CANTONES);

export default function PortalRegistroPage() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();
  const isEn = language === 'en';

  const [idNumber, setIdNumber] = useState('');
  const [idType, setIdType] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [confirmEmail, setConfirmEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [province, setProvince] = useState('');
  const [canton, setCanton] = useState('');
  const [district, setDistrict] = useState('');
  const [exactAddress, setExactAddress] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = isEn
        ? 'Create Account | JRS Cargo Client Portal'
        : 'Crear Cuenta | Portal de Clientes JRS Cargo';
    }
  }, [isEn]);

  const cantonesList = province ? CR_CANTONES[province] || [] : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError(isEn ? 'Email addresses do not match.' : 'Los correos electrónicos no coinciden.');
      return;
    }
    if (password.length < 8) {
      setError(
        isEn ? 'Password must be at least 8 characters long.' : 'La contraseña debe tener al menos 8 caracteres.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError(isEn ? 'Passwords do not match.' : 'Las contraseñas no coinciden.');
      return;
    }
    if (!acceptedTerms) {
      setError(
        isEn
          ? 'You must accept the Service Conditions, Terms and Conditions, and Privacy Policy.'
          : 'Debes aceptar las Condiciones de Servicio, Términos y Condiciones y Política de Privacidad.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/portal/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idNumber: idNumber.trim(),
          idType,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          confirmEmail: confirmEmail.trim(),
          phone: phone.trim(),
          password,
          confirmPassword,
          province,
          canton,
          district: district.trim(),
          exactAddress: exactAddress.trim(),
          acceptedTerms,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        try {
          localStorage.setItem('jrs_portal_last_activity', String(Date.now()));
          localStorage.setItem('jrs_portal_saved_email', email.trim().toLowerCase());
        } catch {
          // ignore
        }
        router.push('/portal');
        router.refresh();
      } else {
        setError(data.error || 'No se pudo completar tu registro.');
      }
    } catch {
      setError('Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100dvh] bg-[#040D14] px-4 sm:px-6 flex items-center justify-center relative overflow-hidden"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top) + 1.5rem)',
        paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)',
      }}
    >
      <div className="pointer-events-none absolute -top-40 -left-32 w-[30rem] h-[30rem] rounded-full bg-[#12435E]/35 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-44 -right-32 w-[30rem] h-[30rem] rounded-full bg-[#F59E0B]/15 blur-[140px]" />

      <div className="relative z-10 w-full max-w-3xl rounded-[2rem] bg-white shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] border border-white/15 overflow-hidden">
        {/* Franja tricolor del logo */}
        <div className="flex h-1 w-full">
          <div className="w-[55%] bg-[#0B2737]" />
          <div className="w-[27%] bg-[#F59E0B]" />
          <div className="w-[18%] bg-[#EF4444]" />
        </div>

        {/* Encabezado */}
        <div className="bg-gradient-to-br from-[#071824] via-[#0B2737] to-[#12435E] px-6 sm:px-8 py-5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white p-1.5 flex items-center justify-center shadow-sm shrink-0">
              <Image src="/logo.png" alt="JRS Cargo" width={32} height={32} className="object-contain" priority />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg tracking-tight leading-none flex items-center gap-2">
                <UserPlus size={17} className="text-[#FACC15] shrink-0" />
                <span className="truncate">{isEn ? 'Create Locker Account' : 'Crear Cuenta de Casillero'}</span>
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FACC15] mt-1">
                JRS Cargo Costa Rica
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center rounded-full bg-white/10 p-0.5 border border-white/15">
              <button
                type="button"
                onClick={() => setLanguage('es')}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  language === 'es' ? 'bg-white text-[#0B2737]' : 'text-slate-200 hover:text-white'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0B2737]' : 'text-slate-200 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>
            <Link
              href="/portal/login"
              className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1"
            >
              <span>{isEn ? 'Sign In' : 'Iniciar Sesión'}</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          {/* Sección 1: Datos Personales */}
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-base font-bold text-[#0B2737]">
                {isEn ? 'Enter Your Information' : 'Ingrese sus Datos'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'ID Number *' : 'Nro. Identificación *'}
                </label>
                <input
                  type="text"
                  required
                  value={idNumber}
                  onChange={e => setIdNumber(e.target.value)}
                  placeholder={isEn ? 'Identification Number' : 'Número de Identificación'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] focus:ring-4 focus:ring-[#12435E]/10 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'ID Type *' : 'Tipo de Identificación *'}
                </label>
                <select
                  required
                  value={idType}
                  onChange={e => setIdType(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                >
                  <option value="">{isEn ? 'Select' : 'Seleccione'}</option>
                  <option value="Cédula Física">{isEn ? 'National ID (Cédula Física)' : 'Cédula Física'}</option>
                  <option value="Cédula Jurídica">{isEn ? 'Corporate ID (Cédula Jurídica)' : 'Cédula Jurídica'}</option>
                  <option value="DIMEX">DIMEX</option>
                  <option value="NITE">NITE</option>
                  <option value="Pasaporte">{isEn ? 'Passport' : 'Pasaporte'}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'First Name *' : 'Nombre *'}
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  placeholder={isEn ? 'First Name' : 'Nombre'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Last Name *' : 'Apellidos *'}
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  placeholder={isEn ? 'Last Name' : 'Apellidos'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Email — Will be your username *' : 'Correo Electrónico — Será tu usuario *'}
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder={isEn ? 'e.g. name@email.com' : 'Ejem: nombre@correo.com'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Confirm Email *' : 'Confirmar Correo Electrónico *'}
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={confirmEmail}
                  onChange={e => setConfirmEmail(e.target.value)}
                  placeholder={isEn ? 'e.g. name@email.com' : 'Ejem: nombre@correo.com'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Mobile Phone *' : 'Teléfono Móvil *'}
                </label>
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder={isEn ? 'e.g. 8888-8888' : 'Ej: 8888-8888'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Password (min. 8) *' : 'Contraseña (mín. 8) *'}
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B2737] cursor-pointer"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Confirm Password *' : 'Confirmar Contraseña *'}
                </label>
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Sección 2: Dirección principal y de facturación */}
          <div className="space-y-4">
            <div className="border-b border-slate-200 pb-2">
              <h2 className="text-base font-bold text-[#0B2737]">
                {isEn ? 'Primary & Billing Address (Costa Rica)' : 'Dirección principal y de facturación'}
              </h2>
              <p className="text-xs text-slate-500 italic mt-0.5">
                {isEn
                  ? 'This address will be used as your primary delivery and billing address.'
                  : 'La siguiente dirección será tomada como dirección principal y dirección de facturación.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Province *' : 'Provincia *'}
                </label>
                <select
                  required
                  value={province}
                  onChange={e => {
                    setProvince(e.target.value);
                    setCanton('');
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                >
                  <option value="">{isEn ? 'Select' : 'Seleccione'}</option>
                  {PROVINCES.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'Canton *' : 'Cantón *'}
                </label>
                <select
                  required
                  disabled={!province}
                  value={canton}
                  onChange={e => setCanton(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none disabled:opacity-60"
                >
                  <option value="">{isEn ? 'Select' : 'Seleccione'}</option>
                  {cantonesList.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                  {isEn ? 'District *' : 'Distrito *'}
                </label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={e => setDistrict(e.target.value)}
                  placeholder={isEn ? 'e.g. San Pablo' : 'Ej: San Pablo'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                {isEn ? 'Exact Address *' : 'Dirección Exacta *'}
              </label>
              <textarea
                rows={3}
                required
                value={exactAddress}
                onChange={e => setExactAddress(e.target.value)}
                placeholder={
                  isEn
                    ? 'Enter your detailed address (landmarks, house or apartment number)...'
                    : 'Escriba su dirección detallada (otras señas, número de casa o apartamento)...'
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm text-slate-900 focus:bg-white focus:border-[#12435E] outline-none resize-none"
              />
            </div>
          </div>

          {/* Sección 3: Acuerdo de usuario + Términos y Condiciones + Privacidad */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-[#EF4444]">
              {isEn ? '* User Agreement' : '* Acuerdo de usuario'}
            </p>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/90 text-xs text-slate-700 leading-relaxed space-y-3">
              <p className="font-bold text-[#0B2737] underline">
                {isEn ? 'Service Conditions:' : 'Condiciones de Servicio:'}
              </p>
              <p>
                Por la presente autorizo a <strong className="text-[#0B2737]">JRS CARGO</strong> a que revise el
                contenido de mi envío a su plena discreción conforme a lo expuesto en el código de regulaciones
                federales CFR 49 y debido a que <strong className="text-[#0B2737]">JRS CARGO</strong> es un IAC
                (Indirect Air Carrier) regulado por el departamento de seguridad de transporte (TSA).
              </p>
              <hr className="border-slate-200 border-dashed" />
              <p className="text-slate-600">
                I hereby authorize <strong className="text-[#0B2737]">JRS CARGO</strong> to inspect the content of my
                shipment in its sole discretion in accordance with the Code of Federal Regulations CFR 49 and because{' '}
                <strong className="text-[#0B2737]">JRS CARGO</strong> is an IAC (Indirect Air Carrier) regulated by
                the Transportation Security Administration (TSA).
              </p>

              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-4">
                <a
                  href="/terminos-y-condiciones"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[#12435E] hover:text-[#0B2737] underline"
                >
                  <FileText size={13} />
                  <span>{isEn ? 'Read JRS Cargo Terms & Conditions' : 'Leer Términos y Condiciones de JRS Cargo'}</span>
                  <ArrowUpRight size={12} />
                </a>
                <a
                  href="/politica-de-privacidad"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-[#12435E] hover:text-[#0B2737] underline"
                >
                  <ShieldCheck size={13} />
                  <span>{isEn ? 'Read Privacy Policy' : 'Leer Política de Privacidad'}</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-800 font-bold cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={e => setAcceptedTerms(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0B2737] focus:ring-[#12435E] shrink-0"
              />
              <span>
                {isEn ? (
                  <>
                    I ACCEPT THE SERVICE CONDITIONS,{' '}
                    <a
                      href="/terminos-y-condiciones"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#12435E] underline"
                    >
                      TERMS AND CONDITIONS
                    </a>{' '}
                    AND{' '}
                    <a
                      href="/politica-de-privacidad"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#12435E] underline"
                    >
                      PRIVACY POLICY
                    </a>{' '}
                    OF JRS CARGO.
                  </>
                ) : (
                  <>
                    ACEPTO LAS CONDICIONES DE SERVICIO, LOS{' '}
                    <a
                      href="/terminos-y-condiciones"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#12435E] underline"
                    >
                      TÉRMINOS Y CONDICIONES
                    </a>{' '}
                    Y LA{' '}
                    <a
                      href="/politica-de-privacidad"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#12435E] underline"
                    >
                      POLÍTICA DE PRIVACIDAD
                    </a>{' '}
                    DE JRS CARGO.
                  </>
                )}
              </span>
            </label>
          </div>

          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-800 font-semibold">
              <AlertCircle size={16} className="text-[#EF4444] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto sm:min-w-[260px] h-12 px-8 rounded-xl bg-gradient-to-r from-[#0B2737] via-[#12435E] to-[#0B2737] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span>
                {loading
                  ? isEn
                    ? 'Creating account...'
                    : 'Creando cuenta...'
                  : isEn
                  ? 'Create Account'
                  : 'Registrarse'}
              </span>
              {!loading && <ArrowRight size={16} className="text-[#FACC15]" />}
            </button>

            <p className="text-xs text-slate-500">
              {isEn ? 'Already have an account?' : '¿Ya tienes cuenta?'}{' '}
              <Link href="/portal/login" className="font-bold text-[#12435E] hover:underline">
                {isEn ? 'Sign In' : 'Inicia Sesión'}
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
