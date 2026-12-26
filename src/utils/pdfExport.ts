import { jsPDF } from 'jspdf';
import { ColorFilter, DocItem, ScannerSettings } from '../types/scanner';
import { getFilterCss } from './scannerLogic';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

function loadImageWithFilter(
  src: string,
  filter: ColorFilter,
  rotation: number
): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const swap = rotation % 180 !== 0;
      const w = swap ? img.naturalHeight : img.naturalWidth;
      const h = swap ? img.naturalWidth : img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, w);
      canvas.height = Math.max(1, h);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const cssFilter = getFilterCss(filter);
      if (cssFilter !== 'none') {
        ctx.filter = cssFilter;
      }
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      resolve({ dataUrl, width: canvas.width, height: canvas.height });
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export async function exportDocumentsToPdf(
  docs: DocItem[],
  settings: ScannerSettings,
  fileName?: string
): Promise<{ pageCount: number; fileName: string }> {
  const pagesToExport: Array<{ src: string; filter: ColorFilter; rotation: number; title: string }> = [];
  for (const doc of docs) {
    for (const pageSrc of doc.pages) {
      pagesToExport.push({
        src: pageSrc,
        filter: doc.filter || 'original',
        rotation: doc.rotation || 0,
        title: doc.title,
      });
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

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = Math.max(0, Math.min(24, settings.pdfMargins));
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2;

  for (let i = 0; i < pagesToExport.length; i++) {
    if (i > 0) pdf.addPage();
    const item = pagesToExport[i];
    const loaded = await loadImageWithFilter(item.src, item.filter, item.rotation);
    const ratio = Math.min(maxW / loaded.width, maxH / loaded.height);
    const drawW = loaded.width * ratio;
    const drawH = loaded.height * ratio;
    const x = (pageWidth - drawW) / 2;
    const y = (pageHeight - drawH) / 2;

    pdf.addImage(loaded.dataUrl, 'JPEG', x, y, drawW, drawH, undefined, 'FAST');
  }

  const finalName = (
    fileName ||
    (docs.length === 1
      ? docs[0].title.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '_')
      : `DocScanner_Export_${new Date().toISOString().slice(0, 10)}`)
  ).replace(/\.pdf$/i, '') + '.pdf';

  pdf.save(finalName);
  return { pageCount: pagesToExport.length, fileName: finalName };
}

export function downloadImageAsJpg(doc: DocItem): void {
  const src = doc.pages[0];
  if (!src) return;
  const a = document.createElement('a');
  a.href = src;
  a.download = `${doc.title.replace(/[^a-z0-9-_ ]/gi, '').trim().replace(/\s+/g, '_') || 'scan'}.jpg`;
  a.click();
}
