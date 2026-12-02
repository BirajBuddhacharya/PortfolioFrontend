'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

const toSlug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
import Link from 'next/link';
import { format } from 'date-fns';
import { ArrowLeft, CalendarClock, CircleDot, Clock, Hash, Image as ImageIcon, Tags } from 'lucide-react';
import { Input } from '@/components/components/ui/input';
import { Textarea } from '@/components/components/ui/textarea';
import { Button } from '@/components/components/ui/button';
import { Separator } from '@/components/components/ui/separator';
import { Calendar } from '@/components/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/components/ui/popover';
import { cn } from '@/components/lib/utils';
import { Prose } from '../Prose';
import { MarkdownEditor, type MarkdownEditorHandle } from './MarkdownEditor';
import { HeadingExplorer, parseHeadings, type Heading } from './HeadingExplorer';
import { TagAutocompleteInput, Row, field } from './FormPrimitives';
import { BlogStatus } from '../../common/enums/blog-status.enum';
import type { BlogPost, CreateBlogPostPayload } from '../../types/blog';
import type { Tag } from '../../types/tag';
import { ImagePickerButton } from './ImagePickerButton';
import { getBlogDraftKey, readLocalDraft, removeLocalDraft, writeLocalDraft } from '../../lib/draftStorage';

/** `2026-09-26T10:00:00.000Z` → `2026-09-26` for a date input. */
const toDateInput = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');

interface PostLocalDraft {
  title: string;
  slug: string;
  slugEdited: boolean;
  excerpt: string;
  content: string;
  tags: Tag[];
  status: BlogStatus;
  coverImage: string;
  publishedAt: string;
}

export function PostForm({
  post,
  saving,
  onSave,
  onAutoSave,
}: {
  post?: BlogPost;
  saving: boolean;
  onSave: (data: CreateBlogPostPayload) => void | Promise<unknown>;
  onAutoSave?: (data: CreateBlogPostPayload) => Promise<unknown>;
}) {
  const isEdit = !!post;
  const draftKey = getBlogDraftKey(post?.id);

  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(isEdit);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [tags, setTags] = useState<Tag[]>(post?.tags ?? []);
  const [status, setStatus] = useState<BlogStatus>(post?.status ?? BlogStatus.DRAFT);
  const [coverImage, setCoverImage] = useState(post?.coverImage ?? '');
  const [publishedAt, setPublishedAt] = useState(toDateInput(post?.publishedAt));
  const [calendarMonth, setCalendarMonth] = useState<Date>(() =>
    post?.publishedAt ? new Date(toDateInput(post.publishedAt)) : new Date(),
  );
  const [preview, setPreview] = useState(false);
  const [activeSlug, setActiveSlug] = useState<string>();
  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  const bodyRef = useRef<MarkdownEditorHandle>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const lastSavedSnapshotRef = useRef<string | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSubmittingRef = useRef(false);

  const initialBaselineJson = useMemo(
    () =>
      JSON.stringify({
        title: post?.title ?? '',
        slug: post?.slug ?? '',
        slugEdited: isEdit,
        excerpt: post?.excerpt ?? '',
        content: post?.content ?? '',
        tags: post?.tags ?? [],
        status: post?.status ?? BlogStatus.DRAFT,
        coverImage: post?.coverImage ?? '',
        publishedAt: toDateInput(post?.publishedAt),
      } satisfies PostLocalDraft),
    // Capture initial server/empty baseline per draftKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draftKey],
  );

  // Restore draft from localStorage on mount / draftKey change
  useEffect(() => {
    const saved = readLocalDraft<Partial<PostLocalDraft>>(draftKey);
    if (saved) {
      const nextTitle = typeof saved.title === 'string' ? saved.title : post?.title ?? '';
      const nextSlug = typeof saved.slug === 'string' ? saved.slug : post?.slug ?? '';
      const nextSlugEdited = typeof saved.slugEdited === 'boolean' ? saved.slugEdited : isEdit;
      const nextExcerpt = typeof saved.excerpt === 'string' ? saved.excerpt : post?.excerpt ?? '';
      const nextContent = typeof saved.content === 'string' ? saved.content : post?.content ?? '';
      const nextTags = Array.isArray(saved.tags) ? saved.tags : post?.tags ?? [];
      const nextStatus =
        saved.status && Object.values(BlogStatus).includes(saved.status)
          ? saved.status
          : post?.status ?? BlogStatus.DRAFT;
      const nextCoverImage =
        typeof saved.coverImage === 'string' ? saved.coverImage : post?.coverImage ?? '';
      const nextPublishedAt =
        typeof saved.publishedAt === 'string' ? saved.publishedAt : toDateInput(post?.publishedAt);

      setTitle(nextTitle);
      setSlug(nextSlug);
      setSlugEdited(nextSlugEdited);
      setExcerpt(nextExcerpt);
      setContent(nextContent);
      setTags(nextTags);
      setStatus(nextStatus);
      setCoverImage(nextCoverImage);
      setPublishedAt(nextPublishedAt);
      if (nextPublishedAt) setCalendarMonth(new Date(nextPublishedAt));

      lastSavedSnapshotRef.current = JSON.stringify({
        title: nextTitle.trim(),
        slug: nextSlug.trim(),
        excerpt: nextExcerpt.trim(),
        content: nextContent.trim(),
        tagIds: nextTags.map((t) => t.id),
        coverImage: nextCoverImage.trim(),
        publishedAt: nextPublishedAt,
      });
    }
    setHydratedKey(draftKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  const currentLocalDraft = useMemo<PostLocalDraft>(
    () => ({
      title,
      slug,
      slugEdited,
      excerpt,
      content,
      tags,
      status,
      coverImage,
      publishedAt,
    }),
    [title, slug, slugEdited, excerpt, content, tags, status, coverImage, publishedAt],
  );

  // Persist changes to localStorage while writing so refresh does not lose edits
  useEffect(() => {
    if (hydratedKey !== draftKey || isSubmittingRef.current) return;
    if (JSON.stringify(currentLocalDraft) === initialBaselineJson) {
      removeLocalDraft(draftKey);
      return;
    }
    writeLocalDraft(draftKey, currentLocalDraft);
  }, [hydratedKey, draftKey, currentLocalDraft, initialBaselineJson]);

  const headings = useMemo(() => parseHeadings(content), [content]);

  const wordCount = useMemo(
    () => content.trim().split(/\s+/).filter(Boolean).length,
    [content],
  );
  const readTime = Math.max(1, Math.round(wordCount / 200));

  /** Jump to a heading — scroll the editor to its line, or the preview to its anchor. */
  const goToHeading = (h: Heading) => {
    setActiveSlug(h.slug);

    if (preview) {
      previewRef.current
        ?.querySelector(`#${CSS.escape(h.slug)}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    bodyRef.current?.select(h.offset, h.offset + h.text.length + h.level + 1);
  };

  useEffect(() => {
    if (!slugEdited) setSlug(toSlug(title));
  }, [title, slugEdited]);

  const trimmed = (s: string) => (s.trim() ? s.trim() : undefined);

  const buildPayload = (overrideStatus?: BlogStatus): CreateBlogPostPayload => ({
    title: title.trim(),
    slug: slug.trim(),
    excerpt: trimmed(excerpt),
    content: trimmed(content),
    tagIds: tags.map((t) => t.id),
    status: overrideStatus ?? status,
    coverImage: trimmed(coverImage),
    publishedAt: publishedAt ? new Date(publishedAt).toISOString() : undefined,
  });

  const draftSnapshot = useMemo(
    () =>
      JSON.stringify({
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim(),
        content: content.trim(),
        tagIds: tags.map((t) => t.id),
        coverImage: coverImage.trim(),
        publishedAt,
      }),
    [title, slug, excerpt, content, tags, coverImage, publishedAt],
  );

  useEffect(() => {
    if (hydratedKey !== draftKey) return;
    if (lastSavedSnapshotRef.current === null) {
      lastSavedSnapshotRef.current = draftSnapshot;
      return;
    }

    if (!onAutoSave || isSubmittingRef.current || saving) return;
    if (draftSnapshot === lastSavedSnapshotRef.current) return;
    if (!title.trim() || !slug.trim()) return;

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    const payload = buildPayload(BlogStatus.DRAFT);
    const snapshotAtSchedule = draftSnapshot;

    autoSaveTimerRef.current = setTimeout(async () => {
      if (isSubmittingRef.current) return;
      setAutoSaveStatus('saving');
      try {
        await onAutoSave(payload);
        lastSavedSnapshotRef.current = snapshotAtSchedule;
        setAutoSaveStatus('saved');
      } catch {
        setAutoSaveStatus('error');
      }
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftSnapshot, onAutoSave, saving, hydratedKey, draftKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    isSubmittingRef.current = true;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    try {
      await onSave(buildPayload());
      removeLocalDraft(draftKey);
    } catch {
      isSubmittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Sticky bar */}
      <div className="sticky top-0 z-20 -mx-7 mb-10 flex items-center justify-between gap-4 border-b border-border bg-background/85 px-7 py-3 backdrop-blur">
        <Button asChild variant="ghost" size="sm" className="h-8 gap-1.5 px-2 font-mono text-[12px] text-[#6E6E78] hover:text-[#FF6B6B]">
          <Link href="/studio-7f3c9a/blogs">
            <ArrowLeft size={13} /> Blogs
          </Link>
        </Button>

        <div className="flex items-center gap-3">
          {autoSaveStatus === 'saving' && (
            <span className="font-mono text-[11px] text-[#8A8A93]">Saving draft…</span>
          )}
          {autoSaveStatus === 'saved' && (
            <span className="font-mono text-[11px] text-[#10B981]">Draft saved</span>
          )}
          {autoSaveStatus === 'error' && (
            <span className="font-mono text-[11px] text-[#FF6B6B]">Draft save failed</span>
          )}
          <span className="font-mono text-[11px] text-[#6E6E78]">
            {wordCount.toLocaleString()} words · {readTime} min
          </span>
          <Button type="submit" size="sm" disabled={saving || !title.trim()} className="h-8 font-mono text-[12px] font-semibold">
            {saving ? 'Saving…' : isEdit ? 'Save' : 'Create'}
          </Button>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* ── Explorer ─────────────────────────────────────────────────── */}
        <HeadingExplorer
          headings={headings}
          activeSlug={activeSlug}
          onSelect={goToHeading}
          className="order-1 hidden lg:block"
        />

        {/* ── Page ─────────────────────────────────────────────────────── */}
        <div className="order-2 min-w-0">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled"
            autoFocus={!isEdit}
            className="h-auto border-none bg-transparent p-0 font-[family-name:var(--font-space-grotesk)] text-[clamp(28px,3.6vw,38px)] font-semibold leading-[1.15] tracking-[-0.03em] shadow-none placeholder:text-[#313139] focus-visible:ring-0 md:text-[clamp(28px,3.6vw,38px)]"
          />

          <Textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Add an excerpt — shown on the blog list…"
            rows={1}
            className={cn(
              field,
              '-ml-2 mb-6 mt-1 h-auto min-h-9 resize-none py-1.5 text-[15px] leading-relaxed text-[#A1A1AA] md:text-[15px] dark:bg-transparent dark:focus-visible:bg-[#131317]',
            )}
          />

          {/* Properties */}
          <div className="-ml-2 flex flex-col gap-0.5">
            <Row icon={CircleDot} label="Status">
              <div className="flex gap-1.5 px-2 py-1">
                {Object.values(BlogStatus).map((s) => {
                  const on = status === s;
                  const color = s === BlogStatus.ACTIVE ? '#10B981' : s === BlogStatus.INACTIVE ? '#F59E0B' : '#6E6E78';
                  return (
                    <Button
                      key={s}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setStatus(s)}
                      className="h-auto rounded-full px-[10px] py-[3px] font-mono text-[11.5px] font-normal"
                      style={{
                        color: on ? color : '#6E6E78',
                        background: on ? `${color}18` : 'transparent',
                        borderColor: on ? `${color}45` : 'rgba(255,255,255,0.07)',
                      }}
                    >
                      {s}
                    </Button>
                  );
                })}
              </div>
            </Row>

            <Row icon={Tags} label="Tags">
              <TagAutocompleteInput values={tags} onChange={setTags} />
            </Row>

            <Row icon={CalendarClock} label="Published">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    className={cn(field, 'w-[180px] justify-start font-mono text-[13px] font-normal', !publishedAt && 'text-[#45454E]')}
                  >
                    {publishedAt ? format(new Date(publishedAt), 'MMM d, yyyy') : 'Empty'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={publishedAt ? new Date(publishedAt) : undefined}
                    onSelect={(date) => {
                      setPublishedAt(date ? format(date, 'yyyy-MM-dd') : '');
                      if (date) setCalendarMonth(date);
                    }}
                    month={calendarMonth}
                    onMonthChange={setCalendarMonth}
                  />
                  <div className="flex items-center justify-between border-t border-border px-3 py-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const today = new Date();
                        setPublishedAt(format(today, 'yyyy-MM-dd'));
                        setCalendarMonth(today);
                      }}
                      className="h-7 px-2 font-mono text-[11.5px] text-[#FF6B6B] hover:bg-[#FF6B6B]/10 hover:text-[#FF6B6B]"
                    >
                      Today
                    </Button>
                    {publishedAt && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPublishedAt('')}
                        className="h-7 px-2 font-mono text-[11.5px] text-[#6E6E78] hover:text-[#EDEDEF]"
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </Row>

            <Row icon={ImageIcon} label="Cover image">
              <div className="flex gap-2 items-center px-2 py-1 w-full">
                {coverImage && (
                  <img
                    src={coverImage}
                    alt=""
                    className="h-9 w-14 shrink-0 rounded-md border border-[#27272A] object-cover"
                  />
                )}
                <Input
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="Empty"
                  className={cn(field, 'flex-1')}
                />
                <ImagePickerButton onSelect={(url) => setCoverImage(url)} />
              </div>
            </Row>

            <Row icon={Hash} label="Slug">
              <Input
                value={slug}
                onChange={(e) => { setSlug(e.target.value); setSlugEdited(true); }}
                placeholder="auto-generated"
                className={cn(field, 'font-mono text-[13px]')}
              />
            </Row>

            <Row icon={Clock} label="Read time">
              <span className="px-2 font-mono text-[13px] text-[#8A8A93]">
                {readTime} min · {wordCount.toLocaleString()} words
              </span>
            </Row>
          </div>

          <Separator className="my-8" />

          {/* Body */}
          <div className="sticky top-[57px] z-10 -mx-2 mb-4 flex items-center justify-between bg-background/85 px-2 py-2.5 backdrop-blur">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6E78]">
              body · markdown
            </span>
            <div className="flex gap-1 rounded-lg border border-border p-[3px]">
              {[{ id: false, label: 'Write' }, { id: true, label: 'Preview' }].map((t) => (
                <Button
                  key={t.label}
                  type="button"
                  variant={preview === t.id ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setPreview(t.id)}
                  className={cn(
                    'h-auto rounded-md px-3 py-1 font-mono text-[11px] font-normal',
                    preview !== t.id && 'text-[#A1A1AA] hover:bg-white/[0.05]',
                  )}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="pb-24">
            {preview ? (
              <div ref={previewRef} className="min-h-[460px] scroll-mt-28">
                {content.trim()
                  ? <Prose>{content}</Prose>
                  : <span className="font-mono text-[13px] text-[#6E6E78]">Nothing to preview yet.</span>}
              </div>
            ) : (
              <MarkdownEditor handleRef={bodyRef} value={content} onChange={setContent} />
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
