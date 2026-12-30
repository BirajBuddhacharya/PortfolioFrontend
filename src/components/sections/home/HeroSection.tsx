"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { TransitionLink } from "../../motion/MotionShell";
import { MaskRise, RotatingWord, WordStagger } from "../../motion/primitives";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const ROLES = [
  "ML Engineer",
  "Full-stack Developer",
  "RAG Systems Builder",
  "Product Engineer",
];

export function HeroSection({ heroDescription }: { heroDescription?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.05 });
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (prefersReducedMotion || !isInView) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [isInView, prefersReducedMotion]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const wrap = videoWrapRef.current;
      const content = contentRef.current;
      if (!section || !wrap || !content) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to(wrap, {
          yPercent: 14,
          scale: 1.06,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
        gsap.to(content, {
          y: -40,
          opacity: 0.72,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  const description =
    heroDescription ||
    "I build RAG chatbots, recommendation engines, analytics systems, and the interfaces that make them usable.";

  return (
    <section
      ref={sectionRef}
      data-tone="base"
      className="relative overflow-hidden"
      style={{
        minHeight: "94vh",
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      {/* Looping video with scroll-scrubbed parallax */}
      <div
        ref={videoWrapRef}
        aria-hidden="true"
        className="hero-video-mask absolute top-0 right-0 w-full md:w-[74%] h-[78%] md:h-[88%] will-change-transform"
      >
        <video
          ref={videoRef}
          autoPlay={!prefersReducedMotion}
          muted
          loop
          playsInline
          preload="metadata"
          poster="/hero-poster.webp"
          className="hero-video-el h-full w-full object-cover object-[56%_22%] md:object-[68%_18%]"
          style={{
            transform: "translate(4%, -6%) scale(1.1)",
            transformOrigin: "top right",
          }}
        >
          <source src="/hero.mp4" type="video/mp4" />
          <source src="/hero.webm" type="video/webm" />
        </video>
      </div>

      {/* Contrast scrims */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 hidden md:block md:w-[64%] lg:w-[56%]"
        style={{
          background:
            "linear-gradient(to right, var(--hero-scrim-solid) 0%, var(--hero-scrim-82) 38%, var(--hero-scrim-34) 72%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[48%] md:h-[44%] lg:h-[40%]"
        style={{
          background:
            "linear-gradient(to top, var(--hero-scrim-solid) 0%, var(--hero-scrim-86) 44%, var(--hero-scrim-28) 76%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[120px] md:h-[140px]"
        style={{
          background: "linear-gradient(to bottom, var(--hero-scrim-60), transparent)",
        }}
      />

      <div
        ref={contentRef}
        className="relative z-10 w-full max-w-[1180px] mx-auto px-6 sm:px-7 pt-[160px] pb-[76px] sm:pb-[88px] will-change-transform"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2.5 text-[11.5px] sm:text-[12px] uppercase tracking-[0.16em] mb-5"
          style={{
            fontFamily: "var(--font-jetbrains-mono), monospace",
            color: "var(--accent-coral)",
          }}
        >
          <RotatingWord words={ROLES} />
        </motion.div>

        <h1
          className="mb-[28px] max-w-[15ch]"
          style={{
            fontFamily: "var(--font-space-grotesk), sans-serif",
            fontSize: "clamp(48px, 8.8vw, 122px)",
            lineHeight: 0.92,
            letterSpacing: "-0.048em",
            fontWeight: 600,
            color: "var(--text)",
            margin: "0 0 28px",
          }}
        >
          <MaskRise delay={0.05} duration={0.72}>
            Biraj
          </MaskRise>
          <MaskRise delay={0.14} duration={0.78}>
            Buddhacharya<span style={{ color: "var(--accent-coral)" }}>.</span>
          </MaskRise>
        </h1>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="grid gap-[34px] sm:gap-[44px] items-end border-t border-border pt-[28px]"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          }}
        >
          <p
            className="m-0 text-[16.5px] sm:text-[17.5px] leading-[1.65] max-w-[48ch]"
            style={{ color: "var(--text-muted)", textWrap: "pretty" } as React.CSSProperties}
          >
            <WordStagger text={description} delay={0.3} stagger={0.024} />
          </p>

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex gap-3 flex-wrap">
              <TransitionLink
                href="/projects"
                className="inline-flex min-h-[44px] items-center gap-1.5 px-6 py-[13px] rounded-[12px] text-[13px] font-semibold bg-[var(--accent-coral)] hover:bg-[var(--accent-coral-hover)] text-[var(--accent-coral-fg)] transition-[background-color,transform] duration-150 active:scale-[0.97]"
                style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
              >
                <span>View projects</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </TransitionLink>
              <TransitionLink
                href="/resume"
                className="inline-flex min-h-[44px] items-center px-6 py-[13px] rounded-[12px] text-[13px] font-medium border border-[var(--border-strong)] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-[border-color,color,transform] duration-150 active:scale-[0.97]"
                style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
              >
                Résumé
              </TransitionLink>
            </div>

            <span
              aria-hidden="true"
              className="hidden lg:inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em]"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--subtle)",
              }}
            >
              <span>scroll</span>
              <ArrowDown className="h-3 w-3 animate-bounce" />
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
