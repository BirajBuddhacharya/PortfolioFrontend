'use client';

import { ScrambleText, ScrollReveal } from '../../motion/primitives';

interface SkillGroup {
  name: string;
  items: string[];
}

export function SkillsSection({ groups }: { groups: SkillGroup[] }) {
  if (groups.length === 0) return null;
  return (
    <section data-tone="warm" className="max-w-[1180px] mx-auto px-6 sm:px-7 pt-[96px] sm:pt-[124px]">
      <ScrollReveal staggerSelector=".reveal-item" y={20}>
        <div
          className="reveal-item text-[12px] uppercase tracking-[0.14em] mb-[14px]"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
        >
          <ScrambleText text="03 / capabilities" />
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
          The toolkit
        </h2>

        <div
          className="group/skills grid gap-4"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}
        >
          {groups.map((g) => (
            <div
              key={g.name}
              className="reveal-item p-6 sm:p-7 rounded-[16px] border transition-[border-color,opacity,transform] duration-200 group-hover/skills:opacity-55 hover:!opacity-100 hover:-translate-y-0.5"
              style={{ background: 'var(--surface)', borderColor: 'var(--border-color)' }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,107,107,0.4)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)';
              }}
            >
              <div
                className="text-[11.5px] uppercase tracking-[0.1em] mb-4"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
              >
                {g.name}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-2">
                {g.items.map((item) => (
                  <span
                    key={item}
                    className="text-[12.5px]"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--text-secondary)' }}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
