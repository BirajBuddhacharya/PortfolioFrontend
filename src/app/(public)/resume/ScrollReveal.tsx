"use client";

import { useMemo, useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

const SHARED_OFFSET: ["start 88%", "end 65%"] = ["start 88%", "end 65%"];
const BASE_OPACITY = 0.15;
const BLUR_STRENGTH = 4;

interface ScrollRevealWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
}

function ScrollRevealWord({ word, progress, range }: ScrollRevealWordProps) {
  const opacity = useTransform(progress, range, [BASE_OPACITY, 1]);
  const y = useTransform(progress, range, [6, 0]);
  const filter = useTransform(progress, range, [
    `blur(${BLUR_STRENGTH}px)`,
    "blur(0px)",
  ]);

  return (
    <motion.span
      aria-hidden="true"
      className="inline-block will-change-[transform,opacity,filter] mr-[0.28em]"
      style={{ opacity, y, filter }}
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
  const prefersReducedMotion = useReducedMotion();

  const words = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text],
  );

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: SHARED_OFFSET,
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    mass: 0.25,
  });

  const Tag = as;

  if (prefersReducedMotion || words.length === 0) {
    return (
      <Tag id={id} className={className} style={style}>
        {text}
      </Tag>
    );
  }

  const step = 1 / Math.max(words.length, 1);

  return (
    <span ref={containerRef} className={as === "span" ? "inline-block" : "block"}>
      <Tag id={id} aria-label={text} className={className} style={style}>
        {words.map((word, index) => {
          const start = index * step * 0.65;
          const end = Math.min(1, start + Math.max(step * 2.2, 0.25));
          return (
            <ScrollRevealWord
              key={`${index}-${word}`}
              word={word}
              progress={smoothProgress}
              range={[start, end]}
            />
          );
        })}
      </Tag>
    </span>
  );
}
