'use client';

import { ScrambleText, ScrollReveal } from '../../motion/primitives';

interface ExperienceItem {
  period: string;
  location: string;
  role: string;
  company: string;
  points: string[];
}

export function ExperienceSection({ items: experience }: { items: ExperienceItem[] }) {
  if (experience.length === 0) return null;
  return (
    <section data-tone="base" className="max-w-[1180px] mx-auto px-6 sm:px-7 pt-[96px] sm:pt-[124px]">
      <ScrollReveal staggerSelector=".reveal-item" y={22}>
        <div
          className="reveal-item text-[12px] uppercase tracking-[0.14em] mb-[14px]"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
        >
          <ScrambleText text="02 / experience" />
        </div>
        <h2
          className="reveal-item mb-[38px]"
          style={{
            fontFamily: 'var(--font-space-grotesk), sans-serif',
            fontSize: 'clamp(32px, 5vw, 56px)',
            letterSpacing: '-0.04em',
            fontWeight: 600,
            color: 'var(--text)',
            margin: '0 0 38px',
          }}
        >
          Where I&apos;ve worked
        </h2>

        <div className="group/exp flex flex-col border-b border-border">
          {experience.map((e, i) => (
            <div
              key={i}
              className="reveal-item grid gap-4 sm:gap-8 py-8 sm:py-9 px-2 sm:px-3 border-t border-border transition-[background-color,opacity] duration-200 grid-cols-1 sm:grid-cols-[minmax(150px,220px)_1fr] group-hover/exp:opacity-55 hover:!opacity-100"
              onMouseEnter={(ev) => {
                (ev.currentTarget as HTMLElement).style.background = 'var(--hover-bg-subtle)';
              }}
              onMouseLeave={(ev) => {
                (ev.currentTarget as HTMLElement).style.background = 'transparent';
              }}
            >
              <div>
                <div
                  className="text-[12px] tracking-[0.02em]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  {e.period}
                </div>
                <div
                  className="text-[11px] mt-2"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                >
                  {e.location}
                </div>
              </div>

              <div>
                <h3
                  className="m-0 text-[22px] sm:text-[25px] font-semibold"
                  style={{
                    fontFamily: 'var(--font-space-grotesk), sans-serif',
                    letterSpacing: '-0.025em',
                    color: 'var(--text)',
                  }}
                >
                  {e.role}{' '}
                  <span style={{ color: 'var(--subtle)', fontWeight: 400 }}>/ {e.company}</span>
                </h3>
                <ul className="mt-4 pl-[18px] text-[14.5px] leading-[1.75]" style={{ color: 'var(--dim)' }}>
                  {e.points.map((pt, j) => (
                    <li key={j} className="mb-1.5">{pt}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
