import { jsPDF } from 'jspdf';
import { loadImageElement } from './imageUtils';
import { drawPaperTemplateOnCanvas, getPageDimensions } from './paperTemplates';
import type {
  NotePage,
  PageLayoutMeta,
  PaperStyle,
  Stroke,
  StudyNote,
} from '../types/study';

const EXPORT_SCALE = 2; // Crisp 2x rasterization

export function drawStrokeScaled(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  scale: number,
  useMultiply = false
) {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  ctx.save();
  ctx.globalAlpha = stroke.opacity;
  if (useMultiply) {
    ctx.globalCompositeOperation = 'multiply';
  }
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineCap = stroke.highlightStyle === 'vector' ? 'butt' : 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'highlighter' && stroke.highlightStyle === 'block' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    const rx = Math.min(start.x, end.x) * scale;
    const ry = Math.min(start.y, end.y) * scale;
    const rw = Math.max(24 * scale, Math.abs(end.x - start.x) * scale);
    const rh = Math.max(Math.max(18, stroke.width) * scale, Math.abs(end.y - start.y) * scale);
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
    return;
  }

  if (stroke.tool === 'highlighter' && stroke.highlightStyle === 'vector' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.lineWidth = Math.max(4, stroke.width) * scale;
    ctx.beginPath();
    ctx.moveTo(start.x * scale, start.y * scale);
    ctx.lineTo(end.x * scale, end.y * scale);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'shape-rect' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.lineWidth = stroke.width * scale;
    ctx.strokeRect(
      start.x * scale,
      start.y * scale,
      (end.x - start.x) * scale,
      (end.y - start.y) * scale
    );
    ctx.restore();
    return;
  }

  if (stroke.tool === 'shape-circle' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    const rx = (Math.abs(end.x - start.x) / 2) * scale;
    const ry = (Math.abs(end.y - start.y) / 2) * scale;
    const cx = ((start.x + end.x) / 2) * scale;
    const cy = ((start.y + end.y) / 2) * scale;
    ctx.lineWidth = stroke.width * scale;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'shape-arrow' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.lineWidth = stroke.width * scale;
    ctx.beginPath();
    ctx.moveTo(start.x * scale, start.y * scale);
    ctx.lineTo(end.x * scale, end.y * scale);
    ctx.stroke();

    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = Math.max(10, stroke.width * 3.5) * scale;
    ctx.beginPath();
    ctx.moveTo(end.x * scale, end.y * scale);
    ctx.lineTo(
      end.x * scale - headLen * Math.cos(angle - Math.PI / 6),
      end.y * scale - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      end.x * scale - headLen * Math.cos(angle + Math.PI / 6),
      end.y * scale - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(
      pts[0].x * scale,
      pts[0].y * scale,
      ((stroke.width * (0.6 + pts[0].p * 0.8)) / 2) * scale,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'highlighter') {
    ctx.lineWidth = Math.max(4, stroke.width) * scale;
    ctx.beginPath();
    ctx.moveTo(pts[0].x * scale, pts[0].y * scale);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x * scale, pts[1].y * scale);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = ((pts[i].x + pts[i + 1].x) / 2) * scale;
        const midY = ((pts[i].y + pts[i + 1].y) / 2) * scale;
        ctx.quadraticCurveTo(pts[i].x * scale, pts[i].y * scale, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x * scale, last.y * scale);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const nib = stroke.penNib || 'pen';
  const strokeOpacity = nib === 'pencil' ? stroke.opacity * 0.8 : stroke.opacity;
  ctx.globalAlpha = strokeOpacity;

  const pressureWidth = (p: number) => {
    if (nib === 'brush') return Math.max(0.9, stroke.width * (0.24 + p * 1.65)) * scale;
    if (nib === 'pencil') return Math.max(0.8, stroke.width * (0.68 + p * 0.44)) * scale;
    return Math.max(1, stroke.width * (0.72 + p * 0.56)) * scale;
  };

  if (pts.length === 2) {
    const avgP = (pts[0].p + pts[1].p) / 2;
    ctx.lineWidth = pressureWidth(avgP);
    ctx.beginPath();
    ctx.moveTo(pts[0].x * scale, pts[0].y * scale);
    ctx.lineTo(pts[1].x * scale, pts[1].y * scale);
    ctx.stroke();
    ctx.restore();
    return;
  }

  let prevMidX = pts[0].x * scale;
  let prevMidY = pts[0].y * scale;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const nextMidX = (i < pts.length - 1 ? (curr.x + pts[i + 1].x) / 2 : curr.x) * scale;
    const nextMidY = (i < pts.length - 1 ? (curr.y + pts[i + 1].y) / 2 : curr.y) * scale;
    const avgP = (prev.p + curr.p) / 2;
    const lw = pressureWidth(avgP);

    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(prevMidX, prevMidY);
    ctx.quadraticCurveTo(curr.x * scale, curr.y * scale, nextMidX, nextMidY);
    ctx.stroke();

    if (nib === 'pencil') {
      ctx.save();
      ctx.globalAlpha = strokeOpacity * 0.32;
      ctx.lineWidth = Math.max(0.6 * scale, lw * 0.55);
      ctx.beginPath();
      ctx.moveTo(prevMidX + 0.65 * scale, prevMidY - 0.55 * scale);
      ctx.quadraticCurveTo(
        curr.x * scale + 0.65 * scale,
        curr.y * scale - 0.55 * scale,
        nextMidX + 0.65 * scale,
        nextMidY - 0.55 * scale
      );
      ctx.stroke();
      ctx.restore();
    }

    prevMidX = nextMidX;
    prevMidY = nextMidY;
  }
  ctx.restore();
}

export async function renderPageToCanvas(
  page: NotePage,
  paperStyle: PaperStyle,
  paperSpacing?: number,
  noteLayout?: PageLayoutMeta
): Promise<HTMLCanvasElement> {
  const dims = getPageDimensions(
    page.pageSize || noteLayout?.pageSize || 'a4',
    page.pageOrientation || noteLayout?.pageOrientation || 'portrait',
    page.customWidth ?? noteLayout?.customWidth,
    page.customHeight ?? noteLayout?.customHeight
  );
  const width = dims.width * EXPORT_SCALE;
  const height = dims.height * EXPORT_SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível para exportação.');

  const effectiveStyle = page.paperStyle || paperStyle;
  const effectiveSpacing = page.paperSpacing ?? paperSpacing;
  const effectiveBgColor = page.pageBgColor || noteLayout?.pageBgColor;

  if (page.backgroundImage) {
    ctx.fillStyle = effectiveBgColor || '#ffffff';
    ctx.fillRect(0, 0, width, height);
    try {
      const bgImg = await loadImageElement(page.backgroundImage);
      const scale = Math.min(width / bgImg.naturalWidth, height / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      const dx = (width - dw) / 2;
      const dy = (height - dh) / 2;
      ctx.drawImage(bgImg, dx, dy, dw, dh);
      if (effectiveStyle !== 'blank') {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.4;
        drawPaperTemplateOnCanvas(
          ctx,
          width,
          height,
          effectiveStyle,
          effectiveSpacing,
          false,
          effectiveBgColor
        );
        ctx.restore();
      }
    } catch {
      drawPaperTemplateOnCanvas(
        ctx,
        width,
        height,
        effectiveStyle,
        effectiveSpacing,
        false,
        effectiveBgColor
      );
    }
  } else {
    drawPaperTemplateOnCanvas(
      ctx,
      width,
      height,
      effectiveStyle,
      effectiveSpacing,
      false,
      effectiveBgColor
    );
  }

  const strokes = page.strokes || [];
  // Pass 1: Background-layer highlighter strokes (multiply so underlying text stays crisp)
  for (const s of strokes) {
    if (s.tool === 'highlighter' && s.behindText) {
      drawStrokeScaled(ctx, s, EXPORT_SCALE, true);
    }
  }

  // Pass 2: Standard foreground strokes & shapes
  for (const s of strokes) {
    if (!(s.tool === 'highlighter' && s.behindText)) {
      drawStrokeScaled(ctx, s, EXPORT_SCALE, false);
    }
  }

  // Pass 3: Overlay images placed on the PDF/canvas page
  for (const tb of page.textBoxes || []) {
    if (tb.kind === 'image' && tb.imageData) {
      try {
        const img = await loadImageElement(tb.imageData);
        const bx = tb.x * EXPORT_SCALE;
        const by = tb.y * EXPORT_SCALE;
        const bw = (tb.width || 240) * EXPORT_SCALE;
        const bh = (tb.height || 180) * EXPORT_SCALE;
        ctx.drawImage(img, bx, by, bw, bh);
      } catch {
        // skip broken overlay image
      }
    }
  }

  // Pass 4: Sticky text notes, free-text & custom text boxes (skip audio & bookmark icons)
  for (const tb of page.textBoxes || []) {
    if (tb.kind === 'image' || tb.kind === 'audio' || tb.kind === 'bookmark' || !tb.text) continue;
    const bx = tb.x * EXPORT_SCALE;
    const by = tb.y * EXPORT_SCALE;
    const boxW = (tb.width || 240) * EXPORT_SCALE;
    const isFreeText = tb.variant === 'free-text';
    const isTransparent = isFreeText || tb.bgColor === 'transparent';
    const pad = (isFreeText ? 4 : 10) * EXPORT_SCALE;
    const fontSize = (tb.fontSize || (isFreeText ? 18 : 13)) * EXPORT_SCALE;

    ctx.save();
    const weight = tb.fontWeight === 'bold' ? 'bold ' : '';
    const style = tb.fontStyle === 'italic' ? 'italic ' : '';
    ctx.font = `${style}${weight}${fontSize}px sans-serif`;
    const rawLines = tb.text.split('\n');
    const lines: string[] = [];
    for (const rawLine of rawLines) {
      const words = rawLine.split(/\s+/);
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > boxW - pad * 2) {
          if (current) lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      lines.push(current);
    }

    const lineH = fontSize * 1.35;
    const boxH = Math.max((tb.height || 46) * EXPORT_SCALE, lines.length * lineH + pad * 2);
    if (!isTransparent) {
      ctx.fillStyle = tb.bgColor || '#fef9c3';
      ctx.strokeStyle = tb.variant === 'postit' ? '#fcd34d' : 'rgba(148,163,184,0.6)';
      ctx.lineWidth = 2;
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.strokeRect(bx, by, boxW, boxH);
    }

    ctx.fillStyle = tb.color || '#1e293b';
    const align = tb.textAlign || 'left';
    ctx.textAlign = align;
    const textX =
      align === 'center' ? bx + boxW / 2 : align === 'right' ? bx + boxW - pad : bx + pad;
    lines.forEach((line, idx) => {
      ctx.fillText(line, textX, by + pad + fontSize + idx * lineH);
    });
    ctx.restore();
  }

  return canvas;
}

export function sanitizePdfFileName(title: string): string {
  const base = (title || 'Caderno_Estudo')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_');
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
}

export async function exportNoteToPdf(
  note: StudyNote,
  pages: NotePage[]
): Promise<{ blob: Blob; file: File; fileName: string }> {
  const noteOrientation = note.pageOrientation || 'portrait';
  const noteSize = note.pageSize || 'a4';
  const doc = new jsPDF({
    orientation: noteOrientation,
    unit: 'pt',
    format: noteSize,
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let addedFirstPage = false;

  const trimmedPlain = (note.plainText || '').trim();
  const isDefaultImportBanner =
    trimmedPlain.startsWith('PDF importado:') ||
    trimmedPlain.startsWith('Imagem importada para anotações');

  if (trimmedPlain.length > 0 && !isDefaultImportBanner) {
    addedFirstPage = true;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(15, 23, 42);
    doc.text(note.title || 'Caderno de Estudo', 42, 52, { maxWidth: pageWidth - 84 });

    doc.setDrawColor(226, 232, 240);
    doc.line(42, 66, pageWidth - 42, 66);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    const wrapped = doc.splitTextToSize(trimmedPlain, pageWidth - 84) as string[];
    let cursorY = 88;
    for (const line of wrapped) {
      if (cursorY > pageHeight - 48) {
        doc.addPage();
        cursorY = 52;
      }
      doc.text(line, 42, cursorY);
      cursorY += 16;
    }
  }

  const targetPages =
    pages.length > 0
      ? pages
      : [
          {
            id: 'page_1',
            ownerId: note.ownerId,
            noteId: note.id,
            pageNumber: 1,
            extractedText: '',
            strokes: [],
            highlights: [],
            textBoxes: [],
            embeddedCharts: [],
            backgroundImage: '',
          },
        ];

  for (const p of targetPages) {
    const pSize = p.pageSize || note.pageSize || 'a4';
    const pOrient = p.pageOrientation || note.pageOrientation || 'portrait';
    const pDims = getPageDimensions(pSize, pOrient, p.customWidth, p.customHeight);
    const hasCustomDims =
      typeof p.customWidth === 'number' &&
      typeof p.customHeight === 'number' &&
      p.customWidth > 120 &&
      p.customHeight > 120;
    const customFormatPt: [number, number] = [
      Math.round(pDims.width * 0.69),
      Math.round(pDims.height * 0.69),
    ];
    const customOrient = pDims.width > pDims.height ? 'landscape' : 'portrait';

    if (addedFirstPage) {
      if (hasCustomDims) {
        doc.addPage(customFormatPt, customOrient);
      } else {
        doc.addPage(pSize, pOrient);
      }
    }
    addedFirstPage = true;

    const curW = doc.internal.pageSize.getWidth();
    const curH = doc.internal.pageSize.getHeight();
    const rendered = await renderPageToCanvas(p, note.paperStyle, note.paperSpacing, {
      pageSize: note.pageSize,
      pageOrientation: note.pageOrientation,
      pageBgColor: note.pageBgColor,
      customWidth: p.customWidth,
      customHeight: p.customHeight,
    });
    const dataUrl = rendered.toDataURL('image/jpeg', 0.9);
    const drawW = curW;
    const drawH = (curW * pDims.height) / pDims.width;
    const offsetY = Math.max(0, (curH - drawH) / 2);
    doc.addImage(dataUrl, 'JPEG', 0, offsetY, drawW, Math.min(curH, drawH));
  }

  const blob = doc.output('blob');
  const fileName = sanitizePdfFileName(note.pdfFileName || note.title);
  const file = new File([blob], fileName, { type: 'application/pdf' });
  return { blob, file, fileName };
}

export async function exportSinglePageImageAsBlob(
  page: NotePage,
  paperStyle: PaperStyle,
  paperSpacing?: number
): Promise<Blob> {
  const canvas = await renderPageToCanvas(page, paperStyle, paperSpacing);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Falha ao gerar imagem da página.'))),
      'image/jpeg',
      0.92
    );
  });
}

export function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
