'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, Code2, Copy, Eye } from 'lucide-react';
import type { Mermaid } from 'mermaid';

let mermaidPromise: Promise<Mermaid> | null = null;

async function loadMermaidWithRetry(retries = 2): Promise<Mermaid> {
  try {
    const mod = await import('mermaid');
    const mermaid = mod.default;
    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: 'dark',
      darkMode: true,
      securityLevel: 'strict',
      fontFamily: 'var(--font-jetbrains-mono), ui-monospace, monospace',
      themeVariables: {
        background: '#0c0c0f',
        primaryColor: '#18181f',
        primaryBorderColor: '#3f3f46',
        primaryTextColor: '#ededef',
        secondaryColor: '#131317',
        secondaryBorderColor: '#27272a',
        secondaryTextColor: '#c7c7ce',
        tertiaryColor: '#0c0c0f',
        lineColor: '#8a8a93',
        textColor: '#ededef',
        mainBkg: '#18181f',
        nodeBorder: '#3f3f46',
        clusterBkg: '#111115',
        clusterBorder: '#27272a',
        edgeLabelBackground: '#0c0c0f',
      },
    });
    return mermaid;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isChunkError = /loading chunk|chunkloaderror|dynamically imported module/i.test(msg);
    if (isChunkError && retries > 0) {
      await new Promise((r) => setTimeout(r, 600));
      return loadMermaidWithRetry(retries - 1);
    }
    throw err;
  }
}

function getMermaid(): Promise<Mermaid> {
  if (!mermaidPromise) {
    mermaidPromise = loadMermaidWithRetry().catch((err) => {
      mermaidPromise = null;
      throw err;
    });
  }
  return mermaidPromise;
}

export function MermaidDiagram({ code }: { code: string }) {
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const renderCountRef = useRef(0);
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const bindFunctionsRef = useRef<((element: Element) => void) | undefined>(undefined);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const trimmed = code.trim();

    if (!trimmed) {
      setSvg(null);
      setError('Empty Mermaid diagram');
      return;
    }

    const renderId = `mermaid-${baseId}-${++renderCountRef.current}`;

    (async () => {
      try {
        const mermaid = await getMermaid();
        const result = await mermaid.render(renderId, trimmed);
        if (cancelled) return;
        bindFunctionsRef.current = result.bindFunctions;
        setSvg(result.svg);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        bindFunctionsRef.current = undefined;
        setSvg(null);
        setError(err instanceof Error ? err.message : 'Invalid Mermaid syntax');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, baseId]);

  useEffect(() => {
    const el = svgContainerRef.current;
    if (!el || showCode || !svg) return;
    el.innerHTML = svg;
    bindFunctionsRef.current?.(el);
  }, [svg, showCode]);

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
          mermaid
        </span>
        <div className="flex items-center gap-1">
          {!error && svg && (
            <button
              type="button"
              onClick={() => setShowCode((s) => !s)}
              aria-label={showCode ? 'Show diagram' : 'Show source'}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#8A8A93] transition-colors hover:bg-white/[0.06] hover:text-[#EDEDEF]"
            >
              {showCode ? (
                <>
                  <Eye size={12} />
                  <span>Diagram</span>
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
            aria-label="Copy Mermaid source"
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

      {error ? (
        <div className="space-y-2 p-4">
          <div className="rounded-md border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 px-3 py-2 font-mono text-[11.5px] text-[#FF9E9E]">
            Mermaid error: {error}
          </div>
          <pre className="!p-0">
            <code>{code}</code>
          </pre>
        </div>
      ) : showCode ? (
        <pre>
          <code>{code}</code>
        </pre>
      ) : svg ? (
        <div
          ref={svgContainerRef}
          className="flex justify-center overflow-x-auto p-6 [&_svg]:h-auto [&_svg]:max-w-full"
        />
      ) : (
        <div className="flex items-center justify-center p-8 font-mono text-[12px] text-[#6E6E78]">
          Rendering diagram…
        </div>
      )}
    </div>
  );
}
