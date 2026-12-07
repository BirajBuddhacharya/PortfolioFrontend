'use client';

/**
 * Sanitizes a post slug or title into a safe `.pdf` filename.
 */
export function buildPdfFilename(slug?: string, title?: string): string {
  const base = (slug || title || 'shared-post')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${base || 'shared-post'}.pdf`;
}

/**
 * Exports a DOM element as a selectable-text PDF via the browser's native
 * print-to-PDF pipeline with light-document styling and clean page breaks.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  const previousTitle = document.title;
  const pdfTitle = filename.replace(/\.pdf$/i, '') || 'shared-post';

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    element.classList.remove('pdf-light-document');
    document.title = previousTitle;
    window.removeEventListener('afterprint', cleanup);
  };

  element.classList.add('pdf-light-document');
  document.title = pdfTitle;
  window.addEventListener('afterprint', cleanup);

  // Wait two animation frames so light-document styles settle before printing.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

  try {
    window.print();
  } finally {
    cleanup();
  }
}
