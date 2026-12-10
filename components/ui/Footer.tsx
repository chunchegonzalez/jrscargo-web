'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Mail, Phone, Camera, MapPin, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="relative overflow-hidden bg-gradient-to-br from-[#061621] via-[#0B2737] to-[#113950] text-white py-12 sm:py-16">
      {/* Reflejos ambientales suaves (GPU puro sin blur pesado) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 w-96 h-96 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(56,189,248,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-96 h-96 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(250,204,21,0.15) 0%, rgba(250,204,21,0) 70%)',
        }}
      />

      <div className="container-max px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Panel Principal Glass */}
        <div className="rounded-3xl bg-white/[0.06] border border-white/15 ring-1 ring-inset ring-white/10 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] p-7 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-10">
            {/* Brand */}
            <div className="space-y-5 flex flex-col items-center md:items-start text-center md:text-left">
              <Link
                href="/"
                className="inline-flex items-center px-4 py-2.5 rounded-2xl bg-white/95 shadow-lg ring-1 ring-white/40 transition-transform duration-200 hover:scale-[1.02]"
              >
                <Image
                  src="/logo.png"
                  alt="JRS CARGO"
                  width={160}
                  height={56}
                  className="w-auto h-9 sm:h-10 object-contain"
                />
              </Link>
              <p className="text-slate-300 text-sm leading-relaxed text-balance">
                {t.footer.description}
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.07] border border-white/10 text-[11px] font-semibold text-sky-100">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Miami · Madrid · China → Costa Rica</span>
              </div>
            </div>

            {/* Services */}
            <div className="text-center md:text-left">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FACC15] mb-5">
                {t.footer.services}
              </h3>
              <ul className="space-y-3">
                {[
                  { href: '/#tarifas', label: t.footer.serviceAirUSA },
                  { href: '/#tarifas', label: t.footer.serviceSeaUSA },
                  { href: '/#tarifas', label: t.footer.serviceAirSpain },
                  { href: '/#tarifas', label: t.footer.serviceAirChina },
                ].map(item => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1.5 text-slate-200/90 hover:text-white transition-colors text-sm group"
                    >
                      <span className="w-1 h-1 rounded-full bg-white/30 group-hover:bg-[#FACC15] transition-colors" />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Customers */}
            <div className="text-center md:text-left">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FACC15] mb-5">
                {t.footer.clients}
              </h3>
              <ul className="space-y-3">
                <li>
                  <Link
                    href="/casillero"
                    className="inline-flex items-center gap-1.5 text-slate-200/90 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/30 group-hover:bg-[#FACC15] transition-colors" />
                    <span>Casillero en Miami</span>
                  </Link>
                </li>
                <li>
                  <a
                    href="/portal/registro"
                    className="inline-flex items-center gap-1.5 text-slate-200/90 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/30 group-hover:bg-[#FACC15] transition-colors" />
                    <span>{t.footer.createLocker}</span>
                  </a>
                </li>
                <li>
                  <a
                    href="/portal/login"
                    className="inline-flex items-center gap-1.5 text-slate-200/90 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/30 group-hover:bg-[#FACC15] transition-colors" />
                    <span>{t.footer.loginClient}</span>
                  </a>
                </li>
                <li>
                  <Link
                    href="/#tracking"
                    className="inline-flex items-center gap-1.5 text-slate-200/90 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/30 group-hover:bg-[#FACC15] transition-colors" />
                    <span>{t.footer.trackingLink}</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#cotizador"
                    className="inline-flex items-center gap-1.5 text-slate-200/90 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-1 h-1 rounded-full bg-white/30 group-hover:bg-[#FACC15] transition-colors" />
                    <span>{t.footer.calculatorLink}</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div className="text-center md:text-left flex flex-col items-center md:items-start">
              <h3 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#FACC15] mb-5">
                {t.footer.contact}
              </h3>
              <ul className="space-y-2.5 w-full max-w-xs">
                <li>
                  <a
                    href="https://wa.me/50672601238"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-white/20 text-slate-200 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                      <Phone size={14} />
                    </span>
                    <span className="flex-1 text-left">+506 7260 1238</span>
                    <ArrowUpRight size={13} className="text-white/40 group-hover:text-[#FACC15] transition-colors" />
                  </a>
                </li>
                <li>
                  <a
                    href="mailto:info@jrscargocr.com"
                    className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-white/20 text-slate-200 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
                      <Mail size={14} />
                    </span>
                    <span className="flex-1 text-left truncate">info@jrscargocr.com</span>
                    <ArrowUpRight size={13} className="text-white/40 group-hover:text-[#FACC15] transition-colors" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.instagram.com/jrscargocr/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-white/20 text-slate-200 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-pink-500/20 text-pink-300 flex items-center justify-center shrink-0">
                      <Camera size={14} />
                    </span>
                    <span className="flex-1 text-left">@jrscargocr</span>
                    <ArrowUpRight size={13} className="text-white/40 group-hover:text-[#FACC15] transition-colors" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.google.com/maps/place/JRS+CARGO+CR/@9.9999918,-84.0962979,253m/data=!3m2!1e3!4b1!4m6!3m5!1s0x8fa0e50070b2b9c3:0x57e9993aae41eab2!8m2!3d9.9999905!4d-84.0956542!16s%2Fg%2F11zd7mddck?entry=ttu&g_ep=EgoyMDI2MDgwNS4xIKXMDSoASAFQAw%3D%3D"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-white/20 text-slate-200 hover:text-white transition-colors text-sm group"
                  >
                    <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-[#FACC15] flex items-center justify-center shrink-0">
                      <MapPin size={14} />
                    </span>
                    <span className="flex-1 text-left">Heredia, Costa Rica</span>
                    <ArrowUpRight size={13} className="text-white/40 group-hover:text-[#FACC15] transition-colors" />
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-white/10 pt-6 mt-10 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-slate-400 text-center md:text-left">
              JRS CARGO CR &copy; 2026. {t.footer.rights}
            </p>
            <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 md:pr-20">
              <Link
                href="/politica-de-privacidad"
                className="text-xs text-slate-400 hover:text-white transition-colors p-1.5 -m-1.5"
              >
                {t.footer.privacyPolicy}
              </Link>
              <Link
                href="/terminos-y-condiciones"
                className="text-xs text-slate-400 hover:text-white transition-colors p-1.5 -m-1.5"
              >
                {t.footer.terms}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
