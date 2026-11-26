import { cn } from '@/components/lib/utils';
import type { Tag } from '../types/tag';

export function TagPill({ tag }: { tag: Tag }) {
  return (
    <span
      className="text-[11px] border border-[rgba(255,107,107,0.25)] px-[10px] py-1 rounded-full"
      style={{
        fontFamily: 'var(--font-jetbrains-mono), monospace',
        color: '#FF6B6B',
        background: 'rgba(255,107,107,0.08)',
      }}
    >
      {tag.name}
    </span>
  );
}

export function TagList({
  tags,
  className,
}: {
  tags: Tag[];
  className?: string;
}) {
  if (!tags?.length) return null;

  return (
    <div className={cn('flex flex-wrap gap-[6px]', className)}>
      {tags.map((tag) => (
        <TagPill key={tag.id} tag={tag} />
      ))}
    </div>
  );
}
