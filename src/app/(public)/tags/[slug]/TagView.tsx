'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { ProjectCard } from '../../../../components/projects/ProjectCard';
import { TagList } from '../../../../components/TagList';
import { TransitionLink } from '../../../../components/motion/MotionShell';
import { MaskRise } from '../../../../components/motion/primitives';
import type { Project } from '../../../../types/project';
import type { Tag } from '../../../../types/tag';
import type { BlogListItem } from '../../blog/BlogView';

type FilterTab = 'all' | 'projects' | 'blog';

const mono = 'var(--font-jetbrains-mono), monospace';
const heading = 'var(--font-space-grotesk), sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

export function TagView({
  tag,
  projects,
  posts,
}: {
  tag: Tag;
  projects: Project[];
  posts: BlogListItem[];
}) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const prefersReducedMotion = useReducedMotion();

  const hasProjects = projects.length > 0;
  const hasPosts = posts.length > 0;
  const hasBoth = hasProjects && hasPosts;
  const showProjects = hasProjects && (filter === 'all' || filter === 'projects');
  const showPosts = hasPosts && (filter === 'all' || filter === 'blog');

  const countParts: string[] = [];
  if (hasProjects) {
    countParts.push(`${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`);
  }
  if (hasPosts) {
    countParts.push(`${posts.length} ${posts.length === 1 ? 'essay' : 'essays'}`);
  }

  const swatchColor = tag.color || 'var(--accent-coral)';

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: projects.length + posts.length },
    { id: 'projects', label: 'Projects', count: projects.length },
    { id: 'blog', label: 'Blog', count: posts.length },
  ];

  return (
    <div style={{ color: 'var(--text)', minHeight: '100vh' }}>
      <main className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-7 pt-[130px] sm:pt-[165px] pb-24">
        <section data-tone="base">
          <div
            className="flex flex-wrap items-center gap-4 mb-6 text-[12.5px]"
            style={{ fontFamily: mono, color: 'var(--dim)' }}
          >
            <TransitionLink
              href="/projects"
              className="inline-flex items-center gap-1.5 transition-colors duration-200 hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] rounded-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>projects</span>
            </TransitionLink>
            <span aria-hidden="true" style={{ color: 'var(--subtle)' }}>
              /
            </span>
            <TransitionLink
              href="/blog"
              className="transition-colors duration-200 hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] rounded-sm"
            >
              blog
            </TransitionLink>
          </div>

          <div className="flex items-end justify-between gap-6 flex-wrap pb-10 border-b border-border mb-10">
            <div className="min-w-0">
              <div className="flex items-center gap-3 mb-3">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ background: swatchColor }}
                  aria-hidden="true"
                />
                <span
                  className="text-[11px] uppercase tracking-[0.14em]"
                  style={{ fontFamily: mono, color: 'var(--subtle)' }}
                >
                  tag
                </span>
              </div>
              <h1
                style={{
                  fontFamily: heading,
                  fontSize: 'clamp(40px, 6.8vw, 84px)',
                  lineHeight: 0.98,
                  letterSpacing: '-0.045em',
                  fontWeight: 600,
                  color: 'var(--text)',
                  margin: 0,
                }}
              >
                <MaskRise delay={0.05} duration={0.72}>
                  {tag.name}
                  <span style={{ color: swatchColor }}>.</span>
                </MaskRise>
              </h1>
            </div>

            <div
              className="text-[12.5px] tabular-nums"
              style={{ fontFamily: mono, color: 'var(--subtle)' }}
            >
              {countParts.length > 0 ? countParts.join(' · ') : '0 published items'}
            </div>
          </div>

          {hasBoth && (
            <div
              role="tablist"
              aria-label="Filter content by type"
              className="flex flex-wrap gap-2 mb-12"
            >
              {tabs.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-[12px] transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] ${
                      active
                        ? 'border-[var(--accent-coral)] text-[var(--accent-coral)] bg-[var(--hover-bg-subtle)]'
                        : 'border-border text-[var(--dim)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                    }`}
                    style={{ fontFamily: mono }}
                  >
                    <span>{tab.label}</span>
                    <span
                      className="text-[11px] tabular-nums"
                      style={{ color: active ? 'var(--accent-coral)' : 'var(--subtle)' }}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!hasProjects && !hasPosts && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="py-24 text-center rounded-[18px] border border-border"
              style={{ background: 'var(--surface)' }}
            >
              <div
                className="text-[18px] font-medium mb-2"
                style={{ fontFamily: heading, color: 'var(--text)' }}
              >
                Nothing published under {tag.name} yet
              </div>
              <p
                className="text-[13px] mb-6"
                style={{ fontFamily: mono, color: 'var(--subtle)' }}
              >
                Browse everything on the site instead.
              </p>
              <div className="flex items-center justify-center gap-3">
                <TransitionLink
                  href="/projects"
                  className="px-4 py-2 rounded-[10px] border border-[var(--border-strong)] text-[12px] text-[var(--text)] transition-colors duration-200 hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                  style={{ fontFamily: mono }}
                >
                  View projects
                </TransitionLink>
                <TransitionLink
                  href="/blog"
                  className="px-4 py-2 rounded-[10px] border border-[var(--border-strong)] text-[12px] text-[var(--text)] transition-colors duration-200 hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                  style={{ fontFamily: mono }}
                >
                  View blog
                </TransitionLink>
              </div>
            </motion.div>
          )}

          {showProjects && (
            <motion.section
              key="tag-projects"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: EASE }}
              className={showPosts ? 'mb-16' : ''}
            >
              <div className="flex items-baseline justify-between mb-6">
                <h2
                  className="m-0 text-[12px] uppercase tracking-[0.14em] font-medium"
                  style={{ fontFamily: mono, color: 'var(--accent-coral)' }}
                >
                  Projects
                </h2>
                <span
                  className="text-[11.5px] tabular-nums"
                  style={{ fontFamily: mono, color: 'var(--subtle)' }}
                >
                  {String(projects.length).padStart(2, '0')}
                </span>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((p) => (
                  <ProjectCard key={p.id} p={p} />
                ))}
              </div>
            </motion.section>
          )}

          {showPosts && (
            <motion.section
              key="tag-posts"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: showProjects ? 0.06 : 0, ease: EASE }}
            >
              <div className="flex items-baseline justify-between mb-4">
                <h2
                  className="m-0 text-[12px] uppercase tracking-[0.14em] font-medium"
                  style={{ fontFamily: mono, color: 'var(--accent-coral)' }}
                >
                  Blog posts
                </h2>
                <span
                  className="text-[11.5px] tabular-nums"
                  style={{ fontFamily: mono, color: 'var(--subtle)' }}
                >
                  {String(posts.length).padStart(2, '0')}
                </span>
              </div>
              <div className="group/archive border-t border-border">
                {posts.map((p, i) => (
                  <div
                    key={p.slug}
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
                      style={{ fontFamily: mono, color: 'var(--subtle)' }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="hidden sm:block text-[12px]"
                      style={{ fontFamily: mono, color: 'var(--dim)' }}
                    >
                      {p.date}
                    </span>
                    <div className="min-w-0">
                      <span
                        className="block text-[18px] sm:text-[23px] font-medium leading-[1.22] transition-colors duration-200 group-hover/row:text-[var(--accent-coral)]"
                        style={{
                          fontFamily: heading,
                          letterSpacing: '-0.025em',
                          color: 'var(--text)',
                        }}
                      >
                        {p.title}
                      </span>
                      {p.excerpt && (
                        <p
                          className="mt-1.5 mb-0 text-[14px] line-clamp-2"
                          style={{ color: 'var(--dim)' }}
                        >
                          {p.excerpt}
                        </p>
                      )}
                      {p.tags.length > 0 && (
                        <div className="relative z-[2] hidden sm:flex mt-2.5">
                          <TagList tags={p.tags} />
                        </div>
                      )}
                    </div>
                    <span
                      className="text-[11.5px] whitespace-nowrap"
                      style={{ fontFamily: mono, color: 'var(--subtle)' }}
                    >
                      {p.readTime}
                    </span>
                    <ArrowUpRight
                      className="hidden sm:block h-4 w-4 text-[var(--subtle)] transition-[transform,color] duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 group-hover/row:text-[var(--accent-coral)]"
                      aria-hidden="true"
                    />
                  </div>
                ))}
              </div>
            </motion.section>
          )}
        </section>
      </main>
    </div>
  );
}
