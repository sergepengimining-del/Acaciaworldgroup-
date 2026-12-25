import { useCallback, useEffect, useState } from 'react';
import { AcaciaProvider, useAcacia } from './context/AcaciaContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { SectorDetailPage } from './pages/SectorDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { PartnersPage } from './pages/PartnersPage';
import { InvestorsPage } from './pages/InvestorsPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { SplashScreen } from './components/motion/SplashScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { PageRoute } from './types/acacia';
import { PAGE_LABELS, classifyClickedElement, trackSiteEvent } from './utils/analytics';
import { sanitizeUrl } from './utils/security';

const SPLASH_SESSION_KEY = 'acacia_splash_shown_v1';

const PAGE_META: Record<PageRoute, { title: string; description: string }> = {
  '/': {
    title: 'ACACIA WORLD GROUP – BTP, Mining, Télécoms & Automobile',
    description:
      'Nous construisons, connectons et propulsons votre avenir à travers quatre pôles : Construction & BTP, Mining, Télécommunications et Automobile.',
  },
  '/a-propos': {
    title: 'À propos – ACACIA WORLD GROUP',
    description:
      'Découvrez l’histoire, la vision, la mission, les valeurs et les engagements d’ACACIA WORLD GROUP.',
  },
  '/services': {
    title: 'Nos services – ACACIA WORLD GROUP',
    description:
      'Construction & BTP, Mining, Télécommunications et Automobile : découvrez nos quatre divisions stratégiques.',
  },
  '/services/btp': {
    title: 'Construction & BTP – ACACIA WORLD GROUP',
    description:
      'Bâtiments, travaux publics, génie civil, immobilier, réhabilitation et projets d’infrastructures.',
  },
  '/services/mining': {
    title: 'Mining & Services Miniers – ACACIA WORLD GROUP',
    description:
      'Services miniers, exploitation, fourniture d’équipements, partenariats et accompagnement de projets miniers.',
  },
  '/services/telecom': {
    title: 'Télécommunications – ACACIA WORLD GROUP',
    description:
      'Infrastructures télécoms, installation de pylônes, fibre optique et solutions technologiques.',
  },
  '/services/automobile': {
    title: 'Automobile & Mobilité – ACACIA WORLD GROUP',
    description:
      'Vente, achat et importation de véhicules, maintenance et solutions de transport professionnel.',
  },
  '/projets': {
    title: 'Nos projets – ACACIA WORLD GROUP',
    description:
      'Galerie des réalisations en cours et terminées en BTP, Mining, Télécommunications et Automobile.',
  },
  '/partenaires': {
    title: 'Partenaires – ACACIA WORLD GROUP',
    description:
      'Entreprises partenaires, fournisseurs, investisseurs et opportunités de collaboration.',
  },
  '/investisseurs': {
    title: 'Investisseurs – ACACIA WORLD GROUP',
    description:
      'Opportunités de partenariat, projets ouverts aux investissements et contact investisseurs.',
  },
  '/contact': {
    title: 'Contact – ACACIA WORLD GROUP',
    description:
      'Contactez ACACIA WORLD GROUP par email, formulaire ou WhatsApp pour vos projets et demandes.',
  },
  '/admin': {
    title: 'Administration – ACACIA WORLD GROUP',
    description: 'Tableau de bord privé de gestion d’ACACIA WORLD GROUP.',
  },
};

function AppShell() {
  const { db, route, ready } = useAcacia();
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const isAdminRoute = window.location.hash.includes('/admin');
    if (isAdminRoute) return false;
    try {
      return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    const meta = PAGE_META[route] || PAGE_META['/'];
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${window.location.pathname}`;
    const ogImageUrl = new URL('og-image.jpg', window.location.href).href;

    const setMetaTag = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    document.title = meta.title;
    setMetaTag('meta[name="description"]', 'name', 'description', meta.description);
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImageUrl);
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', ogImageUrl);
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      route === '/admin'
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    );

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);
  }, [route]);

  // Sync browser favicon & touch icon with the official uploaded Acacia logo
  useEffect(() => {
    const customLogo = sanitizeUrl(db.settings.customLogoUrl);
    if (!customLogo) return;
    const setIconLink = (rel: string) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', rel);
        document.head.appendChild(link);
      }
      link.setAttribute('href', customLogo);
    };
    setIconLink('icon');
    setIconLink('apple-touch-icon');
  }, [db.settings.customLogoUrl]);

  // Anonymous analytics for public pages (never tracks /admin)
  useEffect(() => {
    if (!ready || route === '/admin') return;
    trackSiteEvent({
      type: 'page_view',
      category: 'navigation',
      page: route,
      label: PAGE_LABELS[route] || route,
    });
  }, [ready, route]);

  useEffect(() => {
    if (route === '/admin') return;
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const classified = classifyClickedElement(target);
      if (!classified) return;
      trackSiteEvent({
        type: classified.type,
        category: classified.category,
        page: route,
        label: classified.label,
        target: classified.target,
      });
    };
    document.addEventListener('click', onDocumentClick, { capture: true, passive: true });
    return () => document.removeEventListener('click', onDocumentClick, { capture: true });
  }, [route]);

  const isAdmin = route === '/admin';

  const renderPage = () => {
    switch (route) {
      case '/':
        return <HomePage />;
      case '/a-propos':
        return <AboutPage />;
      case '/services':
        return <ServicesPage />;
      case '/services/btp':
        return <SectorDetailPage sectorId="btp" />;
      case '/services/mining':
        return <SectorDetailPage sectorId="mining" />;
      case '/services/telecom':
        return <SectorDetailPage sectorId="telecom" />;
      case '/services/automobile':
        return <SectorDetailPage sectorId="automobile" />;
      case '/projets':
        return <ProjectsPage />;
      case '/partenaires':
        return <PartnersPage />;
      case '/investisseurs':
        return <InvestorsPage />;
      case '/contact':
        return <ContactPage />;
      case '/admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {showSplash && !isAdmin && <SplashScreen onFinish={handleSplashFinish} />}
      {!isAdmin && <Header />}
      <main className="flex-1">
        {ready ? (
          <div key={route} className="page-transition">
            {renderPage()}
          </div>
        ) : (
          <div className="min-h-[60vh] flex items-center justify-center bg-white" aria-busy="true">
            <div className="w-8 h-8 rounded-full border-2 border-slate-200 border-t-acacia-600 animate-spin" />
          </div>
        )}
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <AiAssistantWidget />}
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AcaciaProvider>
        <AppShell />
      </AcaciaProvider>
    </ErrorBoundary>
  );
}
