"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CircleDot,
  Github,
  Hash,
  Images,
  Link2,
  Palette,
  Plus,
  Tags,
  Text,
  X,
} from "lucide-react";
import { Input } from "@/components/components/ui/input";
import { ColorPicker } from "@/components/components/ui/color-picker";
import { Textarea } from "@/components/components/ui/textarea";
import { MarkdownEditor } from "./MarkdownEditor";
import { Button } from "@/components/components/ui/button";
import { Separator } from "@/components/components/ui/separator";
import { cn } from "@/components/lib/utils";
import { Prose } from "../Prose";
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
  metrics: { value: string; label: string }[];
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
  const [metrics, setMetrics] = useState<{ value: string; label: string }[]>(
    project?.metrics ?? [],
  );
  const [preview, setPreview] = useState(false);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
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
        metrics: project?.metrics ?? [],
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
      if (Array.isArray(saved.metrics)) setMetrics(saved.metrics);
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
      metrics,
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
      metrics,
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

  useEffect(() => {
    if (!slugEdited) setSlug(toSlug(title));
  }, [title, slugEdited]);

  const trimmed = (s: string) => (s.trim() ? s.trim() : undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        metrics: metrics.filter((m) => m.value.trim() || m.label.trim()),
        live: trimmed(live),
        repo: trimmed(repo),
        coverImage: trimmed(coverImage),
        coverAccent,
        coverColor,
        coverHeight,
      });
      removeLocalDraft(draftKey);
    } catch {
      isSubmittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Sticky bar */}
      <div className="sticky top-0 z-20 -mx-7 mb-10 flex items-center justify-between gap-4 border-b border-border bg-background/85 px-7 py-3 backdrop-blur">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 px-2 font-mono text-[12px] text-[#6E6E78] hover:text-[#FF6B6B]"
        >
          <Link href="/studio-7f3c9a/projects">
            <ArrowLeft size={13} /> projects
          </Link>
        </Button>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[#6E6E78]">
            {isEdit ? "editing" : "draft"}
          </span>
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
        placeholder="Add a short description…"
        className={cn(field, "-ml-2 mb-6 mt-1 h-9 text-[15px] text-[#A1A1AA]")}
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
            placeholder="Intro paragraph shown above the body…"
            className={cn(
              field,
              "h-auto min-h-0 resize-y py-1.5 leading-relaxed",
            )}
          />
        </Row>

        <Row icon={BarChart3} label="Metrics" align="start">
          <div className="flex flex-col gap-1.5 px-2 py-1">
            {metrics.map((m, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  value={m.value}
                  placeholder="80%+"
                  onChange={(e) =>
                    setMetrics((p) =>
                      p.map((x, j) =>
                        j === i ? { ...x, value: e.target.value } : x,
                      ),
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                  className={cn(field, "flex-1 font-mono text-[13px]")}
                />
                <Input
                  value={m.label}
                  placeholder="model accuracy"
                  onChange={(e) =>
                    setMetrics((p) =>
                      p.map((x, j) =>
                        j === i ? { ...x, label: e.target.value } : x,
                      ),
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.preventDefault();
                  }}
                  className={cn(field, "flex-[2] text-[13px]")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setMetrics((p) => p.filter((_, j) => j !== i))}
                  className="size-7 shrink-0 text-[#6E6E78] hover:bg-destructive/10 hover:text-destructive"
                >
                  <X size={13} />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                setMetrics((m) => [...m, { value: "", label: "" }])
              }
              className="h-7 w-fit gap-1.5 px-1 font-mono text-[12px] font-normal text-[#6E6E78] hover:bg-transparent hover:text-[#FF6B6B]"
            >
              <Plus size={12} /> Add metric
            </Button>
          </div>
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
                    className="relative w-[220px] rounded border border-[#27272A] bg-[#111113] overflow-hidden group"
                  >
                    {url ? (
                      <img
                        src={url}
                        alt=""
                        className="w-full h-[120px] object-cover"
                      />
                    ) : (
                      <div className="w-full h-[120px] flex items-center justify-center text-[#6E6E78] font-mono text-[11px]">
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
                        "w-full font-mono text-[10px] rounded-none border-0 border-t border-[#27272A]",
                      )}
                      placeholder="https://..."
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
                className="h-7 w-fit gap-1.5 px-1 font-mono text-[12px] font-normal text-[#6E6E78] hover:bg-transparent hover:text-[#FF6B6B]"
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
                  className="h-[60px] w-[100px] rounded-md object-cover border border-[#27272A]"
                />
              )}
              <div className="flex flex-col gap-1 flex-1">
                <Input
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://… or upload →"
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
              <span className="ml-1 font-mono text-[11.5px] text-[#6E6E78]">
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
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6E78]">
          body · markdown
        </span>
        <div className="flex gap-1 rounded-lg border border-border p-[3px]">
          {[
            { id: false, label: "Write" },
            { id: true, label: "Preview" },
          ].map((t) => (
            <Button
              key={t.label}
              type="button"
              variant={preview === t.id ? "default" : "ghost"}
              size="sm"
              onClick={() => setPreview(t.id)}
              className={cn(
                "h-auto rounded-md px-3 py-1 font-mono text-[11px] font-normal",
                preview !== t.id && "text-[#A1A1AA] hover:bg-white/[0.05]",
              )}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="pb-24">
        {preview ? (
          <div className="min-h-[460px]">
            {content.trim() ? (
              <Prose>{content}</Prose>
            ) : (
              <span className="font-mono text-[13px] text-[#6E6E78]">
                Nothing to preview yet.
              </span>
            )}
          </div>
        ) : (
          <MarkdownEditor value={content} onChange={setContent} />
        )}
      </div>
    </form>
  );
}
