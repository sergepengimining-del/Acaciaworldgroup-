import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { sanitizeUrl } from '../utils/security';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: SafeImageProps) {
  const safeSrc = sanitizeUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (!safeSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-royal-700 text-white p-6 text-center ${className}`}
      >
        <Building2 className="w-8 h-8 text-acacia-500 mb-2.5 opacity-90" strokeWidth={1.6} />
        <span className="text-xs font-medium tracking-wide text-white/85 max-w-[22ch] leading-relaxed">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
