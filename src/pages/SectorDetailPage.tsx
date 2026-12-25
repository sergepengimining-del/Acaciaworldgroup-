import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { ContactFormCard } from '../components/ContactFormCard';
import { SectorId } from '../types/acacia';
import { Reveal } from '../components/motion/Reveal';
import { AnimatedMedia } from '../components/motion/AnimatedMedia';
import { VideoShowcaseSection } from '../components/VideoShowcaseSection';

interface SectorDetailPageProps {
  sectorId: SectorId;
}

export function SectorDetailPage({ sectorId }: SectorDetailPageProps) {
  const { db, navigate } = useAcacia();
  const sector = db.services.find((s) => s.id === sectorId) || db.services[0];
  const otherSectors = db.services.filter((s) => s.id !== sector.id);
  const sectorProjects = db.projects.filter((p) => p.sector === sector.id);
  const sectorVideos = db.videos.filter((v) => v.published && v.sector === sector.id);

  return (
    <div className="bg-white">
      {/* Sector Hero */}
      <section className="relative bg-navy-950 text-white overflow-hidden">
        <div className="absolute inset-0">
          <AnimatedMedia
            src={sector.imageUrl}
            alt={sector.title}
            variant="ken-burns"
            parallax
            className="w-full h-full"
            imgClassName="opacity-45"
            fallbackLabel={sector.title}
          />
          <div
            aria-hidden="true"
            className="ambient-orb-b pointer-events-none absolute -bottom-24 right-0 w-[340px] h-[340px] rounded-full bg-acacia-500/22 blur-[100px]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-900/80 to-navy-900/40"
          />
        </div>
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Retour à nos services</span>
          </button>
          <div className="max-w-3xl space-y-4 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-400">
              Division {sector.index} · {sector.shortTitle}
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-gradient-brand">
              {sector.title}
            </h1>
            <p className="text-base sm:text-xl text-slate-200 leading-relaxed">
              {sector.tagline}
            </p>
          </div>
          <div className="mt-12 pt-8 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-6 max-w-2xl">
            {sector.metrics.map((m) => (
              <div key={m.label}>
                <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                  {m.value}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-300">{m.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities & Deliverables */}
      <section className="py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">
                Présentation de la division
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {sector.description}
              </p>
              <div className="pt-4">
                <h3 className="text-sm font-bold text-navy-900 mb-4">
                  Nos domaines d’intervention
                </h3>
                <ul className="space-y-3">
                  {sector.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-3 text-sm sm:text-base text-slate-700">
                      <Check className="w-5 h-5 text-acacia-600 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-8">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-7 sm:p-8 space-y-4">
                <h3 className="text-lg font-bold text-navy-900">
                  Livrables &amp; standards d’exécution
                </h3>
                <ul className="space-y-3">
                  {sector.deliverables.map((d, i) => (
                    <li
                      key={d}
                      className="flex items-start gap-3 pb-3 border-b border-slate-200 last:border-b-0 last:pb-0 text-sm text-slate-700"
                    >
                      <span className="font-mono text-xs text-royal-600 pt-0.5 tabular-nums">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-relaxed">{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Reveal direction="zoom" delay={120}>
                <div className="group rounded-xl overflow-hidden border border-slate-200 aspect-[16/9] bg-navy-900 shadow-sm">
                  <AnimatedMedia
                    src={sector.imageUrl}
                    alt={`Illustration ${sector.title}`}
                    variant="tilt-hover"
                    className="w-full h-full"
                    fallbackLabel={sector.title}
                  />
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Related Projects */}
      {sectorProjects.length > 0 && (
        <section className="py-16 sm:py-24 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-wider text-royal-600 mb-2">
                  Réalisations associées
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">
                  Projets dans le secteur {sector.shortTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/projets')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-royal-700 hover:text-navy-900"
              >
                <span>Voir tous les projets</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sectorProjects.map((project, idx) => (
                <Reveal key={project.id} direction="up" delay={idx * 80}>
                  <article
                    onClick={() => navigate('/projets')}
                    className="group card-interactive h-full bg-white border border-slate-200 rounded-xl overflow-hidden cursor-pointer hover:border-royal-500/50"
                  >
                    <AnimatedMedia
                      src={project.images[0]}
                      alt={project.title}
                      variant="zoom-reveal"
                      className="aspect-[4/3] bg-navy-900"
                      fallbackLabel={project.title}
                    />
                    <div className="p-6 space-y-2">
                      <p className="text-xs text-slate-500">
                        {project.status === 'termine' ? 'Terminé' : 'En cours'} ·{' '}
                        <span className="tabular-nums">{project.year}</span>
                      </p>
                      <h3 className="text-lg font-bold text-navy-900 group-hover:text-royal-700 transition-colors">
                        {project.title}
                      </h3>
                      <p className="text-sm text-slate-600 line-clamp-2">{project.summary}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sector Videos */}
      <VideoShowcaseSection
        videos={sectorVideos}
        eyebrow={`Vidéos ${sector.shortTitle}`}
        heading={`Nos opérations ${sector.shortTitle} en images animées`}
        subheading="Reportages et présentations publiés pour cette division."
        surface={sectorProjects.length > 0 ? 'white' : 'slate'}
      />

      {/* Direct inquiry form for this sector */}
      <section className="py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-acacia-700">
              Contact direct division
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-navy-900">
              Discuter d’un projet {sector.shortTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Partagez vos spécifications techniques, votre calendrier ou votre besoin d’approvisionnement. Nos équipes préparent une réponse structurée et adaptée.
            </p>
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-slate-500">
                Explorer nos autres pôles
              </p>
              <div className="flex flex-col gap-2">
                {otherSectors.map((other) => (
                  <button
                    key={other.id}
                    type="button"
                    onClick={() => navigate(`/services/${other.id}`)}
                    className="inline-flex items-center justify-between text-sm font-medium text-navy-900 hover:text-royal-700 py-1.5 border-b border-slate-100 text-left transition-colors"
                  >
                    <span>
                      {other.index}. {other.title}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="lg:col-span-7">
            <ContactFormCard
              defaultSector={sector.id}
              heading={`Demande — ${sector.title}`}
              subheading="Votre message est directement transmis à notre équipe et visible dans l’espace administrateur."
            />
          </div>
        </div>
      </section>
    </div>
  );
}
