'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PrototypeVariantMeta {
  key: string;
  name: string;
}

export function FooterPrototypeSwitcher({
  variants,
  current,
}: {
  variants: readonly PrototypeVariantMeta[];
  current: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const index = Math.max(
    0,
    variants.findIndex((v) => v.key === current),
  );
  const active = variants[index] ?? variants[0];

  const selectVariant = (nextIndex: number) => {
    const wrapped = (nextIndex + variants.length) % variants.length;
    const next = variants[wrapped];
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    params.set('variant', next.key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectVariant(index - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectVariant(index + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <div
      data-pdf-hide="true"
      data-prototype-switcher="true"
      role="region"
      aria-label="Footer prototype switcher"
      className="fixed bottom-3 left-1/2 z-[90] -translate-x-1/2 flex items-center gap-0.5 rounded-full border border-white/25 bg-[#f4f4f5] px-1 py-1 text-[#111114] shadow-[0_14px_40px_rgba(0,0,0,0.55)] max-w-[calc(100vw-24px)]"
      style={{ fontFamily: 'var(--font-jetbrains-mono), monospace' }}
    >
      <button
        type="button"
        onClick={() => selectVariant(index - 1)}
        aria-label="Previous footer variant"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#111114] transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5484d]"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div className="flex items-center gap-1.5 px-2 text-[11px] sm:text-[12px] whitespace-nowrap overflow-hidden">
        <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-[#111114] px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#fafafa]">
          {active.key}
        </span>
        <span className="truncate font-medium text-[#111114]">
          {active.name}
        </span>
        <span className="hidden sm:inline text-[11px] text-[#52525b]">
          ({index + 1}/{variants.length})
        </span>
      </div>

      <button
        type="button"
        onClick={() => selectVariant(index + 1)}
        aria-label="Next footer variant"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#111114] transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5484d]"
      >
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
