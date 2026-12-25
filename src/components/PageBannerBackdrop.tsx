import { SafeImage } from './SafeImage';

interface PageBannerBackdropProps {
  src?: string;
  alt: string;
}

export function PageBannerBackdrop({ src, alt }: PageBannerBackdropProps) {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 bg-corp-grid opacity-35" />
      {src && (
        <SafeImage
          src={src}
          alt={alt}
          className="w-full h-full object-cover opacity-35 animate-ken-burns-pan"
          fallbackLabel={alt}
        />
      )}
      <div
        aria-hidden="true"
        className="ambient-orb-a absolute -top-20 -right-16 w-[320px] h-[320px] rounded-full bg-royal-600/25 blur-[88px]"
      />
      <div
        aria-hidden="true"
        className="ambient-orb-b absolute -bottom-24 left-1/4 w-[280px] h-[280px] rounded-full bg-acacia-500/20 blur-[92px]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-navy-950/92 via-navy-900/78 to-navy-900/55"
      />
    </div>
  );
}
