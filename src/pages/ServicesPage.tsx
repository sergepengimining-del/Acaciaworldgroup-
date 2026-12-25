import { ArrowRight } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { PageBannerBackdrop } from '../components/PageBannerBackdrop';
import { Reveal } from '../components/motion/Reveal';
import { AnimatedMedia } from '../components/motion/AnimatedMedia';

export function ServicesPage() {
  const { db, navigate } = useAcacia();
  const { services, templatePhotos } = db;

  return (
    <div className="bg-white">
      <section className="relative bg-navy-900 text-white py-16 sm:py-24 overflow-hidden">
        <PageBannerBackdrop
          src={templatePhotos.servicesBannerUrl}
          alt="Nos services ACACIA WORLD GROUP"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-400">
              Nos expertises
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-gradient-brand">
              Quatre secteurs d’activité stratégiques
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              ACACIA WORLD GROUP structure ses compétences autour de quatre pôles intégrés capables de répondre aux appels d’offres internationaux, aux programmes industriels et aux besoins des entreprises exigeantes.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
          {services.map((sector, idx) => {
            const reverse = idx % 2 === 1;
            const mediaVariant = idx % 2 === 0 ? 'tilt-hover' : 'zoom-reveal';
            return (
              <article
                key={sector.id}
                className="group grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-16 sm:pb-20 border-b border-slate-200 last:border-b-0 last:pb-0"
              >
                <Reveal
                  direction={reverse ? 'right' : 'left'}
                  className={`lg:col-span-6 ${reverse ? 'lg:order-2' : ''}`}
                >
                  <div className="rounded-xl overflow-hidden border border-slate-200 h-full min-h-[260px] bg-navy-900 shadow-sm">
                    <AnimatedMedia
                      src={sector.imageUrl}
                      alt={sector.title}
                      variant={mediaVariant}
                      className="w-full h-full min-h-[260px]"
                      fallbackLabel={sector.title}
                    />
                  </div>
                </Reveal>
                <Reveal
                  direction={reverse ? 'left' : 'right'}
                  delay={100}
                  className={`lg:col-span-6 flex flex-col justify-center space-y-5 ${
                    reverse ? 'lg:order-1' : ''
                  }`}
                >
                  <p className="text-xs font-semibold tracking-wider text-royal-600">
                    {sector.index}. Pôle {sector.shortTitle}
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
                    {sector.title}
                  </h2>
                  <p className="text-base text-slate-600 leading-relaxed">
                    {sector.description}
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-1 text-sm text-slate-700">
                    {sector.highlights.slice(0, 6).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-acacia-600 font-bold leading-5" aria-hidden="true">
                          —
                        </span>
                        <span className="leading-snug">{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/services/${sector.id}`)}
                      className="btn-shine group/btn inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 via-royal-700 to-royal-600 rounded-md"
                    >
                      <span>Découvrir {sector.shortTitle}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover/btn:translate-x-1" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/contact')}
                      className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 active:scale-[0.98] rounded-md transition-all"
                    >
                      Demander une offre
                    </button>
                  </div>
                </Reveal>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
