import {
  CropPoint,
  CropQuad,
  DocumentEditState,
  EditorAdjustments,
  EditorFilterId,
  PageNumberStyle,
} from '../types/scanner';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function clampQuadPoint(pt: CropPoint): CropPoint {
  return { x: clamp(pt.x, 0.02, 0.98), y: clamp(pt.y, 0.02, 0.98) };
}

export function getFullCropQuad(): CropQuad {
  return {
    tl: { x: 0.0, y: 0.0 },
    tr: { x: 1.0, y: 0.0 },
    br: { x: 1.0, y: 1.0 },
    bl: { x: 0.0, y: 1.0 },
  };
}

export function getAutoCropQuad(): CropQuad {
  return {
    tl: { x: 0.08, y: 0.07 },
    tr: { x: 0.92, y: 0.07 },
    br: { x: 0.92, y: 0.93 },
    bl: { x: 0.08, y: 0.93 },
  };
}

export function getEditorFilterCss(
  filterId: EditorFilterId,
  intensity = 100,
  adjustments?: Partial<EditorAdjustments>,
  colorEffect: DocumentEditState['colorEffect'] = 'none'
): string {
  const k = clamp(intensity, 0, 100) / 100;

  let b = 1;
  let c = 1;
  let s = 1;
  let g = 0;
  let sepia = 0;
  let hue = 0;
  let invert = 0;

  switch (filterId) {
    case 'carbon_black':
      g = 1 * k;
      c = 1 + 0.95 * k;
      b = 1 - 0.08 * k;
      break;
    case 'ocv_black':
      g = 1 * k;
      c = 1 + 1.35 * k;
      b = 1 + 0.06 * k;
      break;
    case 'gray':
      g = 1 * k;
      c = 1 + 0.15 * k;
      break;
    case 'color_pop':
      s = 1 + 0.65 * k;
      c = 1 + 0.25 * k;
      b = 1 + 0.05 * k;
      break;
    case 'soft_tone':
      s = 1 - 0.18 * k;
      b = 1 + 0.09 * k;
      c = 1 - 0.08 * k;
      sepia = 0.14 * k;
      break;
    case 'ocv_color':
      c = 1 + 0.35 * k;
      s = 1 + 0.28 * k;
      b = 1 + 0.08 * k;
      break;
    case 'sharp_black':
      g = 1 * k;
      c = 1 + 1.7 * k;
      b = 1 + 0.12 * k;
      break;
    case 'bw':
      g = 1 * k;
      c = 1 + 2.2 * k;
      b = 1 + 0.16 * k;
      break;
    case 'original':
    default:
      break;
  }

  if (adjustments) {
    b *= 1 + (adjustments.brightness || 0) / 100;
    b *= 1 + (adjustments.exposure || 0) / 130;
    c *= 1 + (adjustments.contrast || 0) / 100;
    s *= 1 + (adjustments.saturation || 0) / 100;
  }

  if (colorEffect === 'sepia') sepia = Math.max(sepia, 0.75);
  if (colorEffect === 'cool') hue = 190;
  if (colorEffect === 'warm') {
    sepia = Math.max(sepia, 0.3);
    s *= 1.15;
  }
  if (colorEffect === 'invert') invert = 1;
  if (colorEffect === 'vivid') {
    s *= 1.45;
    c *= 1.2;
  }

  const parts: string[] = [];
  if (Math.abs(b - 1) > 0.005) parts.push(`brightness(${b.toFixed(2)})`);
  if (Math.abs(c - 1) > 0.005) parts.push(`contrast(${c.toFixed(2)})`);
  if (Math.abs(s - 1) > 0.005) parts.push(`saturate(${Math.max(0, s).toFixed(2)})`);
  if (g > 0.005) parts.push(`grayscale(${g.toFixed(2)})`);
  if (sepia > 0.005) parts.push(`sepia(${sepia.toFixed(2)})`);
  if (hue !== 0) parts.push(`hue-rotate(${hue}deg)`);
  if (invert > 0) parts.push(`invert(${invert})`);

  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function toRoman(num: number): string {
  const n = Math.max(1, Math.min(3999, Math.floor(num)));
  const vals = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const syms = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
  let rem = n;
  let out = '';
  for (let i = 0; i < vals.length; i++) {
    while (rem >= vals[i]) {
      out += syms[i];
      rem -= vals[i];
    }
  }
  return out;
}

export function formatPageNumber(
  format: string,
  current: number,
  total: number,
  style: PageNumberStyle = 'numeric'
): string {
  const cStr =
    style === 'roman_upper'
      ? toRoman(current)
      : style === 'roman_lower'
      ? toRoman(current).toLowerCase()
      : String(current);
  const tStr =
    style === 'roman_upper'
      ? toRoman(total)
      : style === 'roman_lower'
      ? toRoman(total).toLowerCase()
      : String(total);
  return (format || 'Page {current_page} of {total_count}')
    .replaceAll('{current_page}', cStr)
    .replaceAll('{total_count}', tStr);
}

export function estimateFileSizeKB(
  baseKB: number,
  compressionLevel: number, // 0 = Low size (heavy compress), 100 = High quality
  highCompression: boolean
): number {
  const k = clamp(compressionLevel, 0, 100) / 100;
  const qualityFactor = 0.22 + k * 0.92;
  const extra = highCompression ? 0.62 : 1;
  return Math.max(8, Number((baseKB * qualityFactor * extra).toFixed(2)));
}

export function formatSizeLabelFromKB(kb: number): string {
  if (kb >= 1024) return `${(kb / 1024).toFixed(2)} MB`;
  return `${kb.toFixed(2)} KB`;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image: ${src}`));
    img.src = src;
  });
}

export async function cropQuadToDataUrl(
  imageSrc: string,
  quad: CropQuad,
  rotationDeg: number
): Promise<string> {
  const img = await loadImg(imageSrc);

  // First apply base 90° step rotation to an intermediate canvas
  const normRot = ((rotationDeg % 360) + 360) % 360;
  const swap = normRot === 90 || normRot === 270;
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = swap ? img.naturalHeight : img.naturalWidth;
  baseCanvas.height = swap ? img.naturalWidth : img.naturalHeight;
  const bCtx = baseCanvas.getContext('2d');
  if (!bCtx) return imageSrc;

  bCtx.fillStyle = '#FFFFFF';
  bCtx.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
  bCtx.translate(baseCanvas.width / 2, baseCanvas.height / 2);
  bCtx.rotate((normRot * Math.PI) / 180);
  bCtx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);

  // Compute bounding rectangle from the 4-corner quad
  const xs = [quad.tl.x, quad.tr.x, quad.br.x, quad.bl.x];
  const ys = [quad.tl.y, quad.tr.y, quad.br.y, quad.bl.y];
  const minX = clamp(Math.min(...xs), 0, 0.96);
  const maxX = clamp(Math.max(...xs), minX + 0.04, 1);
  const minY = clamp(Math.min(...ys), 0, 0.96);
  const maxY = clamp(Math.max(...ys), minY + 0.04, 1);

  const sx = minX * baseCanvas.width;
  const sy = minY * baseCanvas.height;
  const sw = Math.max(20, (maxX - minX) * baseCanvas.width);
  const sh = Math.max(20, (maxY - minY) * baseCanvas.height);

  // Output capped nicely to 1600px max dimension for snappy mobile performance
  const scale = Math.min(1, 1600 / Math.max(sw, sh));
  const outCanvas = document.createElement('canvas');
  outCanvas.width = Math.max(1, Math.round(sw * scale));
  outCanvas.height = Math.max(1, Math.round(sh * scale));
  const oCtx = outCanvas.getContext('2d');
  if (!oCtx) return imageSrc;

  oCtx.fillStyle = '#FFFFFF';
  oCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
  oCtx.drawImage(baseCanvas, sx, sy, sw, sh, 0, 0, outCanvas.width, outCanvas.height);

  return outCanvas.toDataURL('image/jpeg', 0.92);
}

export async function renderEditedPageToCanvas(
  imageSrc: string,
  editState: DocumentEditState | undefined,
  rotation = 0,
  targetMaxDim = 1400
): Promise<HTMLCanvasElement> {
  const img = await loadImg(imageSrc);
  const normRot = ((rotation % 360) + 360) % 360;
  const swap = normRot === 90 || normRot === 270;
  const rawW = swap ? img.naturalHeight : img.naturalWidth;
  const rawH = swap ? img.naturalWidth : img.naturalHeight;
  const scale = Math.min(1, targetMaxDim / Math.max(rawW, rawH));

  const cw = Math.max(1, Math.round(rawW * scale));
  const ch = Math.max(1, Math.round(rawH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, cw, ch);

  const fineAngle = editState?.fineAngle ?? 0;
  const flipH = editState?.flipH ? -1 : 1;
  const flipV = editState?.flipV ? -1 : 1;
  const cssFilter = editState
    ? getEditorFilterCss(
        editState.filterId,
        editState.filterIntensity,
        editState.adjustments,
        editState.colorEffect
      )
    : 'none';

  // 1. Base image layer with filter, adjustments, rotation, fine angle, flips
  ctx.save();
  if (cssFilter !== 'none') ctx.filter = cssFilter;
  ctx.translate(cw / 2, ch / 2);
  ctx.rotate(((normRot + fineAngle) * Math.PI) / 180);
  ctx.scale(flipH, flipV);
  const drawW = swap ? ch : cw;
  const drawH = swap ? cw : ch;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  if (!editState) return canvas;

  // Overlay effects (vignette, border, grid)
  if (editState.overlayEffect === 'vignette') {
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  } else if (editState.overlayEffect === 'border') {
    ctx.strokeStyle = '#1E1E1E';
    ctx.lineWidth = Math.max(6, Math.round(cw * 0.015));
    ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, cw - ctx.lineWidth, ch - ctx.lineWidth);
  } else if (editState.overlayEffect === 'grid') {
    ctx.save();
    ctx.strokeStyle = 'rgba(33,150,243,0.18)';
    ctx.lineWidth = 1;
    const step = Math.max(24, Math.round(cw / 16));
    for (let x = step; x < cw; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
    for (let y = step; y < ch; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Strokes (eraser, brush, highlight, doodle)
  for (const stroke of editState.strokes) {
    if (stroke.points.length < 1) continue;
    ctx.save();
    ctx.globalAlpha = stroke.opacity;
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#FFFFFF' : stroke.color;
    ctx.lineWidth = Math.max(2, (stroke.size / 1000) * cw);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stroke.tool === 'highlight') {
      ctx.globalCompositeOperation = 'multiply';
    }
    ctx.beginPath();
    stroke.points.forEach((p, idx) => {
      const px = p.x * cw;
      const py = p.y * ch;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    if (stroke.points.length === 1) {
      ctx.lineTo(stroke.points[0].x * cw + 0.5, stroke.points[0].y * ch + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 3. Image / Copy overlays
  for (const ov of editState.images) {
    try {
      const oImg = await loadImg(ov.dataUrl);
      const iw = ov.width * cw;
      const ih = iw * (ov.heightRatio || oImg.naturalHeight / Math.max(1, oImg.naturalWidth));
      ctx.save();
      ctx.globalAlpha = ov.opacity;
      ctx.globalCompositeOperation = ov.blendMode || 'source-over';
      ctx.translate(ov.x * cw, ov.y * ch);
      ctx.rotate((ov.rotation * Math.PI) / 180);
      ctx.scale(ov.flipH ? -1 : 1, ov.flipV ? -1 : 1);
      ctx.drawImage(oImg, -iw / 2, -ih / 2, iw, ih);
      if (ov.tintColor && ov.tintColor !== 'none') {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = ov.tintColor;
        ctx.fillRect(-iw / 2, -ih / 2, iw, ih);
      }
      ctx.restore();
    } catch {
      // Skip broken overlay cleanly
    }
  }

  // 4. Shapes
  for (const sh of editState.shapes) {
    const sx = sh.x * cw;
    const sy = sh.y * ch;
    const sz = sh.size * cw;
    ctx.save();
    ctx.globalAlpha = sh.opacity;
    ctx.strokeStyle = sh.color;
    ctx.fillStyle = sh.color;
    ctx.lineWidth = Math.max(2, (sh.strokeWidth / 1000) * cw);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (sh.kind === 'rect') {
      ctx.strokeRect(sx - sz / 2, sy - sz * 0.36, sz, sz * 0.72);
    } else if (sh.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(sx, sy, sz / 2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (sh.kind === 'line') {
      ctx.beginPath();
      ctx.moveTo(sx - sz / 2, sy);
      ctx.lineTo(sx + sz / 2, sy);
      ctx.stroke();
    } else if (sh.kind === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(sx - sz / 2, sy);
      ctx.lineTo(sx + sz / 2, sy);
      ctx.lineTo(sx + sz * 0.28, sy - sz * 0.22);
      ctx.moveTo(sx + sz / 2, sy);
      ctx.lineTo(sx + sz * 0.28, sy + sz * 0.22);
      ctx.stroke();
    } else if (sh.kind === 'check') {
      ctx.beginPath();
      ctx.moveTo(sx - sz * 0.32, sy);
      ctx.lineTo(sx - sz * 0.08, sy + sz * 0.26);
      ctx.lineTo(sx + sz * 0.34, sy - sz * 0.26);
      ctx.stroke();
    } else if (sh.kind === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? sz * 0.45 : sz * 0.2;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = sx + Math.cos(a) * rad;
        const py = sy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Watermark
  if (editState.watermark.enabled && editState.watermark.text.trim()) {
    const wm = editState.watermark;
    const fs = Math.max(12, (wm.size / 1000) * cw);
    ctx.save();
    ctx.globalAlpha = wm.opacity;
    ctx.fillStyle = wm.color;
    ctx.font = `700 ${fs}px "DM Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (wm.repeat) {
      const gapX = Math.max(fs * 4.5, cw * 0.42);
      const gapY = Math.max(fs * 3.0, ch * 0.22);
      for (let y = -ch * 0.2; y < ch * 1.2; y += gapY) {
        for (let x = -cw * 0.2; x < cw * 1.2; x += gapX) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((wm.angle * Math.PI) / 180);
          ctx.fillText(wm.text, 0, 0);
          ctx.restore();
        }
      }
    } else {
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((wm.angle * Math.PI) / 180);
      ctx.fillText(wm.text, 0, 0);
    }
    ctx.restore();
  }

  // 6. Signature overlays
  for (const sig of editState.signatures) {
    try {
      const sImg = await loadImg(sig.dataUrl);
      const sw = sig.width * cw;
      const sh = sw * (sImg.naturalHeight / Math.max(1, sImg.naturalWidth));
      ctx.save();
      ctx.globalAlpha = sig.opacity;
      ctx.translate(sig.x * cw, sig.y * ch);
      ctx.rotate((sig.rotation * Math.PI) / 180);
      ctx.drawImage(sImg, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
    } catch {
      // Skip invalid signature
    }
  }

  // 7. Text overlays
  for (const tx of editState.texts) {
    const fs = Math.max(10, (tx.fontSize / 1000) * cw);
    ctx.save();
    ctx.globalAlpha = tx.opacity;
    ctx.translate(tx.x * cw, tx.y * ch);
    ctx.rotate((tx.rotation * Math.PI) / 180);
    ctx.scale(tx.flipH ? -1 : 1, tx.flipV ? -1 : 1);
    ctx.font = `700 ${fs}px ${tx.fontFamily || '"DM Sans", sans-serif'}`;
    ctx.textBaseline = 'middle';
    const lines = tx.text.split('\n');
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width + tx.letterSpacing * l.length), fs * 2);
    const padX = fs * 0.45;
    const padY = fs * 0.28;
    const lineH = fs * 1.25;
    const boxW = maxLineW + padX * 2;
    const boxH = lines.length * lineH + padY * 2;

    if (tx.bgColor && tx.bgColor !== 'transparent') {
      ctx.fillStyle = tx.bgColor;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }
    if (tx.texture === 'stripe') {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let x = -boxW / 2; x < boxW / 2; x += 8) {
        ctx.fillRect(x, -boxH / 2, 2, boxH);
      }
    } else if (tx.texture === 'paper') {
      ctx.fillStyle = 'rgba(255,248,220,0.22)';
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    }

    if (tx.shadow) {
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
    }

    ctx.fillStyle = tx.color;
    ctx.textAlign = tx.align;
    lines.forEach((line, idx) => {
      const ly = -boxH / 2 + padY + lineH * (idx + 0.5);
      const lx =
        tx.align === 'left'
          ? -boxW / 2 + padX
          : tx.align === 'right'
          ? boxW / 2 - padX
          : 0;
      ctx.fillText(line, lx, ly);
    });
    ctx.restore();
  }

  // 8. Stickers
  for (const st of editState.stickers) {
    const fs = Math.max(16, (st.size / 1000) * cw);
    ctx.save();
    ctx.translate(st.x * cw, st.y * ch);
    ctx.rotate((st.rotation * Math.PI) / 180);
    ctx.font = `${fs}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.emoji, 0, 0);
    ctx.restore();
  }

  return canvas;
}

export async function renderEditedPageToDataUrl(
  imageSrc: string,
  editState: DocumentEditState | undefined,
  rotation = 0,
  jpegQuality = 0.88,
  targetMaxDim = 1400
): Promise<{ dataUrl: string; width: number; height: number; approxKB: number }> {
  const canvas = await renderEditedPageToCanvas(imageSrc, editState, rotation, targetMaxDim);
  const dataUrl = canvas.toDataURL('image/jpeg', clamp(jpegQuality, 0.15, 0.96));
  const base64Len = dataUrl.length - (dataUrl.indexOf(',') + 1);
  const approxKB = Math.max(4, Number(((base64Len * 0.75) / 1024).toFixed(2)));
  return { dataUrl, width: canvas.width, height: canvas.height, approxKB };
}

export async function copyRegionFromImage(
  imageSrc: string,
  rect: { x: number; y: number; w: number; h: number }
): Promise<{ dataUrl: string; heightRatio: number }> {
  const img = await loadImg(imageSrc);
  const sx = clamp(rect.x, 0, 0.95) * img.naturalWidth;
  const sy = clamp(rect.y, 0, 0.95) * img.naturalHeight;
  const sw = Math.max(16, clamp(rect.w, 0.05, 1) * img.naturalWidth);
  const sh = Math.max(16, clamp(rect.h, 0.05, 1) * img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(sw);
  canvas.height = Math.round(sh);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  }
  return {
    dataUrl: canvas.toDataURL('image/png'),
    heightRatio: sh / Math.max(1, sw),
  };
}
