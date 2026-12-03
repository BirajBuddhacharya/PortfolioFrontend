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

  const sourceAttrs =
    sourceLine !== undefined
      ? {
          'data-source-line': sourceLine,
          ...(sourceEndLine !== undefined ? { 'data-source-end-line': sourceEndLine } : {}),
        }
      : undefined;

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
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] px-4 py-2">
        <span className="font-mono text-[11px] tracking-[0.06em] text-[#6E6E78]">
          {language ?? 'text'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#8A8A93] transition-colors hover:bg-white/[0.06] hover:text-[#EDEDEF]"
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

  return (
    <div className="prose-spew">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={rehypePlugins}
        components={{ pre: CodeBlock }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
