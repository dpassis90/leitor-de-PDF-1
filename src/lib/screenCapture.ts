import type { NotePage, StudyNote } from '../types/study';
import { drawPaperTemplateOnCanvas } from './paperTemplates';

export interface ScreenSnapshotResult {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png';
  previewDataUrl: string;
  summaryLabel: string;
  visibleText: string;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/**
 * Captures the currently visible study viewport (rich text snippet + active PDF/Stylus page
 * background, S-Pen strokes, and overlaid text boxes/images) into a compact image for AI vision.
 */
export async function captureStudyScreenSnapshot(options: {
  scrollContainer: HTMLElement | null;
  note: StudyNote | undefined;
  pages: NotePage[];
  currentPageNumber: number;
}): Promise<ScreenSnapshotResult> {
  const { scrollContainer, note, pages, currentPageNumber } = options;

  // Find the page element currently most visible inside scrollContainer
  let targetPageEl: HTMLElement | null = null;
  let targetPageNum = currentPageNumber || 1;

  if (scrollContainer) {
    const containerRect = scrollContainer.getBoundingClientRect();
    const viewMidY = containerRect.top + containerRect.height / 2;
    const pageEls = Array.from(
      scrollContainer.querySelectorAll<HTMLElement>('[data-stylus-page-id]')
    );
    let bestDist = Infinity;
    for (const el of pageEls) {
      const r = el.getBoundingClientRect();
      const visibleH = Math.min(r.bottom, containerRect.bottom) - Math.max(r.top, containerRect.top);
      if (visibleH > 20) {
        const centerDist = Math.abs((r.top + r.bottom) / 2 - viewMidY);
        if (centerDist < bestDist) {
          bestDist = centerDist;
          targetPageEl = el;
          const numAttr = Number(el.getAttribute('data-stylus-page-number'));
          if (numAttr > 0) targetPageNum = numAttr;
        }
      }
    }
  }

  const pageData =
    pages.find((p) => p.pageNumber === targetPageNum) ||
    pages.find((p) => p.pageNumber === currentPageNumber) ||
    pages[0];

  const outW = 860;
  const outH = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar a captura de tela.');
  }

  // Paper template base
  drawPaperTemplateOnCanvas(
    ctx,
    outW,
    outH,
    pageData?.paperStyle || note?.paperStyle || 'blank',
    pageData?.paperSpacing ?? note?.paperSpacing,
    false
  );

  let hasVisualContent = false;

  // 1. Background PDF / page image
  if (pageData?.backgroundImage) {
    const bgImg = await loadImg(pageData.backgroundImage);
    if (bgImg) {
      const scale = Math.min(outW / bgImg.naturalWidth, outH / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      ctx.drawImage(bgImg, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
      hasVisualContent = true;
    }
  }

  // 2. Live S-Pen / highlighter canvas layer from DOM if present
  if (targetPageEl) {
    const domCanvas = targetPageEl.querySelector('canvas');
    if (domCanvas) {
      ctx.drawImage(domCanvas, 0, 0, outW, outH);
      if ((pageData?.strokes?.length || 0) > 0) hasVisualContent = true;
    }
  }

  // 3. Draw overlay images and textboxes / post-its on the page
  if (pageData?.textBoxes?.length) {
    for (const tb of pageData.textBoxes) {
      if (tb.kind === 'image' && tb.imageData) {
        const ovImg = await loadImg(tb.imageData);
        if (ovImg) {
          ctx.drawImage(ovImg, tb.x, tb.y, tb.width || 240, tb.height || 180);
          hasVisualContent = true;
        }
      } else if (tb.text.trim()) {
        const bw = tb.width || 250;
        if (tb.variant !== 'free-text') {
          ctx.fillStyle = tb.bgColor || '#fef08a';
          ctx.fillRect(tb.x, tb.y, bw, 96);
          ctx.strokeStyle = 'rgba(15,23,42,0.2)';
          ctx.strokeRect(tb.x, tb.y, bw, 96);
        }
        ctx.fillStyle = tb.color || '#0f172a';
        ctx.font = `${tb.fontSize || 15}px sans-serif`;
        const lines = wrapLines(ctx, tb.text, bw - 14, 5);
        lines.forEach((line, idx) => {
          ctx.fillText(line, tb.x + 8, tb.y + 22 + idx * ((tb.fontSize || 15) + 4));
        });
        hasVisualContent = true;
      }
    }
  }

  // 4. If page has little/no background image (e.g., text-only note), render note text clearly on canvas
  const noteText = (note?.plainText || '').trim();
  if (!hasVisualContent && noteText) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText((note?.title || 'Anotação').slice(0, 60), 48, 64);
    ctx.font = '18px sans-serif';
    const paragraphs = noteText.split('\n').slice(0, 26);
    let y = 112;
    for (const para of paragraphs) {
      const lines = wrapLines(ctx, para, outW - 96, 4);
      for (const l of lines) {
        if (y > outH - 48) break;
        ctx.fillText(l, 48, y);
        y += 28;
      }
      y += 10;
      if (y > outH - 48) break;
    }
  }

  const previewDataUrl = canvas.toDataURL('image/jpeg', 0.85);
  const imageBase64 = previewDataUrl.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  const visibleText = [
    note?.plainText ? `Anotações do caderno:\n${note.plainText.slice(0, 3000)}` : '',
    pageData?.extractedText
      ? `Texto da página ${pageData.pageNumber} visível:\n${pageData.extractedText.slice(0, 5000)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    imageBase64,
    mimeType: 'image/jpeg',
    previewDataUrl,
    summaryLabel: `Tela capturada · Página ${pageData?.pageNumber || targetPageNum}`,
    visibleText,
  };
}
