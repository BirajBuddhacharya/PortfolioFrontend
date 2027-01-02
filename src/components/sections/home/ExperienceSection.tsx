'use client';

import { useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import { MaskRise, ScrollReveal, SquiggleLink } from '../../motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface ExperienceItem {
  period: string;
  location: string;
  role: string;
  company: string;
  points: string[];
}

const EASE = [0.22, 1, 0.36, 1] as const;

export function ExperienceSection({ items: experience }: { items: ExperienceItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);
  const lastIdxRef = useRef(0);
  const prefersReducedMotion = useReducedMotion();
  const baseId = useId();

  useGSAP(
    () => {
      const pin = pinRef.current;
      const bar = barRef.current;
      if (!pin || experience.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.create({
          trigger: pin,
          pin: true,
          pinSpacing: true,
          scrub: 0.6,
          start: 'top top',
          end: () => `+=${Math.max(480, experience.length * 420)}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (bar) {
              bar.style.transform = `scaleY(${self.progress})`;
            }
            const nextIdx = Math.min(
              experience.length - 1,
              Math.floor(self.progress * experience.length),
            );
            if (nextIdx !== lastIdxRef.current) {
              lastIdxRef.current = nextIdx;
              setOpenIndex(nextIdx);
              setActiveIndex(nextIdx);
            }
          },
        });
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        const list = listRef.current;
        const mobileBar = mobileBarRef.current;
        if (!list || !mobileBar) return;

        ScrollTrigger.create({
          trigger: list,
          start: 'top 78%',
          end: 'bottom 58%',
          scrub: 0.35,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            mobileBar.style.transform = `scaleY(${self.progress})`;
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [experience.length] },
  );

  if (experience.length === 0) return null;

  const handleToggle = (i: number) => {
    const next = openIndex === i ? null : i;
    setOpenIndex(next);
    if (next !== null) {
      lastIdxRef.current = next;
      setActiveIndex(next);
    }
  };

  return (
    <section ref={sectionRef} className="relative z-10 overflow-x-clip pt-[96px] sm:pt-[124px] lg:pt-0 pb-8 sm:pb-12">
      <div ref={pinRef} className="w-full lg:min-h-screen lg:flex lg:items-start lg:pt-[124px] lg:pb-12">
        <div className="max-w-[1180px] w-full mx-auto px-6 sm:px-7 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(260px,340px)_1fr] lg:gap-16">
          <div className="lg:self-start">
            <h2
              className="m-0 mb-5"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 'clamp(34px, 4.6vw, 54px)',
                lineHeight: 1.02,
                letterSpacing: '-0.04em',
                fontWeight: 600,
                color: 'var(--text)',
              }}
            >
              <MaskRise onScroll duration={0.72}>
                Where I&apos;ve worked
              </MaskRise>
            </h2>
            <p
              className="m-0 mb-7 text-[12px] tabular-nums tracking-[0.06em]"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
            >
              <span style={{ color: 'var(--text)' }}>{String(activeIndex + 1).padStart(2, '0')}</span>
              <span aria-hidden="true"> — </span>
              <span>{String(experience.length).padStart(2, '0')}</span>
            </p>
            <SquiggleLink
              href="/resume"
              className="text-[13px]"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
            >
              <span>full résumé</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </SquiggleLink>
          </div>

          {/* Keep ScrollReveal off the pinned wrapper so GSAP pin math stays exact. */}
          <ScrollReveal staggerSelector=".reveal-item" y={20}>
            <div ref={listRef} className="relative pl-5 lg:pl-12">
              <div
                aria-hidden="true"
                className="lg:hidden pointer-events-none absolute left-0 top-0 bottom-0 w-[2px] overflow-hidden rounded-full"
                style={{ background: 'var(--border-strong)' }}
              >
                <div
                  ref={mobileBarRef}
                  className="h-full w-full origin-top will-change-transform motion-reduce:!scale-y-100"
                  style={{ background: 'var(--accent-coral)', transform: 'scaleY(0)' }}
                />
              </div>
              <div
                aria-hidden="true"
                className="hidden lg:block pointer-events-none absolute left-0 top-0 bottom-0 w-[2px] overflow-hidden rounded-full"
                style={{ background: 'var(--border-strong)' }}
              >
                <div
                  ref={barRef}
                  className="h-full w-full origin-top will-change-transform"
                  style={{ background: 'var(--accent-coral)', transform: 'scaleY(0)' }}
                />
              </div>
              {experience.map((e, i) => {
                  const isOpen = openIndex === i;
                  const triggerId = `${baseId}-trigger-${i}`;
                  const panelId = `${baseId}-panel-${i}`;

                  return (
                    <div
                      key={`${e.company}-${e.role}-${i}`}
                      className={`reveal-item relative border-t border-border ${
                        i === experience.length - 1 ? 'border-b' : ''
                      }`}
                    >
                      <button
                        id={triggerId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => handleToggle(i)}
                        className="group w-full text-left py-7 sm:py-8 pr-1 grid grid-cols-[1fr_auto] sm:grid-cols-[136px_1fr_auto] items-start gap-x-4 sm:gap-x-6 cursor-pointer bg-transparent border-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-coral)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)]"
                      >
                        <span
                          className={`col-start-1 row-start-1 mb-2 sm:mb-0 empty:hidden sm:empty:block sm:pt-[0.45em] text-[12px] tabular-nums leading-[1.4] transition-colors duration-200 motion-reduce:transition-none ${
                            isOpen ? 'text-[var(--accent-coral)]' : 'text-[var(--subtle)]'
                          }`}
                          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                        >
                          {e.period}
                        </span>

                        <span className="col-start-1 row-start-2 sm:col-start-2 sm:row-start-1 min-w-0 block">
                          <span
                            className="block font-semibold leading-[1.12]"
                            style={{
                              fontFamily: 'var(--font-space-grotesk), sans-serif',
                              fontSize: 'clamp(22px, 2.4vw, 30px)',
                              letterSpacing: '-0.03em',
                              color: 'var(--text)',
                            }}
                          >
                            {e.role}{' '}
                            <span className="font-normal" style={{ color: 'var(--subtle)' }}>
                              / {e.company}
                            </span>
                          </span>
                          {e.location && (
                            <span
                              className="block mt-2.5 text-[11.5px] tracking-[0.03em]"
                              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                            >
                              {e.location}
                            </span>
                          )}
                        </span>

                        <Plus
                          aria-hidden="true"
                          className={`col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1 mt-[0.15em] sm:mt-[0.35em] h-5 w-5 shrink-0 transition-[transform,color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                            isOpen
                              ? 'rotate-45 text-[var(--accent-coral)]'
                              : 'rotate-0 text-[var(--subtle)] group-hover:text-[var(--accent-coral)]'
                          }`}
                          strokeWidth={1.6}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && e.points.length > 0 && (
                          <motion.div
                            key="content"
                            id={panelId}
                            role="region"
                            aria-labelledby={triggerId}
                            initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <div className="pb-8 sm:pb-9 pl-0 sm:pl-[calc(136px+1.5rem)] pr-6 sm:pr-12">
                              <ul
                                className="m-0 p-0 list-none space-y-3 text-[14.5px] sm:text-[15px] leading-[1.7] max-w-[62ch]"
                                style={{ color: 'var(--dim)' }}
                              >
                                {e.points.map((pt, j) => (
                                  <li key={j} className="flex items-start gap-3">
                                    <ArrowRight
                                      aria-hidden="true"
                                      className="mt-[0.42em] h-3.5 w-3.5 shrink-0 text-[var(--subtle)]"
                                      strokeWidth={1.75}
                                    />
                                    <span>{pt}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
              })}
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
