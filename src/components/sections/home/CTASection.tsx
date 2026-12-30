'use client';

import { ArrowRight } from 'lucide-react';
import { TransitionLink } from '../../motion/MotionShell';
import { MaskRise, ScrollReveal } from '../../motion/primitives';

export function CTASection() {
  return (
    <section data-tone="warm" className="max-w-[1180px] mx-auto px-6 sm:px-7 pt-[110px] sm:pt-[140px]">
      <ScrollReveal y={26}>
        <div
          className="border border-[rgba(255,107,107,0.28)] rounded-[24px] py-16 sm:py-[84px] px-6 sm:px-10 text-center"
          style={{
            background:
              'radial-gradient(120% 140% at 50% 0%, rgba(255,107,107,0.14) 0%, rgba(255,107,107,0) 62%), var(--surface)',
          }}
        >
          <h2
            className="mb-5"
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(34px, 6.2vw, 72px)',
              lineHeight: 0.98,
              letterSpacing: '-0.045em',
              fontWeight: 600,
              color: 'var(--text)',
              margin: '0 0 20px',
            }}
          >
            <MaskRise onScroll duration={0.72}>
              Let&apos;s build something<span style={{ color: 'var(--accent-coral)' }}>.</span>
            </MaskRise>
          </h2>
          <p
            className="mx-auto mb-9 text-[16px] sm:text-[17px] leading-[1.65] max-w-[46ch]"
            style={{ color: 'var(--dim)' }}
          >
            Freelance work, full-time roles, or a hard ML problem worth solving — my inbox is open.
          </p>
          <TransitionLink
            href="/contact"
            className="inline-flex min-h-[48px] items-center gap-2 px-8 py-4 rounded-[12px] text-[13.5px] font-semibold transition-[background-color,transform] duration-150 active:scale-[0.97]"
            style={{
              background: 'var(--accent-coral)',
              color: 'var(--accent-coral-fg)',
              fontFamily: 'var(--font-jetbrains-mono), monospace',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'var(--accent-coral-hover)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = 'var(--accent-coral)';
            }}
          >
            <span>Start a conversation</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </TransitionLink>
        </div>
      </ScrollReveal>
    </section>
  );
}
