'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Check, Copy, FileDown, Loader2, Lock, Pencil, ZoomIn } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Prose } from '../../../../components/Prose';
import { Toc } from '../../../../components/Toc';
import { useReaderVim } from '../../../../components/ReaderVim';
import { getPreviewOriginRect, MediaPreviewModal, type PreviewMedia } from '../../../../components/MediaPreviewModal';
import { AdminEditLink } from '../../../../components/admin/AdminEditLink';
import { MaskRise } from '../../../../components/motion/primitives';
import { TransitionLink } from '../../../../components/motion/MotionShell';
import { parseHeadings } from '../../../../lib/markdown';
import { api } from '../../../../lib/apiClient';
import { ApiUrls } from '../../../../lib/apiUrls';
import { buildPdfFilename, exportElementToPdf } from '../../../../lib/exportPostPdf';
import { copyRichMarkdown, handleNotionCopy } from '../../../../lib/notionCopy';
import { Tag } from 'src/types/tag';

export interface PostViewModel {
  id: string;
  slug?: string;
  title: string;
  content: string | null;
  coverImage: string | null;
  tags: Tag[];
  date: string;
  readTime: string;
  author?: { name: string; bio: string | null; avatarImage: string | null };
}

const mono = 'var(--font-jetbrains-mono), monospace';
const EASE = [0.22, 1, 0.36, 1] as const;

export function PostView({
  post,
  editHref,
  privateShare = false,
  trackView = true,
}: {
  post: PostViewModel;
  editHref?: string;
  privateShare?: boolean;
  trackView?: boolean;
}) {
  const hasHeadings = useMemo(() => parseHeadings(post.content ?? '').length > 0, [post.content]);
  const recordedRef = useRef(false);
  const articleRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<PreviewMedia | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const vim = useReaderVim({
    content: post.content ?? '',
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
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!trackView || !post.slug || recordedRef.current) return;
    recordedRef.current = true;
    api.post(ApiUrls.PUBLIC_BLOG_POST_VIEW.replace(':slug', post.slug)).catch(() => {});
  }, [post.slug, trackView]);

  const handleCopy = async () => {
    const body = post.content?.trim();
    const markdownWithTitle = body ? `# ${post.title}\n\n${body}` : `# ${post.title}`;

    try {
      await copyRichMarkdown(markdownWithTitle, articleRef.current);
      setCopiedMd(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedMd(false), 2000);
      toast.success('Copied');
    } catch {
      toast.error('Could not copy');
    }
  };

  const handleExportPdf = async () => {
    if (!articleRef.current || exportingPdf) return;
    setExportingPdf(true);
    try {
      const filename = buildPdfFilename(post.slug, post.title);
      await exportElementToPdf(articleRef.current, filename);
    } catch {
      toast.error('Failed to export PDF');
    } finally {
      setExportingPdf(false);
    }
  };
  return (
    <div data-pdf-page-shell style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh', overflowX: 'clip' }}>
      <main data-pdf-main className="relative z-10 max-w-[1060px] mx-auto px-7 pt-[150px]">
        <div
          data-pdf-grid
          className={hasHeadings ? "grid gap-12 lg:grid-cols-[200px_minmax(0,720px)] lg:justify-center" : "max-w-[720px] mx-auto"}
        >
          {hasHeadings && (
            <motion.div
              data-pdf-hide="true"
              className="order-1 hidden lg:block h-full"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.16, ease: EASE }}
            >
              <Toc
                content={post.content ?? ''}
                hideFromPdf
                focused={vim.tocFocused}
                focusedSlug={vim.tocFocusSlug}
                onLinkClick={vim.clearTocFocus}
              />
            </motion.div>
          )}
          <div className={hasHeadings ? "order-2 min-w-0" : "min-w-0"}>
          <motion.div {...rise(0, 0.42)} data-pdf-hide="true" className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--dim)] hover:text-[var(--accent-coral)] transition-colors duration-200"
              style={{ fontFamily: mono }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>all posts</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {privateShare && (
                <>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label={copiedMd ? 'Copied' : 'Copy'}
                    title={copiedMd ? 'Copied' : 'Copy'}
                    className="inline-flex items-center justify-center p-2 rounded-[8px] border border-[var(--border-strong)] bg-[var(--hover-bg-subtle)] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200 cursor-pointer"
                  >
                    {copiedMd ? (
                      <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={exportingPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--hover-bg-subtle)] text-[12px] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ fontFamily: mono }}
                  >
                    {exportingPdf ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span>Exporting...</span>
                      </>
                    ) : (
                      <>
                        <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Export PDF</span>
                      </>
                    )}
                  </button>
                </>
              )}

              {editHref ? (
                <Link
                  href={editHref}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[var(--border-strong)] bg-[var(--hover-bg-subtle)] text-[12px] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200"
                  style={{ fontFamily: mono }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit post</span>
                </Link>
              ) : (
                !privateShare && post.slug && <AdminEditLink kind="blog" slug={post.slug} />
              )}
            </div>
          </motion.div>

          {privateShare && (
            <motion.div
              {...rise(0.06, 0.45)}
              data-pdf-hide="true"
              className="mt-[26px] mb-[4px] flex items-start gap-2.5 rounded-[12px] border px-4 py-3 text-[12.5px] leading-relaxed"
              style={{
                borderColor: 'rgba(245,158,11,0.25)',
                background: 'rgba(245,158,11,0.08)',
                color: '#F5C56B',
                fontFamily: mono,
              }}
              role="note"
            >
              <Lock className="mt-[1px] h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Private share:  This post is not listed publicly and is only
                visible to people who have this link.
              </span>
            </motion.div>
          )}

          <div ref={articleRef} onCopy={handleNotionCopy}>
            <motion.div
              {...rise(0.05, 0.45)}
              data-pdf-meta
              data-reader-search-ignore="true"
              className="flex flex-wrap gap-[14px] text-[12px] mt-[26px] mb-[14px]"
              style={{ fontFamily: mono, color: 'var(--subtle)' }}
            >
              <span>{post.date}</span>
              <span>·</span>
              <span>{post.readTime}</span>
            </motion.div>

          <h1
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(32px, 5.2vw, 52px)',
              lineHeight: 1.08,
              letterSpacing: '-0.035em',
              fontWeight: 600,
              color: 'var(--text)',
              margin: '0 0 28px',
            }}
          >
            <MaskRise delay={0.08} duration={0.72}>
              {post.title}
            </MaskRise>
          </h1>

          {post.coverImage && (
            <motion.div
              data-pdf-cover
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
              transition={{ duration: 0.72, delay: 0.14, ease: EASE }}
              role="button"
              tabIndex={0}
              aria-label={`Preview cover image: ${post.title}`}
              onClick={(e) =>
                setPreviewMedia({
                  kind: 'image',
                  src: post.coverImage!,
                  alt: post.title,
                  originRect: getPreviewOriginRect(e.currentTarget),
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPreviewMedia({
                    kind: 'image',
                    src: post.coverImage!,
                    alt: post.title,
                    originRect: getPreviewOriginRect(e.currentTarget),
                  });
                }
              }}
              className="group relative h-[300px] rounded-[18px] border border-border flex items-center justify-center mb-[44px] overflow-hidden cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
              style={{ background: 'linear-gradient(135deg, var(--surface2), var(--surface))' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImage}
                alt={post.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <span
                data-pdf-hide="true"
                data-reader-search-ignore="true"
                aria-hidden="true"
                className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--surface-glass-strong)] px-2 py-1 font-mono text-[10.5px] text-[var(--dim)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <ZoomIn className="h-3 w-3" />
                <span>Zoom</span>
              </span>
            </motion.div>
          )}

          {post.content && (
            <motion.div {...rise(0.18, 0.45)} className="mb-[56px]">
              <Prose>{post.content}</Prose>
            </motion.div>
          )}

          {post.tags.length > 0 && (
            <motion.div {...rise(0.22, 0.45)} data-reader-search-ignore="true" className="mb-[56px]">
              <div
                className="text-[12px] uppercase tracking-[0.1em] mb-4"
                style={{ fontFamily: mono, color: 'var(--accent-coral)' }}
              >
                tags
              </div>
              <div className="flex flex-wrap gap-2">
                {post.tags.map((t) =>
                  t.slug ? (
                    <TransitionLink
                      key={t.id}
                      href={`/tags/${encodeURIComponent(t.slug)}`}
                      data-pdf-tag
                      className="text-[12.5px] px-[14px] py-2 rounded-[8px] border border-border transition-colors duration-200 hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                      style={{ fontFamily: mono, color: 'var(--text-secondary)', background: 'var(--hover-bg-subtle)' }}
                    >
                      {t.name}
                    </TransitionLink>
                  ) : (
                    <span
                      key={t.id}
                      data-pdf-tag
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

          <motion.div {...rise(0.24, 0.45)} data-pdf-hide="true" data-reader-search-ignore="true" className="border-t border-border mt-9 pt-8 pb-5 flex items-center gap-4">
            <div className="w-[46px] h-[46px] rounded-full flex-shrink-0 overflow-hidden">
              {post.author?.avatarImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.author.avatarImage} alt={post.author.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full" style={{ background: 'linear-gradient(135deg,#FF6B6B,#7C3AED)' }} />
              )}
            </div>
            <div>
              <div
                className="text-[16px] font-semibold"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', color: 'var(--text)' }}
              >
                {post.author?.name ?? 'Biraj Buddhacharya'}
              </div>
              {(post.author?.bio) && (
                <div
                  className="text-[12px] mt-1"
                  style={{ fontFamily: mono, color: 'var(--dim)' }}
                >
                  {post.author.bio}
                </div>
              )}
            </div>
          </motion.div>
          </div>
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
