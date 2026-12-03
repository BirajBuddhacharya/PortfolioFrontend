'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { EditorCursorPosition, MarkdownEditorHandle } from '../components/admin/MarkdownEditor';

interface SourceBlock {
  el: HTMLElement;
  startLine: number;
  endLine: number;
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
    const startRaw = el.dataset.sourceLine;
    if (!startRaw) continue;
    const startLine = Number(startRaw);
    if (!Number.isFinite(startLine)) continue;

    const endRaw = el.dataset.sourceEndLine;
    const endLine = endRaw ? Number(endRaw) : startLine;
    const safeEnd = Number.isFinite(endLine) ? Math.max(startLine, endLine) : startLine;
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
 * in CodeMirror so the edited line stays visually level across both panes.
 */
export function useFollowCursorPreview({
  enabled,
  previewRef,
  editorRef,
}: {
  enabled: boolean;
  previewRef: RefObject<HTMLDivElement | null>;
  editorRef: RefObject<MarkdownEditorHandle | null>;
}) {
  const lastCursorRef = useRef<EditorCursorPosition | null>(null);
  const lastActivityAtRef = useRef(0);
  const mutationRafRef = useRef<number | null>(null);

  const handleCursorChange = useCallback(
    (cursor: EditorCursorPosition) => {
      lastCursorRef.current = cursor;
      lastActivityAtRef.current = Date.now();
      if (!enabled || !previewRef.current) return;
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

  // Re-align after deferred markdown renders commit (e.g., new paragraphs/blocks).
  useEffect(() => {
    const container = previewRef.current;
    if (!enabled || !container || typeof MutationObserver === 'undefined') return;

    const observer = new MutationObserver(() => {
      if (!lastCursorRef.current) return;
      if (Date.now() - lastActivityAtRef.current > 1000) return;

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
