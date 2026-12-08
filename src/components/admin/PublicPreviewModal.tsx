'use client';

import { useDeferredValue, useMemo } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowLeft, ArrowUpRight, ExternalLink, X } from 'lucide-react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@/components/components/ui/dialog';
import { Button } from '@/components/components/ui/button';
import { BlogStatus } from '../../common/enums/blog-status.enum';
import { ProjectStatus } from '../../types/project';
import type { Tag } from '../../types/tag';
import { parseHeadings } from '../../lib/markdown';
import { handleNotionCopy } from '../../lib/notionCopy';
import { useProfile } from '../../services/aboutService';
import { Prose } from '../Prose';
import { Toc } from '../Toc';

const mono = 'var(--font-jetbrains-mono), monospace';
const heading = 'var(--font-space-grotesk), sans-serif';

export function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: 'active' | 'inactive' | 'private' | 'muted';
}) {
  const badgeStyle =
    tone === 'active'
      ? {
          background: 'rgba(16,185,129,0.1)',
          borderColor: 'rgba(16,185,129,0.25)',
          color: '#10B981',
        }
      : tone === 'private'
        ? {
            background: 'rgba(167,139,250,0.1)',
            borderColor: 'rgba(167,139,250,0.25)',
            color: '#C4B5FD',
          }
        : tone === 'inactive'
          ? {
              background: 'rgba(245,158,11,0.1)',
              borderColor: 'rgba(245,158,11,0.25)',
              color: '#F59E0B',
            }
          : {
              background: 'rgba(255,255,255,0.04)',
              borderColor: 'rgba(255,255,255,0.08)',
              color: '#8A8A93',
            };

  return (
    <span
      className="rounded-full border px-[8px] py-[2px] text-[10px]"
      style={{ fontFamily: mono, ...badgeStyle }}
    >
      {label}
    </span>
  );
}

function ModalHeader({
  statusLabel,
  statusTone,
  publicHref,
}: {
  statusLabel: string;
  statusTone: 'active' | 'inactive' | 'private' | 'muted';
  publicHref?: string;
}) {
  return (
    <div className="flex shrink-0 items-center justify-between border-b border-border bg-[#0C0C0F] px-7 py-3">
      <div className="flex items-center gap-3">
        <DialogTitle
          className="text-[13px] font-medium"
          style={{ fontFamily: mono, color: '#8A8A93' }}
        >
          public preview
        </DialogTitle>
        <StatusPill label={statusLabel} tone={statusTone} />
      </div>

      <div className="flex items-center gap-2">
        {publicHref && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 border-white/[0.1] bg-transparent px-2.5 font-mono text-[11px] font-normal text-[#C7C7CE] hover:bg-white/[0.05] hover:text-[#EDEDEF]"
          >
            <Link href={publicHref} target="_blank">
              <ExternalLink size={12} /> Open public page
            </Link>
          </Button>
        )}
        <DialogClose asChild>
          <button
            type="button"
            aria-label="Close public preview"
            className="inline-flex size-7 items-center justify-center rounded-md text-[#8A8A93] transition-colors hover:bg-white/[0.06] hover:text-[#EDEDEF]"
          >
            <X size={15} />
          </button>
        </DialogClose>
      </div>
    </div>
  );
}

export function PostPublicContent({
  title,
  publishedAt,
  readTime,
  coverImage,
  content,
  tags,
  showToc = false,
  compact = false,
  trackSourceLines = false,
}: {
  title: string;
  publishedAt?: string;
  readTime: number;
  coverImage?: string;
  content: string;
  tags: Tag[];
  showToc?: boolean;
  compact?: boolean;
  trackSourceLines?: boolean;
}) {
  const { data: profile } = useProfile();
  const deferredContent = useDeferredValue(content);
  const hasHeadings = useMemo(
    () => showToc && parseHeadings(deferredContent).length > 0,
    [showToc, deferredContent],
  );
  const formattedDate = useMemo(() => {
    if (!publishedAt) return 'Unpublished';
    const d = new Date(publishedAt);
    return Number.isNaN(d.getTime()) ? publishedAt : format(d, 'MMM d, yyyy');
  }, [publishedAt]);

  const authorName = profile?.name?.trim() || 'Biraj Buddhacharya';
  const authorBio = profile?.headline?.trim();
  const authorAvatar = profile?.avatarImage?.trim() || '/img/avatar.png';

  return (
    <div
      className={
        hasHeadings
          ? 'mx-auto grid max-w-[1060px] gap-12 lg:grid-cols-[200px_minmax(0,720px)] lg:justify-center'
          : 'mx-auto max-w-[720px]'
      }
    >
      {hasHeadings && (
        <Toc content={deferredContent} className="order-1 hidden lg:block" />
      )}

      <div className={hasHeadings ? 'order-2 min-w-0' : 'min-w-0'}>
        <span
          className="inline-flex items-center gap-1.5 text-[12.5px]"
          style={{ fontFamily: mono, color: '#8A8A93' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>all posts</span>
        </span>

        <div onCopy={handleNotionCopy}>
        <div
          className="mb-[14px] mt-[22px] flex flex-wrap gap-[14px] text-[12px]"
          style={{ fontFamily: mono, color: '#6E6E78' }}
        >
          <span>{formattedDate}</span>
          <span>·</span>
          <span>{readTime} min</span>
        </div>

        <h1
          style={{
            fontFamily: heading,
            fontSize: compact
              ? 'clamp(32px, 3.6vw, 44px)'
              : 'clamp(32px, 5.2vw, 52px)',
            lineHeight: 1.08,
            letterSpacing: '-0.035em',
            fontWeight: 600,
            color: '#EDEDEF',
            margin: '0 0 28px',
          }}
        >
          {title.trim() || 'Untitled'}
        </h1>

        {coverImage?.trim() && (
          <div
            className={
              compact
                ? 'mb-[36px] flex h-[240px] items-center justify-center overflow-hidden rounded-[16px] border border-white/[0.09]'
                : 'mb-[44px] flex h-[300px] items-center justify-center overflow-hidden rounded-[18px] border border-white/[0.09]'
            }
            style={{
              background: 'linear-gradient(135deg,#141418,#0C0C0F)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImage.trim()}
              alt={title.trim() || 'Cover image'}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {deferredContent.trim() && (
          <div className="mb-[56px]">
            <Prose trackSourceLines={trackSourceLines}>{deferredContent}</Prose>
          </div>
        )}

        {tags.length > 0 && (
          <div className="mb-[56px]">
            <div
              className="mb-4 text-[12px] uppercase tracking-[0.1em]"
              style={{ fontFamily: mono, color: '#FF6B6B' }}
            >
              tags
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <span
                  key={t.id}
                  className="rounded-[8px] border border-white/[0.08] px-[14px] py-2 text-[12.5px]"
                  style={{
                    fontFamily: mono,
                    color: '#C7C7CE',
                    background: 'rgba(255,255,255,0.05)',
                  }}
                >
                  {t.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-9 flex items-center gap-4 border-t border-white/[0.08] pb-5 pt-8">
          <div className="h-[46px] w-[46px] flex-shrink-0 overflow-hidden rounded-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={authorAvatar}
              alt={authorName}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div
              className="text-[16px] font-semibold"
              style={{ fontFamily: heading, color: '#EDEDEF' }}
            >
              {authorName}
            </div>
            {authorBio && (
              <div
                className="mt-1 text-[12px]"
                style={{ fontFamily: mono, color: '#8A8A93' }}
              >
                {authorBio}
              </div>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

export function ProjectPublicContent({
  title,
  year,
  summary,
  live,
  repo,
  coverImage,
  content,
  tags,
  gallery,
  showToc = false,
  compact = false,
  trackSourceLines = false,
}: {
  title: string;
  year?: string;
  summary?: string;
  live?: string;
  repo?: string;
  coverImage?: string;
  content: string;
  tags: Tag[];
  gallery: string[];
  showToc?: boolean;
  compact?: boolean;
  trackSourceLines?: boolean;
}) {
  const deferredContent = useDeferredValue(content);
  const hasHeadings = useMemo(
    () => showToc && parseHeadings(deferredContent).length > 0,
    [showToc, deferredContent],
  );
  const meta = useMemo(
    () => [year?.trim()].filter((m): m is string => !!m),
    [year],
  );
  const validGallery = useMemo(
    () => gallery.map((g) => g.trim()).filter(Boolean),
    [gallery],
  );

  return (
    <div
      className={
        hasHeadings
          ? 'mx-auto grid max-w-[1220px] gap-12 lg:grid-cols-[200px_minmax(0,1000px)] lg:justify-center'
          : 'mx-auto max-w-[1000px]'
      }
    >
      {hasHeadings && (
        <Toc content={deferredContent} className="order-1 hidden lg:block" />
      )}

      <div className={hasHeadings ? 'order-2 min-w-0' : 'min-w-0'}>
        <span
          className="inline-flex items-center gap-1.5 text-[12.5px]"
          style={{ fontFamily: mono, color: '#8A8A93' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>all projects</span>
        </span>

        <div onCopy={handleNotionCopy}>
        <h1
          className="mb-[18px] mt-[22px]"
          style={{
            fontFamily: heading,
            fontSize: compact
              ? 'clamp(32px, 3.8vw, 48px)'
              : 'clamp(36px, 6vw, 68px)',
            lineHeight: 1.02,
            letterSpacing: '-0.04em',
            fontWeight: 600,
            color: '#EDEDEF',
          }}
        >
          {title.trim() || 'Untitled'}
        </h1>

        {meta.length > 0 && (
          <div className="mb-[20px] flex flex-wrap gap-2">
            {meta.map((m) => (
              <span
                key={m}
                className="rounded-[8px] border px-[10px] py-[5px] text-[11px] uppercase tracking-[0.1em]"
                style={{
                  fontFamily: mono,
                  color: '#8A8A93',
                  borderColor: 'rgba(255,255,255,0.09)',
                }}
              >
                {m}
              </span>
            ))}
          </div>
        )}

        {summary?.trim() && (
          <p
            className="mb-[26px] max-w-[60ch] text-[18px] leading-[1.7]"
            style={{ color: '#A1A1AA', textWrap: 'pretty' }}
          >
            {summary.trim()}
          </p>
        )}

        {(live?.trim() || repo?.trim()) && (
          <div className="mb-[34px] flex flex-wrap gap-[10px]">
            {live?.trim() && (
              <a
                href={live.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[10px] px-5 py-[11px] text-[12.5px] font-semibold transition-colors duration-200 hover:opacity-90"
                style={{
                  background: '#FF6B6B',
                  color: '#12080A',
                  fontFamily: mono,
                }}
              >
                <span>Live site</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {repo?.trim() && (
              <a
                href={repo.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/[0.14] px-5 py-[11px] text-[12.5px] transition-colors duration-200 hover:border-[#FF6B6B] hover:text-[#FF6B6B]"
                style={{ color: '#EDEDEF', fontFamily: mono }}
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        )}

        {coverImage?.trim() && (
          <div
            className="mb-[48px] overflow-hidden rounded-[18px] border border-white/[0.08]"
            style={{ background: '#0C0C0F' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImage.trim()}
              alt={title.trim() || 'Cover image'}
              className="w-full object-cover"
              style={{ maxHeight: compact ? 300 : 420 }}
            />
          </div>
        )}

        {deferredContent.trim() && (
          <div className="mb-[56px]">
            <Prose trackSourceLines={trackSourceLines}>{deferredContent}</Prose>
          </div>
        )}
        </div>

        {tags.length > 0 && (
          <div className="mb-[56px]">
            <div
              className="mb-4 text-[12px] uppercase tracking-[0.1em]"
              style={{ fontFamily: mono, color: '#FF6B6B' }}
            >
              tags
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <span
                  key={t.id}
                  className="rounded-[8px] border border-white/[0.08] px-[14px] py-2 text-[12.5px]"
                  style={{
                    fontFamily: mono,
                    color: '#C7C7CE',
                    background: 'rgba(255,255,255,0.05)',
                  }}
                >
                  {t.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {validGallery.length > 0 && (
          <div className="pb-5">
            <div
              className="mb-4 text-[12px] uppercase tracking-[0.1em]"
              style={{ fontFamily: mono, color: '#FF6B6B' }}
            >
              gallery
            </div>
            <div
              className="grid gap-[14px]"
              style={{
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              }}
            >
              {validGallery.map((g, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-[14px] border border-white/[0.08] transition-colors duration-200 hover:border-[#FF6B6B]/40"
                  style={{
                    aspectRatio: '16/10',
                    background: 'linear-gradient(135deg,#141418,#0C0C0F)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={g}
                    alt={`${title.trim() || 'Project'} screenshot ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PostPublicPreviewDialog({
  open,
  onOpenChange,
  title,
  status,
  publishedAt,
  readTime,
  coverImage,
  content,
  tags,
  publicHref,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  status: BlogStatus;
  publishedAt?: string;
  readTime: number;
  coverImage?: string;
  content: string;
  tags: Tag[];
  publicHref?: string;
}) {
  const statusTone =
    status === BlogStatus.ACTIVE
      ? 'active'
      : status === BlogStatus.PRIVATE_SHARED
        ? 'private'
        : status === BlogStatus.INACTIVE
          ? 'inactive'
          : 'muted';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[90vh] flex-col gap-0 overflow-hidden rounded-[20px] border-white/[0.08] bg-[#09090B] p-0"
        style={{ maxWidth: '1400px', width: '95vw' }}
      >
        <ModalHeader
          statusLabel={status}
          statusTone={statusTone}
          publicHref={publicHref}
        />

        <div className="flex-1 overflow-y-auto px-7 pb-16 pt-12 text-[#EDEDEF]">
          <PostPublicContent
            title={title}
            publishedAt={publishedAt}
            readTime={readTime}
            coverImage={coverImage}
            content={content}
            tags={tags}
            showToc
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ProjectPublicPreviewDialog({
  open,
  onOpenChange,
  title,
  status,
  year,
  summary,
  live,
  repo,
  coverImage,
  content,
  tags,
  gallery,
  publicHref,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  status: ProjectStatus;
  year?: string;
  summary?: string;
  live?: string;
  repo?: string;
  coverImage?: string;
  content: string;
  tags: Tag[];
  gallery: string[];
  publicHref?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="flex h-[90vh] flex-col gap-0 overflow-hidden rounded-[20px] border-white/[0.08] bg-[#09090B] p-0"
        style={{ maxWidth: '1400px', width: '95vw' }}
      >
        <ModalHeader
          statusLabel={status}
          statusTone={status === ProjectStatus.ACTIVE ? 'active' : 'muted'}
          publicHref={publicHref}
        />

        <div className="flex-1 overflow-y-auto px-7 pb-16 pt-12 text-[#EDEDEF]">
          <ProjectPublicContent
            title={title}
            year={year}
            summary={summary}
            live={live}
            repo={repo}
            coverImage={coverImage}
            content={content}
            tags={tags}
            gallery={gallery}
            showToc
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
