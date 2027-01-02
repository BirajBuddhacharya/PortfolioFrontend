'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link, { type LinkProps } from 'next/link';
import { PrefetchKind } from 'next/dist/client/components/router-reducer/router-reducer-types';
import { MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  getNavigatorConnection,
  isInternalPrefetchableHref,
  shouldPrefetchForConnection,
} from '../../lib/prefetch';

gsap.registerPlugin(ScrollTrigger);

type TransitionPhase = 'idle' | 'exiting' | 'entering';

interface TransitionContextValue {
  navigate: (href: string) => void;
  prefetchRoute: (href: string) => void;
  phase: TransitionPhase;
  isTransitioning: boolean;
}

const TransitionContext = createContext<TransitionContextValue>({
  navigate: () => {},
  prefetchRoute: () => {},
  phase: 'idle',
  isTransitioning: false,
});

export function usePageTransition() {
  return useContext(TransitionContext);
}

export function PageStage({ children }: { children: React.ReactNode }) {
  const { phase } = usePageTransition();
  const pathname = usePathname();

  return (
    <motion.div
      key={pathname}
      initial={phase === 'entering' ? { opacity: 0, y: 34 } : false}
      animate={
        phase === 'exiting'
          ? {
              opacity: 0,
              y: -28,
              transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
            }
          : {
              opacity: 1,
              y: 0,
              transition: { duration: 0.46, ease: [0.22, 1, 0.36, 1] },
            }
      }
      style={phase === 'idle' ? { transform: 'none' } : undefined}
    >
      {children}
    </motion.div>
  );
}

export function TransitionLink({
  href,
  onClick,
  onMouseEnter,
  onFocus,
  prefetch,
  children,
  ...props
}: LinkProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: React.ReactNode;
  }) {
  const { navigate, prefetchRoute } = usePageTransition();
  const pathname = usePathname();
  const hrefStr = typeof href === 'string' ? href : href.pathname ?? '/';

  const maybePrefetch = () => {
    if (
      prefetch === false ||
      props.target === '_blank' ||
      !isInternalPrefetchableHref(hrefStr, pathname ?? '')
    ) {
      return;
    }
    prefetchRoute(hrefStr);
  };

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      props.target === '_blank' ||
      !isInternalPrefetchableHref(hrefStr, pathname ?? '')
    ) {
      return;
    }

    e.preventDefault();
    navigate(hrefStr);
  };

  return (
    <Link
      href={href}
      prefetch={prefetch ?? false}
      onClick={handleClick}
      onMouseEnter={(e) => {
        onMouseEnter?.(e);
        maybePrefetch();
      }}
      onFocus={(e) => {
        onFocus?.(e);
        maybePrefetch();
      }}
      {...props}
    >
      {children}
    </Link>
  );
}

export function MotionShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // Fade-up page transition state (exit up -> route swap -> enter up)
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const fromPathRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  // Enter new page once route has actually mounted
  useEffect(() => {
    if (
      phase !== 'exiting' ||
      fromPathRef.current === null ||
      pathname === fromPathRef.current
    ) {
      return;
    }

    fromPathRef.current = null;
    if (safetyTimerRef.current) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setPhase('entering');

    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setPhase('idle');
      ScrollTrigger.refresh();
    }, 480);
  }, [pathname, phase]);

  // Refresh ScrollTrigger cleanly after route changes settle
  useEffect(() => {
    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 140);
    const settledTimer = window.setTimeout(() => ScrollTrigger.refresh(), 460);
    return () => {
      window.clearTimeout(refreshTimer);
      window.clearTimeout(settledTimer);
    };
  }, [pathname]);

  useEffect(() => {
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      if (safetyTimerRef.current) window.clearTimeout(safetyTimerRef.current);
    };
  }, []);

  const navigate = useCallback(
    (href: string) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        router.push(href);
        return;
      }
      if (phase === 'exiting') return;
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      fromPathRef.current = pathname;
      setPhase('exiting');

      pushTimerRef.current = window.setTimeout(() => {
        pushTimerRef.current = null;
        router.push(href);
      }, 220);

      // Failsafe so content never stays hidden if navigation cancels
      safetyTimerRef.current = window.setTimeout(() => {
        safetyTimerRef.current = null;
        fromPathRef.current = null;
        setPhase('idle');
      }, 1800);
    },
    [pathname, phase, router],
  );

  const prefetchRoute = useCallback(
    (href: string) => {
      if (!shouldPrefetchForConnection(getNavigatorConnection())) return;
      router.prefetch(href, { kind: PrefetchKind.FULL });
    },
    [router],
  );

  // Subtle canvas color shift driven by [data-tone] sections
  useEffect(() => {
    const root = document.documentElement;
    const toneZones = Array.from(document.querySelectorAll<HTMLElement>('[data-tone]'));
    if (toneZones.length === 0) {
      root.style.removeProperty('--active-tone');
      return;
    }

    const applyTone = (tone: string | undefined) => {
      const varName =
        tone === 'elevated'
          ? 'var(--tone-elevated)'
          : tone === 'warm'
            ? 'var(--tone-warm)'
            : tone === 'ink'
              ? 'var(--tone-ink)'
              : 'var(--tone-base)';
      root.style.setProperty('--active-tone', varName);
    };

    const triggers: ScrollTrigger[] = [];
    const syncActiveTone = () => {
      const active = triggers.find((t) => t.isActive);
      applyTone(active ? (active.trigger as HTMLElement).dataset.tone : 'base');
    };

    for (const zone of toneZones) {
      triggers.push(
        ScrollTrigger.create({
          trigger: zone,
          start: 'top 55%',
          end: 'bottom 45%',
          // Compute bounds after pinned sections (default priority 0) add pin-spacer heights
          refreshPriority: -1,
          invalidateOnRefresh: true,
          onEnter: syncActiveTone,
          onEnterBack: syncActiveTone,
          onLeave: syncActiveTone,
          onLeaveBack: syncActiveTone,
          onRefresh: syncActiveTone,
        }),
      );
    }

    syncActiveTone();

    return () => {
      triggers.forEach((t) => t.kill());
      root.style.removeProperty('--active-tone');
    };
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <TransitionContext.Provider
        value={{ navigate, prefetchRoute, phase, isTransitioning: phase !== 'idle' }}
      >
        <div
          className="min-h-screen transition-[background-color] duration-700 ease-out"
          style={{ backgroundColor: 'var(--active-tone, var(--bg))' }}
        >
          {children}
        </div>
      </TransitionContext.Provider>
    </MotionConfig>
  );
}
