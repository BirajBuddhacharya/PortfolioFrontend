"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence, useMotionValueEvent, useScroll } from "framer-motion";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/components/ui/avatar";
import type { Profile } from "../../types/profile";
import { TransitionLink } from "../motion/MotionShell";
import { BlurIconSwap } from "../motion/primitives";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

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
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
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
  const isContact =
    pathname === "/contact" || pathname?.startsWith("/contact/");
  const activeHref =
    navItems.find(
      (item) => pathname === item.href || pathname?.startsWith(`${item.href}/`),
    )?.href ?? (isContact ? "/contact" : null);

  // Measure active link in nav-local coords so scroll/hide transforms never shift the pill
  useIsomorphicLayoutEffect(() => {
    let active = true;
    const update = () => {
      if (!active) return;
      const el = activeHref
        ? navRef.current?.querySelector<HTMLAnchorElement>(`a[href="${activeHref}"]`)
        : null;
      if (!el || el.offsetWidth === 0) {
        setPill(null);
        return;
      }
      setPill({
        left: el.offsetLeft,
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
    };

    update();
    const ro = new ResizeObserver(update);
    if (navRef.current) ro.observe(navRef.current);
    document.fonts?.ready.then(update);
    return () => {
      active = false;
      ro.disconnect();
    };
  }, [activeHref, ctaLabel]);

  return (
    <div
      data-pdf-hide="true"
      className="fixed top-[22px] left-0 right-0 z-[60] flex justify-center px-4 pointer-events-none"
    >
      <motion.nav
        ref={navRef}
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: hidden ? -96 : 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="relative pointer-events-auto flex items-center gap-1 px-[7px] py-[4px] rounded-full border max-w-full"
        style={{
          background: "var(--surface-glass)",
          borderColor: "var(--border-strong)",
          backdropFilter: "blur(24px) saturate(1.6)",
          WebkitBackdropFilter: "blur(24px) saturate(1.6)",
          boxShadow: "var(--nav-shadow)",
        }}
      >
        <TransitionLink
          href="/"
          aria-label="Home"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
        >
          <Avatar>
            <AvatarImage
              src={profile?.avatarImage || "/img/avatar.png"}
              alt={profile?.name || "Biraj Buddhacharya"}
              className="object-cover object-center"
            />
            <AvatarFallback>{fallbackInitial}</AvatarFallback>
          </Avatar>
        </TransitionLink>

        <AnimatePresence>
          {pill && (
            <motion.span
              key="nav-active-pill"
              initial={{
                opacity: 0,
                x: pill.left,
                y: pill.top,
                width: pill.width,
                height: pill.height,
              }}
              animate={{
                opacity: 1,
                x: pill.left,
                y: pill.top,
                width: pill.width,
                height: pill.height,
              }}
              exit={{ opacity: 0 }}
              transition={{
                type: "spring",
                stiffness: 400,
                damping: 32,
                opacity: { duration: 0.15 },
              }}
              className="pointer-events-none hidden sm:block absolute top-0 left-0 rounded-full z-0"
              style={{ background: "var(--hover-bg)" }}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

        {/* Desktop nav links */}
        <div className="hidden sm:flex items-center gap-0.5">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname?.startsWith(`${item.href}/`);
            return (
              <TransitionLink
                key={item.id}
                href={item.href}
                className={`relative z-10 inline-flex min-h-[40px] items-center px-3 py-[8px] rounded-full text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] ${
                  isActive
                    ? "text-[var(--text)]"
                    : "text-[var(--dim)] hover:text-[var(--text)] hover:bg-[var(--hover-bg-subtle)]"
                }`}
                style={{
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                  letterSpacing: "-0.01em",
                }}
              >
                {item.label}
              </TransitionLink>
            );
          })}
        </div>

        {/* Desktop CTA */}
        <TransitionLink
          href="/contact"
          aria-current={isContact ? "page" : undefined}
          className={`relative z-10 hidden sm:inline-flex min-h-[40px] items-center ml-[6px] px-4 py-[9px] rounded-full text-[12.5px] transition-[background-color,color,transform] duration-150 active:scale-[0.96] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] ${
            isContact
              ? "font-normal text-[var(--text)]"
              : "font-semibold bg-[var(--accent-coral)] hover:bg-[var(--accent-coral-hover)] text-[var(--accent-coral-fg)]"
          }`}
          style={{
            fontFamily: "var(--font-jetbrains-mono), monospace",
            letterSpacing: "-0.1px",
          }}
        >
          {ctaLabel}
        </TransitionLink>

        {/* Mobile hamburger (44x44 minimum tap target) */}
        <button
          type="button"
          className="sm:hidden ml-1 w-11 h-11 flex items-center justify-center rounded-full text-[16px] transition-colors duration-150"
          style={{ color: "var(--dim)", background: "transparent" }}
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
        >
          <BlurIconSwap iconKey={mobileOpen ? "close" : "menu"}>
            {mobileOpen ? (
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </BlurIconSwap>
        </button>
      </motion.nav>

      {/* Mobile dropdown */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto absolute top-[68px] left-4 right-4 rounded-2xl border p-3 flex flex-col gap-1"
            style={{
              background: "var(--surface-glass-strong)",
              borderColor: "var(--border-strong)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
            }}
          >
            {navItems.map((item) => {
              const isActive =
                pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <TransitionLink
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-3 min-h-[44px] flex items-center rounded-xl text-[14px] transition-colors duration-150"
                  style={{
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    color: isActive ? "var(--text)" : "var(--dim)",
                    background: isActive ? "var(--hover-bg)" : "transparent",
                  }}
                >
                  {item.label}
                </TransitionLink>
              );
            })}
            <TransitionLink
              href="/contact"
              aria-current={isContact ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              className={`mt-1 px-4 py-3 min-h-[44px] flex items-center justify-center rounded-xl text-[14px] transition-colors duration-150 ${
                isContact
                  ? "font-normal text-[var(--text)] bg-[var(--hover-bg)]"
                  : "font-semibold text-[var(--accent-coral-fg)] bg-[var(--accent-coral)]"
              }`}
              style={{
                fontFamily: "var(--font-jetbrains-mono), monospace",
              }}
            >
              {ctaLabel}
            </TransitionLink>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
