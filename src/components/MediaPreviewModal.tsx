'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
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
import { Dialog as DialogPrimitive } from 'radix-ui';
import {
  Dialog,
  DialogDescription,
  DialogPortal,
  DialogTitle,
} from '@/components/components/ui/dialog';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;
const OPEN_DURATION_MS = 380;
const CLOSE_DURATION_MS = 280;
const CHROME_OPEN_MS = 240;
const CHROME_CLOSE_MS = 180;
const REDUCED_DURATION_MS = 120;
const OPEN_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CLOSE_EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';

export interface PreviewOriginRect {
  top: number;
  left: number;
  width: number;
  height: number;
  borderRadius?: number;
}

export type PreviewMedia =
  | { kind: 'image'; src: string; alt?: string; originRect?: PreviewOriginRect }
  | { kind: 'svg'; svg: string; alt?: string; originRect?: PreviewOriginRect };

export interface MediaPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  media: PreviewMedia | null;
}

export function getPreviewOriginRect(el: Element | null): PreviewOriginRect | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return undefined;
  const radius = parseFloat(getComputedStyle(el).borderRadius) || 0;
  return {
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
    borderRadius: radius,
  };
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

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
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

interface MorphDelta {
  dx: number;
  dy: number;
  scale: number;
}

function computeMorphDelta(
  stageEl: HTMLElement | null,
  origin?: PreviewOriginRect,
  cachedTarget?: DOMRect | null,
): MorphDelta | null {
  if (!origin) return null;
  const rawTarget =
    cachedTarget ??
    (stageEl ? (stageEl.querySelector('svg') ?? stageEl.firstElementChild)?.getBoundingClientRect() : null) ??
    stageEl?.getBoundingClientRect();
  if (!rawTarget || rawTarget.width < 10 || rawTarget.height < 10) return null;

  const dx = origin.left + origin.width / 2 - (rawTarget.left + rawTarget.width / 2);
  const dy = origin.top + origin.height / 2 - (rawTarget.top + rawTarget.height / 2);
  const scale = Math.max(
    0.08,
    Math.min(2, Math.min(origin.width / rawTarget.width, origin.height / rawTarget.height)),
  );
  return { dx, dy, scale };
}

function cancelAnimations(el: Element | null | undefined) {
  el?.getAnimations().forEach((a) => a.cancel());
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
  const [isClosing, setIsClosing] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const [activeMedia, setActiveMedia] = useState<PreviewMedia | null>(null);

  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null);
  const [overlayEl, setOverlayEl] = useState<HTMLDivElement | null>(null);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const chromeRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);

  const closingRef = useRef(false);
  const lastOpenedMediaRef = useRef<PreviewMedia | null>(null);
  const lastAnimatedRunIdRef = useRef(0);
  const targetRectRef = useRef<DOMRect | null>(null);
  const openRunIdRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const clearTimers = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const stopAllAnimations = useCallback(() => {
    cancelAnimations(stageEl);
    cancelAnimations(overlayEl);
    cancelAnimations(chromeRef.current);
    cancelAnimations(headerRef.current);
  }, [overlayEl, stageEl]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const finishClose = useCallback(() => {
    clearTimers();
    // Do NOT cancel fill-forwards close animations here: unmounting via
    // setActiveMedia(null) destroys the nodes while they remain at opacity 0,
    // preventing a 1-frame flash of the open modal before unmount.
    closingRef.current = false;
    lastOpenedMediaRef.current = null;
    targetRectRef.current = null;
    setIsClosing(false);
    setIsMorphing(false);
    setActiveMedia(null);
    onOpenChange(false);
  }, [clearTimers, onOpenChange]);

  const requestClose = useCallback(() => {
    if (closingRef.current || !activeMedia) return;
    closingRef.current = true;
    clearTimers();
    setIsClosing(true);
    setIsMorphing(true);
    setIsDragging(false);

    const isReduced = prefersReducedMotion();
    const chromeEl = chromeRef.current;
    const headerEl = headerRef.current;

    // Capture the live mid-flight or zoomed/panned transform so reverse morph never snaps
    const currentTransform = stageEl ? getComputedStyle(stageEl).transform : 'none';
    const currentOverlayOpacity = overlayEl ? getComputedStyle(overlayEl).opacity : '1';
    const currentChromeOpacity = chromeEl ? getComputedStyle(chromeEl).opacity : '1';
    const currentHeaderOpacity = headerEl ? getComputedStyle(headerEl).opacity : '1';

    stopAllAnimations();

    const duration = isReduced ? REDUCED_DURATION_MS : CLOSE_DURATION_MS;
    const chromeDuration = isReduced ? REDUCED_DURATION_MS : CHROME_CLOSE_MS;

    overlayEl?.animate([{ opacity: currentOverlayOpacity }, { opacity: 0 }], {
      duration: chromeDuration,
      easing: 'ease-out',
      fill: 'forwards',
    });
    chromeEl?.animate([{ opacity: currentChromeOpacity }, { opacity: 0 }], {
      duration: chromeDuration,
      easing: 'ease-out',
      fill: 'forwards',
    });
    headerEl?.animate(
      [
        { opacity: currentHeaderOpacity, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: isReduced ? 'translate3d(0, 0, 0)' : 'translate3d(0, -6px, 0)' },
      ],
      { duration: chromeDuration, easing: 'ease-out', fill: 'forwards' },
    );

    const delta = !isReduced
      ? computeMorphDelta(stageEl, activeMedia.originRect, targetRectRef.current)
      : null;

    const stageAnim = stageEl?.animate(
      delta
        ? [
            {
              transform: currentTransform === 'none' ? 'translate3d(0px, 0px, 0px) scale(1)' : currentTransform,
              opacity: 1,
            },
            {
              transform: `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.scale})`,
              opacity: 0,
            },
          ]
        : [
            {
              transform: currentTransform === 'none' ? 'scale(1)' : currentTransform,
              opacity: 1,
            },
            {
              transform: isReduced ? 'scale(1)' : 'scale(0.95)',
              opacity: 0,
            },
          ],
      {
        duration,
        easing: isReduced ? 'ease-out' : CLOSE_EASE,
        fill: 'forwards',
      },
    );

    if (stageAnim) {
      stageAnim.onfinish = () => finishClose();
    }
    // Safety fallback so closing never stalls if animations are skipped by the browser
    closeTimerRef.current = window.setTimeout(finishClose, duration + 60);
  }, [activeMedia, clearTimers, finishClose, overlayEl, stageEl, stopAllAnimations]);

  // Sync controlled open/media props cleanly into local active state
  useEffect(() => {
    if (open && media) {
      if (lastOpenedMediaRef.current === media) return;
      lastOpenedMediaRef.current = media;
      clearTimers();
      stopAllAnimations();
      closingRef.current = false;
      targetRectRef.current = null;
      openRunIdRef.current += 1;
      setIsClosing(false);
      setIsMorphing(true);
      setZoom(1);
      setRotation(0);
      setPan({ x: 0, y: 0 });
      setIsDragging(false);
      setExpanded(false);
      dragStartRef.current = null;
      setActiveMedia(media);
      return;
    }

    if (!open && lastOpenedMediaRef.current !== null && !closingRef.current) {
      lastOpenedMediaRef.current = null;
      requestClose();
    }
  }, [clearTimers, media, open, requestClose, stopAllAnimations]);

  // Launch compositor-driven WAAPI open morph once Radix Portal attaches both overlayEl & stageEl
  const openRunId = openRunIdRef.current;
  useLayoutEffect(() => {
    if (!activeMedia || closingRef.current || !stageEl || !overlayEl) return;
    if (lastAnimatedRunIdRef.current === openRunId) return;
    lastAnimatedRunIdRef.current = openRunId;

    const chromeEl = chromeRef.current;
    const headerEl = headerRef.current;
    const isReduced = prefersReducedMotion();
    const targetNode = stageEl.querySelector('svg') ?? stageEl.firstElementChild;
    const rect = targetNode?.getBoundingClientRect() ?? stageEl.getBoundingClientRect();
    targetRectRef.current = rect.width >= 10 && rect.height >= 10 ? rect : null;

    stopAllAnimations();

    const duration = isReduced ? REDUCED_DURATION_MS : OPEN_DURATION_MS;
    const chromeDuration = isReduced ? REDUCED_DURATION_MS : CHROME_OPEN_MS;

    overlayEl.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: chromeDuration,
      easing: 'ease-out',
      fill: 'forwards',
    });
    chromeEl?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: chromeDuration,
      easing: 'ease-out',
      fill: 'forwards',
    });
    headerEl?.animate(
      [
        { opacity: 0, transform: isReduced ? 'translate3d(0, 0, 0)' : 'translate3d(0, -6px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ],
      {
        duration: chromeDuration,
        easing: OPEN_EASE,
        fill: 'forwards',
      },
    );

    const delta = !isReduced
      ? computeMorphDelta(stageEl, activeMedia.originRect, targetRectRef.current)
      : null;

    const stageAnim = stageEl.animate(
      delta
        ? [
            {
              transform: `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.scale})`,
              opacity: 1,
            },
            { transform: 'translate3d(0px, 0px, 0px) scale(1)', opacity: 1 },
          ]
        : [
            { transform: isReduced ? 'scale(1)' : 'scale(0.95)', opacity: 0 },
            { transform: 'scale(1)', opacity: 1 },
          ],
      {
        duration,
        easing: isReduced ? 'ease-out' : OPEN_EASE,
        fill: 'none',
      },
    );

    stageAnim.onfinish = () => {
      if (!closingRef.current) setIsMorphing(false);
    };
    // Safety unlock so overflow-hidden & zoom/pan always activate cleanly
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      if (!closingRef.current) setIsMorphing(false);
    }, duration + 40);
  }, [activeMedia, openRunId, overlayEl, stageEl, stopAllAnimations]);

  useEffect(() => {
    if (!activeMedia || isClosing || !viewportEl) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom((prev) => clampZoom(prev + delta));
    };

    viewportEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewportEl.removeEventListener('wheel', handleWheel);
    };
  }, [activeMedia, isClosing, viewportEl]);

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isClosing || isMorphing) return;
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
    activeMedia?.alt?.trim() ||
    (activeMedia?.kind === 'svg' ? 'Diagram preview' : 'Image preview');

  const handleDownload = () => {
    if (!activeMedia) return;

    if (activeMedia.kind === 'svg') {
      const svgMarkup = toStandaloneSvg(activeMedia.svg);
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
    link.href = activeMedia.src;
    link.download = toSafeFilename(label);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const stageTransform =
    zoom === 1 && rotation === 0 && pan.x === 0 && pan.y === 0
      ? 'none'
      : `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`;

  return (
    <Dialog
      open={activeMedia !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) requestClose();
      }}
    >
      <DialogPortal data-slot="dialog-portal">
        <DialogPrimitive.Overlay
          ref={setOverlayEl}
          data-slot="dialog-overlay"
          style={{ opacity: 0 }}
          className="fixed inset-0 z-[70] bg-black/75 will-change-[opacity]"
        />
        <DialogPrimitive.Content
          data-slot="dialog-content"
          onEscapeKeyDown={(e) => {
            e.preventDefault();
            requestClose();
          }}
          onPointerDownOutside={(e) => {
            e.preventDefault();
            requestClose();
          }}
          className={`fixed top-[50%] left-[50%] z-[70] flex translate-x-[-50%] translate-y-[-50%] flex-col gap-0 p-0 text-[var(--text)] outline-none transition-[width,height,max-width] duration-150 ${
            isClosing ? 'pointer-events-none' : ''
          } ${
            expanded
              ? 'h-[calc(100vh-32px)] w-[calc(100vw-32px)] max-w-none'
              : 'h-[78vh] w-[90vw] max-w-[960px]'
          }`}
        >
          {/* Separate chrome backdrop so the flying media can originate outside modal bounds */}
          <div
            ref={chromeRef}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 rounded-[14px] border border-[var(--border-color)] bg-[#0a0a0d] shadow-2xl will-change-[opacity]"
          />

          <div
            ref={headerRef}
            style={{ opacity: 0 }}
            className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-t-[14px] border-b border-[var(--border-color)] bg-[var(--surface)] px-4 py-2.5 will-change-[opacity,transform]"
          >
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
                onClick={requestClose}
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
            className={`relative z-20 flex min-h-0 min-w-0 flex-1 touch-none items-center justify-center rounded-b-[14px] select-none ${
              isMorphing || isClosing ? 'overflow-visible' : 'overflow-hidden'
            } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            {activeMedia && (
              <div
                ref={setStageEl}
                style={{
                  transform: stageTransform,
                  transformOrigin: 'center center',
                  transition:
                    isDragging || isMorphing || isClosing
                      ? 'none'
                      : 'transform 150ms ease-out',
                }}
                className="flex h-full w-full min-h-0 min-w-0 items-center justify-center p-4 will-change-transform"
              >
                {activeMedia.kind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeMedia.src}
                    alt={activeMedia.alt ?? ''}
                    draggable={false}
                    className="max-h-full max-w-full rounded-[6px] object-contain"
                  />
                ) : (
                  <div
                    className="flex h-full w-full min-h-0 min-w-0 items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
                    dangerouslySetInnerHTML={{ __html: activeMedia.svg }}
                  />
                )}
              </div>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
