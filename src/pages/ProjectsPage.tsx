import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { SafeImage } from '../components/SafeImage';
import { PageBannerBackdrop } from '../components/PageBannerBackdrop';
import { ProjectItem, ProjectStatus, SectorId } from '../types/acacia';
import { SECTOR_LABELS } from '../data/seedData';
import { Reveal } from '../components/motion/Reveal';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import { AnimatedMedia } from '../components/motion/AnimatedMedia';
import { VideoShowcaseSection } from '../components/VideoShowcaseSection';

export function ProjectsPage() {
  const { db, navigate } = useAcacia();
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [sectorFilter, setSectorFilter] = useState<'all' | SectorId>('all');
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);

  const filtered = db.projects.filter((project) => {
    const matchStatus = statusFilter === 'all' || project.status === statusFilter;
    const matchSector = sectorFilter === 'all' || project.sector === sectorFilter;
    return matchStatus && matchSector;
  });

  const activeCount = db.projects.filter((p) => p.status === 'en_cours').length;
  const doneCount = db.projects.filter((p) => p.status === 'termine').length;
  const publishedVideos = db.videos.filter(
    (v) => v.published && (sectorFilter === 'all' || v.sector === sectorFilter || v.sector === 'general'),
  );

  const openProject = (project: ProjectItem) => {
    setSelected(project);
    setPhotoIdx(0);
  };

  return (
    <div className="bg-white">
      <section className="relative bg-navy-900 text-white py-16 sm:py-24 overflow-hidden">
        <PageBannerBackdrop
          src={db.templatePhotos.projectsBannerUrl}
          alt="Projets ACACIA WORLD GROUP"
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-5 animate-fade-up">
            <p className="text-xs font-semibold tracking-wider text-acacia-400">
              Galerie &amp; Réalisations
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-gradient-brand">
              Nos projets en cours et terminés
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              Découvrez les opérations menées par nos équipes en BTP, Mining, Télécommunications et Automobile. De nouveaux projets peuvent être ajoutés et mis à jour directement depuis l’espace administrateur.
            </p>
          </div>
          <div className="mt-10 pt-8 border-t border-white/15 flex flex-wrap gap-10">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                <AnimatedCounter value={db.projects.length} duration={900} />
              </p>
              <p className="text-xs text-slate-300 mt-1">Total des projets publiés</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-acacia-400 tabular-nums">
                <AnimatedCounter value={activeCount} duration={1000} />
              </p>
              <p className="text-xs text-slate-300 mt-1">Projets en cours</p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-medium text-white tabular-nums">
                <AnimatedCounter value={doneCount} duration={1100} />
              </p>
              <p className="text-xs text-slate-300 mt-1">Projets terminés</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters toolbar */}
      <section className="py-6 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filtrer par avancement"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start overflow-x-auto max-w-full"
          >
            {[
              { id: 'all', label: `Tous (${db.projects.length})` },
              { id: 'en_cours', label: `En cours (${activeCount})` },
              { id: 'termine', label: `Terminés (${doneCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id as 'all' | ProjectStatus)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Tous secteurs' },
                { id: 'btp', label: 'BTP' },
                { id: 'mining', label: 'Mining' },
                { id: 'telecom', label: 'Télécoms' },
                { id: 'automobile', label: 'Automobile' },
              ] as const
            ).map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSectorFilter(sec.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                  sectorFilter === sec.id
                    ? 'bg-navy-900 text-white border-navy-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-navy-900'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Grid */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          {filtered.length === 0 ? (
            <div className="py-16 text-center border border-slate-200 rounded-xl bg-slate-50">
              <p className="text-base font-semibold text-navy-900">
                Aucun projet ne correspond à ces filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSectorFilter('all');
                }}
                className="mt-4 px-4 py-2 text-sm font-medium text-royal-700 hover:underline"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filtered.map((project, idx) => (
                <Reveal key={project.id} direction="up" delay={Math.min(idx * 65, 320)}>
                  <article
                    onClick={() => openProject(project)}
                    className="group card-interactive h-full bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col cursor-pointer hover:border-royal-500/60"
                  >
                    <AnimatedMedia
                      src={project.images[0]}
                      alt={project.title}
                      variant="tilt-hover"
                      className="aspect-[4/3] w-full bg-navy-900"
                      fallbackLabel={project.title}
                    />
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 mb-2">
                        <span>{SECTOR_LABELS[project.sector]}</span>
                        <span aria-hidden="true"> · </span>
                        <span
                          className={
                            project.status === 'termine'
                              ? 'text-acacia-700 font-medium'
                              : 'text-royal-700 font-medium'
                          }
                        >
                          {project.status === 'termine' ? 'Terminé' : 'En cours'}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">{project.year}</span>
                      </p>
                      <h2 className="text-lg font-bold text-navy-900 group-hover:text-royal-700 transition-colors leading-snug">
                        {project.title}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {project.summary}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 truncate pr-2">
                        {project.location}
                      </span>
                      <span className="font-mono font-medium text-navy-900 whitespace-nowrap shrink-0 tabular-nums">
                        {project.metricValue}
                      </span>
                    </div>
                  </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Published Videos Gallery */}
      <VideoShowcaseSection
        videos={publishedVideos}
        eyebrow="Vidéos & reportages"
        heading="Nos réalisations en vidéo"
        subheading="Découvrez les vidéos ajoutées depuis l’espace administrateur."
        surface="white"
      />

      {/* CTA */}
      <section className="py-16 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-navy-900">
              Vous avez un projet d’infrastructure, minier, télécom ou de flotte ?
            </h2>
            <p className="text-sm text-slate-600">
              Échangez avec notre direction technique pour recevoir une étude adaptée.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="btn-shine group inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-navy-900 to-royal-600 rounded-md whitespace-nowrap shrink-0"
          >
            <span>Demander une étude</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* Project Lightbox Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-navy-950/75 backdrop-blur-xs"
            onClick={() => setSelected(null)}
            aria-hidden="true"
          />
          <div className="relative bg-white rounded-xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-fade-up">
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                {SECTOR_LABELS[selected.sector]} ·{' '}
                {selected.status === 'termine' ? 'Terminé' : 'En cours'} ·{' '}
                <span className="tabular-nums">{selected.year}</span>
              </p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Fermer la fiche projet"
                className="inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-[16/9] bg-navy-900 overflow-hidden">
              <SafeImage
                src={selected.images[photoIdx] || selected.images[0]}
                alt={`${selected.title} — vue ${photoIdx + 1}`}
                className="w-full h-full object-cover"
                fallbackLabel={selected.title}
              />
              {selected.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIdx((prev) =>
                        prev === 0 ? selected.images.length - 1 : prev - 1,
                      )
                    }
                    aria-label="Photo précédente"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-navy-950/70 hover:bg-navy-950 text-white flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPhotoIdx((prev) => (prev + 1) % selected.images.length)
                    }
                    aria-label="Photo suivante"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-navy-950/70 hover:bg-navy-950 text-white flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-navy-950/75 text-white text-xs font-mono tabular-nums">
                    {photoIdx + 1} / {selected.images.length}
                  </div>
                </>
              )}
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h3
                  id="project-modal-title"
                  className="text-2xl sm:text-3xl font-bold text-navy-900"
                >
                  {selected.title}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-acacia-600" />
                    {selected.location}
                  </span>
                  <span>Maître d’ouvrage : {selected.client}</span>
                </div>
              </div>

              <p className="text-base text-slate-600 leading-relaxed">
                {selected.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-500 mb-2">
                    Périmètre d’exécution
                  </p>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {selected.scope.map((s) => (
                      <li key={s}>— {s}</li>
                    ))}
                  </ul>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 flex flex-col justify-center">
                  <p className="text-xs text-slate-500">{selected.metricLabel}</p>
                  <p className="mt-1 font-mono text-2xl font-medium text-navy-900 tabular-nums">
                    {selected.metricValue}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    navigate('/contact');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-royal-600 hover:bg-royal-700 rounded-md transition-colors"
                >
                  <span>Discuter d’un projet similaire</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
