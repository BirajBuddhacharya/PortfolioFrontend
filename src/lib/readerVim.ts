export type ReaderMode = 'article' | 'toc' | 'search';
export type PendingKey = null | 'space' | 'g';

export interface ReaderKeyState {
  mode: ReaderMode;
  pending: PendingKey;
  tocIndex: number;
}

export const INITIAL_READER_KEY_STATE: ReaderKeyState = {
  mode: 'article',
  pending: null,
  tocIndex: 0,
};

export const READER_SCROLL_STEP = 120;
export const LEADER_TIMEOUT_MS = 800;

export type ReaderAction =
  | { type: 'none' }
  | { type: 'prevent' }
  | { type: 'scroll_by'; deltaY: number }
  | { type: 'scroll_top' }
  | { type: 'scroll_bottom' }
  | { type: 'toc_focus' }
  | { type: 'toc_blur' }
  | { type: 'toc_move'; index: number }
  | { type: 'toc_select'; index: number }
  | { type: 'search_open' }
  | { type: 'search_confirm' }
  | { type: 'search_close' }
  | { type: 'search_step'; direction: 1 | -1 };

export interface ReaderKeyInput {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  inEditable: boolean;
  inSearchInput: boolean;
  modalOpen: boolean;
  tocAvailable: boolean;
  headingCount: number;
  activeHeadingIndex: number;
  hasSearchMatches: boolean;
  searchActive: boolean;
}

export interface ReaderKeyResult {
  next: ReaderKeyState;
  action: ReaderAction;
  startTimer?: 'space' | 'g';
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Pure key-transition reducer for blog, project, and share reading views.
 * Keeps focus mode and multi-key leader prefixes in one state object.
 */
export function reduceReaderKey(
  state: ReaderKeyState,
  input: ReaderKeyInput,
): ReaderKeyResult {
  if (input.modalOpen) {
    return { next: state, action: { type: 'none' } };
  }

  if (input.inSearchInput) {
    if (input.key === 'Escape') {
      return {
        next: { ...state, mode: 'article', pending: null },
        action: { type: 'search_close' },
      };
    }
    if (input.key === 'Enter') {
      if (input.shiftKey) {
        return {
          next: { ...state, pending: null },
          action: { type: 'search_step', direction: -1 },
        };
      }
      return {
        next: { ...state, mode: 'article', pending: null },
        action: { type: 'search_confirm' },
      };
    }
    return { next: state, action: { type: 'none' } };
  }

  if (input.inEditable) {
    return { next: state, action: { type: 'none' } };
  }

  if (input.ctrlKey || input.metaKey || input.altKey) {
    return {
      next: state.pending ? { ...state, pending: null } : state,
      action: { type: 'none' },
    };
  }

  if (state.pending === 'space') {
    if (input.key === 'e' && input.tocAvailable && input.headingCount > 0) {
      if (state.mode === 'toc') {
        return {
          next: { ...state, mode: 'article', pending: null },
          action: { type: 'toc_blur' },
        };
      }
      const tocIndex = clamp(input.activeHeadingIndex, 0, input.headingCount - 1);
      return {
        next: { ...state, mode: 'toc', pending: null, tocIndex },
        action: { type: 'toc_focus' },
      };
    }
    // Non-`e` key cancels the pending leader and runs normally.
    return reduceReaderKey({ ...state, pending: null }, input);
  }

  if (state.pending === 'g') {
    if (input.key === 'g') {
      if (state.mode === 'toc' && input.headingCount > 0) {
        return {
          next: { ...state, pending: null, tocIndex: 0 },
          action: { type: 'toc_move', index: 0 },
        };
      }
      return {
        next: { ...state, pending: null },
        action: { type: 'scroll_top' },
      };
    }
    return reduceReaderKey({ ...state, pending: null }, input);
  }

  if (input.key === '/') {
    return {
      next: { ...state, mode: 'search', pending: null },
      action: { type: 'search_open' },
    };
  }

  if (input.key === ' ' && input.tocAvailable && input.headingCount > 0) {
    return {
      next: { ...state, pending: 'space' },
      action: { type: 'prevent' },
      startTimer: 'space',
    };
  }

  if (input.key === 'Escape') {
    if (input.searchActive) {
      return {
        next: { ...state, mode: 'article', pending: null },
        action: { type: 'search_close' },
      };
    }
    if (state.mode === 'toc') {
      return {
        next: { ...state, mode: 'article', pending: null },
        action: { type: 'toc_blur' },
      };
    }
    return { next: { ...state, pending: null }, action: { type: 'none' } };
  }

  if (input.key === 'g') {
    return {
      next: { ...state, pending: 'g' },
      action: { type: 'prevent' },
      startTimer: 'g',
    };
  }

  if (input.key === 'G') {
    if (state.mode === 'toc' && input.headingCount > 0) {
      const last = input.headingCount - 1;
      return {
        next: { ...state, pending: null, tocIndex: last },
        action: { type: 'toc_move', index: last },
      };
    }
    return {
      next: { ...state, pending: null },
      action: { type: 'scroll_bottom' },
    };
  }

  if (input.key === 'j') {
    if (state.mode === 'toc' && input.headingCount > 0) {
      const index = clamp(state.tocIndex + 1, 0, input.headingCount - 1);
      return {
        next: { ...state, pending: null, tocIndex: index },
        action: { type: 'toc_move', index },
      };
    }
    return {
      next: { ...state, pending: null },
      action: { type: 'scroll_by', deltaY: READER_SCROLL_STEP },
    };
  }

  if (input.key === 'k') {
    if (state.mode === 'toc' && input.headingCount > 0) {
      const index = clamp(state.tocIndex - 1, 0, input.headingCount - 1);
      return {
        next: { ...state, pending: null, tocIndex: index },
        action: { type: 'toc_move', index },
      };
    }
    return {
      next: { ...state, pending: null },
      action: { type: 'scroll_by', deltaY: -READER_SCROLL_STEP },
    };
  }

  if (input.key === 'Enter' && state.mode === 'toc' && input.headingCount > 0) {
    const index = clamp(state.tocIndex, 0, input.headingCount - 1);
    return {
      next: { ...state, mode: 'article', pending: null, tocIndex: index },
      action: { type: 'toc_select', index },
    };
  }

  if ((input.key === 'n' || input.key === 'N') && input.searchActive && input.hasSearchMatches && state.mode !== 'toc') {
    return {
      next: { ...state, pending: null },
      action: { type: 'search_step', direction: input.key === 'n' ? 1 : -1 },
    };
  }

  return { next: state, action: { type: 'none' } };
}

export type CompiledSearch =
  | { kind: 'empty' }
  | { kind: 'invalid'; error: string }
  | { kind: 'ready'; regex: RegExp };

/** Compiles a regex with Vim smartcase (case-insensitive unless uppercase is present). */
export function compileSmartCaseRegex(query: string): CompiledSearch {
  if (!query) return { kind: 'empty' };
  const ignoreCase = !/[A-Z]/.test(query);
  try {
    return { kind: 'ready', regex: new RegExp(query, ignoreCase ? 'gi' : 'g') };
  } catch (err) {
    return {
      kind: 'invalid',
      error: err instanceof Error ? err.message : 'Invalid regex',
    };
  }
}

export function stepMatchIndex(
  current: number,
  total: number,
  direction: 1 | -1,
): number {
  if (total <= 0) return -1;
  if (current < 0 || current >= total) {
    return direction === 1 ? 0 : total - 1;
  }
  return (current + direction + total) % total;
}

/**
 * Steps from `current` while it remains visible in the viewport; once the user
 * scrolls away (e.g. via `G`, `gg`, or wheel), picks the next match forward
 * from the viewport top or backward from the viewport bottom.
 */
export function pickMatchFromViewport(
  tops: number[],
  current: number,
  direction: 1 | -1,
  viewportHeight: number,
): number {
  if (tops.length === 0) return -1;

  if (current >= 0 && current < tops.length) {
    const curTop = tops[current];
    if (curTop >= 0 && curTop <= viewportHeight) {
      return stepMatchIndex(current, tops.length, direction);
    }
  }

  if (direction === 1) {
    const idx = tops.findIndex((top) => top >= 0);
    return idx >= 0 ? idx : 0;
  }

  for (let i = tops.length - 1; i >= 0; i--) {
    if (tops[i] <= viewportHeight) return i;
  }
  return tops.length - 1;
}
