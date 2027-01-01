'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { TagList } from '../../../components/TagList';
import { TransitionLink } from '../../../components/motion/MotionShell';
import { MaskRise, ScrollReveal } from '../../../components/motion/primitives';
import type { Tag } from '../../../types/tag';

export interface BlogListItem {
  slug: string;
  title: string;
  excerpt: string | null;
  coverImage: string | null;
  tags: Tag[];
  date: string;
  readTime: string;
}

export function BlogView({ posts }: { posts: BlogListItem[] }) {
  const [featured, ...rest] = posts;

  return (
    <div style={{ color: 'var(--text)', minHeight: '100vh' }}>
      <main className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-7 pt-[130px] sm:pt-[165px]">
        <section data-tone="base">
          <div className="flex items-end justify-between gap-6 flex-wrap mb-12">
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-space-grotesk), sans-serif',
                  fontSize: 'clamp(40px, 6.8vw, 84px)',
                  lineHeight: 0.98,
                  letterSpacing: '-0.045em',
                  fontWeight: 600,
                  color: 'var(--text)',
                  margin: 0,
                }}
              >
                <MaskRise delay={0.05} duration={0.72}>
                  Notes from the build<span style={{ color: 'var(--accent-coral)' }}>.</span>
                </MaskRise>
              </h1>
            </div>
            <div
              className="text-[12.5px] tabular-nums"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
            >
              {String(posts.length).padStart(2, '0')} essays
            </div>
          </div>

          <div className="group/posts">
            {/* Open editorial featured entry — no heavy boxed card */}
            {featured && (
              <article
                className="group/feat peer/feat relative grid gap-8 sm:gap-12 py-10 border-t border-b border-border mb-14 items-center transition-opacity duration-250 group-has-[.archive-row:hover]/posts:opacity-40"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', color: 'inherit' }}
              >
                <TransitionLink
                  href={`/blog/${featured.slug}`}
                  className="absolute inset-0 z-[1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                >
                  <span className="sr-only">{featured.title}</span>
                </TransitionLink>
                {featured.coverImage && (
                  <motion.div
                    initial={{ clipPath: 'inset(100% 0% 0% 0% round 16px)', opacity: 0.4 }}
                    animate={{ clipPath: 'inset(0% 0% 0% 0% round 16px)', opacity: 1 }}
                    transition={{ duration: 0.78, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                    className="aspect-[16/10] w-full overflow-hidden rounded-[16px] border border-border"
                    style={{ background: 'var(--surface)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={featured.coverImage}
                      alt={featured.title}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover/feat:scale-[1.04]"
                    />
                  </motion.div>
                )}
                <div className="flex flex-col justify-center">
                  <span
                    className="text-[11px] uppercase tracking-[0.14em] mb-4"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--accent-coral)' }}
                  >
                    latest issue
                  </span>
                  <h2
                    className="mb-4 transition-colors duration-200 group-hover/feat:text-[var(--accent-coral)]"
                    style={{
                      fontFamily: 'var(--font-space-grotesk), sans-serif',
                      fontSize: 'clamp(28px, 3.6vw, 42px)',
                      lineHeight: 1.08,
                      letterSpacing: '-0.035em',
                      fontWeight: 600,
                      color: 'var(--text)',
                      margin: '0 0 16px',
                    }}
                  >
                    {featured.title}
                  </h2>
                  {featured.excerpt && (
                    <p className="mb-5 text-[16px] leading-[1.7]" style={{ color: 'var(--dim)', margin: '0 0 20px' }}>
                      {featured.excerpt}
                    </p>
                  )}
                  {featured.tags.length > 0 && <TagList tags={featured.tags} className="relative z-[2] mb-5" />}
                  <div
                    className="flex flex-wrap items-center gap-3 text-[12px]"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                  >
                    <span>{featured.date}</span>
                    <span>·</span>
                    <span>{featured.readTime}</span>
                    <ArrowUpRight
                      className="h-4 w-4 ml-1 text-[var(--subtle)] transition-[transform,color] duration-200 group-hover/feat:translate-x-0.5 group-hover/feat:-translate-y-0.5 group-hover/feat:text-[var(--accent-coral)]"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </article>
            )}

            {posts.length === 0 && (
              <div className="py-32 text-center">
                <div
                  className="text-[15px] font-medium mb-2"
                  style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', color: 'var(--text)' }}
                >
                  Nothing here yet
                </div>
                <div
                  className="text-[13px]"
                  style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                >
                  New posts will appear here.
                </div>
              </div>
            )}

            {/* Hairline editorial archive — no cards */}
            {rest.length > 0 && (
              <div className="transition-opacity duration-250 peer-hover/feat:opacity-40">
                <ScrollReveal tone="elevated" staggerSelector=".reveal-item" y={18}>
                  <div className="group/archive pb-8">
                    {rest.map((p, i) => (
                      <div key={p.slug} className="reveal-item">
                        <div
                          className="archive-row group/row relative grid items-center gap-3 sm:gap-6 py-7 px-1 sm:px-3 border-b border-border transition-[opacity,padding] duration-250 grid-cols-[1fr_auto] sm:grid-cols-[44px_115px_1fr_auto_22px] group-hover/archive:opacity-40 hover:!opacity-100 hover:sm:pl-5"
                          style={{ color: 'inherit' }}
                        >
                          <TransitionLink
                            href={`/blog/${p.slug}`}
                            className="absolute inset-0 z-[1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                          >
                            <span className="sr-only">{p.title}</span>
                          </TransitionLink>
                          <span
                            className="hidden sm:block text-[11.5px] tabular-nums"
                            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                          >
                            {String(i + 2).padStart(2, '0')}
                          </span>
                          <span
                            className="hidden sm:block text-[12px]"
                            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--dim)' }}
                          >
                            {p.date}
                          </span>
                          <div className="min-w-0">
                            <span
                              className="block text-[18px] sm:text-[23px] font-medium leading-[1.22] transition-colors duration-200 group-hover/row:text-[var(--accent-coral)]"
                              style={{
                                fontFamily: 'var(--font-space-grotesk), sans-serif',
                                letterSpacing: '-0.025em',
                                color: 'var(--text)',
                              }}
                            >
                              {p.title}
                            </span>
                            {p.tags.length > 0 && (
                              <div className="relative z-[2] hidden sm:flex mt-2.5">
                                <TagList tags={p.tags} />
                              </div>
                            )}
                          </div>
                          <span
                            className="text-[11.5px] whitespace-nowrap"
                            style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
                          >
                            {p.readTime}
                          </span>
                          <ArrowUpRight
                            className="hidden sm:block h-4 w-4 text-[var(--subtle)] transition-[transform,color] duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-[var(--accent-coral)]"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollReveal>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
