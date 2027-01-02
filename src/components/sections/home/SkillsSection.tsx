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
  const pinRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const pin = pinRef.current;
      const container = rowsRef.current;
      if (!pin || !container || groups.length < 2) return;

      const buildRevealTimeline = (tl: gsap.core.Timeline) => {
        let firstAnimated = true;
        gsap.utils.toArray<HTMLElement>('.skill-band', container).forEach((band, i) => {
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
      };

      const mm = gsap.matchMedia();
      // Default refreshPriority (0) so pinned sections compute in DOM order before [data-tone] and CTA.
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pin,
            pin: true,
            pinSpacing: true,
            scrub: 0.6,
            start: 'top top',
            end: () => `+=${Math.max(480, (groups.length - 1) * 380)}`,
            invalidateOnRefresh: true,
          },
        });

        buildRevealTimeline(tl);
        tl.to({}, { duration: 0.25 });
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.utils.toArray<HTMLElement>('.skill-band', container).forEach((band) => {
          const headerParts = band.querySelectorAll<HTMLElement>('.skill-content > span, .skill-content > h3');
          const chips = band.querySelectorAll<HTMLElement>('.skill-content li');
          const alreadyVisible = band.getBoundingClientRect().top < window.innerHeight * 0.94;

          const tl = gsap.timeline({
            ...(alreadyVisible
              ? {}
              : {
                  scrollTrigger: {
                    trigger: band,
                    start: 'top 90%',
                    once: true,
                    fastScrollEnd: true,
                  },
                }),
          });

          if (headerParts.length > 0) {
            tl.fromTo(
              headerParts,
              { y: 14, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.48,
                stagger: 0.05,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
              },
              0,
            );
          }

          if (chips.length > 0) {
            tl.fromTo(
              chips,
              { y: 12, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.42,
                stagger: 0.03,
                ease: 'power2.out',
                clearProps: 'transform,opacity',
              },
              0.08,
            );
          }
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
      className="relative z-0 overflow-x-clip py-16 sm:py-20 lg:py-0"
    >
      <div
        ref={pinRef}
        className="w-full lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center lg:pt-[96px] lg:pb-16"
      >
        <div className="max-w-[1180px] w-full mx-auto px-6 sm:px-7">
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
                className="skill-band relative overflow-hidden"
                style={{ zIndex: groups.length - i }}
              >
                <div
                  className={`skill-row border-b border-border transition-[background-color] duration-700 ease-out ${
                    i === 0 ? 'border-t' : 'lg:will-change-transform'
                  }`}
                  style={{ backgroundColor: 'var(--active-tone, var(--tone-elevated))' }}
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
        </div>
      </div>
    </section>
  );
}
