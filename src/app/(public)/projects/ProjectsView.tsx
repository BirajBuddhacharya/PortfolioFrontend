"use client";

import { useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import type { Project } from "../../../types/project";
import { ProjectCard } from "../../../components/projects/ProjectCard";
import { useTags } from "../../../services/tagsService";
import { usePublicProjectsByTag } from "../../../services/projectsService";
import { Skeleton } from "@/components/components/ui/skeleton";
import { TagsOrderByEnum } from "src/services/common/enum/TagsOrderByEnum";
import { MaskRise, ScrambleText } from "../../../components/motion/primitives";

const MAX_TAGS_LENGTH = 8;

export function ProjectsView({
  projects: initialProjects,
}: {
  projects: Project[];
}) {
  const [activeTagId, setActiveTagId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { data: tags = [], isLoading } = useTags({
    orderBy: TagsOrderByEnum.PROJECT,
  });
  const { data: filteredProjects, isFetching } =
    usePublicProjectsByTag(activeTagId);

  const visible: Project[] = activeTagId
    ? (filteredProjects ?? [])
    : initialProjects;

  return (
    <div style={{ color: "var(--text)", minHeight: "100vh" }}>
      <main className="relative z-10 max-w-[1180px] mx-auto px-4 sm:px-7 pt-[130px] sm:pt-[165px]">
        <section data-tone="ink">
          <div className="flex items-end justify-between gap-6 flex-wrap mb-10">
            <div>
              <div
                className="text-[12px] uppercase tracking-[0.14em] mb-4"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--accent-coral)",
                }}
              >
                <ScrambleText text="projects" />
              </div>
              <h1
                style={{
                  fontFamily: "var(--font-space-grotesk), sans-serif",
                  fontSize: "clamp(40px, 6.8vw, 84px)",
                  lineHeight: 0.98,
                  letterSpacing: "-0.045em",
                  fontWeight: 600,
                  color: "var(--text)",
                  margin: 0,
                }}
              >
                <MaskRise delay={0.05} duration={0.72}>
                  Work, in detail<span style={{ color: "var(--accent-coral)" }}>.</span>
                </MaskRise>
              </h1>
            </div>
            <div
              className="text-[12.5px] tabular-nums"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--subtle)",
              }}
            >
              {String(visible.length).padStart(2, "0")} shipped
            </div>
          </div>

          {initialProjects.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="py-32 flex flex-col items-center gap-5"
            >
              <div
                className="text-[15px] font-medium"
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
            </motion.div>
          )}

          {/* Filter pills with shared layoutId highlight */}
          {isLoading ? (
            <div className="flex gap-2 flex-wrap mb-10">
              {Array.from({ length: MAX_TAGS_LENGTH }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-[40px] rounded-full"
                  style={{ width: `${64 + i * 12}px` }}
                />
              ))}
            </div>
          ) : (
            initialProjects.length > 0 &&
            tags.length > 0 && (
              <div
                className="flex gap-1.5 flex-wrap mb-12 pb-5 border-b border-border"
                role="tablist"
                aria-label="Filter projects by tag"
              >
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
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveTagId(f.id);
                        setHoveredId(null);
                      }}
                      className="relative min-h-[40px] px-4 py-2 rounded-full text-[12.5px] transition-colors duration-150 cursor-pointer"
                      style={{
                        fontFamily: "var(--font-jetbrains-mono), monospace",
                        color: isActive ? "var(--accent-coral)" : "var(--dim)",
                        opacity: isFetching && isActive ? 0.65 : 1,
                      }}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="projects-filter-pill"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                          className="absolute inset-0 rounded-full border -z-10"
                          style={{
                            background: "rgba(255,107,107,0.12)",
                            borderColor: "rgba(255,107,107,0.48)",
                          }}
                          aria-hidden="true"
                        />
                      )}
                      {f.label}
                    </button>
                  );
                })}
              </div>
            )
          )}

          {/* Masonry grid with staggered bottom-to-top wipe and hover sibling dimming */}
          {initialProjects.length > 0 && (
            <div
              className="columns-1 gap-6 pb-12 sm:columns-2 lg:columns-3"
              onMouseLeave={() => setHoveredId(null)}
            >
              <AnimatePresence mode="popLayout">
                {visible.map((p, i) => {
                  const isHovered = hoveredId === p.id;
                  const isDimmed = hoveredId !== null && !isHovered;

                  return (
                    <motion.div
                      key={p.id}
                      layout
                      initial={
                        prefersReducedMotion
                          ? false
                          : {
                              clipPath: "inset(100% 0% 0% 0% round 18px)",
                              y: 28,
                            }
                      }
                      animate={
                        prefersReducedMotion
                          ? { clipPath: "none", y: 0 }
                          : {
                              clipPath: "inset(0% 0% 0% 0% round 18px)",
                              y: 0,
                              transitionEnd: { clipPath: "none" },
                            }
                      }
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, scale: 0.96 }
                      }
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : {
                              duration: 0.62,
                              delay: Math.min(i * 0.07, 0.42),
                              ease: [0.22, 1, 0.36, 1],
                            }
                      }
                      className="mb-6 break-inside-avoid"
                      onMouseEnter={() => setHoveredId(p.id)}
                      onMouseLeave={() =>
                        setHoveredId((cur) => (cur === p.id ? null : cur))
                      }
                    >
                      <div
                        className="transition-[opacity,transform] duration-300 ease-out will-change-[opacity,transform]"
                        style={{
                          opacity: isDimmed ? 0.38 : 1,
                          transform: prefersReducedMotion
                            ? undefined
                            : isHovered
                              ? "translateY(-4px)"
                              : isDimmed
                                ? "scale(0.985)"
                                : "none",
                        }}
                      >
                        <ProjectCard p={p} coverHeight={p.coverHeight} />
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}

          {initialProjects.length > 0 && visible.length === 0 && !isFetching && (
            <div className="py-24 text-center">
              <div
                className="text-[13px]"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--subtle)",
                }}
              >
                no projects with this tag yet
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
