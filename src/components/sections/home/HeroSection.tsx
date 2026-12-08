"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function HeroSection({ heroDescription }: { heroDescription?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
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

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden"
      style={{
        background: "var(--bg)",
        minHeight: "92vh",
        display: "flex",
        alignItems: "flex-end",
      }}
    >
      {/* Looping video — full brightness in upper mobile viewport, top-right on desktop */}
      <div
        aria-hidden="true"
        className="hero-video-mask absolute top-0 right-0 w-full md:w-[74%] h-[78%] md:h-[86%]"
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

      {/* Left contrast scrim on md+ where copy sits over the left edge of the video */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 hidden md:block md:w-[64%] lg:w-[56%]"
        style={{
          background:
            "linear-gradient(to right, var(--hero-scrim-solid) 0%, var(--hero-scrim-82) 38%, var(--hero-scrim-34) 72%, transparent 100%)",
        }}
      />
      {/* Bottom scrim behind text/buttons — keeps upper flower bright on mobile */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[46%] md:h-[44%] lg:h-[38%]"
        style={{
          background:
            "linear-gradient(to top, var(--hero-scrim-solid) 0%, var(--hero-scrim-86) 44%, var(--hero-scrim-28) 76%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[110px] md:h-[140px]"
        style={{
          background:
            "linear-gradient(to bottom, var(--hero-scrim-60), transparent)",
        }}
      />

      <div className="relative z-10 w-full max-w-[1180px] mx-auto px-7 pt-[170px] pb-[90px]">
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
          className="mb-[28px] max-w-[16ch]"
          style={{
            fontFamily: "var(--font-space-grotesk), sans-serif",
            fontSize: "clamp(48px, 8.4vw, 116px)",
            lineHeight: 0.94,
            letterSpacing: "-0.045em",
            fontWeight: 600,
            color: "var(--text)",
            margin: "0 0 28px",
          }}
        >
          Biraj{" "}
          <br />
          Buddhacharya<span style={{ color: "var(--accent-coral)" }}>.</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          className="grid gap-[44px] items-end border-t border-border pt-[30px]"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          }}
        >
          <p
            className="m-0 text-[17px] leading-[1.65] max-w-[48ch]"
            style={
              { color: "var(--text-muted)", textWrap: "pretty" } as React.CSSProperties
            }
          >
            {heroDescription ||
              "I build RAG chatbots, recommendation engines, analytics systems, and the interfaces that make them usable."}
          </p>

          <div className="flex gap-3 flex-wrap">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 px-6 py-[14px] rounded-[12px] text-[13px] font-semibold bg-[var(--accent-coral)] hover:bg-[var(--accent-coral-hover)] text-[var(--accent-coral-fg)] transition-colors duration-200"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
              }}
            >
              <span>View projects</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/resume"
              className="px-6 py-[14px] rounded-[12px] text-[13px] font-medium border border-[var(--border-strong)] text-[var(--text)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] transition-colors duration-200"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
              }}
            >
              Résumé
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
