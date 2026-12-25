import { ArrowUpRight, Lock, Mail, MapPin, Phone } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { AcaciaLogo } from './AcaciaLogo';
import { formatWhatsAppLink, sanitizeUrl } from '../utils/security';

export function Footer() {
  const { db, navigate } = useAcacia();
  const { settings, content, services } = db;
  const whatsappUrl = formatWhatsAppLink(
    settings.whatsappNumber,
    'Bonjour ACACIA WORLD GROUP, je souhaite obtenir des informations sur vos services.',
  );

  const socials = [
    { label: 'LinkedIn', url: sanitizeUrl(settings.linkedinUrl) },
    { label: 'Facebook', url: sanitizeUrl(settings.facebookUrl) },
    { label: 'Instagram', url: sanitizeUrl(settings.instagramUrl) },
    { label: 'X', url: sanitizeUrl(settings.xUrl) },
  ].filter((s) => Boolean(s.url));

  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-[#0a2635] text-slate-300 border-t border-navy-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-corp-grid opacity-30" />
      <div
        aria-hidden="true"
        className="ambient-orb-b pointer-events-none absolute -bottom-24 -right-20 w-[340px] h-[340px] rounded-full bg-acacia-500/18 blur-[96px]"
      />
      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Brand column */}
          <div className="lg:col-span-4 space-y-5">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="group inline-flex"
            >
              <AcaciaLogo variant="light" size="md" />
            </a>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              « {content.slogan} »
            </p>
            <div className="space-y-2.5 pt-1 text-sm">
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors"
              >
                <Mail className="w-4 h-4 text-acacia-500 shrink-0" />
                <span>{settings.email}</span>
              </a>
              <div className="flex items-start gap-2.5 text-slate-300">
                <MapPin className="w-4 h-4 text-acacia-500 shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-acacia-500 hover:text-acacia-100 transition-colors"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>WhatsApp · {settings.phoneDisplay || settings.whatsappNumber}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-white mb-4">
              Entreprise
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Accueil', to: '/' as const },
                { label: 'À propos', to: '/a-propos' as const },
                { label: 'Nos projets', to: '/projets' as const },
                { label: 'Partenaires', to: '/partenaires' as const },
                { label: 'Investisseurs', to: '/investisseurs' as const },
                { label: 'Contact', to: '/contact' as const },
              ].map((link) => (
                <li key={link.to}>
                  <a
                    href={`#${link.to}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(link.to);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Sectors */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white mb-4">
              Nos pôles d’activité
            </h3>
            <ul className="space-y-2.5 text-sm">
              {services.map((sector) => (
                <li key={sector.id}>
                  <a
                    href={`#/services/${sector.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/services/${sector.id}`);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {sector.index}. {sector.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Social & Admin access */}
          <div className="lg:col-span-3 space-y-5">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-white mb-4">
                Réseaux &amp; relations
              </h3>
              {socials.length > 0 ? (
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-white transition-colors"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  Liens LinkedIn, Facebook, Instagram et X configurables depuis l’espace administrateur.
                </p>
              )}
            </div>
            <div className="pt-2 border-t border-navy-800">
              <a
                href="#/admin"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/admin');
                }}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-royal-500" />
                <span>Espace administrateur</span>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-navy-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {currentYear} {content.companyName}. Tous droits réservés.</p>
          <p>BTP · Mining · Télécommunications · Automobile</p>
        </div>
      </div>
    </footer>
  );
}
