'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowCtaButton, MaskRise, ScrollReveal } from '../../motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function CTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const sheet = sheetRef.current;
      if (!section || !sheet) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 95%',
            end: 'top top',
            scrub: 0.35,
            refreshPriority: -1,
            invalidateOnRefresh: true,
          },
        });

        // Slow creep (0 -> 0.65), then rapid overtake (0.65 -> 1.0)
        tl.fromTo(
          sheet,
          { clipPath: 'inset(40px 22% 0px 22% round 88px 88px 0px 0px)' },
          {
            clipPath: 'inset(16px 14% 0px 14% round 64px 64px 0px 0px)',
            duration: 0.65,
            ease: 'none',
          },
          0,
        ).fromTo(
          sheet,
          { clipPath: 'inset(16px 14% 0px 14% round 64px 64px 0px 0px)' },
          {
            clipPath: 'inset(0px 0% 0px 0% round 0px 0px 0px 0px)',
            duration: 0.35,
            ease: 'power3.in',
            immediateRender: false,
          },
          0.65,
        );

        const st = tl.scrollTrigger;
        const cancelKeys = new Set([
          'ArrowUp',
          'ArrowDown',
          'PageUp',
          'PageDown',
          'Space',
          ' ',
          'Home',
          'End',
        ]);
        let scrollTween: gsap.core.Tween | null = null;
        let skipped = false;

        const cancelSkip = () => {
          if (scrollTween) {
            scrollTween.kill();
            scrollTween = null;
          }
          window.removeEventListener('wheel', cancelSkip);
          window.removeEventListener('touchstart', cancelSkip);
          window.removeEventListener('keydown', onKeyDown);
        };

        const onKeyDown = (e: KeyboardEvent) => {
          if (cancelKeys.has(e.key) || cancelKeys.has(e.code)) {
            cancelSkip();
          }
        };

        const snapTrigger = ScrollTrigger.create({
          trigger: section,
          start: 'top 52%',
          refreshPriority: -1,
          invalidateOnRefresh: true,
          onEnter: (self) => {
            if (self.direction !== 1 || skipped) return;
            const targetY = st
              ? st.end
              : Math.round(window.scrollY + section.getBoundingClientRect().top);
            if (targetY <= window.scrollY + 8) {
              skipped = true;
              return;
            }
            skipped = true;
            const proxy = { y: window.scrollY };
            window.addEventListener('wheel', cancelSkip, { passive: true });
            window.addEventListener('touchstart', cancelSkip, { passive: true });
            window.addEventListener('keydown', onKeyDown, { passive: true });
            scrollTween = gsap.to(proxy, {
              y: targetY,
              duration: 0.68,
              ease: 'power3.inOut',
              onUpdate: () => window.scrollTo({ top: proxy.y, behavior: 'instant' }),
              onComplete: cancelSkip,
            });
          },
          onLeaveBack: () => {
            cancelSkip();
            skipped = false;
          },
        });

        return () => {
          cancelSkip();
          snapTrigger.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      // -mb-[110px] cancels Footer's mt-[110px] so solid --bg meets Footer flush without changing other routes
      className="relative isolate overflow-x-clip mt-[180px] sm:mt-[240px] lg:mt-[280px] -mb-[110px] pb-[110px]"
    >
      <div
        ref={sheetRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 will-change-[clip-path]"
        style={{ backgroundColor: 'var(--bg)' }}
      />
      <div className="flex min-h-[100svh] items-center justify-center">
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
