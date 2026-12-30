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
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PREFETCH_ROUTES = ['/', '/about', '/projects', '/blog', '/resume', '/contact'];
const PRELOAD_KEY = 'portfolio-preloaded-v2';

type TransitionPhase = 'idle' | 'exiting' | 'entering';

interface TransitionContextValue {
  navigate: (href: string) => void;
  phase: TransitionPhase;
  isTransitioning: boolean;
}

const TransitionContext = createContext<TransitionContextValue>({
  navigate: () => {},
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
      initial={phase === 'entering' ? { opacity: 0, y: 28 } : false}
      animate={
        phase === 'exiting'
          ? {
              opacity: 0,
              y: -28,
              transition: { duration: 0.26, ease: [0.4, 0, 0.2, 1] },
            }
          : {
              opacity: 1,
              y: 0,
              transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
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

export function MotionShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  // First-visit preloader state (runs only once per browser session)
  const [showPreloader, setShowPreloader] = useState(false);
  const [loadPct, setLoadPct] = useState(0);

  // Fade-up page transition state (exit up -> route swap -> enter up)
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const fromPathRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  // Prefetch all public routes on mount for snappy transitions
  useEffect(() => {
    for (const route of PREFETCH_ROUTES) {
      router.prefetch(route);
    }
  }, [router]);

  // First-visit preloader sequence
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    try {
      if (sessionStorage.getItem(PRELOAD_KEY)) return;
      sessionStorage.setItem(PRELOAD_KEY, '1');
    } catch {
      return;
    }

    setShowPreloader(true);
    const start = performance.now();
    const duration = 950;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      // Ease-out cubic so counter accelerates briskly then lands smoothly on 100
      const eased = 1 - Math.pow(1 - p, 3);
      setLoadPct(Math.round(eased * 100));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => setShowPreloader(false), 160);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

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
    }, 400);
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
      }, 260);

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

    const triggers = toneZones.map((zone) =>
      ScrollTrigger.create({
        trigger: zone,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => applyTone(zone.dataset.tone),
        onEnterBack: () => applyTone(zone.dataset.tone),
      }),
    );

    return () => {
      triggers.forEach((t) => t.kill());
      root.style.removeProperty('--active-tone');
    };
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <TransitionContext.Provider value={{ navigate, phase, isTransitioning: phase !== 'idle' }}>
        <div
          className="min-h-screen transition-[background-color] duration-700 ease-out"
          style={{ backgroundColor: 'var(--active-tone, var(--bg))' }}
        >
          {children}
        </div>

        {/* First-visit editorial preloader */}
        <AnimatePresence>
          {showPreloader && (
            <motion.div
              key="preloader"
              aria-hidden="true"
              initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
              exit={{
                clipPath: 'inset(0% 0% 100% 0%)',
                transition: { duration: 0.65, ease: [0.76, 0, 0.24, 1] },
              }}
              className="fixed inset-0 z-[100] flex flex-col justify-between p-7 sm:p-12 pointer-events-none"
              style={{ background: 'var(--bg)' }}
            >
              <div
                className="flex items-center justify-between text-[11.5px] uppercase tracking-[0.16em]"
                style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: 'var(--subtle)' }}
              >
                <span>Biraj Buddhacharya</span>
                <span style={{ color: 'var(--accent-coral)' }}>Portfolio</span>
              </div>

              <div className="flex flex-col gap-5">
                <div
                  className="text-[clamp(64px,16vw,210px)] font-semibold leading-none tracking-[-0.06em] tabular-nums"
                  style={{ fontFamily: 'var(--font-space-grotesk), sans-serif', color: 'var(--text)' }}
                >
                  {String(loadPct).padStart(3, '0')}
                  <span style={{ color: 'var(--accent-coral)' }}>%</span>
                </div>
                <div className="h-[2px] w-full overflow-hidden rounded-full" style={{ background: 'var(--border-color)' }}>
                  <div
                    className="h-full origin-left"
                    style={{
                      background: 'var(--accent-coral)',
                      transform: `scaleX(${loadPct / 100})`,
                    }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </TransitionContext.Provider>
    </MotionConfig>
  );
}
