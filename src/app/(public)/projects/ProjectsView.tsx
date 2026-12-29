"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Project } from "../../../types/project";
import { ProjectCard } from "../../../components/projects/ProjectCard";
import { useTags } from "../../../services/tagsService";
import { usePublicProjectsByTag } from "../../../services/projectsService";
import { Skeleton } from "@/components/components/ui/skeleton";
import { TagsOrderByEnum } from "src/services/common/enum/TagsOrderByEnum";

const MAX_TAGS_LENGTH = 8;

function ProjectCardItem({ p, index }: { p: Project; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        duration: 0.45,
        delay: index * 0.05,
        ease: [0.2, 0.8, 0.2, 1],
      }}
      className="mb-5 break-inside-avoid"
    >
      <ProjectCard p={p} coverHeight={p.coverHeight} />
    </motion.div>
  );
}

export function ProjectsView({
  projects: initialProjects,
}: {
  projects: Project[];
}) {
  const [activeTagId, setActiveTagId] = useState<string | null>(null);

  const { data: tags = [], isLoading } = useTags({
    orderBy: TagsOrderByEnum.PROJECT,
  });
  const { data: filteredProjects, isFetching } =
    usePublicProjectsByTag(activeTagId);

  const visible: Project[] = activeTagId
    ? (filteredProjects ?? [])
    : initialProjects;

  return (
    <div
      style={{ background: "var(--bg)", color: "var(--text)", minHeight: "100vh" }}
    >
      <main className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-7 pt-[120px] sm:pt-[160px]">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div
            className="text-[12px] uppercase tracking-[0.14em] mb-4"
            style={{
              fontFamily: "var(--font-jetbrains-mono), monospace",
              color: "var(--accent-coral)",
            }}
          >
            projects
          </div>
          <h1
            className="mb-5"
            style={{
              fontFamily: "var(--font-space-grotesk), sans-serif",
              fontSize: "clamp(38px, 6.4vw, 78px)",
              lineHeight: 1,
              letterSpacing: "-0.04em",
              fontWeight: 600,
              color: "var(--text)",
              margin: "0 0 20px",
            }}
          >
            Work, in detail<span style={{ color: "var(--accent-coral)" }}>.</span>
          </h1>
        </motion.div>

        {initialProjects.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="py-32 flex flex-col items-center gap-5"
          >
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <rect
                x="4"
                y="28"
                width="24"
                height="24"
                rx="4"
                stroke="var(--border-color)"
                strokeWidth="1.5"
              />
              <rect
                x="32"
                y="16"
                width="20"
                height="36"
                rx="4"
                stroke="var(--border-color)"
                strokeWidth="1.5"
              />
              <rect
                x="18"
                y="8"
                width="16"
                height="16"
                rx="3"
                stroke="var(--border-color)"
                strokeWidth="1.5"
              />
              <circle
                cx="44"
                cy="44"
                r="10"
                fill="var(--surface)"
                stroke="rgba(255,107,107,0.3)"
                strokeWidth="1.5"
              />
              <path
                d="M41 44h6M44 41v6"
                stroke="var(--accent-coral)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <div className="text-center">
              <div
                className="text-[15px] font-medium mb-2"
                style={{
                  fontFamily: "var(--font-space-grotesk), sans-serif",
                  color: "var(--text)",
                }}
              >
                No projects yet
              </div>
              <div
                className="text-[13px]"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--subtle)",
                }}
              >
                New projects will appear here.
              </div>
            </div>
          </motion.div>
        )}

        {/* Tag filters */}
        {isLoading ? (
          <div className="flex gap-2 flex-wrap mb-[40px]">
            {Array.from({ length: MAX_TAGS_LENGTH }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-[38px] rounded-full"
                style={{ width: `${60 + i * 14}px` }}
              />
            ))}
          </div>
        ) : (
          initialProjects.length > 0 &&
          tags.length > 0 && (
            <div className="flex gap-2 flex-wrap mb-[40px]">
              {[
                { id: null, label: "All" },
                ...tags
                  .slice(0, MAX_TAGS_LENGTH)
                  .map((t) => ({ id: t.id, label: t.name })),
              ].map((f) => {
                const isActive = activeTagId === f.id;
                return (
                  <button
                    key={f.id ?? "all"}
                    onClick={() => setActiveTagId(f.id)}
                    aria-pressed={isActive}
                    className="px-4 py-[9px] rounded-full text-[12.5px] border transition-all duration-200 cursor-pointer"
                    style={{
                      fontFamily: "var(--font-jetbrains-mono), monospace",
                      background: isActive
                        ? "rgba(255,107,107,0.12)"
                        : "transparent",
                      borderColor: isActive
                        ? "rgba(255,107,107,0.5)"
                        : "var(--border-color)",
                      color: isActive ? "var(--accent-coral)" : "var(--subtle)",
                      transform: isActive ? "scale(1.02)" : "scale(1)",
                      opacity: isFetching && f.id === activeTagId ? 0.6 : 1,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          )
        )}

        {/* Masonry columns */}
        {initialProjects.length > 0 && (
          <div className="columns-1 gap-5 pb-10 sm:columns-2 lg:columns-3">
            <AnimatePresence>
              {visible.map((p, i) => (
                <ProjectCardItem key={p.id} p={p} index={i} />
              ))}
            </AnimatePresence>
          </div>
        )}

        {initialProjects.length > 0 && visible.length === 0 && !isFetching && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-24 text-center"
          >
            <div
              className="text-[13px]"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--subtle)",
              }}
            >
              no projects with this tag yet
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
