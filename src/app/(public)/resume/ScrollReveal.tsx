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

interface ScrollRevealTokenProps {
  token: string;
  isChar: boolean;
  progress: MotionValue<number>;
  range: [number, number];
  baseOpacity: number;
  enableBlur: boolean;
  blurStrength: number;
}

function ScrollRevealToken({
  token,
  isChar,
  progress,
  range,
  baseOpacity,
  enableBlur,
  blurStrength,
}: ScrollRevealTokenProps) {
  const opacity = useTransform(progress, range, [baseOpacity, 1]);
  const y = useTransform(progress, range, [6, 0]);
  const filter = useTransform(progress, range, [
    enableBlur ? `blur(${blurStrength}px)` : "blur(0px)",
    "blur(0px)",
  ]);

  return (
    <motion.span
      aria-hidden="true"
      className={
        isChar
          ? "inline-block will-change-[transform,opacity,filter]"
          : "inline-block will-change-[transform,opacity,filter] mr-[0.28em]"
      }
      style={{
        opacity,
        y,
        filter,
        whiteSpace: isChar && token === " " ? "pre" : undefined,
      }}
    >
      {token}
    </motion.span>
  );
}

export interface ScrollRevealProps {
  id?: string;
  text: string;
  as?: "h2" | "h3" | "p" | "span" | "div";
  splitBy?: "words" | "chars" | "auto";
  className?: string;
  style?: React.CSSProperties;
  baseOpacity?: number;
  baseRotation?: number;
  enableBlur?: boolean;
  blurStrength?: number;
  offset?: [
    "start 96%" | "start 92%" | "start 88%" | "start 85%",
    "end 72%" | "end 68%" | "end 60%" | "end 52%",
  ];
}

export function ScrollReveal({
  id,
  text,
  as = "p",
  splitBy = "auto",
  className = "",
  style,
  baseOpacity = 0.14,
  baseRotation = 1.5,
  enableBlur = true,
  blurStrength = 4,
  offset = ["start 96%", "end 72%"],
}: ScrollRevealProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { tokens, isChar } = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return { tokens: [] as string[], isChar: false };
    const words = trimmed.split(/\s+/).filter(Boolean);
    const useChars = splitBy === "chars" || (splitBy === "auto" && words.length === 1);
    return {
      tokens: useChars ? Array.from(trimmed) : words,
      isChar: useChars,
    };
  }, [text, splitBy]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset,
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    mass: 0.25,
  });

  const rotate = useTransform(smoothProgress, [0, 1], [baseRotation, 0]);

  const Tag = as;

  if (prefersReducedMotion || tokens.length === 0) {
    return (
      <Tag id={id} className={className} style={style}>
        {text}
      </Tag>
    );
  }

  const step = 1 / Math.max(tokens.length, 1);

  return (
    <span ref={containerRef} className={as === "span" ? "inline-block" : "block"}>
      <motion.span
        className="block"
        style={baseRotation ? { rotate, transformOrigin: "0% 50%" } : undefined}
      >
        <Tag id={id} aria-label={text} className={className} style={style}>
          {tokens.map((token, index) => {
            const start = index * step * 0.65;
            const end = Math.min(1, start + Math.max(step * 2.2, 0.25));
            return (
              <ScrollRevealToken
                key={`${index}-${token}`}
                token={token}
                isChar={isChar}
                progress={smoothProgress}
                range={[start, end]}
                baseOpacity={baseOpacity}
                enableBlur={enableBlur}
                blurStrength={blurStrength}
              />
            );
          })}
        </Tag>
      </motion.span>
    </span>
  );
}
