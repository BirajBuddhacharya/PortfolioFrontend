"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  BadgeCheck,
  BriefcaseBusiness,
  Cpu,
  GraduationCap,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import type { ResumeSection } from "../../../types/resume";
import { ScrollReveal } from "./ScrollReveal";
import { ZigZagConnector } from "./ZigZagConnector";
import { MaskRise, ScrambleText } from "../../../components/motion/primitives";

export interface ResumeRow {
  id: string;
  title: string;
  organization: string;
  period: string;
  location: string;
  body: string;
  points: string[];
}

export interface ResumeBlock {
  section: ResumeSection;
  label: string;
  rows: ResumeRow[];
}

const SECTION_META: Record<
  ResumeSection,
  { icon: LucideIcon; slug: string; singular: string }
> = {
  EXPERIENCE: { icon: BriefcaseBusiness, slug: "experience", singular: "role" },
  EDUCATION: { icon: GraduationCap, slug: "education", singular: "degree" },
  CERTIFICATION: { icon: BadgeCheck, slug: "certifications", singular: "credential" },
  SKILL: { icon: Cpu, slug: "skills", singular: "group" },
};

function parseSkillChips(body: string): string[] | null {
  if (!body.includes(",")) return null;
  const parts = body
    .split(/,(?![^(]*\))/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length >= 2 ? parts : null;
}

interface TimelineEntryProps {
  row: ResumeRow;
  section: ResumeSection;
  side: "left" | "right";
  prefersReducedMotion: boolean;
}

function TimelineEntry({
  row,
  section,
  side,
  prefersReducedMotion,
}: TimelineEntryProps) {
  const hasPoints = row.points.length > 0;
  const isCurrent = /present/i.test(row.period);
  const skillChips = section === "SKILL" ? parseSkillChips(row.body) : null;
  const isRightRail = side === "right";

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
      className="relative min-w-0 border-b border-border/60 pb-7 last:border-b-0 last:pb-2"
    >
      {/* Milestone node on the timeline rail */}
      <div
        aria-hidden="true"
        className={
          isRightRail
            ? "pointer-events-none absolute top-[8px] left-[-45px] flex items-center md:left-auto md:right-[-59px]"
            : "pointer-events-none absolute top-[8px] left-[-45px] md:left-[-59px] flex items-center"
        }
      >
        <span
          className="relative z-10 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 bg-[var(--bg)]"
          style={{
            borderColor: isCurrent ? "var(--accent-coral)" : "var(--border-strong)",
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              background: isCurrent ? "var(--accent-coral)" : "var(--subtle)",
            }}
          />
        </span>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <h3
              className="m-0 text-[18px] sm:text-[20px] font-semibold leading-snug"
              style={{
                fontFamily: "var(--font-space-grotesk), sans-serif",
                letterSpacing: "-0.02em",
                color: "var(--text)",
              }}
            >
              {row.title}
            </h3>
            {(row.organization || row.location) && (
              <div
                className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--dim)",
                }}
              >
                {row.organization && <span>{row.organization}</span>}
                {row.organization && row.location && (
                  <span aria-hidden="true" style={{ color: "var(--faint)" }}>
                    ·
                  </span>
                )}
                {row.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{row.location}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {row.period && (
            <span
              className="shrink-0 rounded-full border px-3 py-1 text-[11px] leading-none tabular-nums"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                borderColor: "var(--border-strong)",
                color: "var(--text-muted)",
                background: "transparent",
              }}
            >
              {row.period}
            </span>
          )}
        </div>

        {skillChips ? (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {skillChips.map((chip) => (
              <span
                key={chip}
                className="rounded-lg border border-border px-2.5 py-1 text-[12px]"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--text-secondary)",
                  background: "var(--surface)",
                }}
              >
                {chip}
              </span>
            ))}
          </div>
        ) : row.body ? (
          <ScrollReveal
            text={row.body}
            as="p"
            className="mt-3 mb-0 text-[14.5px] leading-[1.7]"
            style={
              {
                color: "var(--dim)",
                textWrap: "pretty",
              } as React.CSSProperties
            }
          />
        ) : null}

        {hasPoints && (
          <ul
            className="mt-3.5 mb-0 list-none pl-0 space-y-2.5 text-[14.5px] leading-[1.7]"
            style={
              {
                color: "var(--dim)",
                textWrap: "pretty",
              } as React.CSSProperties
            }
          >
            {row.points.map((pt, k) => (
              <li key={k} className="relative pl-5">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-[0.62em] h-1.5 w-1.5 rounded-full"
                  style={{ background: "var(--subtle)" }}
                />
                <ScrollReveal text={pt} as="span" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.article>
  );
}

interface TimelineSectionProps {
  block: ResumeBlock;
  index: number;
  prefersReducedMotion: boolean;
}

function TimelineSection({
  block,
  index,
  prefersReducedMotion,
}: TimelineSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const side: "left" | "right" = index % 2 === 0 ? "left" : "right";
  const isRightRail = side === "right";
  const meta = SECTION_META[block.section];
  const Icon = meta.icon;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 68%", "end 62%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 26,
    mass: 0.35,
  });

  const nodeActiveOpacity = useTransform(smoothProgress, [0, 0.08], [0, 1]);

  return (
    <section
      ref={sectionRef}
      id={`section-${meta.slug}`}
      aria-labelledby={`heading-${meta.slug}`}
      className="relative scroll-mt-[110px]"
    >
      <div
        className={
          isRightRail
            ? "grid grid-cols-[44px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_56px] gap-x-4 md:gap-x-6"
            : "grid grid-cols-[44px_minmax(0,1fr)] md:grid-cols-[56px_minmax(0,1fr)] gap-x-4 md:gap-x-6"
        }
      >
        {/* Rail column */}
        <div
          className={
            isRightRail
              ? "relative flex flex-col items-center md:order-2"
              : "relative flex flex-col items-center"
          }
        >
          {/* Section Icon Node */}
          <div
            className="relative z-10 flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)]"
            style={{ background: "var(--surface)" }}
          >
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-px rounded-full border"
              style={{
                borderColor: "var(--accent-coral)",
                opacity: prefersReducedMotion ? 1 : nodeActiveOpacity,
              }}
            />
            <Icon
              className="h-[18px] w-[18px] md:h-5 md:w-5"
              strokeWidth={1.75}
              style={{ color: "var(--accent-coral)" }}
              aria-hidden="true"
            />
          </div>

          {/* Vertical track + progressive coral accent bar */}
          <div
            aria-hidden="true"
            className="relative flex-1 w-[2px] min-h-[32px]"
            style={{ background: "var(--border-strong)" }}
          >
            <motion.div
              className="absolute inset-x-[-0.25px] top-0 bottom-0 origin-top rounded-full"
              style={{
                background: "var(--accent-coral)",
                scaleY: prefersReducedMotion ? 1 : smoothProgress,
                boxShadow: "0 0 12px color-mix(in srgb, var(--accent-coral) 45%, transparent)",
              }}
            />
          </div>
        </div>

        {/* Section Header + Entries */}
        <div
          className={
            isRightRail
              ? "min-w-0 pb-6 md:order-1 md:pb-4"
              : "min-w-0 pb-6 md:pb-4"
          }
        >
          <div
            className={
              isRightRail
                ? "mb-7 flex flex-wrap items-baseline justify-between gap-3 pt-1.5 md:flex-row-reverse"
                : "mb-7 flex flex-wrap items-baseline justify-between gap-3 pt-1.5"
            }
          >
            <ScrollReveal
              id={`heading-${meta.slug}`}
              text={block.label}
              as="h2"
              className="m-0 text-[24px] sm:text-[28px] font-semibold leading-tight"
              style={{
                fontFamily: "var(--font-space-grotesk), sans-serif",
                letterSpacing: "-0.03em",
                color: "var(--text)",
              }}
            />

            <span
              className="text-[11.5px] uppercase tracking-[0.1em] tabular-nums"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--subtle)",
              }}
            >
              {block.rows.length}{" "}
              {block.rows.length === 1 ? meta.singular : `${meta.singular}s`}
            </span>
          </div>

          <div className="flex flex-col gap-7">
            {block.rows.map((row) => (
              <TimelineEntry
                key={row.id}
                row={row}
                section={block.section}
                side={side}
                prefersReducedMotion={prefersReducedMotion}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ResumeView({ blocks }: { blocks: ResumeBlock[] }) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  return (
    <div
      style={{
        background: "var(--bg)",
        color: "var(--text)",
        minHeight: "100vh",
        overflowX: "clip",
      }}
    >
      <main className="relative z-10 max-w-[960px] mx-auto px-4 sm:px-7 pt-[120px] sm:pt-[156px] pb-16">
        {/* Header — matches /about, /projects, /blog, /contact appear animation */}
        <header className="mb-12 sm:mb-16 border-b border-border pb-8">
          <div className="flex items-end justify-between gap-5 flex-wrap">
            <div className="min-w-0">
              <div
                className="text-[12px] uppercase tracking-[0.14em] mb-4"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--accent-coral)",
                }}
              >
                <ScrambleText text="résumé" />
              </div>
              <h1
                className="m-0"
                style={{
                  fontFamily: "var(--font-space-grotesk), sans-serif",
                  fontSize: "clamp(40px, 6.8vw, 84px)",
                  lineHeight: 0.98,
                  letterSpacing: "-0.045em",
                  fontWeight: 600,
                  color: "var(--text)",
                }}
              >
                <MaskRise delay={0.05} duration={0.72}>
                  The short version
                  <span style={{ color: "var(--accent-coral)" }}>.</span>
                </MaskRise>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="/cv/download"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-[22px] py-[12px] rounded-[11px] border border-[var(--border-strong)] text-[12.5px] transition-colors duration-200 cursor-pointer hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus-visible:outline-2 focus-visible:outline-[var(--accent-coral)] focus-visible:outline-offset-2"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--text)",
                  background: "transparent",
                }}
              >
                <span>Download PDF</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <ScrollReveal
            text="Roles, education, credentials, and tools laid out along a scrollable timeline."
            as="p"
            className="mt-5 mb-0 max-w-[60ch] text-[15px] leading-[1.65]"
            style={{ color: "var(--dim)" }}
          />

          {blocks.length > 0 && (
            <nav
              aria-label="Resume sections"
              className="mt-6 flex flex-wrap gap-2"
            >
              {blocks.map((block) => {
                const meta = SECTION_META[block.section];
                return (
                  <a
                    key={block.section}
                    href={`#section-${meta.slug}`}
                    className="inline-flex items-center rounded-full border border-border px-3 py-1.5 text-[11.5px] transition-colors duration-150 hover:border-[var(--accent-coral)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent-coral)] focus-visible:outline-offset-2"
                    style={{
                      fontFamily: "var(--font-jetbrains-mono), monospace",
                      color: "var(--text-muted)",
                      background: "var(--surface)",
                    }}
                  >
                    <span>{block.label}</span>
                  </a>
                );
              })}
            </nav>
          )}
        </header>

        {/* Progressive Zig-Zag Timeline */}
        {blocks.length === 0 ? (
          <div
            className="rounded-[16px] border border-border p-8 text-center text-[14px]"
            style={{
              background: "var(--surface)",
              color: "var(--dim)",
              fontFamily: "var(--font-jetbrains-mono), monospace",
            }}
          >
            No résumé entries available right now.
          </div>
        ) : (
          <div className="relative">
            {blocks.map((block, index) => (
              <div key={block.section}>
                <TimelineSection
                  block={block}
                  index={index}
                  prefersReducedMotion={prefersReducedMotion}
                />
                {index < blocks.length - 1 && (
                  <ZigZagConnector
                    from={index % 2 === 0 ? "left" : "right"}
                    railOffset={28}
                    height={84}
                  />
                )}
              </div>
            ))}

            {/* Terminal cap dot at the end of the final rail */}
            <div
              aria-hidden="true"
              className={
                (blocks.length - 1) % 2 === 1
                  ? "flex pl-[17px] md:pl-0 md:justify-end md:pr-[23px]"
                  : "flex pl-[17px] md:pl-[23px]"
              }
            >
              <span
                className="h-2.5 w-2.5 rounded-full border-2"
                style={{
                  borderColor: "var(--accent-coral)",
                  background: "var(--bg)",
                }}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
