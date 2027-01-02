export interface HeadingPosition {
  slug: string;
  top: number;
}

export interface ViewportMetrics {
  viewportTop: number;
  viewportHeight: number;
  scrollTop: number;
  scrollHeight: number;
}

/**
 * Nearest scrollable ancestor for `el`, or `null` when scrolling the window
 * (e.g. public pages and forms vs. `overflow-y-auto` preview dialogs).
 */
export function getScrollContainer(el: HTMLElement | null): HTMLElement | null {
  let cur = el?.parentElement ?? null;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const { overflowY } = getComputedStyle(cur);
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

export function getViewportMetrics(container: HTMLElement | null): ViewportMetrics {
  if (container) {
    const rect = container.getBoundingClientRect();
    return {
      viewportTop: rect.top,
      viewportHeight: container.clientHeight,
      scrollTop: container.scrollTop,
      scrollHeight: container.scrollHeight,
    };
  }
  return {
    viewportTop: 0,
    viewportHeight: window.innerHeight,
    scrollTop: window.scrollY,
    scrollHeight: document.documentElement.scrollHeight,
  };
}

/** Fraction of viewport height where a heading becomes active in the TOC. */
export const ACTIVE_THRESHOLD_RATIO = 0.5;

/**
 * Scroll position that places a heading right at the TOC active threshold,
 * nudged 1px past so sub-pixel rounding never leaves the previous item active.
 */
export function getHeadingThresholdScrollTop(
  headingRectTop: number,
  currentScrollTop: number,
  viewportHeight: number,
  scrollHeight: number,
): number {
  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  const raw = currentScrollTop + headingRectTop - viewportHeight * ACTIVE_THRESHOLD_RATIO + 1;
  return Math.min(Math.max(raw, 0), maxScroll);
}

/**
 * Picks the active heading slug from heading `top` coordinates in viewport space.
 * Activates a heading once it reaches the vertical middle (50%) of the viewport
 * rather than waiting until it touches the very top edge.
 */
export function pickActiveHeadingSlug(
  items: HeadingPosition[],
  metrics: ViewportMetrics,
): string | undefined {
  if (items.length === 0) return undefined;

  const { viewportTop, viewportHeight, scrollTop, scrollHeight } = metrics;
  if (scrollTop <= 2 && items[0].top >= viewportTop) {
    return items[0].slug;
  }

  const activationY = viewportTop + viewportHeight * ACTIVE_THRESHOLD_RATIO;
  const viewportBottom = viewportTop + viewportHeight;
  const maxScroll = scrollHeight - viewportHeight;
  const atBottom = maxScroll > 4 && scrollTop >= maxScroll - 2;

  let current = items[0].slug;
  for (const item of items) {
    if (item.top <= activationY || (atBottom && item.top < viewportBottom)) {
      current = item.slug;
    }
  }
  return current;
}
