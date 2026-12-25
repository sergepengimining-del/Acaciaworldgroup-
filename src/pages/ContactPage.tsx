import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { ContactFormCard } from '../components/ContactFormCard';
import { formatWhatsAppLink, sanitizeUrl } from '../utils/security';
import { PageBannerBackdrop } from '../components/PageBannerBackdrop';
import { Reveal } from '../components/motion/Reveal';

export function ContactPage() {
  const { db } = useAcacia();
  const { settings, content } = db;
  const whatsappUrl = formatWhatsAppLink(
    settings.whatsappNumber,
    'Bonjour ACACIA WORLD GROUP, je souhaite échanger avec votre équipe.',
  );

  const socials = [
    { label: 'LinkedIn', url: sanitizeUrl(settings.linkedinUrl) },
    { label: 'Facebook', url: sanitizeUrl(settings.facebookUrl) },
    { label: 'Instagram', url: sanitizeUrl(settings.instagramUrl) },
    { label: 'X (Twitter)', url: sanitizeUrl(settings.xUrl) },
  ];

  return (
    <div className="bg-white">
      <section className="relative bg-navy-900 text-white py-16 sm:py-24 overflow-hidden">
        <PageBannerBackdrop
          src={db.templatePhotos.contactBannerUrl}
          alt="Contact ACACIA WORLD GROUP"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-400">
              Nous joindre
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-gradient-brand">
              Contactez {content.companyName}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {content.contactLead}
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Contact Details */}
          <Reveal direction="left" className="lg:col-span-5 space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-navy-900">{content.companyName}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                « {content.slogan} »
              </p>
            </div>

            <div className="space-y-5 border-t border-slate-200 pt-6">
              <div className="flex items-start gap-3.5">
                <Mail className="w-5 h-5 text-royal-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Email officiel</p>
                  <a
                    href={`mailto:${settings.email}`}
                    className="text-base font-semibold text-navy-900 hover:text-royal-700 transition-colors break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-royal-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Localisation</p>
                  <p className="text-sm font-medium text-navy-900 mt-0.5">
                    {settings.address}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{settings.cityCountry}</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Clock className="w-5 h-5 text-royal-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Horaires d’ouverture</p>
                  <p className="text-sm text-slate-700 mt-0.5">{settings.officeHours}</p>
                </div>
              </div>
            </div>

            {/* WhatsApp CTA */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-navy-900 font-bold text-base">
                <MessageCircle className="w-5 h-5 text-acacia-600" />
                <span>Assistance directe WhatsApp</span>
              </div>
              {whatsappUrl ? (
                <>
                  <p className="text-sm text-slate-600">
                    Échangez rapidement avec notre équipe via WhatsApp Business ({settings.phoneDisplay || settings.whatsappNumber}).
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-shine btn-shine-emerald inline-flex items-center justify-center gap-2 min-h-[44px] px-5 text-sm font-semibold text-white bg-gradient-to-r from-acacia-600 to-acacia-500 rounded-md"
                  >
                    <span>Ouvrir WhatsApp</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </>
              ) : (
                <p className="text-sm text-slate-600 leading-relaxed">
                  Le numéro WhatsApp n’est pas encore renseigné. Configurez-le dans l’espace administrateur (Paramètres &amp; Identité) pour activer le bouton de contact direct.
                </p>
              )}
            </div>

            {/* Social Links */}
            <div className="pt-2 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-slate-500">
                Réseaux sociaux
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {socials.map((s) =>
                  s.url ? (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-navy-900 bg-white border border-slate-200 hover:border-royal-500 rounded-md transition-colors"
                    >
                      <span>{s.label}</span>
                      <ArrowUpRight className="w-4 h-4 text-slate-400" />
                    </a>
                  ) : (
                    <div
                      key={s.label}
                      className="flex items-center justify-between px-4 py-2.5 text-sm text-slate-400 bg-slate-50 border border-slate-200 rounded-md"
                    >
                      <span>{s.label}</span>
                      <span className="text-[11px]">À configurer</span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </Reveal>

          {/* Contact Form */}
          <Reveal direction="right" delay={100} className="lg:col-span-7">
            <ContactFormCard />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
