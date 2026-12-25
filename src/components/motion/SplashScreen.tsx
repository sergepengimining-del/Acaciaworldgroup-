import { useEffect, useState } from 'react';
import { AcaciaLogo } from '../AcaciaLogo';
import { useAcacia } from '../../context/AcaciaContext';
import { useReducedMotion } from './useReducedMotion';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const { db, ready } = useAcacia();
  const reduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const [maxWaitReached, setMaxWaitReached] = useState(false);

  useEffect(() => {
    const capTimer = window.setTimeout(() => {
      setMaxWaitReached(true);
    }, 4000);
    return () => window.clearTimeout(capTimer);
  }, []);

  useEffect(() => {
    if (reduced) {
      onFinish();
      return;
    }

    if (!ready && !maxWaitReached) return;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 1500);

    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 2050);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(finishTimer);
    };
  }, [reduced, ready, maxWaitReached, onFinish]);

  if (reduced) return null;

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(onFinish, 260);
  };

  return (
    <div
      role="status"
      aria-label="Chargement d'ACACIA WORLD GROUP"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#040d1b] via-[#0b1f3a] to-[#082c38] text-white transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0 scale-[1.04] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle animated architectural grid */}
      <div aria-hidden="true" className="absolute inset-0 bg-corp-grid opacity-55" />

      {/* Luminous floating gradient orbs */}
      <div
        aria-hidden="true"
        className="ambient-orb-a pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-royal-600/35 blur-[96px]"
      />
      <div
        aria-hidden="true"
        className="ambient-orb-b pointer-events-none absolute -bottom-28 -right-24 w-[440px] h-[440px] rounded-full bg-acacia-500/30 blur-[104px]"
      />

      {/* Central emblem stage */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="relative flex items-center justify-center w-44 h-44 sm:w-52 sm:h-52">
          {/* Luminous outer pulse glow */}
          <div
            aria-hidden="true"
            className="splash-halo absolute inset-3 rounded-full bg-gradient-to-tr from-royal-500/35 via-acacia-500/30 to-royal-400/20 blur-2xl"
          />

          {/* Rotating precision rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="splash-ring-cw absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="acaciaSplashRing" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="url(#acaciaSplashRing)"
              strokeWidth="1.75"
              strokeDasharray="110 380"
              strokeLinecap="round"
            />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 200 200"
            className="splash-ring-ccw absolute inset-3 w-[calc(100%-24px)] h-[calc(100%-24px)] opacity-60"
          >
            <circle
              cx="100"
              cy="100"
              r="90"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
              strokeDasharray="4 10"
            />
          </svg>

          {/* Official logo centered with original proportions & colors */}
          <div className="splash-logo-in relative flex items-center justify-center rounded-2xl bg-white/95 p-4 shadow-[0_20px_60px_-15px_rgba(16,185,129,0.4)]">
            <AcaciaLogo variant="dark" size="lg" markOnly />
          </div>
        </div>

        {/* Company wordmark */}
        <div className="splash-text-in mt-6 space-y-2">
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-[0.06em] text-white">
            {db.content.companyName}
          </h1>
          <p className="text-xs sm:text-sm font-medium tracking-[0.18em] text-acacia-400">
            VOTRE PARTENAIRE IDÉAL
          </p>
        </div>

        {/* Signature line */}
        <p className="splash-tagline-in mt-4 text-xs sm:text-sm text-slate-300 max-w-sm leading-relaxed">
          « {db.content.slogan} »
        </p>

        {/* Minimal loading progress bar */}
        <div className="mt-8 w-44 sm:w-56 h-[2px] rounded-full bg-white/15 overflow-hidden">
          <div className="splash-progress-fill h-full w-full bg-gradient-to-r from-royal-400 via-acacia-400 to-acacia-500" />
        </div>
      </div>

      {/* Subtle skip control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-7 right-6 sm:right-8 z-20 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white transition-colors"
      >
        Passer l’intro
      </button>
    </div>
  );
}
