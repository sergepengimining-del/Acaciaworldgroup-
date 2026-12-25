import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export type RevealDirection = 'up' | 'left' | 'right' | 'zoom';

interface RevealProps {
  children: React.ReactNode;
  direction?: RevealDirection;
  delay?: number;
  className?: string;
}

export function Reveal({
  children,
  direction = 'up',
  delay = 0,
  className = '',
}: RevealProps) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reduced]);

  const directionClass =
    direction === 'left'
      ? 'reveal-left'
      : direction === 'right'
        ? 'reveal-right'
        : direction === 'zoom'
          ? 'reveal-zoom'
          : 'reveal-up';

  return (
    <div
      ref={ref}
      style={reduced || delay === 0 ? undefined : { transitionDelay: `${delay}ms` }}
      className={`reveal-base ${directionClass} ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
