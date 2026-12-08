'use client';

export function TickerSection({ items }: { items: string[] }) {
  const valid = items.filter(Boolean);
  if (valid.length === 0) return null;
  const doubled = [...valid, ...valid];

  return (
    <div
      className="overflow-hidden border-t border-b border-border py-[18px]"
      style={{ background: 'var(--surface)' }}
    >
      <div className="marquee-track flex w-max">
        {[...doubled, ...doubled].map((t, i) => (
          <span
            key={i}
            className="text-[13px] tracking-[0.04em] whitespace-nowrap"
            style={{
              fontFamily: 'var(--font-jetbrains-mono), monospace',
              color: 'var(--subtle)',
              paddingRight: '44px',
            }}
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
