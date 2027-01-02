'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Pencil, ZoomIn } from 'lucide-react';
import Link from 'next/link';
import { Prose } from '../../../../components/Prose';
import { Toc } from '../../../../components/Toc';
import { useReaderVim } from '../../../../components/ReaderVim';
import { getPreviewOriginRect, MediaPreviewModal, type PreviewMedia } from '../../../../components/MediaPreviewModal';
import { AdminEditLink } from '../../../../components/admin/AdminEditLink';
import { MaskRise } from '../../../../components/motion/primitives';
import { TransitionLink } from '../../../../components/motion/MotionShell';
import { parseHeadings } from '../../../../lib/markdown';
import { handleNotionCopy } from '../../../../lib/notionCopy';
import { recordProjectView } from '../../../../services/projectsService';
import type { Project } from '../../../../types/project';

const mono = 'var(--font-jetbrains-mono), monospace';
const heading = 'var(--font-space-grotesk), sans-serif';
const EASE = [0.22, 1, 0.36, 1] as const;

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[12px] uppercase tracking-[0.1em] mb-4" style={{ fontFamily: mono, color: 'var(--accent-coral)' }}>
      {children}
    </div>
  );
}

export function ProjectDetailView({
  project,
  editHref,
  trackView = true,
}: {
  project: Project;
  editHref?: string;
  trackView?: boolean;
}) {
  const hasHeadings = useMemo(() => parseHeadings(project.content ?? '').length > 0, [project.content]);
  const recordedRef = useRef(false);
  const articleRef = useRef<HTMLDivElement>(null);
  const [previewMedia, setPreviewMedia] = useState<PreviewMedia | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const vim = useReaderVim({
    content: project.content ?? '',
    searchRootRef: articleRef,
    disabled: previewMedia !== null,
  });

  const rise = (delay: number, duration = 0.5) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration, delay, ease: EASE },
        };

  useEffect(() => {
    if (!trackView || !project.slug || recordedRef.current) return;
    recordedRef.current = true;
    recordProjectView(project.slug).catch(() => {});
  }, [project.slug, trackView]);
  // B5 — never render the internal DB enum (ACTIVE/ARCHIVED) to visitors.
  const meta = [project.year]
    .map((m) => (typeof m === 'string' ? m.trim() : m))
    .filter((m): m is string => !!m);

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', overflowX: 'clip' }}>
      <main className="relative z-10 max-w-[1220px] mx-auto px-7 pt-[150px]">
        <div
          className={hasHeadings ? 'grid gap-12 lg:grid-cols-[200px_minmax(0,1000px)] lg:justify-center' : 'max-w-[1000px] mx-auto'}
        >
          {hasHeadings && (
            <motion.div
              className="order-1 hidden lg:block h-full"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.16, ease: EASE }}
            >
              <Toc
                content={project.content ?? ''}
                focused={vim.tocFocused}
                focusedSlug={vim.tocFocusSlug}
                onLinkClick={vim.clearTocFocus}
              />
            </motion.div>
          )}
          <div className={hasHeadings ? 'order-2 min-w-0' : 'min-w-0'}>
          <motion.div {...rise(0, 0.42)} className="flex items-center justify-between gap-4">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--dim)] hover:text-[var(--accent-coral)] transition-colors duration-200"
              style={{ fontFamily: mono }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>all projects</span>
            </Link>

            {editHref ? (
              <Link
                href={editHref}
                prefetch={false}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--hover-bg-subtle)] text-[12px] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200"
                style={{ fontFamily: mono }}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit project</span>
              </Link>
            ) : (
              trackView && project.slug && <AdminEditLink kind="project" slug={project.slug} />
            )}
          </motion.div>

          <div ref={articleRef} onCopy={handleNotionCopy}>
          <h1
            className="mt-[26px] mb-[18px]"
            style={{
              fontFamily: heading,
              fontSize: 'clamp(36px, 6vw, 68px)',
              lineHeight: 1.02,
              letterSpacing: '-0.04em',
              fontWeight: 600,
              color: 'var(--text)',
            }}
          >
            <MaskRise delay={0.05} duration={0.72}>
              {project.title}
            </MaskRise>
          </h1>

          {meta.length > 0 && (
            <motion.div {...rise(0.1, 0.45)} data-reader-search-ignore="true" className="flex flex-wrap gap-2 mb-[20px]">
              {meta.map((m) => (
                <span
                  key={m}
                  className="text-[11px] uppercase tracking-[0.1em] px-[10px] py-[5px] rounded-[8px] border"
                  style={{ fontFamily: mono, color: 'var(--dim)', borderColor: 'var(--border-color)' }}
                >
                  {m}
                </span>
              ))}
            </motion.div>
          )}

          {project.summary && (
            <motion.p
              {...rise(0.14, 0.48)}
              data-reader-search-ignore="true"
              className="text-[18px] leading-[1.7] mb-[26px] max-w-[60ch]"
              style={{ color: 'var(--text-muted)', textWrap: 'pretty' } as React.CSSProperties}
            >
              {project.summary}
            </motion.p>
          )}

          {(project.live || project.repo) && (
            <motion.div {...rise(0.18, 0.45)} data-reader-search-ignore="true" className="flex gap-[10px] flex-wrap mb-[34px]">
              {project.live && (
                <a
                  href={project.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-[11px] rounded-[10px] text-[12.5px] font-semibold bg-[var(--accent-coral)] hover:bg-[var(--accent-coral-hover)] text-[var(--accent-coral-fg)] transition-colors duration-200"
                  style={{ fontFamily: mono }}
                >
                  <span>Live site</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {project.repo && (
                <a
                  href={project.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-5 py-[11px] rounded-[10px] text-[12.5px] border border-[var(--border-strong)] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200"
                  style={{ fontFamily: mono }}
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </motion.div>
          )}

          {project.coverImage && (
            <motion.div
              initial={
                prefersReducedMotion
                  ? false
                  : { clipPath: 'inset(100% 0% 0% 0% round 18px)', opacity: 0.4 }
              }
              animate={
                prefersReducedMotion
                  ? { clipPath: 'none', opacity: 1 }
                  : {
                      clipPath: 'inset(0% 0% 0% 0% round 18px)',
                      opacity: 1,
                      transitionEnd: { clipPath: 'none' },
                    }
              }
              transition={{ duration: 0.72, delay: 0.18, ease: EASE }}
              role="button"
              tabIndex={0}
              aria-label={`Preview cover image: ${project.title}`}
              onClick={(e) =>
                setPreviewMedia({
                  kind: 'image',
                  src: project.coverImage!,
                  alt: project.title,
                  originRect: getPreviewOriginRect(e.currentTarget),
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPreviewMedia({
                    kind: 'image',
                    src: project.coverImage!,
                    alt: project.title,
                    originRect: getPreviewOriginRect(e.currentTarget),
                  });
                }
              }}
              className="group relative overflow-hidden rounded-[18px] border border-border mb-[48px] cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
              style={{ background: 'var(--surface)' }}
            >
              <img
                src={project.coverImage}
                alt={project.title}
                className="w-full object-cover"
                style={{ maxHeight: 420 }}
              />
              <span
                aria-hidden="true"
                data-reader-search-ignore="true"
                className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--surface-glass-strong)] px-2 py-1 font-mono text-[10.5px] text-[var(--dim)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <ZoomIn className="h-3 w-3" />
                <span>Zoom</span>
              </span>
            </motion.div>
          )}

          {project.content && (
            <motion.div {...rise(0.22, 0.45)} className="mb-[56px]">
              <Prose>{project.content}</Prose>
            </motion.div>
          )}
          </div>

          {project.tags?.length > 0 && (
            <motion.div {...rise(0.26, 0.45)} className="mb-[56px]">
              <SectionLabel>tags</SectionLabel>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((t) =>
                  t.slug ? (
                    <TransitionLink
                      key={t.id}
                      href={`/tags/${encodeURIComponent(t.slug)}`}
                      className="text-[12.5px] px-[14px] py-2 rounded-[8px] border border-border transition-colors duration-200 hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                      style={{ fontFamily: mono, color: 'var(--text-secondary)', background: 'var(--hover-bg-subtle)' }}
                    >
                      {t.name}
                    </TransitionLink>
                  ) : (
                    <span
                      key={t.id}
                      className="text-[12.5px] px-[14px] py-2 rounded-[8px] border border-border"
                      style={{ fontFamily: mono, color: 'var(--text-secondary)', background: 'var(--hover-bg-subtle)' }}
                    >
                      {t.name}
                    </span>
                  ),
                )}
              </div>
            </motion.div>
          )}

          {project.gallery.length > 0 && (
            <motion.div {...rise(0.28, 0.45)} className="pb-5">
              <SectionLabel>gallery</SectionLabel>
              <div className="grid gap-[14px]" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                {project.gallery.map((g, i) => {
                  const galleryAlt = `${project.title} screenshot ${i + 1}`;
                  return (
                    <div
                      key={i}
                      role="button"
                      tabIndex={0}
                      aria-label={`Preview ${galleryAlt}`}
                      onClick={(e) =>
                        setPreviewMedia({
                          kind: 'image',
                          src: g,
                          alt: galleryAlt,
                          originRect: getPreviewOriginRect(e.currentTarget),
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPreviewMedia({
                            kind: 'image',
                            src: g,
                            alt: galleryAlt,
                            originRect: getPreviewOriginRect(e.currentTarget),
                          });
                        }
                      }}
                      className="group relative overflow-hidden rounded-[14px] border border-border transition-colors duration-200 cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                      style={{ aspectRatio: '16/10', background: 'linear-gradient(135deg, var(--surface2), var(--surface))' }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,107,107,0.4)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-color)'; }}
                    >
                      <img src={g} alt={galleryAlt} className="w-full h-full object-cover" />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--surface-glass-strong)] px-1.5 py-1 font-mono text-[10px] text-[var(--dim)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                      >
                        <ZoomIn className="h-3 w-3" />
                      </span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
          </div>
        </div>
      </main>
      {vim.searchBar}
      <MediaPreviewModal
        open={previewMedia !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewMedia(null);
        }}
        media={previewMedia}
      />
    </div>
  );
}
