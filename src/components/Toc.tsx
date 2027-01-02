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
export function Toc({
  content,
  className = '',
  hideFromPdf = false,
  focused = false,
  focusedSlug,
  onLinkClick,
}: {
  content: string;
  className?: string;
  hideFromPdf?: boolean;
  focused?: boolean;
  focusedSlug?: string;
  onLinkClick?: () => void;
}) {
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

  // Keep keyboard-focused TOC item visible inside tall/sticky sidebars.
  useEffect(() => {
    if (!focused || !focusedSlug) return;
    const el = asideRef.current?.querySelector(`a[data-slug="${CSS.escape(focusedSlug)}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [focused, focusedSlug]);

  if (!headings.length) return null;

  return (
    <aside
      ref={asideRef}
      data-reader-toc="true"
      data-focused={focused ? 'true' : undefined}
      data-pdf-hide={hideFromPdf ? 'true' : undefined}
      className={className ? `h-full ${className}` : 'h-full'}
    >
      <div className={inContainer ? 'sticky top-12' : 'sticky top-[120px]'}>
        <p
          className="mb-4 text-[11px] font-bold uppercase tracking-[0.12em]"
          style={{
            fontFamily: 'var(--font-jetbrains-mono), monospace',
            color: focused ? 'var(--accent-coral)' : 'var(--subtle)',
          }}
        >
          On this page
        </p>
        <nav aria-label="On this page">
          <ol className="flex flex-col border-l" style={{ borderColor: focused ? 'var(--border-strong)' : 'var(--border-color)' }}>
            {headings.map((h) => {
              const active = h.slug === activeSlug;
              const isKeyFocused = focused && h.slug === focusedSlug;
              return (
                <li key={`${h.slug}-${h.offset}`}>
                  <a
                    href={`#${h.slug}`}
                    title={h.text}
                    data-slug={h.slug}
                    data-active={active ? 'true' : undefined}
                    data-key-focused={isKeyFocused ? 'true' : undefined}
                    onClick={(e) => {
                      setActiveSlug(h.slug);
                      onLinkClick?.();
                      if (scrollContainerRef.current) {
                        e.preventDefault();
                        document
                          .getElementById(h.slug)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                    className={`-ml-px block truncate border-l py-1 pr-2 text-[12.5px] transition-colors duration-150 ${
                      isKeyFocused
                        ? 'rounded-r-[6px] bg-[var(--hover-bg)] ring-1 ring-inset ring-[var(--accent-coral)]'
                        : ''
                    }`}
                    style={{
                      fontFamily: 'var(--font-jetbrains-mono), monospace',
                      paddingLeft: 12 + (h.level - minLevel) * 12,
                      borderColor: active || isKeyFocused ? 'var(--accent-coral)' : 'transparent',
                      color: active || isKeyFocused ? 'var(--text)' : 'var(--dim)',
                    }}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget;
                      el.style.color = 'var(--text)';
                      el.style.borderColor = 'var(--accent-coral)';
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget;
                      el.style.color = active || isKeyFocused ? 'var(--text)' : 'var(--dim)';
                      el.style.borderColor = active || isKeyFocused ? 'var(--accent-coral)' : 'transparent';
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
