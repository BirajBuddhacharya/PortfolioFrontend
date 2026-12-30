'use client';

import { useEffect, useRef } from 'react';

export function MouseGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reduced.matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!glowRef.current) return;
      glowRef.current.style.transform = `translate3d(${e.clientX - 260}px, ${e.clientY - 260}px, 0)`;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div
      ref={glowRef}
      data-pdf-hide="true"
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[1] hidden md:block will-change-transform"
      style={{
        width: 520,
        height: 520,
        transform: 'translate3d(-520px, -520px, 0)',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(255,107,107,0.10) 0%, rgba(255,107,107,0) 65%)',
        animation: 'glowpulse 4s ease-in-out infinite',
      }}
    />
  );
}
