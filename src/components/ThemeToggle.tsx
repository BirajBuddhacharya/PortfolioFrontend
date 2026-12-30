"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "framer-motion";
import { Monitor, Moon, Sun, Check } from "lucide-react";
import { BlurIconSwap } from "./motion/primitives";

const THEME_OPTIONS = [
  { value: "dark", label: "Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeToggle({
  variant = "navbar",
}: {
  variant?: "navbar" | "admin";
}) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const ActiveIcon = !mounted
    ? Moon
    : resolvedTheme === "light"
      ? Sun
      : Moon;

  const currentTheme = mounted ? theme ?? "system" : "system";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Theme preference"
        aria-expanded={open}
        aria-haspopup="menu"
        title="Switch theme"
        className={
          variant === "admin"
            ? "inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-border bg-transparent transition-colors duration-150 hover:bg-[var(--hover-bg)]"
            : "inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 hover:bg-[var(--hover-bg)]"
        }
        style={{ color: "var(--dim)" }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLElement).style.color = "var(--text)";
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLElement).style.color = "var(--dim)";
        }}
      >
        <BlurIconSwap iconKey={mounted ? resolvedTheme ?? "dark" : "dark"}>
          <ActiveIcon className="h-[16px] w-[16px]" aria-hidden="true" />
        </BlurIconSwap>
      </button>

      <AnimatePresence>
      {open && (
        <motion.div
          role="menu"
          aria-label="Theme options"
          initial={{ opacity: 0, y: -6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="absolute right-0 mt-2 w-36 rounded-xl border p-1.5 z-50 origin-top-right"
          style={{
            background: "var(--surface-glass-strong)",
            borderColor: "var(--border-strong)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            boxShadow: "var(--nav-shadow)",
          }}
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const isSelected = currentTheme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  setTheme(option.value);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px] transition-colors duration-150"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: isSelected ? "var(--text)" : "var(--dim)",
                  background: isSelected ? "var(--hover-bg)" : "transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.color = "var(--text)";
                    e.currentTarget.style.background = "var(--hover-bg-subtle)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.color = "var(--dim)";
                    e.currentTarget.style.background = "transparent";
                  }
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{option.label}</span>
                </span>
                {isSelected && (
                  <Check
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--accent-coral)" }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
