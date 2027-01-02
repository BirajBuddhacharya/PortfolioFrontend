'use client';

/**
 * THROWAWAY PROTOTYPE for issue #24:
 * "Four structurally different footer variants with scaled-up navigation,
 * switchable via ?variant=A|B|C|D on any public route (default: A)."
 *
 * Variants:
 *   A — Lumen Stipple Peak: Dark stippled particle spire, classic Lumen layout, parallax name tucked inside peak.
 *   B — Layered Ridge: Ruled oversized numbered nav index + grain-textured multi-ridge SVG parallax (Lumen x shadcnspace).
 *   C — Monolith Split: Asymmetric 2-column layout with giant stacked nav on left + full-height stipple summit monolith on right.
 *   D — Himalayan Contour: Centered oversized single-row nav + topographic elevation contours + two-tier parallax name.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowUpRight, Github, Globe, Linkedin, Mail, Twitter } from 'lucide-react';
import type { Profile } from '../../types/profile';
import type { ContactLink } from '../../types/contact';
import { TransitionLink } from '../motion/MotionShell';
import {
  FooterPrototypeSwitcher,
  type PrototypeVariantMeta,
} from './FooterPrototypeSwitcher';

export const FOOTER_VARIANTS: readonly PrototypeVariantMeta[] = [
  { key: 'A', name: 'Lumen Stipple Peak' },
  { key: 'B', name: 'Layered Ridge' },
  { key: 'C', name: 'Monolith Split' },
  { key: 'D', name: 'Himalayan Contour' },
] as const;

type VariantKey = 'A' | 'B' | 'C' | 'D';

const NAV_ITEMS = [
  { label: 'About', href: '/about', num: '01' },
  { label: 'Projects', href: '/projects', num: '02' },
  { label: 'Blog', href: '/blog', num: '03' },
  { label: 'Résumé', href: '/resume', num: '04' },
  { label: 'Contact', href: '/contact', num: '05' },
] as const;

const WORK_LINKS = [
  { label: 'Featured Work', href: '/projects' },
  { label: 'Technical Notes', href: '/blog' },
  { label: 'Experience', href: '/resume' },
] as const;

function getFooterData(profile?: Profile | null, contactLinks: ContactLink[] = []) {
  const name = profile?.name?.trim() || 'Biraj Buddhacharya';
  const parts = name.split(/\s+/);
  const firstName = parts[0] || name;
  const lastName = parts.slice(1).join(' ') || '';
  const email = contactLinks.find((l) => l.label.toLowerCase() === 'email');
  const elsewhere = contactLinks.filter((l) => l.label.toLowerCase() !== 'email');
  const year = new Date().getFullYear();
  const tagline =
    profile?.headline?.trim() ||
    'ML engineer & full-stack developer building calm, dependable systems.';
  const location = profile?.location?.trim() || 'Kathmandu, Nepal';
  const footerNote = profile?.footerNote?.trim() || 'Built with Next.js & curiosity.';

  return {
    name,
    firstName,
    lastName,
    email,
    elsewhere,
    year,
    tagline,
    location,
    footerNote,
  };
}

function socialIconFor(label: string) {
  const l = label.toLowerCase();
  if (l.includes('github')) return Github;
  if (l.includes('linkedin')) return Linkedin;
  if (l.includes('twitter') || l === 'x' || l.includes('x (')) return Twitter;
  if (l.includes('mail') || l.includes('email')) return Mail;
  return Globe;
}

/** Deterministic PRNG so particle peaks render identically across mounts. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Multi-needle alpine peak height profile normalized to [0..1] across x in [0..1].
 * Echoes the Lumen Studio silhouette: dramatic central spire, secondary right needle,
 * stepped flanks tapering cleanly toward the bottom frame edges.
 */
function backPeakProfile(x: number): number {
  const central = Math.exp(-Math.pow((x - 0.49) / 0.055, 2)) * 0.94;
  const subLeft = Math.exp(-Math.pow((x - 0.435) / 0.048, 2)) * 0.56;
  const needleRight = Math.exp(-Math.pow((x - 0.545) / 0.022, 2)) * 0.72;
  const shoulderRight = Math.exp(-Math.pow((x - 0.635) / 0.068, 2)) * 0.44;
  const leftSlope = Math.exp(-Math.pow((x - 0.34) / 0.125, 2)) * 0.32;
  const farLeft = Math.exp(-Math.pow((x - 0.16) / 0.18, 2)) * 0.14;
  const farRight = Math.exp(-Math.pow((x - 0.82) / 0.18, 2)) * 0.16;
  const teeth =
    Math.sin(x * 74) * 0.018 +
    Math.cos(x * 131 + 0.8) * 0.012 +
    Math.sin(x * 213) * 0.008;
  const base = Math.max(
    central,
    subLeft,
    needleRight,
    shoulderRight,
    leftSlope,
    farLeft,
    farRight,
  );
  return Math.max(0, Math.min(1, base + teeth * Math.min(1, base * 2.2)));
}

/**
 * Foreground ridge silhouette positioned so its twin crests gently tuck the lower
 * ~32-40% of the center letters inside the peak while keeping every glyph crisp and readable.
 */
function frontPeakProfile(x: number): number {
  const mainCrest = Math.exp(-Math.pow((x - 0.49) / 0.048, 2)) * 0.47;
  const leftFlank = Math.exp(-Math.pow((x - 0.39) / 0.082, 2)) * 0.28;
  const rightNeedle = Math.exp(-Math.pow((x - 0.565) / 0.04, 2)) * 0.34;
  const rightFlank = Math.exp(-Math.pow((x - 0.68) / 0.11, 2)) * 0.21;
  const leftSkirt = Math.exp(-Math.pow((x - 0.18) / 0.22, 2)) * 0.13;
  const rightSkirt = Math.exp(-Math.pow((x - 0.86) / 0.2, 2)) * 0.12;
  const ridgeTeeth =
    Math.sin(x * 92 + 0.4) * 0.012 + Math.cos(x * 168 + 1.2) * 0.008;
  const base = Math.max(
    mainCrest,
    leftFlank,
    rightNeedle,
    rightFlank,
    leftSkirt,
    rightSkirt,
  );
  return Math.max(0, Math.min(0.62, base + ridgeTeeth * Math.min(1, base * 2.8)));
}

/**
 * Dual-canvas stipple mountain peak:
 *  - layer='back': cream/ivory stipple plume + sparse sky stars + subtle coral apex embers
 *  - layer='front': dark obsidian mountain core with luminous stippled ridge rim that
 *    tucks the lower/center strokes of the giant name cleanly inside the peak
 */
function StipplePeakCanvas({
  layer,
  className = '',
  seed = 42,
  vertical = false,
}: {
  layer: 'back' | 'front';
  className?: string;
  seed?: number;
  vertical?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const w = rect.width;
      const h = rect.height;
      const rand = mulberry32(seed + (layer === 'front' ? 999 : 0));

      ctx.clearRect(0, 0, w, h);

      if (layer === 'back') {
        // Subtle ambient star/dust grain across the entire dark sky
        const skyDots = vertical ? 900 : 1400;
        for (let i = 0; i < skyDots; i++) {
          const sx = rand() * w;
          const sy = rand() * h;
          const r = rand() < 0.88 ? 0.7 + rand() * 0.6 : 1.1 + rand() * 0.8;
          const nearCenter = Math.exp(-Math.pow((sx / w - 0.5) / 0.24, 2));
          const alpha = (0.08 + rand() * 0.22) * (0.4 + nearCenter * 1.1);
          ctx.fillStyle = `rgba(239, 229, 212, ${alpha.toFixed(3)})`;
          ctx.fillRect(sx, sy, r, r);
        }

        // Dense warm-ivory stipple spire inspired by Lumen Studio
        const cols = Math.max(220, Math.floor(w / 1.75));
        for (let c = 0; c < cols; c++) {
          const xNorm = c / (cols - 1);
          const x = xNorm * w;
          const pH = (vertical ? backPeakProfile(xNorm * 0.85 + 0.08) : backPeakProfile(xNorm)) * h * 0.96;
          const topY = h - pH;

          // Feather plume rising off the summit ridge
          const sparkCount = Math.floor(4 + Math.pow(pH / h, 1.65) * 24);
          for (let s = 0; s < sparkCount; s++) {
            const lift = Math.pow(rand(), 2.0) * (h * 0.25 * (pH / h) + 26);
            const sy = topY - lift;
            if (sy < 0) continue;
            const jitterX = (rand() - 0.5) * 8;
            const isEmber = rand() < 0.05 && pH / h > 0.48;
            ctx.fillStyle = isEmber
              ? `rgba(255, 107, 107, ${(0.35 + rand() * 0.55).toFixed(3)})`
              : `rgba(248, 238, 220, ${(0.28 + (1 - lift / (h * 0.28 + 26)) * 0.7).toFixed(3)})`;
            const sz = rand() < 0.65 ? 1.25 : 1.9;
            ctx.fillRect(x + jitterX, sy, sz, sz);
          }

          // Stipple body: luminous warm-cream core dissolving into crisp dither at ridge
          const stepY = 1.95;
          for (let y = topY; y < h; y += stepY) {
            const depth = (y - topY) / Math.max(1, pH);
            const prob = Math.min(1, Math.pow(depth, 0.42) * 1.15 + 0.2);
            if (rand() > prob) continue;

            const shade = rand();
            const alpha = Math.min(1, 0.45 + depth * 0.55);
            if (shade < 0.018 && depth < 0.24) {
              ctx.fillStyle = `rgba(255, 107, 107, ${(alpha * 0.85).toFixed(3)})`;
            } else if (shade > 0.45) {
              ctx.fillStyle = `rgba(250, 240, 224, ${alpha.toFixed(3)})`;
            } else {
              ctx.fillStyle = `rgba(232, 217, 194, ${(alpha * 0.94).toFixed(3)})`;
            }
            const jx = (rand() - 0.5) * 1.6;
            const sz = depth > 0.55 ? 1.9 : 1.35;
            ctx.fillRect(x + jx, y, sz, sz);
          }
        }
        return;
      }

      // FRONT LAYER: Solid obsidian peak core occluding the center-lower wordmark,
      // textured with shimmering ivory + subtle coral stipple grain along its upper ridge.
      ctx.beginPath();
      ctx.moveTo(0, h);
      const samples = Math.max(160, Math.floor(w / 4));
      for (let i = 0; i <= samples; i++) {
        const xNorm = i / samples;
        const pH = (vertical ? frontPeakProfile(xNorm * 0.88 + 0.06) : frontPeakProfile(xNorm)) * h;
        ctx.lineTo(xNorm * w, h - pH);
      }
      ctx.lineTo(w, h);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, h * 0.3, 0, h);
      grad.addColorStop(0, '#17151a');
      grad.addColorStop(0.35, '#0e0d11');
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fill();

      // Stippled ivory ridge crust over the dark occluding body so it fuses with the back spire
      ctx.save();
      ctx.clip();
      const cols = Math.max(180, Math.floor(w / 2.6));
      for (let c = 0; c < cols; c++) {
        const xNorm = c / (cols - 1);
        const x = xNorm * w;
        const pH = (vertical ? frontPeakProfile(xNorm * 0.88 + 0.06) : frontPeakProfile(xNorm)) * h;
        const topY = h - pH;
        const stepY = 2.8;
        for (let y = topY; y < h; y += stepY) {
          const depth = (y - topY) / Math.max(1, pH);
          // Brighter rim along the ridge crest, fading into textured dark granite below
          const rimBoost = Math.exp(-depth * 7.5);
          const centerGlow = Math.exp(-Math.pow((xNorm - 0.5) / 0.16, 2));
          const prob = rimBoost * 0.88 + centerGlow * (1 - depth * 0.55) * 0.34 + 0.05;
          if (rand() > prob) continue;

          const isEmber = rand() < 0.045 && rimBoost > 0.35;
          const alpha = Math.min(0.95, rimBoost * 0.9 + (1 - depth * 0.6) * 0.34);
          ctx.fillStyle = isEmber
            ? `rgba(255, 107, 107, ${alpha.toFixed(3)})`
            : `rgba(241, 231, 214, ${(alpha * 0.88).toFixed(3)})`;
          const sz = rimBoost > 0.4 ? 1.55 : 1.15;
          ctx.fillRect(x + (rand() - 0.5) * 1.8, y, sz, sz);
        }
      }
      ctx.restore();

      // Delicate glowing spray immediately outside the occluding ridge crest
      const sprayCols = Math.max(90, Math.floor(w / 7));
      for (let c = 0; c < sprayCols; c++) {
        const xNorm = c / (sprayCols - 1);
        const x = xNorm * w;
        const pH = (vertical ? frontPeakProfile(xNorm * 0.88 + 0.06) : frontPeakProfile(xNorm)) * h;
        const topY = h - pH;
        for (let s = 0; s < 3; s++) {
          const lift = Math.pow(rand(), 1.9) * 18;
          ctx.fillStyle =
            rand() < 0.08
              ? `rgba(255, 107, 107, ${(0.3 + rand() * 0.4).toFixed(3)})`
              : `rgba(246, 237, 222, ${(0.35 + rand() * 0.45).toFixed(3)})`;
          ctx.fillRect(x + (rand() - 0.5) * 6, topY - lift, 1.35, 1.35);
        }
      }
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [layer, seed, vertical]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}

/** Shared hook for smooth scroll + subtle pointer parallax honoring reduced motion. */
function usePeakParallax(ref: React.RefObject<HTMLElement | null>) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.4,
  });

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothPointerX = useSpring(pointerX, { stiffness: 90, damping: 22 });
  const smoothPointerY = useSpring(pointerY, { stiffness: 90, damping: 22 });

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const onPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return {
    prefersReduced: Boolean(prefersReduced),
    progress: smoothProgress,
    pointerX: smoothPointerX,
    pointerY: smoothPointerY,
    onPointerMove,
    onPointerLeave,
  };
}

/* -------------------------------------------------------------------------- */
/* VARIANT A — LUMEN STIPPLE PEAK                                             */
/* -------------------------------------------------------------------------- */

function VariantALumenPeak({
  profile,
  contactLinks,
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const data = getFooterData(profile, contactLinks);
  const footerRef = useRef<HTMLElement>(null);
  const {
    prefersReduced,
    progress,
    pointerX,
    pointerY,
    onPointerMove,
    onPointerLeave,
  } = usePeakParallax(footerRef);

  const backY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [26, -10]);
  const nameY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [48, -6]);
  const frontY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [-12, 10]);
  const nameX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [-10, 10]);
  const frontX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [14, -14]);
  const backX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [-5, 5]);
  const namePointerY = useTransform(pointerY, [-1, 1], prefersReduced ? [0, 0] : [-5, 5]);

  return (
    <footer
      ref={footerRef}
      data-pdf-hide="true"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative z-10 mt-[110px] overflow-x-clip border-t border-white/[0.08] bg-[#0a0a0c] text-[#ededef]"
    >
      {/* Top Lumen-style navigation tier — scaled cleanly up for visual parity */}
      <div className="relative z-20 mx-auto max-w-[1320px] px-6 sm:px-10 pt-16 sm:pt-20 pb-10">
        <div className="grid gap-12 lg:grid-cols-[minmax(280px,1.15fr)_minmax(0,2fr)] lg:gap-16">
          <div className="flex flex-col items-start">
            <TransitionLink
              href="/"
              className="inline-flex items-center gap-2.5 text-[24px] font-semibold tracking-[-0.03em] text-[#ededef] transition-opacity hover:opacity-85"
              style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
            >
              <span
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-full bg-[var(--accent-coral)] shadow-[0_0_16px_rgba(255,107,107,0.55)]"
              />
              {data.name}
            </TransitionLink>

            <p
              className="mt-4 max-w-[34ch] text-[15.5px] leading-[1.6] text-[#a1a1aa]"
              style={{ fontFamily: 'var(--font-sora), sans-serif' }}
            >
              {data.tagline}
            </p>

            {(data.elsewhere.length > 0 || data.email) && (
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {data.elsewhere.map((link) => {
                  const Icon = socialIconFor(link.label);
                  return (
                    <a
                      key={link.id}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={link.label}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.03] text-[#c7c7ce] transition-colors duration-150 hover:border-[var(--accent-coral)]/50 hover:bg-[var(--accent-coral)]/10 hover:text-[#ededef]"
                    >
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </a>
                  );
                })}
                {data.email && (
                  <a
                    href={data.email.href}
                    aria-label={data.email.label}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/[0.03] text-[#c7c7ce] transition-colors duration-150 hover:border-[var(--accent-coral)]/50 hover:bg-[var(--accent-coral)]/10 hover:text-[#ededef]"
                  >
                    <Mail className="h-[18px] w-[18px]" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:justify-items-end"
          >
            <div>
              <div
                className="mb-4 text-[11.5px] font-medium uppercase tracking-[0.14em] text-[#7a7a85]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                Pages
              </div>
              <ul className="flex flex-col gap-3">
                {NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <TransitionLink
                      href={item.href}
                      className="group inline-flex items-center gap-1.5 text-[16px] font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-[var(--accent-coral)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                      style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                    >
                      {item.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div
                className="mb-4 text-[11.5px] font-medium uppercase tracking-[0.14em] text-[#7a7a85]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                Explore
              </div>
              <ul className="flex flex-col gap-3">
                {WORK_LINKS.map((item) => (
                  <li key={item.label}>
                    <TransitionLink
                      href={item.href}
                      className="inline-flex items-center gap-1 text-[16px] font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-[var(--accent-coral)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                      style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                    >
                      {item.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <div
                className="mb-4 text-[11.5px] font-medium uppercase tracking-[0.14em] text-[#7a7a85]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                {data.elsewhere.length > 0 ? 'Elsewhere' : 'Direct'}
              </div>
              <ul className="flex flex-col gap-3">
                {data.elsewhere.length > 0 ? (
                  data.elsewhere.map((link) => (
                    <li key={link.id}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-1 text-[16px] font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-[var(--accent-coral)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
                        style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 opacity-45 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))
                ) : (
                  <>
                    <li>
                      <TransitionLink
                        href="/contact"
                        className="group inline-flex items-center gap-1 text-[16px] font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-[var(--accent-coral)]"
                        style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                      >
                        <span>Send a message</span>
                        <ArrowUpRight className="h-3.5 w-3.5 opacity-55" aria-hidden="true" />
                      </TransitionLink>
                    </li>
                    <li
                      className="text-[15px] text-[#8a8a93]"
                      style={{ fontFamily: 'var(--font-sora), sans-serif' }}
                    >
                      {data.location}
                    </li>
                  </>
                )}
                {data.email && (
                  <li>
                    <a
                      href={data.email.href}
                      className="inline-flex items-center gap-1 text-[16px] font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-[var(--accent-coral)] break-all"
                      style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                    >
                      Email
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </nav>
        </div>

        {/* Copyright / meta row just like Lumen Studio */}
        <div
          className="mt-14 flex flex-col gap-2 border-t border-white/[0.07] pt-6 text-[13px] text-[#8a8a93] sm:flex-row sm:items-center sm:justify-between"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
        >
          <div>
            © {data.year} {data.name}.
            {data.location ? ` · ${data.location}` : ''}
          </div>
          <div className="flex items-center gap-2 text-[#8a8a93]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-coral)]" aria-hidden="true" />
            <span>{data.footerNote}</span>
          </div>
        </div>
      </div>

      {/* Monumental Stipple Peak Stage with parallax name tucked inside */}
      <div className="relative h-[260px] sm:h-[360px] md:h-[440px] lg:h-[500px] w-full overflow-hidden select-none">
        {/* Back cream stipple spire + sky grain */}
        <motion.div
          style={{ y: backY, x: backX }}
          className="pointer-events-none absolute -inset-x-6 -top-12 bottom-[-24px] z-0 will-change-transform"
        >
          <StipplePeakCanvas layer="back" seed={2401} />
        </motion.div>

        {/* Subtle warm base vignette blending into the edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-28 bg-gradient-to-b from-[#0a0a0c] to-transparent"
        />

        {/* Giant wordmark tucked behind the foreground crest */}
        <motion.div
          style={{ y: nameY, x: nameX }}
          className="absolute inset-x-0 bottom-[26%] sm:bottom-[14%] z-10 flex items-end justify-center px-3 sm:px-5 will-change-transform"
        >
          <motion.span
            style={{
              y: namePointerY,
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(34px, 8.9vw, 158px)',
              lineHeight: 0.84,
              letterSpacing: '-0.052em',
              fontWeight: 600,
              textShadow: '0 10px 44px rgba(0, 0, 0, 0.7)',
            }}
            className="whitespace-nowrap text-[#f8f6f0]"
          >
            {data.name}
          </motion.span>
        </motion.div>

        {/* Foreground dark stippled peak crest rising IN FRONT of the bottom-center letters */}
        <motion.div
          style={{ y: frontY, x: frontX }}
          className="pointer-events-none absolute -inset-x-6 bottom-[-18px] z-20 h-[60%] sm:h-[66%] will-change-transform"
        >
          <StipplePeakCanvas layer="front" seed={2401} />
        </motion.div>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------------------- */
/* VARIANT B — LAYERED RIDGE (Lumen x shadcnspace silhouette)                 */
/* -------------------------------------------------------------------------- */

function VariantBLayeredRidge({
  profile,
  contactLinks,
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const data = getFooterData(profile, contactLinks);
  const footerRef = useRef<HTMLElement>(null);
  const {
    prefersReduced,
    progress,
    pointerX,
    onPointerMove,
    onPointerLeave,
  } = usePeakParallax(footerRef);

  const farRidgeY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [20, -14]);
  const nameY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [58, -12]);
  const frontRidgeY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [-10, 8]);
  const nameX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [-12, 12]);
  const midX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [10, -10]);

  return (
    <footer
      ref={footerRef}
      data-pdf-hide="true"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative z-10 mt-[110px] overflow-x-clip border-t border-white/[0.08] bg-[#0b0b0e] text-[#ededef]"
    >
      {/* Ruled editorial header + oversized numbered navigation */}
      <div className="mx-auto max-w-[1320px] px-6 sm:px-10 pt-14 sm:pt-18">
        <div className="flex flex-col gap-6 border-b border-white/[0.09] pb-10 md:flex-row md:items-end md:justify-between">
          <div>
            <TransitionLink
              href="/"
              className="text-[22px] font-semibold tracking-[-0.03em] text-[#ededef]"
              style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
            >
              {data.name}
              <span className="text-[var(--accent-coral)]">.</span>
            </TransitionLink>
            <p className="mt-2 max-w-[44ch] text-[15.5px] leading-[1.55] text-[#a1a1aa]">
              {data.tagline}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data.elsewhere.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.03] px-4 text-[14px] font-medium text-[#d4d4d8] transition-colors hover:border-[var(--accent-coral)]/50 hover:text-[var(--accent-coral)]"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
              >
                {link.label}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              </a>
            ))}
            {data.email && (
              <a
                href={data.email.href}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--accent-coral)]/40 bg-[var(--accent-coral)]/10 px-4 text-[14px] font-medium text-[var(--accent-coral)] transition-colors hover:bg-[var(--accent-coral)] hover:text-[#12080a]"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                Email
              </a>
            )}
          </div>
        </div>

        {/* Bold numbered horizontal nav row — unmistakable scale */}
        <nav
          aria-label="Footer navigation"
          className="grid grid-cols-2 border-b border-white/[0.09] sm:grid-cols-3 lg:grid-cols-5"
        >
          {NAV_ITEMS.map((item, idx) => (
            <TransitionLink
              key={item.href}
              href={item.href}
              className={`group flex flex-col justify-between gap-4 py-7 pr-4 transition-colors hover:bg-white/[0.025] sm:py-8 ${
                idx > 0 ? 'lg:border-l lg:border-white/[0.07] lg:pl-6' : ''
              }`}
            >
              <span
                className="text-[11px] tracking-[0.14em] text-[#71717a] transition-colors group-hover:text-[var(--accent-coral)]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
              >
                {item.num}
              </span>
              <span
                className="inline-flex items-center justify-between text-[22px] sm:text-[26px] font-semibold tracking-[-0.03em] text-[#ededef] transition-transform duration-200 group-hover:translate-x-1"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
              >
                {item.label}
                <ArrowUpRight className="h-4 w-4 text-[var(--accent-coral)] opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
              </span>
            </TransitionLink>
          ))}
        </nav>
      </div>

      {/* Layered Grain-Textured Alpine Ridges + Tucked Wordmark */}
      <div className="relative mt-6 h-[270px] sm:h-[360px] md:h-[430px] w-full overflow-hidden select-none">
        {/* Seamless full-stage film grain overlay (avoids clipped SVG filter bands) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[25] h-full w-full opacity-[0.14] mix-blend-overlay"
        >
          <filter id="ridge-grain-24" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="2"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter="url(#ridge-grain-24)" />
        </svg>

        <svg className="absolute h-0 w-0" aria-hidden="true">
          <defs>
            <linearGradient id="ridge-far-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2a222f" />
              <stop offset="100%" stopColor="#121116" />
            </linearGradient>
            <linearGradient id="ridge-front-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f1b24" />
              <stop offset="32%" stopColor="#100f13" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>
            <linearGradient id="ridge-coral-rim" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,107,107,0)" />
              <stop offset="35%" stopColor="rgba(255,107,107,0.55)" />
              <stop offset="52%" stopColor="rgba(245,233,216,0.92)" />
              <stop offset="70%" stopColor="rgba(255,107,107,0.5)" />
              <stop offset="100%" stopColor="rgba(255,107,107,0)" />
            </linearGradient>
          </defs>
        </svg>

        {/* Back mountain range */}
        <motion.svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          style={{ y: farRidgeY }}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 bottom-[-16px] z-0 h-[96%] w-[calc(100%+48px)] will-change-transform"
        >
          <path
            d="M0,330 L120,270 L240,305 L380,195 L490,235 L620,90 L700,145 L775,52 L855,175 L965,130 L1100,220 L1235,180 L1350,255 L1440,220 L1440,420 L0,420 Z"
            fill="url(#ridge-far-grad)"
          />
          <path
            d="M0,330 L120,270 L240,305 L380,195 L490,235 L620,90 L700,145 L775,52 L855,175 L965,130 L1100,220 L1235,180 L1350,255 L1440,220"
            fill="none"
            stroke="rgba(241,231,214,0.28)"
            strokeWidth="1.5"
          />
        </motion.svg>

        {/* Monumental Name between back ridge and front ridge */}
        <motion.div
          style={{ y: nameY, x: nameX }}
          className="absolute inset-x-0 bottom-[32%] sm:bottom-[26%] z-10 flex items-end justify-center px-3 will-change-transform"
        >
          <span
            style={{
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(34px, 9.0vw, 160px)',
              lineHeight: 0.84,
              letterSpacing: '-0.052em',
              fontWeight: 700,
              textShadow: '0 8px 36px rgba(0, 0, 0, 0.55)',
            }}
            className="whitespace-nowrap text-[#f5f3ee]"
          >
            {data.name}
          </span>
        </motion.div>

        {/* Foreground ridge cleanly tucking lower strokes + center crest of the name */}
        <motion.svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          style={{ y: frontRidgeY, x: midX }}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 bottom-[-14px] z-20 h-[62%] w-[calc(100%+48px)] will-change-transform"
        >
          <path
            d="M0,340 L165,280 L300,310 L445,248 L540,208 L645,165 L715,120 L810,218 L930,185 L1075,252 L1220,218 L1360,285 L1440,260 L1440,420 L0,420 Z"
            fill="url(#ridge-front-grad)"
          />
          <path
            d="M0,340 L165,280 L300,310 L445,248 L540,208 L645,165 L715,120 L810,218 L930,185 L1075,252 L1220,218 L1360,285 L1440,260"
            fill="none"
            stroke="url(#ridge-coral-rim)"
            strokeWidth="2"
          />
        </motion.svg>

        {/* Utility footer strip anchored over the dark base */}
        <div
          className="absolute inset-x-0 bottom-0 z-30 mx-auto flex max-w-[1320px] flex-col gap-1 px-6 sm:px-10 py-5 text-[12px] text-[#8a8a93] sm:flex-row sm:items-center sm:justify-between"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
        >
          <span>© {data.year} {data.name} — {data.location}</span>
          <span>{data.footerNote}</span>
        </div>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------------------- */
/* VARIANT C — MONOLITH SPLIT                                                 */
/* -------------------------------------------------------------------------- */

function VariantCMonolithSplit({
  profile,
  contactLinks,
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const data = getFooterData(profile, contactLinks);
  const footerRef = useRef<HTMLElement>(null);
  const {
    prefersReduced,
    progress,
    pointerX,
    onPointerMove,
    onPointerLeave,
  } = usePeakParallax(footerRef);

  const backY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [20, -16]);
  const textY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [42, -16]);
  const frontY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [-12, 12]);
  const textX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [-10, 10]);

  const wordParts = useMemo(() => {
    const surname = data.lastName || data.name;
    if (surname.toLowerCase() === 'buddhacharya') {
      return [data.firstName.toUpperCase(), 'BUDDHA', 'CHARYA'];
    }
    return data.lastName
      ? [data.firstName.toUpperCase(), data.lastName.toUpperCase()]
      : [data.name.toUpperCase()];
  }, [data.firstName, data.lastName, data.name]);

  return (
    <footer
      ref={footerRef}
      data-pdf-hide="true"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative z-10 mt-[110px] overflow-x-clip border-t border-white/[0.08] bg-[#0a0a0c] text-[#ededef]"
    >
      <div className="mx-auto grid max-w-[1440px] lg:min-h-[620px] lg:grid-cols-[minmax(360px,0.9fr)_minmax(0,1.15fr)]">
        {/* Left editorial column with monumental vertical navigation */}
        <div className="flex flex-col justify-between px-6 sm:px-12 py-14 sm:py-16">
          <div>
            <TransitionLink
              href="/"
              className="inline-flex items-center gap-2.5 text-[18px] font-semibold tracking-[-0.02em] text-[#ededef]"
              style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-coral)]" aria-hidden="true" />
              {data.name}
            </TransitionLink>
            <p className="mt-3 max-w-[36ch] text-[15px] leading-[1.6] text-[#9b9ba6]">
              {data.tagline}
            </p>
          </div>

          <nav aria-label="Footer navigation" className="my-12 flex flex-col">
            {NAV_ITEMS.map((item) => (
              <TransitionLink
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between border-b border-white/[0.07] py-3.5 text-[28px] sm:text-[36px] font-semibold tracking-[-0.035em] text-[#d4d4d8] transition-colors duration-150 first:border-t hover:text-[#ededef]"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
              >
                <span className="flex items-baseline gap-4">
                  <span
                    className="text-[11px] font-normal tracking-[0.12em] text-[#71717a] transition-colors group-hover:text-[var(--accent-coral)]"
                    style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
                  >
                    {item.num}
                  </span>
                  <span className="transition-transform duration-200 group-hover:translate-x-1.5">
                    {item.label}
                  </span>
                </span>
                <ArrowUpRight className="h-5 w-5 text-[var(--accent-coral)] opacity-35 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
              </TransitionLink>
            ))}
          </nav>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-[#a1a1aa]">
              {data.elsewhere.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium transition-colors hover:text-[var(--accent-coral)]"
                  style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                >
                  {link.label}
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                </a>
              ))}
              {data.email && (
                <a
                  href={data.email.href}
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent-coral)] transition-opacity hover:opacity-80"
                  style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
                >
                  {data.email.value || 'Email'}
                </a>
              )}
            </div>
            <div
              className="text-[12px] text-[#71717a]"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
            >
              © {data.year} {data.name} · {data.location}
            </div>
          </div>
        </div>

        {/* Right full-height stipple monolith peak with stacked parallax wordmark */}
        <div className="relative min-h-[360px] overflow-hidden border-t border-white/[0.08] lg:border-l lg:border-t-0 select-none">
          <motion.div
            style={{ y: backY }}
            className="pointer-events-none absolute -inset-4 z-0 will-change-transform"
          >
            <StipplePeakCanvas layer="back" seed={2409} vertical />
          </motion.div>

          <motion.div
            style={{ y: textY, x: textX }}
            className="absolute inset-0 z-10 flex flex-col justify-end px-6 sm:px-10 pb-[20%] sm:pb-[15%] will-change-transform"
          >
            {wordParts.map((part, i) => (
              <span
                key={part}
                style={{
                  fontFamily: 'var(--font-space-grotesk), sans-serif',
                  fontSize: 'clamp(46px, 7.6vw, 128px)',
                  lineHeight: 0.86,
                  letterSpacing: '-0.055em',
                  fontWeight: 700,
                  marginLeft: i === 1 ? '6%' : i === 2 ? '12%' : '0%',
                  textShadow: '0 10px 40px rgba(0,0,0,0.65)',
                }}
                className={i === 0 ? 'text-[#f5f3ee]' : 'text-[#f5f3ee]/95'}
              >
                {part}
              </span>
            ))}
          </motion.div>

          <motion.div
            style={{ y: frontY }}
            className="pointer-events-none absolute -inset-x-4 bottom-[-16px] z-20 h-[44%] sm:h-[52%] will-change-transform"
          >
            <StipplePeakCanvas layer="front" seed={2409} vertical />
          </motion.div>
        </div>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------------------- */
/* VARIANT D — HIMALAYAN CONTOUR                                              */
/* -------------------------------------------------------------------------- */

function VariantDHimalayanContour({
  profile,
  contactLinks,
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const data = getFooterData(profile, contactLinks);
  const footerRef = useRef<HTMLElement>(null);
  const {
    prefersReduced,
    progress,
    pointerX,
    onPointerMove,
    onPointerLeave,
  } = usePeakParallax(footerRef);

  const firstY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [18, -14]);
  const lastY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [56, -8]);
  const contourY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [14, -18]);
  const frontY = useTransform(progress, [0, 1], prefersReduced ? [0, 0] : [-10, 10]);
  const firstX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [-10, 10]);
  const lastX = useTransform(pointerX, [-1, 1], prefersReduced ? [0, 0] : [12, -12]);

  const contourPaths = useMemo(
    () =>
      Array.from({ length: 13 }, (_, idx) => {
        const s = idx / 12;
        const baseY = 410;
        const peakY = 54 + s * 228;
        const span = 340 + s * 440;
        const shoulderL = 720 - span * 0.56;
        const shoulderR = 720 + span * 0.58;
        const subPeakY = peakY + 46 + s * 18;
        return `M${(720 - span).toFixed(0)},${baseY} L${shoulderL.toFixed(0)},${(
          peakY + 128 - s * 14
        ).toFixed(0)} L${(720 - 150 + s * 10).toFixed(0)},${(subPeakY + 16).toFixed(
          0,
        )} L720,${peakY.toFixed(0)} L${(720 + 170 - s * 12).toFixed(0)},${subPeakY.toFixed(
          0,
        )} L${shoulderR.toFixed(0)},${(peakY + 142 - s * 16).toFixed(0)} L${(
          720 + span
        ).toFixed(0)},${baseY}`;
      }),
    [],
  );

  return (
    <footer
      ref={footerRef}
      data-pdf-hide="true"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative z-10 mt-[110px] overflow-x-clip border-t border-white/[0.08] bg-[#09090b] text-[#ededef]"
    >
      {/* Centered high-scale single-row navigation */}
      <div className="relative z-20 mx-auto flex max-w-[1280px] flex-col items-center px-6 sm:px-10 pt-16 sm:pt-20 pb-8 text-center">
        <div
          className="mb-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-1.5 text-[11px] sm:text-[11.5px] tracking-[0.12em] uppercase text-[#a1a1aa]"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-coral)]" aria-hidden="true" />
          27.71° N, 85.32° E · Kathmandu
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-5"
        >
          {NAV_ITEMS.map((item, idx) => (
            <span key={item.href} className="inline-flex items-center gap-3 sm:gap-5">
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--accent-coral)]/70"
                />
              )}
              <TransitionLink
                href={item.href}
                className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[#e4e4e7] transition-colors duration-150 hover:text-[var(--accent-coral)]"
                style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
              >
                {item.label}
              </TransitionLink>
            </span>
          ))}
        </nav>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-[14.5px] text-[#9b9ba6]">
          {data.elsewhere.map((link) => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#ededef]"
              style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
            >
              {link.label}
              <ArrowUpRight className="h-3.5 w-3.5 opacity-55" aria-hidden="true" />
            </a>
          ))}
          {data.email && (
            <a
              href={data.email.href}
              className="inline-flex items-center gap-1 text-[var(--accent-coral)] transition-opacity hover:opacity-80"
              style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
            >
              {data.email.value || 'Email'}
            </a>
          )}
        </div>
      </div>

      {/* Topographic twin-peak stage with two-tier opposing parallax name */}
      <div className="relative h-[300px] sm:h-[400px] md:h-[480px] w-full overflow-hidden select-none">
        {/* Back elevation contours */}
        <motion.svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="xMidYMax slice"
          style={{ y: contourY }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-full w-full will-change-transform"
        >
          {contourPaths.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={i === 0 ? 'rgba(255,107,107,0.65)' : `rgba(237,237,239,${(0.08 + (1 - i / 12) * 0.16).toFixed(3)})`}
              strokeWidth={i === 0 ? 1.8 : 1}
            />
          ))}
          {/* Summit marker dot */}
          <circle cx="720" cy="40" r="3.5" fill="#ff6b6b" />
        </motion.svg>

        {/* Two-tier name: first name floats over upper ridge, surname tucked inside filled contour peak */}
        <div className="absolute inset-x-0 bottom-[26%] sm:bottom-[15%] z-10 flex flex-col items-center justify-end px-3">
          <motion.span
            style={{
              y: firstY,
              x: firstX,
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(36px, 7.6vw, 118px)',
              lineHeight: 0.88,
              letterSpacing: '-0.048em',
              fontWeight: 500,
              textShadow: '0 8px 34px rgba(0,0,0,0.6)',
            }}
            className="text-[#ededef]/90 will-change-transform"
          >
            {data.firstName}
          </motion.span>
          {data.lastName && (
            <motion.span
              style={{
                y: lastY,
                x: lastX,
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                fontSize: 'clamp(34px, 9.6vw, 162px)',
                lineHeight: 0.84,
                letterSpacing: '-0.055em',
                fontWeight: 700,
                textShadow: '0 10px 44px rgba(0,0,0,0.7)',
              }}
              className="whitespace-nowrap text-[#f5f3ee] will-change-transform"
            >
              {data.lastName}
            </motion.span>
          )}
        </div>

        {/* Foreground dark massif slicing across the lower-center of surname */}
        <motion.svg
          viewBox="0 0 1440 300"
          preserveAspectRatio="none"
          style={{ y: frontY }}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-6 bottom-[-10px] z-20 h-[42%] sm:h-[46%] w-[calc(100%+48px)] will-change-transform"
        >
          <path
            d="M0,255 L210,198 L385,222 L555,152 L675,92 L765,134 L860,82 L1015,180 L1190,152 L1440,228 L1440,300 L0,300 Z"
            fill="#0b0b0e"
          />
          <path
            d="M0,255 L210,198 L385,222 L555,152 L675,92 L765,134 L860,82 L1015,180 L1190,152 L1440,228"
            fill="none"
            stroke="rgba(255,107,107,0.48)"
            strokeWidth="1.5"
          />
          <path
            d="M0,275 L230,228 L410,248 L595,188 L710,142 L840,128 L1035,214 L1240,192 L1440,252"
            fill="none"
            stroke="rgba(237,237,239,0.16)"
            strokeWidth="1"
          />
        </motion.svg>

        <div
          className="absolute inset-x-0 bottom-0 z-30 mx-auto flex max-w-[1280px] flex-col gap-1 px-6 sm:px-10 py-5 text-[12px] text-[#7a7a85] sm:flex-row sm:items-center sm:justify-between"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
        >
          <span>© {data.year} {data.name}</span>
          <span>{data.footerNote}</span>
        </div>
      </div>
    </footer>
  );
}

/* -------------------------------------------------------------------------- */
/* SWITCHER HOST                                                              */
/* -------------------------------------------------------------------------- */

export function FooterPrototypes({
  profile,
  contactLinks = [],
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const searchParams = useSearchParams();
  const raw = (searchParams?.get('variant') ?? 'A').toUpperCase();
  const variant: VariantKey =
    raw === 'B' || raw === 'C' || raw === 'D' ? raw : 'A';

  return (
    <>
      {variant === 'A' && (
        <VariantALumenPeak profile={profile} contactLinks={contactLinks} />
      )}
      {variant === 'B' && (
        <VariantBLayeredRidge profile={profile} contactLinks={contactLinks} />
      )}
      {variant === 'C' && (
        <VariantCMonolithSplit profile={profile} contactLinks={contactLinks} />
      )}
      {variant === 'D' && (
        <VariantDHimalayanContour profile={profile} contactLinks={contactLinks} />
      )}
      <FooterPrototypeSwitcher variants={FOOTER_VARIANTS} current={variant} />
    </>
  );
}
