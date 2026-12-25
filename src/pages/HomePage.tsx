import { ArrowRight } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { AcaciaLogo } from '../components/AcaciaLogo';
import { SECTOR_LABELS } from '../data/seedData';
import { HeroOverlayStrength, SectorId } from '../types/acacia';
import { Reveal } from '../components/motion/Reveal';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import { AnimatedMedia } from '../components/motion/AnimatedMedia';
import { VideoShowcaseSection } from '../components/VideoShowcaseSection';
import { AdBillboard } from '../components/AdBillboard';

const HERO_OVERLAY_MAP: Record<HeroOverlayStrength, string> = {
  light: 'bg-gradient-to-r from-navy-950/75 via-navy-900/50 to-navy-900/18',
  medium: 'bg-gradient-to-r from-navy-950/94 via-navy-900/78 to-navy-900/35',
  strong: 'bg-gradient-to-r from-navy-950/98 via-navy-900/90 to-navy-900/65',
};

const SECTOR_ACCENTS: Record<
  SectorId,
  { hoverBorder: string; labelColor: string; barGradient: string }
> = {
  btp: {
    hoverBorder: 'hover:border-royal-500/70',
    labelColor: 'text-royal-700',
    barGradient: 'from-navy-900 via-royal-700 to-royal-500',
  },
  mining: {
    hoverBorder: 'hover:border-acacia-500/70',
    labelColor: 'text-acacia-700',
    barGradient: 'from-navy-900 via-acacia-700 to-acacia-500',
  },
  telecom: {
    hoverBorder: 'hover:border-sky-500/70',
    labelColor: 'text-sky-700',
    barGradient: 'from-royal-700 via-sky-600 to-acacia-500',
  },
  automobile: {
    hoverBorder: 'hover:border-emerald-500/70',
    labelColor: 'text-emerald-700',
    barGradient: 'from-navy-900 via-emerald-700 to-royal-600',
  },
};

export function HomePage() {
  const { db, navigate } = useAcacia();
  const { content, services, projects, opportunities, templatePhotos } = db;
  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const featuredVideos = db.videos.filter((v) => v.published && v.featured).slice(0, 6);
  const completedCount = projects.filter((p) => p.status === 'termine').length;
  const activeCount = projects.filter((p) => p.status === 'en_cours').length;

  return (
    <div className="bg-white">
      {/* Hero section — Full panoramic corporate presence with Ken Burns & aurora glow */}
      <section className="relative bg-navy-950 text-white overflow-hidden">
        <div className="absolute inset-0">
          <AnimatedMedia
            src={templatePhotos.heroImageUrl}
            alt="Infrastructures modernes illustrant le BTP, le Mining, les Télécommunications et la Mobilité d'ACACIA WORLD GROUP"
            variant="ken-burns"
            parallax
            className="w-full h-full"
            imgClassName={`opacity-55 ${templatePhotos.heroFocalPoint}`}
            fallbackLabel="ACACIA WORLD GROUP"
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${HERO_OVERLAY_MAP[templatePhotos.heroOverlay]}`}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-corp-grid opacity-30"
          />
          {/* Subtle animated ambient gradient shapes */}
          <div
            aria-hidden="true"
            className="ambient-orb-a pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-royal-600/30 blur-[110px]"
          />
          <div
            aria-hidden="true"
            className="ambient-orb-b pointer-events-none absolute bottom-0 right-0 w-[380px] h-[380px] rounded-full bg-acacia-500/24 blur-[110px]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-transparent to-navy-950/30"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl space-y-6">
            <div className="animate-fade-up inline-flex" style={{ animationDelay: '40ms' }}>
              <AcaciaLogo variant="light" size="md" className="logo-breath" />
            </div>

            <p
              className="animate-fade-up text-sm sm:text-base font-medium text-acacia-400 tracking-wide"
              style={{ animationDelay: '120ms' }}
            >
              « {content.slogan} »
            </p>

            <h1
              className="animate-fade-up text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08] text-gradient-brand"
              style={{ animationDelay: '200ms' }}
            >
              {content.heroTitle}
            </h1>

            <p
              className="animate-fade-up text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl"
              style={{ animationDelay: '280ms' }}
            >
              {content.heroSubtitle}
            </p>

            <div
              className="animate-fade-up pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5"
              style={{ animationDelay: '360ms' }}
            >
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="btn-shine group inline-flex items-center justify-center gap-2 min-h-[48px] px-7 text-sm font-semibold text-white bg-gradient-to-r from-royal-600 to-royal-500 rounded-md whitespace-nowrap"
              >
                <span>Découvrir nos services</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="btn-shine btn-shine-emerald inline-flex items-center justify-center min-h-[48px] px-7 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/30 backdrop-blur-xs rounded-md whitespace-nowrap"
              >
                Nous contacter
              </button>
            </div>
          </div>

          {/* Animated key figures strip below hero headline */}
          <div className="mt-16 pt-8 border-t border-white/15 grid grid-cols-2 md:grid-cols-4 gap-8">
            <Reveal direction="up" delay={120}>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                <AnimatedCounter value={services.length} suffix=" pôles" duration={900} />
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                BTP, Mining, Télécoms et Automobile
              </p>
            </Reveal>
            <Reveal direction="up" delay={200}>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                <AnimatedCounter value={projects.length} suffix=" projets" duration={1100} />
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                {activeCount} en cours · {completedCount} terminés
              </p>
            </Reveal>
            <Reveal direction="up" delay={280}>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                <AnimatedCounter value={opportunities.length} suffix=" dossiers" duration={1200} />
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                Ouverts aux investisseurs et partenaires
              </p>
            </Reveal>
            <Reveal direction="up" delay={360}>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-acacia-400 tabular-nums">
                ISO &amp; HSE
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-300">
                Exigence internationale de qualité
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Executive presentation */}
      <section className="relative py-16 sm:py-24 bg-white border-b border-slate-200 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-[420px] h-[420px] -translate-y-1/2 translate-x-1/3 rounded-full bg-royal-50 blur-3xl opacity-80"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <Reveal direction="left" className="lg:col-span-5">
              <p className="text-xs font-semibold tracking-wider text-royal-600 mb-3">
                Présentation du groupe
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900 leading-tight">
                {content.introHeading}
              </h2>
              <div
                aria-hidden="true"
                className="mt-6 h-1 w-20 rounded-full bg-gradient-to-r from-navy-900 via-royal-600 to-acacia-500"
              />
            </Reveal>
            <Reveal direction="right" delay={120} className="lg:col-span-7 space-y-6">
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[65ch]">
                {content.introBody}
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/a-propos')}
                  className="group inline-flex items-center gap-2 text-sm font-semibold text-royal-700 hover:text-navy-900 transition-colors"
                >
                  <span>Découvrir notre vision et nos valeurs</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/partenaires')}
                  className="group inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-navy-900 transition-colors"
                >
                  <span>Nos partenaires</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Large dynamic advertising billboard */}
      <AdBillboard />

      {/* 4 Strategic Sectors — Asymmetric editorial layout with distinct sector identity & tilt-hover media */}
      <section className="relative py-16 sm:py-24 bg-gradient-to-b from-slate-50 via-white to-slate-50 border-b border-slate-200 overflow-hidden">
        <div
          aria-hidden="true"
          className="ambient-orb-b pointer-events-none absolute -left-24 top-20 w-[340px] h-[340px] rounded-full bg-acacia-100/60 blur-[96px]"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal direction="up" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-wider text-acacia-700 mb-2">
                Nos secteurs d’intervention
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
                Quatre divisions complémentaires au service de vos projets
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-royal-700 hover:text-navy-900 whitespace-nowrap shrink-0"
            >
              <span>Voir tous les services</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
            {services.map((sector, idx) => {
              const spanClass =
                idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
              const accent = SECTOR_ACCENTS[sector.id] || SECTOR_ACCENTS.btp;
              return (
                <Reveal
                  key={sector.id}
                  direction={idx % 2 === 0 ? 'up' : 'zoom'}
                  delay={idx * 90}
                  className={spanClass}
                >
                  <article
                    onClick={() => navigate(`/services/${sector.id}`)}
                    className={`group card-interactive h-full bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col cursor-pointer ${accent.hoverBorder}`}
                  >
                    <AnimatedMedia
                      src={sector.imageUrl}
                      alt={sector.title}
                      variant="tilt-hover"
                      className="aspect-[16/10] w-full bg-navy-900"
                      fallbackLabel={sector.title}
                    />
                    <div
                      aria-hidden="true"
                      className={`h-1 w-full bg-gradient-to-r ${accent.barGradient} opacity-85 transition-opacity duration-200 group-hover:opacity-100`}
                    />
                    <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                      <div>
                        <p className={`text-xs font-semibold mb-2 ${accent.labelColor}`}>
                          {sector.index} · {sector.shortTitle}
                        </p>
                        <h3 className="text-xl sm:text-2xl font-bold text-navy-900 group-hover:text-royal-700 transition-colors">
                          {sector.title}
                        </h3>
                        <p className="mt-2.5 text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                          {sector.summary}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {sector.metrics[0]?.value} {sector.metrics[0]?.label.toLowerCase()}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-royal-700 group-hover:translate-x-1 transition-transform duration-200">
                          <span>Explorer</span>
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured projects — zoom-reveal imagery & crisp depth */}
      <section className="py-16 sm:py-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal direction="up" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-xl">
              <p className="text-xs font-semibold tracking-wider text-royal-600 mb-2">
                Réalisations sélectionnées
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
                Des projets livrés et en cours aux standards internationaux
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/projets')}
              className="group inline-flex items-center gap-2 text-sm font-semibold text-royal-700 hover:text-navy-900 whitespace-nowrap shrink-0"
            >
              <span>Toute la galerie</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredProjects.map((project, idx) => (
              <Reveal key={project.id} direction="up" delay={idx * 95}>
                <article
                  onClick={() => navigate('/projets')}
                  className="group card-interactive h-full flex flex-col border border-slate-200 rounded-xl overflow-hidden bg-white cursor-pointer hover:border-royal-500/50"
                >
                  <AnimatedMedia
                    src={project.images[0]}
                    alt={project.title}
                    variant="zoom-reveal"
                    className="aspect-[4/3] w-full bg-navy-900"
                    fallbackLabel={project.title}
                  />
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 mb-2">
                        <span>{SECTOR_LABELS[project.sector]}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{project.status === 'termine' ? 'Terminé' : 'En cours'}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{project.year}</span>
                      </p>
                      <h3 className="text-lg font-bold text-navy-900 group-hover:text-royal-700 transition-colors leading-snug">
                        {project.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {project.summary}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">{project.metricLabel}</span>
                      <span className="font-mono font-medium text-navy-900 tabular-nums">
                        {project.metricValue}
                      </span>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Published featured videos (only displayed when admin adds videos) */}
      <VideoShowcaseSection videos={featuredVideos} surface="slate" />

      {/* Investor & Contact conversion split with animated navy-emerald gradient band */}
      <section className="relative overflow-hidden py-16 sm:py-24 bg-gradient-to-br from-navy-950 via-navy-900 to-[#0a2f3a] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-corp-grid opacity-35" />
        <div
          aria-hidden="true"
          className="ambient-orb-a pointer-events-none absolute -top-20 -right-16 w-[340px] h-[340px] rounded-full bg-acacia-500/24 blur-[100px]"
        />
        <div
          aria-hidden="true"
          className="ambient-orb-b pointer-events-none absolute -bottom-24 -left-16 w-[320px] h-[320px] rounded-full bg-royal-600/28 blur-[100px]"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <Reveal direction="left" className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold tracking-wider text-acacia-400">
                Investisseurs &amp; Partenariats
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Construisons ensemble des actifs rentables et durables
              </h2>
              <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
                {content.investorsLead}
              </p>
            </Reveal>
            <Reveal
              direction="right"
              delay={120}
              className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end gap-3.5"
            >
              <button
                type="button"
                onClick={() => navigate('/investisseurs')}
                className="btn-shine group inline-flex items-center justify-center gap-2 min-h-[48px] px-6 text-sm font-semibold text-navy-950 bg-white hover:bg-slate-100 rounded-md whitespace-nowrap"
              >
                <span>Espace investisseurs</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="btn-shine btn-shine-emerald inline-flex items-center justify-center min-h-[48px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-royal-600 to-acacia-600 rounded-md whitespace-nowrap"
              >
                Prendre contact
              </button>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}
