"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import type { Project } from "../../../types/project";
import { ProjectCard } from "../../projects/ProjectCard";
import { ScrambleText, SquiggleLink } from "../../motion/primitives";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function FeaturedProjectsSection({
  projects,
  total,
}: {
  projects: Project[];
  total: number;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useGSAP(
    () => {
      const pin = pinRef.current;
      const track = trackRef.current;
      const bar = barRef.current;
      if (!pin || !track || projects.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const getScrollDistance = () =>
          Math.max(0, track.scrollWidth - track.parentElement!.clientWidth);

        gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: "none",
          scrollTrigger: {
            trigger: pin,
            pin: true,
            scrub: 0.9,
            start: "top top",
            end: () => `+=${Math.max(420, getScrollDistance())}`,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (bar) {
                bar.style.transform = `scaleX(${self.progress})`;
              }
              const idx = Math.min(
                projects.length - 1,
                Math.floor(self.progress * projects.length),
              );
              setActiveIndex(idx);
            },
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [projects.length] },
  );

  if (projects.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      data-tone="ink"
      className="relative pt-[92px] sm:pt-[120px]"
    >
      <div
        ref={pinRef}
        className="w-full md:min-h-screen md:flex md:flex-col md:justify-center md:pt-24 md:pb-12 overflow-x-clip"
      >
        {/* Header row */}
        <div className="max-w-[1180px] w-full mx-auto px-6 sm:px-7 mb-6 sm:mb-8 flex items-end justify-between gap-6 flex-wrap">
          <div>
            <div
              className="text-[12px] uppercase tracking-[0.14em] mb-3"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--accent-coral)",
              }}
            >
              <ScrambleText text="01 / selected work" />
            </div>
            <h2
              className="m-0"
              style={{
                fontFamily: "var(--font-space-grotesk), sans-serif",
                fontSize: "clamp(32px, 5vw, 56px)",
                lineHeight: 1.02,
                letterSpacing: "-0.04em",
                fontWeight: 600,
                color: "var(--text)",
              }}
            >
              Things I&apos;ve shipped
            </h2>
          </div>

          <div className="flex items-center gap-6">
            {/* Desktop live scroll progress & index */}
            <div className="hidden md:flex items-center gap-3">
              <span
                className="text-[12px] tabular-nums"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--text)",
                }}
              >
                {String(activeIndex + 1).padStart(2, "0")}
              </span>
              <div
                className="h-[2px] w-24 overflow-hidden rounded-full"
                style={{ background: "var(--border-strong)" }}
              >
                <div
                  ref={barRef}
                  className="h-full w-full origin-left will-change-transform"
                  style={{
                    background: "var(--accent-coral)",
                    transform: "scaleX(0)",
                  }}
                />
              </div>
              <span
                className="text-[12px] tabular-nums"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--subtle)",
                }}
              >
                {String(projects.length).padStart(2, "0")}
              </span>
            </div>

            <SquiggleLink
              href="/projects"
              className="text-[13px]"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--accent-coral)",
              }}
            >
              <span>all {total} projects</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </SquiggleLink>
          </div>
        </div>

        {/* Horizontal track — scroll-pinned on md+, native snap carousel on mobile */}
        <div className="w-full overflow-x-auto md:overflow-x-clip md:overflow-y-visible py-4 md:py-6 snap-x snap-mandatory md:snap-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div
            ref={trackRef}
            className="group/track flex gap-5 sm:gap-7 w-max px-6 sm:px-7 md:pl-[max(28px,calc((100vw-1180px)/2+28px))] md:pr-16 will-change-transform"
          >
            {projects.map((p, i) => (
              <div
                key={p.id}
                className="flex flex-col w-[82vw] sm:w-[370px] lg:w-[390px] shrink-0 snap-start transition-[opacity,transform] duration-250 group-hover/track:opacity-55 hover:!opacity-100 hover:-translate-y-1.5"
              >
                <div
                  className="text-[11px] mb-2.5 tabular-nums tracking-[0.08em]"
                  style={{
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    color: "var(--subtle)",
                  }}
                >
                  {String(i + 1).padStart(2, "0")} {p.year ? `/ ${p.year}` : ""}
                </div>
                <div className="flex-1">
                  <ProjectCard p={p} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
