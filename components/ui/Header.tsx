'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, UserCircle, PackageOpen, ChevronRight, MessageCircle, Globe } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useHalloween } from '@/components/ui/HalloweenProvider';
import { HalloweenMiniPumpkin } from '@/components/ui/HalloweenIcons';
import { useChristmasSeason } from '@/lib/holiday';
import { ChristmasBrandLogo } from '@/components/ui/ChristmasDecor';

export default function Header() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('inicio');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isNavScrollingRef = useRef(false);
  const navScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { language, setLanguage, t } = useLanguage();
  const { isHalloween } = useHalloween();
  const isChristmas = useChristmasSeason();

  const navLinks = [
    { id: 'inicio', name: t.nav.home, href: '/' },
    { id: 'tracking', name: t.nav.tracking, href: '/#tracking' },
    { id: 'tarifas', name: t.nav.rates, href: '/#tarifas' },
    { id: 'cotizador', name: t.nav.calculator, href: '/#cotizador' },
    { id: 'como-funciona', name: t.nav.howItWorks, href: '/#como-funciona' },
    { id: 'contacto', name: t.nav.contact, href: '/#contacto' },
  ];

  // Dynamically update browser tab title based on current public route or active section
  useEffect(() => {
    if (typeof document === 'undefined') return;

    if (pathname === '/') {
      const sectionLabels: Record<string, string> = {
        'tracking': t.nav.tracking,
        'tarifas': t.nav.rates,
        'cotizador': t.nav.calculator,
        'como-funciona': t.nav.howItWorks,
        'contacto': t.nav.contact,
      };
      const label = sectionLabels[activeSection];
      document.title = label ? `JRS CARGO CR - ${label}` : 'JRS CARGO CR';
      return;
    }

    if (pathname?.startsWith('/tracking')) {
      document.title = `JRS CARGO CR - ${t.nav.tracking}`;
    } else if (pathname?.startsWith('/tarifas')) {
      document.title = `JRS CARGO CR - ${t.nav.rates}`;
    } else if (pathname?.startsWith('/como-funciona')) {
      document.title = `JRS CARGO CR - ${t.nav.howItWorks}`;
    } else if (pathname?.startsWith('/casillero')) {
      document.title = 'JRS CARGO CR - Casillero';
    } else if (pathname?.startsWith('/registro')) {
      document.title = `JRS CARGO CR - ${t.nav.register}`;
    } else if (pathname?.startsWith('/login')) {
      document.title = `JRS CARGO CR - ${t.nav.login}`;
    } else if (pathname?.startsWith('/terminos-y-condiciones') || pathname?.startsWith('/terms')) {
      document.title = 'JRS CARGO CR - Términos y Condiciones';
    } else if (pathname?.startsWith('/politica-de-privacidad') || pathname?.startsWith('/privacy')) {
      document.title = 'JRS CARGO CR - Política de Privacidad';
    } else {
      document.title = 'JRS CARGO CR';
    }
  }, [pathname, activeSection, language, t]);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    let ticking = false;

    const updateScrollState = () => {
      const scrollY = window.scrollY;
      // Histéresis: activa a >60px, desactiva a <10px para evitar parpadeo
      setIsScrolled((prev) => (prev ? scrollY > 10 : scrollY > 60));

      if (isNavScrollingRef.current) {
        ticking = false;
        return;
      }

      // Section scroll spy
      const sections = ['contacto', 'como-funciona', 'cotizador', 'tarifas', 'tracking'];
      let found = '';
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 240 && rect.bottom >= 100) {
            found = id;
            break;
          }
        }
      }
      if (!found && scrollY < 250) {
        found = 'inicio';
      }
      if (found) {
        setActiveSection(found);
      }
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateScrollState);
      }
    };

    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && ['tracking', 'tarifas', 'cotizador', 'como-funciona', 'contacto'].includes(hash)) {
        setActiveSection(hash);
      } else if (!hash && window.scrollY < 250) {
        setActiveSection('inicio');
      }
    };

    handleHashChange();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('hashchange', handleHashChange);
    updateScrollState();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    (e.currentTarget as HTMLElement)?.blur();
    setIsMobileMenuOpen(false);

    const lockNavScroll = () => {
      isNavScrollingRef.current = true;
      if (navScrollTimeoutRef.current) clearTimeout(navScrollTimeoutRef.current);
      navScrollTimeoutRef.current = setTimeout(() => {
        isNavScrollingRef.current = false;
      }, 750);
    };

    if (href === '/') {
      if (window.location.pathname === '/') {
        e.preventDefault();
        lockNavScroll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        history.pushState(null, '', '/');
        setActiveSection('inicio');
      }
      return;
    }

    if (href.startsWith('/#')) {
      const targetId = href.replace('/#', '');
      const element = document.getElementById(targetId);
      if (element) {
        e.preventDefault();
        lockNavScroll();
        const headerOffset = 90;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
        history.pushState(null, '', href);
        setActiveSection(targetId);
      }
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 ${
          isMobileMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        } transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled && !isMobileMenuOpen ? 'pt-2 sm:pt-3 px-3 sm:px-6' : 'pt-0 px-0'
        }`}
      >
        {/* Barra completa (estado superior): se desvanece suavemente al hacer scroll */}
        <div
          aria-hidden="true"
          className={`glass-bar absolute top-0 left-0 right-0 h-16 sm:h-20 pointer-events-none transition-opacity duration-500 ease-out ${
            isScrolled && !isMobileMenuOpen ? 'opacity-0' : 'opacity-100'
          } ${isChristmas && !isHalloween && pathname === '/' ? '!shadow-none !border-b-0' : ''}`}
        />
        <div
          className={`relative mx-auto w-full max-w-7xl flex items-center justify-between gap-4 pointer-events-auto transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full border ${
            isScrolled && !isMobileMenuOpen
              ? 'glass-pill py-2 px-5 sm:px-7'
              : 'bg-transparent border-transparent shadow-none py-3 px-4 sm:px-6 lg:px-8'
          }`}
        >
          {/* Logo (en temporada navideña: logo original recortado + gorro integrado) */}
          <Link
            href="/"
            className="relative flex-shrink-0 flex items-center outline-none focus:outline-none"
            style={{ outline: 'none', WebkitTapHighlightColor: 'transparent' }}
            onClick={(e) => handleNavClick(e, '/')}
          >
            {isChristmas && !isHalloween ? (
              <ChristmasBrandLogo
                className={`w-auto transition-all duration-500 ease-out ${
                  isScrolled && !isMobileMenuOpen
                    ? 'h-[20px] sm:h-[22px] lg:h-[23px]'
                    : 'h-[24px] sm:h-[27px] lg:h-[28px]'
                }`}
              />
            ) : (
              <Image
                src="/logo.png"
                alt="JRS CARGO"
                width={819}
                height={1024}
                className={`w-auto object-contain transition-all duration-500 ease-out ${
                  isScrolled && !isMobileMenuOpen
                    ? 'h-11 sm:h-12 lg:h-[50px]'
                    : 'h-14 sm:h-16 lg:h-[64px]'
                }`}
                priority
              />
            )}
          </Link>

          {/* Center: Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  style={{ outline: 'none', WebkitTapHighlightColor: 'transparent', boxShadow: 'none' }}
                  className={`px-3.5 py-1.5 text-[14px] xl:text-[15px] transition-colors duration-150 outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 focus-visible:ring-0 select-none cursor-pointer ${
                    isActive
                      ? 'text-brand-blue font-bold'
                      : 'text-slate-600 font-medium hover:text-brand-blue'
                  }`}
                >
                  {link.name}
                </a>
              );
            })}
          </nav>

          {/* Right: Desktop Actions */}
          <div className="hidden lg:flex items-center space-x-3 xl:space-x-4 shrink-0">
            {/* Language Switcher: Compacto, discreto, sin banderas */}
            <div className="inline-flex items-center bg-slate-100/80 rounded-full p-0.5 border border-slate-200/80 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLanguage('es')}
                className={`px-2 py-0.5 rounded-full transition-all ${
                  language === 'es'
                    ? 'bg-white text-brand-blue shadow-2xs font-extrabold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Español"
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full transition-all ${
                  language === 'en'
                    ? 'bg-white text-brand-blue shadow-2xs font-extrabold'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="English"
              >
                EN
              </button>
            </div>

            {/* Iniciar sesión */}
            <Link
              href="/portal/login"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-[14px] font-bold text-slate-700 hover:text-brand-blue rounded-full hover:bg-slate-100/70 transition-colors"
            >
              <UserCircle size={19} className="text-slate-500" />
              <span>{t.nav.login}</span>
            </Link>

            {/* Crear mi casillero */}
            <Link
              href="/portal/registro"
              className="relative group inline-flex items-center gap-2 bg-brand-blue hover:bg-[#0c2f42] text-white font-bold text-[14px] px-5 py-2.5 rounded-full shadow-sm hover:shadow transition-all"
            >
              {isHalloween && (
                <span className="absolute -top-2.5 -right-2 pointer-events-none transform rotate-12 animate-bounce">
                  <HalloweenMiniPumpkin size={20} />
                </span>
              )}
              <PackageOpen size={18} className="text-brand-yellow" />
              <span>{t.nav.register}</span>
            </Link>
          </div>

          {/* Mobile Right Controls */}
          <div className="lg:hidden flex items-center gap-2">
            {/* Quick Mobile Language Toggle: sin banderas, ultra compacto */}
            <div className="flex items-center bg-slate-100 rounded-full p-0.5 border border-slate-200 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLanguage('es')}
                className={`px-2 py-0.5 rounded-full transition-all ${
                  language === 'es'
                    ? 'bg-white text-brand-blue shadow-2xs font-extrabold'
                    : 'text-slate-500'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded-full transition-all ${
                  language === 'en'
                    ? 'bg-white text-brand-blue shadow-2xs font-extrabold'
                    : 'text-slate-500'
                }`}
              >
                EN
              </button>
            </div>

            {/* Hamburger Button */}
            <button
              type="button"
              className="p-2 text-slate-700 hover:text-brand-blue hover:bg-slate-100 rounded-xl transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown from Header */}
        {isMobileMenuOpen && (
          <div className="lg:hidden relative z-50 pointer-events-auto bg-white/98 backdrop-blur-xl border-t border-slate-100 shadow-2xl max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain">
            <div className="px-4 py-4 space-y-1">
              {/* Navigation Links */}
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    style={{ outline: 'none', WebkitTapHighlightColor: 'transparent', boxShadow: 'none' }}
                    className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-base font-semibold transition-colors outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 select-none cursor-pointer ${
                      isActive
                        ? 'text-brand-blue bg-slate-100 font-bold'
                        : 'text-slate-700 hover:text-brand-blue hover:bg-slate-50'
                    }`}
                  >
                    <span>{link.name}</span>
                    <ChevronRight size={18} className="text-slate-400" />
                  </a>
                );
              })}

              {/* Language Selector Row inside Drawer: Sin banderas */}
              <div className="pt-3 pb-2 px-3 flex items-center justify-between border-t border-slate-100 mt-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe size={14} /> {language === 'es' ? 'Idioma' : 'Language'}
                </span>
                <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-full border border-slate-200 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setLanguage('es')}
                    className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                      language === 'es'
                        ? 'bg-white text-brand-blue shadow-2xs font-extrabold'
                        : 'text-slate-600'
                    }`}
                  >
                    Español
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                      language === 'en'
                        ? 'bg-white text-brand-blue shadow-2xs font-extrabold'
                        : 'text-slate-600'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Action Buttons in Mobile Drawer */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <Link
                  href="/portal/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full py-3 px-4 text-sm font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 rounded-xl transition-colors cursor-pointer select-none"
                >
                  <UserCircle size={19} className="text-slate-600" />
                  <span>{t.nav.login}</span>
                </Link>

                <Link
                  href="/portal/registro"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="relative group flex items-center justify-center gap-2 w-full py-3.5 px-4 text-sm font-bold text-white bg-brand-blue hover:bg-[#0c2f42] active:bg-[#092230] rounded-xl shadow-md transition-colors cursor-pointer select-none"
                >
                  {isHalloween && (
                    <span className="absolute -top-2 right-4 pointer-events-none transform rotate-12 drop-shadow-xs">
                      <HalloweenMiniPumpkin size={15} />
                    </span>
                  )}
                  <PackageOpen size={19} className="text-brand-yellow" />
                  <span>{t.nav.register}</span>
                </Link>

                {/* Direct WhatsApp help link */}
                <a
                  href="https://wa.me/50672601238"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setTimeout(() => setIsMobileMenuOpen(false), 200);
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 px-4 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 active:bg-emerald-200 rounded-xl transition-colors mt-2 cursor-pointer select-none"
                >
                  <MessageCircle size={16} className="text-emerald-600" />
                  <span>{language === 'es' ? 'Atención por WhatsApp: +506 7260 1238' : 'WhatsApp Support: +506 7260 1238'}</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Backdrop for mobile menu when open */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity duration-200"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}
