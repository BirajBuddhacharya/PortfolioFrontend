'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { parseHeadings } from '../lib/markdown';
import {
  getScrollContainer,
  getViewportMetrics,
  pickActiveHeadingSlug,
  type HeadingPosition,
} from '../lib/scrollSpy';

/**
 * "On this page" navigator for a rendered markdown body.
 * Anchors match the ids rehype-slug puts on the headings inside <Prose>.
 */
export function Toc({ content, className = '' }: { content: string; className?: string }) {
  const headings = useMemo(() => parseHeadings(content), [content]);
  const [activeSlug, setActiveSlug] = useState<string>();
  const [inContainer, setInContainer] = useState(false);
  const asideRef = useRef<HTMLElement>(null);
  const scrollContainerRef = useRef<HTMLElement | null>(null);

  const minLevel = useMemo(
    () => (headings.length ? Math.min(...headings.map((h) => h.level)) : 1),
    [headings],
  );

  // Highlight whichever heading has reached the vertical middle of the viewport/scroll container.
  useEffect(() => {
    if (!headings.length) {
      setActiveSlug(undefined);
      return;
    }

    const nodes = headings
      .map((h) => document.getElementById(h.slug))
      .filter((n): n is HTMLElement => !!n);
    if (!nodes.length) return;

    const container = getScrollContainer(asideRef.current);
    scrollContainerRef.current = container;
    setInContainer(!!container);

    const pick = () => {
      const positions: HeadingPosition[] = nodes.map((n) => ({
        slug: n.id,
        top: n.getBoundingClientRect().top,
      }));
      const next = pickActiveHeadingSlug(positions, getViewportMetrics(container));
      if (next) setActiveSlug(next);
    };

    pick();
    const rafId = requestAnimationFrame(pick);
    const scrollTarget: HTMLElement | Window = container ?? window;
    scrollTarget.addEventListener('scroll', pick, { passive: true });
    window.addEventListener('resize', pick, { passive: true });

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(pick);
      resizeObserver.observe(container ?? document.body);
    }

    return () => {
      cancelAnimationFrame(rafId);
      scrollTarget.removeEventListener('scroll', pick);
      window.removeEventListener('resize', pick);
      resizeObserver?.disconnect();
    };
  }, [headings]);

  if (!headings.length) return null;

  return (
    <aside ref={asideRef} className={className}>
      <div className={inContainer ? 'sticky top-12' : 'sticky top-[120px]'}>
        <p
          className="mb-4 text-[11px] font-bold uppercase tracking-[0.12em]"
          style={{ fontFamily: 'var(--font-jetbrains-mono), monospace', color: '#6E6E78' }}
        >
          On this page
        </p>
        <nav>
          <ol className="flex flex-col border-l" style={{ borderColor: 'rgba(255,255,255,0.09)' }}>
            {headings.map((h) => {
              const active = h.slug === activeSlug;
              return (
                <li key={`${h.slug}-${h.offset}`}>
                  <a
                    href={`#${h.slug}`}
                    title={h.text}
                    onClick={(e) => {
                      setActiveSlug(h.slug);
                      if (scrollContainerRef.current) {
                        e.preventDefault();
                        document
                          .getElementById(h.slug)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    className="-ml-px block truncate border-l py-1 pr-2 text-[12.5px] transition-colors duration-150"
                    style={{
                      fontFamily: 'var(--font-jetbrains-mono), monospace',
                      paddingLeft: 12 + (h.level - minLevel) * 12,
                      borderColor: active ? '#FF6B6B' : 'transparent',
                      color: active ? '#EDEDEF' : '#8A8A93',
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget;
                      el.style.color = '#EDEDEF';
                      el.style.borderColor = '#FF6B6B';
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget;
                      el.style.color = active ? '#EDEDEF' : '#8A8A93';
                      el.style.borderColor = active ? '#FF6B6B' : 'transparent';
                    }}
                  >
                    {h.text}
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </aside>
  );
}
