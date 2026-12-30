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
import { ArrowRight } from 'lucide-react';
import { TransitionLink, usePageTransition } from './MotionShell';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const EASE = [0.22, 1, 0.36, 1] as const;
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_+#*';

export function MaskRise({
  children,
  className = '',
  delay = 0,
  duration = 0.72,
  onScroll = false,
  ready = true,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  onScroll?: boolean;
  ready?: boolean;
}) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(wrapperRef, { once: true, amount: 0.1 });
  const prefersReducedMotion = useReducedMotion();
  const { phase } = usePageTransition();

  const shouldShow = prefersReducedMotion || (ready && (!onScroll || inView));
  const isExiting = phase === 'exiting' && !prefersReducedMotion;

  return (
    <span ref={wrapperRef} className={`block overflow-hidden pb-[0.06em] ${className}`}>
      <motion.span
        className="block will-change-transform"
        initial={prefersReducedMotion ? false : { y: '108%' }}
        animate={{ y: isExiting ? '-108%' : shouldShow ? '0%' : '108%' }}
        transition={
          isExiting
            ? { duration: 0.2, delay: 0, ease: [0.4, 0, 1, 1] }
            : shouldShow
              ? { duration, delay, ease: EASE }
              : { duration: 0 }
        }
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
  ready = true,
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  ready?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const shouldShow = prefersReducedMotion || ready;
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
            initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
            animate={shouldShow ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
            transition={
              shouldShow
                ? { duration: 0.52, delay: delay + i * stagger, ease: EASE }
                : { duration: 0 }
            }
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

const ARROW_CTA_SLIDE =
  'transition-[translate,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none';

export function SquiggleLink({
  href,
  children,
  className = '',
  style,
  arrowSlide = false,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  arrowSlide?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <TransitionLink
      href={href}
      className={`${arrowSlide ? 'group ' : ''}relative inline-flex items-center gap-1.5 pb-[6px] ${className}`}
      style={style}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {arrowSlide ? (
        <span className="relative inline-flex items-center gap-1.5 overflow-hidden">
          <ArrowRight
            aria-hidden="true"
            className={`absolute left-0 h-3.5 w-3.5 shrink-0 -translate-x-5 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 ${ARROW_CTA_SLIDE}`}
          />
          <span className={`group-hover:translate-x-[20px] ${ARROW_CTA_SLIDE}`}>{children}</span>
          <ArrowRight
            aria-hidden="true"
            className={`h-3.5 w-3.5 shrink-0 group-hover:translate-x-5 group-hover:opacity-0 ${ARROW_CTA_SLIDE}`}
          />
        </span>
      ) : (
        children
      )}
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

export function WipeReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.95,
  withRule = false,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  withRule?: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Observe the untranslated outer wrapper so clipPath/y never block intersection.
  const inView = useInView(wrapperRef, { once: true, margin: '0px 0px -30% 0px', amount: 'some' });
  const prefersReducedMotion = useReducedMotion();
  const show = prefersReducedMotion || inView;

  return (
    <div ref={wrapperRef} className={className}>
      {withRule && (
        <motion.div
          aria-hidden="true"
          className="h-px w-full mb-5 origin-left bg-[var(--border-strong)]"
          initial={prefersReducedMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: show ? 1 : 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.8, delay, ease: EASE }}
        />
      )}
      <motion.div
        className="will-change-[clip-path,transform,opacity]"
        initial={
          prefersReducedMotion
            ? false
            : { clipPath: 'inset(0% 100% 0% 0%)', y: 28, opacity: 0.15 }
        }
        animate={
          show
            ? {
                clipPath: 'inset(0% 0% 0% 0%)',
                y: 0,
                opacity: 1,
                transitionEnd: { clipPath: 'none' },
              }
            : { clipPath: 'inset(0% 100% 0% 0%)', y: 28, opacity: 0.15 }
        }
        transition={prefersReducedMotion ? { duration: 0 } : { duration, delay, ease: EASE }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function ScrollReveal({
  children,
  className = '',
  staggerSelector = '.reveal-item',
  y = 24,
  stagger = 0.06,
  tone,
}: {
  children: React.ReactNode;
  className?: string;
  staggerSelector?: string;
  y?: number;
  stagger?: number;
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
            stagger: items.length > 0 ? stagger : 0,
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

const ARROW_CTA_SIZES = {
  sm: {
    button: 'min-h-[44px] px-6 py-[13px] text-[13px]',
    lead: 'left-6 h-3.5 w-3.5 -translate-x-10',
    label: 'group-hover:translate-x-5',
    trail: 'ml-1.5 h-3.5 w-3.5 group-hover:translate-x-10',
  },
  md: {
    button: 'min-h-[48px] px-8 py-4 text-[13.5px]',
    lead: 'left-8 h-4 w-4 -translate-x-12',
    label: 'group-hover:translate-x-6',
    trail: 'ml-2 h-4 w-4 group-hover:translate-x-12',
  },
} as const;

export function ArrowCtaButton({
  href,
  children,
  size = 'md',
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  size?: keyof typeof ARROW_CTA_SIZES;
  className?: string;
}) {
  const s = ARROW_CTA_SIZES[size];
  return (
    <TransitionLink
      href={href}
      className={`group relative inline-flex items-center overflow-hidden rounded-[12px] bg-[var(--accent-coral)] font-semibold text-[var(--accent-coral-fg)] transition-transform duration-150 active:scale-[0.97] ${s.button} ${className}`}
      style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
    >
      <ArrowRight
        aria-hidden="true"
        className={`absolute shrink-0 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 ${s.lead} ${ARROW_CTA_SLIDE}`}
      />
      <span className={`${s.label} ${ARROW_CTA_SLIDE}`}>{children}</span>
      <ArrowRight
        aria-hidden="true"
        className={`shrink-0 group-hover:opacity-0 ${s.trail} ${ARROW_CTA_SLIDE}`}
      />
    </TransitionLink>
  );
}
