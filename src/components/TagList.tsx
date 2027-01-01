'use client';

import { cn } from '@/components/lib/utils';
import type { Tag } from '../types/tag';
import { TransitionLink } from './motion/MotionShell';

const pillClassName =
  'rounded-[6px] border border-border px-[10px] py-1 text-[11.5px] text-[var(--text-muted)] bg-[var(--hover-bg-subtle)]';

export function TagPill({
  tag,
  linked = true,
}: {
  tag: Tag;
  linked?: boolean;
}) {
  if (linked && tag.slug) {
    return (
      <TransitionLink
        href={`/tags/${encodeURIComponent(tag.slug)}`}
        className={cn(
          pillClassName,
          'transition-colors duration-200 hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]',
        )}
        style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
      >
        {tag.name}
      </TransitionLink>
    );
  }

  return (
    <span
      className={pillClassName}
      style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
    >
      {tag.name}
    </span>
  );
}

export function TagList({
  tags,
  className,
  linked = true,
}: {
  tags: Tag[];
  className?: string;
  linked?: boolean;
}) {
  if (!tags?.length) return null;

  return (
    <div className={cn('flex flex-wrap gap-[6px]', className)}>
      {tags.map((tag) => (
        <TagPill key={tag.id} tag={tag} linked={linked} />
      ))}
    </div>
  );
}
