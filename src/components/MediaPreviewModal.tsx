'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/components/ui/dialog';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

export type PreviewMedia =
  | { kind: 'image'; src: string; alt?: string }
  | { kind: 'svg'; svg: string; alt?: string };

export interface MediaPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  media: PreviewMedia | null;
}

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

function toSafeFilename(label: string): string {
  const cleaned = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'media-preview';
}

const iconBtnClass =
  'inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-[var(--dim)] transition-colors hover:border-[var(--border-color)] hover:bg-[var(--hover-bg)] hover:text-[var(--text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] disabled:cursor-not-allowed disabled:opacity-40';

function toStandaloneSvg(rawSvg: string): string {
  const doc = new DOMParser().parseFromString(rawSvg, 'text/html');
  const svg = doc.querySelector('svg');
  if (!svg) return rawSvg;
  if (!svg.getAttribute('xmlns')) {
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  svg.querySelectorAll('foreignObject > *').forEach((el) => {
    if (!el.getAttribute('xmlns')) {
      el.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    }
  });
  return new XMLSerializer().serializeToString(svg);
}

export function MediaPreviewModal({
  open,
  onOpenChange,
  media,
}: MediaPreviewModalProps) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const mediaKey = media
    ? media.kind === 'image'
      ? `image:${media.src}:${media.alt ?? ''}`
      : `svg:${media.alt ?? ''}:${media.svg.length}`
    : '';

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    setExpanded(false);
    dragStartRef.current = null;
  }, [open, mediaKey]);

  useEffect(() => {
    if (!open || !viewportEl) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom((prev) => clampZoom(prev + delta));
    };

    viewportEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewportEl.removeEventListener('wheel', handleWheel);
    };
  }, [open, viewportEl]);

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    setPan({
      x: start.originX + (e.clientX - start.pointerX),
      y: start.originY + (e.clientY - start.pointerY),
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setIsDragging(false);
  };

  const label =
    media?.alt?.trim() ||
    (media?.kind === 'svg' ? 'Diagram preview' : 'Image preview');

  const handleDownload = () => {
    if (!media) return;

    if (media.kind === 'svg') {
      const svgMarkup = toStandaloneSvg(media.svg);
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${toSafeFilename(label)}.svg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return;
    }

    const link = document.createElement('a');
    link.href = media.src;
    link.download = toSafeFilename(label);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <Dialog open={open && media !== null} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={`flex flex-col gap-0 overflow-hidden rounded-[14px] border border-[var(--border-color)] bg-[var(--surface)] p-0 text-[var(--text)] shadow-2xl transition-[width,height,max-width] duration-150 ${
          expanded
            ? 'h-[calc(100vh-32px)] w-[calc(100vw-32px)] max-w-none sm:max-w-none'
            : 'h-[78vh] w-[90vw] max-w-[960px] sm:max-w-[960px]'
        }`}
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--surface)] px-4 py-2.5">
          <div className="min-w-0 flex-1 pr-2">
            <DialogTitle className="truncate font-mono text-[12px] font-medium text-[var(--text)]">
              {label}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Preview media with zoom, rotate, pan, reset, and download controls.
            </DialogDescription>
          </div>

          <div
            role="toolbar"
            aria-label="Media preview controls"
            className="flex items-center gap-1"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z - ZOOM_STEP))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom out"
              className={iconBtnClass}
            >
              <ZoomOut className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              className="min-w-[46px] text-center font-mono text-[11.5px] tabular-nums text-[var(--subtle)]"
              aria-live="polite"
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(z + ZOOM_STEP))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom in"
              className={iconBtnClass}
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
            </button>

            <span
              className="mx-1 h-4 w-px bg-[var(--border-color)]"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => setRotation((r) => r - 90)}
              aria-label="Rotate left 90 degrees"
              title="Rotate left"
              className={iconBtnClass}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setRotation((r) => r + 90)}
              aria-label="Rotate right 90 degrees"
              title="Rotate right"
              className={iconBtnClass}
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset view"
              title="Reset view"
              className={iconBtnClass}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span
              className="mx-1 h-4 w-px bg-[var(--border-color)]"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={handleDownload}
              aria-label="Download media"
              title="Download"
              className={iconBtnClass}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Collapse preview' : 'Expand preview'}
              aria-pressed={expanded}
              title={expanded ? 'Collapse' : 'Expand'}
              className={iconBtnClass}
            >
              {expanded ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close preview"
              title="Close"
              className={iconBtnClass}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          ref={setViewportEl}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className={`relative flex flex-1 touch-none items-center justify-center overflow-hidden select-none bg-[#0a0a0d] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {media && (
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                transformOrigin: 'center center',
              }}
              className={
                isDragging
                  ? 'flex h-full w-full items-center justify-center p-4 will-change-transform'
                  : 'flex h-full w-full items-center justify-center p-4 transition-transform duration-150 ease-out will-change-transform'
              }
            >
              {media.kind === 'image' ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={media.src}
                  alt={media.alt ?? ''}
                  draggable={false}
                  className="max-h-full max-w-full rounded-[6px] object-contain"
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: media.svg }}
                />
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
