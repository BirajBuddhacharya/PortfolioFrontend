import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import {
  INITIAL_READER_KEY_STATE,
  compileSmartCaseRegex,
  pickMatchFromViewport,
  reduceReaderKey,
  stepMatchIndex,
  type ReaderKeyInput,
  type ReaderKeyState,
} from '../../src/lib/readerVim.ts';

function keyInput(overrides: Partial<ReaderKeyInput> & { key: string }): ReaderKeyInput {
  return {
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    inEditable: false,
    inSearchInput: false,
    modalOpen: false,
    tocAvailable: true,
    headingCount: 4,
    activeHeadingIndex: 1,
    hasSearchMatches: false,
    searchActive: false,
    ...overrides,
  };
}

function press(state: ReaderKeyState, overrides: Partial<ReaderKeyInput> & { key: string }) {
  return reduceReaderKey(state, keyInput(overrides));
}

describe('reduceReaderKey — article scrolling', () => {
  it('scrolls down on j and up on k', () => {
    const down = press(INITIAL_READER_KEY_STATE, { key: 'j' });
    assert.deepEqual(down.action, { type: 'scroll_by', deltaY: 120 });

    const up = press(INITIAL_READER_KEY_STATE, { key: 'k' });
    assert.deepEqual(up.action, { type: 'scroll_by', deltaY: -120 });
  });

  it('scrolls to top on gg and bottom on G', () => {
    const firstG = press(INITIAL_READER_KEY_STATE, { key: 'g' });
    assert.equal(firstG.next.pending, 'g');
    assert.equal(firstG.startTimer, 'g');
    assert.deepEqual(firstG.action, { type: 'prevent' });

    const secondG = press(firstG.next, { key: 'g' });
    assert.equal(secondG.next.pending, null);
    assert.deepEqual(secondG.action, { type: 'scroll_top' });

    const bottom = press(INITIAL_READER_KEY_STATE, { key: 'G', shiftKey: true });
    assert.deepEqual(bottom.action, { type: 'scroll_bottom' });
  });

  it('cancels pending g and handles the next key normally', () => {
    const afterG = press(INITIAL_READER_KEY_STATE, { key: 'g' }).next;
    const afterJ = press(afterG, { key: 'j' });
    assert.equal(afterJ.next.pending, null);
    assert.deepEqual(afterJ.action, { type: 'scroll_by', deltaY: 120 });
  });
});

describe('reduceReaderKey — Space + e TOC toggle', () => {
  it('enters TOC mode on Space + e at the active heading index', () => {
    const space = press(INITIAL_READER_KEY_STATE, { key: ' ' });
    assert.equal(space.next.pending, 'space');
    assert.equal(space.startTimer, 'space');
    assert.deepEqual(space.action, { type: 'prevent' });

    const enterToc = press(space.next, { key: 'e', activeHeadingIndex: 2 });
    assert.equal(enterToc.next.mode, 'toc');
    assert.equal(enterToc.next.pending, null);
    assert.equal(enterToc.next.tocIndex, 2);
    assert.deepEqual(enterToc.action, { type: 'toc_focus' });
  });

  it('does not intercept Space when TOC is unavailable', () => {
    const res = press(INITIAL_READER_KEY_STATE, { key: ' ', tocAvailable: false, headingCount: 0 });
    assert.equal(res.next.pending, null);
    assert.deepEqual(res.action, { type: 'none' });
  });

  it('moves, clamps, jumps, and selects headings while TOC is focused', () => {
    const tocState: ReaderKeyState = { mode: 'toc', pending: null, tocIndex: 2 };

    const down1 = press(tocState, { key: 'j' });
    assert.equal(down1.next.tocIndex, 3);
    assert.deepEqual(down1.action, { type: 'toc_move', index: 3 });

    const downClamped = press(down1.next, { key: 'j' });
    assert.equal(downClamped.next.tocIndex, 3);
    assert.deepEqual(downClamped.action, { type: 'toc_move', index: 3 });

    const up = press(downClamped.next, { key: 'k' });
    assert.equal(up.next.tocIndex, 2);
    assert.deepEqual(up.action, { type: 'toc_move', index: 2 });

    const top = press(press(up.next, { key: 'g' }).next, { key: 'g' });
    assert.equal(top.next.tocIndex, 0);
    assert.deepEqual(top.action, { type: 'toc_move', index: 0 });

    const bottom = press(top.next, { key: 'G', shiftKey: true });
    assert.equal(bottom.next.tocIndex, 3);
    assert.deepEqual(bottom.action, { type: 'toc_move', index: 3 });

    const selected = press(bottom.next, { key: 'Enter' });
    assert.equal(selected.next.mode, 'article');
    assert.deepEqual(selected.action, { type: 'toc_select', index: 3 });
  });

  it('exits TOC mode on Space + e or Escape', () => {
    const tocState: ReaderKeyState = { mode: 'toc', pending: null, tocIndex: 1 };

    const viaSpaceE = press(press(tocState, { key: ' ' }).next, { key: 'e' });
    assert.equal(viaSpaceE.next.mode, 'article');
    assert.deepEqual(viaSpaceE.action, { type: 'toc_blur' });

    const viaEsc = press(tocState, { key: 'Escape' });
    assert.equal(viaEsc.next.mode, 'article');
    assert.deepEqual(viaEsc.action, { type: 'toc_blur' });
  });

  it('cancels pending Space and runs the next key normally', () => {
    const afterSpace = press(INITIAL_READER_KEY_STATE, { key: ' ' }).next;
    const afterK = press(afterSpace, { key: 'k' });
    assert.equal(afterK.next.pending, null);
    assert.deepEqual(afterK.action, { type: 'scroll_by', deltaY: -120 });
  });
});

describe('reduceReaderKey — search and guards', () => {
  it('opens search on / from article or toc mode', () => {
    const fromArticle = press(INITIAL_READER_KEY_STATE, { key: '/' });
    assert.equal(fromArticle.next.mode, 'search');
    assert.deepEqual(fromArticle.action, { type: 'search_open' });

    const fromToc = press({ mode: 'toc', pending: null, tocIndex: 1 }, { key: '/' });
    assert.equal(fromToc.next.mode, 'search');
    assert.deepEqual(fromToc.action, { type: 'search_open' });
  });

  it('handles Enter, Shift+Enter, and Escape inside search input while letting typing through', () => {
    const state: ReaderKeyState = { mode: 'search', pending: null, tocIndex: 0 };

    assert.deepEqual(press(state, { key: 'j', inSearchInput: true }).action, { type: 'none' });
    assert.deepEqual(press(state, { key: '/', inSearchInput: true }).action, { type: 'none' });
    assert.deepEqual(press(state, { key: ' ', inSearchInput: true }).action, { type: 'none' });

    const confirm = press(state, { key: 'Enter', inSearchInput: true, searchActive: true });
    assert.equal(confirm.next.mode, 'article');
    assert.deepEqual(confirm.action, { type: 'search_confirm' });
    assert.deepEqual(press(state, { key: 'Enter', inSearchInput: true, shiftKey: true }).action, {
      type: 'search_step',
      direction: -1,
    });

    const esc = press(state, { key: 'Escape', inSearchInput: true, searchActive: true });
    assert.equal(esc.next.mode, 'article');
    assert.deepEqual(esc.action, { type: 'search_close' });
  });

  it('cycles matches with n/N and clears with Escape when search is active and blurred', () => {
    const next = press(INITIAL_READER_KEY_STATE, {
      key: 'n',
      searchActive: true,
      hasSearchMatches: true,
    });
    assert.deepEqual(next.action, { type: 'search_step', direction: 1 });

    const prev = press(INITIAL_READER_KEY_STATE, {
      key: 'N',
      shiftKey: true,
      searchActive: true,
      hasSearchMatches: true,
    });
    assert.deepEqual(prev.action, { type: 'search_step', direction: -1 });

    const esc = press(INITIAL_READER_KEY_STATE, {
      key: 'Escape',
      searchActive: true,
      hasSearchMatches: true,
    });
    assert.deepEqual(esc.action, { type: 'search_close' });
  });

  it('ignores shortcuts inside editable fields, when modal is open, or with modifiers', () => {
    assert.deepEqual(press(INITIAL_READER_KEY_STATE, { key: 'j', inEditable: true }).action, {
      type: 'none',
    });
    assert.deepEqual(press(INITIAL_READER_KEY_STATE, { key: '/', inEditable: true }).action, {
      type: 'none',
    });
    assert.deepEqual(press(INITIAL_READER_KEY_STATE, { key: 'j', modalOpen: true }).action, {
      type: 'none',
    });
    assert.deepEqual(press(INITIAL_READER_KEY_STATE, { key: 'j', ctrlKey: true }).action, {
      type: 'none',
    });
    assert.deepEqual(press(INITIAL_READER_KEY_STATE, { key: '/', metaKey: true }).action, {
      type: 'none',
    });
    assert.deepEqual(press(INITIAL_READER_KEY_STATE, { key: 'k', altKey: true }).action, {
      type: 'none',
    });
  });
});

describe('compileSmartCaseRegex', () => {
  it('returns empty for blank input', () => {
    assert.deepEqual(compileSmartCaseRegex(''), { kind: 'empty' });
  });

  it('is case-insensitive when query is all lowercase', () => {
    const res = compileSmartCaseRegex('hello\\s+world');
    assert.equal(res.kind, 'ready');
    if (res.kind === 'ready') {
      assert.equal(res.regex.flags, 'gi');
      assert.equal(res.regex.test('Hello   WORLD'), true);
    }
  });

  it('is case-sensitive when query contains uppercase', () => {
    const res = compileSmartCaseRegex('Hello');
    assert.equal(res.kind, 'ready');
    if (res.kind === 'ready') {
      assert.equal(res.regex.flags, 'g');
      assert.equal(res.regex.test('hello'), false);
      assert.equal(res.regex.test('Hello'), true);
    }
  });

  it('returns invalid for malformed regex instead of throwing', () => {
    const res = compileSmartCaseRegex('[unclosed');
    assert.equal(res.kind, 'invalid');
  });
});

describe('stepMatchIndex', () => {
  it('wraps forward and backward and returns -1 when empty', () => {
    assert.equal(stepMatchIndex(0, 0, 1), -1);
    assert.equal(stepMatchIndex(-1, 3, 1), 0);
    assert.equal(stepMatchIndex(-1, 3, -1), 2);
    assert.equal(stepMatchIndex(2, 3, 1), 0);
    assert.equal(stepMatchIndex(0, 3, -1), 2);
    assert.equal(stepMatchIndex(1, 3, 1), 2);
  });
});

describe('pickMatchFromViewport', () => {
  it('returns -1 when there are no matches', () => {
    assert.equal(pickMatchFromViewport([], 0, 1, 900), -1);
  });

  it('steps from current match when it is still visible in the viewport', () => {
    const tops = [100, 350, 700, 1200];
    assert.equal(pickMatchFromViewport(tops, 1, 1, 900), 2);
    assert.equal(pickMatchFromViewport(tops, 1, -1, 900), 0);
  });

  it('picks the last match from the bottom on Shift+N after scrolling to G', () => {
    const tops = [-1600, -1200, -800, -300, 220, 640];
    assert.equal(pickMatchFromViewport(tops, 0, -1, 900), 5);
  });

  it('picks the first match from the top on n after scrolling to gg', () => {
    const tops = [180, 420, 1100, 1500];
    assert.equal(pickMatchFromViewport(tops, 3, 1, 900), 0);
  });

  it('wraps when no matches exist in the requested direction from the viewport', () => {
    assert.equal(pickMatchFromViewport([-800, -400], 0, 1, 900), 0);
    assert.equal(pickMatchFromViewport([1200, 1600], 0, -1, 900), 1);
  });
});
