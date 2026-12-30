'use client';

import 'katex/dist/katex.min.css';
import { isValidElement, useEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeKatex from 'rehype-katex';
import rehypeSlug from 'rehype-slug';
import { Check, Copy } from 'lucide-react';
import { MermaidDiagram } from './MermaidDiagram';
import { MetricsGrid } from './MetricsGrid';
import { KatexBlock } from './KatexBlock';
import { getPreviewOriginRect, MediaPreviewModal, type PreviewMedia } from './MediaPreviewModal';

interface HastNode {
  type?: string;
  tagName?: string;
  position?: {
    start?: { line?: number };
    end?: { line?: number };
  };
  properties?: Record<string, unknown> & { className?: string[] | string };
  children?: HastNode[];
}

/**
 * Stamps 1-indexed markdown source line attributes onto HAST elements so the
 * studio live-preview can align scroll position with the active editor line.
 */
function annotateSourceLines() {
  const walk = (node: HastNode) => {
    const startLine = node.position?.start?.line;
    if (node.type === 'element' && typeof startLine === 'number') {
      node.properties ??= {};
      node.properties['data-source-line'] = startLine;
      const endLine = node.position?.end?.line;
      if (typeof endLine === 'number') {
        node.properties['data-source-end-line'] = endLine;
      }
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child);
    }
  };
  return (tree: HastNode) => walk(tree);
}

interface MdNode {
  type: string;
  depth?: number;
  children?: MdNode[];
  position?: {
    start: { line: number; column: number; offset: number };
    end: { line: number; column: number; offset: number };
  };
}

/**
 * CommonMark parses a `---` line that directly follows a paragraph as a setext
 * H2, so the paragraph above it renders as a heading. Authors use `---` as a
 * divider, so turn those headings back into a paragraph plus a thematic break.
 * The `===` (setext H1) form is left alone.
 */
function splitSetextRules() {
  return (tree: MdNode, file: { value?: unknown }) => {
    const source = String(file.value ?? '');

    const walk = (node: MdNode) => {
      const children = node.children;
      if (!Array.isArray(children)) return;

      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const start = child.position?.start;
        const end = child.position?.end;
        const isSetext =
          child.type === 'heading' &&
          start &&
          end &&
          start.line !== end.line &&
          typeof start.offset === 'number' &&
          typeof end.offset === 'number';

        if (isSetext) {
          const raw = source.slice(start.offset, end.offset);
          const lines = raw.split('\n');
          const underline = lines[lines.length - 1] ?? '';

          if (lines.length > 1 && /^[ \t]{0,3}-+[ \t]*$/.test(underline)) {
            const textLines = lines.slice(0, -1);
            const text = textLines.join('\n');

            child.type = 'paragraph';
            delete child.depth;
            child.position = {
              start,
              end: {
                line: start.line + textLines.length - 1,
                column: (textLines[textLines.length - 1]?.length ?? 0) + 1,
                offset: start.offset + text.length,
              },
            };
            children.splice(i + 1, 0, {
              type: 'thematicBreak',
              position: {
                start: { line: end.line, column: 1, offset: end.offset - underline.length },
                end,
              },
            });
            i++;
            continue;
          }
        }

        walk(child);
      }
    };

    walk(tree);
  };
}

/**
 * Re-tags fenced ```math code blocks before rehype-katex runs so they render
 * inside <KatexBlock> consistently with ```katex, while $$...$$ and $...$
 * are still handled inline/display by rehype-katex.
 */
function preserveFencedMathBlocks() {
  const walk = (node: HastNode) => {
    if (node.type === 'element' && node.tagName === 'pre' && Array.isArray(node.children)) {
      for (const child of node.children) {
        if (child.type === 'element' && child.tagName === 'code' && child.properties) {
          const raw = child.properties.className;
          const classes = Array.isArray(raw)
            ? raw
            : typeof raw === 'string'
              ? raw.split(/\s+/)
              : null;
          if (
            classes &&
            classes.includes('language-math') &&
            !classes.includes('math-display') &&
            !classes.includes('math-inline')
          ) {
            child.properties.className = classes.map((c) =>
              c === 'language-math' ? 'language-math-block' : c,
            );
          }
        }
      }
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child);
    }
  };
  return (tree: HastNode) => walk(tree);
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function extractLanguage(children: ReactNode): string | null {
  const child = Array.isArray(children) ? children[0] : children;
  if (!isValidElement<{ className?: string }>(child)) return null;
  const className = child.props.className;
  if (!className) return null;
  for (const token of className.split(/\s+/)) {
    if (token.startsWith('language-')) return token.slice(9) || null;
    if (token.startsWith('lang-')) return token.slice(5) || null;
  }
  return null;
}

function buildSourceAttrs(sourceLine?: number, sourceEndLine?: number) {
  if (sourceLine === undefined) return undefined;
  return {
    'data-source-line': sourceLine,
    ...(sourceEndLine !== undefined ? { 'data-source-end-line': sourceEndLine } : {}),
  };
}

type TableBlockProps = ComponentPropsWithoutRef<'table'> & {
  node?: unknown;
  'data-source-line'?: number;
  'data-source-end-line'?: number;
};

function TableBlock({
  node: _node,
  'data-source-line': sourceLine,
  'data-source-end-line': sourceEndLine,
  ...props
}: TableBlockProps) {
  void _node;
  const sourceAttrs = buildSourceAttrs(sourceLine, sourceEndLine);

  return (
    <div className="prose-table-wrapper" {...sourceAttrs}>
      <table {...props} />
    </div>
  );
}

type CodeBlockProps = ComponentPropsWithoutRef<'pre'> & {
  node?: unknown;
  'data-source-line'?: number;
  'data-source-end-line'?: number;
};

function CodeBlock({
  node: _node,
  children,
  'data-source-line': sourceLine,
  'data-source-end-line': sourceEndLine,
  ...props
}: CodeBlockProps) {
  void _node;
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const language = extractLanguage(children);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const sourceAttrs = buildSourceAttrs(sourceLine, sourceEndLine);

  const wrapCustom = (content: ReactNode) =>
    sourceAttrs ? <div {...sourceAttrs}>{content}</div> : content;

  const normalizedLang = language?.toLowerCase();
  if (normalizedLang === 'mermaid') {
    return wrapCustom(<MermaidDiagram code={extractText(children).replace(/\n$/, '')} />);
  }
  if (normalizedLang === 'metrics' || normalizedLang === 'stats') {
    return wrapCustom(<MetricsGrid code={extractText(children).replace(/\n$/, '')} />);
  }
  if (normalizedLang === 'katex' || normalizedLang === 'math-block') {
    return wrapCustom(
      <KatexBlock
        code={extractText(children).replace(/\n$/, '')}
        language={normalizedLang === 'math-block' ? 'math' : 'katex'}
      />,
    );
  }

  const handleCopy = async () => {
    const text = extractText(children).replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="prose-code-block" {...sourceAttrs}>
      <div className="flex items-center justify-between border-b border-border bg-[var(--hover-bg-subtle)] px-4 py-2">
        <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--subtle)]">
          {language ?? 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[var(--dim)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
        >
          {copied ? (
            <>
              <Check size={12} className="text-[#10B981]" />
              <span className="text-[#10B981]">Copied</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre {...props}>{children}</pre>
    </div>
  );
}

export function Prose({
  children,
  trackSourceLines = false,
}: {
  children: string;
  trackSourceLines?: boolean;
}) {
  const [previewMedia, setPreviewMedia] = useState<PreviewMedia | null>(null);

  const rehypePlugins = useMemo(
    () => [
      ...(trackSourceLines ? [annotateSourceLines] : []),
      rehypeSlug,
      preserveFencedMathBlocks,
      [rehypeKatex, { errorColor: '#ff6b6b', strict: 'ignore' }] as [
        typeof rehypeKatex,
        { errorColor: string; strict: string },
      ],
      [
        rehypeHighlight,
        { plainText: ['mermaid', 'metrics', 'stats', 'katex', 'math', 'math-block'] },
      ] as [typeof rehypeHighlight, { plainText: string[] }],
    ],
    [trackSourceLines],
  );

  const components = useMemo(
    () => ({
      pre: CodeBlock,
      table: TableBlock,
      img: ({
        node: _node,
        className,
        src,
        alt,
        onClick,
        onKeyDown,
        ...props
      }: ComponentPropsWithoutRef<'img'> & { node?: unknown }) => {
        void _node;
        const canPreview = typeof src === 'string' && src.length > 0;
        const openPreview = (el: HTMLImageElement) => {
          if (canPreview) {
            setPreviewMedia({
              kind: 'image',
              src,
              alt,
              originRect: getPreviewOriginRect(el),
            });
          }
        };

        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            {...props}
            src={src}
            alt={alt ?? ''}
            role={canPreview ? 'button' : undefined}
            tabIndex={canPreview ? 0 : undefined}
            onClick={(e) => {
              onClick?.(e);
              if (!e.defaultPrevented) openPreview(e.currentTarget);
            }}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              if (!e.defaultPrevented && canPreview && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                openPreview(e.currentTarget);
              }
            }}
            className={[
              className,
              canPreview
                ? 'cursor-zoom-in transition-opacity hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)]'
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        );
      },
    }),
    [],
  );

  return (
    <div className="prose-spew">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, splitSetextRules]}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {children}
      </ReactMarkdown>
      <MediaPreviewModal
        open={previewMedia !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewMedia(null);
        }}
        media={previewMedia}
      />
    </div>
  );
}
