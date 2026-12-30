'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { WipeReveal } from '../../motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface SkillGroup {
  name: string;
  items: string[];
}

export function SkillsSection({ groups }: { groups: SkillGroup[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const container = rowsRef.current;
      if (!container || groups.length < 2) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: container,
            start: 'top 78%',
            end: 'bottom 58%',
            scrub: 0.6,
            refreshPriority: -1,
            invalidateOnRefresh: true,
          },
        });

        let firstAnimated = true;
        gsap.utils.toArray<HTMLElement>('.skill-band').forEach((band, i) => {
          if (i === 0) return;
          const row = band.querySelector<HTMLElement>('.skill-row');
          const content = band.querySelector<HTMLElement>('.skill-content');
          if (!row || !content) return;

          const pos = firstAnimated ? 0 : '-=0.35';
          firstAnimated = false;
          // Keep row background opaque while fading only content so lower rows never bleed through.
          tl.fromTo(row, { yPercent: -100 }, { yPercent: 0, ease: 'none', duration: 1 }, pos).fromTo(
            content,
            { opacity: 0.25 },
            { opacity: 1, ease: 'none', duration: 1 },
            '<',
          );
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [groups.length] },
  );

  if (groups.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="relative z-0 max-w-[1180px] mx-auto px-6 sm:px-7 pt-14 sm:pt-20 lg:pt-24"
    >
      <WipeReveal className="mb-[38px]">
        <h2
          className="m-0"
          style={{
            fontFamily: 'var(--font-space-grotesk), sans-serif',
            fontSize: 'clamp(32px, 5vw, 56px)',
            letterSpacing: '-0.04em',
            fontWeight: 600,
            color: 'var(--text)',
          }}
        >
          The toolkit
        </h2>
      </WipeReveal>

      <div ref={rowsRef} className="relative">
        {groups.map((g, i) => (
          <div
            key={g.name}
            className={`skill-band relative overflow-hidden border-t border-border ${
              i === groups.length - 1 ? 'border-b border-border' : ''
            }`}
            style={{ zIndex: groups.length - i }}
          >
            <div
              className={`skill-row transition-[background-color] duration-700 ease-out ${
                i > 0 ? 'will-change-transform' : ''
              }`}
              style={{ backgroundColor: 'var(--active-tone, var(--tone-warm))' }}
            >
              <div className="skill-content grid gap-4 sm:gap-8 py-8 sm:py-10 px-1 sm:px-3 grid-cols-1 md:grid-cols-[56px_minmax(180px,240px)_1fr] items-baseline">
                <span
                  className="text-[12px] tabular-nums"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3
                  className="m-0 text-[12px] font-medium uppercase tracking-[0.12em]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                >
                  {g.name}
                </h3>
                <ul className="m-0 p-0 list-none flex flex-wrap gap-x-7 gap-y-2.5">
                  {g.items.map((item) => (
                    <li
                      key={item}
                      className="text-[19px] sm:text-[23px] font-medium leading-[1.3]"
                      style={{
                        fontFamily: 'var(--font-space-grotesk), sans-serif',
                        letterSpacing: '-0.025em',
                        color: 'var(--text)',
                      }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
