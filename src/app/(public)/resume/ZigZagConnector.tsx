"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

export interface ZigZagConnectorProps {
  from: "left" | "right";
  railOffset?: number;
  height?: number;
}

export function ZigZagConnector({
  from,
  railOffset = 28,
  height = 84,
}: ZigZagConnectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 78%", "end 54%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    mass: 0.35,
  });

  const startX = from === "left" ? railOffset : Math.max(railOffset, width - railOffset);
  const endX = from === "left" ? Math.max(railOffset, width - railOffset) : railOffset;
  const midY = height / 2;
  const dir = endX > startX ? 1 : -1;
  const radius = Math.min(18, Math.abs(endX - startX) / 4, midY - 4);

  const d =
    width > railOffset * 2 + 24
      ? [
          `M ${startX} 0`,
          `L ${startX} ${midY - radius}`,
          `Q ${startX} ${midY} ${startX + dir * radius} ${midY}`,
          `L ${endX - dir * radius} ${midY}`,
          `Q ${endX} ${midY} ${endX} ${midY + radius}`,
          `L ${endX} ${height}`,
        ].join(" ")
      : "";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="hidden md:block relative w-full select-none pointer-events-none"
      style={{ height }}
    >
      {d && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          fill="none"
          className="block overflow-visible"
        >
          <path
            d={d}
            stroke="var(--border-strong)"
            strokeWidth={2}
            strokeDasharray="6 6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <motion.path
            d={d}
            stroke="var(--accent-coral)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              pathLength: prefersReducedMotion ? 1 : smoothProgress,
            }}
          />
          <circle
            cx={startX}
            cy={midY}
            r={3}
            fill="var(--surface)"
            stroke="var(--border-strong)"
            strokeWidth={1.5}
          />
          <circle
            cx={endX}
            cy={midY}
            r={3}
            fill="var(--surface)"
            stroke="var(--border-strong)"
            strokeWidth={1.5}
          />
        </svg>
      )}
    </div>
  );
}
