'use client';

import { type CSSProperties, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowCtaButton, MaskRise, ScrollReveal } from '../../motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const DOME_PATH = 'M0,220 Q720,-40 1440,220';

export function CTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const archRef = useRef<SVGSVGElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const sheet = sheetRef.current;
      const arch = archRef.current;
      if (!section || !sheet || !arch) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 95%',
            end: 'top top',
            scrub: 0.6,
            refreshPriority: -1,
            invalidateOnRefresh: true,
          },
        });

        // Slow creep (0 -> 0.65), then rapid overtake (0.65 -> 1.0)
        tl.fromTo(
          sheet,
          { scaleX: 0.54, y: 48 },
          { scaleX: 0.72, y: 20, duration: 0.65, ease: 'none' },
          0,
        )
          .fromTo(
            arch,
            { scaleY: 1.4, transformOrigin: 'bottom center' },
            { scaleY: 1.15, duration: 0.65, ease: 'none' },
            0,
          )
          .fromTo(
            sheet,
            { scaleX: 0.72, y: 20 },
            { scaleX: 1.04, y: 0, duration: 0.35, ease: 'power3.in', immediateRender: false },
            0.65,
          )
          .fromTo(
            arch,
            { scaleY: 1.15, transformOrigin: 'bottom center' },
            { scaleY: 0, duration: 0.35, ease: 'power3.in', immediateRender: false },
            0.65,
          )
          .fromTo(
            sheet,
            { '--cta-morph': 0 },
            { '--cta-morph': 1, duration: 1, ease: 'power1.inOut' },
            0,
          );
      });

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      // -mb-[110px] cancels Footer's mt-[110px] so solid --bg meets Footer flush without changing other routes
      className="relative isolate overflow-x-clip mt-[110px] sm:mt-[140px] -mb-[110px] pb-[110px]"
    >
      <div
        ref={sheetRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 origin-center will-change-transform"
        style={
          {
            '--cta-bg':
              'color-mix(in srgb, var(--bg) calc(var(--cta-morph, 1) * 100%), var(--tone-warm))',
            backgroundColor: 'var(--cta-bg)',
          } as CSSProperties
        }
      >
        <svg
          ref={archRef}
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-[calc(100%-1px)] left-0 z-[1] block h-[130px] sm:h-[160px] w-full origin-bottom will-change-transform"
        >
          <path d={`${DOME_PATH} Z`} fill="var(--cta-bg)" />
        </svg>
      </div>
      <div className="flex min-h-[85vh] md:min-h-screen items-center justify-center">
        <div className="w-full max-w-[1180px] mx-auto px-6 sm:px-7 py-24 text-center">
          <ScrollReveal y={26}>
            <h2
              className="mx-auto mb-6 max-w-[14ch]"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 'clamp(42px, 8vw, 96px)',
                lineHeight: 0.94,
                letterSpacing: '-0.048em',
                fontWeight: 600,
                color: 'var(--text)',
              }}
            >
              <MaskRise onScroll duration={0.72}>
                Let&apos;s build something<span style={{ color: 'var(--accent-coral)' }}>.</span>
              </MaskRise>
            </h2>
            <p
              className="mx-auto mb-10 text-[16.5px] sm:text-[18px] leading-[1.65] max-w-[46ch]"
              style={{ color: 'var(--dim)' }}
            >
              Freelance work, full-time roles, or a hard ML problem worth solving — my inbox is open.
            </p>
            <ArrowCtaButton href="/contact">Start a conversation</ArrowCtaButton>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
