'use client';

import { useState, useMemo, useEffect } from 'react';
import { MessageCircle, Box, Scale, Calculator } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/context/LanguageContext';
import { getActiveRates, rates } from '@/data/rates';

type Origin = 'USA' | 'Spain' | 'China';
type Service = 'Air' | 'Sea';
type WeightUnit = 'lb' | 'kg';
type SeaMethod = 'ft3' | 'dimensions';

export default function QuoteCalculator() {
  const { t, language } = useLanguage();
  const [origin, setOrigin] = useState<Origin>('USA');
  const [service, setService] = useState<Service>('Air');
  const [activeRates, setActiveRates] = useState(() => ({
    usaAir: rates.usaAir,
    usaSea: rates.usaSea,
    spainAir: rates.spainAir,
    chinaAir: rates.chinaAir,
    usaAirIncludesVat: false,
    usaSeaIncludesVat: false,
    spainAirIncludesVat: false,
    chinaAirIncludesVat: false,
  }));

  useEffect(() => {
    setActiveRates(getActiveRates());
  }, []);
  
  // Air state
  const [weight, setWeight] = useState<string>('');
  const [weightUnit, setWeightUnit] = useState<WeightUnit>('lb');
  
  // Sea state
  const [seaMethod, setSeaMethod] = useState<SeaMethod>('ft3');
  const [ft3, setFt3] = useState<string>('');
  const [length, setLength] = useState<string>('');
  const [width, setWidth] = useState<string>('');
  const [height, setHeight] = useState<string>('');

  // Handle Event from Rates
  useEffect(() => {
    const handleSetQuote = (event: Event) => {
      const customEvent = event as CustomEvent<{ origin: Origin; service: Service }>;
      if (customEvent.detail) {
        setOrigin(customEvent.detail.origin);
        setService(customEvent.detail.service);
      }
    };

    window.addEventListener('setQuoteCalculator', handleSetQuote);
    return () => window.removeEventListener('setQuoteCalculator', handleSetQuote);
  }, []);

  // Handle Origin Change
  const handleOriginChange = (newOrigin: Origin) => {
    setOrigin(newOrigin);
    if (newOrigin !== 'USA') {
      setService('Air');
    }
  };

  // Calculations
  const quoteResult = useMemo(() => {
    let total = 0;
    let rateApplied = 0;
    let appliedDimensionStr = '';
    
    try {
      if (service === 'Air') {
        const w = parseFloat(weight) || 0;
        const weightInLb = weightUnit === 'kg' ? w * 2.20462 : w;
        
        if (origin === 'USA') rateApplied = activeRates.usaAir;
        if (origin === 'Spain') rateApplied = activeRates.spainAir;
        if (origin === 'China') rateApplied = activeRates.chinaAir;
        
        total = weightInLb * rateApplied;
        appliedDimensionStr = weightUnit === 'kg' 
          ? `${w || 0} kg (≈ ${weightInLb.toFixed(2)} lb)` 
          : `${w || 0} lb`;
      } else if (service === 'Sea' && origin === 'USA') {
        rateApplied = activeRates.usaSea;
        let calculatedFt3 = 0;
        
        if (seaMethod === 'ft3') {
          calculatedFt3 = parseFloat(ft3) || 0;
          appliedDimensionStr = `${calculatedFt3 || 0} ft³`;
        } else {
          const l = parseFloat(length) || 0;
          const w = parseFloat(width) || 0;
          const h = parseFloat(height) || 0;
          calculatedFt3 = (l / 30.48) * (w / 30.48) * (h / 30.48);
          appliedDimensionStr = `${l}×${w}×${h} cm (≈ ${calculatedFt3.toFixed(2)} ft³)`;
        }
        
        total = calculatedFt3 * rateApplied;
      }
    } catch (e) {
      console.error("Error calculating total:", e);
    }

    const finalTotal = isNaN(total) || total < 0 ? 0 : total;

    return {
      total: finalTotal.toFixed(2),
      rateApplied,
      appliedDimensionStr,
      isValid: finalTotal > 0,
    };
  }, [origin, service, weight, weightUnit, seaMethod, ft3, length, width, height, activeRates]);

  const originName = origin === 'USA' 
    ? (language === 'en' ? 'United States' : 'Estados Unidos')
    : origin === 'Spain' ? (language === 'en' ? 'Spain' : 'España') : 'China';
  const serviceName = service === 'Air' ? (language === 'en' ? 'Air Freight' : 'Aéreo') : (language === 'en' ? 'Ocean Freight' : 'Marítimo');
  const includesVat =
    origin === 'USA'
      ? service === 'Air'
        ? activeRates.usaAirIncludesVat
        : activeRates.usaSeaIncludesVat
      : false;
  const vatSuffix = includesVat
    ? language === 'en'
      ? 'VAT incl.'
      : 'IVA incluido'
    : language === 'en'
    ? '+ VAT'
    : 'más IVA';
  const rateLabel =
    service === 'Air'
      ? `US$${quoteResult.rateApplied}/lb (${vatSuffix})`
      : `US$${quoteResult.rateApplied}/ft³ (${vatSuffix})`;

  // WhatsApp Message
  const waMessage = language === 'en'
    ? `Hello JRS CARGO 👋\nI would like to confirm a shipping quote.\n\nOrigin: ${originName}\nService: ${serviceName}\nWeight/Dimensions: ${quoteResult.appliedDimensionStr}\nRate: ${rateLabel}\nWeb Estimate: US$${quoteResult.total}\n\nCould you please help me proceed?`
    : `Hola JRS CARGO 👋\nQuiero confirmar una cotización.\n\nOrigen: ${originName}\nServicio: ${serviceName}\nPeso/Dimensiones: ${quoteResult.appliedDimensionStr}\nTarifa: ${rateLabel}\nEstimado web: US$${quoteResult.total}\n\n¿Me pueden ayudar a confirmar el envío?`;
  const waUrl = `https://wa.me/50672601238?text=${encodeURIComponent(waMessage)}`;

  return (
    <section id="cotizador" className="py-12 lg:py-16 bg-white relative overflow-hidden">
      <div className="container-max relative z-10">
        <div data-parallax-header className="text-center mb-10 sm:mb-12 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white shadow-sm border border-slate-200/90 text-brand-blue font-bold text-xs sm:text-sm mb-4">
            <Calculator size={15} className="text-brand-red" />
            <span>{language === 'en' ? 'Calculator' : 'Cotizador'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#0B2737] tracking-tight mb-2">
            {language === 'en' ? (
              <>Estimate your <span className="text-brand-red">shipping cost</span></>
            ) : (
              <>Calcula el costo de tu <span className="text-brand-red">envío</span></>
            )}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            {t.calculator.subtitle}
          </p>
        </div>

        <div data-parallax-content className="grid lg:grid-cols-12 gap-8 max-w-5xl mx-auto">
          {/* Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl shadow-soft border border-slate-200/90">
            {/* Paso 1 */}
            <div className="mb-8 relative z-20">
              <h3 className="text-lg font-bold text-brand-blue mb-4 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-blue text-white flex items-center justify-center text-sm">1</span>
                {t.calculator.tabOrigin}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['USA', 'Spain', 'China'] as Origin[]).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      handleOriginChange(o);
                    }}
                    className={`py-3 px-4 rounded-xl font-medium transition-all duration-200 border-2 cursor-pointer ${
                      origin === o 
                        ? 'border-brand-blue bg-brand-blue text-white shadow-md' 
                        : 'border-gray-200 text-brand-text-gray hover:border-brand-blue/30 hover:bg-gray-50'
                    }`}
                  >
                    {o === 'USA' ? (language === 'en' ? 'USA' : 'EE. UU.') : o === 'Spain' ? (language === 'en' ? 'Spain' : 'España') : 'China'}
                  </button>
                ))}
              </div>
            </div>

            {/* Paso 2 */}
            <div className="mb-8 relative z-20">
              <h3 className="text-lg font-bold text-brand-blue mb-4 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-blue text-white flex items-center justify-center text-sm">2</span>
                {t.calculator.tabService}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setService('Air');
                  }}
                  className={`py-3 px-4 rounded-xl font-medium transition-all duration-200 border-2 cursor-pointer ${
                    service === 'Air' 
                      ? 'border-brand-blue bg-brand-blue text-white shadow-md' 
                      : 'border-gray-200 text-brand-text-gray hover:border-brand-blue/30 hover:bg-gray-50'
                  }`}
                >
                  {t.calculator.serviceAir}
                </button>
                {origin === 'USA' && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setService('Sea');
                    }}
                    className={`py-3 px-4 rounded-xl font-medium transition-all duration-200 border-2 cursor-pointer ${
                      service === 'Sea' 
                        ? 'border-brand-blue bg-brand-blue text-white shadow-md' 
                        : 'border-gray-200 text-brand-text-gray hover:border-brand-blue/30 hover:bg-gray-50'
                    }`}
                  >
                    {t.calculator.serviceSea}
                  </button>
                )}
              </div>
            </div>

            {/* Paso 3: Inputs */}
            <div className="relative z-20">
              <h3 className="text-lg font-bold text-brand-blue mb-4 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-brand-blue text-white flex items-center justify-center text-sm">3</span>
                {t.calculator.tabDetails}
              </h3>
              
              {service === 'Air' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-brand-text-gray mb-2">{t.calculator.weightLabel}</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-brand-text-light">
                        <Scale size={18} />
                      </div>
                      <input 
                        type="number" 
                        min="0"
                        step="0.1"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder="Ej. 10"
                        className="input-field pl-11 w-full relative z-30"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-brand-text-gray mb-2">{language === 'en' ? 'Unit' : 'Unidad'}</label>
                    <select 
                      value={weightUnit}
                      onChange={(e) => setWeightUnit(e.target.value as WeightUnit)}
                      className="select-field w-full relative z-30"
                    >
                      <option value="lb">{t.calculator.unitLb}</option>
                      <option value="kg">{t.calculator.unitKg}</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-4 mb-4 border-b border-gray-100 pb-2">
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setSeaMethod('ft3');
                      }}
                      className={`text-sm font-medium pb-2 border-b-2 transition-colors cursor-pointer ${seaMethod === 'ft3' ? 'border-brand-blue text-brand-blue' : 'border-transparent text-brand-text-gray'}`}
                    >
                      {t.calculator.seaMethodFt3}
                    </button>
                    <button 
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setSeaMethod('dimensions');
                      }}
                      className={`text-sm font-medium pb-2 border-b-2 transition-colors cursor-pointer ${seaMethod === 'dimensions' ? 'border-brand-blue text-brand-blue' : 'border-transparent text-brand-text-gray'}`}
                    >
                      {t.calculator.seaMethodDim}
                    </button>
                  </div>

                  {seaMethod === 'ft3' ? (
                    <div>
                      <label className="block text-sm font-medium text-brand-text-gray mb-2">{t.calculator.seaMethodFt3}</label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-brand-text-light">
                          <Box size={18} />
                        </div>
                        <input 
                          type="number" 
                          min="0"
                          step="0.1"
                          value={ft3}
                          onChange={(e) => setFt3(e.target.value)}
                          placeholder={t.calculator.ft3Placeholder}
                          className="input-field pl-11 w-full relative z-30"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-brand-text-gray mb-2">{t.calculator.lengthCm}</label>
                        <input 
                          type="number" 
                          min="0"
                          value={length}
                          onChange={(e) => setLength(e.target.value)}
                          placeholder="30"
                          className="input-field w-full relative z-30"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-brand-text-gray mb-2">{t.calculator.widthCm}</label>
                        <input 
                          type="number" 
                          min="0"
                          value={width}
                          onChange={(e) => setWidth(e.target.value)}
                          placeholder="30"
                          className="input-field w-full relative z-30"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-brand-text-gray mb-2">{t.calculator.heightCm}</label>
                        <input 
                          type="number" 
                          min="0"
                          value={height}
                          onChange={(e) => setHeight(e.target.value)}
                          placeholder="30"
                          className="input-field w-full relative z-30"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Result Card */}
          <div className="lg:col-span-5 relative z-20">
            <motion.div 
              animate={quoteResult.isValid ? { scale: [0.98, 1], opacity: 1 } : { opacity: 0.95 }}
              transition={{ duration: 0.4 }}
              className="bg-gradient-to-br from-[#0a1e2d] to-brand-blue rounded-3xl p-6 sm:p-8 text-white shadow-2xl shadow-brand-blue/20 h-full flex flex-col relative overflow-hidden border border-white/10"
            >
              
              <h3 className="text-xl font-bold mb-6 text-brand-yellow z-10 flex items-center gap-2">
                {language === 'en' ? 'Estimated Shipping' : 'Tu envío estimado'}
              </h3>
              
              <div className="space-y-4 mb-8 flex-1 z-10">
                <div className="flex justify-between items-center border-b border-white/10 pb-3">
                  <span className="text-brand-light/70 text-sm">{language === 'en' ? 'Origin' : 'Origen'}</span>
                  <span className="font-semibold">{originName}</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/10 pb-3">
                  <span className="text-brand-light/70 text-sm">{language === 'en' ? 'Service' : 'Servicio'}</span>
                  <span className="font-semibold">{serviceName}</span>
                </div>
                <div className="flex justify-between items-center border-b border-white/10 pb-3">
                  <span className="text-brand-light/70 text-sm">{t.calculator.rateApplied}</span>
                  <span className="font-semibold">{rateLabel}</span>
                </div>
                <AnimatePresence>
                  {quoteResult.isValid && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex justify-between items-center border-b border-white/10 pb-3 overflow-hidden"
                    >
                      <span className="text-brand-light/70 text-sm">{language === 'en' ? 'Weight / Dimensions' : 'Peso/Volumen'}</span>
                      <span className="font-semibold text-right max-w-[150px]">{quoteResult.appliedDimensionStr}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="bg-white/10 rounded-2xl p-5 mb-6 backdrop-blur-sm z-10 relative overflow-hidden border border-white/10 shadow-inner">
                <span className="block text-brand-light/80 text-sm mb-1">{t.calculator.estimatedTotal}</span>
                <div className="text-4xl font-black h-[40px] flex items-center">
                  <AnimatePresence mode="popLayout">
                    <motion.div
                      key={quoteResult.isValid ? quoteResult.total : 'empty'}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    >
                      {quoteResult.isValid ? `US$${quoteResult.total}` : 'US$0.00'}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              {quoteResult.isValid ? (
                <a 
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold transition-all duration-300 z-30 bg-[#25D366] hover:bg-[#128C7E] text-white shadow-[0_0_15px_rgba(37,211,102,0.4)] hover:shadow-[0_0_25px_rgba(37,211,102,0.6)] transform hover:-translate-y-1 relative cursor-pointer pointer-events-auto wa-pulse"
                >
                  <MessageCircle size={22} />
                  {language === 'en' ? 'Confirm on WhatsApp' : 'Confirmar por WhatsApp'}
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-xl font-bold transition-all duration-300 z-30 bg-white/10 text-white/40 cursor-not-allowed relative pointer-events-none border border-white/5"
                >
                  <MessageCircle size={22} className="opacity-50" />
                  {language === 'en' ? 'Enter info to estimate' : 'Ingresa datos para cotizar'}
                </button>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
