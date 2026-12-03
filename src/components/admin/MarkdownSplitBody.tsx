'use client';

import { useDeferredValue, useId, type RefObject } from 'react';
import { Switch } from '@/components/components/ui/switch';
import { cn } from '@/components/lib/utils';
import { Prose } from '../Prose';
import { MarkdownEditor, type MarkdownEditorHandle } from './MarkdownEditor';

export function MarkdownSplitBody({
  value,
  onChange,
  splitPreview,
  onSplitPreviewChange,
  editorRef,
  previewRef,
  onEditorReady,
  suppressPreview = false,
}: {
  value: string;
  onChange: (value: string) => void;
  splitPreview: boolean;
  onSplitPreviewChange: (next: boolean) => void;
  editorRef: RefObject<MarkdownEditorHandle | null>;
  previewRef: RefObject<HTMLDivElement | null>;
  onEditorReady?: () => void;
  suppressPreview?: boolean;
}) {
  const switchId = useId();
  const deferredValue = useDeferredValue(value);

  return (
    <>
      <div className="sticky top-[57px] z-10 -mx-2 mb-4 flex items-center justify-between bg-background/85 px-2 py-2.5 backdrop-blur">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6E78]">
          body · markdown
        </span>
        <label
          htmlFor={switchId}
          className="flex cursor-pointer select-none items-center gap-2.5"
        >
          <span
            className={cn(
              'font-mono text-[11px] uppercase tracking-[0.1em] transition-colors',
              splitPreview ? 'text-[#EDEDEF]' : 'text-[#8A8A93]',
            )}
          >
            Split preview
          </span>
          <Switch
            id={switchId}
            checked={splitPreview}
            onCheckedChange={onSplitPreviewChange}
            className="border-white/10 data-[state=unchecked]:bg-[#27272A] [&_[data-slot=switch-thumb]]:bg-[#EDEDEF] data-[state=checked]:[&_[data-slot=switch-thumb]]:bg-[#12080A]"
          />
        </label>
      </div>

      <div
        className={cn(
          'pb-24',
          splitPreview && 'grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start md:gap-8',
        )}
      >
        <div className="min-w-0">
          {splitPreview && (
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#52525B]">
              <span>Editor</span>
            </div>
          )}
          <MarkdownEditor
            handleRef={editorRef}
            onReady={onEditorReady}
            value={value}
            onChange={onChange}
          />
        </div>

        {splitPreview && (
          <div
            ref={previewRef}
            className="min-w-0 min-h-[460px] scroll-mt-28 md:sticky md:top-[108px] md:max-h-[calc(100vh-132px)] md:overflow-y-auto md:border-l md:border-border md:pl-6 md:pr-2 lg:pl-8"
          >
            <div className="sticky top-0 z-10 mb-3 flex items-center justify-between border-b border-white/[0.06] bg-background/95 pb-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#52525B] backdrop-blur">
              <span>Live preview</span>
            </div>
            {!suppressPreview && (
              deferredValue.trim() ? (
                <Prose>{deferredValue}</Prose>
              ) : (
                <span className="font-mono text-[13px] text-[#6E6E78]">
                  Nothing to preview yet.
                </span>
              )
            )}
          </div>
        )}
      </div>
    </>
  );
}
