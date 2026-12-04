'use client';

const PDF_BG = '#FFFFFF';
const PDF_BG_RGB: [number, number, number] = [255, 255, 255];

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
 * Renders a DOM element to a multi-page A4 PDF and triggers a browser download.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import('html2canvas-pro'),
    import('jspdf'),
  ]);

  const canvas = await html2canvas(element, {
    backgroundColor: PDF_BG,
    scale: 2,
    useCORS: true,
    logging: false,
    onclone: (_doc, clonedEl) => {
      clonedEl.classList.add('pdf-light-document');
      clonedEl.style.background = PDF_BG;
      clonedEl.style.color = '#111827';
      clonedEl.style.padding = '32px';
      clonedEl.style.opacity = '1';
      clonedEl.style.transform = 'none';

      // Hide interactive UI controls and non-document sections (e.g. author card).
      clonedEl.querySelectorAll('button, [data-pdf-hide="true"]').forEach((el) => {
        (el as HTMLElement).style.display = 'none';
      });
    },
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 24;
  const contentWidth = pageWidth - margin * 2;
  const contentHeight = pageHeight - margin * 2;

  const pxPerPt = canvas.width / contentWidth;
  const pageCanvasHeight = Math.max(1, Math.floor(contentHeight * pxPerPt));

  const fillPageBackground = () => {
    pdf.setFillColor(...PDF_BG_RGB);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  fillPageBackground();

  const sliceCanvas = document.createElement('canvas');
  const sliceCtx = sliceCanvas.getContext('2d');
  if (!sliceCtx) {
    throw new Error('Could not acquire 2D canvas context for PDF export.');
  }

  let offsetY = 0;
  while (offsetY < canvas.height) {
    const sliceHeight = Math.min(pageCanvasHeight, canvas.height - offsetY);
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeight;

    sliceCtx.fillStyle = PDF_BG;
    sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
    sliceCtx.drawImage(
      canvas,
      0,
      offsetY,
      canvas.width,
      sliceHeight,
      0,
      0,
      canvas.width,
      sliceHeight,
    );

    const imgData = sliceCanvas.toDataURL('image/png');
    const renderedHeightPt = sliceHeight / pxPerPt;
    pdf.addImage(imgData, 'PNG', margin, margin, contentWidth, renderedHeightPt);

    offsetY += sliceHeight;
    if (offsetY < canvas.height) {
      pdf.addPage();
      fillPageBackground();
    }
  }

  pdf.save(filename);
}
