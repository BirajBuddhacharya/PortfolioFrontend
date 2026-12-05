'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { EditorCursorPosition, MarkdownEditorHandle } from '../components/admin/MarkdownEditor';

interface SourceBlock {
  el: HTMLElement;
  startLine: number;
  endLine: number;
}

function readSourceRange(el: HTMLElement): { startLine: number; endLine: number } | null {
  const startRaw = el.dataset.sourceLine;
  if (!startRaw) return null;
  const startLine = Number(startRaw);
  if (!Number.isFinite(startLine)) return null;

  const endRaw = el.dataset.sourceEndLine;
  const endLine = endRaw ? Number(endRaw) : startLine;
  const safeEnd = Number.isFinite(endLine) ? Math.max(startLine, endLine) : startLine;
  return { startLine, endLine: safeEnd };
}

function interpolateLineInElement(
  el: HTMLElement,
  startLine: number,
  endLine: number,
  clientY: number,
): number {
  const span = endLine - startLine;
  if (span <= 0) return startLine;
  const rect = el.getBoundingClientRect();
  const effectiveHeight = Math.max(1, rect.height - 22);
  const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / effectiveHeight));
  return Math.round(startLine + ratio * span);
}

function findLineFromClick(
  proseRoot: HTMLElement,
  target: EventTarget | null,
  clientY: number,
): number | null {
  const targetEl = target instanceof HTMLElement ? target : null;
  const direct = targetEl?.closest<HTMLElement>('[data-source-line]');
  if (direct && proseRoot.contains(direct)) {
    const range = readSourceRange(direct);
    if (range) {
      return interpolateLineInElement(direct, range.startLine, range.endLine, clientY);
    }
  }

  const nodes = proseRoot.querySelectorAll<HTMLElement>('[data-source-line]');
  if (!nodes.length) return null;

  let bestContaining: SourceBlock | null = null;
  let bestContainingSpan = Infinity;

  let prev: { block: SourceBlock; bottom: number } | null = null;
  let next: { block: SourceBlock; top: number } | null = null;

  for (const el of nodes) {
    const range = readSourceRange(el);
    if (!range) continue;
    const rect = el.getBoundingClientRect();
    if (rect.height === 0 && rect.width === 0) continue;

    const span = range.endLine - range.startLine;
    if (rect.top <= clientY && clientY <= rect.bottom) {
      if (span <= bestContainingSpan) {
        bestContaining = { el, ...range };
        bestContainingSpan = span;
      }
      continue;
    }

    if (rect.bottom < clientY) {
      if (!prev || rect.bottom > prev.bottom) {
        prev = { block: { el, ...range }, bottom: rect.bottom };
      }
    } else if (rect.top > clientY) {
      if (!next || rect.top < next.top) {
        next = { block: { el, ...range }, top: rect.top };
      }
    }
  }

  if (bestContaining) {
    return interpolateLineInElement(
      bestContaining.el,
      bestContaining.startLine,
      bestContaining.endLine,
      clientY,
    );
  }

  if (prev && next) {
    const pixelSpan = Math.max(1, next.top - prev.bottom);
    const ratio = Math.min(1, Math.max(0, (clientY - prev.bottom) / pixelSpan));
    return Math.round(prev.block.endLine + ratio * (next.block.startLine - prev.block.endLine));
  }

  if (next) return next.block.startLine;
  if (prev) return prev.block.endLine;
  return null;
}

function findTargetViewportY(proseRoot: HTMLElement, cursorLine: number): number | null {
  const nodes = proseRoot.querySelectorAll<HTMLElement>('[data-source-line]');
  if (!nodes.length) return null;

  let bestExact: SourceBlock | null = null;
  let bestExactSpan = Infinity;

  let prev: SourceBlock | null = null;
  let prevSpan = Infinity;

  let next: SourceBlock | null = null;
  let nextSpan = Infinity;

  for (const el of nodes) {
    const range = readSourceRange(el);
    if (!range) continue;
    const { startLine, endLine: safeEnd } = range;
    const span = safeEnd - startLine;

    const rect = el.getBoundingClientRect();
    if (rect.height === 0 && rect.width === 0) continue;

    if (startLine <= cursorLine && cursorLine <= safeEnd) {
      // Pick the deepest / tightest matching node (`<=` prefers inner child over parent).
      if (span <= bestExactSpan) {
        bestExact = { el, startLine, endLine: safeEnd };
        bestExactSpan = span;
      }
      continue;
    }

    if (safeEnd < cursorLine) {
      if (
        !prev ||
        safeEnd > prev.endLine ||
        (safeEnd === prev.endLine && span <= prevSpan)
      ) {
        prev = { el, startLine, endLine: safeEnd };
        prevSpan = span;
      }
    } else if (startLine > cursorLine) {
      if (
        !next ||
        startLine < next.startLine ||
        (startLine === next.startLine && span < nextSpan)
      ) {
        next = { el, startLine, endLine: safeEnd };
        nextSpan = span;
      }
    }
  }

  if (bestExact) {
    const rect = bestExact.el.getBoundingClientRect();
    const span = bestExact.endLine - bestExact.startLine;
    const fraction = span > 0 ? (cursorLine - bestExact.startLine) / span : 0;
    return rect.top + fraction * Math.max(0, rect.height - 22);
  }

  if (prev && next) {
    const prevY = prev.el.getBoundingClientRect().bottom - 22;
    const nextY = next.el.getBoundingClientRect().top;
    const gap = Math.max(1, next.startLine - prev.endLine);
    const ratio = (cursorLine - prev.endLine) / gap;
    return prevY + ratio * (nextY - prevY);
  }

  if (next) {
    return next.el.getBoundingClientRect().top;
  }

  if (prev) {
    const extraLines = cursorLine - prev.endLine;
    return prev.el.getBoundingClientRect().bottom - 22 + extraLines * 24;
  }

  return null;
}

function alignPreviewToCursor(container: HTMLDivElement, cursor: EditorCursorPosition) {
  const proseRoot = container.querySelector<HTMLElement>('.prose-spew');
  if (!proseRoot) return;

  const targetViewportY = findTargetViewportY(proseRoot, cursor.line);
  if (targetViewportY === null) return;

  const containerRect = container.getBoundingClientRect();
  if (containerRect.height <= 0) return;

  const desiredViewportY = Math.min(
    Math.max(cursor.clientY, containerRect.top + 20),
    containerRect.bottom - 28,
  );
  const delta = targetViewportY - desiredViewportY;
  if (Math.abs(delta) <= 2) return;

  const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
  container.scrollTop = Math.min(Math.max(0, container.scrollTop + delta), maxScroll);
}

/**
 * Keeps the split-screen live preview aligned vertically with the cursor line
 * in CodeMirror so the edited line stays visually level across both panes,
 * and focuses the corresponding editor line when clicking in the preview.
 */
export function useFollowCursorPreview({
  enabled,
  previewActive = enabled,
  previewRef,
  editorRef,
}: {
  enabled: boolean;
  previewActive?: boolean;
  previewRef: RefObject<HTMLDivElement | null>;
  editorRef: RefObject<MarkdownEditorHandle | null>;
}) {
  const lastCursorRef = useRef<EditorCursorPosition | null>(null);
  const lastActivityAtRef = useRef(0);
  const suppressPreviewSyncUntilRef = useRef(0);
  const mutationRafRef = useRef<number | null>(null);

  const handleCursorChange = useCallback(
    (cursor: EditorCursorPosition) => {
      lastCursorRef.current = cursor;
      lastActivityAtRef.current = Date.now();
      if (!enabled || !previewRef.current) return;
      if (Date.now() < suppressPreviewSyncUntilRef.current) return;
      alignPreviewToCursor(previewRef.current, cursor);
    },
    [enabled, previewRef],
  );

  const syncToCurrentCursor = useCallback(
    (force = false) => {
      if ((!enabled && !force) || !previewRef.current) return;
      const cursor = editorRef.current?.getCursorPosition() ?? lastCursorRef.current;
      if (!cursor) return;
      lastCursorRef.current = cursor;
      lastActivityAtRef.current = Date.now();
      alignPreviewToCursor(previewRef.current, cursor);
    },
    [enabled, previewRef, editorRef],
  );

  // Clicking anywhere in the split preview focuses the corresponding line in the editor.
  useEffect(() => {
    const container = previewRef.current;
    if (!previewActive || !container) return;

    const handlePreviewClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (window.getSelection()?.toString()) return;

      const targetEl = e.target instanceof HTMLElement ? e.target : null;
      if (targetEl?.closest('button, a, input, select, textarea')) return;

      const proseRoot = container.querySelector<HTMLElement>('.prose-spew');
      if (!proseRoot) return;

      const line = findLineFromClick(proseRoot, e.target, e.clientY);
      if (line === null) return;

      suppressPreviewSyncUntilRef.current = Date.now() + 200;
      editorRef.current?.focusLine(line, e.clientY);
    };

    container.addEventListener('click', handlePreviewClick);
    return () => container.removeEventListener('click', handlePreviewClick);
  }, [previewActive, previewRef, editorRef]);

  // Re-align after deferred markdown renders commit (e.g., new paragraphs/blocks).
  useEffect(() => {
    const container = previewRef.current;
    if (!enabled || !container || typeof MutationObserver === 'undefined') return;

    const observer = new MutationObserver(() => {
      if (!lastCursorRef.current) return;
      if (Date.now() - lastActivityAtRef.current > 1000) return;
      if (Date.now() < suppressPreviewSyncUntilRef.current) return;

      if (mutationRafRef.current !== null) cancelAnimationFrame(mutationRafRef.current);
      mutationRafRef.current = requestAnimationFrame(() => {
        mutationRafRef.current = null;
        const latest = editorRef.current?.getCursorPosition() ?? lastCursorRef.current;
        if (latest && previewRef.current) {
          alignPreviewToCursor(previewRef.current, latest);
        }
      });
    });

    observer.observe(container, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      if (mutationRafRef.current !== null) {
        cancelAnimationFrame(mutationRafRef.current);
        mutationRafRef.current = null;
      }
    };
  }, [enabled, previewRef, editorRef]);

  return { handleCursorChange, syncToCurrentCursor };
}
