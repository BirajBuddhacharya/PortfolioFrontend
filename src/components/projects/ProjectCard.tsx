"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Project } from "../../types/project";

export function ProjectCard({
  p,
}: {
  p: Project;
  coverHeight?: number;
}) {
  const accent = p.coverAccent ?? p.coverColor ?? "#FF6B6B";

  return (
    <Link
      href={`/projects/${p.slug}`}
      className="flex h-full flex-col rounded-[18px] overflow-hidden border border-white/[0.08] transition-all duration-[0.35s]"
      style={{ background: "#0C0C0F", color: "inherit" }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = `${accent}55`;
        el.style.boxShadow = `0 28px 64px -32px ${accent}44`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLElement;
        el.style.borderColor = "rgba(255,255,255,0.08)";
        el.style.boxShadow = "none";
      }}
    >
      {/* Uniform 16:10 cover */}
      <div
        className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-white/[0.07]"
        style={{
          background: `linear-gradient(140deg, ${accent}18 0%, #0E0E11 70%)`,
        }}
      >
        {p.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.coverImage}
            alt={p.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 flex flex-col justify-between p-5"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          >
            <div
              className="pointer-events-none absolute -top-10 left-[18%] h-44 w-44 rounded-full blur-3xl opacity-30"
              style={{ background: accent }}
            />
            <span
              className="relative z-10 w-fit rounded-md border border-white/[0.08] bg-[#09090B]/70 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em]"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "#8A8A93",
              }}
            >
              {p.year || "project"}
            </span>
            <span
              className="relative z-10 truncate text-[22px] font-semibold tracking-[-0.03em] text-white/[0.16]"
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
              color: "#EDEDEF",
            }}
          >
            {p.title}
          </h3>
          <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden="true" />
        </div>
        {p.blurb && (
          <p
            className="my-[10px] mb-4 line-clamp-3 text-[14.5px] leading-[1.6]"
            style={{ color: "#8A8A93" }}
          >
            {p.blurb}
          </p>
        )}
        {p.tags?.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-[6px] pt-1">
            {p.tags.map((t) => (
              <span
                key={t.id}
                className="text-[11px] px-[9px] py-1 rounded-[6px] border border-white/[0.07]"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "#A1A1AA",
                  background: "rgba(255,255,255,0.05)",
                }}
              >
                {t.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
