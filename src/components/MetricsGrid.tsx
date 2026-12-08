'use client';

export interface MetricItem {
  value: string;
  label: string;
}

const DELIMITERS = ['|', ' : ', ' -> ', ' — ', ' – ', ' - '] as const;

function splitDelimitedLine(line: string): MetricItem | null {
  for (const delim of DELIMITERS) {
    const idx = line.indexOf(delim);
    if (idx !== -1) {
      const value = line.slice(0, idx).trim();
      const label = line.slice(idx + delim.length).trim();
      if (value || label) return { value: value || label, label: value ? label : '' };
    }
  }
  return null;
}

export function parseMetricsBlock(raw: string): MetricItem[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((item) => {
            if (!item || typeof item !== 'object') return null;
            const obj = item as Record<string, unknown>;
            const value = String(obj.value ?? obj.title ?? '').trim();
            const label = String(obj.label ?? obj.subtitle ?? obj.description ?? '').trim();
            return value || label ? { value: value || label, label: value ? label : '' } : null;
          })
          .filter((item): item is MetricItem => item !== null);
      }
    } catch {
      // Fall through to line-based parsing
    }
  }

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const nonCommentLines = lines.filter((l) => {
    const t = l.trim();
    return !t.startsWith('//') && !t.startsWith('%%');
  });

  const nonEmpty = nonCommentLines
    .map((l) => l.trim().replace(/^[-*]\s+/, ''))
    .filter(Boolean);

  if (nonEmpty.length === 0) return [];

  const hasDelimitedLine = nonEmpty.some((l) =>
    DELIMITERS.some((d) => l.includes(d)),
  );

  // Key-value blocks or 2-line stanzas separated by blank lines
  if (!hasDelimitedLine) {
    const blocks = nonCommentLines
      .join('\n')
      .split(/\n\s*\n+/)
      .map((block) =>
        block
          .split('\n')
          .map((l) => l.trim().replace(/^[-*]\s+/, ''))
          .filter(Boolean),
      )
      .filter((block) => block.length > 0);

    if (blocks.length > 1 || blocks[0]?.some((l) => /^(value|title|label|subtitle)\s*:/i.test(l))) {
      return blocks
        .map((block) => {
          const kvValue = block.find((l) => /^(value|title)\s*:/i.test(l));
          const kvLabel = block.find((l) => /^(label|subtitle)\s*:/i.test(l));
          if (kvValue || kvLabel) {
            const value = kvValue ? kvValue.replace(/^(value|title)\s*:/i, '').trim() : '';
            const label = kvLabel ? kvLabel.replace(/^(label|subtitle)\s*:/i, '').trim() : '';
            return value || label ? { value: value || label, label: value ? label : '' } : null;
          }
          const value = block[0] ?? '';
          const label = block.slice(1).join(' ').trim();
          return value ? { value, label } : null;
        })
        .filter((item): item is MetricItem => item !== null);
    }
  }

  return nonEmpty
    .map((line) => splitDelimitedLine(line) ?? { value: line, label: '' })
    .filter((item) => item.value.length > 0);
}

export function MetricsGrid({ code }: { code: string }) {
  const items = parseMetricsBlock(code);

  if (items.length === 0) {
    return (
      <div className="my-6 rounded-[18px] border border-border bg-[var(--surface)] px-6 py-5 font-mono text-[12px] text-[var(--dim)]">
        Metrics block: add one card per line as <span className="text-[var(--text)]">Value | Label</span>
      </div>
    );
  }

  return (
    <div className="my-6 overflow-hidden rounded-[18px] border border-border bg-[var(--surface)]">
      <div
        className="-mb-[1px] -mr-[1px] grid"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}
      >
        {items.map((m, i) => (
          <div
            key={`${m.value}-${m.label}-${i}`}
            className="border-b border-r border-border bg-[var(--surface)] p-[26px]"
          >
            <div
              className="text-[32px] font-semibold leading-tight"
              style={{
                fontFamily: 'var(--font-space-grotesk), sans-serif',
                letterSpacing: '-0.03em',
                color: 'var(--accent-coral)',
              }}
            >
              {m.value}
            </div>
            {m.label && (
              <div
                className="mt-2 text-[11px] uppercase tracking-[0.06em]"
                style={{
                  fontFamily: 'var(--font-jetbrains-mono), monospace',
                  color: 'var(--dim)',
                }}
              >
                {m.label}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
