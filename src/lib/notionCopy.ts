'use client';

import type { ClipboardEvent } from 'react';

const SKIP_SELECTOR = '[data-pdf-hide="true"], button, style, script, noscript';

function escapeMarkdownText(text: string): string {
  return text.replace(/\u00a0/g, ' ');
}

function wrapInlineCode(text: string): string {
  const matches = text.match(/`+/g);
  const maxRun = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(maxRun + 1);
  const needsPad = text.startsWith('`') || text.endsWith('`');
  return needsPad ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

function extractCodeBlockLanguage(el: Element): string {
  const codeEl = el.querySelector('pre code, code');
  if (codeEl) {
    for (const cls of Array.from(codeEl.classList)) {
      if (cls.startsWith('language-')) return cls.slice(9);
      if (cls.startsWith('lang-')) return cls.slice(5);
    }
  }
  const headerLang = el.querySelector(':scope > div:first-child span')?.textContent?.trim();
  if (headerLang && headerLang !== 'text') return headerLang;
  return '';
}

function serializeTableToMarkdown(table: Element): string {
  const rows: string[][] = [];
  let headerRowCount = 0;

  const thead = table.querySelector('thead');
  if (thead) {
    const trs = Array.from(thead.querySelectorAll('tr'));
    headerRowCount = trs.length;
    for (const tr of trs) {
      const cells = Array.from(tr.children).map((cell) =>
        serializeInlineChildren(cell).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim(),
      );
      if (cells.length) rows.push(cells);
    }
  }

  const bodyRows = Array.from(table.querySelectorAll('tbody tr'));
  const allTrs = bodyRows.length ? bodyRows : Array.from(table.querySelectorAll('tr')).slice(headerRowCount);

  for (const tr of allTrs) {
    const cells = Array.from(tr.children).map((cell) =>
      serializeInlineChildren(cell).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim(),
    );
    if (cells.length) rows.push(cells);
  }

  if (rows.length === 0) return '';

  const colCount = Math.max(...rows.map((r) => r.length));
  const normalizeRow = (r: string[]) => {
    const padded = [...r];
    while (padded.length < colCount) padded.push('');
    return `| ${padded.join(' | ')} |`;
  };

  const lines: string[] = [
    normalizeRow(rows[0]),
    `| ${Array(colCount).fill('---').join(' | ')} |`,
    ...rows.slice(1).map(normalizeRow),
  ];

  return `${lines.join('\n')}\n\n`;
}

function serializeInlineChildren(node: Node): string {
  let out = '';
  for (const child of Array.from(node.childNodes)) {
    out += serializeInlineNode(child);
  }
  return out;
}

function serializeInlineNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeMarkdownText(node.textContent ?? '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as Element;
  if (el.matches(SKIP_SELECTOR)) return '';

  // KaTeX math annotation
  if (el.classList.contains('katex')) {
    const tex = el.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
    if (tex) {
      return el.closest('.katex-display') ? `$$\n${tex}\n$$` : `$${tex}$`;
    }
  }

  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case 'br':
      return '\n';
    case 'strong':
    case 'b': {
      const inner = serializeInlineChildren(el).trim();
      return inner ? `**${inner}**` : '';
    }
    case 'em':
    case 'i': {
      const inner = serializeInlineChildren(el).trim();
      return inner ? `*${inner}*` : '';
    }
    case 'del':
    case 's': {
      const inner = serializeInlineChildren(el).trim();
      return inner ? `~~${inner}~~` : '';
    }
    case 'code': {
      if (el.closest('pre')) return el.textContent ?? '';
      const text = el.textContent ?? '';
      return text ? wrapInlineCode(text) : '';
    }
    case 'a': {
      const href = el.getAttribute('href') ?? '';
      const text = serializeInlineChildren(el).trim() || href;
      return href ? `[${text}](${href})` : text;
    }
    case 'img': {
      const src = el.getAttribute('src') ?? '';
      const alt = el.getAttribute('alt') ?? '';
      return src ? `![${alt}](${src})` : '';
    }
    case 'input':
      return '';
    default:
      return serializeInlineChildren(el);
  }
}

function serializeList(listEl: Element, ordered: boolean, depth: number): string {
  const indent = '  '.repeat(depth);
  const startAttr = ordered ? Number(listEl.getAttribute('start') || '1') : 1;
  let index = Number.isFinite(startAttr) ? startAttr : 1;
  let out = '';

  for (const child of Array.from(listEl.children)) {
    if (child.tagName.toLowerCase() !== 'li') continue;

    const checkbox = child.querySelector(':scope > input[type="checkbox"]') as HTMLInputElement | null;
    const prefix = ordered
      ? `${index++}. `
      : checkbox
        ? `- [${checkbox.checked ? 'x' : ' '}] `
        : '- ';

    let inlineParts = '';
    let nestedParts = '';

    for (const liChild of Array.from(child.childNodes)) {
      if (liChild.nodeType === Node.ELEMENT_NODE) {
        const liEl = liChild as Element;
        const liTag = liEl.tagName.toLowerCase();
        if (liTag === 'ul') {
          nestedParts += serializeList(liEl, false, depth + 1);
          continue;
        }
        if (liTag === 'ol') {
          nestedParts += serializeList(liEl, true, depth + 1);
          continue;
        }
        if (liTag === 'p') {
          const pText = serializeInlineChildren(liEl).trim();
          if (pText) inlineParts += (inlineParts ? '\n' + indent + '  ' : '') + pText;
          continue;
        }
      }
      inlineParts += serializeInlineNode(liChild);
    }

    const cleanedInline = inlineParts.replace(/^\s+|\s+$/g, '');
    out += `${indent}${prefix}${cleanedInline}\n`;
    if (nestedParts) out += nestedParts;
  }

  return depth === 0 ? `${out}\n` : out;
}

function serializeBlockChildren(node: Node, listDepth = 0): string {
  let out = '';
  for (const child of Array.from(node.childNodes)) {
    out += serializeBlockNode(child, listDepth);
  }
  return out;
}

function serializeBlockNode(node: Node, listDepth = 0): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = escapeMarkdownText(node.textContent ?? '');
    return text.trim() ? text : '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as Element;
  if (el.matches(SKIP_SELECTOR)) return '';

  if (el.classList.contains('prose-code-block')) {
    const lang = extractCodeBlockLanguage(el);
    const code = (el.querySelector('pre code')?.textContent ?? el.querySelector('pre')?.textContent ?? '').replace(/\n$/, '');
    return `\`\`\`${lang}\n${code}\n\`\`\`\n\n`;
  }

  if (el.classList.contains('katex-display') || el.classList.contains('katex-block-surface')) {
    const tex = el.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
    if (tex) return `$$\n${tex}\n$$\n\n`;
  }

  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = Number(tag[1]);
      const text = serializeInlineChildren(el).replace(/\s+/g, ' ').trim();
      return text ? `${'#'.repeat(level)} ${text}\n\n` : '';
    }
    case 'p': {
      const text = serializeInlineChildren(el).trim();
      return text ? `${text}\n\n` : '';
    }
    case 'pre': {
      const lang = extractCodeBlockLanguage(el);
      const code = (el.querySelector('code')?.textContent ?? el.textContent ?? '').replace(/\n$/, '');
      return `\`\`\`${lang}\n${code}\n\`\`\`\n\n`;
    }
    case 'blockquote': {
      const inner = serializeBlockChildren(el, listDepth).trim();
      if (!inner) return '';
      const quoted = inner
        .split('\n')
        .map((line) => (line.trim() ? `> ${line}` : '>'))
        .join('\n');
      return `${quoted}\n\n`;
    }
    case 'ul':
      return serializeList(el, false, listDepth);
    case 'ol':
      return serializeList(el, true, listDepth);
    case 'li': {
      const text = serializeInlineChildren(el).trim();
      return text ? `- ${text}\n` : '';
    }
    case 'table':
      return serializeTableToMarkdown(el);
    case 'hr':
      return '---\n\n';
    case 'img': {
      const src = el.getAttribute('src') ?? '';
      const alt = el.getAttribute('alt') ?? '';
      return src ? `![${alt}](${src})\n\n` : '';
    }
    case 'br':
      return '\n';
    default: {
      // If container holds only inline nodes, serialize as inline; otherwise walk blocks.
      const hasBlockChild = Array.from(el.children).some((c) =>
        /^(h[1-6]|p|div|ul|ol|li|pre|blockquote|table|hr|section|article)$/i.test(c.tagName),
      );
      if (hasBlockChild) {
        return serializeBlockChildren(el, listDepth);
      }
      const text = serializeInlineChildren(el).trim();
      return text ? `${text}\n\n` : '';
    }
  }
}

/**
 * Converts a DOM node or DocumentFragment into clean Markdown.
 */
export function domToMarkdown(root: Node): string {
  return serializeBlockChildren(root)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const CLEAN_STYLES: Record<string, string> = {
  h1: 'color:#111827;font-size:26px;font-weight:700;line-height:1.25;margin:18px 0 10px;',
  h2: 'color:#111827;font-size:21px;font-weight:600;line-height:1.3;margin:16px 0 8px;',
  h3: 'color:#111827;font-size:17px;font-weight:600;line-height:1.35;margin:14px 0 6px;',
  h4: 'color:#111827;font-size:15px;font-weight:600;line-height:1.4;margin:12px 0 6px;',
  h5: 'color:#111827;font-size:14px;font-weight:600;line-height:1.4;margin:10px 0 4px;',
  h6: 'color:#4b5563;font-size:13px;font-weight:600;line-height:1.4;margin:10px 0 4px;',
  p: 'color:#111827;font-size:14.5px;line-height:1.65;margin:0 0 12px;',
  ul: 'color:#111827;margin:0 0 12px;padding-left:24px;list-style-type:disc;',
  ol: 'color:#111827;margin:0 0 12px;padding-left:24px;list-style-type:decimal;',
  li: 'color:#111827;font-size:14.5px;line-height:1.6;margin-bottom:4px;',
  a: 'color:#1d4ed8;text-decoration:underline;',
  blockquote:
    'border-left:3px solid #d1d5db;margin:12px 0;padding:4px 0 4px 14px;color:#374151;font-style:italic;',
  pre: 'background-color:#f3f4f6;border:1px solid #e5e7eb;border-radius:6px;padding:12px 14px;font-family:monospace;font-size:13px;line-height:1.5;color:#111827;white-space:pre-wrap;margin:12px 0;',
  table: 'border-collapse:collapse;width:100%;margin:12px 0;',
  th: 'border:1px solid #d1d5db;background-color:#f3f4f6;color:#111827;font-weight:600;padding:8px 10px;text-align:left;',
  td: 'border:1px solid #d1d5db;color:#111827;padding:8px 10px;text-align:left;',
  hr: 'border:none;border-top:1px solid #e5e7eb;margin:16px 0;',
};

function sanitizeElementForPaste(root: HTMLElement): void {
  root.querySelectorAll(SKIP_SELECTOR).forEach((el) => el.remove());

  // Normalize custom code block wrappers into plain <pre><code> blocks.
  root.querySelectorAll('.prose-code-block').forEach((wrapper) => {
    const pre = wrapper.querySelector('pre');
    if (!pre) return;
    const codeText = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
    const cleanPre = document.createElement('pre');
    const cleanCode = document.createElement('code');
    cleanCode.textContent = codeText;
    cleanPre.appendChild(cleanCode);
    cleanPre.setAttribute('style', CLEAN_STYLES.pre);
    wrapper.replaceWith(cleanPre);
  });

  // Wrap bare <li> elements if a partial selection excluded the parent list.
  const directLis = Array.from(root.children).filter((c) => c.tagName.toLowerCase() === 'li');
  if (directLis.length > 0) {
    const ul = document.createElement('ul');
    directLis[0].before(ul);
    for (const li of directLis) ul.appendChild(li);
  }

  root.querySelectorAll('*').forEach((node) => {
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    el.removeAttribute('class');
    el.removeAttribute('style');
    el.removeAttribute('data-source-line');
    el.removeAttribute('data-source-end-line');

    if (tag === 'code' && !el.closest('pre')) {
      el.setAttribute(
        'style',
        'background-color:#f3f4f6;color:#111827;padding:2px 5px;border-radius:4px;font-family:monospace;font-size:0.9em;',
      );
      return;
    }

    if (CLEAN_STYLES[tag]) {
      el.setAttribute('style', CLEAN_STYLES[tag]);
    }
  });
}

/**
 * Converts a DOM node or DocumentFragment into clean, light-mode semantic HTML
 * that pastes cleanly into Google Docs, Word, and rich-text editors.
 */
export function domToCleanHtml(root: Node): string {
  const container = document.createElement('div');
  container.appendChild(root.cloneNode(true));
  sanitizeElementForPaste(container);
  return container.innerHTML;
}

/**
 * Intercepts native copy events inside a content container and writes both
 * clean Markdown (`text/plain`) and Google-Docs-compatible HTML (`text/html`).
 */
export function handleNotionCopy(event: ClipboardEvent<HTMLElement>): void {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  if (!event.currentTarget.contains(range.commonAncestorContainer)) return;

  // If copying a snippet purely inside a code block, keep default plain-text copy.
  const commonEl =
    range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
      ? (range.commonAncestorContainer as Element)
      : range.commonAncestorContainer.parentElement;
  if (commonEl?.closest('pre') && !range.cloneContents().querySelector('pre')) {
    return;
  }

  const fragment = range.cloneContents();
  const markdown = domToMarkdown(fragment);
  const html = domToCleanHtml(fragment);

  if (!markdown && !html) return;

  event.clipboardData.setData('text/plain', markdown || selection.toString());
  if (html) {
    event.clipboardData.setData('text/html', html);
  }
  event.preventDefault();
}

/**
 * Copies both Markdown (`text/plain`) and clean Google-Docs HTML (`text/html`)
 * to the clipboard, falling back to plain-text copy if ClipboardItem is unavailable.
 */
export async function copyRichMarkdown(
  markdown: string,
  container?: HTMLElement | null,
): Promise<void> {
  const html = container ? domToCleanHtml(container) : '';

  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write && html) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([markdown], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' }),
        }),
      ]);
      return;
    } catch {
      // Fall through to plain-text copy.
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(markdown);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = markdown;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}
