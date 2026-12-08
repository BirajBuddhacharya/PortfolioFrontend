"use client";

import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";

export interface ResumeRow {
  title: string;
  meta: string;
  body: string;
  points?: string[];
}

export interface ResumeBlock {
  label: string;
  rows: ResumeRow[];
}

export function ResumeView({ blocks }: { blocks: ResumeBlock[] }) {
  return (
    <div
      style={{
        background: "var(--bg)",
        color: "var(--text)",
        minHeight: "100vh",
        overflowX: "hidden",
      }}
    >
      <main className="relative z-10 max-w-[900px] mx-auto px-4 sm:px-7 pt-[120px] sm:pt-[160px]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex items-end justify-between gap-5 flex-wrap mb-[44px]"
        >
          <div>
            <div
              className="text-[12px] uppercase tracking-[0.14em] mb-4"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                color: "var(--accent-coral)",
              }}
            >
              résumé
            </div>
            <h1
              className="m-0"
              style={{
                fontFamily: "var(--font-space-grotesk), sans-serif",
                fontSize: "clamp(36px, 5.6vw, 62px)",
                lineHeight: 1,
                letterSpacing: "-0.04em",
                fontWeight: 600,
                color: "var(--text)",
              }}
            >
              The short version<span style={{ color: "var(--accent-coral)" }}>.</span>
            </h1>
          </div>
          <a
            href="/cv/download"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-[22px] py-[13px] rounded-[11px] border border-[var(--border-strong)] text-[12.5px] transition-colors duration-200 cursor-pointer"
            style={{
              fontFamily: "var(--font-jetbrains-mono), monospace",
              color: "var(--text)",
              background: "transparent",
            }}
            onMouseEnter={(e) => {
              const el = e.currentTarget;
              el.style.borderColor = "var(--accent-coral)";
              el.style.color = "var(--accent-coral)";
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget;
              el.style.borderColor = "var(--border-strong)";
              el.style.color = "var(--text)";
            }}
          >
            <span>Download PDF</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </motion.div>

        {blocks.map((rb, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.6,
              delay: i * 0.08,
              ease: [0.2, 0.8, 0.2, 1],
            }}
            className="border-t border-border py-[34px]"
          >
            <div className="grid gap-4 sm:gap-[30px] items-start grid-cols-1 sm:grid-cols-[minmax(130px,190px)_1fr]">
              <div
                className="text-[12px] uppercase tracking-[0.1em] pt-1"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: "var(--accent-coral)",
                }}
              >
                {rb.label}
              </div>
              <div className="flex flex-col gap-6">
                {rb.rows.map((r, j) => (
                  <div key={j}>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-[minmax(0,1fr)_240px] sm:items-baseline">
                      <div
                        className="text-[18px] font-semibold"
                        style={{
                          fontFamily: "var(--font-space-grotesk), sans-serif",
                          letterSpacing: "-0.02em",
                          color: "var(--text)",
                        }}
                      >
                        {r.title}
                      </div>
                      {r.meta && (
                        <div
                          className="text-[11.5px] leading-relaxed tabular-nums sm:text-right"
                          style={{
                            fontFamily: "var(--font-jetbrains-mono), monospace",
                            color: "var(--dim)",
                          }}
                        >
                          {r.meta}
                        </div>
                      )}
                    </div>
                    {r.body && (
                      <div
                        className="text-[14.5px] leading-[1.7] mt-[7px]"
                        style={
                          {
                            color: "var(--dim)",
                            textWrap: "pretty",
                          } as React.CSSProperties
                        }
                      >
                        {r.body}
                      </div>
                    )}
                    {r.points && r.points.length > 0 && (
                      <ul
                        className="mt-[10px] list-disc pl-[18px] text-[14.5px] leading-[1.7] space-y-1.5 marker:text-[var(--subtle)]"
                        style={
                          {
                            color: "var(--dim)",
                            textWrap: "pretty",
                          } as React.CSSProperties
                        }
                      >
                        {r.points.map((pt, k) => (
                          <li key={k}>{pt}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        ))}

        <div className="h-5" />
      </main>
    </div>
  );
}
