export interface TooltipRow {
  color?: string;
  label: string;
  value: string;
  active?: boolean;
}

export interface ChartHoverPayload {
  clientX: number;
  clientY: number;
  title: string;
  subtitle?: string;
  badge?: string;
  rows: TooltipRow[];
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function unquote(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function splitCommaItems(inside: string): string[] {
  const items: string[] = [];
  let cur = '';
  let quote: string | null = null;
  for (let i = 0; i < inside.length; i++) {
    const ch = inside[i];
    if (quote) {
      if (ch === quote && inside[i - 1] !== '\\') {
        quote = null;
      } else {
        cur += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ',') {
      if (cur.trim()) items.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) items.push(cur.trim());
  return items.map(unquote);
}

function stripFrontmatterAndComments(code: string): string[] {
  let lines = code.replace(/\r\n/g, '\n').split('\n');
  if (lines[0]?.trim() === '---') {
    const endIdx = lines.indexOf('---', 1);
    if (endIdx !== -1) {
      lines = lines.slice(endIdx + 1);
    }
  }
  return lines
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%%'));
}

function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (Number.isInteger(n)) return n.toLocaleString();
  return Number(n.toFixed(2)).toLocaleString();
}

// ── XY Chart ─────────────────────────────────────────────────────────────────

interface XySeries {
  kind: 'bar' | 'line';
  label: string;
  values: number[];
}

interface ParsedXyChart {
  horizontal: boolean;
  xLabels: string[];
  yTitle?: string;
  series: XySeries[];
}

function parseXyChart(code: string): ParsedXyChart {
  const lines = stripFrontmatterAndComments(code);
  let horizontal = false;
  let xLabels: string[] = [];
  let yTitle: string | undefined;
  const series: XySeries[] = [];
  let barCount = 0;
  let lineCount = 0;

  for (const line of lines) {
    if (/^xychart(-beta)?\b/i.test(line)) {
      if (/\bhorizontal\b/i.test(line)) horizontal = true;
      continue;
    }

    const xAxisList = line.match(/^x-axis\s+(?:"[^"]*"\s+|'[^']*'\s+)?\[([^\]]+)\]/i);
    if (xAxisList) {
      xLabels = splitCommaItems(xAxisList[1]);
      continue;
    }

    const yAxisTitle = line.match(/^y-axis\s+("[^"]*"|'[^']*'|[^\s\[]+)/i);
    if (yAxisTitle && !/-->/.test(yAxisTitle[1]) && !/^\[/.test(yAxisTitle[1])) {
      const candidate = unquote(yAxisTitle[1]);
      if (!/^\d/.test(candidate)) yTitle = candidate;
      continue;
    }

    const seriesMatch = line.match(/^(bar|line)\s+(?:("[^"]*"|'[^']*')\s+)?\[([^\]]+)\]/i);
    if (seriesMatch) {
      const kind = seriesMatch[1].toLowerCase() as 'bar' | 'line';
      const customName = seriesMatch[2] ? unquote(seriesMatch[2]) : undefined;
      const values = splitCommaItems(seriesMatch[3]).map((v) => Number(v));
      if (kind === 'bar') {
        barCount += 1;
        series.push({
          kind,
          label: customName ?? (barCount > 1 ? `Bar ${barCount}` : 'Bar'),
          values,
        });
      } else {
        lineCount += 1;
        series.push({
          kind,
          label: customName ?? (lineCount > 1 ? `Line ${lineCount}` : 'Line'),
          values,
        });
      }
    }
  }

  return { horizontal, xLabels, yTitle, series };
}

function parseLinePathPoints(d: string): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  const regex = /[ML]\s*([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)[,\s]+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(d)) !== null) {
    pts.push({ x: Number(match[1]), y: Number(match[2]) });
  }
  return pts;
}

function attachXyChartHover(
  svg: SVGSVGElement,
  code: string,
  onHover: (payload: ChartHoverPayload | null) => void,
): () => void {
  const parsed = parseXyChart(code);
  if (parsed.series.length === 0) return () => {};

  const axisSelector = parsed.horizontal
    ? '.left-axis .label text'
    : '.bottom-axis .label text';
  const domLabels = Array.from(svg.querySelectorAll(axisSelector)).map(
    (el) => el.textContent?.trim() ?? '',
  );
  const getCategoryLabel = (idx: number) =>
    parsed.xLabels[idx] || domLabels[idx] || `#${idx + 1}`;

  const barGroups = Array.from(svg.querySelectorAll('.plot > g[class*="bar-plot-"]'));
  const lineGroups = Array.from(svg.querySelectorAll('.plot > g[class*="line-plot-"]'));

  const barSeries = parsed.series.filter((s) => s.kind === 'bar');
  const lineSeries = parsed.series.filter((s) => s.kind === 'line');

  const overlayGroup = createSvgEl('g', { class: 'mermaid-hover-layer' });
  const plotRoot = svg.querySelector('.plot') ?? svg.querySelector('g.main') ?? svg;
  plotRoot.appendChild(overlayGroup);

  const barRectsBySeries: Array<{
    series: XySeries;
    color: string;
    rects: SVGRectElement[];
  }> = [];

  barGroups.forEach((group, sIdx) => {
    const series = barSeries[sIdx];
    if (!series) return;
    const rects = Array.from(group.querySelectorAll('rect'));
    const color = rects[0]?.getAttribute('fill') || '#ff6b6b';
    barRectsBySeries.push({ series, color, rects });
  });

  const linePointsBySeries: Array<{
    series: XySeries;
    color: string;
    points: Array<{ x: number; y: number }>;
  }> = [];

  lineGroups.forEach((group, sIdx) => {
    const series = lineSeries[sIdx];
    if (!series) return;
    const path = group.querySelector('path');
    if (!path) return;
    const d = path.getAttribute('d') ?? '';
    const points = parseLinePathPoints(d);
    const color = path.getAttribute('stroke') || '#fde68a';
    linePointsBySeries.push({ series, color, points });
  });

  // Compute plot bounds for crosshair hairline
  let plotMinX = Infinity;
  let plotMaxX = -Infinity;
  let plotMinY = Infinity;
  let plotMaxY = -Infinity;

  for (const { rects } of barRectsBySeries) {
    for (const r of rects) {
      const x = Number(r.getAttribute('x') ?? 0);
      const y = Number(r.getAttribute('y') ?? 0);
      const w = Number(r.getAttribute('width') ?? 0);
      const h = Number(r.getAttribute('height') ?? 0);
      plotMinX = Math.min(plotMinX, x);
      plotMaxX = Math.max(plotMaxX, x + w);
      plotMinY = Math.min(plotMinY, y);
      plotMaxY = Math.max(plotMaxY, y + h);
    }
  }
  for (const { points } of linePointsBySeries) {
    for (const p of points) {
      plotMinX = Math.min(plotMinX, p.x);
      plotMaxX = Math.max(plotMaxX, p.x);
      plotMinY = Math.min(plotMinY, p.y);
      plotMaxY = Math.max(plotMaxY, p.y);
    }
  }

  const guideLine = createSvgEl('line', {
    stroke: 'rgba(255, 255, 255, 0.16)',
    'stroke-width': 1,
    'stroke-dasharray': '3 3',
    visibility: 'hidden',
    'pointer-events': 'none',
  });
  overlayGroup.appendChild(guideLine);

  const highlightDots: SVGCircleElement[] = linePointsBySeries.map(({ color }) => {
    const dot = createSvgEl('circle', {
      r: 5,
      fill: color,
      stroke: '#0c0c0f',
      'stroke-width': 2,
      visibility: 'hidden',
      'pointer-events': 'none',
    });
    overlayGroup.appendChild(dot);
    return dot;
  });

  const cleanups: Array<() => void> = [];

  const clearHighlight = () => {
    guideLine.setAttribute('visibility', 'hidden');
    for (const dot of highlightDots) dot.setAttribute('visibility', 'hidden');
    for (const { rects } of barRectsBySeries) {
      for (const r of rects) {
        r.style.opacity = '';
        r.style.filter = '';
      }
    }
    onHover(null);
  };

  const showBucket = (
    bucketIdx: number,
    activeSeriesRef: XySeries | null,
    clientX: number,
    clientY: number,
  ) => {
    const rows: TooltipRow[] = [];

    barRectsBySeries.forEach(({ series, color, rects }) => {
      const val = series.values[bucketIdx];
      if (val !== undefined) {
        rows.push({
          color,
          label: series.label,
          value: formatNumber(val),
          active: activeSeriesRef === series,
        });
      }
      rects.forEach((r, idx) => {
        if (idx === bucketIdx) {
          r.style.opacity = '1';
          r.style.filter = 'brightness(1.12)';
        } else {
          r.style.opacity = '0.55';
          r.style.filter = '';
        }
      });
    });

    let anchorX: number | null = null;
    let anchorY: number | null = null;

    linePointsBySeries.forEach(({ series, color, points }, sIdx) => {
      const val = series.values[bucketIdx];
      if (val !== undefined) {
        rows.push({
          color,
          label: series.label,
          value: formatNumber(val),
          active: activeSeriesRef === series,
        });
      }
      const pt = points[bucketIdx];
      const dot = highlightDots[sIdx];
      if (pt && dot) {
        dot.setAttribute('cx', String(pt.x));
        dot.setAttribute('cy', String(pt.y));
        dot.setAttribute('visibility', 'visible');
        anchorX = pt.x;
        anchorY = pt.y;
      } else if (dot) {
        dot.setAttribute('visibility', 'hidden');
      }
    });

    // If no line series, position guide line from first matching bar
    if (anchorX === null && barRectsBySeries[0]?.rects[bucketIdx]) {
      const r = barRectsBySeries[0].rects[bucketIdx];
      anchorX = Number(r.getAttribute('x') ?? 0) + Number(r.getAttribute('width') ?? 0) / 2;
      anchorY = Number(r.getAttribute('y') ?? 0) + Number(r.getAttribute('height') ?? 0) / 2;
    }

    if (anchorX !== null && Number.isFinite(plotMinY) && Number.isFinite(plotMaxY)) {
      if (parsed.horizontal && anchorY !== null) {
        guideLine.setAttribute('x1', String(plotMinX));
        guideLine.setAttribute('x2', String(plotMaxX));
        guideLine.setAttribute('y1', String(anchorY));
        guideLine.setAttribute('y2', String(anchorY));
      } else {
        guideLine.setAttribute('x1', String(anchorX));
        guideLine.setAttribute('x2', String(anchorX));
        guideLine.setAttribute('y1', String(plotMinY));
        guideLine.setAttribute('y2', String(plotMaxY));
      }
      guideLine.setAttribute('visibility', 'visible');
    }

    onHover({
      clientX,
      clientY,
      title: getCategoryLabel(bucketIdx),
      subtitle: parsed.yTitle,
      rows,
    });
  };

  // Bind bar rectangles
  barRectsBySeries.forEach(({ series, rects }) => {
    rects.forEach((rect, idx) => {
      rect.style.cursor = 'pointer';
      rect.style.transition = 'opacity 120ms ease, filter 120ms ease';
      const onMove = (e: MouseEvent) => showBucket(idx, series, e.clientX, e.clientY);
      const onLeave = () => clearHighlight();
      rect.addEventListener('mouseenter', onMove);
      rect.addEventListener('mousemove', onMove);
      rect.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        rect.removeEventListener('mouseenter', onMove);
        rect.removeEventListener('mousemove', onMove);
        rect.removeEventListener('mouseleave', onLeave);
      });
    });
  });

  // Add subtle vertex dots + generous invisible hit targets for line series
  linePointsBySeries.forEach(({ series, color, points }) => {
    points.forEach((pt, idx) => {
      const marker = createSvgEl('circle', {
        cx: pt.x,
        cy: pt.y,
        r: 3,
        fill: '#0c0c0f',
        stroke: color,
        'stroke-width': 1.75,
        'pointer-events': 'none',
      });
      overlayGroup.appendChild(marker);

      const hit = createSvgEl('circle', {
        cx: pt.x,
        cy: pt.y,
        r: 13,
        fill: 'transparent',
        style: 'cursor: pointer;',
      });
      overlayGroup.appendChild(hit);

      const onMove = (e: MouseEvent) => showBucket(idx, series, e.clientX, e.clientY);
      const onLeave = () => clearHighlight();
      hit.addEventListener('mouseenter', onMove);
      hit.addEventListener('mousemove', onMove);
      hit.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        hit.removeEventListener('mouseenter', onMove);
        hit.removeEventListener('mousemove', onMove);
        hit.removeEventListener('mouseleave', onLeave);
      });
    });
  });

  return () => {
    for (const fn of cleanups) fn();
    overlayGroup.remove();
  };
}

// ── Pie Chart ────────────────────────────────────────────────────────────────

interface PieEntry {
  label: string;
  value: number;
  pct: number;
}

function parsePieChart(code: string): PieEntry[] {
  const lines = stripFrontmatterAndComments(code);
  const raw: Array<{ label: string; value: number }> = [];

  for (const line of lines) {
    if (/^(pie|title|accTitle|accDescr|showData)\b/i.test(line)) continue;
    const match = line.match(/^("[^"]+"|'[^']+'|[^:]+)\s*:\s*([-+]?\d*\.?\d+)/);
    if (match) {
      const label = unquote(match[1]);
      const value = Number(match[2]);
      if (label && Number.isFinite(value) && value >= 0) {
        raw.push({ label, value });
      }
    }
  }

  const total = raw.reduce((acc, d) => acc + d.value, 0);
  if (total <= 0) return [];
  return raw.map((d) => ({
    ...d,
    pct: (d.value / total) * 100,
  }));
}

function attachPieHover(
  svg: SVGSVGElement,
  code: string,
  onHover: (payload: ChartHoverPayload | null) => void,
): () => void {
  const entries = parsePieChart(code);
  if (entries.length === 0) return () => {};

  const renderedEntries = entries.filter((e) => e.pct >= 1);
  const slices = Array.from(svg.querySelectorAll('path.pieCircle')) as SVGPathElement[];
  const legends = Array.from(svg.querySelectorAll('g.legend')) as SVGGElement[];
  const total = entries.reduce((acc, d) => acc + d.value, 0);
  const cleanups: Array<() => void> = [];

  const clearHighlight = () => {
    for (const s of slices) {
      s.style.opacity = '';
      s.style.filter = '';
    }
    for (const l of legends) {
      l.style.opacity = '';
    }
    onHover(null);
  };

  const highlightEntry = (entry: PieEntry, color: string, clientX: number, clientY: number) => {
    const sliceIdx = renderedEntries.indexOf(entry);
    const legendIdx = entries.indexOf(entry);

    slices.forEach((s, i) => {
      if (i === sliceIdx) {
        s.style.opacity = '1';
        s.style.filter = 'brightness(1.12)';
      } else {
        s.style.opacity = '0.42';
        s.style.filter = '';
      }
    });

    legends.forEach((l, i) => {
      l.style.opacity = i === legendIdx ? '1' : '0.5';
    });

    onHover({
      clientX,
      clientY,
      title: entry.label,
      subtitle: `of ${formatNumber(total)} total`,
      rows: [
        {
          color,
          label: 'Value',
          value: formatNumber(entry.value),
          active: true,
        },
        {
          label: 'Share',
          value: `${entry.pct.toFixed(1)}%`,
        },
      ],
    });
  };

  slices.forEach((slice, idx) => {
    const entry = renderedEntries[idx];
    if (!entry) return;
    const color = slice.getAttribute('fill') || '#ff6b6b';
    slice.style.cursor = 'pointer';
    slice.style.transition = 'opacity 140ms ease, filter 140ms ease';

    const onMove = (e: MouseEvent) => highlightEntry(entry, color, e.clientX, e.clientY);
    const onLeave = () => clearHighlight();
    slice.addEventListener('mouseenter', onMove);
    slice.addEventListener('mousemove', onMove);
    slice.addEventListener('mouseleave', onLeave);
    cleanups.push(() => {
      slice.removeEventListener('mouseenter', onMove);
      slice.removeEventListener('mousemove', onMove);
      slice.removeEventListener('mouseleave', onLeave);
    });
  });

  legends.forEach((legend, idx) => {
    const entry = entries[idx];
    if (!entry) return;
    const rect = legend.querySelector('rect');
    const color = rect?.style.fill || rect?.getAttribute('fill') || '#ff6b6b';
    legend.style.cursor = 'pointer';
    legend.style.transition = 'opacity 140ms ease';

    const onMove = (e: MouseEvent) => highlightEntry(entry, color, e.clientX, e.clientY);
    const onLeave = () => clearHighlight();
    legend.addEventListener('mouseenter', onMove);
    legend.addEventListener('mousemove', onMove);
    legend.addEventListener('mouseleave', onLeave);
    cleanups.push(() => {
      legend.removeEventListener('mouseenter', onMove);
      legend.removeEventListener('mousemove', onMove);
      legend.removeEventListener('mouseleave', onLeave);
    });
  });

  return () => {
    for (const fn of cleanups) fn();
  };
}

// ── Quadrant Chart ───────────────────────────────────────────────────────────

interface QuadrantPoint {
  label: string;
  x: number;
  y: number;
}

interface ParsedQuadrant {
  quadrants: Record<1 | 2 | 3 | 4, string>;
  points: QuadrantPoint[];
}

function parseQuadrantChart(code: string): ParsedQuadrant {
  const lines = stripFrontmatterAndComments(code);
  const quadrants: Record<1 | 2 | 3 | 4, string> = {
    1: 'Quadrant 1',
    2: 'Quadrant 2',
    3: 'Quadrant 3',
    4: 'Quadrant 4',
  };
  const points: QuadrantPoint[] = [];

  for (const line of lines) {
    if (/^(quadrantChart|title|x-axis|y-axis|classDef|accTitle|accDescr)\b/i.test(line)) {
      continue;
    }
    const qMatch = line.match(/^quadrant-([1-4])\s+(.+)$/i);
    if (qMatch) {
      quadrants[Number(qMatch[1]) as 1 | 2 | 3 | 4] = unquote(qMatch[2]);
      continue;
    }
    const pMatch = line.match(
      /^(.+?)(?::::[a-zA-Z0-9_-]+)?\s*:\s*\[\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*\]/,
    );
    if (pMatch) {
      points.push({
        label: unquote(pMatch[1]),
        x: Number(pMatch[2]),
        y: Number(pMatch[3]),
      });
    }
  }

  return { quadrants, points };
}

function attachQuadrantHover(
  svg: SVGSVGElement,
  code: string,
  onHover: (payload: ChartHoverPayload | null) => void,
): () => void {
  const parsed = parseQuadrantChart(code);
  const circles = Array.from(svg.querySelectorAll('.data-points circle')) as SVGCircleElement[];
  const dataPointsGroup = svg.querySelector('.data-points');
  if (circles.length === 0 || !dataPointsGroup) return () => {};

  const labels = Array.from(svg.querySelectorAll('.data-points text')).map(
    (t) => t.textContent?.trim() ?? '',
  );

  const hoverAttrs: Record<string, string | number> = { class: 'mermaid-hover-layer' };
  const dpTransform = dataPointsGroup.getAttribute('transform');
  if (dpTransform) hoverAttrs.transform = dpTransform;
  const hoverGroup = createSvgEl('g', hoverAttrs);
  (dataPointsGroup.parentElement ?? svg).appendChild(hoverGroup);

  const ring = createSvgEl('circle', {
    r: 9,
    fill: 'none',
    stroke: '#fde68a',
    'stroke-width': 1.75,
    visibility: 'hidden',
    'pointer-events': 'none',
  });
  hoverGroup.appendChild(ring);

  const cleanups: Array<() => void> = [];

  circles.forEach((circle, idx) => {
    const cx = Number(circle.getAttribute('cx') ?? 0);
    const cy = Number(circle.getAttribute('cy') ?? 0);
    const domLabel = labels[idx];
    const point =
      (domLabel ? parsed.points.find((p) => p.label === domLabel) : undefined) ??
      parsed.points[idx];
    const label = domLabel || point?.label || `Point ${idx + 1}`;

    let quadrantName: string | undefined;
    if (point) {
      const qNum: 1 | 2 | 3 | 4 =
        point.x >= 0.5 && point.y >= 0.5
          ? 1
          : point.x < 0.5 && point.y >= 0.5
            ? 2
            : point.x < 0.5 && point.y < 0.5
              ? 3
              : 4;
      quadrantName = parsed.quadrants[qNum];
    }

    const hit = createSvgEl('circle', {
      cx,
      cy,
      r: 14,
      fill: 'transparent',
      style: 'cursor: pointer;',
    });
    hoverGroup.appendChild(hit);

    const onMove = (e: MouseEvent) => {
      ring.setAttribute('cx', String(cx));
      ring.setAttribute('cy', String(cy));
      ring.setAttribute('visibility', 'visible');

      const rows: TooltipRow[] = point
        ? [
            { color: '#ff6b6b', label: 'X', value: point.x.toFixed(2), active: true },
            { color: '#fde68a', label: 'Y', value: point.y.toFixed(2), active: true },
          ]
        : [];

      onHover({
        clientX: e.clientX,
        clientY: e.clientY,
        title: label,
        subtitle: quadrantName,
        rows,
      });
    };

    const onLeave = () => {
      ring.setAttribute('visibility', 'hidden');
      onHover(null);
    };

    hit.addEventListener('mouseenter', onMove);
    hit.addEventListener('mousemove', onMove);
    hit.addEventListener('mouseleave', onLeave);
    cleanups.push(() => {
      hit.removeEventListener('mouseenter', onMove);
      hit.removeEventListener('mousemove', onMove);
      hit.removeEventListener('mouseleave', onLeave);
    });
  });

  return () => {
    for (const fn of cleanups) fn();
    hoverGroup.remove();
  };
}

// ── Gantt Chart ──────────────────────────────────────────────────────────────

interface GanttTaskMeta {
  name: string;
  section?: string;
  status?: string;
  schedule: string;
}

function parseGanttTasks(code: string): GanttTaskMeta[] {
  const lines = stripFrontmatterAndComments(code);
  const tasks: GanttTaskMeta[] = [];
  let currentSection: string | undefined;

  for (const line of lines) {
    if (
      /^(gantt|title|dateFormat|axisFormat|tickInterval|excludes|includes|todayMarker|weekday|weekend|accTitle|accDescr)\b/i.test(
        line,
      )
    ) {
      continue;
    }
    const secMatch = line.match(/^section\s+(.+)$/i);
    if (secMatch) {
      currentSection = secMatch[1].trim();
      continue;
    }
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0) {
      const name = line.slice(0, colonIdx).trim();
      const rawParams = line
        .slice(colonIdx + 1)
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);

      const statusFlags: string[] = [];
      const rest: string[] = [];
      for (const p of rawParams) {
        if (/^(active|done|crit|milestone)$/i.test(p)) {
          statusFlags.push(p.toLowerCase());
        } else {
          rest.push(p);
        }
      }

      tasks.push({
        name,
        section: currentSection,
        status: statusFlags.length > 0 ? statusFlags.join(' · ') : undefined,
        schedule: rest.join(' · '),
      });
    }
  }

  return tasks;
}

function attachGanttHover(
  svg: SVGSVGElement,
  code: string,
  onHover: (payload: ChartHoverPayload | null) => void,
): () => void {
  const parsedTasks = parseGanttTasks(code);
  const taskRects = Array.from(svg.querySelectorAll('rect.task')).filter(
    (r) => !r.classList.contains('vert'),
  ) as SVGRectElement[];

  if (taskRects.length === 0) return () => {};

  const cleanups: Array<() => void> = [];

  taskRects.forEach((rect, idx) => {
    const id = rect.getAttribute('id');
    const textEl = id ? svg.querySelector(`[id="${CSS.escape(id)}-text"]`) : null;
    const domName = textEl?.textContent?.trim();
    const meta =
      parsedTasks.find((t) => domName && t.name === domName) ?? parsedTasks[idx];
    const title = domName || meta?.name || `Task ${idx + 1}`;

    const badge = rect.classList.contains('crit')
      ? 'critical'
      : rect.classList.contains('active')
        ? 'active'
        : rect.classList.contains('done')
          ? 'done'
          : rect.classList.contains('milestone')
            ? 'milestone'
            : meta?.status;

    const statusColor =
      badge === 'done'
        ? '#10b981'
        : badge === 'active' || badge === 'critical'
          ? '#ff6b6b'
          : '#a1a1aa';

    const targets: Element[] = textEl ? [rect, textEl] : [rect];
    rect.style.cursor = 'pointer';
    rect.style.transition = 'filter 120ms ease, opacity 120ms ease';
    if (textEl instanceof SVGElement) textEl.style.cursor = 'pointer';

    const onMove = (e: Event) => {
      const me = e as MouseEvent;
      rect.style.filter = 'brightness(1.2)';
      const rows: TooltipRow[] = [];
      if (meta?.section) {
        rows.push({ label: 'Section', value: meta.section });
      }
      if (meta?.schedule) {
        rows.push({ color: statusColor, label: 'Schedule', value: meta.schedule, active: true });
      }
      onHover({
        clientX: me.clientX,
        clientY: me.clientY,
        title,
        badge,
        rows,
      });
    };

    const onLeave = () => {
      rect.style.filter = '';
      onHover(null);
    };

    for (const target of targets) {
      target.addEventListener('mouseenter', onMove);
      target.addEventListener('mousemove', onMove);
      target.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        target.removeEventListener('mouseenter', onMove);
        target.removeEventListener('mousemove', onMove);
        target.removeEventListener('mouseleave', onLeave);
      });
    }
  });

  return () => {
    for (const fn of cleanups) fn();
  };
}

// ── Public dispatcher (explicitly excludes flowchart, sequence, etc.) ────────

const SUPPORTED_CHART_ROLES = new Set(['xychart', 'pie', 'quadrantChart', 'gantt']);

export function attachChartHover(
  svg: SVGSVGElement,
  code: string,
  onHover: (payload: ChartHoverPayload | null) => void,
): () => void {
  const role = svg.getAttribute('aria-roledescription') ?? '';
  if (!SUPPORTED_CHART_ROLES.has(role)) {
    return () => {};
  }

  switch (role) {
    case 'xychart':
      return attachXyChartHover(svg, code, onHover);
    case 'pie':
      return attachPieHover(svg, code, onHover);
    case 'quadrantChart':
      return attachQuadrantHover(svg, code, onHover);
    case 'gantt':
      return attachGanttHover(svg, code, onHover);
    default:
      return () => {};
  }
}
