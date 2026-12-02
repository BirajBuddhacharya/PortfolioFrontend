'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import { Check, Code2, Copy, Eye } from 'lucide-react';

export function KatexBlock({
  code,
  language = 'katex',
}: {
  code: string;
  language?: string;
}) {
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const rendered = useMemo(() => {
    const trimmed = code.trim();
    if (!trimmed) {
      return { html: '', error: null as string | null, empty: true };
    }
    try {
      const html = katex.renderToString(trimmed, {
        displayMode: true,
        throwOnError: true,
        strict: 'ignore',
      });
      return { html, error: null as string | null, empty: false };
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : 'Invalid LaTeX expression';
      const message = rawMessage.replace(/^KaTeX parse error:\s*/i, '');
      return { html: '', error: message, empty: false };
    }
  }, [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="prose-code-block">
      <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.02] px-4 py-2">
        <span className="font-mono text-[11px] tracking-[0.06em] text-[#6E6E78]">
          {language}
        </span>
        <div className="flex items-center gap-1">
          {!rendered.error && !rendered.empty && (
            <button
              type="button"
              onClick={() => setShowCode((s) => !s)}
              aria-label={showCode ? 'Show equation' : 'Show source'}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#8A8A93] transition-colors hover:bg-white/[0.06] hover:text-[#EDEDEF]"
            >
              {showCode ? (
                <>
                  <Eye size={12} />
                  <span>Equation</span>
                </>
              ) : (
                <>
                  <Code2 size={12} />
                  <span>Code</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy KaTeX source"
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
      </div>

      {rendered.empty ? (
        <div className="p-6 text-center font-mono text-[12px] text-[#6E6E78]">
          Empty KaTeX block
        </div>
      ) : rendered.error ? (
        <div className="space-y-2 p-4">
          <div className="rounded-md border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 px-3 py-2 font-mono text-[11.5px] text-[#FF9E9E]">
            KaTeX error: {rendered.error}
          </div>
          <pre className="!p-0">
            <code>{code}</code>
          </pre>
        </div>
      ) : showCode ? (
        <pre>
          <code>{code}</code>
        </pre>
      ) : (
        <div
          className="katex-block-surface overflow-x-auto px-6 py-7 text-[#EDEDEF]"
          dangerouslySetInnerHTML={{ __html: rendered.html }}
        />
      )}
    </div>
  );
}
