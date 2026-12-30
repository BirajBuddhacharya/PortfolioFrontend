'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link, { type LinkProps } from 'next/link';
import { MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PREFETCH_ROUTES = ['/', '/about', '/projects', '/blog', '/resume', '/contact'];
const PRELOAD_MIN_MS = 700;
const PRELOAD_MAX_MS = 2200;

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type PreloaderStage = 'idle' | 'loading' | 'exiting' | 'done';

type TransitionPhase = 'idle' | 'exiting' | 'entering';

interface TransitionContextValue {
  navigate: (href: string) => void;
  phase: TransitionPhase;
  isTransitioning: boolean;
  heroReady: boolean;
}

const TransitionContext = createContext<TransitionContextValue>({
  navigate: () => {},
  phase: 'idle',
  isTransitioning: false,
  heroReady: true,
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
  children,
  ...props
}: LinkProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: React.ReactNode;
  }) {
  const { navigate } = usePageTransition();
  const pathname = usePathname();
  const hrefStr = typeof href === 'string' ? href : href.pathname ?? '/';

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
      hrefStr.startsWith('http') ||
      hrefStr.startsWith('mailto:') ||
      hrefStr.startsWith('tel:') ||
      hrefStr.startsWith('#')
    ) {
      return;
    }
    const targetPath = hrefStr.split('?')[0].split('#')[0] || '/';
    if (targetPath === pathname) return;

    e.preventDefault();
    navigate(hrefStr);
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}

export function MotionShell({
  children,
  extraPrefetchRoutes = [],
}: {
  children: React.ReactNode;
  extraPrefetchRoutes?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const extraPrefetchKey = extraPrefetchRoutes.join('|');
  const prefetchRoutes = useMemo(
    () =>
      Array.from(
        new Set([
          ...PREFETCH_ROUTES,
          ...(extraPrefetchKey ? extraPrefetchKey.split('|') : []),
        ]),
      ),
    [extraPrefetchKey],
  );

  // Page-load preloader state (synced to <html data-preloading="1"> set before first paint)
  const [preloaderStage, setPreloaderStage] = useState<PreloaderStage>('idle');
  const [loadPct, setLoadPct] = useState(0);
  const [preloadStatus, setPreloadStatus] = useState('loading fonts');

  // Fade-up page transition state (exit up -> route swap -> enter up)
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const fromPathRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  // Prefetch all public routes on mount for snappy transitions (when preloader is skipped)
  useEffect(() => {
    if (document.documentElement.dataset.preloading === '1') return;
    for (const route of prefetchRoutes) {
      router.prefetch(route);
    }
  }, [prefetchRoutes, router]);

  // Sync preloader before paint after hydration to avoid SSR mismatch and hero flash
  useIsomorphicLayoutEffect(() => {
    if (document.documentElement.dataset.preloading === '1') {
      setPreloaderStage('loading');
    } else {
      setPreloaderStage('done');
    }
  }, []);

  // Warm public routes + fonts and drive progress from real completed steps
  useEffect(() => {
    if (preloaderStage !== 'loading') return;

    let cancelled = false;
    let finishing = false;
    let raf = 0;
    let exitTimer = 0;
    let settledCount = 0;
    let displayed = 0;
    const totalSteps = prefetchRoutes.length + 1;
    const pendingRoutes = new Set(prefetchRoutes);
    const controller = new AbortController();
    const start = performance.now();
    let targetPct = 0;

    const completeStep = (route?: string) => {
      if (cancelled) return;
      settledCount += 1;
      targetPct = Math.max(targetPct, Math.round((settledCount / totalSteps) * 100));
      if (route) pendingRoutes.delete(route);
      const next = pendingRoutes.values().next().value;
      setPreloadStatus(next ? `prerendering ${next}` : 'ready');
    };

    const fontsTask = (document.fonts?.ready ?? Promise.resolve())
      .catch(() => {})
      .then(() => completeStep());

    const routeTasks = prefetchRoutes.map((route) => {
      router.prefetch(route);
      const req =
        route === pathname
          ? Promise.resolve()
          : fetch(route, { priority: 'low', signal: controller.signal }).catch(() => {});
      return req.then(() => completeStep(route));
    });

    const allDone = Promise.allSettled([fontsTask, ...routeTasks]);
    let tasksFinished = false;
    allDone.then(() => {
      tasksFinished = true;
      if (!cancelled) {
        targetPct = 100;
        setPreloadStatus('ready');
      }
    });

    const maxTimer = window.setTimeout(() => {
      tasksFinished = true;
      if (!cancelled) {
        targetPct = 100;
        setPreloadStatus('ready');
      }
    }, PRELOAD_MAX_MS);

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = Math.max(0, now - start);
      const timeCap = Math.min(100, (elapsed / PRELOAD_MIN_MS) * 100);
      const desired = Math.min(targetPct, timeCap);
      displayed += (desired - displayed) * 0.22;
      if (Math.abs(desired - displayed) < 0.4) displayed = desired;

      const rounded = Math.max(0, Math.min(100, Math.round(displayed)));
      setLoadPct(rounded);

      if (tasksFinished && elapsed >= PRELOAD_MIN_MS && rounded >= 100) {
        if (!finishing) {
          finishing = true;
          setPreloadStatus('ready');
          exitTimer = window.setTimeout(() => {
            if (cancelled) return;
            delete document.documentElement.dataset.preloading;
            setPreloaderStage('exiting');
          }, 140);
        }
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      controller.abort();
      cancelAnimationFrame(raf);
      window.clearTimeout(maxTimer);
      window.clearTimeout(exitTimer);
    };
  }, [pathname, prefetchRoutes, preloaderStage, router]);

  // Safety unmount if exit animation callback does not fire
  useEffect(() => {
    if (preloaderStage !== 'exiting') return;
    const t = window.setTimeout(() => setPreloaderStage('done'), 1200);
    return () => window.clearTimeout(t);
  }, [preloaderStage]);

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

  const heroReady = preloaderStage !== 'loading';

  return (
    <MotionConfig reducedMotion="user">
      <TransitionContext.Provider
        value={{ navigate, phase, isTransitioning: phase !== 'idle', heroReady }}
      >
        <div
          className="min-h-screen transition-[background-color] duration-700 ease-out"
          style={{ backgroundColor: 'var(--active-tone, var(--bg))' }}
        >
          {children}
        </div>

        {/* Page-load editorial preloader */}
        {preloaderStage !== 'done' && (
          <div
            key="preloader"
            data-preloader-cover={preloaderStage === 'idle' ? '' : 'active'}
            aria-hidden="true"
            className="fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden p-7 sm:p-12 pointer-events-none"
          >
            <motion.div
              initial={false}
              animate={
                preloaderStage === 'exiting'
                  ? { opacity: 0, transition: { duration: 0.7, delay: 0.26, ease: [0.22, 1, 0.36, 1] } }
                  : { opacity: 1 }
              }
              className="absolute inset-0"
              style={{ background: 'var(--bg)' }}
            />

            <motion.div
              initial={false}
              animate={
                preloaderStage === 'exiting'
                  ? { opacity: 0, transition: { duration: 0.2 } }
                  : { opacity: 1 }
              }
              className="relative z-10 flex items-center justify-between text-[11.5px] uppercase tracking-[0.16em]"
              style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
            >
              <span>Biraj Buddhacharya</span>
              <span style={{ color: 'var(--accent-coral)' }}>Portfolio</span>
            </motion.div>

            <div className="relative z-10 flex flex-1 items-center justify-center">
              <motion.div
                initial={false}
                animate={
                  preloaderStage === 'exiting'
                    ? {
                        scale: 14,
                        opacity: 0,
                        transition: { duration: 1.05, ease: [0.76, 0, 0.24, 1] },
                      }
                    : { scale: 1, opacity: 1 }
                }
                onAnimationComplete={() => {
                  if (preloaderStage === 'exiting') setPreloaderStage('done');
                }}
                className="will-change-transform text-[clamp(64px,16vw,210px)] font-semibold leading-none tracking-[-0.06em] tabular-nums"
                style={{
                  transformOrigin: '50% 50%',
                  fontFamily: 'var(--font-space-grotesk), sans-serif',
                  color: 'var(--text)',
                }}
              >
                {String(loadPct).padStart(3, '0')}
                <span style={{ color: 'var(--accent-coral)' }}>%</span>
              </motion.div>
            </div>

            <motion.div
              initial={false}
              animate={
                preloaderStage === 'exiting'
                  ? { opacity: 0, transition: { duration: 0.2 } }
                  : { opacity: 1 }
              }
              className="relative z-10 flex flex-col gap-3"
            >
              <div className="h-[2px] w-full overflow-hidden rounded-full" style={{ background: 'var(--border-color)' }}>
                <div
                  className="h-full origin-left"
                  style={{
                    background: 'var(--accent-coral)',
                    transform: `scaleX(${loadPct / 100})`,
                  }}
                />
              </div>
              <div
                className="flex items-center justify-between text-[11px] uppercase tracking-[0.14em]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
              >
                <span>{preloadStatus}</span>
                <span>{String(loadPct).padStart(3, '0')}/100</span>
              </div>
            </motion.div>
          </div>
        )}
      </TransitionContext.Provider>
    </MotionConfig>
  );
}
