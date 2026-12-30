'use client';

import { useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight } from 'lucide-react';
import {
  MarkerHighlight,
  MaskRise,
  ScrambleText,
  ScrollReveal,
  SquiggleLink,
} from '../../../components/motion/primitives';

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface EducationRow {
  period: string;
  title: string;
  place: string;
}

interface Fact {
  k: string;
  v: string;
}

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

  return (
    <div style={{ color: 'var(--text)', minHeight: '100vh' }}>
      <main className="relative z-10 max-w-[1180px] mx-auto px-6 sm:px-7 pt-[130px] sm:pt-[165px]">
        <section data-tone="base">
          <div
            className="text-[12px] uppercase tracking-[0.14em] mb-4"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
          >
            <ScrambleText text="about" />
          </div>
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
                  className="text-[13px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                >
                  <span>view résumé</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </SquiggleLink>
                <SquiggleLink
                  href="/contact"
                  className="text-[13px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--text)' }}
                >
                  <span>get in touch</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </SquiggleLink>
              </div>
            </ScrollReveal>

            <motion.div
              ref={portraitWrapRef}
              initial={{ clipPath: 'inset(100% 0% 0% 0% round 22px)', opacity: 0.4 }}
              animate={{ clipPath: 'inset(0% 0% 0% 0% round 22px)', opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative overflow-hidden"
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

        {education.length > 0 && (
          <ScrollReveal tone="elevated" staggerSelector=".reveal-item" y={20} className="mt-[110px]">
            <div
              className="reveal-item text-[12px] uppercase tracking-[0.14em] mb-3"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
            >
              <ScrambleText text="credentials" />
            </div>
            <h2
              className="reveal-item mb-8"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 'clamp(28px, 4vw, 40px)',
                letterSpacing: '-0.035em',
                fontWeight: 600,
                color: 'var(--text)',
                margin: '0 0 32px',
              }}
            >
              Education &amp; certifications
            </h2>
            <div className="group/edu border-t border-border">
              {education.map((e, i) => (
                <div
                  key={i}
                  className="reveal-item grid gap-2 sm:gap-8 py-6 border-b border-border grid-cols-1 sm:grid-cols-[180px_1fr_auto] items-baseline transition-opacity duration-200 group-hover/edu:opacity-50 hover:!opacity-100"
                >
                  <div
                    className="text-[12px] tabular-nums"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                  >
                    {e.period}
                  </div>
                  <div
                    className="text-[19px] font-semibold"
                    style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', letterSpacing: '-0.02em', color: 'var(--text)' }}
                  >
                    {e.title}
                  </div>
                  <div className="text-[14px]" style={{ color: 'var(--dim)' }}>
                    {e.place}
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>
        )}

        {facts.length > 0 && (
          <ScrollReveal tone="warm" staggerSelector=".reveal-item" y={20} className="mt-[110px] pb-6">
            <h2
              className="reveal-item mb-8"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 'clamp(28px, 4vw, 40px)',
                letterSpacing: '-0.035em',
                fontWeight: 600,
                color: 'var(--text)',
                margin: '0 0 32px',
              }}
            >
              Beyond the keyboard
            </h2>
            <div
              className="group/facts grid border-t border-b border-border"
              style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
            >
              {facts.map((f, i) => (
                <div
                  key={i}
                  className="reveal-item py-7 px-4 sm:px-6 border-b sm:border-b-0 sm:border-r last:border-b-0 last:border-r-0 border-border transition-opacity duration-200 group-hover/facts:opacity-50 hover:!opacity-100"
                >
                  <div
                    className="text-[11px] uppercase tracking-[0.1em] mb-2.5"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                  >
                    {f.k}
                  </div>
                  <div className="text-[15.5px] leading-[1.55]" style={{ color: 'var(--text-secondary)' }}>
                    {f.v}
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>
        )}
      </main>
    </div>
  );
}
