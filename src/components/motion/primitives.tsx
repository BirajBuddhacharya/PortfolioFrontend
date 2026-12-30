'use client';

import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { TransitionLink } from './MotionShell';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const EASE = [0.22, 1, 0.36, 1] as const;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_+#*';

export function MaskRise({
  children,
  className = '',
  delay = 0,
  duration = 0.72,
  onScroll = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  onScroll?: boolean;
}) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(wrapperRef, { once: true, amount: 0.1 });
  const prefersReducedMotion = useReducedMotion();

  const shouldShow = prefersReducedMotion || !onScroll || inView;

  return (
    <span ref={wrapperRef} className={`block overflow-hidden pb-[0.06em] ${className}`}>
      <motion.span
        className="block will-change-transform"
        initial={prefersReducedMotion ? false : { y: '108%' }}
        animate={{ y: shouldShow ? '0%' : '108%' }}
        transition={{ duration, delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export function WordStagger({
  text,
  className = '',
  delay = 0.2,
  stagger = 0.028,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={className}>
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          className="inline-block overflow-hidden align-top mr-[0.26em] last:mr-0"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: '105%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            transition={{ duration: 0.52, delay: delay + i * stagger, ease: EASE }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function ScrambleText({
  text,
  className = '',
  style,
}: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const scramble = () => {
    if (prefersReducedMotion) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const start = performance.now();
    const duration = 420;
    const len = text.length;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const revealed = Math.floor(progress * len);
      let out = '';
      for (let i = 0; i < len; i++) {
        const ch = text[i];
        out +=
          ch === ' ' || ch === '/' || i < revealed
            ? ch
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setDisplay(out);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    setDisplay(text);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [text]);

  return (
    <span className={className} style={style} onMouseEnter={scramble}>
      {display}
    </span>
  );
}

function parseStat(raw: string) {
  const match = raw.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numStr, suffix] = match;
  const target = Number(numStr);
  if (!Number.isFinite(target)) return null;
  const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
  return { prefix, target, suffix, decimals };
}

export function CountUp({
  value,
  className = '',
  style,
}: {
  value: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const parsed = parseStat(value);
  const isInView = useInView(ref, { once: true, amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();
  const motionVal = useMotionValue(0);
  const spring = useSpring(motionVal, { stiffness: 90, damping: 20, mass: 0.6 });

  useEffect(() => {
    if (!parsed) return;
    if (prefersReducedMotion) {
      motionVal.jump(parsed.target);
      if (ref.current) ref.current.textContent = value;
      return;
    }
    if (isInView) motionVal.set(parsed.target);
  }, [isInView, motionVal, parsed, prefersReducedMotion, value]);

  useEffect(() => {
    if (!parsed || prefersReducedMotion) return;
    return spring.on('change', (latest) => {
      if (!ref.current) return;
      const num =
        parsed.decimals > 0 ? latest.toFixed(parsed.decimals) : Math.round(latest).toString();
      ref.current.textContent = `${parsed.prefix}${num}${parsed.suffix}`;
    });
  }, [parsed, prefersReducedMotion, spring]);

  if (!parsed) return <span className={className} style={style}>{value}</span>;
  return (
    <span ref={ref} className={className} style={style} aria-label={value}>
      {prefersReducedMotion ? value : `${parsed.prefix}0${parsed.suffix}`}
    </span>
  );
}

export function BlurIconSwap({
  iconKey,
  children,
  className = '',
}: {
  iconKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={iconKey}
        initial={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, scale: 0.78, filter: 'blur(4px)' }}
        transition={{ duration: 0.16, ease: EASE }}
        className={`inline-flex items-center justify-center ${className}`}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

export function SquiggleLink({
  href,
  children,
  className = '',
  style,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <TransitionLink
      href={href}
      className={`relative inline-flex items-center gap-1.5 pb-[6px] ${className}`}
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 8"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 w-full h-[5px]"
      >
        <motion.path
          d="M1 5.5 Q 15 1, 30 5.5 T 60 5.5 T 90 5.5 T 119 5.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          initial={{ opacity: 0.34 }}
          animate={{ opacity: hovered ? 1 : 0.34 }}
          transition={{ duration: 0.22, ease: EASE }}
        />
      </svg>
    </TransitionLink>
  );
}

export function RotatingWord({
  words,
  intervalMs = 2400,
  className = '',
  style,
}: {
  words: string[];
  intervalMs?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const [idx, setIdx] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (prefersReducedMotion || words.length <= 1) return;
    const id = window.setInterval(() => setIdx((i) => (i + 1) % words.length), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, prefersReducedMotion, words.length]);

  return (
    <span className={`relative inline-block overflow-hidden align-bottom ${className}`} style={style}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[idx]}
          className="inline-block will-change-transform"
          initial={{ y: '85%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-85%', opacity: 0 }}
          transition={{ duration: 0.32, ease: EASE }}
        >
          {words[idx]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function MarkerHighlight({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`relative inline-block px-1 -mx-1 ${className}`}>
      <motion.span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[0.06em] top-[0.14em] rounded-[4px] -z-10 origin-left"
        style={{ background: 'rgba(255, 107, 107, 0.22)' }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.65, delay: 0.15, ease: EASE }}
      />
      {children}
    </span>
  );
}

export function ScrollReveal({
  children,
  className = '',
  staggerSelector = '.reveal-item',
  y = 24,
  tone,
}: {
  children: React.ReactNode;
  className?: string;
  staggerSelector?: string;
  y?: number;
  tone?: 'base' | 'elevated' | 'warm' | 'ink';
}) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = scopeRef.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const items = el.querySelectorAll(staggerSelector);
        const targets = items.length > 0 ? items : el;

        // If already in view on mount, play immediately without waiting for scroll
        const rect = el.getBoundingClientRect();
        const alreadyVisible = rect.top < window.innerHeight * 0.96;

        gsap.fromTo(
          targets,
          { y, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: items.length > 0 ? 0.06 : 0,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            ...(alreadyVisible
              ? {}
              : {
                  scrollTrigger: {
                    trigger: el,
                    start: 'top 95%',
                    once: true,
                    fastScrollEnd: true,
                  },
                }),
          },
        );
      });
      return () => mm.revert();
    },
    { scope: scopeRef },
  );

  return (
    <div ref={scopeRef} data-tone={tone} className={className}>
      {children}
    </div>
  );
}
