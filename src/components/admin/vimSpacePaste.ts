'use client';

import { EditorView, Prec } from '@uiw/react-codemirror';
import { Vim } from '@replit/codemirror-vim';
import { isVimSurroundPending } from './vimSurround';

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

type VimEditor = Parameters<typeof Vim.multiSelectHandleKey>[0];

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

function getCm(view: EditorView): VimCm | undefined {
  return (view as unknown as { cm?: VimCm }).cm;
}

function replaySpace(view: EditorView) {
  const cm = getCm(view);
  const vim = cm?.state.vim;
  if (!cm || !vim) return;
  vim.status = (vim.status ?? '') + '<Space>';
  Vim.multiSelectHandleKey(cm as unknown as VimEditor, '<Space>', 'user');
  cm.state.vimPlugin?.updateStatus?.();
}

function isNormalOrVisualIdle(view: EditorView): boolean {
  if (isVimSurroundPending(view)) return false;
  const vim = getCm(view)?.state.vim;
  if (!vim) return false;
  if (vim.insertMode || vim.exMode) return false;
  const input = vim.inputState;
  if (!input) return false;
  if ((input.keyBuffer?.length ?? 0) > 0) return false;
  if (input.operator) return false;
  return true;
}

/**
 * CodeMirror extension: `<Space>p` in normal or visual mode pastes from the
 * system clipboard (text or images). Any other key after `<Space>` replays
 * `<Space>` to vim so default space-bar movement is preserved.
 */
export function vimSpacePaste(
  onPaste: (view: EditorView, range: { from: number; to: number }) => void,
) {
  const pendingViews = new WeakSet<EditorView>();

  return Prec.highest(
    EditorView.domEventHandlers({
      keydown(event, view) {
        if (event.defaultPrevented || event.isComposing) return false;

        const key = event.key;

        if (pendingViews.has(view)) {
          if (MODIFIER_KEYS.has(key)) return false;
          pendingViews.delete(view);

          if (key === 'Escape' || event.ctrlKey || event.metaKey || event.altKey) {
            return false;
          }

          if (key === 'p') {
            const { from, to } = view.state.selection.main;
            const cm = getCm(view);
            if (cm?.state.vim?.visualMode) {
              Vim.exitVisualMode(
                cm as unknown as Parameters<typeof Vim.exitVisualMode>[0],
                false,
              );
            }
            onPaste(view, { from, to });
            return true;
          }

          replaySpace(view);
          return false;
        }

        if (event.ctrlKey || event.metaKey || event.altKey) return false;
        if (key === ' ' && isNormalOrVisualIdle(view)) {
          pendingViews.add(view);
          return true;
        }

        return false;
      },
      mousedown(_event, view) {
        pendingViews.delete(view);
        return false;
      },
      blur(_event, view) {
        pendingViews.delete(view);
        return false;
      },
    }),
  );
}
