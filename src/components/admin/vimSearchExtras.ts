'use client';

import {
  Decoration,
  EditorView,
  StateEffect,
  StateField,
  ViewPlugin,
  WidgetType,
  type DecorationSet,
  type Range,
  type Text,
  type ViewUpdate,
} from '@uiw/react-codemirror';

/**
 * Two vim quality-of-life features the `@replit/codemirror-vim` package does
 * not ship:
 *
 *  1. Scoped search. While a visual selection is active, `/`, `?`, `n` and
 *     `N` only see matches inside the highlighted block. The scope is fixed
 *     when the search starts (so extending the visual selection with the
 *     result does not shrink it), and reverts to the whole document when
 *     visual mode ends.
 *
 *  2. Inccommand-style substitute preview. Typing `:s/abc/xyz/g` shows the
 *     replacement in place as you type. Enter lets vim run the real
 *     substitute, Esc drops the preview. Preview is rendered with replace
 *     decorations, so the document (and the undo stack, and the form's dirty
 *     state) is never touched until the command is executed.
 *
 * Both features are implemented by wrapping the small CodeMirror 5 shim the
 * vim package keeps on the EditorView (`view.cm`), which is where vim looks up
 * search cursors, overlays and dialogs.
 */

interface CmPos {
  line: number;
  ch: number;
}

interface VimSearchCursor {
  find(back: boolean): RegExpMatchArray | null;
  findNext(): RegExpMatchArray | null;
  findPrevious(): RegExpMatchArray | null;
  from(): CmPos | undefined;
  to(): CmPos | undefined;
  replace(text: string): void;
  readonly match?: RegExpMatchArray | null;
}

interface VimSearchState {
  getQuery?: () => RegExp | null;
  getOverlay?: () => { query?: RegExp } | null;
}

interface VimStateLike {
  visualMode?: boolean;
  insertMode?: boolean;
  exMode?: boolean;
  searchState_?: VimSearchState;
}

interface VimDialogOptions {
  onKeyDown?: (event: KeyboardEvent, value: string, close: (value?: string) => void) => boolean | void;
  onKeyUp?: (event: KeyboardEvent, value: string, close: (value?: string) => void) => void;
  onInput?: (event: Event, value: string, close: (value?: string) => void) => void;
  onClose?: (dialog: HTMLElement) => void;
  bottom?: boolean;
  value?: string;
  selectValueOnOpen?: boolean;
  closeOnEnter?: boolean;
  closeOnBlur?: boolean;
}

interface VimCm {
  state: { vim?: VimStateLike };
  cm6: EditorView;
  indexFromPos(pos: CmPos): number;
  getSearchCursor(query: RegExp, pos?: CmPos): VimSearchCursor;
  addOverlay?(overlay: { query?: RegExp }): unknown;
  removeOverlay?(overlay?: unknown): void;
  openDialog?(
    template: string | HTMLElement,
    callback?: (value: string) => void,
    options?: VimDialogOptions,
  ): (value?: string) => void;
}

function getCm(view: EditorView): VimCm | undefined {
  return (view as unknown as { cm?: VimCm }).cm;
}

interface ScopeRange {
  from: number;
  to: number;
}

/** The highlighted block, but only while vim is actually in visual mode. */
function getVisualScope(view: EditorView): ScopeRange | null {
  const vim = getCm(view)?.state.vim;
  if (!vim?.visualMode) return null;
  const ranges = view.state.selection.ranges;
  if (ranges.length === 0) return null;

  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;
  for (const range of ranges) {
    from = Math.min(from, range.from);
    to = Math.max(to, range.to);
  }
  if (from >= to) return null;
  return { from, to };
}

/* ------------------------------------------------------------------------- */
/* Scoped search                                                             */
/* ------------------------------------------------------------------------- */

interface ScopedSearchQuery extends ScopeRange {
  source: string;
  ignoreCase: boolean;
}

const setScopedSearch = StateEffect.define<ScopedSearchQuery | null>();

const scopedSearchField = StateField.define<ScopedSearchQuery | null>({
  create: () => null,
  update(value, tr) {
    let next = value;
    for (const effect of tr.effects) {
      if (effect.is(setScopedSearch)) next = effect.value;
    }
    // Offsets become meaningless after an edit; wait for the next search.
    if (next && tr.docChanged) return null;
    return next;
  },
});

const scopedSearchMark = Decoration.mark({ class: 'cm-vim-scoped-search' });

function buildScopedSearchDecorations(
  view: EditorView,
  query: ScopedSearchQuery,
): DecorationSet {
  const { doc } = view.state;
  const scopeFrom = Math.max(0, Math.min(query.from, doc.length));
  const scopeTo = Math.max(scopeFrom, Math.min(query.to, doc.length));
  if (scopeFrom >= scopeTo) return Decoration.none;

  let regex: RegExp;
  try {
    regex = new RegExp(query.source, `gm${query.ignoreCase ? 'i' : ''}`);
  } catch {
    return Decoration.none;
  }

  const ranges: Range<Decoration>[] = [];
  let scannedLine = -1;

  for (const visible of view.visibleRanges) {
    const start = Math.max(visible.from, scopeFrom);
    const end = Math.min(visible.to, scopeTo);
    if (start >= end) continue;

    let line = doc.lineAt(start);
    while (line.from <= end) {
      if (line.number !== scannedLine) {
        scannedLine = line.number;
        if (line.to >= scopeFrom && line.from <= scopeTo) {
          collectSearchMatches(line.text, line.from, regex, scopeFrom, scopeTo, ranges);
        }
      }
      if (line.to >= end || line.number >= doc.lines) break;
      line = doc.line(line.number + 1);
    }
  }

  return Decoration.set(ranges, true);
}

function collectSearchMatches(
  text: string,
  lineFrom: number,
  regex: RegExp,
  scopeFrom: number,
  scopeTo: number,
  ranges: Range<Decoration>[],
) {
  regex.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match[0].length === 0) {
      regex.lastIndex++;
      continue;
    }
    const from = lineFrom + match.index;
    const to = from + match[0].length;
    if (from >= scopeFrom && to <= scopeTo) ranges.push(scopedSearchMark.range(from, to));
    else if (to > scopeTo) break;
  }
}

const scopedSearchHighlighter = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet = Decoration.none;

    constructor(view: EditorView) {
      this.rebuild(view);
    }

    update(update: ViewUpdate) {
      if (
        update.docChanged ||
        update.viewportChanged ||
        update.transactions.some((tr) => tr.effects.some((e) => e.is(setScopedSearch)))
      ) {
        this.rebuild(update.view);
      }
    }

    rebuild(view: EditorView) {
      const query = view.state.field(scopedSearchField);
      this.decorations = query ? buildScopedSearchDecorations(view, query) : Decoration.none;
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

/**
 * Restricts a vim search cursor to the visual scope, including the wraparound
 * searches the vim engine performs when it hits the end of the document.
 */
function wrapScopedCursor(
  inner: VimSearchCursor,
  scope: ScopeRange,
  cm: VimCm,
): VimSearchCursor {
  const offsetOf = (pos: CmPos | undefined) => (pos ? cm.indexFromPos(pos) : null);

  const cursor: VimSearchCursor = {
    find(back: boolean) {
      for (;;) {
        const found = inner.find(back);
        if (!found) return found;

        const from = offsetOf(inner.from());
        const to = offsetOf(inner.to());
        if (from === null || to === null) return found;
        if (from >= scope.from && to <= scope.to) return found;

        // Search cursors only move one way, so leaving the scope means there
        // are no more matches inside it.
        if (!back && from >= scope.to) return null;
        if (back && to <= scope.from) return null;
      }
    },
    findNext() {
      return cursor.find(false);
    },
    findPrevious() {
      return cursor.find(true);
    },
    from: () => inner.from(),
    to: () => inner.to(),
    replace: (text) => inner.replace(text),
  };

  Object.defineProperty(cursor, 'match', { get: () => inner.match });
  return cursor;
}

/* ------------------------------------------------------------------------- */
/* Live substitute preview                                                   */
/* ------------------------------------------------------------------------- */

interface SubstitutePreviewItem extends ScopeRange {
  text: string;
}

const setSubstitutePreview = StateEffect.define<SubstitutePreviewItem[] | null>();

class SubstitutePreviewWidget extends WidgetType {
  constructor(readonly text: string) {
    super();
  }

  eq(other: WidgetType) {
    return other instanceof SubstitutePreviewWidget && other.text === this.text;
  }

  toDOM() {
    const span = document.createElement('span');
    span.className = 'cm-vim-substitute-preview';
    // Keep deletions visible instead of collapsing to nothing.
    span.textContent = this.text || '\u200b';
    return span;
  }

  ignoreEvent() {
    return true;
  }
}

function buildSubstitutePreview(items: SubstitutePreviewItem[]): DecorationSet {
  const ranges: Range<Decoration>[] = [];
  for (const item of items) {
    ranges.push(
      Decoration.replace({
        widget: new SubstitutePreviewWidget(item.text),
        inclusive: false,
      }).range(item.from, item.to),
    );
  }
  return Decoration.set(ranges, true);
}

const substitutePreviewField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, tr) {
    let next = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setSubstitutePreview)) {
        next = effect.value ? buildSubstitutePreview(effect.value) : Decoration.none;
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

interface PreviewBase {
  /** Line containing the cursor when the ex prompt opened. */
  line: number;
  /** Character-exact visual selection at prompt open, if any. */
  visual: ScopeRange | null;
}

interface SubstituteCommand {
  rangeToken: string;
  delimiter: string;
  pattern: string;
  replacement: string;
  flags: string;
}

const SUBSTITUTE_LIMIT = 1500;

function parseSubstituteCommand(input: string): SubstituteCommand | null {
  // `[range]s<delim><pattern><delim><replacement>[<delim><flags>]`
  const command = /^([^A-Za-z\s]*?)(?:s|substitute)([^A-Za-z0-9\s])(.*)$/.exec(input.trimStart());
  if (!command) return null;

  const [, rangeToken, delimiter, rest] = command;
  const parts = splitUnescaped(rest, delimiter);
  if (parts.length < 2) return null;

  return {
    rangeToken,
    delimiter,
    pattern: parts[0],
    replacement: parts[1],
    flags: parts[2] ?? '',
  };
}

function splitUnescaped(text: string, delimiter: string): string[] {
  const parts: string[] = [];
  let current = '';
  let escaped = false;

  for (const char of text) {
    if (escaped) {
      current += char;
      escaped = false;
    } else if (char === '\\') {
      current += char;
      escaped = true;
    } else if (char === delimiter) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }

  parts.push(current);
  return parts;
}

/** Converts the handful of vim-regex constructs that differ from JavaScript. */
function vimPatternToJs(pattern: string): string {
  return pattern
    .replace(/\\v/g, '')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\|/g, '|')
    .replace(/\\\+/g, '+')
    .replace(/\\\?/g, '?')
    .replace(/\\\{(\d*)(,?)(\d*)\}/g, (_match, min: string, comma: string, max: string) => {
      return `{${min || ''}${comma}${max || ''}}`;
    })
    .replace(/\\</g, '\\b')
    .replace(/\\>/g, '\\b');
}

/** Vim uses `&` and `\1` where JavaScript replacements use `$&` and `$1`. */
function translateReplacement(replacement: string, delimiter: string): string {
  let out = '';

  for (let i = 0; i < replacement.length; i++) {
    const char = replacement[i];

    if (char === '\\' && i + 1 < replacement.length) {
      const next = replacement[i + 1];
      if (next === delimiter) {
        out += next;
        i++;
        continue;
      }
      if (next >= '1' && next <= '9') {
        out += `$${next}`;
        i++;
        continue;
      }
      if (next === '&') {
        out += '&';
        i++;
        continue;
      }
      out += char;
      continue;
    }

    out += char === '&' ? '$&' : char;
  }

  return out;
}

function expandReplacement(replacement: string, match: RegExpExecArray): string {
  return replacement.replace(/\$(\$|&|\d)/g, (whole, token: string) => {
    if (token === '$') return '$';
    if (token === '&') return match[0];
    return match[Number(token)] ?? '';
  });
}

function resolveRange(
  doc: Text,
  command: SubstituteCommand,
  base: PreviewBase,
): { startLine: number; endLine: number; from: number; to: number } | null {
  const lastLine = doc.lines;

  if (command.rangeToken.includes('%')) {
    return { startLine: 1, endLine: lastLine, from: 0, to: doc.length };
  }

  // `'<,'>` is linewise in vim, even when the visual selection was characterwise.
  if (command.rangeToken.includes("'<")) {
    const visual = base.visual;
    if (!visual) return null;
    const startLine = doc.lineAt(visual.from).number;
    const endLine = doc.lineAt(Math.max(visual.from, visual.to - 1)).number;
    return {
      startLine,
      endLine,
      from: doc.line(Math.min(startLine, endLine)).from,
      to: doc.line(Math.max(startLine, endLine)).to,
    };
  }

  let startLine: number;
  let endLine: number;

  if (command.rangeToken.trim() === '') {
    startLine = endLine = base.line;
  } else {
    const parts = command.rangeToken.split(',').map((part) => part.trim());
    while (parts.length > 1 && parts[parts.length - 1] === '') parts.pop();

    const resolveLine = (part: string): number | null => {
      if (part === '' || part === '.') return base.line;
      if (part === '$') return lastLine;
      const line = Number.parseInt(part, 10);
      if (!Number.isFinite(line)) return null;
      return Math.min(Math.max(line, 1), lastLine);
    };

    const first = resolveLine(parts[0] ?? '');
    const last = resolveLine(parts[parts.length - 1] ?? '');
    if (first === null || last === null) return null;
    startLine = Math.min(first, last);
    endLine = Math.max(first, last);
  }

  return {
    startLine,
    endLine,
    from: doc.line(startLine).from,
    to: doc.line(endLine).to,
  };
}

function computeSubstitutePreview(
  view: EditorView,
  command: SubstituteCommand,
  base: PreviewBase,
): SubstitutePreviewItem[] {
  const doc = view.state.doc;
  const range = resolveRange(doc, command, base);
  if (!range || !command.pattern) return [];

  const ignoreCase = !/[A-Z]/.test(command.pattern);
  let regex: RegExp;
  try {
    regex = new RegExp(vimPatternToJs(command.pattern), `gm${ignoreCase ? 'i' : ''}`);
  } catch {
    return [];
  }

  const replacement = translateReplacement(command.replacement, command.delimiter);
  const global = command.flags.includes('g');
  const items: SubstitutePreviewItem[] = [];

  for (let lineNumber = range.startLine; lineNumber <= range.endLine; lineNumber++) {
    const line = doc.line(lineNumber);
    regex.lastIndex = 0;

    let match: RegExpExecArray | null;
    while ((match = regex.exec(line.text)) !== null) {
      if (match[0].length === 0) {
        regex.lastIndex++;
        continue;
      }

      const from = line.from + match.index;
      const to = from + match[0].length;
      if (from >= range.from && to <= range.to) {
        const text = expandReplacement(replacement, match);
        if (text !== match[0]) items.push({ from, to, text });
      }
      // Without `g` vim still replaces the first match on every line.
      if (!global) break;
      if (items.length >= SUBSTITUTE_LIMIT) break;
    }

    if (items.length >= SUBSTITUTE_LIMIT) break;
  }

  return items;
}

function capturePreviewBase(view: EditorView): PreviewBase {
  return {
    line: view.state.doc.lineAt(view.state.selection.main.head).number,
    visual: getVisualScope(view),
  };
}

function updateSubstitutePreview(view: EditorView, input: string, base: PreviewBase) {
  if (!view.dom.isConnected) return;

  const command = parseSubstituteCommand(input);
  const items = command ? computeSubstitutePreview(view, command, base) : [];
  view.dispatch({ effects: setSubstitutePreview.of(items.length ? items : null) });
}

/** The prompt's static prefix (`:`, `/` or `?`), or null for other dialogs. */
function promptPrefix(template: HTMLElement): string | null {
  const input = template.querySelector('input');
  const prefix = input?.parentElement?.firstChild;
  if (!prefix || prefix.nodeType !== 3) return null;
  const text = (prefix.textContent ?? '').trim();
  return text === ':' || text === '/' || text === '?' ? text : null;
}

/* ------------------------------------------------------------------------- */
/* Shimming the vim editor                                                   */
/* ------------------------------------------------------------------------- */

class VimSearchExtrasPlugin {
  private cm: VimCm | null = null;
  private raf: number | null = null;

  /**
   * The visual block captured when the last `/`/`?` prompt opened. Vim moves
   * the selection to the first match *before* it adds its highlight overlay
   * (and before `:s` runs), so the selection at that point is already too wide
   * to be a useful scope. Capture it up front instead.
   */
  private searchScope: ScopeRange | null = null;
  private pendingScopeClear = false;

  private originalGetSearchCursor: VimCm['getSearchCursor'] | null = null;
  private originalAddOverlay: NonNullable<VimCm['addOverlay']> | null = null;
  private originalRemoveOverlay: VimCm['removeOverlay'] | null = null;
  private originalOpenDialog: VimCm['openDialog'] | null = null;

  constructor(private readonly view: EditorView) {
    // The vim plugin installs `view.cm` during its own construction. Attach
    // again before the first keydown is handled: a `:` prompt opens
    // synchronously inside that keydown, before any editor transaction gives
    // `update()` a chance to run.
    this.view.dom.addEventListener('keydown', this.ensureAttached, true);
    this.raf = requestAnimationFrame(() => {
      this.raf = null;
      this.attach();
      this.syncScope();
    });
  }

  private ensureAttached = () => {
    this.attach();
    this.syncScope();
  };

  update() {
    this.attach();
    this.syncScope();
  }

  destroy() {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.view.dom.removeEventListener('keydown', this.ensureAttached, true);
    const cm = this.cm;
    if (!cm) return;

    if (this.originalGetSearchCursor) cm.getSearchCursor = this.originalGetSearchCursor;
    if (this.originalAddOverlay) cm.addOverlay = this.originalAddOverlay;
    if (this.originalRemoveOverlay) cm.removeOverlay = this.originalRemoveOverlay;
    if (this.originalOpenDialog) cm.openDialog = this.originalOpenDialog;
  }

  private attach() {
    const cm = getCm(this.view);
    if (!cm || cm === this.cm) return;
    this.cm = cm;

    const getSearchCursor = cm.getSearchCursor.bind(cm);
    const addOverlay = cm.addOverlay?.bind(cm) ?? null;
    const removeOverlay = cm.removeOverlay?.bind(cm) ?? null;
    const openDialog = cm.openDialog?.bind(cm) ?? null;

    this.originalGetSearchCursor = getSearchCursor;
    this.originalAddOverlay = addOverlay;
    this.originalRemoveOverlay = removeOverlay;
    this.originalOpenDialog = openDialog;

    cm.getSearchCursor = (query, pos) => {
      const cursor = getSearchCursor(query, pos);
      const scope = this.currentScope();
      return scope ? wrapScopedCursor(cursor, scope, cm) : cursor;
    };

    if (addOverlay) {
      cm.addOverlay = (overlay) => {
        const scope = this.visualScopeForSearch();
        if (scope && overlay?.query instanceof RegExp) {
          // Drop the native document-wide highlight and draw a scoped one.
          removeOverlay?.();
          this.view.dispatch({
            effects: setScopedSearch.of({
              source: overlay.query.source,
              ignoreCase: overlay.query.flags.includes('i'),
              from: scope.from,
              to: scope.to,
            }),
          });
          return overlay;
        }

        this.view.dispatch({ effects: setScopedSearch.of(null) });
        return addOverlay(overlay);
      };
    }

    if (removeOverlay) {
      cm.removeOverlay = (overlay) => {
        this.view.dispatch({ effects: setScopedSearch.of(null) });
        return removeOverlay(overlay);
      };
    }

    if (openDialog) {
      cm.openDialog = (template, callback, options) => {
        if (!(template instanceof HTMLElement)) {
          return openDialog(template, callback, options);
        }
        const prefix = promptPrefix(template);

        if (prefix === '/' || prefix === '?') {
          // Pin the scope as soon as the search starts. By the time vim adds
          // its overlay (or moves the selection) the block is no longer the
          // same, so this is the only reliable point to read it.
          this.searchScope = getVisualScope(this.view);
          if (this.view.state.field(scopedSearchField)) {
            this.view.dispatch({ effects: setScopedSearch.of(null) });
          }
          return openDialog(template, callback, options);
        }

        if (prefix !== ':') {
          return openDialog(template, callback, options);
        }

        // `:'<,'>s` captures the current block when the prompt opens. Keep a
        // stale highlight from an earlier search in the same visual session
        // aligned with the block the user is actually looking at.
        const visual = getVisualScope(this.view);
        this.searchScope = visual;
        const stored = this.view.state.field(scopedSearchField);
        if (visual && stored && (stored.from !== visual.from || stored.to !== visual.to)) {
          this.view.dispatch({
            effects: setScopedSearch.of({ ...stored, from: visual.from, to: visual.to }),
          });
        }

        const base = capturePreviewBase(this.view);
        let detach = () => {};

        const wrappedOptions: VimDialogOptions = {
          ...options,
          onClose: (dialog) => {
            detach();
            options?.onClose?.(dialog);
          },
        };

        const wrappedCallback = (value: string) => {
          // Remove the preview before vim runs the real substitute so the
          // command sees the untouched document.
          detach();
          callback?.(value);
        };

        const close = openDialog(template, wrappedCallback, wrappedOptions);
        const input = template.querySelector('input');

        if (input) {
          const refresh = () => updateSubstitutePreview(this.view, input.value, base);
          input.addEventListener('input', refresh);
          input.addEventListener('keyup', refresh);

          detach = () => {
            input.removeEventListener('input', refresh);
            input.removeEventListener('keyup', refresh);
            this.view.dispatch({ effects: setSubstitutePreview.of(null) });
            detach = () => {};
          };

          refresh();
        }

        return close;
      };
    }
  }

  /**
   * The scope for whatever search cursor vim asks for next. `:s` is excluded:
   * vim already limits substitutes to the command's line range, and a stale
   * character-exact scope must not hide matches later on those lines.
   */
  private currentScope(): ScopeRange | null {
    if (getCm(this.view)?.state.vim?.exMode) return null;
    return (
      this.view.state.field(scopedSearchField) ??
      this.searchScope ??
      getVisualScope(this.view)
    );
  }

  /**
   * Scope to store for a search highlight. The prompt already pinned the
   * block; fall back to the live selection for direct `n`/`N` calls.
   */
  private visualScopeForSearch(): ScopeRange | null {
    return this.searchScope ?? getVisualScope(this.view);
  }

  /** Drop the scope (and restore the global highlight) when visual mode ends. */
  private syncScope() {
    const cm = this.cm;
    if (!cm) return;
    if (getVisualScope(this.view)) return;

    this.searchScope = null;
    if (!this.view.state.field(scopedSearchField) || this.pendingScopeClear) return;

    // `update()` runs inside CodeMirror's own update cycle, where dispatch is
    // forbidden. Clear on the next microtask instead.
    this.pendingScopeClear = true;
    queueMicrotask(() => {
      this.pendingScopeClear = false;
      if (!this.view.dom.isConnected) return;
      if (getVisualScope(this.view)) return;
      if (!this.view.state.field(scopedSearchField)) return;

      this.view.dispatch({ effects: setScopedSearch.of(null) });

      const overlay = cm.state.vim?.searchState_?.getOverlay?.();
      if (overlay?.query && this.originalAddOverlay) {
        // The scoped overlay never reached CodeMirror's native search state;
        // put it back now that the whole document is in scope again.
        this.originalAddOverlay(overlay);
      }
    });
  }
}

const vimSearchExtrasPlugin = ViewPlugin.fromClass(VimSearchExtrasPlugin);

/** CodeMirror extension: visual scoped search + live `:s` replacement preview. */
export function vimSearchExtras() {
  return [scopedSearchField, substitutePreviewField, scopedSearchHighlighter, vimSearchExtrasPlugin];
}
