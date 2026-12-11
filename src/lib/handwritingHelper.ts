import type { Stroke } from '../types/study';

export interface HandwritingRenderResult {
  imageDataUrl: string;
  bounds: { x: number; y: number; width: number; height: number };
  strokeIds: string[];
  color: string;
}

export function getPenHandwritingStrokes(strokes: Stroke[]): Stroke[] {
  return (strokes || []).filter(
    (s) => s.tool === 'pen' && Array.isArray(s.points) && s.points.length > 0
  );
}

export function renderStrokesToPng(strokes: Stroke[]): HandwritingRenderResult | null {
  const penStrokes = getPenHandwritingStrokes(strokes);
  if (penStrokes.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const s of penStrokes) {
    for (const pt of s.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;

  const pad = 22;
  const rawW = Math.max(80, maxX - minX + pad * 2);
  const rawH = Math.max(50, maxY - minY + pad * 2);
  const scale = Math.min(2.2, Math.max(1.4, 960 / Math.max(rawW, rawH)));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(120, Math.round(rawW * scale));
  canvas.height = Math.max(80, Math.round(rawH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.scale(scale, scale);
  ctx.translate(-minX + pad, -minY + pad);
  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const s of penStrokes) {
    const pts = s.points;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, Math.max(1.5, s.width * 0.6), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const pressure = 0.65 + ((prev.p + curr.p) / 2) * 0.7;
      ctx.lineWidth = Math.max(2, s.width * pressure);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
  }

  return {
    imageDataUrl: canvas.toDataURL('image/png'),
    bounds: {
      x: Math.max(16, Math.round(minX)),
      y: Math.max(16, Math.round(minY)),
      width: Math.max(180, Math.min(540, Math.round(maxX - minX + 36))),
      height: Math.max(50, Math.round(maxY - minY + 24)),
    },
    strokeIds: penStrokes.map((s) => s.id),
    color: penStrokes[penStrokes.length - 1]?.color || '#0f172a',
  };
}
