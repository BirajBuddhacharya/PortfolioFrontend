'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function TickerSection({ items }: { items: string[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const row1Ref = useRef<HTMLDivElement>(null);
  const row2Ref = useRef<HTMLDivElement>(null);

  const valid = items.filter(Boolean);
  const splitAt = Math.ceil(valid.length / 2);
  const shifted =
    valid.length > 1 ? [...valid.slice(splitAt), ...valid.slice(0, splitAt)] : valid;
  const row1Items = valid.length > 0 ? [...valid, ...valid, ...valid] : [];
  const row2Items = shifted.length > 0 ? [...shifted, ...shifted, ...shifted] : [];

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      const r1 = row1Ref.current;
      const r2 = row2Ref.current;
      if (!wrap || !r1 || !r2) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          r1,
          { xPercent: -14 },
          {
            xPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: wrap,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.2,
            },
          },
        );
        gsap.fromTo(
          r2,
          { xPercent: -6 },
          {
            xPercent: -14,
            ease: 'none',
            scrollTrigger: {
              trigger: wrap,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.2,
            },
          },
        );
      });

      return () => mm.revert();
    },
    { scope: wrapRef },
  );

  if (valid.length === 0) return null;

  return (
    <section
      ref={wrapRef}
      data-tone="elevated"
      aria-label="Core technologies"
      className="overflow-hidden border-t border-b py-12 sm:py-16 select-none"
      style={{ borderColor: 'var(--border-color)' }}
    >
      {/* Row 1 — Primary editorial display type drifting right on scroll */}
      <div
        ref={row1Ref}
        className="flex w-max items-center will-change-transform mb-2 sm:mb-3"
      >
        {row1Items.map((t, i) => (
          <span
            key={`r1-${i}`}
            className="inline-flex items-center whitespace-nowrap font-medium tracking-[-0.03em]"
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(34px, 6vw, 76px)',
              lineHeight: 1.08,
              color: 'var(--text)',
            }}
          >
            <span>{t}</span>
            <span
              aria-hidden="true"
              className="mx-5 sm:mx-8 font-normal"
              style={{ color: 'var(--subtle)' }}
            >
              -
            </span>
          </span>
        ))}
      </div>

      {/* Row 2 — Muted tonal counterpart drifting left on scroll */}
      <div
        ref={row2Ref}
        className="flex w-max items-center will-change-transform"
      >
        {row2Items.map((t, i) => (
          <span
            key={`r2-${i}`}
            className="inline-flex items-center whitespace-nowrap font-medium tracking-[-0.03em]"
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(34px, 6vw, 76px)',
              lineHeight: 1.08,
              color: 'var(--dim)',
            }}
          >
            <span>{t}</span>
            <span
              aria-hidden="true"
              className="mx-5 sm:mx-8 font-normal"
              style={{ color: 'var(--subtle)' }}
            >
              -
            </span>
          </span>
        ))}
      </div>
    </section>
  );
}
