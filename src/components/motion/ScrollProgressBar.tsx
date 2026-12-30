'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const bar = barRef.current;
    if (!bar) return;

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.15,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      aria-hidden="true"
      data-pdf-hide="true"
      className="fixed top-0 left-0 right-0 z-[80] h-[2px] pointer-events-none"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{ background: 'var(--accent-coral)', transform: 'scaleX(0)' }}
      />
    </div>
  );
}
