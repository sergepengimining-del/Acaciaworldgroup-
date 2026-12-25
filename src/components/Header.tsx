import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { AcaciaLogo } from './AcaciaLogo';
import { PageRoute } from '../types/acacia';

const NAV_ITEMS: { label: string; route: PageRoute }[] = [
  { label: 'À propos', route: '/a-propos' },
  { label: 'Services', route: '/services' },
  { label: 'Projets', route: '/projets' },
  { label: 'Partenaires', route: '/partenaires' },
  { label: 'Investisseurs', route: '/investisseurs' },
];

const MOBILE_LINKS: { label: string; route: PageRoute; indent?: boolean }[] = [
  { label: 'Accueil', route: '/' },
  { label: 'À propos', route: '/a-propos' },
  { label: 'Nos services', route: '/services' },
  { label: 'Construction & BTP', route: '/services/btp', indent: true },
  { label: 'Mining', route: '/services/mining', indent: true },
  { label: 'Télécommunications', route: '/services/telecom', indent: true },
  { label: 'Automobile', route: '/services/automobile', indent: true },
  { label: 'Nos projets', route: '/projets' },
  { label: 'Partenaires', route: '/partenaires' },
  { label: 'Investisseurs', route: '/investisseurs' },
  { label: 'Contact', route: '/contact' },
];

export function Header() {
  const { route, navigate } = useAcacia();
  const [mobileMounted, setMobileMounted] = useState(false);
  const [mobileClosing, setMobileClosing] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openMobileMenu = () => {
    setMobileClosing(false);
    setMobileMounted(true);
  };

  const closeMobileMenu = () => {
    if (!mobileMounted || mobileClosing) return;
    setMobileClosing(true);
    window.setTimeout(() => {
      setMobileMounted(false);
      setMobileClosing(false);
    }, 230);
  };

  useEffect(() => {
    if (mobileMounted) {
      closeMobileMenu();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  useEffect(() => {
    if (!mobileMounted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMobileMenu();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileMounted]);

  const isNavActive = (itemRoute: PageRoute) => {
    if (itemRoute === '/services') {
      return route === '/services' || route.startsWith('/services/');
    }
    return route === itemRoute;
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-16 md:h-[72px] transition-all duration-300 border-b ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-slate-200 shadow-[0_6px_24px_-16px_rgba(11,31,58,0.28)]'
            : 'bg-white/90 backdrop-blur-md border-slate-200/70'
        }`}
      >
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark & single-line wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="group whitespace-nowrap shrink-0 focus-visible:outline-offset-4"
            aria-label="Accueil ACACIA WORLD GROUP"
          >
            <AcaciaLogo size="md" />
          </a>

          {/* Zone 2: 5 concise single-line nav links with animated gradient underline */}
          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.route);
              return (
                <a
                  key={item.route}
                  href={`#${item.route}`}
                  data-active={active ? 'true' : 'false'}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.route);
                  }}
                  className={`nav-link-animated py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    active ? 'text-navy-900 font-semibold' : 'hover:text-navy-900'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action on desktop, animated menu button on mobile */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className="btn-shine hidden lg:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 rounded-md whitespace-nowrap shrink-0"
            >
              Nous contacter
            </a>
            <button
              type="button"
              onClick={mobileMounted && !mobileClosing ? closeMobileMenu : openMobileMenu}
              aria-label={mobileMounted && !mobileClosing ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileMounted && !mobileClosing}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-md text-navy-900 hover:bg-slate-100 active:scale-95 transition-all"
            >
              {mobileMounted && !mobileClosing ? (
                <X className="w-6 h-6 transition-transform duration-200 rotate-0" />
              ) : (
                <Menu className="w-6 h-6 transition-transform duration-200" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Animated mobile slide-over navigation */}
      {mobileMounted && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className={`fixed inset-0 bg-navy-950/55 backdrop-blur-xs ${
              mobileClosing ? 'drawer-backdrop-out' : 'drawer-backdrop-in'
            }`}
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
          <div
            className={`relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl flex flex-col ${
              mobileClosing ? 'drawer-panel-out' : 'drawer-panel-in'
            }`}
          >
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <AcaciaLogo size="sm" />
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Fermer la navigation"
                className="inline-flex items-center justify-center w-10 h-10 rounded-md text-slate-700 hover:bg-slate-100 active:scale-95 transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav
              aria-label="Navigation mobile"
              className="flex-1 overflow-y-auto px-4 py-5 space-y-1"
            >
              {MOBILE_LINKS.map((item, idx) => {
                const active = route === item.route;
                return (
                  <a
                    key={item.route}
                    href={`#${item.route}`}
                    style={
                      mobileClosing
                        ? undefined
                        : { animationDelay: `${Math.min(idx * 28, 260)}ms` }
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.route);
                      closeMobileMenu();
                    }}
                    className={`flex items-center min-h-[44px] px-3 rounded-md text-sm transition-colors ${
                      !mobileClosing ? 'animate-fade-up' : ''
                    } ${
                      item.indent ? 'pl-7 text-slate-600' : 'font-medium text-navy-900'
                    } ${
                      active
                        ? 'bg-royal-50 text-royal-700 font-semibold'
                        : 'hover:bg-slate-100 active:bg-slate-200/70'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <a
                href="#/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact');
                  closeMobileMenu();
                }}
                className="btn-shine w-full inline-flex items-center justify-center min-h-[44px] px-4 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 to-royal-600 rounded-md"
              >
                Nous contacter
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
