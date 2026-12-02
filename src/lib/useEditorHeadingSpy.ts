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
  preview,
  previewRef,
  editorRef,
}: {
  headings: Heading[];
  preview: boolean;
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
      let positions: HeadingPosition[] = [];

      if (preview) {
        const root = previewRef.current;
        if (!root) return;
        positions = headings
          .map((h) => {
            const el = root.querySelector<HTMLElement>(`#${CSS.escape(h.slug)}`);
            return el ? { slug: h.slug, top: el.getBoundingClientRect().top } : null;
          })
          .filter((p): p is HeadingPosition => p !== null);
      } else {
        const tops = editorRef.current?.getOffsetTops(headings.map((h) => h.offset));
        if (!tops) return;
        positions = headings.map((h, i) => ({ slug: h.slug, top: tops[i] }));
      }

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
      const target = preview ? previewRef.current : document.body;
      if (target) resizeObserver.observe(target);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      resizeObserver?.disconnect();
    };
  }, [headings, preview, previewRef, editorRef, editorReadyTick]);

  const goToHeading = useCallback(
    (h: Heading) => {
      setActiveSlug(h.slug);

      if (preview) {
        previewRef.current
          ?.querySelector(`#${CSS.escape(h.slug)}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      editorRef.current?.select(h.offset, h.offset + h.text.length + h.level + 1);
    },
    [preview, previewRef, editorRef],
  );

  return { activeSlug, goToHeading, notifyEditorReady };
}
