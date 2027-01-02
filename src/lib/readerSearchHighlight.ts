'use client';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'NOSCRIPT', 'SVG']);

function shouldSkipElement(el: Element): boolean {
  if (SKIP_TAGS.has(el.tagName.toUpperCase())) return true;
  if (el.hasAttribute('data-reader-search-ignore')) return true;
  if (el.hasAttribute('data-reader-search-ui')) return true;
  if (el.classList.contains('katex-mathml')) return true;
  if (el.classList.contains('mermaid-diagram')) return true;
  return false;
}

/**
 * Wraps regex matches inside text nodes under `root` in `<mark>` elements.
 * Returns the created marks in document order so the caller can toggle the
 * active match and unwrap cleanly on update or unmount.
 */
export function applySearchHighlights(root: HTMLElement, regex: RegExp): HTMLElement[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.parentElement) return NodeFilter.FILTER_REJECT;
      let cur: Element | null = node.parentElement;
      while (cur && cur !== root) {
        if (shouldSkipElement(cur)) return NodeFilter.FILTER_REJECT;
        cur = cur.parentElement;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes: Text[] = [];
  let current: Node | null;
  while ((current = walker.nextNode())) {
    textNodes.push(current as Text);
  }

  const marks: HTMLElement[] = [];

  for (const node of textNodes) {
    const text = node.nodeValue ?? '';
    regex.lastIndex = 0;
    const ranges: Array<{ start: number; end: number }> = [];
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match[0].length === 0) {
        // Avoid infinite loops on zero-width patterns like `^`, `$`, or `a*`.
        regex.lastIndex += 1;
        if (regex.lastIndex > text.length) break;
        continue;
      }
      ranges.push({ start: match.index, end: match.index + match[0].length });
    }

    if (ranges.length === 0) continue;

    const frag = document.createDocumentFragment();
    let cursor = 0;

    for (const r of ranges) {
      if (r.start > cursor) {
        frag.appendChild(document.createTextNode(text.slice(cursor, r.start)));
      }
      const mark = document.createElement('mark');
      mark.dataset.readerMatch = 'true';
      mark.textContent = text.slice(r.start, r.end);
      frag.appendChild(mark);
      marks.push(mark);
      cursor = r.end;
    }

    if (cursor < text.length) {
      frag.appendChild(document.createTextNode(text.slice(cursor)));
    }

    node.parentNode?.replaceChild(frag, node);
  }

  return marks;
}

/** Restores every `<mark>` back to plain text so React reconciliation stays intact. */
export function clearSearchHighlights(marks: HTMLElement[]): void {
  const parents = new Set<Node>();
  for (const mark of marks) {
    const parent = mark.parentNode;
    if (!parent) continue;
    parents.add(parent);
    parent.replaceChild(document.createTextNode(mark.textContent ?? ''), mark);
  }
  for (const parent of parents) {
    parent.normalize();
  }
}

export function setActiveSearchHighlight(
  marks: HTMLElement[],
  activeIndex: number,
  behavior: ScrollBehavior,
): void {
  for (let i = 0; i < marks.length; i++) {
    const isActive = i === activeIndex;
    if (isActive) {
      marks[i].dataset.readerMatchActive = 'true';
    } else {
      delete marks[i].dataset.readerMatchActive;
    }
  }
  const active = marks[activeIndex];
  if (active) {
    active.scrollIntoView({ behavior, block: 'center' });
  }
}
