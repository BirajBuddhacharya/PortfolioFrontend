import { cn } from '@/components/lib/utils';
import type { Tag } from '../types/tag';

export function TagPill({ tag }: { tag: Tag }) {
  return (
    <span
      className="rounded-[6px] border border-white/[0.08] px-[10px] py-1 text-[11.5px]"
      style={{
        fontFamily: 'var(--font-jetbrains-mono), monospace',
        color: '#C7C7CE',
        background: 'rgba(255,255,255,0.05)',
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
