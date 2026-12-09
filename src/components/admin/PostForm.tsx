'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';

const toSlug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowLeft, CalendarClock, CircleDot, Clock, Eye, Hash, Image as ImageIcon, Maximize2, Tags } from 'lucide-react';
import { Input } from '@/components/components/ui/input';
import { Textarea } from '@/components/components/ui/textarea';
import { Button } from '@/components/components/ui/button';
import { Separator } from '@/components/components/ui/separator';
import { Switch } from '@/components/components/ui/switch';
import { Calendar } from '@/components/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/components/ui/popover';
import { cn } from '@/components/lib/utils';
import { MarkdownEditor, type MarkdownEditorHandle } from './MarkdownEditor';
import { PostPublicContent, PostPublicPreviewDialog, StatusPill } from './PublicPreviewModal';
import { HeadingExplorer, parseHeadings } from './HeadingExplorer';
import { TagAutocompleteInput, Row, field } from './FormPrimitives';
import { BlogStatus } from '../../common/enums/blog-status.enum';
import type { BlogPost, CreateBlogPostPayload } from '../../types/blog';
import type { Tag } from '../../types/tag';
import { ImagePickerButton } from './ImagePickerButton';
import { ShareLinkButton } from './ShareLinkButton';
import { getBlogDraftKey, readLocalDraft, removeLocalDraft, writeLocalDraft } from '../../lib/draftStorage';
import { readEditorPreferences, writeEditorPreferences } from '../../lib/editorPreferences';
import { useEditorHeadingSpy } from '../../lib/useEditorHeadingSpy';
import { useFollowCursorPreview } from '../../lib/useFollowCursorPreview';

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
  const followSwitchId = useId();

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
  const [livePreview, setLivePreview] = useState(false);
  const [followCursor, setFollowCursor] = useState(true);
  const [publicPreviewOpen, setPublicPreviewOpen] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);

  useEffect(() => {
    const prefs = readEditorPreferences();
    setLivePreview(prefs.livePreview);
    setFollowCursor(prefs.followCursor);
    setNavCollapsed(!prefs.navigatorOpen);
  }, []);

  const handleLivePreviewChange = (next: boolean) => {
    setLivePreview(next);
    writeEditorPreferences({ livePreview: next });
  };

  const handleFollowCursorChange = (next: boolean) => {
    setFollowCursor(next);
    writeEditorPreferences({ followCursor: next });
    if (next) {
      requestAnimationFrame(() => syncToCurrentCursor(true));
    }
  };

  const handleNavCollapsedChange = (nextCollapsed: boolean) => {
    setNavCollapsed(nextCollapsed);
    writeEditorPreferences({ navigatorOpen: !nextCollapsed });
  };

  const [autoSaveStatus, setAutoSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  const bodyRef = useRef<MarkdownEditorHandle>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const lastSavedSnapshotRef = useRef<string | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const exitAfterSaveRef = useRef(false);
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
  const { activeSlug, goToHeading, notifyEditorReady } = useEditorHeadingSpy({
    headings,
    livePreview,
    followCursor,
    previewRef,
    editorRef: bodyRef,
  });

  const { handleCursorChange, syncToCurrentCursor } = useFollowCursorPreview({
    enabled: livePreview && followCursor && !publicPreviewOpen,
    previewActive: livePreview && !publicPreviewOpen,
    previewRef,
    editorRef: bodyRef,
  });

  const wordCount = useMemo(
    () => content.trim().split(/\s+/).filter(Boolean).length,
    [content],
  );
  const readTime = Math.max(1, Math.round(wordCount / 200));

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

    // Autosave always saves as a draft regardless of the post's status;
    // the original/selected status is only applied on manual save.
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
    const shouldExit = exitAfterSaveRef.current;
    exitAfterSaveRef.current = false;
    isSubmittingRef.current = true;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    try {
      await onSave(buildPayload());
      lastSavedSnapshotRef.current = draftSnapshot;
      setAutoSaveStatus('saved');
      removeLocalDraft(draftKey);
      if (shouldExit) {
        router.push('/studio-7f3c9a/blogs');
      }
    } catch {
      // Error toast handled by apiClient interceptor
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleSaveAndExit = () => {
    const form = formRef.current;
    if (!form) return;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    exitAfterSaveRef.current = true;
    form.requestSubmit();
  };

  const statusTone =
    status === BlogStatus.ACTIVE
      ? 'active'
      : status === BlogStatus.PRIVATE_SHARED
        ? 'private'
        : status === BlogStatus.INACTIVE
          ? 'inactive'
          : 'muted';

  return (
    <main
      className={cn(
        'mx-auto px-7 transition-[max-width] duration-200',
        livePreview ? 'max-w-[1760px] pb-6' : 'max-w-[1080px] pb-12',
      )}
    >
      <form ref={formRef} onSubmit={handleSubmit}>
        {/* Sticky bar */}
        <div className={cn(
          "sticky top-0 z-20 -mx-7 flex flex-wrap items-center justify-between gap-4 border-b border-border bg-background/85 px-7 py-3 backdrop-blur",
          livePreview ? "mb-6" : "mb-10",
        )}>
          <Button asChild variant="ghost" size="sm" className="h-8 gap-1.5 px-2 font-mono text-[12px] text-[var(--subtle)] hover:text-[var(--accent-coral)]">
            <Link href="/studio-7f3c9a/blogs">
              <ArrowLeft size={13} /> Blogs
            </Link>
          </Button>

          <div className="flex flex-wrap items-center gap-3">
            {autoSaveStatus === 'saving' && (
              <span className="font-mono text-[11px] text-[var(--dim)]">Saving draft…</span>
            )}
            {autoSaveStatus === 'saved' && (
              <span className="font-mono text-[11px] text-[#10B981]">Draft saved</span>
            )}
            {autoSaveStatus === 'error' && (
              <span className="font-mono text-[11px] text-[#FF6B6B]">Draft save failed</span>
            )}
            <button
              type="button"
              role="checkbox"
              aria-checked={livePreview}
              aria-label="Live preview"
              title={livePreview ? 'Hide live preview' : 'Show live preview'}
              onClick={() => handleLivePreviewChange(!livePreview)}
              className={cn(
                'inline-flex size-8 cursor-pointer items-center justify-center rounded-md border transition-colors',
                livePreview
                  ? 'border-primary/45 bg-primary/10 text-primary hover:border-primary/65 hover:bg-primary/15'
                  : 'border-border bg-transparent text-[var(--dim)] hover:border-[var(--border-strong)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]',
              )}
            >
              <Eye size={15} />
            </button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPublicPreviewOpen(true)}
              className="h-8 gap-1.5 border-border bg-transparent font-mono text-[12px] font-normal text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
            >
              <Maximize2 size={11} /> Preview
            </Button>
            <Button type="submit" size="sm" disabled={saving || !title.trim()} className="h-8 font-mono text-[12px] font-semibold">
              {saving ? 'Saving…' : isEdit ? 'Save' : 'Create'}
            </Button>
          </div>
        </div>

        <div className={cn(livePreview && 'grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start')}>
          <div
            className={cn(
              'min-w-0 grid gap-10 transition-[grid-template-columns] duration-200',
              livePreview
                ? navCollapsed
                  ? 'xl:grid-cols-[36px_minmax(0,1fr)] xl:gap-5'
                  : 'xl:grid-cols-[190px_minmax(0,1fr)] xl:gap-6'
                : navCollapsed
                  ? 'lg:grid-cols-[36px_minmax(0,1fr)] lg:gap-5'
                  : 'lg:grid-cols-[200px_minmax(0,1fr)]',
            )}
          >
            {/* ── Explorer ─────────────────────────────────────────────────── */}
            <HeadingExplorer
              headings={headings}
              activeSlug={activeSlug}
              onSelect={goToHeading}
              collapsed={navCollapsed}
              onCollapsedChange={handleNavCollapsedChange}
              className={cn('order-1 hidden', livePreview ? 'xl:block' : 'lg:block')}
            />

            {/* ── Page ─────────────────────────────────────────────────────── */}
            <div className="order-2 min-w-0">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untitled"
                autoFocus={!isEdit}
                className="h-auto border-none bg-transparent p-0 font-[family-name:var(--font-space-grotesk)] text-[clamp(28px,3.6vw,38px)] font-semibold leading-[1.15] tracking-[-0.03em] shadow-none placeholder:text-[var(--faint)] focus-visible:ring-0 md:text-[clamp(28px,3.6vw,38px)]"
              />

              <Textarea
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Excerpt…"
                rows={1}
                className={cn(
                  field,
                  '-ml-2 mb-6 mt-1 h-auto min-h-9 resize-none py-1.5 text-[15px] leading-relaxed text-[var(--text-muted)] md:text-[15px] bg-transparent focus-visible:bg-[var(--surface2)]',
                )}
              />

              {/* Properties */}
              <div className="-ml-2 flex flex-col gap-0.5">
                <Row icon={CircleDot} label="Status">
                  <div className="flex flex-wrap items-center gap-1.5 px-2 py-1">
                    {Object.values(BlogStatus).map((s) => {
                      const on = status === s;
                      const color =
                        s === BlogStatus.ACTIVE
                          ? '#10B981'
                          : s === BlogStatus.PRIVATE_SHARED
                            ? '#A78BFA'
                            : s === BlogStatus.INACTIVE
                              ? '#F59E0B'
                              : '#6E6E78';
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
                    {status === BlogStatus.PRIVATE_SHARED && post?.shareToken && (
                      <ShareLinkButton token={post.shareToken} label="Copy link" />
                    )}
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
                        className={cn(field, 'w-[180px] justify-start font-mono text-[13px] font-normal', !publishedAt && 'text-[var(--dim)]')}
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
                        {publishedAt ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setPublishedAt('')}
                            className="h-7 px-2 font-mono text-[11.5px] text-[var(--subtle)] hover:text-[var(--text)]"
                          >
                            Clear
                          </Button>
                        ) : (
                          <span />
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const today = new Date();
                            setPublishedAt(format(today, 'yyyy-MM-dd'));
                            setCalendarMonth(today);
                          }}
                          className="h-7 px-2 font-mono text-[11.5px] text-[var(--accent-coral)] hover:bg-[var(--accent-coral)]/10 hover:text-[var(--accent-coral)]"
                        >
                          Today
                        </Button>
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
                        className="h-9 w-14 shrink-0 rounded-md border border-border object-cover"
                      />
                    )}
                    <Input
                      value={coverImage}
                      onChange={(e) => setCoverImage(e.target.value)}
                      placeholder="Image URL"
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
                  <span className="px-2 font-mono text-[13px] text-[var(--dim)]">
                    {readTime} min · {wordCount.toLocaleString()} words
                  </span>
                </Row>
              </div>

              <Separator className="my-8" />

              {/* Body */}
              <div className="sticky top-[57px] z-10 -mx-2 mb-4 flex items-center justify-between bg-background/85 px-2 py-2.5 backdrop-blur">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--subtle)]">
                  body · markdown
                </span>
              </div>

              <div className="pb-24">
                <MarkdownEditor
                  handleRef={bodyRef}
                  onReady={notifyEditorReady}
                  onCursorChange={handleCursorChange}
                  onSaveAndExit={handleSaveAndExit}
                  value={content}
                  onChange={setContent}
                />
              </div>
            </div>
          </div>

          {/* ── Split Live Public Preview ──────────────────────────────────── */}
          {livePreview && (
            <aside className="min-w-0 overflow-hidden rounded-[18px] border border-border bg-[var(--bg)] lg:sticky lg:top-[81px] lg:flex lg:h-[calc(100vh-105px)] lg:flex-col">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-[var(--surface)] px-5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--dim)]">
                    Live public view
                  </span>
                  <StatusPill label={status} tone={statusTone} />
                </div>
                <label
                  htmlFor={followSwitchId}
                  title="Sync preview scroll with editor cursor line"
                  className="flex shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-md border border-border bg-[var(--hover-bg-subtle)] px-2 py-0.5"
                >
                  <span
                    className={cn(
                      'font-mono text-[10px] uppercase tracking-[0.08em] transition-colors',
                      followCursor ? 'text-[var(--text)]' : 'text-[var(--subtle)]',
                    )}
                  >
                    Follow cursor
                  </span>
                  <Switch
                    id={followSwitchId}
                    size="sm"
                    checked={followCursor}
                    onCheckedChange={handleFollowCursorChange}
                    className="border-border data-[state=unchecked]:bg-[var(--border-strong)] [&_[data-slot=switch-thumb]]:bg-[var(--surface)] data-[state=checked]:[&_[data-slot=switch-thumb]]:bg-[var(--accent-coral-fg)]"
                  />
                </label>
              </div>

              <div ref={previewRef} className="flex-1 overflow-y-auto px-7 py-8">
                {!publicPreviewOpen && (
                  <PostPublicContent
                    title={title}
                    publishedAt={publishedAt || post?.createdAt}
                    readTime={readTime}
                    coverImage={coverImage}
                    content={content}
                    tags={tags}
                    compact
                    trackSourceLines
                  />
                )}
              </div>
            </aside>
          )}
        </div>
      </form>

      <PostPublicPreviewDialog
        open={publicPreviewOpen}
        onOpenChange={setPublicPreviewOpen}
        title={title}
        status={status}
        publishedAt={publishedAt || post?.createdAt}
        readTime={readTime}
        coverImage={coverImage}
        content={content}
        tags={tags}
        publicHref={
          status === BlogStatus.PRIVATE_SHARED && post?.shareToken
            ? `/share/${post.shareToken}`
            : isEdit && post?.slug
              ? `/blog/${post.slug}`
              : undefined
        }
      />
    </main>
  );
}
