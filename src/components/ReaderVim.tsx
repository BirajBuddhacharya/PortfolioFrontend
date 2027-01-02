'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { parseHeadings } from '../lib/markdown';
import { getHeadingThresholdScrollTop } from '../lib/scrollSpy';
import {
  INITIAL_READER_KEY_STATE,
  LEADER_TIMEOUT_MS,
  compileSmartCaseRegex,
  pickMatchFromViewport,
  reduceReaderKey,
  stepMatchIndex,
  type ReaderKeyState,
} from '../lib/readerVim';
import {
  applySearchHighlights,
  clearSearchHighlights,
  setActiveSearchHighlight,
} from '../lib/readerSearchHighlight';

const mono = 'var(--font-jetbrains-mono), monospace';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function isTocVisible(): boolean {
  const aside = document.querySelector('[data-reader-toc]');
  if (!(aside instanceof HTMLElement)) return false;
  return aside.offsetParent !== null || aside.getClientRects().length > 0;
}

function getActiveHeadingIndex(slugs: string[]): number {
  const activeLink = document.querySelector('[data-reader-toc] a[data-active="true"]');
  const slug = activeLink?.getAttribute('data-slug');
  if (!slug) return 0;
  const idx = slugs.indexOf(slug);
  return idx >= 0 ? idx : 0;
}

export function useReaderVim({
  content,
  searchRootRef,
  disabled = false,
}: {
  content: string;
  searchRootRef: RefObject<HTMLElement | null>;
  disabled?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const headings = useMemo(() => parseHeadings(content), [content]);
  const slugs = useMemo(() => headings.map((h) => h.slug), [headings]);

  const keyStateRef = useRef<ReaderKeyState>(INITIAL_READER_KEY_STATE);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const marksRef = useRef<HTMLElement[]>([]);
  const searchOriginRef = useRef<'match' | 'top' | 'bottom' | 'viewport'>('match');
  const scrollAnimRef = useRef<{
    raf: number | null;
    target: number;
    current: number;
    lastTime: number;
  }>({
    raf: null,
    target: 0,
    current: 0,
    lastTime: 0,
  });

  const [tocFocused, setTocFocused] = useState(false);
  const [tocFocusSlug, setTocFocusSlug] = useState<string | undefined>(undefined);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [matchCount, setMatchCount] = useState(0);
  const [activeMatch, setActiveMatch] = useState(-1);
  const [regexError, setRegexError] = useState<string | null>(null);

  const searchOpenRef = useRef(false);
  const queryRef = useRef('');
  const matchCountRef = useRef(0);
  const activeMatchRef = useRef(-1);
  const disabledRef = useRef(disabled);
  const slugsRef = useRef(slugs);
  const prefersReducedRef = useRef(prefersReducedMotion);

  searchOpenRef.current = searchOpen;
  queryRef.current = query;
  matchCountRef.current = matchCount;
  activeMatchRef.current = activeMatch;
  disabledRef.current = disabled;
  slugsRef.current = slugs;
  prefersReducedRef.current = prefersReducedMotion;

  const scrollBehavior = useCallback(
    (instant = false): ScrollBehavior =>
      instant || prefersReducedRef.current ? 'instant' : 'smooth',
    [],
  );

  const stopSmoothScroll = useCallback(() => {
    const anim = scrollAnimRef.current;
    if (anim.raf !== null) {
      cancelAnimationFrame(anim.raf);
      anim.raf = null;
    }
  }, []);

  // Accumulates rapid/held j/k presses onto one rAF ease-out loop so CSS
  // scroll-behavior never restarts or stutters mid-glide.
  const smoothScrollBy = useCallback(
    (deltaY: number) => {
      if (prefersReducedRef.current) {
        stopSmoothScroll();
        window.scrollBy({ top: deltaY, behavior: 'instant' });
        return;
      }

      const anim = scrollAnimRef.current;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      if (anim.raf === null) {
        anim.current = window.scrollY;
        anim.target = window.scrollY;
        anim.lastTime = performance.now();
      }
      anim.target = Math.min(Math.max(anim.target + deltaY, 0), maxScroll);

      const tick = (now: number) => {
        const dt = Math.min(Math.max((now - anim.lastTime) / 1000, 0.001), 0.05);
        anim.lastTime = now;
        const diff = anim.target - anim.current;
        if (Math.abs(diff) < 0.5) {
          window.scrollTo({ top: anim.target, behavior: 'instant' });
          anim.raf = null;
          return;
        }
        const factor = 1 - Math.exp(-7.5 * dt);
        anim.current += diff * factor;
        window.scrollTo({ top: anim.current, behavior: 'instant' });
        anim.raf = requestAnimationFrame(tick);
      };

      if (anim.raf === null) {
        anim.raf = requestAnimationFrame(tick);
      }
    },
    [stopSmoothScroll],
  );

  const clearLeaderTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearTocFocus = useCallback(() => {
    keyStateRef.current = { ...keyStateRef.current, mode: 'article', pending: null };
    setTocFocused(false);
    setTocFocusSlug(undefined);
  }, []);

  const closeSearch = useCallback(() => {
    clearSearchHighlights(marksRef.current);
    marksRef.current = [];
    searchOriginRef.current = 'match';
    keyStateRef.current = { ...keyStateRef.current, mode: 'article', pending: null };
    setSearchOpen(false);
    setQuery('');
    setMatchCount(0);
    setActiveMatch(-1);
    setRegexError(null);
    searchInputRef.current?.blur();
  }, []);

  const stepSearch = useCallback(
    (direction: 1 | -1) => {
      const marks = marksRef.current;
      const origin = searchOriginRef.current;
      searchOriginRef.current = 'match';
      let next: number;
      if (origin === 'bottom' && direction === -1) {
        next = marks.length - 1;
      } else if (origin === 'top' && direction === 1) {
        next = marks.length > 0 ? 0 : -1;
      } else if (origin === 'match') {
        next = stepMatchIndex(activeMatchRef.current, marks.length, direction);
      } else {
        const tops = marks.map((m) => m.getBoundingClientRect().top);
        next = pickMatchFromViewport(
          tops,
          activeMatchRef.current,
          direction,
          window.innerHeight,
        );
      }
      if (next < 0) return;
      activeMatchRef.current = next;
      setActiveMatch(next);
      setActiveSearchHighlight(marks, next, scrollBehavior());
    },
    [scrollBehavior],
  );

  // Re-run regex highlighting whenever the open search query changes.
  useEffect(() => {
    clearSearchHighlights(marksRef.current);
    marksRef.current = [];

    if (!searchOpen) return;

    const compiled = compileSmartCaseRegex(query);
    if (compiled.kind === 'empty') {
      setRegexError(null);
      setMatchCount(0);
      setActiveMatch(-1);
      return;
    }
    if (compiled.kind === 'invalid') {
      setRegexError(compiled.error);
      setMatchCount(0);
      setActiveMatch(-1);
      return;
    }

    setRegexError(null);
    const root = searchRootRef.current;
    if (!root) return;

    const marks = applySearchHighlights(root, compiled.regex);
    marksRef.current = marks;
    setMatchCount(marks.length);

    if (marks.length > 0) {
      activeMatchRef.current = 0;
      setActiveMatch(0);
      setActiveSearchHighlight(marks, 0, scrollBehavior());
    } else {
      activeMatchRef.current = -1;
      setActiveMatch(-1);
    }

    return () => {
      clearSearchHighlights(marks);
      if (marksRef.current === marks) marksRef.current = [];
    };
  }, [query, searchOpen, searchRootRef, scrollBehavior]);

  // Clear pending highlights and cancel active scroll glide on unmount or manual scroll input.
  useEffect(() => {
    const onManualScroll = () => {
      searchOriginRef.current = 'viewport';
      stopSmoothScroll();
    };
    window.addEventListener('wheel', onManualScroll, { passive: true });
    window.addEventListener('touchstart', onManualScroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', onManualScroll);
      window.removeEventListener('touchstart', onManualScroll);
      stopSmoothScroll();
      clearLeaderTimer();
      clearSearchHighlights(marksRef.current);
      marksRef.current = [];
    };
  }, [clearLeaderTimer, stopSmoothScroll]);

  // Focus the search input immediately when `/` opens the bar.
  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
    searchInputRef.current?.select();
  }, [searchOpen]);

  // Clicking outside the TOC exits TOC focus mode.
  useEffect(() => {
    if (!tocFocused) return;
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('[data-reader-toc]')) return;
      clearTocFocus();
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [tocFocused, clearTocFocus]);

  // Global keyboard handler implementing j/k, gg/G, Space+e, and /.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const inSearchInput =
        searchInputRef.current !== null && target === searchInputRef.current;
      const modalOpen =
        disabledRef.current || document.querySelector('[role="dialog"]') !== null;
      const tocAvailable = isTocVisible() && slugsRef.current.length > 0;
      const activeHeadingIndex = tocAvailable
        ? getActiveHeadingIndex(slugsRef.current)
        : 0;

      const result = reduceReaderKey(keyStateRef.current, {
        key: e.key,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        shiftKey: e.shiftKey,
        inEditable: !inSearchInput && isEditableTarget(target),
        inSearchInput,
        modalOpen,
        tocAvailable,
        headingCount: slugsRef.current.length,
        activeHeadingIndex,
        hasSearchMatches: matchCountRef.current > 0,
        searchActive: searchOpenRef.current || queryRef.current.length > 0,
      });

      keyStateRef.current = result.next;
      if (!result.startTimer) clearLeaderTimer();

      if (result.startTimer) {
        clearLeaderTimer();
        timerRef.current = setTimeout(() => {
          keyStateRef.current = { ...keyStateRef.current, pending: null };
          timerRef.current = null;
        }, LEADER_TIMEOUT_MS);
      }

      const { action } = result;
      if (action.type === 'none') return;

      e.preventDefault();

      switch (action.type) {
        case 'prevent':
          return;
        case 'scroll_by':
          searchOriginRef.current = 'viewport';
          smoothScrollBy(action.deltaY);
          return;
        case 'scroll_top':
          searchOriginRef.current = 'top';
          stopSmoothScroll();
          window.scrollTo({ top: 0, behavior: scrollBehavior() });
          return;
        case 'scroll_bottom':
          searchOriginRef.current = 'bottom';
          stopSmoothScroll();
          window.scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: scrollBehavior(),
          });
          return;
        case 'toc_focus': {
          const slug = slugsRef.current[result.next.tocIndex];
          setTocFocused(true);
          setTocFocusSlug(slug);
          return;
        }
        case 'toc_blur':
          setTocFocused(false);
          setTocFocusSlug(undefined);
          return;
        case 'toc_move': {
          const slug = slugsRef.current[action.index];
          setTocFocusSlug(slug);
          return;
        }
        case 'toc_select': {
          const slug = slugsRef.current[action.index];
          setTocFocused(false);
          setTocFocusSlug(undefined);
          if (slug) {
            const el = document.getElementById(slug);
            if (el) {
              searchOriginRef.current = 'viewport';
              stopSmoothScroll();
              const top = getHeadingThresholdScrollTop(
                el.getBoundingClientRect().top,
                window.scrollY,
                window.innerHeight,
                document.documentElement.scrollHeight,
              );
              window.scrollTo({ top, behavior: scrollBehavior() });
            }
          }
          return;
        }
        case 'search_open':
          setTocFocused(false);
          setTocFocusSlug(undefined);
          if (searchOpenRef.current) {
            searchInputRef.current?.focus();
            searchInputRef.current?.select();
          } else {
            setSearchOpen(true);
          }
          return;
        case 'search_confirm':
          searchInputRef.current?.blur();
          if (marksRef.current.length > 0 && activeMatchRef.current < 0) {
            activeMatchRef.current = 0;
            setActiveMatch(0);
            setActiveSearchHighlight(marksRef.current, 0, scrollBehavior());
          }
          return;
        case 'search_close':
          closeSearch();
          return;
        case 'search_step':
          stepSearch(action.direction);
          return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearLeaderTimer, closeSearch, scrollBehavior, smoothScrollBy, stepSearch, stopSmoothScroll]);

  const searchBar = searchOpen ? (
    <ReaderSearchBar
      inputRef={searchInputRef}
      query={query}
      onQueryChange={setQuery}
      matchCount={matchCount}
      activeMatch={activeMatch}
      invalid={regexError !== null}
      errorTitle={regexError ?? undefined}
      onPrev={() => stepSearch(-1)}
      onNext={() => stepSearch(1)}
      onClose={closeSearch}
    />
  ) : null;

  return {
    tocFocused,
    tocFocusSlug,
    clearTocFocus,
    searchBar,
  };
}

function ReaderSearchBar({
  inputRef,
  query,
  onQueryChange,
  matchCount,
  activeMatch,
  invalid,
  errorTitle,
  onPrev,
  onNext,
  onClose,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  matchCount: number;
  activeMatch: number;
  invalid: boolean;
  errorTitle?: string;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const statusLabel = invalid
    ? 'err'
    : !query
      ? ''
      : matchCount > 0
        ? `${activeMatch + 1}/${matchCount}`
        : '0/0';

  return (
    <div
      role="search"
      aria-label="Search article"
      data-pdf-hide="true"
      data-reader-search-ui="true"
      className="fixed top-[84px] left-4 right-4 sm:left-auto sm:right-6 z-50 flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 shadow-[0_12px_36px_-12px_rgba(0,0,0,0.5)]"
      style={{
        background: 'var(--surface)',
        borderColor: invalid ? 'var(--destructive)' : 'var(--border-strong)',
        fontFamily: mono,
      }}
    >
      <span
        aria-hidden="true"
        className="select-none text-[12.5px] font-semibold"
        style={{ color: invalid ? 'var(--destructive)' : 'var(--accent-coral)' }}
      >
        /
      </span>
      <input
        ref={inputRef}
        type="text"
        autoFocus
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="regex search..."
        aria-label="Search article with regex"
        autoComplete="off"
        spellCheck={false}
        className="flex-1 min-w-0 sm:flex-none sm:w-[210px] bg-transparent text-[12.5px] outline-none placeholder:text-[var(--subtle)]"
        style={{ color: 'var(--text)' }}
      />
      {statusLabel && (
        <span
          title={errorTitle}
          className="min-w-[34px] text-right text-[11px] tabular-nums"
          style={{ color: invalid ? 'var(--destructive)' : 'var(--dim)' }}
        >
          {statusLabel}
        </span>
      )}
      <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[var(--border-color)]" />
      <button
        type="button"
        onClick={onPrev}
        disabled={matchCount === 0}
        aria-label="Previous match"
        title="Previous match (N / Shift+Enter)"
        className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--dim)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[var(--dim)] cursor-pointer disabled:cursor-default"
      >
        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={matchCount === 0}
        aria-label="Next match"
        title="Next match (n)"
        className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--dim)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[var(--dim)] cursor-pointer disabled:cursor-default"
      >
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close search"
        title="Close (Esc)"
        className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--dim)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)] cursor-pointer"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
