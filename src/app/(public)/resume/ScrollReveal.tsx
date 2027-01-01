"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

const SHARED_OFFSET: ["start 88%", "end 65%"] = ["start 88%", "end 65%"];
const SPRING_CONFIG = { stiffness: 240, damping: 30, mass: 0.25 };
const BASE_OPACITY = 0.15;
const BLUR_STRENGTH = 4;

// Defer reduced-motion branch until after mount so SSR and hydration match
// and Framer Motion's scroll target refs stay attached cleanly.
function usePrefersReducedMotion(): boolean {
  const prefersReduced = useReducedMotion();
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(Boolean(prefersReduced));
  }, [prefersReduced]);

  return reduced;
}

function staggerRange(index: number, total: number): [number, number] {
  const step = 1 / Math.max(total, 1);
  const start = index * step * 0.65;
  const end = Math.min(1, start + Math.max(step * 2.2, 0.25));
  return [start, end];
}

function useRevealStyle(
  progress: MotionValue<number>,
  range: [number, number],
  reduced: boolean,
) {
  const opacity = useTransform(progress, range, [BASE_OPACITY, 1]);
  const y = useTransform(progress, range, [6, 0]);
  const filter = useTransform(progress, range, [
    `blur(${BLUR_STRENGTH}px)`,
    "blur(0px)",
  ]);
  return reduced
    ? { opacity: 1, y: 0, filter: "none" }
    : { opacity, y, filter };
}

interface ScrollRevealWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  reduced: boolean;
}

function ScrollRevealWord({
  word,
  progress,
  range,
  reduced,
}: ScrollRevealWordProps) {
  const motionStyle = useRevealStyle(progress, range, reduced);

  return (
    <motion.span
      key={reduced ? "rm" : "anim"}
      aria-hidden="true"
      className="inline-block will-change-[transform,opacity,filter] mr-[0.28em]"
      style={motionStyle}
    >
      {word}
    </motion.span>
  );
}

export interface ScrollRevealProps {
  id?: string;
  text: string;
  as?: "h2" | "h3" | "p" | "span" | "div";
  className?: string;
  style?: React.CSSProperties;
}

export function ScrollReveal({
  id,
  text,
  as = "p",
  className = "",
  style,
}: ScrollRevealProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();

  const words = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text],
  );

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: SHARED_OFFSET,
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);

  const Tag = as;

  return (
    <span ref={containerRef} className={as === "span" ? "inline-block" : "block"}>
      <Tag id={id} aria-label={text} className={className} style={style}>
        {words.length === 0
          ? text
          : words.map((word, index) => (
              <ScrollRevealWord
                key={`${index}-${word}`}
                word={word}
                progress={smoothProgress}
                range={staggerRange(index, words.length)}
                reduced={reduced}
              />
            ))}
      </Tag>
    </span>
  );
}

export interface ScrollRevealBlockProps {
  children: React.ReactNode;
  as?: "div" | "span";
  className?: string;
  style?: React.CSSProperties;
}

export function ScrollRevealBlock({
  children,
  as = "div",
  className = "",
  style,
}: ScrollRevealBlockProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: SHARED_OFFSET,
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);
  const motionStyle = useRevealStyle(smoothProgress, [0, 1], reduced);
  const MotionTag = as === "span" ? motion.span : motion.div;

  return (
    <span
      ref={wrapperRef}
      className={as === "span" ? "inline-block shrink-0" : "block"}
    >
      <MotionTag
        key={reduced ? "rm" : "anim"}
        className={`will-change-[transform,opacity,filter] ${className}`}
        style={motionStyle ? { ...style, ...motionStyle } : style}
      >
        {children}
      </MotionTag>
    </span>
  );
}

interface ScrollRevealChipItemProps {
  label: string;
  progress: MotionValue<number>;
  range: [number, number];
  reduced: boolean;
  className?: string;
  style?: React.CSSProperties;
}

function ScrollRevealChipItem({
  label,
  progress,
  range,
  reduced,
  className = "",
  style,
}: ScrollRevealChipItemProps) {
  const motionStyle = useRevealStyle(progress, range, reduced);

  return (
    <motion.span
      key={reduced ? "rm" : "anim"}
      className={`will-change-[transform,opacity,filter] ${className}`}
      style={motionStyle ? { ...style, ...motionStyle } : style}
    >
      {label}
    </motion.span>
  );
}

export interface ScrollRevealChipsProps {
  items: string[];
  className?: string;
  chipClassName?: string;
  chipStyle?: React.CSSProperties;
}

export function ScrollRevealChips({
  items,
  className = "",
  chipClassName = "",
  chipStyle,
}: ScrollRevealChipsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: SHARED_OFFSET,
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_CONFIG);

  return (
    <div ref={containerRef} className={className}>
      {items.map((chip, index) => (
        <ScrollRevealChipItem
          key={`${index}-${chip}`}
          label={chip}
          progress={smoothProgress}
          range={staggerRange(index, items.length)}
          reduced={reduced}
          className={chipClassName}
          style={chipStyle}
        />
      ))}
    </div>
  );
}
