import React, { useEffect, useRef, useState } from 'react';
import { SafeImage } from '../SafeImage';
import { useReducedMotion } from './useReducedMotion';

export type AnimatedMediaVariant =
  | 'ken-burns'
  | 'ken-burns-pan'
  | 'zoom-reveal'
  | 'drift'
  | 'tilt-hover';

interface AnimatedMediaProps {
  src?: string;
  alt: string;
  variant?: AnimatedMediaVariant;
  parallax?: boolean;
  className?: string;
  imgClassName?: string;
  fallbackLabel?: string;
}

export function AnimatedMedia({
  src,
  alt,
  variant = 'zoom-reveal',
  parallax = false,
  className = '',
  imgClassName = '',
  fallbackLabel,
}: AnimatedMediaProps) {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(
    reduced || variant === 'ken-burns' || variant === 'ken-burns-pan',
  );
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
  const [parallaxY, setParallaxY] = useState(0);

  // Scroll-into-view trigger for reveal & drift variants
  useEffect(() => {
    if (reduced || inView) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced, inView]);

  // Subtle GPU-composited scroll parallax
  useEffect(() => {
    if (!parallax || reduced) return;
    let rafId = 0;
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const clamped = Math.max(-1, Math.min(1, progress));
      setParallaxY(clamped * 26);
    };
    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [parallax, reduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || variant !== 'tilt-hover' || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 5,
      ry: (px - 0.5) * 6,
      glareX: px * 100,
      glareY: py * 100,
      active: true,
    });
  };

  const handlePointerLeave = () => {
    if (tilt.active) {
      setTilt({ rx: 0, ry: 0, glareX: 50, glareY: 50, active: false });
    }
  };

  const motionClass = (() => {
    if (reduced) return '';
    switch (variant) {
      case 'ken-burns':
        return 'animate-ken-burns';
      case 'ken-burns-pan':
        return 'animate-ken-burns-pan';
      case 'zoom-reveal':
        return `transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          inView ? 'scale-100 group-hover:scale-[1.06]' : 'scale-110'
        }`;
      case 'drift':
        return `transition-all duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          inView ? 'scale-100 opacity-100 translate-y-0' : 'scale-105 opacity-75 translate-y-3'
        } group-hover:scale-[1.05]`;
      case 'tilt-hover':
        return 'transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07] group-active:scale-[1.03]';
      default:
        return '';
    }
  })();

  const wrapperTransform =
    !reduced && parallax
      ? { transform: `translate3d(0, ${parallaxY.toFixed(1)}px, 0) scale(1.08)` }
      : !reduced && variant === 'tilt-hover' && tilt.active
        ? {
            transform: `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
            transition: 'transform 160ms ease-out',
          }
        : variant === 'tilt-hover'
          ? {
              transform: 'perspective(900px) rotateX(0deg) rotateY(0deg)',
              transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
            }
          : undefined;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <div className="w-full h-full will-change-transform" style={wrapperTransform}>
        <SafeImage
          src={src}
          alt={alt}
          fallbackLabel={fallbackLabel}
          className={`w-full h-full object-cover ${motionClass} ${imgClassName}`}
        />
      </div>

      {/* Subtle luminous sheen overlay on hover for cards */}
      {!reduced && variant === 'tilt-hover' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 0.24 : 0,
            background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.65), transparent 55%)`,
          }}
        />
      )}
    </div>
  );
}
