"use client";

import { useMemo, useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";

interface ScrollRevealWordProps {
  word: string;
  progress: MotionValue<number>;
  range: [number, number];
  baseOpacity: number;
  enableBlur: boolean;
  blurStrength: number;
}

function ScrollRevealWord({
  word,
  progress,
  range,
  baseOpacity,
  enableBlur,
  blurStrength,
}: ScrollRevealWordProps) {
  const opacity = useTransform(progress, range, [baseOpacity, 1]);
  const y = useTransform(progress, range, [8, 0]);
  const filter = useTransform(progress, range, [
    enableBlur ? `blur(${blurStrength}px)` : "blur(0px)",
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
  as?: "h2" | "h3" | "p" | "div";
  className?: string;
  style?: React.CSSProperties;
  baseOpacity?: number;
  baseRotation?: number;
  enableBlur?: boolean;
  blurStrength?: number;
  offset?: ["start 92%" | "start 88%" | "start 85%", "end 66%" | "end 58%" | "end 52%"];
}

export function ScrollReveal({
  id,
  text,
  as = "p",
  className = "",
  style,
  baseOpacity = 0.16,
  baseRotation = 1.5,
  enableBlur = true,
  blurStrength = 4,
  offset = ["start 92%", "end 66%"],
}: ScrollRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const words = useMemo(
    () => text.trim().split(/\s+/).filter(Boolean),
    [text],
  );

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset,
  });

  const rotate = useTransform(scrollYProgress, [0, 1], [baseRotation, 0]);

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
    <div ref={containerRef}>
      <motion.div style={{ rotate, transformOrigin: "0% 50%" }}>
        <Tag id={id} aria-label={text} className={className} style={style}>
          {words.map((word, index) => {
            const start = index * step * 0.72;
            const end = Math.min(1, start + Math.max(step * 1.8, 0.22));
            return (
              <ScrollRevealWord
                key={`${index}-${word}`}
                word={word}
                progress={scrollYProgress}
                range={[start, end]}
                baseOpacity={baseOpacity}
                enableBlur={enableBlur}
                blurStrength={blurStrength}
              />
            );
          })}
        </Tag>
      </motion.div>
    </div>
  );
}
