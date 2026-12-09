"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CircleDot,
  Eye,
  Github,
  Hash,
  Images,
  Link2,
  Maximize2,
  Palette,
  Plus,
  Tags,
  Text,
  X,
} from "lucide-react";
import { Input } from "@/components/components/ui/input";
import { ColorPicker } from "@/components/components/ui/color-picker";
import { Textarea } from "@/components/components/ui/textarea";
import { MarkdownEditor, type MarkdownEditorHandle } from "./MarkdownEditor";
import { ProjectPublicContent, ProjectPublicPreviewDialog, StatusPill } from "./PublicPreviewModal";
import { HeadingExplorer, parseHeadings } from "./HeadingExplorer";
import { Button } from "@/components/components/ui/button";
import { Separator } from "@/components/components/ui/separator";
import { Switch } from "@/components/components/ui/switch";
import { cn } from "@/components/lib/utils";
import { TagAutocompleteInput, Row, field } from "./FormPrimitives";
import type { Project, CreateProjectPayload } from "../../types/project";
import { ProjectStatus } from "../../types/project";
import type { Tag } from "../../types/tag";
import { ImagePickerButton } from "./ImagePickerButton";
import {
  getProjectDraftKey,
  readLocalDraft,
  removeLocalDraft,
  writeLocalDraft,
} from "../../lib/draftStorage";
import { readEditorPreferences, writeEditorPreferences } from "../../lib/editorPreferences";
import { useEditorHeadingSpy } from "../../lib/useEditorHeadingSpy";
import { useFollowCursorPreview } from "../../lib/useFollowCursorPreview";

interface ProjectLocalDraft {
  title: string;
  slug: string;
  slugEdited: boolean;
  blurb: string;
  summary: string;
  content: string;
  year: string;
  status: ProjectStatus;
  tags: Tag[];
  gallery: string[];
  live: string;
  repo: string;
  coverImage: string;
  coverAccent: string;
  coverColor: string;
  coverHeight: number;
}

/* ── Form ─────────────────────────────────────────────────────────────────── */
export function ProjectForm({
  project,
  saving,
  onSave,
}: {
  project?: Project;
  saving: boolean;
  onSave: (data: CreateProjectPayload) => void | Promise<unknown>;
}) {
  const isEdit = !!project;
  const draftKey = getProjectDraftKey(project?.id);
  const followSwitchId = useId();

  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(isEdit);
  const [blurb, setBlurb] = useState(project?.blurb ?? "");
  const [summary, setSummary] = useState(project?.summary ?? "");
  const [content, setContent] = useState(project?.content ?? "");
  const [year, setYear] = useState(project?.year ?? "");
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? ProjectStatus.ACTIVE);
  const [tags, setTags] = useState<Tag[]>(project?.tags ?? []);
  const [gallery, setGallery] = useState<string[]>(project?.gallery ?? []);
  const [live, setLive] = useState(project?.live ?? "");
  const [repo, setRepo] = useState(project?.repo ?? "");
  const [coverImage, setCoverImage] = useState(project?.coverImage ?? "");
  const [coverAccent, setCoverAccent] = useState(
    project?.coverAccent ?? "#FF6B6B",
  );
  const [coverColor, setCoverColor] = useState(
    project?.coverColor ?? "#141418",
  );
  const [coverHeight, setCoverHeight] = useState(project?.coverHeight ?? 260);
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

  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const bodyRef = useRef<MarkdownEditorHandle>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const exitAfterSaveRef = useRef(false);
  const isSubmittingRef = useRef(false);

  const initialBaselineJson = useMemo(
    () =>
      JSON.stringify({
        title: project?.title ?? "",
        slug: project?.slug ?? "",
        slugEdited: isEdit,
        blurb: project?.blurb ?? "",
        summary: project?.summary ?? "",
        content: project?.content ?? "",
        year: project?.year ?? "",
        status: project?.status ?? ProjectStatus.ACTIVE,
        tags: project?.tags ?? [],
        gallery: project?.gallery ?? [],
        live: project?.live ?? "",
        repo: project?.repo ?? "",
        coverImage: project?.coverImage ?? "",
        coverAccent: project?.coverAccent ?? "#FF6B6B",
        coverColor: project?.coverColor ?? "#141418",
        coverHeight: project?.coverHeight ?? 260,
      } satisfies ProjectLocalDraft),
    // Capture initial server/empty baseline per draftKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draftKey],
  );

  // Restore draft from localStorage on mount / draftKey change
  useEffect(() => {
    const saved = readLocalDraft<Partial<ProjectLocalDraft>>(draftKey);
    if (saved) {
      if (typeof saved.title === "string") setTitle(saved.title);
      if (typeof saved.slug === "string") setSlug(saved.slug);
      if (typeof saved.slugEdited === "boolean") setSlugEdited(saved.slugEdited);
      if (typeof saved.blurb === "string") setBlurb(saved.blurb);
      if (typeof saved.summary === "string") setSummary(saved.summary);
      if (typeof saved.content === "string") setContent(saved.content);
      if (typeof saved.year === "string") setYear(saved.year);
      if (
        saved.status &&
        Object.values(ProjectStatus).includes(saved.status)
      ) {
        setStatus(saved.status);
      }
      if (Array.isArray(saved.tags)) setTags(saved.tags);
      if (Array.isArray(saved.gallery)) setGallery(saved.gallery);
      if (typeof saved.live === "string") setLive(saved.live);
      if (typeof saved.repo === "string") setRepo(saved.repo);
      if (typeof saved.coverImage === "string") setCoverImage(saved.coverImage);
      if (typeof saved.coverAccent === "string") setCoverAccent(saved.coverAccent);
      if (typeof saved.coverColor === "string") setCoverColor(saved.coverColor);
      if (typeof saved.coverHeight === "number" && Number.isFinite(saved.coverHeight)) {
        setCoverHeight(saved.coverHeight);
      }
    }
    setHydratedKey(draftKey);
  }, [draftKey]);

  const currentLocalDraft = useMemo<ProjectLocalDraft>(
    () => ({
      title,
      slug,
      slugEdited,
      blurb,
      summary,
      content,
      year,
      status,
      tags,
      gallery,
      live,
      repo,
      coverImage,
      coverAccent,
      coverColor,
      coverHeight,
    }),
    [
      title,
      slug,
      slugEdited,
      blurb,
      summary,
      content,
      year,
      status,
      tags,
      gallery,
      live,
      repo,
      coverImage,
      coverAccent,
      coverColor,
      coverHeight,
    ],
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

  useEffect(() => {
    if (!slugEdited) setSlug(toSlug(title));
  }, [title, slugEdited]);

  const trimmed = (s: string) => (s.trim() ? s.trim() : undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const shouldExit = exitAfterSaveRef.current;
    exitAfterSaveRef.current = false;
    isSubmittingRef.current = true;
    try {
      await onSave({
        title: title.trim(),
        slug: slug.trim(),
        blurb: trimmed(blurb),
        summary: trimmed(summary),
        content: trimmed(content),
        year: trimmed(year),
        status,
        tagIds: tags.map((t) => t.id),
        gallery,
        live: trimmed(live),
        repo: trimmed(repo),
        coverImage: trimmed(coverImage),
        coverAccent,
        coverColor,
        coverHeight,
      });
      removeLocalDraft(draftKey);
      if (shouldExit) {
        router.push("/studio-7f3c9a/projects");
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

  return (
    <main
      className={cn(
        "mx-auto px-7 transition-[max-width] duration-200",
        livePreview ? "max-w-[1760px] pb-6" : "max-w-[1080px] pb-12",
      )}
    >
      <form ref={formRef} onSubmit={handleSubmit}>
        {/* Sticky bar */}
        <div className={cn(
          "sticky top-0 z-20 -mx-7 flex flex-wrap items-center justify-between gap-4 border-b border-border bg-background/85 px-7 py-3 backdrop-blur",
          livePreview ? "mb-6" : "mb-10",
        )}>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2 font-mono text-[12px] text-[var(--subtle)] hover:text-[var(--accent-coral)]"
          >
            <Link href="/studio-7f3c9a/projects">
              <ArrowLeft size={13} /> projects
            </Link>
          </Button>

          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden font-mono text-[11px] text-[var(--subtle)] sm:inline">
              {isEdit ? "editing" : "draft"}
            </span>
            <button
              type="button"
              role="checkbox"
              aria-checked={livePreview}
              aria-label="Live preview"
              title={livePreview ? "Hide live preview" : "Show live preview"}
              onClick={() => handleLivePreviewChange(!livePreview)}
              className={cn(
                "inline-flex size-8 cursor-pointer items-center justify-center rounded-md border transition-colors",
                livePreview
                  ? "border-primary/45 bg-primary/10 text-primary hover:border-primary/65 hover:bg-primary/15"
                  : "border-border bg-transparent text-[var(--dim)] hover:border-[var(--border-strong)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]",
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
            <Button
              type="submit"
              size="sm"
              disabled={saving || !title.trim()}
              className="h-8 font-mono text-[12px] font-semibold"
            >
              {saving ? "Saving…" : isEdit ? "Save" : "Create"}
            </Button>
          </div>
        </div>

        <div className={cn(livePreview && "grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start")}>
          <div
            className={cn(
              "min-w-0 grid gap-10 transition-[grid-template-columns] duration-200",
              livePreview
                ? navCollapsed
                  ? "xl:grid-cols-[36px_minmax(0,1fr)] xl:gap-5"
                  : "xl:grid-cols-[190px_minmax(0,1fr)] xl:gap-6"
                : navCollapsed
                  ? "lg:grid-cols-[36px_minmax(0,1fr)] lg:gap-5"
                  : "lg:grid-cols-[200px_minmax(0,1fr)]",
            )}
          >
            {/* ── Explorer ─────────────────────────────────────────────────── */}
            <HeadingExplorer
              headings={headings}
              activeSlug={activeSlug}
              onSelect={goToHeading}
              collapsed={navCollapsed}
              onCollapsedChange={handleNavCollapsedChange}
              className={cn("order-1 hidden", livePreview ? "xl:block" : "lg:block")}
            />

            {/* ── Page ─────────────────────────────────────────────────────── */}
            <div className="order-2 min-w-0">
              {/* Title */}
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Untitled"
                autoFocus={!isEdit}
                className="h-auto border-none bg-transparent p-0 font-[family-name:var(--font-space-grotesk)] text-[clamp(30px,4vw,40px)] font-semibold leading-[1.15] tracking-[-0.03em] shadow-none placeholder:text-[#313139] focus-visible:ring-0 md:text-[clamp(30px,4vw,40px)]"
              />

              {/* Blurb */}
              <Input
                value={blurb}
                onChange={(e) => setBlurb(e.target.value)}
                placeholder="Short description…"
                className={cn(field, "-ml-2 mb-6 mt-1 h-9 text-[15px] text-[var(--text-muted)]")}
              />

              {/* ── Properties ─────────────────────────────────────────────────── */}
              <div className="-ml-2 flex flex-col gap-0.5">
                <Row icon={Calendar} label="Year">
                  <Input
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="Empty"
                    className={field}
                  />
                </Row>

                <Row icon={Tags} label="Tags">
                  <TagAutocompleteInput values={tags} onChange={setTags} />
                </Row>

                <Row icon={CircleDot} label="Status">
                  <div className="flex gap-1.5 px-2 py-1">
                    {([ProjectStatus.ACTIVE, ProjectStatus.ARCHIVED] as const).map((s) => {
                      const on = status === s;
                      const color = s === ProjectStatus.ACTIVE ? "#10B981" : "#6E6E78";
                      return (
                        <Button
                          key={s}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setStatus(s)}
                          className="h-auto rounded-full px-[10px] py-[3px] font-mono text-[11.5px] font-normal"
                          style={{
                            color: on ? color : "#6E6E78",
                            background: on ? `${color}18` : "transparent",
                            borderColor: on ? `${color}45` : "rgba(255,255,255,0.07)",
                          }}
                        >
                          {s}
                        </Button>
                      );
                    })}
                  </div>
                </Row>

                <Row icon={Hash} label="Slug">
                  <Input
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value);
                      setSlugEdited(true);
                    }}
                    placeholder="auto-generated"
                    className={cn(field, "font-mono text-[13px]")}
                  />
                </Row>

                <Row icon={Link2} label="Live URL">
                  <Input
                    value={live}
                    onChange={(e) => setLive(e.target.value)}
                    placeholder="Empty"
                    className={field}
                  />
                </Row>

                <Row icon={Github} label="Repo URL">
                  <Input
                    value={repo}
                    onChange={(e) => setRepo(e.target.value)}
                    placeholder="Empty"
                    className={field}
                  />
                </Row>

                <Row icon={Text} label="Summary" align="start">
                  <Textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Short summary…"
                    className={cn(
                      field,
                      "h-auto min-h-0 resize-y py-1.5 leading-relaxed",
                    )}
                  />
                </Row>

                <Row icon={Images} label="Gallery" align="start">
                  <div className="flex flex-col gap-2 px-2 py-1 w-full">
                    {gallery.length > 0 && (
                      <div
                        className="grid gap-2"
                        style={{ gridTemplateColumns: "repeat(auto-fill, 220px)" }}
                      >
                        {gallery.map((url, i) => (
                          <div
                            key={i}
                            className="relative w-[220px] rounded border border-border bg-[var(--surface2)] overflow-hidden group"
                          >
                            {url ? (
                              <img
                                src={url}
                                alt=""
                                className="w-full h-[120px] object-cover"
                              />
                            ) : (
                              <div className="w-full h-[120px] flex items-center justify-center text-[var(--subtle)] font-mono text-[11px]">
                                no image
                              </div>
                            )}
                            <Input
                              value={url}
                              onChange={(e) =>
                                setGallery((g) =>
                                  g.map((v, j) => (j === i ? e.target.value : v)),
                                )
                              }
                              className={cn(
                                field,
                                "w-full font-mono text-[10px] rounded-none border-0 border-t border-border",
                              )}
                              placeholder="Image URL"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setGallery((g) => g.filter((_, j) => j !== i))
                              }
                              className="absolute top-1 right-1 size-6 opacity-0 group-hover:opacity-100 bg-black/60 text-[#6E6E78] hover:bg-destructive/80 hover:text-white transition-opacity"
                            >
                              <X size={12} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setGallery((g) => [...g, ""])}
                        className="h-7 w-fit gap-1.5 px-1 font-mono text-[12px] font-normal text-[var(--subtle)] hover:bg-transparent hover:text-[var(--accent-coral)]"
                      >
                        <Plus size={12} /> Add URL
                      </Button>
                      <ImagePickerButton
                        onUploaded={(url) => setGallery((g) => [...g, url])}
                      />
                    </div>
                  </div>
                </Row>

                <Row icon={Palette} label="Cover" align="start">
                  <div className="flex flex-col gap-2 px-2 py-1 w-full">
                    <div className="flex items-center gap-2">
                      {coverImage && (
                        <img
                          src={coverImage}
                          alt=""
                          className="h-[60px] w-[100px] rounded-md object-cover border border-border"
                        />
                      )}
                      <div className="flex flex-col gap-1 flex-1">
                        <Input
                          value={coverImage}
                          onChange={(e) => setCoverImage(e.target.value)}
                          placeholder="Image URL"
                          className={cn(field, "font-mono text-[12px]")}
                        />
                        <ImagePickerButton onUploaded={(url) => setCoverImage(url)} />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {[
                        { v: coverAccent, set: setCoverAccent, label: "Accent" },
                        { v: coverColor, set: setCoverColor, label: "Background" },
                      ].map((c) => (
                        <ColorPicker
                          key={c.label}
                          value={c.v}
                          label={c.label}
                          onChange={c.set}
                        />
                      ))}
                      <span className="ml-1 font-mono text-[11.5px] text-[var(--subtle)]">
                        h
                      </span>
                      <Input
                        type="number"
                        value={coverHeight}
                        onChange={(e) => setCoverHeight(Number(e.target.value))}
                        className={cn(field, "w-[72px] font-mono text-[12.5px]")}
                      />
                    </div>
                  </div>
                </Row>
              </div>

              <Separator className="my-8" />

              {/* ── Body ───────────────────────────────────────────────────────── */}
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
                  <StatusPill
                    label={status}
                    tone={status === ProjectStatus.ACTIVE ? "active" : "muted"}
                  />
                </div>
                <label
                  htmlFor={followSwitchId}
                  title="Sync preview scroll with editor cursor line"
                  className="flex shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-md border border-border bg-[var(--hover-bg-subtle)] px-2 py-0.5"
                >
                  <span
                    className={cn(
                      "font-mono text-[10px] uppercase tracking-[0.08em] transition-colors",
                      followCursor ? "text-[var(--text)]" : "text-[var(--subtle)]",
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
                    compact
                    trackSourceLines
                  />
                )}
              </div>
            </aside>
          )}
        </div>
      </form>

      <ProjectPublicPreviewDialog
        open={publicPreviewOpen}
        onOpenChange={setPublicPreviewOpen}
        title={title}
        status={status}
        year={year}
        summary={summary}
        live={live}
        repo={repo}
        coverImage={coverImage}
        content={content}
        tags={tags}
        gallery={gallery}
        publicHref={isEdit && project?.slug ? `/projects/${project.slug}` : undefined}
      />
    </main>
  );
}
