'use client';

import { EditorView, Prec, type Text } from '@uiw/react-codemirror';
import { Vim } from '@replit/codemirror-vim';

/**
 * vim-surround (`cs"`, `ds"`, `ys`, visual `S`) for the vim keymap in
 * `@replit/codemirror-vim`.
 *
 * The vim package has no surround support, and it resolves `c`/`d`/`y` to the
 * built-in change/delete/yank operators as soon as they are pressed, so the
 * usual `Vim.mapCommand('cs<character>', ...)` approach never fires. Instead we
 * sit in front of vim's keydown handler, hold those three keys for one
 * keystroke, and either start a surround operation or replay the key to vim.
 *
 * Supported:
 *   cs<old><new>   change the surrounding pair   `"abc"` + cs"' → 'abc'
 *   ds<old>        delete the surrounding pair   `"abc"` + ds"  → abc
 *   ys{motion}<c>  add a pair (visual mode drives the motion)
 *   S<char>        add a pair around the visual selection
 *
 * Pairs: " ' ` ( ) [ ] { } < > and `b`/`B` as aliases for ( ) / { }.
 */

interface SurroundPair {
  open: string;
  close: string;
}

const SURROUND_CHARS: Record<string, SurroundPair> = {
  '"': { open: '"', close: '"' },
  "'": { open: "'", close: "'" },
  '`': { open: '`', close: '`' },
  '(': { open: '(', close: ')' },
  ')': { open: '(', close: ')' },
  b: { open: '(', close: ')' },
  '[': { open: '[', close: ']' },
  ']': { open: '[', close: ']' },
  '{': { open: '{', close: '}' },
  '}': { open: '{', close: '}' },
  B: { open: '{', close: '}' },
  '<': { open: '<', close: '>' },
  '>': { open: '<', close: '>' },
};

type Pending =
  /** `c`, `d` or `y` held back for one key so a following `s` can be seen. */
  | { kind: 'prefix'; char: 'c' | 'd' | 'y' }
  /** `cs` pressed, waiting for the pair to change. */
  | { kind: 'change-old' }
  /** `cs<old>` pressed, waiting for the replacement pair. */
  | { kind: 'change-new'; oldChar: string }
  /** `ds` pressed, waiting for the pair to delete. */
  | { kind: 'delete' }
  /** Waiting for a pair character around a visual selection. */
  | { kind: 'visual'; synthetic: boolean; awaitingMotion: boolean };

interface EditorSurroundState {
  pending: Pending | null;
}

const surroundStates = new WeakMap<EditorView, EditorSurroundState>();

function stateFor(view: EditorView): EditorSurroundState {
  let state = surroundStates.get(view);
  if (!state) {
    state = { pending: null };
    surroundStates.set(view, state);
  }
  return state;
}

interface VimStateLike {
  insertMode?: boolean;
  visualMode?: boolean;
  exMode?: boolean;
  status?: string;
  inputState?: {
    keyBuffer?: string[];
    operator?: string;
  };
}

interface VimCm {
  state: {
    vim?: VimStateLike;
    vimPlugin?: { updateStatus?: () => void };
  };
}

/** The vim package's own CM5-facing editor type. */
type VimEditor = Parameters<typeof Vim.multiSelectHandleKey>[0];

/** The CodeMirror 5 shim the vim package keeps on the EditorView. */
function getCm(view: EditorView): VimCm | undefined {
  return (view as unknown as { cm?: VimCm }).cm;
}

function asVimEditor(cm: VimCm): VimEditor {
  return cm as unknown as VimEditor;
}

function vimCommand(view: EditorView, key: string) {
  const cm = getCm(view);
  const vim = cm?.state.vim;
  if (!cm || !vim) return;
  vim.status = (vim.status ?? '') + key;
  // Same entry point the package's own keydown handler uses, so macros,
  // registers and vim state stay in sync.
  Vim.multiSelectHandleKey(asVimEditor(cm), key, 'user');
  cm.state.vimPlugin?.updateStatus?.();
}

function showMessage(view: EditorView, message: string) {
  const cm = getCm(view);
  const vim = cm?.state.vim;
  if (!cm || !vim) return;
  vim.status = message;
  cm.state.vimPlugin?.updateStatus?.();
}

/** True only when a normal-mode key would start a fresh vim command. */
function isNormalModeIdle(view: EditorView): boolean {
  const vim = getCm(view)?.state.vim;
  if (!vim) return false;
  if (vim.insertMode || vim.visualMode || vim.exMode) return false;
  const input = vim.inputState;
  if (!input) return false;
  if ((input.keyBuffer?.length ?? 0) > 0) return false;
  if (input.operator) return false;
  return true;
}

const MODIFIER_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'AltGraph',
  'CapsLock',
  'NumLock',
  'ScrollLock',
  'Fn',
  'FnLock',
  'Hyper',
  'Super',
  'Symbol',
  'SymbolLock',
]);

function isEscaped(text: string, index: number): boolean {
  let slashes = 0;
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i--) slashes++;
  return slashes % 2 === 1;
}

/** Pairs a symmetric delimiter (`"`, `'`, `` ` ``) within the cursor's line. */
function findQuotePair(doc: Text, pos: number, quote: string) {
  const line = doc.lineAt(pos);
  const text = line.text;
  const hits: number[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] === quote && !isEscaped(text, i)) hits.push(line.from + i);
  }

  // Cursor inside (or on) a normally paired pair. This is the common case and
  // also handles the cursor sitting on either delimiter.
  for (let i = 0; i + 1 < hits.length; i += 2) {
    if (hits[i] <= pos && pos <= hits[i + 1]) {
      return { open: hits[i], close: hits[i + 1] };
    }
  }

  // Unbalanced quotes on the line (`don't`) throw off sequential pairing.
  // Fall back to the nearest quote before the cursor and the next one after it.
  let open = -1;
  for (let i = hits.length - 1; i >= 0; i--) {
    if (hits[i] < pos) {
      open = hits[i];
      break;
    }
  }
  if (open === -1) return null;
  const close = hits.find((hit) => hit > open);
  if (close === undefined) return null;
  return { open, close };
}

/** Finds the innermost balanced `open`/`close` pair that contains `pos`. */
function findDelimitedPair(
  text: string,
  base: number,
  pos: number,
  open: string,
  close: string,
): { open: number; close: number } | null {
  // Unclosed openings at `pos`; the last one is the pair the cursor is in (or
  // the one the closing character under the cursor belongs to).
  const stack: number[] = [];
  for (let i = 0; i < pos && i < text.length; i++) {
    if (text[i] === open) stack.push(i);
    else if (text[i] === close) stack.pop();
  }
  if (text[pos] === open) stack.push(pos);

  const opener = stack.pop();
  if (opener === undefined) return null;

  let depth = 0;
  for (let j = opener + 1; j < text.length; j++) {
    if (text[j] === open) {
      depth++;
    } else if (text[j] === close) {
      if (depth === 0) return { open: base + opener, close: base + j };
      depth--;
    }
  }
  return null;
}

function findBracketPair(doc: Text, pos: number, open: string, close: string) {
  const line = doc.lineAt(pos);
  const inLine = findDelimitedPair(line.text, line.from, pos - line.from, open, close);
  if (inLine) return inLine;
  // Multi-line pairs: fall back to a whole-document match.
  return findDelimitedPair(doc.toString(), 0, pos, open, close);
}

function findSurround(view: EditorView, key: string) {
  const pair = SURROUND_CHARS[key];
  if (!pair) return null;
  const doc = view.state.doc;
  const pos = view.state.selection.main.head;
  if (pair.open === pair.close) return findQuotePair(doc, pos, pair.open);
  return findBracketPair(doc, pos, pair.open, pair.close);
}

function changeSurround(view: EditorView, oldKey: string, newKey: string) {
  const oldPair = SURROUND_CHARS[oldKey];
  const newPair = SURROUND_CHARS[newKey];
  if (!oldPair || !newPair) {
    showMessage(view, `Unsupported surround character: ${!oldPair ? oldKey : newKey}`);
    return;
  }
  if (oldPair.open === newPair.open && oldPair.close === newPair.close) return;

  const found = findSurround(view, oldKey);
  if (!found) {
    showMessage(view, `No surrounding ${oldKey} found`);
    return;
  }
  view.dispatch({
    changes: [
      { from: found.open, to: found.open + 1, insert: newPair.open },
      { from: found.close, to: found.close + 1, insert: newPair.close },
    ],
  });
}

function deleteSurround(view: EditorView, key: string) {
  const found = findSurround(view, key);
  if (!found) {
    showMessage(view, `No surrounding ${key} found`);
    return;
  }
  view.dispatch({
    changes: [
      { from: found.open, to: found.open + 1 },
      { from: found.close, to: found.close + 1 },
    ],
  });
}

function wrapSelection(view: EditorView, key: string) {
  const pair = SURROUND_CHARS[key];
  if (!pair) return;

  const ranges = view.state.selection.ranges
    .filter((range) => range.from !== range.to)
    .map((range) => ({ from: range.from, to: range.to }));

  // Leave visual mode before editing so vim does not fight over the selection.
  const cm = getCm(view);
  if (cm?.state.vim?.visualMode) {
    Vim.exitVisualMode(cm as unknown as Parameters<typeof Vim.exitVisualMode>[0], false);
  }

  if (ranges.length === 0) return;

  view.dispatch({
    changes: ranges.flatMap((range) => [
      { from: range.from, insert: pair.open },
      { from: range.to, insert: pair.close },
    ]),
    selection: { anchor: ranges[0].from + pair.open.length },
  });
}

function handlePendingKey(
  state: EditorSurroundState,
  view: EditorView,
  key: string,
): boolean {
  const pending = state.pending;
  if (!pending) return false;

  switch (pending.kind) {
    case 'prefix': {
      if (key === 's') {
        if (pending.char === 'y') {
          // Drive `ys{motion}` through a real visual selection: vim already
          // knows every motion and text object, including custom ones.
          state.pending = { kind: 'visual', synthetic: true, awaitingMotion: true };
          vimCommand(view, 'v');
        } else if (pending.char === 'c') {
          state.pending = { kind: 'change-old' };
        } else {
          state.pending = { kind: 'delete' };
        }
        return true;
      }
      // Not a surround command (`dw`, `ciw`, `yy`, `3d`, ...). Replay the held
      // key to vim and let the current key through untouched.
      state.pending = null;
      vimCommand(view, pending.char);
      return false;
    }

    case 'change-old': {
      if (!SURROUND_CHARS[key]) {
        state.pending = null;
        showMessage(view, `Unsupported surround character: ${key}`);
        return true;
      }
      state.pending = { kind: 'change-new', oldChar: key };
      return true;
    }

    case 'change-new': {
      state.pending = null;
      changeSurround(view, pending.oldChar, key);
      return true;
    }

    case 'delete': {
      state.pending = null;
      if (!SURROUND_CHARS[key]) {
        showMessage(view, `Unsupported surround character: ${key}`);
        return true;
      }
      deleteSurround(view, key);
      return true;
    }

    case 'visual': {
      if (key === 'S') {
        // `S` again is vim's change-line, not a surround character.
        state.pending = null;
        return false;
      }
      if (pending.synthetic && pending.awaitingMotion) {
        if (key === 's') {
          // `yss`: surround the current line.
          pending.awaitingMotion = false;
          vimCommand(view, 'V');
          return true;
        }
        // First key is the motion (`iw`, `$`, `w`, ...); vim owns it.
        pending.awaitingMotion = false;
        return false;
      }
      if (SURROUND_CHARS[key]) {
        state.pending = null;
        wrapSelection(view, key);
        return true;
      }
      // Extra motions extend the selection while we wait for the pair char.
      return false;
    }
  }
}

function handleKeyDown(event: KeyboardEvent, view: EditorView): boolean {
  if (event.defaultPrevented || event.isComposing) return false;

  const state = stateFor(view);
  const vim = getCm(view)?.state.vim;

  // Esc (or `v` toggling off) leaves visual mode without telling us.
  if (state.pending?.kind === 'visual' && vim && !vim.visualMode) {
    state.pending = null;
  }

  const key = event.key;

  if (state.pending) {
    // Bare modifier keydowns (Shift before `"`, etc.) are not input.
    if (MODIFIER_KEYS.has(key)) return false;

    if (key === 'Escape' || event.ctrlKey || event.metaKey || event.altKey) {
      state.pending = null;
      return false;
    }

    if (key.length !== 1) {
      // Arrow keys and friends may extend a visual selection; otherwise the
      // pending command is abandoned.
      if (state.pending.kind === 'visual') return false;
      state.pending = null;
      return false;
    }

    return handlePendingKey(state, view, key);
  }

  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  if (key.length !== 1) return false;

  // Visual mode: `S<char>` works like vim-surround.
  if (key === 'S' && vim?.visualMode) {
    state.pending = { kind: 'visual', synthetic: false, awaitingMotion: false };
    return true;
  }

  // Hold c/d/y for one key so `cs`, `ds`, `ys` can win; anything else replays.
  if ((key === 'c' || key === 'd' || key === 'y') && isNormalModeIdle(view)) {
    state.pending = { kind: 'prefix', char: key };
    return true;
  }

  return false;
}

function resetPending(view: EditorView) {
  const state = surroundStates.get(view);
  if (state) state.pending = null;
}

/** True when vim-surround is holding a prefix or visual-surround key for this view. */
export function isVimSurroundPending(view: EditorView): boolean {
  return Boolean(surroundStates.get(view)?.pending);
}

/** CodeMirror extension: vim-surround keys in front of the vim keymap. */
export function vimSurround() {
  return Prec.highest(
    EditorView.domEventHandlers({
      keydown: handleKeyDown,
      mousedown: (_event, view) => {
        resetPending(view);
        return false;
      },
      blur: (_event, view) => {
        resetPending(view);
        return false;
      },
    }),
  );
}
