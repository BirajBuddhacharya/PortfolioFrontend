'use client';

import { useEffect, useRef } from 'react';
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

const NAV_ITEMS = [
  { label: 'About', href: '/about' },
  { label: 'Projects', href: '/projects' },
  { label: 'Blog', href: '/blog' },
  { label: 'Résumé', href: '/resume' },
  { label: 'Contact', href: '/contact' },
] as const;

const EXPLORE_ITEMS = [
  { label: 'Featured Work', href: '/projects' },
  { label: 'Technical Notes', href: '/blog' },
  { label: 'Experience', href: '/resume' },
] as const;

function socialIconFor(label: string) {
  const l = label.toLowerCase();
  if (l.includes('github')) return Github;
  if (l.includes('linkedin')) return Linkedin;
  if (l.includes('twitter') || l === 'x' || l.includes('x (')) return Twitter;
  if (l.includes('mail') || l.includes('email')) return Mail;
  return Globe;
}

/** Deterministic PRNG so the stippled mountain renders identically across mounts. */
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

function backPeakProfile(x: number): number {
  const central = Math.exp(-Math.pow((x - 0.49) / 0.068, 2)) * 0.96;
  const subLeft = Math.exp(-Math.pow((x - 0.425) / 0.062, 2)) * 0.66;
  const needleRight = Math.exp(-Math.pow((x - 0.55) / 0.03, 2)) * 0.8;
  const shoulderRight = Math.exp(-Math.pow((x - 0.645) / 0.088, 2)) * 0.54;
  const leftSlope = Math.exp(-Math.pow((x - 0.32) / 0.15, 2)) * 0.4;
  const farLeft = Math.exp(-Math.pow((x - 0.14) / 0.22, 2)) * 0.22;
  const farRight = Math.exp(-Math.pow((x - 0.84) / 0.22, 2)) * 0.24;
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

/** Scaled-up foreground mountain range tucking more of the center letters behind the crest. */
function frontPeakProfile(x: number): number {
  const mainCrest = Math.exp(-Math.pow((x - 0.49) / 0.042, 2)) * 0.64;
  const leftFlank = Math.exp(-Math.pow((x - 0.375) / 0.115, 2)) * 0.48;
  const rightNeedle = Math.exp(-Math.pow((x - 0.575) / 0.052, 2)) * 0.56;
  const rightFlank = Math.exp(-Math.pow((x - 0.695) / 0.145, 2)) * 0.4;
  const leftSkirt = Math.exp(-Math.pow((x - 0.16) / 0.28, 2)) * 0.28;
  const rightSkirt = Math.exp(-Math.pow((x - 0.85) / 0.26, 2)) * 0.26;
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
  return Math.max(0, Math.min(0.78, base + ridgeTeeth * Math.min(1, base * 2.8)));
}

/** Anti-aliased radial stipple dot so subpixel parallax moves smoothly without shimmering. */
function stampDot(
  data: Uint8ClampedArray,
  bufW: number,
  bufH: number,
  cx: number,
  cy: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  a: number,
) {
  const x0 = Math.max(0, Math.floor(cx - radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const x1 = Math.min(bufW - 1, Math.ceil(cx + radius));
  const y1 = Math.min(bufH - 1, Math.ceil(cy + radius));
  const invR2 = 1 / Math.max(0.25, radius * radius);
  for (let py = y0; py <= y1; py++) {
    const dy = py + 0.5 - cy;
    const dy2 = dy * dy;
    let idx = (py * bufW + x0) * 4;
    for (let px = x0; px <= x1; px++) {
      const dx = px + 0.5 - cx;
      const dist2 = (dx * dx + dy2) * invR2;
      if (dist2 < 1) {
        const falloff = 1 - dist2;
        const alpha = (a * falloff * falloff * 255) | 0;
        // Max-blend alpha so overlapping stipple dots stay luminous without extra passes
        if (alpha > data[idx + 3]) {
          data[idx] = r;
          data[idx + 1] = g;
          data[idx + 2] = b;
          data[idx + 3] = alpha;
        }
      }
      idx += 4;
    }
  }
}

/** Anti-aliased radial stipple dot blended directly over the obsidian mountain body. */
function blendDotOver(
  data: Uint8ClampedArray,
  bufW: number,
  bufH: number,
  ridgeHeights: Float32Array,
  h: number,
  dpr: number,
  cx: number,
  cy: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  a: number,
) {
  const x0 = Math.max(0, Math.floor(cx - radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const x1 = Math.min(bufW - 1, Math.ceil(cx + radius));
  const y1 = Math.min(bufH - 1, Math.ceil(cy + radius));
  const invR2 = 1 / Math.max(0.25, radius * radius);
  for (let py = y0; py <= y1; py++) {
    const dy = py + 0.5 - cy;
    const dy2 = dy * dy;
    for (let px = x0; px <= x1; px++) {
      if (py < Math.round((h - ridgeHeights[px]) * dpr)) continue;
      const dx = px + 0.5 - cx;
      const dist2 = (dx * dx + dy2) * invR2;
      if (dist2 < 1) {
        const falloff = 1 - dist2;
        const alpha = a * falloff * falloff;
        const idx = (py * bufW + px) * 4;
        data[idx] = (data[idx] * (1 - alpha) + r * alpha) | 0;
        data[idx + 1] = (data[idx + 1] * (1 - alpha) + g * alpha) | 0;
        data[idx + 2] = (data[idx + 2] * (1 - alpha) + b * alpha) | 0;
        data[idx + 3] = 255;
      }
    }
  }
}

function StipplePeakCanvas({ layer }: { layer: 'back' | 'front' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let visible = typeof IntersectionObserver === 'undefined';
    let lastW = 0;
    let lastH = 0;
    let rafId = 0;

    const render = () => {
      if (!visible) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(rect.width * dpr);
      const ch = Math.round(rect.height * dpr);
      if (cw === lastW && ch === lastH) return;
      lastW = cw;
      lastH = ch;

      canvas.width = cw;
      canvas.height = ch;

      const w = rect.width;
      const h = rect.height;
      const rand = mulberry32(2401 + (layer === 'front' ? 999 : 0));

      const img = ctx.createImageData(cw, ch);
      const data = img.data;

      if (layer === 'back') {
        for (let i = 0; i < 1400; i++) {
          const sx = rand() * w;
          const sy = rand() * h;
          const rad = (rand() < 0.88 ? 1.4 : 1.95) * dpr;
          const nearCenter = Math.exp(-Math.pow((sx / w - 0.5) / 0.24, 2));
          const alpha = Math.min(1, (0.08 + rand() * 0.22) * (0.4 + nearCenter * 1.1));
          stampDot(data, cw, ch, sx * dpr, sy * dpr, rad, 239, 229, 212, alpha);
        }

        const cols = Math.max(220, Math.floor(w / 1.75));
        for (let c = 0; c < cols; c++) {
          const xNorm = c / (cols - 1);
          const x = xNorm * w;
          const pH = backPeakProfile(xNorm) * h * 0.96;
          const topY = h - pH;

          const sparkCount = Math.floor(4 + Math.pow(pH / h, 1.65) * 24);
          for (let s = 0; s < sparkCount; s++) {
            const lift = Math.pow(rand(), 2.0) * (h * 0.25 * (pH / h) + 26);
            const sy = topY - lift;
            if (sy < 0) continue;
            const alpha = Math.min(1, 0.28 + (1 - lift / (h * 0.28 + 26)) * 0.7);
            const rad = (rand() < 0.65 ? 1.55 : 2.15) * dpr;
            stampDot(data, cw, ch, (x + (rand() - 0.5) * 8) * dpr, sy * dpr, rad, 248, 238, 220, alpha);
          }

          for (let y = topY; y < h; y += 1.95) {
            const depth = (y - topY) / Math.max(1, pH);
            const prob = Math.min(1, Math.pow(depth, 0.42) * 1.15 + 0.2);
            if (rand() > prob) continue;
            const alpha = Math.min(1, 0.45 + depth * 0.55);
            const bright = rand() > 0.45;
            const rad = (depth > 0.55 ? 2.1 : 1.65) * dpr;
            stampDot(
              data,
              cw,
              ch,
              (x + (rand() - 0.5) * 1.6) * dpr,
              y * dpr,
              rad,
              bright ? 250 : 232,
              bright ? 240 : 217,
              bright ? 224 : 194,
              bright ? alpha : alpha * 0.94,
            );
          }
        }

        ctx.putImageData(img, 0, 0);
        return;
      }

      // Draw solid dark obsidian mountain body first, then composite stippled ridge crest in one pass.
      const ridgeHeights = new Float32Array(cw);
      for (let px = 0; px < cw; px++) {
        ridgeHeights[px] = frontPeakProfile(px / Math.max(1, cw - 1)) * h;
      }

      // Fill obsidian gradient body below ridge directly into ImageData (avoids extra clip pass)
      for (let px = 0; px < cw; px++) {
        const topPx = Math.max(0, Math.min(ch, Math.round((h - ridgeHeights[px]) * dpr)));
        for (let py = topPx; py < ch; py++) {
          const t = py / ch;
          const idx = (py * cw + px) * 4;
          if (t < 0.35) {
            const k = t / 0.35;
            data[idx] = (23 + (14 - 23) * k) | 0;
            data[idx + 1] = (21 + (13 - 21) * k) | 0;
            data[idx + 2] = (26 + (17 - 26) * k) | 0;
          } else {
            const k = (t - 0.35) / 0.65;
            data[idx] = (14 + (9 - 14) * k) | 0;
            data[idx + 1] = (13 + (9 - 13) * k) | 0;
            data[idx + 2] = (17 + (11 - 17) * k) | 0;
          }
          data[idx + 3] = 255;
        }
      }

      const cols = Math.max(180, Math.floor(w / 2.6));
      for (let c = 0; c < cols; c++) {
        const xNorm = c / (cols - 1);
        const x = xNorm * w;
        const pH = frontPeakProfile(xNorm) * h;
        const topY = h - pH;
        const centerGlow = Math.exp(-Math.pow((xNorm - 0.5) / 0.16, 2));
        for (let y = topY; y < h; y += 2.8) {
          const depth = (y - topY) / Math.max(1, pH);
          const rimBoost = Math.exp(-depth * 7.5);
          const prob = rimBoost * 0.88 + centerGlow * (1 - depth * 0.55) * 0.34 + 0.05;
          if (rand() > prob) continue;
          const alpha = Math.min(0.95, rimBoost * 0.9 + (1 - depth * 0.6) * 0.34) * 0.88;
          const rad = (rimBoost > 0.4 ? 1.95 : 1.55) * dpr;
          blendDotOver(
            data,
            cw,
            ch,
            ridgeHeights,
            h,
            dpr,
            (x + (rand() - 0.5) * 1.8) * dpr,
            y * dpr,
            rad,
            241,
            231,
            214,
            alpha,
          );
        }
      }

      const sprayCols = Math.max(90, Math.floor(w / 7));
      for (let c = 0; c < sprayCols; c++) {
        const xNorm = c / (sprayCols - 1);
        const x = xNorm * w;
        const pH = frontPeakProfile(xNorm) * h;
        const topY = h - pH;
        for (let s = 0; s < 3; s++) {
          const lift = Math.pow(rand(), 1.9) * 16;
          const rad = 1.65 * dpr;
          stampDot(
            data,
            cw,
            ch,
            (x + (rand() - 0.5) * 6) * dpr,
            (topY - lift) * dpr,
            rad,
            246,
            237,
            222,
            0.35 + rand() * 0.45,
          );
        }
      }

      ctx.putImageData(img, 0, 0);
    };

    const scheduleRender = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        render();
      });
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) {
                visible = true;
                io?.disconnect();
                scheduleRender();
              }
            },
            { rootMargin: '600px 0px' },
          )
        : null;
    io?.observe(canvas);

    const ro = new ResizeObserver(() => {
      if (visible) scheduleRender();
    });
    ro.observe(canvas);

    if (visible) scheduleRender();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      io?.disconnect();
      ro.disconnect();
    };
  }, [layer]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none block h-full w-full"
    />
  );
}

export function Footer({
  profile,
  contactLinks = [],
}: {
  profile?: Profile | null;
  contactLinks?: ContactLink[];
}) {
  const footerRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: footerRef,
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

  const backY = useTransform(smoothProgress, [0, 1], prefersReduced ? [0, 0] : [24, -10]);
  const nameY = useTransform(smoothProgress, [0, 1], prefersReduced ? [0, 0] : [38, -8]);
  const frontY = useTransform(smoothProgress, [0, 1], prefersReduced ? [0, 0] : [-12, 10]);
  const backX = useTransform(smoothPointerX, [-1, 1], prefersReduced ? [0, 0] : [-5, 5]);
  const nameX = useTransform(smoothPointerX, [-1, 1], prefersReduced ? [0, 0] : [-10, 10]);
  const frontX = useTransform(smoothPointerX, [-1, 1], prefersReduced ? [0, 0] : [14, -14]);
  const namePointerY = useTransform(smoothPointerY, [-1, 1], prefersReduced ? [0, 0] : [-5, 5]);

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReduced || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set(((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2);
    pointerY.set(((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2);
  };

  const onPointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const name = profile?.name?.trim() || 'Biraj Buddhacharya';
  const tagline =
    profile?.headline?.trim() ||
    'ML engineer & full-stack developer building calm, dependable systems.';
  const location = profile?.location?.trim() || 'Kathmandu, Nepal';
  const footerNote = profile?.footerNote?.trim() || 'Built with Next.js & curiosity.';
  const email = contactLinks.find((l) => l.label.toLowerCase() === 'email');
  const elsewhere = contactLinks.filter((l) => l.label.toLowerCase() !== 'email');
  const year = new Date().getFullYear();

  return (
    <footer
      ref={footerRef}
      data-pdf-hide="true"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative z-10 mt-[110px] overflow-hidden border-t border-white/[0.08] bg-[#0a0a0c] text-[#ededef]"
    >
      {/* Scaled-up top navigation tier */}
      <div className="relative z-20 mx-auto max-w-[1320px] px-6 sm:px-10 pt-16 sm:pt-20 pb-8">
        <div className="grid gap-12 lg:grid-cols-[minmax(280px,1.15fr)_minmax(0,2fr)] lg:gap-16">
          <div className="flex flex-col items-start">
            <TransitionLink
              href="/"
              className="inline-block text-[24px] font-semibold tracking-[-0.03em] text-[#ededef] transition-opacity hover:opacity-85"
              style={{ fontFamily: 'var(--font-space-grotesk), sans-serif' }}
            >
              {name}
            </TransitionLink>

            <p
              className="mt-4 max-w-[34ch] text-[15.5px] leading-[1.6] text-[#a1a1aa]"
              style={{ fontFamily: 'var(--font-sora), sans-serif' }}
            >
              {tagline}
            </p>

            {(elsewhere.length > 0 || email) && (
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {elsewhere.map((link) => {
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
                {email && (
                  <a
                    href={email.href}
                    aria-label={email.label}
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
                      className="inline-flex items-center gap-1.5 text-[16px] font-medium text-[#d4d4d8] transition-colors duration-150 hover:text-[var(--accent-coral)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]"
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
                {EXPLORE_ITEMS.map((item) => (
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
                {elsewhere.length > 0 ? 'Elsewhere' : 'Direct'}
              </div>
              <ul className="flex flex-col gap-3">
                {elsewhere.length > 0 ? (
                  elsewhere.map((link) => (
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
                      {location}
                    </li>
                  </>
                )}
                {email && (
                  <li>
                    <a
                      href={email.href}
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
      </div>

      {/* Stipple Peak Stage with elevated parallax name lightly tucked behind the crest */}
      <div className="relative h-[300px] sm:h-[400px] md:h-[470px] lg:h-[520px] w-full select-none">
        <motion.div
          style={{
            y: backY,
            x: backX,
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 26%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 26%)',
          }}
          className="pointer-events-none absolute -inset-x-6 -top-10 bottom-[-24px] z-0 will-change-transform"
        >
          <StipplePeakCanvas layer="back" />
        </motion.div>

        {/* Name elevated into the mid-upper peak so the scaled-up crest tucks cleanly behind center letters */}
        <motion.div
          style={{ y: nameY, x: nameX }}
          className="absolute inset-x-0 bottom-[40%] sm:bottom-[37%] z-10 flex items-end justify-center px-3 sm:px-5 will-change-transform"
        >
          <motion.span
            style={{
              y: namePointerY,
              fontFamily: 'var(--font-space-grotesk), sans-serif',
              fontSize: 'clamp(34px, 8.9vw, 158px)',
              lineHeight: 0.84,
              letterSpacing: '-0.052em',
              fontWeight: 600,
              textShadow: '0 10px 44px rgba(0, 0, 0, 0.72)',
            }}
            className="whitespace-nowrap text-[#f8f6f0]"
          >
            {name}
          </motion.span>
        </motion.div>

        <motion.div
          style={{ y: frontY, x: frontX }}
          className="pointer-events-none absolute -inset-x-6 bottom-[-18px] z-20 h-[82%] sm:h-[88%] will-change-transform"
        >
          <StipplePeakCanvas layer="front" />
        </motion.div>

        {/* Copyright / meta bar anchored flush at the bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[25] h-28 sm:h-24 bg-gradient-to-t from-[#09090b] via-[#09090b]/88 sm:via-[#09090b]/72 to-transparent"
        />
        <div
          className="absolute inset-x-0 bottom-0 z-30 mx-auto flex max-w-[1320px] flex-col gap-1.5 border-t border-white/[0.08] bg-[#09090b]/75 px-6 sm:flex-row sm:items-center sm:justify-between sm:bg-transparent sm:px-10 py-5 text-[12.5px] text-[#a1a1aa]"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
        >
          <div>
            © {year} {name}.{location ? ` · ${location}` : ''}
          </div>
          <div>{footerNote}</div>
        </div>
      </div>
    </footer>
  );
}
