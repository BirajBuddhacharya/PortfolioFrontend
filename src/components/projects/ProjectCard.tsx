"use client";

import { ArrowUpRight } from "lucide-react";
import type { Project } from "../../types/project";
import { TransitionLink } from "../motion/MotionShell";

export function ProjectCard({
  p,
  coverHeight,
}: {
  p: Project;
  coverHeight?: number;
}) {
  const accent = p.coverAccent ?? p.coverColor ?? "#FF6B6B";
  const hasCustomHeight =
    typeof coverHeight === "number" &&
    Number.isFinite(coverHeight) &&
    coverHeight > 0;

  return (
    <article
      className={`relative group/card flex flex-col rounded-[18px] overflow-hidden border border-border transition-[border-color,box-shadow,transform] duration-300${hasCustomHeight ? "" : " h-full"}`}
      style={{ background: "var(--surface)", color: "inherit" }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = `${accent}66`;
        el.style.boxShadow = `0 28px 64px -32px ${accent}40`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "var(--border-color)";
        el.style.boxShadow = "none";
      }}
    >
      <TransitionLink
        href={`/projects/${p.slug}`}
        className="absolute inset-0 z-[1] rounded-[18px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-coral)]"
      >
        <span className="sr-only">{p.title}</span>
      </TransitionLink>

      {/* Cover with subtle hover zoom */}
      <div
        className={`relative w-full shrink-0 overflow-hidden border-b border-border${hasCustomHeight ? "" : " aspect-[16/10]"}`}
        style={{
          ...(hasCustomHeight ? { height: coverHeight } : {}),
          background: `linear-gradient(140deg, ${accent}18 0%, var(--surface2) 70%)`,
        }}
      >
        {p.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.coverImage}
            alt={p.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.05]"
          />
        ) : (
          <div
            className="absolute inset-0 flex flex-col justify-between p-5"
            style={{
              backgroundImage: "radial-gradient(var(--dot-grid) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          >
            <div
              className="pointer-events-none absolute -top-10 left-[18%] h-44 w-44 rounded-full blur-3xl opacity-30 transition-transform duration-500 group-hover/card:scale-125"
              style={{ background: accent }}
            />
            <span
              className="relative z-10 w-fit rounded-md border border-border bg-[var(--bg)]/80 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em]"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--dim)",
              }}
            >
              {p.year || "project"}
            </span>
            <span
              className="relative z-10 truncate text-[22px] font-semibold tracking-[-0.03em] text-[var(--text)]/[0.16]"
              style={{ fontFamily: "var(--font-space-grotesk), sans-serif" }}
            >
              {p.title}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-[22px] pb-[24px]">
        <div className="flex items-center justify-between gap-3">
          <h3
            className="m-0 text-[21px] font-semibold leading-tight"
            style={{
              fontFamily: "var(--font-space-grotesk), sans-serif",
              letterSpacing: "-0.02em",
              color: "var(--text)",
            }}
          >
            {p.title}
          </h3>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5"
            style={{ color: accent }}
            aria-hidden="true"
          />
        </div>
        {p.blurb && (
          <p
            className="my-[10px] mb-4 line-clamp-3 text-[14.5px] leading-[1.6]"
            style={{ color: "var(--dim)" }}
          >
            {p.blurb}
          </p>
        )}
        {p.tags?.length > 0 && (
          <div className="relative z-[2] mt-auto flex flex-wrap gap-[6px] pt-1">
            {p.tags.map((t) =>
              t.slug ? (
                <TransitionLink
                  key={t.id}
                  href={`/tags/${encodeURIComponent(t.slug)}`}
                  className="text-[11px] px-[9px] py-1 rounded-[6px] border border-border transition-colors duration-200 hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                  style={{
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    color: "var(--text-muted)",
                    background: "var(--hover-bg-subtle)",
                  }}
                >
                  {t.name}
                </TransitionLink>
              ) : (
                <span
                  key={t.id}
                  className="text-[11px] px-[9px] py-1 rounded-[6px] border border-border"
                  style={{
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    color: "var(--text-muted)",
                    background: "var(--hover-bg-subtle)",
                  }}
                >
                  {t.name}
                </span>
              ),
            )}
          </div>
        )}
      </div>
    </article>
  );
}
