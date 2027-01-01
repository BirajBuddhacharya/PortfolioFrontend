'use client';

import { useCallback, useMemo } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { CalendarDays } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/components/ui/select';
import { cn } from '@/components/lib/utils';
import type { GaRange } from '../../types/analytics';
import { BORDER, MUTED, TEXT2, formField, mono } from './adminUi';

export type RangePreset = '24h' | '7d' | '14d' | '30d' | '90d' | 'custom';

const PRESETS: { value: RangePreset; label: string; days?: number }[] = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days', days: 7 },
  { value: '14d', label: 'Last 14 days', days: 14 },
  { value: '30d', label: 'Last 30 days', days: 30 },
  { value: '90d', label: 'Last 90 days', days: 90 },
  { value: 'custom', label: 'Custom range' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

const toIso = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const addDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * DAY_MS);

function presetRange(preset: RangePreset): { start: string; end: string } {
  const today = new Date();
  const end = toIso(today);

  if (preset === '24h') {
    return { start: toIso(addDays(today, -1)), end };
  }

  const days = PRESETS.find((item) => item.value === preset)?.days ?? 7;
  return { start: toIso(addDays(today, -(days - 1))), end };
}

const DEFAULT_PRESET: RangePreset = '7d';
const PRESET_VALUES = new Set<string>(PRESETS.map((item) => item.value));
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parsePreset(value: string | null): RangePreset {
  return value && PRESET_VALUES.has(value)
    ? (value as RangePreset)
    : DEFAULT_PRESET;
}

function isValidIsoDate(value: string | null): value is string {
  if (!value || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return toIso(new Date(y, m - 1, d)) === value;
}

export function useAnalyticsRange() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const preset = parsePreset(searchParams?.get('range') ?? null);
  const fallback = useMemo(() => presetRange('30d'), []);
  const rawStart = searchParams?.get('start') ?? null;
  const rawEnd = searchParams?.get('end') ?? null;
  const customStart =
    preset === 'custom' && isValidIsoDate(rawStart) ? rawStart : fallback.start;
  const customEnd =
    preset === 'custom' && isValidIsoDate(rawEnd) ? rawEnd : fallback.end;

  const updateParams = useCallback(
    (patch: { range?: RangePreset; start?: string; end?: string }) => {
      if (!pathname) return;
      // Read live location.search + replaceState synchronously so back-to-back
      // updates (e.g. changing start then end, or tab then preset) never overwrite each other.
      const params = new URLSearchParams(window.location.search);
      const nextPreset = patch.range ?? parsePreset(params.get('range'));
      if (nextPreset === DEFAULT_PRESET) {
        params.delete('range');
      } else {
        params.set('range', nextPreset);
      }
      if (nextPreset === 'custom') {
        const start =
          patch.start ??
          (isValidIsoDate(params.get('start')) ? params.get('start')! : customStart);
        const end =
          patch.end ??
          (isValidIsoDate(params.get('end')) ? params.get('end')! : customEnd);
        params.set('start', start);
        params.set('end', end);
      } else {
        params.delete('start');
        params.delete('end');
      }
      const qs = params.toString();
      window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, customStart, customEnd],
  );

  const setPreset = useCallback(
    (nextPreset: RangePreset) => {
      updateParams({ range: nextPreset });
    },
    [updateParams],
  );

  const setCustomStart = useCallback(
    (value: string) => {
      if (!isValidIsoDate(value)) return;
      updateParams({ range: 'custom', start: value });
    },
    [updateParams],
  );

  const setCustomEnd = useCallback(
    (value: string) => {
      if (!isValidIsoDate(value)) return;
      updateParams({ range: 'custom', end: value });
    },
    [updateParams],
  );

  const rangeQuery = useMemo(() => {
    const params = new URLSearchParams();
    if (preset !== DEFAULT_PRESET) {
      params.set('range', preset);
    }
    if (preset === 'custom') {
      params.set('start', customStart);
      params.set('end', customEnd);
    }
    return params.toString();
  }, [preset, customStart, customEnd]);

  const range = useMemo<GaRange>(() => {
    if (preset === 'custom') {
      return customStart > customEnd
        ? { startDate: customEnd, endDate: customStart, granularity: 'day' }
        : { startDate: customStart, endDate: customEnd, granularity: 'day' };
    }

    const { start, end } = presetRange(preset);
    return {
      startDate: start,
      endDate: end,
      granularity: preset === '24h' ? 'hour' : 'day',
    };
  }, [preset, customStart, customEnd]);

  return {
    preset,
    setPreset,
    customStart,
    setCustomStart,
    customEnd,
    setCustomEnd,
    range,
    rangeQuery,
  };
}

export function AnalyticsTimeFilter({
  preset,
  onPresetChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
}: {
  preset: RangePreset;
  onPresetChange: (value: RangePreset) => void;
  customStart: string;
  customEnd: string;
  onCustomStartChange: (value: string) => void;
  onCustomEndChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {preset === 'custom' && (
        <>
          <input
            type="date"
            value={customStart}
            max={customEnd}
            onChange={(event) => onCustomStartChange(event.target.value)}
            className={cn(
              formField,
              'h-auto rounded-[10px] px-3 py-[7px] text-[12px]',
            )}
            style={{ fontFamily: mono, color: TEXT2 }}
            aria-label="Start date"
          />
          <span className="text-[11px]" style={{ fontFamily: mono, color: MUTED }}>
            to
          </span>
          <input
            type="date"
            value={customEnd}
            min={customStart}
            onChange={(event) => onCustomEndChange(event.target.value)}
            className={cn(
              formField,
              'h-auto rounded-[10px] px-3 py-[7px] text-[12px]',
            )}
            style={{ fontFamily: mono, color: TEXT2 }}
            aria-label="End date"
          />
        </>
      )}

      <Select
        value={preset}
        onValueChange={(value) => onPresetChange(value as RangePreset)}
      >
        <SelectTrigger
          className={cn(
            'h-auto w-auto gap-2 rounded-[10px] border px-3 py-[7px]',
            'font-mono text-[12px] shadow-none focus:ring-0',
          )}
          style={{
            borderColor: BORDER,
            background: 'var(--card-surface)',
            color: TEXT2,
          }}
        >
          <CalendarDays size={13} strokeWidth={1.7} />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PRESETS.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="font-mono text-[12px]"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
