"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence, useMotionValueEvent, useScroll } from "framer-motion";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/components/ui/avatar";
import type { Profile } from "../../types/profile";

const navItems = [
  { id: "about", label: "About", href: "/about" },
  { id: "projects", label: "Projects", href: "/projects" },
  { id: "blog", label: "Blog", href: "/blog" },
  { id: "resume", label: "Résumé", href: "/resume" },
];

export function Navbar({ profile }: { profile?: Profile | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();
  const lastYRef = useRef(0);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const prev = lastYRef.current;
    lastYRef.current = latest;
    if (mobileOpen || latest <= 96) {
      if (hidden) setHidden(false);
      return;
    }
    if (latest > prev + 8 && !hidden) {
      setHidden(true);
    } else if (latest < prev - 8 && hidden) {
      setHidden(false);
    }
  });

  const ctaLabel = profile?.ctaLabel || "Contact Me";
  const fallbackInitial = profile?.name?.trim()?.[0]?.toUpperCase() || "B";

  return (
    <div data-pdf-hide="true" className="fixed top-[22px] left-0 right-0 z-[60] flex justify-center px-4 pointer-events-none">
      <motion.nav
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: hidden ? -96 : 0 }}
        transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
        className="pointer-events-auto flex items-center gap-1 px-[7px] py-[4px] rounded-full border max-w-full"
        style={{
          background: "var(--surface-glass)",
          borderColor: "var(--border-strong)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          boxShadow: "var(--nav-shadow)",
        }}
      >
        <Link
          href="/"
          aria-label="Home"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
        >
          <Avatar>
            <AvatarImage src={profile?.avatarImage || "/img/avatar.png"} className="object-cover object-center" />
            <AvatarFallback>{fallbackInitial}</AvatarFallback>
          </Avatar>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden sm:flex items-center gap-0.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.id}
                href={item.href}
                className="inline-flex min-h-[40px] items-center px-3 py-[8px] rounded-full text-[13px] transition-colors duration-200"
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  color: isActive ? "var(--text)" : "var(--dim)",
                  background: isActive ? "var(--hover-bg)" : "transparent",
                  letterSpacing: "-0.01em",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    (e.target as HTMLElement).style.color = "var(--text)";
                    (e.target as HTMLElement).style.background = "var(--hover-bg)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    (e.target as HTMLElement).style.color = "var(--dim)";
                    (e.target as HTMLElement).style.background = "transparent";
                  }
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Desktop CTA */}
        <Link
          href="/contact"
          className="hidden sm:inline-flex min-h-[40px] items-center ml-[6px] px-4 py-[9px] rounded-full text-[12.5px] font-semibold transition-colors duration-200 whitespace-nowrap"
          style={{
            fontFamily: "var(--font-jetbrains-mono), monospace",
            background: "var(--accent-coral)",
            color: "var(--accent-coral-fg)",
            letterSpacing: "-0.1px",
          }}
          onMouseEnter={(e) => { (e.target as HTMLElement).style.background = "var(--accent-coral-hover)"; }}
          onMouseLeave={(e) => { (e.target as HTMLElement).style.background = "var(--accent-coral)"; }}
        >
          {ctaLabel}
        </Link>

        {/* Mobile hamburger (44x44 minimum tap target) */}
        <button
          type="button"
          className="sm:hidden ml-1 w-11 h-11 flex items-center justify-center rounded-full text-[16px] transition-colors duration-200"
          style={{ color: "var(--dim)", background: "transparent" }}
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? (
            <X className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </motion.nav>

      {/* Mobile dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto absolute top-[68px] left-4 right-4 rounded-2xl border p-3 flex flex-col gap-1"
            style={{
              background: "var(--surface-glass-strong)",
              borderColor: "var(--border-strong)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
            }}
          >
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-3 rounded-xl text-[14px] transition-colors duration-200"
                  style={{
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    color: isActive ? "var(--text)" : "var(--dim)",
                    background: isActive ? "var(--hover-bg)" : "transparent",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="mt-1 px-4 py-3 rounded-xl text-[14px] font-semibold text-center"
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
                background: "var(--accent-coral)",
                color: "var(--accent-coral-fg)",
              }}
            >
              {ctaLabel}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
