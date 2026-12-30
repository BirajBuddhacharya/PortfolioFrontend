'use client';

import { CountUp, ScrollReveal } from '../../motion/primitives';

export function StatsSection({ stats }: { stats: { value: string; label: string }[] }) {
  if (stats.length === 0) return null;
  return (
    <section data-tone="elevated" className="max-w-[1180px] mx-auto px-6 sm:px-7 pt-[72px] sm:pt-[92px]">
      <ScrollReveal staggerSelector=".stat-cell" y={20}>
        <div
          className="group/stats grid border-t border-b border-border"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          }}
        >
          {stats.map((s, i) => (
            <div
              key={i}
              className="stat-cell px-4 sm:px-7 py-8 sm:py-10 transition-opacity duration-200 group-hover/stats:opacity-45 hover:!opacity-100 border-b sm:border-b-0 sm:border-r last:border-b-0 last:border-r-0 border-border"
            >
              <CountUp
                value={s.value}
                className="block font-semibold leading-none tabular-nums"
                style={{
                  fontFamily: 'var(--font-space-grotesk), sans-serif',
                  fontSize: 'clamp(42px, 5vw, 60px)',
                  letterSpacing: '-0.045em',
                  color: 'var(--accent-coral)',
                }}
              />
              <div
                className="text-[11.5px] mt-3 tracking-[0.08em] uppercase"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--dim)' }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
