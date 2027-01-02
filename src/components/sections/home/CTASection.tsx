'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowCtaButton, MaskRise, ScrollReveal } from '../../motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SCROLL_LOCK_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Space',
  ' ',
  'Home',
  'End',
]);
const SNAP_DURATION_S = 0.72;
const HOLD_AFTER_SNAP_S = 0.4;

type CtaLockPhase = 'idle' | 'animating' | 'settled';

export function CTASection() {
  const sectionRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const sheet = sheetRef.current;
      if (!section || !sheet) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top 95%',
            end: 'top top',
            scrub: 0.2,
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
        let phase: CtaLockPhase = 'idle';
        let scrollTween: gsap.core.Tween | null = null;
        let unlockTimer: gsap.core.Tween | null = null;
        let lockedY = 0;
        let listenersAttached = false;

        const blockEvent = (e: Event) => {
          e.preventDefault();
        };

        const blockScrollKey = (e: KeyboardEvent) => {
          if (SCROLL_LOCK_KEYS.has(e.key) || SCROLL_LOCK_KEYS.has(e.code)) {
            e.preventDefault();
          }
        };

        const holdScrollPosition = () => {
          if (phase !== 'animating' || scrollTween) return;
          if (Math.abs(window.scrollY - lockedY) > 1) {
            window.scrollTo({ top: lockedY, behavior: 'instant' });
          }
        };

        const lockScroll = () => {
          if (listenersAttached) return;
          listenersAttached = true;
          window.addEventListener('wheel', blockEvent, { passive: false, capture: true });
          window.addEventListener('touchmove', blockEvent, { passive: false, capture: true });
          window.addEventListener('keydown', blockScrollKey, { passive: false, capture: true });
          window.addEventListener('scroll', holdScrollPosition, { passive: true });
        };

        const unlockScroll = () => {
          if (!listenersAttached) return;
          listenersAttached = false;
          window.removeEventListener('wheel', blockEvent, { capture: true });
          window.removeEventListener('touchmove', blockEvent, { capture: true });
          window.removeEventListener('keydown', blockScrollKey, { capture: true });
          window.removeEventListener('scroll', holdScrollPosition);
        };

        const clearTimers = () => {
          if (scrollTween) {
            scrollTween.kill();
            scrollTween = null;
          }
          if (unlockTimer) {
            unlockTimer.kill();
            unlockTimer = null;
          }
        };

        const releaseLock = (nextPhase: CtaLockPhase) => {
          clearTimers();
          unlockScroll();
          phase = nextPhase;
        };

        const snapTrigger = ScrollTrigger.create({
          trigger: section,
          start: 'top 52%',
          refreshPriority: -1,
          invalidateOnRefresh: true,
          onEnter: (self) => {
            if (self.direction !== 1 || phase !== 'idle') return;
            const targetY = st
              ? st.end
              : Math.round(window.scrollY + section.getBoundingClientRect().top);
            if (targetY <= window.scrollY + 8) {
              phase = 'settled';
              return;
            }
            phase = 'animating';
            lockedY = targetY;
            const proxy = { y: window.scrollY };
            lockScroll();
            scrollTween = gsap.to(proxy, {
              y: targetY,
              duration: SNAP_DURATION_S,
              ease: 'power3.inOut',
              onUpdate: () => window.scrollTo({ top: proxy.y, behavior: 'instant' }),
              onComplete: () => {
                scrollTween = null;
                window.scrollTo({ top: targetY, behavior: 'instant' });
                // Wait for scrub lag and absorb trailing wheel momentum before unlocking scroll.
                unlockTimer = gsap.delayedCall(HOLD_AFTER_SNAP_S, () => {
                  releaseLock('settled');
                });
              },
            });
          },
          onLeaveBack: () => {
            releaseLock('idle');
          },
        });

        return () => {
          releaseLock('idle');
          snapTrigger.kill();
        };
      });

      mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          sheet,
          { clipPath: 'inset(14px 6% 0px 6% round 36px 36px 0px 0px)' },
          {
            clipPath: 'inset(0px 0% 0px 0% round 0px 0px 0px 0px)',
            ease: 'power2.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 96%',
              end: 'top 42%',
              scrub: 0.35,
              refreshPriority: -1,
              invalidateOnRefresh: true,
            },
          },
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
      className="relative isolate overflow-x-clip mt-16 sm:mt-20 md:mt-[200px] lg:mt-[260px] -mb-[110px] pb-[110px]"
    >
      <div
        ref={sheetRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 border-t border-border motion-safe:border-t-0 md:border-t-0 md:will-change-[clip-path]"
        style={{ backgroundColor: 'var(--bg)' }}
      />
      <div className="flex min-h-[56svh] md:min-h-[100svh] items-center justify-center">
        <div className="w-full max-w-[1180px] mx-auto px-6 sm:px-7 py-16 sm:py-20 md:py-24 text-center">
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
