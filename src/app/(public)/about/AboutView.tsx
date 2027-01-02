'use client';

import { useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { TransitionLink } from '../../../components/motion/MotionShell';
import {
  MarkerHighlight,
  MaskRise,
  ScrollReveal,
  SquiggleLink,
  WipeReveal,
} from '../../../components/motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface EducationRow {
  kind: 'Education' | 'Certification';
  period: string;
  title: string;
  place: string;
  location: string;
  body: string;
  points: string[];
}

interface Fact {
  k: string;
  v: string;
}

const NEXT_CHAPTERS = [
  { label: 'Projects', href: '/projects' },
  { label: 'Writing', href: '/blog' },
  { label: 'Résumé', href: '/resume' },
  { label: 'Contact', href: '/contact' },
] as const;

export function AboutView({
  headline,
  paragraphs,
  education,
  facts,
}: {
  headline: string;
  paragraphs: string[];
  education: EducationRow[];
  facts: Fact[];
}) {
  const portraitWrapRef = useRef<HTMLDivElement>(null);
  const portraitImgRef = useRef<HTMLImageElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const sheet1Ref = useRef<HTMLElement>(null);
  const sheet2Ref = useRef<HTMLElement>(null);
  const sheet3Ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const wrap = portraitWrapRef.current;
      const img = portraitImgRef.current;
      if (!wrap || !img) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          img,
          { yPercent: -6, scale: 1.08 },
          {
            yPercent: 6,
            scale: 1.08,
            ease: 'none',
            scrollTrigger: {
              trigger: wrap,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: portraitWrapRef },
  );

  useGSAP(
    () => {
      const stack = stackRef.current;
      if (!stack) return;

      const mm = gsap.matchMedia();

      const animateColophonRow = (tl: gsap.core.Timeline, row: HTMLElement, pos: number) => {
        const label = row.querySelector<HTMLElement>('[data-colophon-label]');
        const value = row.querySelector<HTMLElement>('[data-colophon-value]');
        const rule = row.querySelector<HTMLElement>('[data-colophon-rule]');

        if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, pos);
        if (label) {
          tl.fromTo(label, { y: 20, opacity: 0.08 }, { y: 0, opacity: 1, ease: 'none', duration: 0.85 }, pos);
        }
        if (value) {
          tl.fromTo(
            value,
            { clipPath: 'inset(0% 100% 0% 0%)', y: 26, opacity: 0.12 },
            { clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1, ease: 'none', duration: 1 },
            pos,
          );
        }
      };

      const animateChapterRow = (tl: gsap.core.Timeline, row: HTMLElement, pos: number) => {
        const label = row.querySelector<HTMLElement>('[data-chapter-label]');
        const arrow = row.querySelector<HTMLElement>('[data-chapter-arrow]');
        const rule = row.querySelector<HTMLElement>('[data-chapter-rule]');

        if (rule) tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, pos);
        if (label) {
          tl.fromTo(
            label,
            { clipPath: 'inset(0% 100% 0% 0%)', y: 24, opacity: 0.12 },
            { clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1, ease: 'none', duration: 1 },
            pos,
          );
        }
        if (arrow) {
          tl.fromTo(arrow, { opacity: 0.12, x: -10 }, { opacity: 1, x: 0, ease: 'none', duration: 0.85 }, pos);
        }
      };

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const rules = stack.querySelectorAll<HTMLElement>('[data-draw-rule]');
        rules.forEach((rule) => {
          gsap.fromTo(
            rule,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: rule,
                start: 'top 88%',
                end: 'top 45%',
                scrub: 0.5,
                refreshPriority: -1,
                invalidateOnRefresh: true,
              },
            },
          );
        });
      });

      mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const sheet1 = sheet1Ref.current;
        const sheet2 = sheet2Ref.current;
        const sheet3 = sheet3Ref.current;
        const getPinHoldDist = () => Math.round(window.innerHeight * 0.32);

        if (sheet2) {
          const colophonRows = Array.from(sheet2.querySelectorAll<HTMLElement>('[data-colophon-row]'));
          if (colophonRows.length > 0) {
            const getColophonRevealDist = () => Math.max(460, colophonRows.length * 160);

            ScrollTrigger.create({
              trigger: sheet2,
              pin: true,
              pinSpacing: true,
              start: 'top top',
              end: () => `+=${getColophonRevealDist() + getPinHoldDist() + (sheet3 ? window.innerHeight : 0)}`,
              invalidateOnRefresh: true,
            });

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: sheet2,
                start: 'top top',
                end: () => `+=${getColophonRevealDist()}`,
                scrub: 0.5,
                refreshPriority: -1,
                invalidateOnRefresh: true,
              },
            });

            colophonRows.forEach((row, i) => {
              const pos = i === 0 ? 0 : Math.max(0, tl.duration() - 0.45);
              animateColophonRow(tl, row, pos);
            });
            tl.to({}, { duration: 0.35 });

            const sheet2Inner = sheet2.querySelector<HTMLElement>('[data-sheet-inner]');
            if (sheet2Inner && sheet3) {
              gsap.fromTo(
                sheet2Inner,
                { scale: 1, opacity: 1, y: 0 },
                {
                  scale: 0.95,
                  opacity: 0.45,
                  y: -18,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: sheet3,
                    start: 'top bottom',
                    end: 'top top',
                    scrub: 0.5,
                    refreshPriority: -1,
                    invalidateOnRefresh: true,
                  },
                },
              );
            }
          }
        }

        if (sheet3) {
          const chapterRows = Array.from(sheet3.querySelectorAll<HTMLElement>('[data-chapter-row]'));
          if (chapterRows.length > 0) {
            const getChapterRevealDist = () => Math.max(420, chapterRows.length * 150);

            ScrollTrigger.create({
              trigger: sheet3,
              pin: true,
              pinSpacing: true,
              start: 'top top',
              end: () => `+=${getChapterRevealDist() + getPinHoldDist()}`,
              invalidateOnRefresh: true,
            });

            const tl = gsap.timeline({
              scrollTrigger: {
                trigger: sheet3,
                scrub: 0.5,
                start: 'top top',
                end: () => `+=${getChapterRevealDist()}`,
                refreshPriority: -1,
                invalidateOnRefresh: true,
              },
            });

            chapterRows.forEach((row, i) => {
              const pos = i === 0 ? 0 : Math.max(0, tl.duration() - 0.45);
              animateChapterRow(tl, row, pos);
            });
            tl.to({}, { duration: 0.35 });
          }
        }

        const nextAfterSheet1 = sheet2 ?? sheet3;
        if (sheet1 && nextAfterSheet1) {
          const inner = sheet1.querySelector<HTMLElement>('[data-sheet-inner]');
          if (inner) {
            gsap.fromTo(
              inner,
              { scale: 1, opacity: 1, y: 0 },
              {
                scale: 0.95,
                opacity: 0.45,
                y: -18,
                ease: 'none',
                scrollTrigger: {
                  trigger: nextAfterSheet1,
                  start: 'top bottom',
                  end: 'top 100px',
                  scrub: 0.5,
                  refreshPriority: -1,
                  invalidateOnRefresh: true,
                },
              },
            );
          }
        }
      });

      mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        const sheetCards = [
          sheet2Ref.current?.querySelector<HTMLElement>('[data-sheet-inner]'),
          sheet3Ref.current?.firstElementChild as HTMLElement | null,
        ].filter((el): el is HTMLElement => Boolean(el));

        sheetCards.forEach((inner) => {
          const alreadyVisible = inner.getBoundingClientRect().top < window.innerHeight * 0.94;
          gsap.fromTo(
            inner,
            { y: 24, scale: 0.985 },
            {
              y: 0,
              scale: 1,
              duration: 0.65,
              ease: 'power3.out',
              clearProps: 'transform',
              ...(alreadyVisible
                ? {}
                : {
                    scrollTrigger: {
                      trigger: inner,
                      start: 'top 92%',
                      once: true,
                      fastScrollEnd: true,
                      refreshPriority: -1,
                      invalidateOnRefresh: true,
                    },
                  }),
            },
          );
        });

        stack.querySelectorAll<HTMLElement>('[data-colophon-row]').forEach((row) => {
          const alreadyVisible = row.getBoundingClientRect().top < window.innerHeight * 0.94;
          const tl = gsap.timeline({
            ...(alreadyVisible
              ? {}
              : {
                  scrollTrigger: {
                    trigger: row,
                    start: 'top 92%',
                    once: true,
                    fastScrollEnd: true,
                    refreshPriority: -1,
                    invalidateOnRefresh: true,
                  },
                }),
          });
          animateColophonRow(tl, row, 0);
          tl.timeScale(1.15);
        });

        stack.querySelectorAll<HTMLElement>('[data-chapter-row]').forEach((row) => {
          const alreadyVisible = row.getBoundingClientRect().top < window.innerHeight * 0.94;
          const tl = gsap.timeline({
            ...(alreadyVisible
              ? {}
              : {
                  scrollTrigger: {
                    trigger: row,
                    start: 'top 92%',
                    once: true,
                    fastScrollEnd: true,
                    refreshPriority: -1,
                    invalidateOnRefresh: true,
                  },
                }),
          });
          animateChapterRow(tl, row, 0);
          tl.timeScale(1.15);
        });
      });

      return () => mm.revert();
    },
    { scope: stackRef },
  );

  return (
    <div style={{ color: 'var(--text)', minHeight: '100vh' }}>
      <main className="relative z-10">
        <section
          data-tone="base"
          className="max-w-[1180px] mx-auto px-6 sm:px-7 pt-[130px] sm:pt-[165px] pb-16 sm:pb-24 lg:pb-28"
        >
          <h1
            className="mb-12 sm:mb-14 max-w-[18ch]"
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(40px, 6.8vw, 84px)',
              lineHeight: 0.98,
              letterSpacing: '-0.045em',
              fontWeight: 600,
              color: 'var(--text)',
              margin: '0 0 52px',
            }}
          >
            <MaskRise delay={0.05} duration={0.72}>
              {headline || 'Building intelligent systems end to end'}
              <span style={{ color: 'var(--accent-coral)' }}>.</span>
            </MaskRise>
          </h1>

          <div
            className="grid gap-12 sm:gap-16 items-start"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}
          >
            <ScrollReveal staggerSelector=".reveal-item" y={18}>
              <p
                className="reveal-item text-[19px] sm:text-[21px] leading-[1.58] mb-7 font-medium"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', color: 'var(--text)' }}
              >
                <span className="line-through opacity-45 mr-2">Just models in notebooks</span>
                <MarkerHighlight>Production AI &amp; full-stack craft</MarkerHighlight>.
              </p>

              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  className="reveal-item text-[16.5px] sm:text-[17px] leading-[1.78] mb-5"
                  style={{ color: 'var(--text-muted)', textWrap: 'pretty' } as React.CSSProperties}
                >
                  {p}
                </p>
              ))}

              <div className="reveal-item flex flex-wrap gap-6 pt-5">
                <SquiggleLink
                  href="/resume"
                  arrowSlide
                  className="text-[13px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                >
                  view résumé
                </SquiggleLink>
                <SquiggleLink
                  href="/contact"
                  arrowSlide
                  className="text-[13px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--text)' }}
                >
                  get in touch
                </SquiggleLink>
              </div>
            </ScrollReveal>

            <motion.div
              ref={portraitWrapRef}
              initial={{ clipPath: 'inset(100% 0% 0% 0% round 22px)', opacity: 0.4 }}
              animate={{ clipPath: 'inset(0% 0% 0% 0% round 22px)', opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="max-lg:relative lg:sticky lg:top-[120px] self-start overflow-hidden"
              style={{
                aspectRatio: '4/5',
                borderRadius: 22,
                border: '1px solid var(--border-color)',
                background: 'var(--surface)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={portraitImgRef}
                src="/img/redesign/portrait-risograph.jpg"
                alt="Biraj Buddhacharya"
                className="h-full w-full object-cover object-top will-change-transform"
              />
            </motion.div>
          </div>
        </section>

        <div ref={stackRef} className="relative">
          {education.length > 0 && (
            <section
              ref={sheet1Ref}
              data-tone="elevated"
              className="relative z-[1] lg:sticky lg:top-[76px] lg:min-h-[calc(100svh-76px)] lg:flex lg:flex-col lg:justify-center rounded-t-[28px] sm:rounded-t-[36px] border-t border-border"
              style={{ backgroundColor: 'var(--tone-elevated)' }}
            >
              <div
                data-sheet-inner
                className="origin-top will-change-transform max-w-[1180px] w-full mx-auto px-6 sm:px-7 py-16 sm:py-24 lg:py-20"
              >
                <div className="flex items-baseline justify-between gap-6">
                  <WipeReveal>
                    <h2
                      className="m-0 font-semibold leading-[1.04] tracking-[-0.035em]"
                      style={{
                        fontFamily: 'var(--font-space-grotesk), sans-serif',
                        fontSize: 'clamp(30px, 4.5vw, 48px)',
                        color: 'var(--text)',
                      }}
                    >
                      Background
                    </h2>
                  </WipeReveal>
                  <span
                    className="shrink-0 text-[12px] tabular-nums tracking-[0.06em]"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                  >
                    {String(education.length).padStart(2, '0')}{' '}
                    {education.length === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
                <div
                  data-draw-rule
                  aria-hidden="true"
                  className="h-px w-full origin-left bg-border mt-6"
                />

                <ScrollReveal staggerSelector=".reveal-item" y={20}>
                  <div className="grid grid-cols-1 md:grid-cols-2 border-b border-border">
                    {education.map((e, i) => {
                      const placeLine = [e.place, e.location].filter(Boolean).join(' · ');
                      const isLastOdd = education.length % 2 === 1 && i === education.length - 1;
                      const colClass = isLastOdd
                        ? 'md:col-span-2'
                        : i % 2 === 0
                          ? 'md:pr-12'
                          : 'md:pl-12 md:border-l border-border';
                      const topBorderClass =
                        i === 0
                          ? 'border-t-0'
                          : i === 1
                            ? 'border-t md:border-t-0 border-border'
                            : 'border-t border-border';

                      return (
                        <article
                          key={`${e.kind}-${e.title}-${i}`}
                          className={`reveal-item ${topBorderClass} py-10 sm:py-12 flex flex-col ${colClass}`}
                        >
                          {e.period && (
                            <div
                              className="font-normal leading-none tabular-nums mb-6 sm:mb-7"
                              style={{
                                fontFamily: 'var(--font-space-grotesk), sans-serif',
                                fontSize: 'clamp(24px, 2.8vw, 34px)',
                                letterSpacing: '-0.025em',
                                color: 'var(--subtle)',
                              }}
                            >
                              {e.period}
                            </div>
                          )}

                          <span
                            className="text-[11px] uppercase tracking-[0.12em] text-[var(--dim)]"
                            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                          >
                            {e.kind}
                          </span>

                          <h3
                            className="mt-2.5 mb-0 text-[23px] sm:text-[27px] font-semibold leading-[1.15] tracking-[-0.03em] text-[var(--text)]"
                            style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                          >
                            {e.title}
                          </h3>

                          {placeLine && (
                            <p className="mt-2 mb-0 text-[15px] text-[var(--dim)]">
                              {placeLine}
                            </p>
                          )}

                          {e.body && (
                            <p
                              className="mt-5 mb-0 text-[15.5px] leading-[1.72] max-w-[56ch]"
                              style={{ color: 'var(--text-muted)', textWrap: 'pretty' } as React.CSSProperties}
                            >
                              {e.body}
                            </p>
                          )}

                          {e.points.length > 0 && (
                            <ul
                              className="mt-5 mb-0 p-0 list-none space-y-2.5 text-[14.5px] sm:text-[15px] leading-[1.7] max-w-[56ch]"
                              style={{ color: 'var(--dim)' }}
                            >
                              {e.points.map((pt, j) => (
                                <li key={j} className="flex items-start gap-3">
                                  <ArrowRight
                                    className="mt-[0.42em] h-3.5 w-3.5 shrink-0 text-[var(--subtle)]"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>{pt}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </ScrollReveal>
              </div>
            </section>
          )}

          {facts.length > 0 && (
            <section
              ref={sheet2Ref}
              data-tone="elevated"
              className="relative z-[2] w-full lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center rounded-t-[28px] sm:rounded-t-[36px] border-t border-border"
              style={{ backgroundColor: 'var(--surface)' }}
            >
              <div
                data-sheet-inner
                className="w-full origin-top will-change-transform max-w-[1180px] mx-auto px-6 sm:px-7 pt-24 sm:pt-28 lg:pt-[96px] pb-16 sm:pb-24 lg:pb-16"
              >
                <WipeReveal>
                  <h2
                    className="m-0 font-semibold leading-[1.04] tracking-[-0.035em]"
                    style={{
                      fontFamily: 'var(--font-space-grotesk), sans-serif',
                      fontSize: 'clamp(30px, 4.5vw, 48px)',
                      color: 'var(--text)',
                    }}
                  >
                    Colophon
                  </h2>
                </WipeReveal>
                <div
                  data-draw-rule
                  aria-hidden="true"
                  className="h-px w-full origin-left bg-border mt-6"
                />

                <dl className="m-0">
                  {facts.map((f, i) => (
                    <div
                      key={`${f.k}-${i}`}
                      data-colophon-row
                      className="relative flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 sm:gap-8 py-7 sm:py-9"
                    >
                      <dt
                        data-colophon-label
                        className="shrink-0 text-[12.5px]"
                        style={{
                          fontFamily: 'var(--font-jetbrains-mono), monospace',
                          color: 'var(--subtle)',
                        }}
                      >
                        {f.k.toLowerCase()}
                      </dt>
                      <dd
                        data-colophon-value
                        className="m-0 font-medium leading-[1.1] tracking-[-0.035em] sm:text-right"
                        style={{
                          fontFamily: 'var(--font-space-grotesk), sans-serif',
                          fontSize: 'clamp(26px, 4.2vw, 48px)',
                          color: 'var(--text)',
                        }}
                      >
                        {f.v}
                      </dd>
                      <div
                        data-colophon-rule
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-border"
                      />
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          )}

          <section
            ref={sheet3Ref}
            data-tone="base"
            className={`relative z-[3] w-full lg:min-h-[100svh] lg:flex lg:flex-col lg:justify-center ${facts.length > 0 ? 'motion-safe:lg:-mt-[100svh] ' : ''}-mb-[110px] rounded-t-[28px] sm:rounded-t-[36px] border-t border-border`}
            style={{ backgroundColor: 'var(--bg)' }}
          >
            <div className="max-w-[1180px] w-full mx-auto px-6 sm:px-7 pt-24 sm:pt-28 lg:pt-[96px] pb-[140px] sm:pb-[170px]">
              <WipeReveal>
                <h2
                  className="m-0 font-semibold leading-[1.04] tracking-[-0.035em]"
                  style={{
                    fontFamily: 'var(--font-space-grotesk), sans-serif',
                    fontSize: 'clamp(30px, 4.5vw, 48px)',
                    color: 'var(--text)',
                  }}
                >
                  Next chapters
                </h2>
              </WipeReveal>
              <div
                data-draw-rule
                aria-hidden="true"
                className="h-px w-full origin-left bg-border mt-6"
              />

              <nav aria-label="Next chapters">
                {NEXT_CHAPTERS.map((item) => (
                  <TransitionLink
                    key={item.href}
                    href={item.href}
                    data-chapter-row
                    className="group/row relative flex items-center justify-between gap-6 py-7 sm:py-9"
                  >
                    <span
                      data-chapter-label
                      className="font-semibold leading-[1.08] tracking-[-0.035em]"
                      style={{
                        fontFamily: 'var(--font-space-grotesk), sans-serif',
                        fontSize: 'clamp(28px, 4.4vw, 50px)',
                        color: 'var(--text)',
                      }}
                    >
                      {item.label}
                    </span>
                    <span data-chapter-arrow className="inline-flex shrink-0">
                      <ArrowUpRight
                        className="h-7 w-7 sm:h-8 sm:w-8 shrink-0 text-[var(--subtle)] transition-[transform,color] duration-200 ease-out group-hover/row:text-[var(--accent-coral)] group-hover/row:translate-x-1 group-hover/row:-translate-y-1 motion-reduce:transition-none"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    </span>
                    <div
                      data-chapter-rule
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-border"
                    />
                  </TransitionLink>
                ))}
              </nav>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
