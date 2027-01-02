"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "lucide-react";
import type { Project } from "../../../types/project";
import { ProjectCard } from "../../projects/ProjectCard";
import { SquiggleLink } from "../../motion/primitives";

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
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const mobileBarRef = useRef<HTMLDivElement>(null);
  const mobileIndexRef = useRef<HTMLSpanElement>(null);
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

      mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
        const scroller = scrollerRef.current;
        const mobileBar = mobileBarRef.current;
        const mobileIndex = mobileIndexRef.current;
        const cards = Array.from(track.children) as HTMLElement[];

        if (cards.length > 0) {
          const alreadyVisible = track.getBoundingClientRect().top < window.innerHeight * 0.94;
          gsap.fromTo(
            cards,
            { y: 22, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.55,
              stagger: 0.08,
              ease: "power3.out",
              clearProps: "transform,opacity",
              ...(alreadyVisible
                ? {}
                : {
                    scrollTrigger: {
                      trigger: track,
                      start: "top 90%",
                      once: true,
                      fastScrollEnd: true,
                    },
                  }),
            },
          );
        }

        if (!scroller) return;

        const baseProgress = 1 / projects.length;
        const syncCarouselProgress = () => {
          const maxScroll = scroller.scrollWidth - scroller.clientWidth;
          const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scroller.scrollLeft / maxScroll)) : 1;
          if (mobileBar) {
            const scale = baseProgress + ratio * (1 - baseProgress);
            mobileBar.style.transform = `scaleX(${scale})`;
          }
          if (mobileIndex) {
            const idx = Math.min(
              projects.length - 1,
              Math.round(ratio * Math.max(0, projects.length - 1)),
            );
            mobileIndex.textContent = String(idx + 1).padStart(2, "0");
          }
        };

        syncCarouselProgress();
        scroller.addEventListener("scroll", syncCarouselProgress, { passive: true });
        window.addEventListener("resize", syncCarouselProgress, { passive: true });

        return () => {
          scroller.removeEventListener("scroll", syncCarouselProgress);
          window.removeEventListener("resize", syncCarouselProgress);
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [projects.length] },
  );

  if (projects.length === 0) return null;

  return (
    <section
      ref={sectionRef}
      className="relative pt-[92px] sm:pt-[120px]"
    >
      <div
        ref={pinRef}
        className="w-full md:min-h-screen md:flex md:flex-col md:justify-center md:pt-20 md:pb-10 overflow-x-clip"
      >
        {/* Header row */}
        <div className="max-w-[1180px] w-full mx-auto px-6 sm:px-7 mb-6 flex items-end justify-between gap-6 flex-wrap">
          <div>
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
        <div
          ref={scrollerRef}
          className="w-full overflow-x-auto md:overflow-x-clip md:overflow-y-visible py-4 md:py-6 snap-x snap-mandatory md:snap-none scroll-px-6 sm:scroll-px-7 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div
            ref={trackRef}
            className="group/track flex gap-5 sm:gap-7 w-max px-6 sm:px-7 md:pl-[max(28px,calc((100vw-1180px)/2+28px))] md:pr-16 will-change-transform"
          >
            {projects.map((p, i) => (
              <div
                key={p.id}
                className="flex flex-col w-[84vw] sm:w-[390px] lg:w-[415px] xl:w-[435px] shrink-0 snap-start transition-[opacity,transform] duration-250 group-hover/track:opacity-55 hover:!opacity-100 hover:-translate-y-1.5"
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
                {/* [&>article]:flex-1 stretches ProjectCard when coverHeight disables its h-full */}
                <div className="flex-1 flex flex-col min-h-[540px] sm:min-h-[560px] [&>article]:flex-1">
                  <ProjectCard p={p} coverHeight={320} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile native swipe progress indicator */}
        {projects.length > 1 && (
          <div className="flex md:hidden items-center gap-3 px-6 sm:px-7 mt-2">
            <span
              ref={mobileIndexRef}
              className="text-[11.5px] tabular-nums"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--text)",
              }}
            >
              01
            </span>
            <div
              className="h-[2px] flex-1 max-w-[120px] overflow-hidden rounded-full"
              style={{ background: "var(--border-strong)" }}
            >
              <div
                ref={mobileBarRef}
                className="h-full w-full origin-left will-change-transform motion-reduce:!scale-x-100"
                style={{
                  background: "var(--accent-coral)",
                  transform: `scaleX(${1 / projects.length})`,
                }}
              />
            </div>
            <span
              className="text-[11.5px] tabular-nums"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--subtle)",
              }}
            >
              {String(projects.length).padStart(2, "0")}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
