"use client";

import { useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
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
        background: "#09090B",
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
          className="h-full w-full object-cover object-[56%_22%] md:object-[68%_18%]"
          style={{
            transform: "translate(4%, -6%) scale(1.1)",
            transformOrigin: "top right",
            filter: "saturate(1.15) contrast(1.05) brightness(1.08)",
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
            "linear-gradient(to right, #09090B 0%, rgba(9,9,11,0.82) 38%, rgba(9,9,11,0.34) 72%, transparent 100%)",
        }}
      />
      {/* Bottom scrim behind text/buttons — keeps upper flower bright on mobile */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[46%] md:h-[44%] lg:h-[38%]"
        style={{
          background:
            "linear-gradient(to top, #09090B 0%, rgba(9,9,11,0.86) 44%, rgba(9,9,11,0.28) 76%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[110px] md:h-[140px]"
        style={{
          background:
            "linear-gradient(to bottom, rgba(9,9,11,0.6), transparent)",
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
            color: "#EDEDEF",
            margin: "0 0 28px",
          }}
        >
          Biraj{" "}
          <br />
          Buddhacharya<span style={{ color: "#FF6B6B" }}>.</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
          className="grid gap-[44px] items-end border-t border-white/[0.08] pt-[30px]"
          style={{
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          }}
        >
          <p
            className="m-0 text-[17px] leading-[1.65] max-w-[48ch]"
            style={
              { color: "#B4B4BC", textWrap: "pretty" } as React.CSSProperties
            }
          >
            {heroDescription ||
              "I build backends that think: RAG chatbots, recommendation engines and analytics systems and the interfaces that make them usable."}
          </p>

          <div className="flex gap-3 flex-wrap">
            <Link
              href="/projects"
              className="px-6 py-[14px] rounded-[12px] text-[13px] font-semibold transition-colors duration-200"
              style={{
                background: "#FF6B6B",
                color: "#12080A",
                fontFamily: "var(--font-jetbrains-mono), monospace",
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLElement).style.background = "#FF867F";
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLElement).style.background = "#FF6B6B";
              }}
            >
              View projects →
            </Link>
            <Link
              href="/resume"
              className="px-6 py-[14px] rounded-[12px] text-[13px] font-medium border border-white/[0.14] transition-colors duration-200"
              style={{
                color: "#EDEDEF",
                fontFamily: "var(--font-jetbrains-mono), monospace",
              }}
              onMouseEnter={(e) => {
                const el = e.target as HTMLElement;
                el.style.borderColor = "#FF6B6B";
                el.style.color = "#FF6B6B";
              }}
              onMouseLeave={(e) => {
                const el = e.target as HTMLElement;
                el.style.borderColor = "rgba(255,255,255,0.14)";
                el.style.color = "#EDEDEF";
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
