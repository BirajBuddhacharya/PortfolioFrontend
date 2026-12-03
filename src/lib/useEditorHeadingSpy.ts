'use client';

import { useCallback, useEffect, useState, type RefObject } from 'react';
import type { Heading } from './markdown';
import type { MarkdownEditorHandle } from '../components/admin/MarkdownEditor';
import {
  getViewportMetrics,
  pickActiveHeadingSlug,
  type HeadingPosition,
} from './scrollSpy';

export function useEditorHeadingSpy({
  headings,
  splitPreview = false,
  previewRef,
  editorRef,
}: {
  headings: Heading[];
  splitPreview?: boolean;
  previewRef: RefObject<HTMLDivElement | null>;
  editorRef: RefObject<MarkdownEditorHandle | null>;
}) {
  const [activeSlug, setActiveSlug] = useState<string | undefined>();
  const [editorReadyTick, setEditorReadyTick] = useState(0);

  const notifyEditorReady = useCallback(() => {
    setEditorReadyTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!headings.length) {
      setActiveSlug(undefined);
      return;
    }

    const sync = () => {
      const tops = editorRef.current?.getOffsetTops(headings.map((h) => h.offset));
      if (!tops) return;
      const positions: HeadingPosition[] = headings.map((h, i) => ({
        slug: h.slug,
        top: tops[i],
      }));

      if (!positions.length) return;
      const next = pickActiveHeadingSlug(positions, getViewportMetrics(null));
      if (next) setActiveSlug(next);
    };

    sync();
    const rafId = requestAnimationFrame(sync);
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(sync);
      resizeObserver.observe(document.body);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      resizeObserver?.disconnect();
    };
  }, [headings, editorRef, editorReadyTick]);

  const goToHeading = useCallback(
    (h: Heading) => {
      setActiveSlug(h.slug);
      editorRef.current?.select(h.offset, h.offset + h.text.length + h.level + 1);

      if (splitPreview && previewRef.current) {
        const container = previewRef.current;
        const target = container.querySelector<HTMLElement>(`#${CSS.escape(h.slug)}`);
        if (target) {
          const containerRect = container.getBoundingClientRect();
          const targetRect = target.getBoundingClientRect();
          const nextTop = container.scrollTop + (targetRect.top - containerRect.top) - 40;
          container.scrollTo({ top: Math.max(0, nextTop), behavior: 'smooth' });
        }
      }
    },
    [splitPreview, previewRef, editorRef],
  );

  return { activeSlug, goToHeading, notifyEditorReady };
}
