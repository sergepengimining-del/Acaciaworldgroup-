import { useEffect, useState } from 'react';
import { useAcacia } from '../context/AcaciaContext';
import { sanitizeUrl } from '../utils/security';

interface AcaciaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  markOnly?: boolean;
  animated?: boolean;
  className?: string;
}

export function AcaciaLogo({
  variant = 'dark',
  size = 'md',
  markOnly = false,
  animated = true,
  className = '',
}: AcaciaLogoProps) {
  const { db, ready } = useAcacia();
  const customLogo = sanitizeUrl(db.settings.customLogoUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customLogo]);

  const sizeMap = {
    sm: { icon: 28, text: 'text-sm' },
    md: { icon: 34, text: 'text-[15px]' },
    lg: { icon: 52, text: 'text-xl' },
    xl: { icon: 76, text: 'text-2xl' },
  };
  const cfg = sizeMap[size];
  const isLight = variant === 'light';
  const markAnimClass = animated ? 'logo-mark-ambient' : '';

  const showCustomLogo = Boolean(customLogo && !imgFailed);
  const showLoadingPlaceholder = !showCustomLogo && !ready;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      {showCustomLogo ? (
        <img
          src={customLogo}
          alt="ACACIA WORLD GROUP"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`rounded-md object-contain bg-white/95 shrink-0 ${markAnimClass}`}
          style={{ width: cfg.icon, height: cfg.icon }}
        />
      ) : showLoadingPlaceholder ? (
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center rounded-md bg-white/10 shrink-0"
          style={{ width: cfg.icon, height: cfg.icon }}
        >
          <span className="w-5 h-5 rounded-full border-2 border-acacia-400/30 border-t-acacia-400 animate-spin" />
        </span>
      ) : (
        <svg
          width={cfg.icon}
          height={cfg.icon}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className={`shrink-0 ${markAnimClass}`}
        >
          {/* Globe outer arc */}
          <rect
            x="2"
            y="2"
            width="44"
            height="44"
            rx="10"
            fill={isLight ? '#FFFFFF' : '#0B1F3A'}
          />
          <circle
            cx="24"
            cy="24"
            r="16.5"
            stroke={isLight ? '#1D4ED8' : '#3B82F6'}
            strokeWidth="1.6"
            strokeOpacity="0.45"
          />
          {/* Meridian curve symbolizing international reach */}
          <ellipse
            cx="24"
            cy="24"
            rx="9"
            ry="16.5"
            stroke={isLight ? '#1D4ED8' : '#60A5FA'}
            strokeWidth="1.3"
            strokeOpacity="0.35"
          />
          {/* Acacia canopy (growth green) */}
          <path
            d="M11 21.5C13.5 14.5 19.2 12 24 12C28.8 12 34.5 14.5 37 21.5C32.5 19.6 28.4 19.2 24 19.2C19.6 19.2 15.5 19.6 11 21.5Z"
            fill="#10B981"
          />
          {/* Secondary upper canopy facet */}
          <path
            d="M16 18.2C18.5 14 21.3 12 24 12C26.7 12 29.5 14 32 18.2C29.2 17.1 26.6 16.8 24 16.8C21.4 16.8 18.8 17.1 16 18.2Z"
            fill="#059669"
          />
          {/* Structural trunk & branches representing BTP/stability */}
          <path
            d="M24 20.5V35.5M24 26L17.5 21.8M24 26L30.5 21.8M17.5 35.5H30.5"
            stroke={isLight ? '#0B1F3A' : '#FFFFFF'}
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Foundation bar in royal blue */}
          <path
            d="M13 38H35"
            stroke="#1D4ED8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}
      {!markOnly && (
        <span
          className={`font-display font-bold tracking-tight leading-none ${cfg.text} ${
            isLight ? 'text-white' : 'text-navy-900'
          }`}
        >
          ACACIA WORLD GROUP
        </span>
      )}
    </span>
  );
}
