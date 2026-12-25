import { ArrowRight, Check } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { PageBannerBackdrop } from '../components/PageBannerBackdrop';
import { Reveal } from '../components/motion/Reveal';
import { AnimatedMedia } from '../components/motion/AnimatedMedia';

export function AboutPage() {
  const { db, navigate } = useAcacia();
  const { content, templatePhotos } = db;

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section className="relative bg-navy-900 text-white py-16 sm:py-24 overflow-hidden">
        <PageBannerBackdrop
          src={templatePhotos.aboutBannerUrl}
          alt="À propos d'ACACIA WORLD GROUP"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-500">
              À propos du groupe
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {content.companyName}
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              {content.aboutLead}
            </p>
          </div>
        </div>
      </section>

      {/* Presentation & visual */}
      <section className="py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <Reveal direction="left" className="lg:col-span-6 space-y-6 flex flex-col justify-center">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">
                Une architecture multiservices pensée pour les grands projets
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {content.aboutHistory}
              </p>
              <p className="text-base text-slate-600 leading-relaxed">
                « {content.slogan} » — cette devise guide chacune de nos interventions, depuis la structuration technique et financière jusqu’à la mise en service et au maintien en condition opérationnelle.
              </p>
            </Reveal>
            <Reveal direction="right" delay={120} className="lg:col-span-6">
              <div className="group rounded-xl overflow-hidden border border-slate-200 h-full min-h-[280px] bg-navy-900">
                <AnimatedMedia
                  src={templatePhotos.aboutFeatureImageUrl}
                  alt="Infrastructures routières et développement urbain réalisés par ACACIA WORLD GROUP"
                  variant="drift"
                  parallax
                  className="w-full h-full min-h-[280px]"
                  fallbackLabel="Infrastructures & Ingénierie"
                />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Reveal direction="up">
              <div className="card-interactive h-full bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-4">
                <p className="text-xs font-semibold tracking-wider text-royal-600">
                  01 · Cap stratégique
                </p>
                <h2 className="text-2xl font-bold text-navy-900">{content.visionTitle}</h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  {content.visionBody}
                </p>
              </div>
            </Reveal>
            <Reveal direction="up" delay={110}>
              <div className="card-interactive h-full bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-4">
                <p className="text-xs font-semibold tracking-wider text-acacia-700">
                  02 · Raison d’être
                </p>
                <h2 className="text-2xl font-bold text-navy-900">{content.missionTitle}</h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  {content.missionBody}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider text-royal-600 mb-2">
              Nos valeurs fondamentales
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
              Les principes qui encadrent chacune de nos opérations
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
            {content.values.map((val, idx) => (
              <Reveal key={val.title} direction="up" delay={idx * 80}>
                <div className="pt-6 border-t border-slate-200 space-y-2.5">
                  <p className="font-mono text-xs text-slate-500 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <h3 className="text-xl font-bold text-navy-900">{val.title}</h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {val.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Engagement */}
      <section className="py-16 sm:py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold tracking-wider text-acacia-700">
                Gouvernance &amp; Responsabilité
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-navy-900">
                {content.commitmentHeading}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {content.commitmentBody}
              </p>
            </div>
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-7 sm:p-9 space-y-5">
              <ul className="space-y-4">
                {content.commitmentPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3.5 text-sm sm:text-base text-slate-700">
                    <Check className="w-5 h-5 text-acacia-600 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="btn-shine group inline-flex items-center gap-2 min-h-[44px] px-5 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 to-royal-600 rounded-md"
                >
                  <span>Découvrir nos services</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 text-sm font-semibold text-navy-900 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors"
                >
                  Nous contacter
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
