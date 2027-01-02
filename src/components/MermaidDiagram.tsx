"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Code2, Copy, Eye, ZoomIn } from "lucide-react";
import type { Mermaid } from "mermaid";
import { attachChartHover, type ChartHoverPayload } from "./mermaidChartHover";
import { getPreviewOriginRect, MediaPreviewModal, type PreviewMedia } from "./MediaPreviewModal";

const THEME_VERSION = 4;

type Rgba = { r: number; g: number; b: number; a: number };

function parseCssColor(value: string | null | undefined): Rgba | null {
  if (!value || value === "none" || value === "transparent") return null;
  const match = value.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+%?))?\s*\)/i,
  );
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  let a = 1;
  if (match[4] !== undefined) {
    a = match[4].endsWith("%") ? Number(match[4].slice(0, -1)) / 100 : Number(match[4]);
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b) || !Number.isFinite(a)) {
    return null;
  }
  return { r, g, b, a };
}

function perceivedLuminance({ r, g, b }: Rgba): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function colorSpread({ r, g, b }: Rgba): number {
  return Math.max(r, g, b) - Math.min(r, g, b);
}

function mixDarkSurface(accent: Rgba, weight: number): string {
  // Base deep obsidian-slate matching dark custom nodes like #1e293b / #16161d
  const baseR = 22;
  const baseG = 25;
  const baseB = 34;
  const r = Math.round(baseR * (1 - weight) + accent.r * weight);
  const g = Math.round(baseG * (1 - weight) + accent.g * weight);
  const b = Math.round(baseB * (1 - weight) + accent.b * weight);
  return `rgb(${r}, ${g}, ${b})`;
}

const XY_BAR_PALETTE = [
  "#ff6b6b",
  "#fde68a",
  "#34d399",
  "#a78bfa",
  "#f4a261",
  "#fb7185",
  "#e4e4e7",
  "#ff9e9e",
];

function colorizeSingleSeriesXyBars(svgEl: SVGSVGElement): void {
  const role = (svgEl.getAttribute("aria-roledescription") ?? "").toLowerCase();
  if (role !== "xychart") return;
  const barPlots = svgEl.querySelectorAll<SVGGElement>('[class*="bar-plot-"]');
  if (barPlots.length !== 1) return;
  const rects = barPlots[0].querySelectorAll<SVGRectElement>("rect");
  if (rects.length < 2) return;
  rects.forEach((rect, i) => {
    const color = XY_BAR_PALETTE[i % XY_BAR_PALETTE.length];
    rect.setAttribute("fill", color);
    rect.style.setProperty("fill", color);
  });
}

function parseTranslate(transform: string | null): { x: number; y: number } | null {
  if (!transform) return null;
  const match = transform.match(/translate\(\s*([-\d.]+)[,\s]+([-\d.]+)\s*\)/);
  if (!match) return null;
  const x = Number(match[1]);
  const y = Number(match[2]);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
}

/**
 * Rotates overlapping Mermaid `xychart-beta` bottom-axis tick labels and expands
 * the SVG viewBox so crowded category labels never collide or clip. Short labels
 * that already fit horizontally are left untouched.
 */
function fixXyChartAxisLabelOverlap(svgEl: SVGSVGElement): void {
  const role = (svgEl.getAttribute("aria-roledescription") ?? "").toLowerCase();
  if (role !== "xychart") return;

  const bottomAxis = svgEl.querySelector<SVGGElement>(".bottom-axis");
  if (!bottomAxis) return;

  const labels = Array.from(bottomAxis.querySelectorAll<SVGTextElement>(".label text"));
  if (labels.length < 2) return;

  const items = labels
    .map((el) => {
      const pos = parseTranslate(el.getAttribute("transform"));
      if (!pos) return null;
      const bbox = el.getBBox();
      if (!bbox.width || !bbox.height) return null;
      return {
        el,
        tx: pos.x,
        ty: pos.y,
        left: pos.x + bbox.x,
        right: pos.x + bbox.x + bbox.width,
        width: bbox.width,
        height: bbox.height,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.tx - b.tx);

  if (items.length < 2) return;

  const MIN_GAP = 6;
  let hasOverlap = false;
  let minSpacing = Infinity;
  let maxHeight = 0;

  for (let i = 0; i < items.length; i++) {
    maxHeight = Math.max(maxHeight, items[i].height);
    if (i > 0) {
      if (items[i].left - items[i - 1].right < MIN_GAP) hasOverlap = true;
      minSpacing = Math.min(minSpacing, items[i].tx - items[i - 1].tx);
    }
  }

  if (!hasOverlap) return;

  const requiredSin = (maxHeight + 4) / Math.max(minSpacing, 1);
  const angleDeg =
    requiredSin > Math.sin((50 * Math.PI) / 180)
      ? 60
      : requiredSin > Math.sin((40 * Math.PI) / 180)
        ? 50
        : 40;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const Y_OFFSET = 4;

  let minX = Infinity;
  let maxY = -Infinity;

  for (const item of items) {
    const anchorY = item.ty + Y_OFFSET;
    item.el.setAttribute("x", "0");
    item.el.setAttribute("y", "0");
    item.el.setAttribute("text-anchor", "end");
    item.el.setAttribute("dominant-baseline", "middle");
    item.el.setAttribute(
      "transform",
      `translate(${item.tx}, ${anchorY}) rotate(${-angleDeg})`,
    );

    // Rotated box corners for text spanning [-width, 0] x [-height/2, height/2]
    // under rotate(-angleDeg) in SVG coords (y grows downward).
    const halfH = item.height / 2;
    const xLeft = item.tx - item.width * cos - halfH * sin;
    const yBottom = anchorY + item.width * sin + halfH * cos;
    minX = Math.min(minX, xLeft);
    maxY = Math.max(maxY, yBottom);
  }

  const rawViewBox = svgEl.getAttribute("viewBox");
  if (!rawViewBox) return;
  const [vbX, vbY, vbW, vbH] = rawViewBox.split(/[\s,]+/).map(Number);
  if (![vbX, vbY, vbW, vbH].every(Number.isFinite)) return;

  const EDGE_PAD = 16;
  const extraLeft = Math.max(0, Math.ceil(vbX + EDGE_PAD - minX));
  let extraBottom = Math.max(0, Math.ceil(maxY + EDGE_PAD - (vbY + vbH)));

  const axisTitle = bottomAxis.querySelector<SVGTextElement>(".title text");
  if (axisTitle && extraBottom > 0) {
    const titlePos = parseTranslate(axisTitle.getAttribute("transform"));
    if (titlePos) {
      axisTitle.setAttribute("transform", `translate(${titlePos.x}, ${titlePos.y + extraBottom})`);
    } else {
      const y = Number(axisTitle.getAttribute("y") ?? "0");
      axisTitle.setAttribute("y", String(y + extraBottom));
    }
    extraBottom += Math.ceil(axisTitle.getBBox().height || 0);
  }

  if (extraLeft === 0 && extraBottom === 0) return;

  const newW = vbW + extraLeft;
  const newH = vbH + extraBottom;
  svgEl.setAttribute("viewBox", `${vbX - extraLeft} ${vbY} ${newW} ${newH}`);

  if (extraLeft > 0) {
    const existingMax = parseFloat(svgEl.style.maxWidth);
    if (Number.isFinite(existingMax)) {
      svgEl.style.maxWidth = `${Math.max(existingMax, newW)}px`;
    }
  }
}

const SKIP_LIGHT_REMAP_ROLES = new Set([
  "pie",
  "quadrantChart",
  "xyChart",
  "mindmap",
  "gitGraph",
]);

/**
 * Remaps light/pastel node fills (often introduced via `classDef` or `style`
 * authored for light backgrounds) to dark obsidian-tinted surfaces while
 * preserving the stroke/hue accent and keeping text crisp and readable.
 */
function normalizeDarkDiagramNodes(svgEl: SVGSVGElement): void {
  const role = svgEl.getAttribute("aria-roledescription") ?? "";
  if (SKIP_LIGHT_REMAP_ROLES.has(role)) return;

  const containers = svgEl.querySelectorAll<SVGGElement>(".node, .cluster");
  for (const container of Array.from(containers)) {
    const isCluster = container.classList.contains("cluster");
    const shapes = Array.from(
      container.querySelectorAll<SVGElement>("rect, polygon, circle, ellipse, path"),
    ).filter((el) => !el.closest(".label"));

    if (shapes.length === 0) continue;

    let remapped = false;

    for (const shape of shapes) {
      const cs = getComputedStyle(shape);
      const fill = parseCssColor(cs.fill);
      if (!fill || fill.a <= 0.1) continue;

      if (perceivedLuminance(fill) <= 0.42) continue;

      const stroke = parseCssColor(cs.stroke);
      const hasVividStroke = stroke && stroke.a > 0.1 && colorSpread(stroke) > 25;
      const hasTintFill = colorSpread(fill) > 12;

      const accent: Rgba = hasVividStroke
        ? stroke
        : hasTintFill
          ? fill
          : { r: 100, g: 116, b: 139, a: 1 };

      const weight = isCluster ? 0.08 : hasVividStroke ? 0.14 : 0.1;
      const darkFill = isCluster ? "#101218" : mixDarkSurface(accent, weight);

      shape.style.setProperty("fill", darkFill, "important");

      if (stroke && stroke.a > 0.1 && perceivedLuminance(stroke) > 0.85) {
        shape.style.setProperty("stroke", "rgba(148, 163, 184, 0.45)", "important");
      }

      remapped = true;
    }

    if (!remapped) continue;

    const htmlLabels = container.querySelectorAll<HTMLElement>(
      "span, p, div, b, strong, i, em, code, a",
    );
    for (const el of Array.from(htmlLabels)) {
      const color = parseCssColor(getComputedStyle(el).color);
      if (!color || perceivedLuminance(color) < 0.6) {
        el.style.setProperty("color", "#f1f5f9", "important");
      }
    }

    const svgLabels = container.querySelectorAll<SVGElement>("text, tspan");
    for (const el of Array.from(svgLabels)) {
      const fill = parseCssColor(getComputedStyle(el).fill);
      if (!fill || perceivedLuminance(fill) < 0.6) {
        el.style.setProperty("fill", "#f1f5f9", "important");
      }
    }
  }
}

let mermaidPromise: Promise<Mermaid> | null = null;

async function loadMermaidWithRetry(retries = 2): Promise<Mermaid> {
  try {
    const mod = await import("mermaid");
    const mermaid = mod.default;
    mermaid.initialize({
      startOnLoad: false,
      suppressErrorRendering: true,
      theme: "base",
      darkMode: true,
      securityLevel: "strict",
      fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
      fontSize: 13,
      flowchart: {
        padding: 16,
        nodeSpacing: 44,
        rankSpacing: 52,
        curve: "basis",
      },
      sequence: {
        mirrorActors: false,
        actorMargin: 44,
        messageMargin: 36,
      },
      themeVariables: {
        darkMode: true,
        background: "#0c0c0f",
        fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
        fontSize: "13px",
        radius: 8,
        strokeWidth: 1.25,
        useGradient: false,
        dropShadow: "none",

        // Core obsidian + coral surfaces
        mainBkg: "#141419",
        secondBkg: "#1b1417",
        primaryColor: "#16161d",
        primaryBorderColor: "#32323c",
        primaryTextColor: "#ededef",
        secondaryColor: "#1b1417",
        secondaryBorderColor: "#5c2b30",
        secondaryTextColor: "#ededef",
        tertiaryColor: "#101014",
        tertiaryBorderColor: "#272730",
        tertiaryTextColor: "#c7c7ce",

        // Text & lines
        textColor: "#ededef",
        darkTextColor: "#09090b",
        titleColor: "#ededef",
        lineColor: "#71717a",
        arrowheadColor: "#71717a",
        defaultLinkColor: "#71717a",
        border1: "#32323c",
        border2: "#272730",

        // Flowchart nodes, clusters, edge labels
        nodeBkg: "#16161d",
        nodeBorder: "#32323c",
        nodeTextColor: "#ededef",
        clusterBkg: "#101014",
        clusterBorder: "#272730",
        edgeLabelBackground: "#0c0c0f",
        labelBackground: "#0c0c0f",
        labelTextColor: "#c7c7ce",

        // Notes (obsidian + coral border instead of default yellow)
        noteBkgColor: "#1c1417",
        noteBorderColor: "#ff6b6b",
        noteTextColor: "#ededef",

        // Sequence diagrams
        actorBkg: "#16161d",
        actorBorder: "#3f3f4a",
        actorTextColor: "#ededef",
        actorLineColor: "#272730",
        signalColor: "#a1a1aa",
        signalTextColor: "#ededef",
        labelBoxBkgColor: "#131317",
        labelBoxBorderColor: "#32323c",
        loopTextColor: "#ff9e9e",
        activationBkgColor: "#29171a",
        activationBorderColor: "#ff6b6b",
        sequenceNumberColor: "#09090b",

        // State diagrams
        transitionColor: "#71717a",
        transitionLabelColor: "#c7c7ce",
        stateBkg: "#16161d",
        stateLabelColor: "#ededef",
        labelBackgroundColor: "#0c0c0f",
        compositeBackground: "#101014",
        compositeTitleBackground: "#16161d",
        compositeBorder: "#2e2e38",
        altBackground: "#131317",
        innerEndBackground: "#ff6b6b",
        specialStateColor: "#ff6b6b",

        // Class & ER diagrams
        classText: "#ededef",
        relationColor: "#8a8a93",
        relationLabelBackground: "#0c0c0f",
        relationLabelColor: "#ededef",
        attributeBackgroundColorOdd: "#121217",
        attributeBackgroundColorEven: "#18181f",

        // Gantt
        gridColor: "#27272e",
        todayLineColor: "#ff6b6b",
        sectionBkgColor: "#131317",
        altSectionBkgColor: "#0f0f13",
        sectionBkgColor2: "#18181f",
        taskBkgColor: "#23232d",
        taskBorderColor: "#3f3f4a",
        taskTextColor: "#ededef",
        taskTextLightColor: "#ededef",
        taskTextDarkColor: "#ededef",
        taskTextOutsideColor: "#c7c7ce",
        activeTaskBkgColor: "#3a1d21",
        activeTaskBorderColor: "#ff6b6b",
        doneTaskBkgColor: "#14241e",
        doneTaskBorderColor: "#10b981",
        critBkgColor: "#451a1a",
        critBorderColor: "#ff6b6b",

        // Error state
        errorBkgColor: "#241215",
        errorTextColor: "#ff9e9e",

        // Warm editorial palette matching coral (#ff6b6b)
        pie1: "#ff6b6b",
        pie2: "#f6bd60",
        pie3: "#ff9e9e",
        pie4: "#a78bfa",
        pie5: "#34d399",
        pie6: "#f4a261",
        pie7: "#e4e4e7",
        pie8: "#fb7185",
        pieStrokeColor: "#0c0c0f",
        pieStrokeWidth: "2px",
        pieOuterStrokeColor: "#27272e",
        pieSectionTextColor: "#09090b",
        pieLegendTextColor: "#c7c7ce",
        pieTitleTextColor: "#ededef",
        pieOpacity: "0.92",

        // GitGraph (exact values, applied verbatim after updateColors)
        git0: "#ff6b6b",
        git1: "#f6bd60",
        git2: "#ff9e9e",
        git3: "#a78bfa",
        git4: "#34d399",
        git5: "#f4a261",
        git6: "#e4e4e7",
        git7: "#fb7185",
        gitInv0: "#12080a",
        gitInv1: "#12080a",
        gitInv2: "#12080a",
        gitInv3: "#12080a",
        gitInv4: "#12080a",
        gitInv5: "#12080a",
        gitInv6: "#12080a",
        gitInv7: "#12080a",
        branchLabelColor: "#12080a",
        gitBranchLabel0: "#12080a",
        gitBranchLabel1: "#12080a",
        gitBranchLabel2: "#12080a",
        gitBranchLabel3: "#12080a",
        gitBranchLabel4: "#12080a",
        gitBranchLabel5: "#12080a",
        gitBranchLabel6: "#12080a",
        gitBranchLabel7: "#12080a",
        commitLabelColor: "#c7c7ce",
        commitLabelBackground: "#131317",
        tagLabelColor: "#ededef",
        tagLabelBackground: "#1c1417",
        tagLabelBorder: "#ff6b6b",

        // Mindmap / Kanban / Timeline scales (exact dark obsidian-tinted cards)
        cScale0: "#ff6b6b",
        cScale1: "#1e1417",
        cScale2: "#1d1914",
        cScale3: "#191620",
        cScale4: "#141c19",
        cScale5: "#1e1615",
        cScale6: "#18181d",
        cScale7: "#1e1519",
        cScale8: "#1e1417",
        cScale9: "#1d1914",
        cScale10: "#191620",
        cScale11: "#141c19",
        cScaleInv0: "#12080a",
        cScaleInv1: "#ff6b6b",
        cScaleInv2: "#f6bd60",
        cScaleInv3: "#a78bfa",
        cScaleInv4: "#34d399",
        cScaleInv5: "#f4a261",
        cScaleInv6: "#a1a1aa",
        cScaleInv7: "#fb7185",
        cScaleLabel0: "#12080a",
        cScaleLabel1: "#ededef",
        cScaleLabel2: "#ededef",
        cScaleLabel3: "#ededef",
        cScaleLabel4: "#ededef",
        cScaleLabel5: "#ededef",
        cScaleLabel6: "#ededef",
        cScaleLabel7: "#ededef",
        scaleLabelColor: "#ededef",

        // Quadrant
        quadrant1Fill: "#1b1316",
        quadrant2Fill: "#181512",
        quadrant3Fill: "#131317",
        quadrant4Fill: "#181420",
        quadrant1TextFill: "#ededef",
        quadrant2TextFill: "#ededef",
        quadrant3TextFill: "#c7c7ce",
        quadrant4TextFill: "#ededef",
        quadrantPointFill: "#ff6b6b",
        quadrantPointTextFill: "#ededef",
        quadrantXAxisTextFill: "#a1a1aa",
        quadrantYAxisTextFill: "#a1a1aa",
        quadrantInternalBorderStrokeFill: "#272730",
        quadrantExternalBorderStrokeFill: "#32323c",
        quadrantTitleFill: "#ededef",

        // XY Chart (warm coral bars + crisp champagne-gold trend line)
        xyChart: {
          backgroundColor: "#0c0c0f",
          titleColor: "#ededef",
          dataLabelColor: "#ededef",
          legendTextColor: "#c7c7ce",
          xAxisTitleColor: "#a1a1aa",
          xAxisLabelColor: "#c7c7ce",
          xAxisTickColor: "#3f3f4a",
          xAxisLineColor: "#3f3f4a",
          yAxisTitleColor: "#a1a1aa",
          yAxisLabelColor: "#c7c7ce",
          yAxisTickColor: "#3f3f4a",
          yAxisLineColor: "#3f3f4a",
          plotColorPalette: XY_BAR_PALETTE.join(","),
        },
      },
    });
    return mermaid;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isChunkError =
      /loading chunk|chunkloaderror|dynamically imported module/i.test(msg);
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
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const renderCountRef = useRef(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const diagramAreaRef = useRef<HTMLDivElement | null>(null);
  const svgHostRef = useRef<HTMLDivElement | null>(null);

  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [hover, setHover] = useState<ChartHoverPayload | null>(null);
  const [previewMedia, setPreviewMedia] = useState<PreviewMedia | null>(null);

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
      setError("Empty Mermaid diagram");
      return;
    }

    const renderId = `mermaid-${baseId}-${THEME_VERSION}-${++renderCountRef.current}`;

    (async () => {
      try {
        const mermaid = await getMermaid();
        const result = await mermaid.render(renderId, trimmed);
        if (cancelled) return;
        setSvg(result.svg);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setSvg(null);
        setError(err instanceof Error ? err.message : "Invalid Mermaid syntax");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, baseId]);

  useEffect(() => {
    setHover(null);
    const host = svgHostRef.current;
    if (!host) return;
    if (!svg || showCode || error) {
      host.innerHTML = "";
      return;
    }
    host.innerHTML = svg;
    const svgEl = host.querySelector("svg");
    if (!(svgEl instanceof SVGSVGElement)) return;
    normalizeDarkDiagramNodes(svgEl);
    colorizeSingleSeriesXyBars(svgEl);
    fixXyChartAxisLabelOverlap(svgEl);
    return attachChartHover(svgEl, code, setHover);
  }, [svg, showCode, error, code]);

  const hasHover = hover !== null;
  useEffect(() => {
    if (!hasHover) return;
    const clear = () => setHover(null);
    window.addEventListener("scroll", clear, { passive: true, capture: true });
    return () => window.removeEventListener("scroll", clear, { capture: true });
  }, [hasHover]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  const openPreview = () => {
    setHover(null);
    const svgEl = svgHostRef.current?.querySelector("svg") ?? null;
    const rawSvg = svgEl?.outerHTML ?? svg;
    if (!rawSvg) return;
    // Namespace the modal copy's SVG id so it never collides with the inline diagram's style rules
    const rendered = svgEl?.id ? rawSvg.replaceAll(svgEl.id, `${svgEl.id}-preview`) : rawSvg;
    setPreviewMedia({
      kind: "svg",
      svg: rendered,
      alt: "Mermaid diagram",
      originRect: getPreviewOriginRect(svgEl ?? svgHostRef.current),
    });
  };

  const flipLeft =
    typeof window !== "undefined" && hover
      ? hover.clientX > window.innerWidth - 240
      : false;
  const flipBelow = hover ? hover.clientY < 110 : false;

  return (
    <div className="prose-code-block">
      <div className="flex items-center justify-between border-b border-border bg-[var(--hover-bg-subtle)] px-4 py-2">
        <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--subtle)]">
          mermaid
        </span>
        <div className="flex items-center gap-1">
          {!error && svg && (
            <button
              type="button"
              onClick={() => setShowCode((s) => !s)}
              aria-label={showCode ? "Show diagram" : "Show source"}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[var(--dim)] transition-colors hover:bg-[var(--hover-bg)] hover:text-[var(--text)]"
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
      </div>

      {error ? (
        <div className="space-y-2 p-4">
          <div className="rounded-md border border-[var(--accent-coral)]/30 bg-[var(--accent-coral)]/10 px-3 py-2 font-mono text-[11.5px] text-[var(--accent-coral)]">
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
          ref={diagramAreaRef}
          onMouseLeave={() => setHover(null)}
          className="group relative"
        >
          <div
            ref={svgHostRef}
            role="button"
            tabIndex={0}
            aria-label="Open diagram preview"
            onClick={openPreview}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openPreview();
              }
            }}
            className="mermaid-diagram flex cursor-zoom-in justify-center overflow-x-auto p-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-coral)] focus-visible:ring-inset [&_svg]:h-auto [&_svg]:max-w-full"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--surface-glass-strong)] px-2 py-1 font-mono text-[10.5px] text-[var(--dim)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
          >
            <ZoomIn size={12} />
            <span>Zoom</span>
          </span>
          {hover && (
            <div
              role="status"
              aria-live="polite"
              style={{
                left: `${hover.clientX}px`,
                top: `${hover.clientY}px`,
                transform: `translate(${flipLeft ? "calc(-100% - 14px)" : "14px"}, ${
                  flipBelow ? "16px" : "calc(-100% - 14px)"
                })`,
              }}
              className="pointer-events-none fixed z-50 min-w-[152px] max-w-[260px] rounded-lg border border-[var(--border-strong)] bg-[var(--surface-glass-strong)] px-3 py-2 font-mono text-[11.5px] shadow-[0_10px_28px_rgba(0,0,0,0.25)] backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="truncate font-medium text-[var(--text)]">
                  {hover.title}
                </span>
                {hover.badge && (
                  <span className="shrink-0 rounded bg-[var(--hover-bg)] px-1.5 py-0.5 text-[10px] uppercase tracking-[0.05em] text-[var(--accent-coral)]">
                    {hover.badge}
                  </span>
                )}
              </div>
              {hover.subtitle && (
                <div className="mt-0.5 truncate text-[10.5px] text-[var(--dim)]">
                  {hover.subtitle}
                </div>
              )}
              {hover.rows.length > 0 && (
                <div className="mt-1.5 space-y-1 border-t border-border pt-1.5">
                  {hover.rows.map((row, idx) => (
                    <div
                      key={`${row.label}-${idx}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <span className="flex items-center gap-1.5 truncate text-[var(--text-muted)]">
                        {row.color && (
                          <span
                            className="inline-block h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                        )}
                        <span className={row.active ? "text-[var(--text)]" : ""}>
                          {row.label}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-[var(--text)]">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center p-8 font-mono text-[12px] text-[var(--subtle)]">
          Rendering diagram…
        </div>
      )}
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
