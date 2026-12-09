'use client';

import { useRef, useState, useEffect, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Input } from '@/components/components/ui/input';
import { Button } from '@/components/components/ui/button';
import { Badge } from '@/components/components/ui/badge';
import { cn } from '@/components/lib/utils';
import { useTagSearch, useCreateTag } from '../../services/tagsService';
import type { Tag } from '../../types/tag';

/** Borderless Notion-style field: reveals a surface only on hover/focus. */
export const field =
  'h-8 rounded-md border-transparent bg-transparent px-2 text-[14px] shadow-none ' +
  'transition-colors hover:bg-[var(--hover-bg)] placeholder:text-[var(--faint)] ' +
  'focus-visible:bg-[var(--surface2)] focus-visible:border-[var(--border-strong)] focus-visible:ring-0';

/** A Notion page-property row: icon + label on the left, editor on the right. */
export function Row({
  icon: Icon,
  label,
  children,
  align = 'center',
  labelWidth = 168,
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  children: React.ReactNode;
  align?: 'center' | 'start';
  labelWidth?: number;
}) {
  return (
    <div
      className={cn(
        'grid gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-[var(--hover-bg-subtle)]',
        align === 'center' ? 'items-center' : 'items-start',
      )}
      style={{ gridTemplateColumns: `minmax(${Math.min(labelWidth, 140)}px, ${labelWidth}px) 1fr` }}
    >
      <div
        className="flex select-none items-center gap-2 text-[12.5px] text-[var(--subtle)]"
        style={{ paddingTop: align === 'start' ? 9 : 0 }}
      >
        <Icon size={14} />
        <span>{label}</span>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Tag autocomplete input backed by the /tags API. Enter creates if no exact match exists. */
export function TagAutocompleteInput({
  values,
  onChange,
}: {
  values: Tag[];
  onChange: (tags: Tag[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const createTag = useCreateTag();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(draft), 300);
    return () => clearTimeout(timer);
  }, [draft]);

  const { data: searchResults = [] } = useTagSearch(debouncedSearch);

  const suggestions = searchResults.filter((t) => !values.find((v) => v.id === t.id));

  const focusInput = () => {
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const addTag = (tag: Tag) => {
    if (!values.find((v) => v.id === tag.id)) onChange([...values, tag]);
    setDraft('');
    setDebouncedSearch('');
    setOpen(false);
    focusInput();
  };

  const handleKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (createTag.isPending) return;
      const trimmed = draft.trim();
      if (!trimmed) return;
      const alreadySelected = values.find((v) => v.name.toLowerCase() === trimmed.toLowerCase());
      if (alreadySelected) {
        addTag(alreadySelected);
        return;
      }
      const exact = searchResults.find((t) => t.name.toLowerCase() === trimmed.toLowerCase());
      if (exact) {
        addTag(exact);
      } else {
        try {
          const newTag = await createTag.mutateAsync({ name: trimmed });
          addTag(newTag);
        } catch {
          focusInput();
        }
      }
    } else if (e.key === 'Backspace' && !draft && values.length) {
      onChange(values.slice(0, -1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative flex flex-wrap items-center gap-1.5 px-2 py-1">
      {values.map((t) => (
        <Badge
          key={t.id}
          variant="secondary"
          className="gap-1 rounded-md border-border bg-[var(--hover-bg-subtle)] py-0 pr-0.5 font-mono text-[11.5px] font-normal text-[var(--text-secondary)]"
        >
          {t.name}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange(values.filter((v) => v.id !== t.id))}
            aria-label={`Remove ${t.name}`}
            className="size-4 rounded-sm text-[var(--subtle)] hover:bg-transparent hover:text-[var(--accent-coral)]"
          >
            <X size={11} />
          </Button>
        </Badge>
      ))}
      <div className="relative min-w-[130px] flex-1">
        <Input
          ref={inputRef}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setOpen(e.target.value.length > 0);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => draft && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={values.length ? '' : 'Add tag…'}
          className={cn(field, 'h-7 font-mono text-[13px] hover:bg-transparent')}
          readOnly={createTag.isPending}
        />
        {open && suggestions.length > 0 && (
          <div className="absolute left-0 top-full z-50 mt-1 w-[200px] rounded-md border border-border bg-[var(--popover)] py-1 shadow-lg">
            {suggestions.slice(0, 8).map((t) => (
              <button
                key={t.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  addTag(t);
                }}
                className="w-full px-3 py-1.5 text-left font-mono text-[12.5px] text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--accent-coral)]"
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Tag-style multi-value input: Enter or comma commits, Backspace removes the last. */
export function ChipInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');

  const commit = () => {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Backspace' && !draft && values.length) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-2 py-1">
      {values.map((v) => (
        <Badge
          key={v}
          variant="secondary"
          className="gap-1 rounded-md border-border bg-[var(--hover-bg-subtle)] py-0 pr-0.5 font-mono text-[11.5px] font-normal text-[var(--text-secondary)]"
        >
          {v}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onChange(values.filter((x) => x !== v))}
            aria-label={`Remove ${v}`}
            className="size-4 rounded-sm text-[var(--subtle)] hover:bg-transparent hover:text-[var(--accent-coral)]"
          >
            <X size={11} />
          </Button>
        </Badge>
      ))}
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        placeholder={values.length ? '' : placeholder}
        className={cn(field, 'h-7 min-w-[130px] flex-1 font-mono text-[13px] hover:bg-transparent')}
      />
    </div>
  );
}
