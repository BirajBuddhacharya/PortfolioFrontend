'use client';

import { useMemo, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/components/lib/utils';
import type { Heading } from '../../lib/markdown';

export { parseHeadings } from '../../lib/markdown';
export type { Heading } from '../../lib/markdown';

export function HeadingExplorer({
  headings,
  activeSlug,
  onSelect,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  className,
}: {
  headings: Heading[];
  activeSlug?: string;
  onSelect: (h: Heading) => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}) {
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? uncontrolledCollapsed;
  const setCollapsed = onCollapsedChange ?? setUncontrolledCollapsed;

  const minLevel = useMemo(
    () => (headings.length ? Math.min(...headings.map((h) => h.level)) : 1),
    [headings],
  );

  if (collapsed) {
    return (
      <aside className={cn('w-9 shrink-0', className)}>
        <div className="sticky top-[81px] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-label="Expand on this page outline"
            title="Expand outline"
            className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-[var(--hover-bg-subtle)] text-[var(--dim)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <PanelLeftOpen size={14} />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className={cn('w-[200px] shrink-0', className)}>
      <div className="sticky top-[81px]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--subtle)]">
            On this page
          </p>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse on this page outline"
            title="Collapse outline"
            className="inline-flex size-6 items-center justify-center rounded-md text-[var(--subtle)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
          >
            <PanelLeftClose size={13} />
          </button>
        </div>

        {headings.length === 0 ? (
          <p className="font-mono text-[11.5px] leading-relaxed text-[var(--dim)]">
            ...
          </p>
        ) : (
          <nav>
            <ol className="flex flex-col border-l border-border">
              {headings.map((h) => {
                const active = h.slug === activeSlug;
                return (
                  <li key={`${h.slug}-${h.offset}`}>
                    <button
                      type="button"
                      onClick={() => onSelect(h)}
                      title={h.text}
                      style={{ paddingLeft: 12 + (h.level - minLevel) * 12 }}
                      className={cn(
                        '-ml-px block w-full truncate border-l py-1 pr-2 text-left font-mono text-[12px] transition-colors',
                        active
                          ? 'border-[var(--accent-coral)] text-[var(--text)]'
                          : 'border-transparent text-[var(--dim)] hover:border-[var(--accent-coral)] hover:text-[var(--text)]',
                      )}
                    >
                      {h.text}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </div>
    </aside>
  );
}
