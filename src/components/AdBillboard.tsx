import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  Pause,
  Play,
} from 'lucide-react';
import { useAcacia } from '../context/AcaciaContext';
import { getLiveAds, normalizeAdDuration } from '../utils/ads';
import { sanitizeUrl } from '../utils/security';
import { SafeImage } from './SafeImage';
import { Reveal } from './motion/Reveal';
import { useReducedMotion } from './motion/useReducedMotion';

export function AdBillboard() {
  const { db, navigate, recordAdView, recordAdClick } = useAcacia();
  const reduced = useReducedMotion();

  const liveAds = useMemo(() => getLiveAds(db.ads), [db.ads]);
  const [index, setIndex] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const lastViewedKeyRef = useRef<string>('');
  const touchStartXRef = useRef<number | null>(null);

  // Keep index bounded if admin edits/deletes ads
  useEffect(() => {
    if (liveAds.length === 0) {
      setIndex(0);
    } else if (index >= liveAds.length) {
      setIndex(0);
    }
  }, [liveAds.length, index]);

  const currentAd = liveAds[index] || null;
  const durationSeconds = currentAd ? normalizeAdDuration(currentAd.durationSeconds) : 6;
  const isAutoPlaying = !reduced && !paused && !hovered && liveAds.length > 1;

  // Record a view once per displayed rotation slot
  useEffect(() => {
    if (!currentAd) return;
    const viewKey = `${currentAd.id}:${cycleKey}`;
    if (lastViewedKeyRef.current === viewKey) return;
    lastViewedKeyRef.current = viewKey;
    recordAdView(currentAd.id);
  }, [currentAd, cycleKey, recordAdView]);

  // Automatic rotation respecting each ad's configured duration
  useEffect(() => {
    if (!isAutoPlaying || !currentAd) return;
    const timer = window.setTimeout(() => {
      setIndex((prev) => (prev + 1) % liveAds.length);
      setCycleKey((k) => k + 1);
    }, durationSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, currentAd, durationSeconds, liveAds.length]);

  const goToSlide = (nextIdx: number) => {
    if (liveAds.length === 0) return;
    const wrapped = (nextIdx + liveAds.length) % liveAds.length;
    setIndex(wrapped);
    setCycleKey((k) => k + 1);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || liveAds.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 48) {
      if (delta < 0) {
        goToSlide(index + 1);
      } else {
        goToSlide(index - 1);
      }
    }
  };

  const handleAdClick = (e: React.MouseEvent) => {
    if (!currentAd) return;
    recordAdClick(currentAd.id);
    const safeLink = sanitizeUrl(currentAd.targetUrl);
    if (!safeLink) {
      e.preventDefault();
      navigate('/contact');
    }
  };

  // Honest empty billboard state when no active ads have been published yet
  if (liveAds.length === 0) {
    return (
      <section className="py-12 sm:py-16 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal direction="up">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-[#0c3142] text-white border border-navy-800 px-6 sm:px-10 lg:px-12 py-10 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-corp-grid opacity-30" />
              <div
                aria-hidden="true"
                className="ambient-orb-a pointer-events-none absolute -top-20 -right-12 w-[280px] h-[280px] rounded-full bg-acacia-500/22 blur-[90px]"
              />
              <div className="relative max-w-2xl space-y-3">
                <p className="text-xs font-semibold tracking-wider text-acacia-400">
                  Espace publicitaire &amp; partenaires
                </p>
                <h2 className="text-xl sm:text-3xl font-bold tracking-tight text-white">
                  Votre panneau publicitaire grand format est prêt
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Diffusez vos campagnes, affiches et annonces partenaires en rotation automatique avec suivi des vues et des clics.
                </p>
              </div>
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="btn-shine group inline-flex items-center justify-center gap-2 min-h-[46px] px-6 text-sm font-semibold text-navy-950 bg-white hover:bg-slate-100 rounded-md whitespace-nowrap"
                >
                  <Megaphone className="w-4 h-4 text-royal-700" />
                  <span>Réserver cet espace</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  const transitionClass =
    currentAd.transition === 'fade'
      ? 'ad-enter-fade'
      : currentAd.transition === 'zoom'
        ? 'ad-enter-zoom'
        : 'ad-enter-slide';

  const safeTarget = sanitizeUrl(currentAd.targetUrl);
  const safeLogo = sanitizeUrl(currentAd.logoUrl);

  return (
    <section
      aria-label="Espace publicitaire"
      className="py-12 sm:py-16 bg-slate-50 border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-semibold tracking-wider text-slate-500">
            Espace publicitaire partenaires
          </p>
          {liveAds.length > 1 && (
            <p className="font-mono text-xs text-slate-500 tabular-nums">
              {String(index + 1).padStart(2, '0')} / {String(liveAds.length).padStart(2, '0')}
            </p>
          )}
        </div>

        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative overflow-hidden rounded-2xl border border-slate-200 bg-navy-950 shadow-[0_20px_50px_-24px_rgba(11,31,58,0.4)] aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9]"
        >
          {/* Active animated slide */}
          <div
            key={`${currentAd.id}-${cycleKey}`}
            className={`absolute inset-0 ${transitionClass}`}
          >
            <SafeImage
              src={currentAd.imageUrl}
              alt={`${currentAd.companyName} — ${currentAd.slogan}`}
              className="w-full h-full object-cover"
              fallbackLabel={currentAd.companyName}
            />
            {/* Measured dark contrast scrim for crisp readability */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-navy-950/92 via-navy-950/45 to-navy-950/15 sm:bg-gradient-to-r sm:from-navy-950/90 sm:via-navy-950/55 sm:to-transparent"
            />

            {/* Slide content overlay */}
            <div className="absolute inset-0 p-6 sm:p-10 lg:p-14 flex flex-col justify-end sm:justify-center">
              <div className="max-w-xl space-y-4 text-white">
                <div className="flex items-center gap-3">
                  {safeLogo && (
                    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-white/95 p-1.5 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
                      <SafeImage
                        src={safeLogo}
                        alt={`Logo ${currentAd.companyName}`}
                        className="w-full h-full object-contain"
                        fallbackLabel={currentAd.companyName.slice(0, 2)}
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-acacia-400">
                      Annonce partenaire
                    </p>
                    <p className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                      {currentAd.companyName}
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white">
                  {currentAd.slogan}
                </h2>

                {currentAd.description && (
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed line-clamp-2 max-w-lg">
                    {currentAd.description}
                  </p>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  {safeTarget ? (
                    <a
                      href={safeTarget}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-no-track="true"
                      onClick={handleAdClick}
                      className="btn-shine btn-shine-emerald group inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-royal-600 to-acacia-600 rounded-md whitespace-nowrap"
                    >
                      <span>{currentAd.ctaLabel}</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      data-no-track="true"
                      onClick={handleAdClick}
                      className="btn-shine btn-shine-emerald group inline-flex items-center justify-center gap-2 min-h-[44px] px-6 text-sm font-semibold text-white bg-gradient-to-r from-royal-600 to-acacia-600 rounded-md whitespace-nowrap"
                    >
                      <span>{currentAd.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive navigation controls (when multiple ads) */}
          {liveAds.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goToSlide(index - 1)}
                aria-label="Publicité précédente"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-navy-950/60 hover:bg-navy-950/90 text-white border border-white/20 backdrop-blur-xs transition-colors absolute left-4 top-1/2 -translate-y-1/2 z-10"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => goToSlide(index + 1)}
                aria-label="Publicité suivante"
                className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-navy-950/60 hover:bg-navy-950/90 text-white border border-white/20 backdrop-blur-xs transition-colors absolute right-4 top-1/2 -translate-y-1/2 z-10"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? 'Reprendre le défilement' : 'Mettre en pause'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-navy-950/60 hover:bg-navy-950/90 text-white border border-white/20 backdrop-blur-xs transition-colors"
                >
                  {paused ? <Play className="w-4 h-4 ml-0.5" /> : <Pause className="w-4 h-4" />}
                </button>
              </div>

              <div className="absolute bottom-4 left-6 right-6 z-10 flex items-center justify-center gap-2">
                {liveAds.map((ad, idx) => {
                  const active = idx === index;
                  return (
                    <button
                      key={ad.id}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Afficher ${ad.companyName}`}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        active ? 'w-10 bg-white' : 'w-4 bg-white/40 hover:bg-white/70'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Timed auto-advance progress bar */}
              <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15 z-10 overflow-hidden">
                {isAutoPlaying && (
                  <div
                    key={`bar-${currentAd.id}-${cycleKey}`}
                    style={{ animationDuration: `${durationSeconds}s` }}
                    className="ad-progress-bar h-full w-full bg-gradient-to-r from-royal-400 via-acacia-400 to-acacia-500"
                  />
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
