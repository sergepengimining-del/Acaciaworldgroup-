import { useState } from 'react';
import { Play, X } from 'lucide-react';
import { VideoItem } from '../types/acacia';
import { SECTOR_LABELS } from '../data/seedData';
import { SafeImage } from './SafeImage';
import { VideoPlayer } from './VideoPlayer';
import { Reveal } from './motion/Reveal';

interface VideoShowcaseSectionProps {
  videos: VideoItem[];
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  surface?: 'white' | 'slate';
}

export function VideoShowcaseSection({
  videos,
  eyebrow = 'Médiathèque vidéo',
  heading = 'Découvrez ACACIA WORLD GROUP en vidéo',
  subheading = 'Présentations de nos pôles, suivis de chantiers et temps forts publiés par notre équipe.',
  surface = 'slate',
}: VideoShowcaseSectionProps) {
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  if (videos.length === 0) return null;

  const sectionBg =
    surface === 'slate' ? 'bg-slate-50 border-b border-slate-200' : 'bg-white border-b border-slate-200';

  return (
    <section className={`py-16 sm:py-24 ${sectionBg}`}>
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
        <Reveal direction="up" className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-wider text-royal-600 mb-2">
            {eyebrow}
          </p>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
            {heading}
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            {subheading}
          </p>
        </Reveal>

        <div
          className={`grid grid-cols-1 gap-6 ${
            videos.length === 1
              ? 'max-w-3xl'
              : videos.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {videos.map((video, idx) => (
            <Reveal key={video.id} direction="up" delay={Math.min(idx * 80, 280)}>
              <article
                onClick={() => setActiveVideo(video)}
                className="group card-interactive h-full bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col cursor-pointer hover:border-royal-500/60"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-navy-950">
                  <SafeImage
                    src={video.posterUrl}
                    alt={video.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    fallbackLabel={video.title}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-navy-950/75 via-navy-950/25 to-transparent flex items-center justify-center"
                  >
                    <span className="w-14 h-14 rounded-full bg-white/95 text-navy-900 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110">
                      <Play className="w-6 h-6 fill-navy-900 ml-0.5" />
                    </span>
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1.5">
                      {SECTOR_LABELS[video.sector] || 'Présentation générale'}
                    </p>
                    <h3 className="text-lg font-bold text-navy-900 group-hover:text-royal-700 transition-colors leading-snug">
                      {video.title}
                    </h3>
                    {video.description && (
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                        {video.description}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Video Lightbox Modal */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="public-video-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-navy-950/85 backdrop-blur-xs"
            onClick={() => setActiveVideo(null)}
            aria-hidden="true"
          />
          <div className="relative bg-navy-950 rounded-xl border border-white/15 shadow-2xl max-w-4xl w-full overflow-hidden animate-fade-up">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-4 text-white">
              <div className="min-w-0">
                <p className="text-[11px] text-acacia-400">
                  {SECTOR_LABELS[activeVideo.sector] || 'Présentation générale'}
                </p>
                <h3
                  id="public-video-title"
                  className="text-sm sm:text-base font-bold truncate"
                >
                  {activeVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Fermer la vidéo"
                className="w-9 h-9 rounded-md inline-flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              <VideoPlayer video={activeVideo} autoPlay />
            </div>
            {activeVideo.description && (
              <div className="px-5 py-4 bg-navy-900 text-sm text-slate-300 leading-relaxed">
                {activeVideo.description}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
