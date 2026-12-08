'use client';

import { motion, type Transition } from 'framer-motion';

const reveal = {
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7, ease: [0.2, 0.8, 0.2, 1] } as Transition,
};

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
  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      <main className="relative z-10 max-w-[1180px] mx-auto px-7 pt-[160px]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div
            className="text-[12px] uppercase tracking-[0.14em] mb-4"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
          >
            about
          </div>
          <h1
            className="mb-[46px] max-w-[18ch]"
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(38px, 6.4vw, 78px)',
              lineHeight: 1,
              letterSpacing: '-0.04em',
              fontWeight: 600,
              color: 'var(--text)',
              margin: '0 0 46px',
            }}
          >
            {headline}<span style={{ color: 'var(--accent-coral)' }}>.</span>
          </h1>
        </motion.div>

        <div className="grid gap-12 items-start" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          <motion.div {...reveal}>
            {paragraphs.map((p, i) => (
              <p
                key={i}
                className="text-[17px] leading-[1.75] mb-5"
                style={{ color: 'var(--text-muted)', textWrap: 'pretty' } as React.CSSProperties}
              >
                {p}
              </p>
            ))}
          </motion.div>

          <motion.div
            {...reveal}
            transition={{ ...reveal.transition, delay: 0.15 }}
            className="relative"
            style={{ aspectRatio: '4/5', borderRadius: 20, border: '1px solid var(--border-color)', background: 'linear-gradient(135deg, var(--surface2), var(--surface))', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/heroSection.png"
              alt="Biraj Buddhacharya"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
            />
          </motion.div>
        </div>

        {education.length > 0 && (
          <motion.div {...reveal} className="mt-[96px]">
            <h2
              className="mb-[26px]"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 30,
                letterSpacing: '-0.03em',
                fontWeight: 600,
                color: 'var(--text)',
                margin: '0 0 26px',
              }}
            >
              Education &amp; certifications
            </h2>
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
              {education.map((e, i) => (
                <div
                  key={i}
                  className="p-6 rounded-[16px] border border-border"
                  style={{ background: 'var(--surface)' }}
                >
                  <div
                    className="text-[11.5px] mb-3"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                  >
                    {e.period}
                  </div>
                  <div
                    className="text-[18px] font-semibold mb-[6px]"
                    style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', letterSpacing: '-0.02em', color: 'var(--text)' }}
                  >
                    {e.title}
                  </div>
                  <div className="text-[14px] leading-[1.6]" style={{ color: 'var(--dim)' }}>
                    {e.place}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {facts.length > 0 && (
          <motion.div {...reveal} className="mt-[96px] mb-0 pb-0">
            <h2
              className="mb-[26px]"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 30,
                letterSpacing: '-0.03em',
                fontWeight: 600,
                color: 'var(--text)',
                margin: '0 0 26px',
              }}
            >
              Beyond the keyboard
            </h2>
            <div
              className="grid gap-[1px] border border-border rounded-[18px] overflow-hidden"
              style={{
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                background: 'var(--border-color)',
              }}
            >
              {facts.map((f, i) => (
                <div key={i} className="p-[26px]" style={{ background: 'var(--surface)' }}>
                  <div
                    className="text-[11px] uppercase tracking-[0.1em] mb-[10px]"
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
          </motion.div>
        )}
      </main>
    </div>
  );
}
