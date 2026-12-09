'use client';

import { useEffect, useImperativeHandle, useMemo, useRef, useState, type DragEvent, type RefObject } from 'react';
import CodeMirror, {
  Decoration,
  EditorView,
  Prec,
  RangeSetBuilder,
  ViewPlugin,
  keymap,
  type DecorationSet,
  type ReactCodeMirrorRef,
  type ViewUpdate,
} from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { HighlightStyle, syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { Vim, vim } from '@replit/codemirror-vim';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { ImagePlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/components/lib/utils';
import { QueryKeys } from '../../lib/queryKeys';
import { htmlToMarkdown, shouldConvertHtmlToMarkdown } from '../../lib/notionCopy';
import { useUploadImage } from '../../services/uploadService';
import { vimSearchExtras } from './vimSearchExtras';
import { vimSpacePaste } from './vimSpacePaste';
import { vimSurround } from './vimSurround';

export interface EditorCursorPosition {
  /** 1-indexed markdown source line number. */
  line: number;
  /** Total lines in the document. */
  lineCount: number;
  /** Viewport Y coordinate of the cursor line. */
  clientY: number;
}

function readCursorPosition(view: EditorView): EditorCursorPosition {
  const head = view.state.selection.main.head;
  const line = view.state.doc.lineAt(head).number;
  const lineCount = view.state.doc.lines;
  const coords = view.coordsAtPos(head);
  const clientY = coords
    ? coords.top
    : view.documentTop + view.lineBlockAt(head).top;
  return { line, lineCount, clientY };
}

export type MarkdownEditorHandle = {
  /** Focus the editor and select `[from, to)`, scrolling it into view. */
  select: (from: number, to: number) => void;
  /** Focus the editor at a 1-indexed source line, optionally aligning it to `targetClientY`. */
  focusLine: (line: number, targetClientY?: number) => void;
  /** Return viewport `top` coordinates for each character offset in the document. */
  getOffsetTops: (offsets: number[]) => number[] | null;
  /** Return the current cursor line and viewport Y coordinate. */
  getCursorPosition: () => EditorCursorPosition | null;
};

const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i;

function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || (!file.type && IMAGE_EXT_RE.test(file.name));
}

function hasTransferFiles(dt: DataTransfer | null): boolean {
  if (!dt) return false;
  if (dt.files && dt.files.length > 0) return true;
  if (dt.items) {
    for (const item of Array.from(dt.items)) {
      if (item.kind === 'file') return true;
    }
  }
  return false;
}

function getImageFiles(dt: DataTransfer | null): File[] {
  if (!dt) return [];
  const files: File[] = [];
  if (dt.items && dt.items.length > 0) {
    for (const item of Array.from(dt.items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file && isImageFile(file)) files.push(file);
      }
    }
  }
  if (files.length === 0 && dt.files && dt.files.length > 0) {
    for (const file of Array.from(dt.files)) {
      if (isImageFile(file)) files.push(file);
    }
  }
  return files;
}

function normalizeImageName(file: File): string {
  if (file.name && file.name !== 'blob') return file.name;
  const ext = file.type.split('/')[1]?.split('+')[0] || 'png';
  return `image.${ext}`;
}

function makeUniquePlaceholder(name: string, docText: string, reserved: Set<string>): string {
  const safeName = name.replace(/[\[\]\r\n]/g, '');
  const base = `![Uploading ${safeName}...]()`;
  if (!docText.includes(base) && !reserved.has(base)) {
    reserved.add(base);
    return base;
  }
  let i = 2;
  while (true) {
    const candidate = `![Uploading ${safeName} (${i})...]()`;
    if (!docText.includes(candidate) && !reserved.has(candidate)) {
      reserved.add(candidate);
      return candidate;
    }
    i++;
  }
}

function formatImageMarkdown(name: string, url: string, alt?: string | null): string {
  const rawAlt = (alt?.trim() || name.replace(/\.[^.]+$/, '') || 'image').replace(/[\[\]\r\n]/g, '');
  return `![${rawAlt}](${url})`;
}

/** Matches the plain-textarea look the forms used before. */
const theme = EditorView.theme(
  {
    '&': { background: 'transparent', color: 'var(--text-secondary)', fontSize: '13.5px' },
    '&.cm-focused': { outline: 'none' },
    '.cm-content': {
      padding: '0 0 180px 0',
      minHeight: '420px',
      fontFamily: 'var(--font-jetbrains-mono), ui-monospace, monospace',
      lineHeight: '1.85',
      caretColor: 'var(--accent-coral)',
    },
    // Base theme sets overflow-x:auto, which makes the browser compute
    // overflow-y:auto too, so a scrollbar flashes mid-remeasure on edits.
    // lineWrapping means we never scroll sideways; clip is the one value
    // that does not propagate to the other axis.
    '.cm-scroller': { overflowX: 'clip' },
    '.cm-gutters': { display: 'none' },
    '.cm-line': { padding: 0 },
    '.cm-activeLine': { background: 'transparent' },
    // 1px is the default and is easy to lose on this background.
    '.cm-cursor, .cm-cursor-primary': { borderLeftColor: 'var(--accent-coral)', borderLeftWidth: '2px' },
    '.cm-fat-cursor': { background: 'var(--accent-coral) !important', color: 'var(--accent-coral-fg) !important' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
      background: 'rgba(255,107,107,0.22) !important',
    },
    // Matches found inside a visual-mode search scope.
    '.cm-vim-scoped-search': {
      background: 'rgba(255,107,107,0.3)',
      borderRadius: '2px',
    },
    // In-place preview of `:s/old/new/`; the document is not modified yet.
    '.cm-vim-substitute-preview': {
      background: 'rgba(255,107,107,0.85)',
      color: 'var(--accent-coral-fg)',
      borderRadius: '2px',
      boxShadow: '0 0 0 1px rgba(255,107,107,0.45)',
    },
    // A `---` line is an author's divider, not a setext H2 underline. Keep the
    // text above it body-coloured and mute the underline (the preview does the
    // same transformation; see `splitSetextRules` in Prose.tsx).
    '.cm-setext-as-body, .cm-setext-as-body *': {
      color: 'var(--text-secondary) !important',
      fontWeight: '400 !important',
    },
    '.cm-setext-as-rule, .cm-setext-as-rule *': {
      color: 'var(--dim) !important',
      fontWeight: '400 !important',
    },
    '.cm-panels': {
      background: 'transparent',
      borderTop: '1px solid var(--border-color)',
      color: 'var(--dim)',
      fontFamily: 'var(--font-jetbrains-mono), ui-monospace, monospace',
      fontSize: '11.5px',
    },
    // The vim mode line and `:`/`/` prompt belong to the page, not the editor:
    // pin them to the bottom of the viewport like a real status line.
    '.cm-panels.cm-panels-bottom': {
      position: 'fixed',
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 40,
      background: 'var(--surface)',
      borderTop: '1px solid var(--border-color)',
      padding: '1px 14px',
    },
    '.cm-vim-panel input': { color: 'var(--text)', outline: 'none' },
    '.cm-vim-panel .cm-vim-message': { color: 'var(--text) !important' },
    // While a `:`/`/` prompt is open the package appends the accumulated key
    // string (just the prompt char) after the dialog; hide that duplicate.
    '.cm-vim-panel:has(input) > span:last-child': { display: 'none' },
  },
  { dark: true },
);

// `jk` leaves insert mode, the usual escape-key replacement.
Vim.map('jk', '<Esc>', 'insert');

/**
 * Save from inside the editor: the form's Save button is the only way out
 * otherwise, and `:w` / Ctrl-S are what anyone in vim mode reaches for.
 */
const saveAndExitHandlers = new WeakMap<EditorView, () => boolean>();

const submitForm = (view: EditorView) => {
  const form = view.dom.closest('form');
  const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!form || submit?.disabled) return false;
  form.requestSubmit();
  return true;
};

const submitAndExit = (view: EditorView) => {
  const form = view.dom.closest('form');
  const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!form || submit?.disabled) return false;
  const handled = saveAndExitHandlers.get(view)?.() ?? false;
  return handled || submitForm(view);
};

Vim.defineEx('write', 'w', (cm) => submitForm(cm.cm6));
Vim.defineEx('wq', 'wq', (cm) => submitAndExit(cm.cm6));
Vim.defineEx('x', 'x', (cm) => submitAndExit(cm.cm6));

/** Markdown tokens, tuned for the dark admin background. */
const highlight = HighlightStyle.define([
  { tag: t.heading, color: 'var(--accent-coral)', fontWeight: '600' },
  { tag: t.strong, color: 'var(--text)', fontWeight: '600' },
  { tag: t.emphasis, color: 'var(--text)', fontStyle: 'italic' },
  { tag: t.link, color: '#3B82F6' },
  { tag: t.url, color: 'var(--subtle)' },
  { tag: t.monospace, color: '#10B981' },
  { tag: t.quote, color: 'var(--dim)', fontStyle: 'italic' },
  { tag: t.processingInstruction, color: 'var(--accent-coral)' },
  { tag: t.strikethrough, color: 'var(--subtle)', textDecoration: 'line-through' },
]);

const inlineMathDelimDeco = Decoration.mark({ class: 'cm-inline-math-delim' });
const inlineMathBodyDeco = Decoration.mark({ class: 'cm-inline-math' });

const CODE_OR_URL_NODES = new Set([
  'FencedCode',
  'CodeBlock',
  'InlineCode',
  'CodeText',
  'CodeMark',
  'URL',
]);

function isEscaped(text: string, idx: number): boolean {
  let slashes = 0;
  for (let i = idx - 1; i >= 0 && text[i] === '\\'; i--) slashes++;
  return slashes % 2 === 1;
}

function buildInlineMathDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const tree = syntaxTree(view.state);

  const isSkippedPos = (pos: number) => {
    let node: ReturnType<typeof tree.resolveInner> | null = tree.resolveInner(pos, 1);
    while (node) {
      if (CODE_OR_URL_NODES.has(node.name)) return true;
      node = node.parent;
    }
    return false;
  };

  let lastLineNum = -1;
  for (const { from, to } of view.visibleRanges) {
    let pos = from;
    while (pos <= to) {
      const line = view.state.doc.lineAt(pos);
      if (line.number > lastLineNum) {
        lastLineNum = line.number;
        const text = line.text;
        let i = 0;
        while (i < text.length) {
          if (text[i] !== '$' || isEscaped(text, i) || isSkippedPos(line.from + i)) {
            i++;
            continue;
          }
          const delimLen = text[i + 1] === '$' ? 2 : 1;
          let closeIdx = -1;
          let j = i + delimLen;
          while (j < text.length) {
            if (text[j] === '$' && !isEscaped(text, j) && !isSkippedPos(line.from + j)) {
              const isDouble = text[j + 1] === '$';
              if ((delimLen === 2 && isDouble) || (delimLen === 1 && !isDouble)) {
                closeIdx = j;
                break;
              }
            }
            j++;
          }
          if (closeIdx > i + delimLen) {
            const absStart = line.from + i;
            const absEnd = line.from + closeIdx;
            builder.add(absStart, absStart + delimLen, inlineMathDelimDeco);
            builder.add(absStart + delimLen, absEnd, inlineMathBodyDeco);
            builder.add(absEnd, absEnd + delimLen, inlineMathDelimDeco);
            i = closeIdx + delimLen;
          } else {
            i += delimLen;
          }
        }
      }
      if (line.to >= to) break;
      pos = line.to + 1;
    }
  }
  return builder.finish();
}

const inlineMathHighlighter = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildInlineMathDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildInlineMathDecorations(update.view);
      }
    }
  },
  { decorations: (v) => v.decorations },
);

const setextBodyMark = Decoration.mark({ class: 'cm-setext-as-body' });
const setextRuleMark = Decoration.mark({ class: 'cm-setext-as-rule' });

/**
 * Stops a `---` divider from being painted as the underline of a setext H2.
 * The markdown parser cannot be told to drop setext headings, so restyle the
 * heading text as body copy and mute the rule instead. Matches the preview,
 * which splits the same construct into a paragraph plus a horizontal rule.
 */
function buildSetextDecorations(view: EditorView): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();

  syntaxTree(view.state).iterate({
    enter(node) {
      if (node.name !== 'SetextHeading1' && node.name !== 'SetextHeading2') return;

      let markFrom = node.to;
      let markTo = node.to;
      for (let child = node.node.firstChild; child; child = child.nextSibling) {
        if (child.name === 'HeaderMark') {
          markFrom = child.from;
          markTo = child.to;
        }
      }

      if (markFrom <= node.from || markFrom >= markTo) return false;
      // Leave `===` (setext H1) alone; only `---` collides with a divider.
      if (!/^-+$/.test(view.state.sliceDoc(markFrom, markTo).trim())) return false;

      const textTo = Math.max(node.from, markFrom - 1); // exclude the newline
      if (textTo > node.from) builder.add(node.from, textTo, setextBodyMark);
      builder.add(markFrom, markTo, setextRuleMark);
      return false;
    },
  });

  return builder.finish();
}

const setextHeadingHighlighter = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = buildSetextDecorations(view);
    }
    update(update: ViewUpdate) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildSetextDecorations(update.view);
      }
    }
  },
  { decorations: (v) => v.decorations },
);

export function MarkdownEditorClient({
  value,
  onChange,
  handleRef,
  onReady,
  onCursorChange,
  onSaveAndExit,
  placeholder,
  className,
  minHeight = '460px',
}: {
  value: string;
  onChange: (value: string) => void;
  /** Optional handle for driving the editor from the parent (see `select`). */
  handleRef?: RefObject<MarkdownEditorHandle | null>;
  /** Called once the underlying CodeMirror EditorView has mounted. */
  onReady?: () => void;
  /** Called when the cursor moves or the document changes. */
  onCursorChange?: (cursor: EditorCursorPosition) => void;
  /** Called when the user runs `:wq` or `:x` in vim mode. */
  onSaveAndExit?: () => void;
  placeholder?: string;
  className?: string;
  minHeight?: string;
}) {
  const cmRef = useRef<ReactCodeMirrorRef>(null);
  const queryClient = useQueryClient();
  const upload = useUploadImage();

  const [isDragging, setIsDragging] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);

  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onCursorChangeRef = useRef(onCursorChange);
  onCursorChangeRef.current = onCursorChange;

  const onSaveAndExitRef = useRef(onSaveAndExit);
  onSaveAndExitRef.current = onSaveAndExit;

  const cursorRafRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (cursorRafRef.current !== null) cancelAnimationFrame(cursorRafRef.current);
    };
  }, []);

  const replacePlaceholder = (target: string, replacement: string) => {
    const view = cmRef.current?.view;
    if (view && view.dom.isConnected) {
      const docText = view.state.doc.toString();
      const idx = docText.indexOf(target);
      if (idx === -1) return;
      view.dispatch({
        changes: { from: idx, to: idx + target.length, insert: replacement },
      });
      latestValueRef.current = view.state.doc.toString();
      return;
    }

    // Fallback if the user switched to Preview while an upload was in flight.
    const current = latestValueRef.current;
    const idx = current.indexOf(target);
    if (idx === -1) return;
    const next = current.slice(0, idx) + replacement + current.slice(idx + target.length);
    latestValueRef.current = next;
    onChangeRef.current(next);
  };

  const handleImageFiles = (files: File[], view: EditorView, from: number, to: number) => {
    const docText = view.state.doc.toString();
    const reserved = new Set<string>();
    const tasks = files.map((file) => {
      const name = normalizeImageName(file);
      const token = makeUniquePlaceholder(name, docText, reserved);
      return { file, name, placeholder: token };
    });

    const insert = tasks.map((task) => task.placeholder).join('\n');
    view.focus();
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor: from + insert.length },
      scrollIntoView: true,
    });
    latestValueRef.current = view.state.doc.toString();

    setUploadingCount((c) => c + tasks.length);

    tasks.forEach(({ file, name, placeholder: token }) => {
      upload
        .mutateAsync(file)
        .then((entry) => {
          replacePlaceholder(token, formatImageMarkdown(name, entry.url, entry.alt));
          queryClient.invalidateQueries({ queryKey: [QueryKeys.GALLERY] });
        })
        .catch((err) => {
          replacePlaceholder(token, '');
          if (!axios.isAxiosError(err)) {
            toast.error('Image upload failed');
          }
        })
        .finally(() => {
          setUploadingCount((c) => Math.max(0, c - 1));
        });
    });
  };

  const handleImageFilesRef = useRef(handleImageFiles);
  handleImageFilesRef.current = handleImageFiles;

  const pasteFromClipboard = (
    view: EditorView,
    range?: { from: number; to: number },
  ): boolean => {
    const initialRange = range ?? view.state.selection.main;
    const run = async () => {
      try {
        if (navigator.clipboard?.read) {
          try {
            const items = await navigator.clipboard.read();
            const images: File[] = [];
            for (const item of items) {
              const imageType = item.types.find((type) => type.startsWith('image/'));
              if (imageType) {
                const blob = await item.getType(imageType);
                const ext = imageType.split('/')[1]?.split('+')[0] || 'png';
                images.push(new File([blob], `image.${ext}`, { type: imageType }));
              }
            }
            if (images.length > 0) {
              const docLen = view.state.doc.length;
              const from = Math.min(initialRange.from, docLen);
              const to = Math.min(initialRange.to, docLen);
              handleImageFilesRef.current(images, view, from, to);
              return;
            }
            let html = '';
            let plainText = '';
            for (const item of items) {
              if (!html && item.types.includes('text/html')) {
                html = await (await item.getType('text/html')).text();
              }
              if (!plainText && item.types.includes('text/plain')) {
                plainText = await (await item.getType('text/plain')).text();
              }
            }
            const converted =
              html && shouldConvertHtmlToMarkdown(html, plainText)
                ? htmlToMarkdown(html)
                : '';
            const textToInsert = converted || plainText;
            if (textToInsert) {
              const docLen = view.state.doc.length;
              const from = Math.min(initialRange.from, docLen);
              const to = Math.min(initialRange.to, docLen);
              view.dispatch({
                changes: { from, to, insert: textToInsert },
                selection: { anchor: from + textToInsert.length },
                scrollIntoView: true,
              });
              return;
            }
          } catch {
            // Fall through to readText when rich clipboard read is unavailable.
          }
        }

        if (!navigator.clipboard?.readText) {
          toast.error('Clipboard paste is unavailable in this browser');
          return;
        }

        const text = await navigator.clipboard.readText();
        if (!text) return;
        const docLen = view.state.doc.length;
        const from = Math.min(initialRange.from, docLen);
        const to = Math.min(initialRange.to, docLen);
        view.dispatch({
          changes: { from, to, insert: text },
          selection: { anchor: from + text.length },
          scrollIntoView: true,
        });
      } catch {
        toast.error('Clipboard access denied. Allow clipboard permission and retry.');
      }
    };

    void run();
    return true;
  };

  const pasteFromClipboardRef = useRef(pasteFromClipboard);
  pasteFromClipboardRef.current = pasteFromClipboard;

  const extensions = useMemo(
    () => [
      // Beat vim's key handler and browser defaults for save and Ctrl+Shift+V paste.
      Prec.highest(
        keymap.of([
          { key: 'Mod-s', run: submitForm, preventDefault: true },
          {
            key: 'Mod-Shift-v',
            run: (view) => pasteFromClipboardRef.current(view),
            preventDefault: true,
          },
          {
            key: 'Ctrl-Shift-v',
            run: (view) => pasteFromClipboardRef.current(view),
            preventDefault: true,
          },
        ]),
      ),
      Prec.high(
        EditorView.domEventHandlers({
          paste(event, view) {
            const images = getImageFiles(event.clipboardData);
            if (images.length > 0) {
              event.preventDefault();
              const { from, to } = view.state.selection.main;
              handleImageFilesRef.current(images, view, from, to);
              return true;
            }
            const html = event.clipboardData?.getData('text/html') ?? '';
            const plainText = event.clipboardData?.getData('text/plain') ?? '';
            if (html && shouldConvertHtmlToMarkdown(html, plainText)) {
              const md = htmlToMarkdown(html);
              if (md) {
                event.preventDefault();
                const { from, to } = view.state.selection.main;
                view.dispatch({
                  changes: { from, to, insert: md },
                  selection: { anchor: from + md.length },
                  scrollIntoView: true,
                });
                return true;
              }
            }
            return false;
          },
          drop(event, view) {
            if (!hasTransferFiles(event.dataTransfer)) return false;
            event.preventDefault();
            setIsDragging(false);
            const images = getImageFiles(event.dataTransfer);
            if (images.length === 0) {
              toast.error('Only image files are supported');
              return true;
            }
            const pos =
              view.posAtCoords({ x: event.clientX, y: event.clientY }) ??
              view.state.selection.main.head;
            handleImageFilesRef.current(images, view, pos, pos);
            return true;
          },
        }),
      ),
      // Keep cursor clear of the sticky top bar (~57px) + Write/Preview bar (~48px),
      // and maintain ~6 lines of bottom scrolloff above the fixed vim status bar.
      EditorView.scrollMargins.of(() => ({ top: 112, bottom: 175 })),
      // Scope vim search to a visual selection and preview `:s` commands live.
      vimSearchExtras(),
      // Sits in front of vimSurround and vim's keydown handler; must be before both.
      vimSpacePaste((view, range) => pasteFromClipboardRef.current(view, range)),
      // Sits in front of vim's keydown handler; must be before vim().
      vimSurround(),
      // vim() must come before default keymaps so its keymap wins.
      vim({ status: true }),
      markdown(),
      syntaxHighlighting(highlight),
      inlineMathHighlighter,
      setextHeadingHighlighter,
      theme,
      EditorView.lineWrapping,
      EditorView.updateListener.of((update) => {
        if (!update.selectionSet && !update.docChanged) return;
        if (!onCursorChangeRef.current) return;
        const view = update.view;
        if (cursorRafRef.current !== null) cancelAnimationFrame(cursorRafRef.current);
        cursorRafRef.current = requestAnimationFrame(() => {
          cursorRafRef.current = null;
          if (!view.dom.isConnected) return;
          onCursorChangeRef.current?.(readCursorPosition(view));
        });
      }),
    ],
    [],
  );

  useImperativeHandle(handleRef, () => ({
    select(from, to) {
      const view = cmRef.current?.view;
      if (!view) return;
      const max = view.state.doc.length;
      const anchor = Math.min(from, max);
      const head = Math.min(to, max);
      view.focus();
      view.dispatch({
        selection: { anchor, head },
        effects: EditorView.scrollIntoView(anchor, { y: 'start' }),
      });
    },
    focusLine(line, targetClientY) {
      const view = cmRef.current?.view;
      if (!view || !view.dom.isConnected) return;
      const clampedLine = Math.min(Math.max(1, Math.round(line)), view.state.doc.lines);
      const pos = view.state.doc.line(clampedLine).from;

      view.contentDOM.focus({ preventScroll: true });
      view.dispatch({
        selection: { anchor: pos, head: pos },
      });

      if (typeof targetClientY === 'number') {
        const alignToViewportY = () => {
          const coords = view.coordsAtPos(pos);
          const lineTop = coords
            ? coords.top
            : view.documentTop + view.lineBlockAt(pos).top;
          const desiredTop = Math.min(
            Math.max(targetClientY, 110),
            window.innerHeight - 40,
          );
          const delta = lineTop - desiredTop;
          if (Math.abs(delta) > 2) {
            window.scrollBy({ top: delta, behavior: 'auto' });
          }
        };
        alignToViewportY();
        requestAnimationFrame(() => {
          if (!view.dom.isConnected) return;
          alignToViewportY();
        });
      } else {
        view.dispatch({
          effects: EditorView.scrollIntoView(pos, { y: 'center' }),
        });
      }
    },
    getOffsetTops(offsets) {
      const view = cmRef.current?.view;
      if (!view || !view.dom.isConnected) return null;
      const docTop = view.documentTop;
      const max = view.state.doc.length;
      return offsets.map((offset) => {
        const clamped = Math.min(Math.max(0, offset), max);
        return docTop + view.lineBlockAt(clamped).top;
      });
    },
    getCursorPosition() {
      const view = cmRef.current?.view;
      if (!view || !view.dom.isConnected) return null;
      return readCursorPosition(view);
    },
  }));

  const handleDragEnter = (e: DragEvent<HTMLDivElement>) => {
    if (!hasTransferFiles(e.dataTransfer)) return;
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!hasTransferFiles(e.dataTransfer)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    setIsDragging(false);
    if (e.defaultPrevented) return;
    if (!hasTransferFiles(e.dataTransfer)) return;
    e.preventDefault();

    const view = cmRef.current?.view;
    if (!view) return;

    const images = getImageFiles(e.dataTransfer);
    if (images.length === 0) {
      toast.error('Only image files are supported');
      return;
    }

    const pos =
      view.posAtCoords({ x: e.clientX, y: e.clientY }) ?? view.state.doc.length;
    handleImageFiles(images, view, pos, pos);
  };

  // theme="none": uiw's bundled light theme would otherwise paint the editor white.
  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        'relative rounded-lg transition-colors',
        isDragging && 'bg-[#FF6B6B]/[0.04] ring-1 ring-dashed ring-[#FF6B6B]/60',
      )}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-[var(--bg)]/70 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-md border border-[var(--accent-coral)]/40 bg-[var(--surface2)] px-3.5 py-2 font-mono text-[12px] text-[var(--text)] shadow-lg">
            <ImagePlus size={14} className="text-[var(--accent-coral)]" />
            Drop image to upload
          </div>
        </div>
      )}

      <CodeMirror
        ref={cmRef}
        theme="none"
        value={value}
        onChange={onChange}
        onCreateEditor={(view) => {
          saveAndExitHandlers.set(view, () => {
            if (!onSaveAndExitRef.current) return false;
            onSaveAndExitRef.current();
            return true;
          });
          onReady?.();
        }}
        placeholder={placeholder}
        extensions={extensions}
        basicSetup={{ lineNumbers: false, foldGutter: false, highlightActiveLine: false }}
        minHeight={minHeight}
        className={cn('font-mono text-[13.5px]', className)}
      />

      <div className="mt-2 flex items-center justify-between border-t border-border pt-2 font-mono text-[11px] text-[var(--dim)]">
        {uploadingCount > 0 ? (
          <span className="flex items-center gap-1.5 text-[var(--dim)]">
            <Loader2 size={11} className="animate-spin text-[var(--accent-coral)]" />
            Uploading {uploadingCount === 1 ? 'image' : `${uploadingCount} images`}…
          </span>
        ) : (
          <span></span>
        )}
      </div>
    </div>
  );
}
