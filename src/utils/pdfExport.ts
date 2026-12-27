import { jsPDF } from 'jspdf';
import { DocItem, ScannerSettings } from '../types/scanner';
import {
  formatPageNumber,
  renderEditedPageToCanvas,
  renderEditedPageToDataUrl,
} from './editorCanvas';

export interface PdfExportOverrides {
  fileName?: string;
  jpegQuality?: number;
  targetMaxDim?: number;
  includeOcrText?: boolean;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#FFFFFF').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, 'F').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '_') || 'scan';
}

export async function exportDocumentsToPdf(
  docs: DocItem[],
  settings: ScannerSettings,
  fileNameOrOverrides?: string | PdfExportOverrides
): Promise<{ pageCount: number; fileName: string }> {
  const opts: PdfExportOverrides =
    typeof fileNameOrOverrides === 'string'
      ? { fileName: fileNameOrOverrides }
      : fileNameOrOverrides || {};

  const pagesToExport: Array<{
    src: string;
    doc: DocItem;
  }> = [];
  for (const doc of docs) {
    for (const pageSrc of doc.pages) {
      pagesToExport.push({ src: pageSrc, doc });
    }
  }

  if (pagesToExport.length === 0) {
    throw new Error('No pages selected to export.');
  }

  const pdf = new jsPDF({
    orientation: settings.pdfOrientation,
    unit: 'mm',
    format: settings.pdfPageSize,
    compress: true,
  });

  const hf = settings.headerFooter;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const [bgR, bgG, bgB] = hexToRgb(hf?.bgColor || '#FFFFFF');
  const isDarkBg = (bgR * 299 + bgG * 587 + bgB * 114) / 1000 < 128;

  // Convert pt-like margins (default 24) to clean mm bounds
  const marginPtToMm = (val: number) => Math.max(0, Math.min(28, val * 0.352778));
  const useCustomMargin = Boolean(hf?.pageMarginEnabled);
  const ml = useCustomMargin ? marginPtToMm(hf.margins.left) : Math.max(0, Math.min(24, settings.pdfMargins));
  const mr = useCustomMargin ? marginPtToMm(hf.margins.right) : Math.max(0, Math.min(24, settings.pdfMargins));
  const mt = useCustomMargin ? marginPtToMm(hf.margins.top) : Math.max(0, Math.min(24, settings.pdfMargins));
  const mb = useCustomMargin ? marginPtToMm(hf.margins.bottom) : Math.max(0, Math.min(24, settings.pdfMargins));

  const headerReserve = hf?.enabled && hf.headerText ? 6 : 0;
  const footerReserve = hf?.enabled && (hf.footerText || hf.showPageNumber) ? 7 : 0;

  const maxW = Math.max(20, pageWidth - ml - mr);
  const maxH = Math.max(20, pageHeight - mt - mb - headerReserve - footerReserve);

  const jpegQuality = opts.jpegQuality ?? 0.88;
  const targetMaxDim = opts.targetMaxDim ?? 1400;

  for (let i = 0; i < pagesToExport.length; i++) {
    if (i > 0) pdf.addPage();
    const { src, doc } = pagesToExport[i];

    // Fill PDF background color
    if (bgR !== 255 || bgG !== 255 || bgB !== 255) {
      pdf.setFillColor(bgR, bgG, bgB);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');
    }

    const rendered = await renderEditedPageToDataUrl(
      src,
      doc.editState,
      doc.rotation || 0,
      jpegQuality,
      targetMaxDim
    );

    const ratio = Math.min(maxW / rendered.width, maxH / rendered.height);
    const drawW = rendered.width * ratio;
    const drawH = rendered.height * ratio;
    const x = ml + (maxW - drawW) / 2;
    const y = mt + headerReserve + (maxH - drawH) / 2;

    pdf.addImage(rendered.dataUrl, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');

    // Invisible searchable OCR layer when requested
    if (opts.includeOcrText && doc.ocrText) {
      pdf.setFontSize(8);
      pdf.setTextColor(bgR, bgG, bgB);
      pdf.text(doc.ocrText.slice(0, 1200), ml + 1, mt + 4, {
        maxWidth: maxW - 2,
      });
    }

    // Header & Footer text + page number
    if (hf?.enabled) {
      const txtColor = isDarkBg ? 235 : 70;
      pdf.setTextColor(txtColor, txtColor, txtColor);
      pdf.setFontSize(Math.max(8, Math.min(20, hf.pageNumberTextSize * 0.72)));

      if (hf.headerText) {
        pdf.text(hf.headerText, pageWidth / 2, Math.max(5, mt), { align: 'center' });
      }
      if (hf.footerText) {
        pdf.text(hf.footerText, ml, Math.min(pageHeight - 3, pageHeight - mb + 2), {
          align: 'left',
        });
      }
      const allowNum = hf.showPageNumber && (i > 0 || hf.showOnFirstPage);
      if (allowNum) {
        const label = formatPageNumber(
          hf.pageNumberFormat,
          i + 1,
          pagesToExport.length,
          hf.numberingStyle
        );
        pdf.text(label, pageWidth - mr, Math.min(pageHeight - 3, pageHeight - mb + 2), {
          align: 'right',
        });
      }
    }
  }

  const finalName =
    sanitizeFileName(
      (
        opts.fileName ||
        (docs.length === 1
          ? docs[0].title
          : `DocScanner_Export_${new Date().toISOString().slice(0, 10)}`)
      ).replace(/\.pdf$/i, '')
    ) + '.pdf';

  pdf.save(finalName);
  return { pageCount: pagesToExport.length, fileName: finalName };
}

export async function downloadEditedImageAsJpg(
  doc: DocItem,
  opts?: {
    fileName?: string;
    jpegQuality?: number;
    targetMaxDim?: number;
    longImage?: boolean;
  }
): Promise<void> {
  if (!doc.pages.length) return;
  const baseName = sanitizeFileName((opts?.fileName || doc.title).replace(/\.(jpg|jpeg)$/i, ''));
  const quality = opts?.jpegQuality ?? 0.9;
  const maxDim = opts?.targetMaxDim ?? 1400;

  if (opts?.longImage && doc.pages.length > 1) {
    const canvases = await Promise.all(
      doc.pages.map((src) =>
        renderEditedPageToCanvas(src, doc.editState, doc.rotation || 0, Math.min(maxDim, 1100))
      )
    );
    const outW = Math.max(...canvases.map((c) => c.width));
    const totalH = canvases.reduce((sum, c) => sum + c.height, 0);
    const merged = document.createElement('canvas');
    merged.width = outW;
    merged.height = totalH;
    const ctx = merged.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outW, totalH);
      let y = 0;
      for (const c of canvases) {
        ctx.drawImage(c, (outW - c.width) / 2, y);
        y += c.height;
      }
    }
    const a = document.createElement('a');
    a.href = merged.toDataURL('image/jpeg', quality);
    a.download = `${baseName}_long.jpg`;
    a.click();
    return;
  }

  const res = await renderEditedPageToDataUrl(
    doc.pages[0],
    doc.editState,
    doc.rotation || 0,
    quality,
    maxDim
  );
  const a = document.createElement('a');
  a.href = res.dataUrl;
  a.download = `${baseName}.jpg`;
  a.click();
}

export function downloadImageAsJpg(doc: DocItem): void {
  void downloadEditedImageAsJpg(doc);
}
