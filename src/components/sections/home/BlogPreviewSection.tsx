'use client';

import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { TransitionLink } from '../../motion/MotionShell';
import { ScrambleText, ScrollReveal, SquiggleLink } from '../../motion/primitives';

interface BlogPreviewItem {
  slug: string;
  title: string;
  excerpt?: string | null;
  coverImage?: string | null;
  date: string;
  readTime: string;
}

export function BlogPreviewSection({ posts }: { posts: BlogPreviewItem[] }) {
  if (posts.length === 0) return null;

  return (
    <section
      data-tone="base"
      className="max-w-[1180px] mx-auto px-6 sm:px-7 pt-[96px] sm:pt-[128px]"
    >
      <ScrollReveal staggerSelector=".reveal-item" y={22}>
        <div className="reveal-item flex items-end justify-between gap-6 flex-wrap mb-10">
          <div>
            <div
              className="text-[12px] uppercase tracking-[0.14em] mb-[14px]"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
            >
              <ScrambleText text="04 / writing" />
            </div>
            <h2
              className="m-0"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 'clamp(32px, 5vw, 56px)',
                letterSpacing: '-0.04em',
                fontWeight: 600,
                color: 'var(--text)',
              }}
            >
              Notes from the build
            </h2>
          </div>
          <SquiggleLink
            href="/blog"
            className="text-[13px]"
            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
          >
            <span>all writing</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </SquiggleLink>
        </div>

        {/* Pure editorial hairline list — no cards */}
        <div className="group/posts border-t border-border">
          {posts.map((p, i) => (
            <div key={p.slug} className="reveal-item">
              <TransitionLink
                href={`/blog/${p.slug}`}
                className="group/row grid items-center gap-3 sm:gap-6 py-7 sm:py-8 px-1 sm:px-3 border-b border-border transition-[opacity,padding,background-color] duration-250 grid-cols-[1fr_auto] sm:grid-cols-[44px_120px_1fr_auto_24px] group-hover/posts:opacity-40 hover:!opacity-100 hover:sm:pl-5"
                style={{ color: 'inherit' }}
              >
                <span
                  className="hidden sm:block text-[11.5px] tabular-nums"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span
                  className="hidden sm:block text-[12px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--dim)' }}
                >
                  {p.date}
                </span>
                <span
                  className="text-[20px] sm:text-[26px] font-medium leading-[1.2] transition-colors duration-200 group-hover/row:text-[var(--accent-coral)]"
                  style={{
                    fontFamily: 'var(--font-space-grotesk), sans-serif',
                    letterSpacing: '-0.025em',
                    color: 'var(--text)',
                  }}
                >
                  {p.title}
                </span>
                <span
                  className="text-[11.5px] whitespace-nowrap"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  {p.readTime}
                </span>
                <ArrowUpRight
                  className="hidden sm:block h-4 w-4 transition-transform duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5"
                  style={{ color: 'var(--accent-coral)' }}
                  aria-hidden="true"
                />
              </TransitionLink>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
