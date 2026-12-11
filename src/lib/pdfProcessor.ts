import * as pdfjsLib from 'pdfjs-dist';
import type { PdfTextSpan } from '../types/study';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface ProcessedPage {
  pageNumber: number;
  extractedText: string;
  backgroundImage: string;
  customWidth?: number;
  customHeight?: number;
  pdfTextItems?: PdfTextSpan[];
}

export interface ProcessedPdfResult {
  title: string;
  fileName: string;
  pages: ProcessedPage[];
  combinedText: string;
}

function compressCanvasToDataUrl(canvas: HTMLCanvasElement, maxLength = 350000): string {
  let quality = 0.82;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxLength && quality > 0.35) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > maxLength) {
    // Downscale if still too large for Firestore page document
    const scaled = document.createElement('canvas');
    scaled.width = Math.round(canvas.width * 0.72);
    scaled.height = Math.round(canvas.height * 0.72);
    const ctx = scaled.getContext('2d');
    if (ctx) {
      ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
      dataUrl = scaled.toDataURL('image/jpeg', 0.65);
    }
  }
  return dataUrl.slice(0, 395000);
}

function buildCompactTextSpans(
  items: unknown[],
  viewport: pdfjsLib.PageViewport,
  normScale: number,
  maxW: number,
  maxH: number
): PdfTextSpan[] {
  const raw: PdfTextSpan[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object' || !('str' in item)) continue;
    const rec = item as {
      str: string;
      transform?: number[];
      width?: number;
      height?: number;
    };
    const str = rec.str || '';
    if (!str.trim()) continue;
    const tr = Array.isArray(rec.transform) && rec.transform.length >= 6 ? rec.transform : [1, 0, 0, 1, 0, 0];
    const m = pdfjsLib.Util.transform(viewport.transform, tr);
    const fontH = Math.max(7, Math.min(90, Math.hypot(m[2], m[3]) || (rec.height || 12) * normScale));
    const x = Math.max(0, Math.min(maxW - 4, m[4]));
    const y = Math.max(0, Math.min(maxH - fontH, m[5] - fontH * 0.88));
    const w = Math.max(fontH * 0.45, Math.min(maxW - x, (rec.width || str.length * fontH * 0.45) * normScale));
    const h = Math.max(9, fontH * 1.15);
    raw.push({
      s: str,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      w: Math.round(w * 10) / 10,
      h: Math.round(h * 10) / 10,
      f: Math.round(fontH * 10) / 10,
    });
  }

  // Merge adjacent spans sitting on the same horizontal baseline for cleaner DOM text selection
  const merged: PdfTextSpan[] = [];
  for (const span of raw) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Math.abs(span.y - prev.y) <= Math.max(3, prev.f * 0.4) &&
      Math.abs(span.f - prev.f) <= 3 &&
      span.x >= prev.x &&
      span.x - (prev.x + prev.w) <= prev.f * 0.75
    ) {
      const gap = span.x - (prev.x + prev.w);
      const joiner = gap > prev.f * 0.16 && !prev.s.endsWith(' ') && !span.s.startsWith(' ') ? ' ' : '';
      prev.s = `${prev.s}${joiner}${span.s}`;
      prev.w = Math.round(Math.max(prev.w, span.x + span.w - prev.x) * 10) / 10;
      prev.h = Math.round(Math.max(prev.h, span.h) * 10) / 10;
    } else {
      merged.push({ ...span });
    }
  }
  return merged.slice(0, 900);
}

export async function processPdfFile(file: File, maxPages = 80): Promise<ProcessedPdfResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const totalToProcess = Math.min(pdf.numPages, maxPages);
  const pages: ProcessedPage[] = [];
  const textChunks: string[] = [];

  for (let pageNum = 1; pageNum <= totalToProcess; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const baseVp = page.getViewport({ scale: 1 });
    const normScale = baseVp.width >= baseVp.height ? 1040 / Math.max(1, baseVp.width) : 860 / Math.max(1, baseVp.width);
    const customWidth = Math.max(420, Math.round(baseVp.width * normScale));
    const customHeight = Math.max(320, Math.round(baseVp.height * normScale));
    const logicalVp = page.getViewport({ scale: normScale });

    const textContent = await page.getTextContent();
    const pdfTextItems = buildCompactTextSpans(
      textContent.items,
      logicalVp,
      normScale,
      customWidth,
      customHeight
    );
    const pageText = textContent.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 95000);

    const renderScale = Math.min(1.55, 1280 / Math.max(1, baseVp.width));
    const viewport = page.getViewport({ scale: renderScale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(320, Math.round(viewport.width));
    canvas.height = Math.max(240, Math.round(viewport.height));

    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvasContext: context,
        viewport,
        canvas,
      }).promise;
    }

    const backgroundImage = compressCanvasToDataUrl(canvas);
    pages.push({
      pageNumber: pageNum,
      extractedText: pageText,
      backgroundImage,
      customWidth,
      customHeight,
      pdfTextItems,
    });
    if (pageText) {
      textChunks.push(`[Página ${pageNum}]\n${pageText}`);
    }
  }

  return {
    title: file.name.replace(/\.pdf$/i, '').slice(0, 180) || 'PDF Importado',
    fileName: file.name.slice(0, 240),
    pages,
    combinedText: textChunks.join('\n\n').slice(0, 240000),
  };
}

export async function processImageFile(file: File): Promise<{ title: string; dataUrl: string }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = rawDataUrl;
  });

  const maxWidth = 1150;
  const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * ratio);
  canvas.height = Math.round(img.height * ratio);

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }

  return {
    title: file.name.replace(/\.[^.]+$/, '').slice(0, 180) || 'Imagem de Estudo',
    dataUrl: compressCanvasToDataUrl(canvas),
  };
}

export async function extractFullTextFromPdfFile(
  file: File,
  maxPages = 120
): Promise<{ title: string; fileName: string; pageCount: number; text: string }> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    const raw = await file.text();
    return {
      title: file.name.replace(/\.[^.]+$/, '').slice(0, 180) || 'Edital',
      fileName: file.name.slice(0, 240),
      pageCount: 1,
      text: raw.slice(0, 130000),
    };
  }

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  const totalPages = Math.min(pdf.numPages, maxPages);

  const pageTexts: Array<{ num: number; text: string }> = [];
  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    const txt = tc.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (txt) {
      pageTexts.push({ num: i, text: txt });
    }
  }

  const fullJoined = pageTexts.map((p) => `[Pág ${p.num}] ${p.text}`).join('\n\n');
  if (fullJoined.length <= 125000) {
    return {
      title: file.name.replace(/\.pdf$/i, '').slice(0, 180) || 'Edital',
      fileName: file.name.slice(0, 240),
      pageCount: pdf.numPages,
      text: fullJoined,
    };
  }

  // For massive 80+ page editais, keep opening pages (title & cargos table) + all pages matching syllabus keywords
  const priorityPattern =
    /conte[úu]do\s+program[áa]tico|conhecimentos\s+(b[áa]sicos|gerais|espec[íi]ficos)|objetos\s+de\s+avalia[çc][ãa]o|programa\s+das\s+provas|anexo\s+[ivx0-9]+|cargo/i;
  const prioritized = pageTexts.filter((p) => p.num <= 6 || priorityPattern.test(p.text));
  const selectedText = (prioritized.length > 0 ? prioritized : pageTexts)
    .map((p) => `[Pág ${p.num}] ${p.text}`)
    .join('\n\n')
    .slice(0, 125000);

  return {
    title: file.name.replace(/\.pdf$/i, '').slice(0, 180) || 'Edital',
    fileName: file.name.slice(0, 240),
    pageCount: pdf.numPages,
    text: selectedText,
  };
}

