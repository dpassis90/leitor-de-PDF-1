export type StickerCategory = 'icons' | 'arrows' | 'shapes' | 'emoticons';

export interface StickerTemplate {
  id: string;
  name: string;
  category: StickerCategory;
  defaultSize: number;
  renderSvg: (color: string) => string;
}

export function stickerSvgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function wrapSvg(body: string, size = 120): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${body}</svg>`;
}

export const STICKER_TEMPLATES: StickerTemplate[] = [
  // --- ÍCONES ---
  {
    id: 'icon-star',
    name: 'Estrela',
    category: 'icons',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(
        `<polygon points="60,12 73,42 106,45 81,66 89,99 60,81 31,99 39,66 14,45 47,42" fill="${c}22" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'icon-heart',
    name: 'Coração',
    category: 'icons',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(
        `<path d="M60 100 C60 100 14 70 14 40 C14 23 27 14 41 14 C50 14 56 19 60 27 C64 19 70 14 79 14 C93 14 106 23 106 40 C106 70 60 100 60 100 Z" fill="${c}22" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'icon-bulb',
    name: 'Ideia',
    category: 'icons',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(
        `<path d="M44 82 C44 72 28 62 28 44 A32 32 0 1 1 92 44 C92 62 76 72 76 82 Z" fill="${c}20" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><line x1="46" y1="92" x2="74" y2="92" stroke="${c}" stroke-width="5" stroke-linecap="round"/><line x1="50" y1="103" x2="70" y2="103" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`
      ),
  },
  {
    id: 'icon-check',
    name: 'Correto',
    category: 'icons',
    defaultSize: 88,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="46" fill="${c}18" stroke="${c}" stroke-width="5"/><polyline points="36,62 53,79 86,43" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'icon-alert',
    name: 'Atenção',
    category: 'icons',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(
        `<polygon points="60,14 108,100 12,100" fill="${c}1F" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><line x1="60" y1="44" x2="60" y2="72" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="86" r="4" fill="${c}"/>`
      ),
  },
  {
    id: 'icon-flag',
    name: 'Bandeira',
    category: 'icons',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(
        `<line x1="28" y1="18" x2="28" y2="106" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M28 22 H94 L80 42 L94 62 H28 Z" fill="${c}26" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'icon-book',
    name: 'Livro',
    category: 'icons',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<path d="M16 26 C32 18 48 22 60 32 C72 22 88 18 104 26 V94 C88 86 72 90 60 98 C48 90 32 86 16 94 Z" fill="${c}1D" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><line x1="60" y1="32" x2="60" y2="98" stroke="${c}" stroke-width="4.5"/>`
      ),
  },
  {
    id: 'icon-house',
    name: 'Casa',
    category: 'icons',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<polyline points="14,56 60,16 106,56" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="54" width="72" height="50" rx="3" fill="${c}18" stroke="${c}" stroke-width="5"/><rect x="50" y="72" width="20" height="32" fill="none" stroke="${c}" stroke-width="4.5"/>`
      ),
  },

  // --- SETAS ---
  {
    id: 'arrow-right',
    name: 'Seta Direita',
    category: 'arrows',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<line x1="16" y1="60" x2="96" y2="60" stroke="${c}" stroke-width="7" stroke-linecap="round"/><polyline points="68,32 98,60 68,88" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'arrow-left',
    name: 'Seta Esquerda',
    category: 'arrows',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<line x1="104" y1="60" x2="24" y2="60" stroke="${c}" stroke-width="7" stroke-linecap="round"/><polyline points="52,32 22,60 52,88" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'arrow-up',
    name: 'Seta Cima',
    category: 'arrows',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<line x1="60" y1="104" x2="60" y2="24" stroke="${c}" stroke-width="7" stroke-linecap="round"/><polyline points="32,52 60,22 88,52" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'arrow-down',
    name: 'Seta Baixo',
    category: 'arrows',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<line x1="60" y1="16" x2="60" y2="96" stroke="${c}" stroke-width="7" stroke-linecap="round"/><polyline points="32,68 60,98 88,68" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'arrow-curve',
    name: 'Seta Curva',
    category: 'arrows',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<path d="M24 90 C24 44 52 28 96 34" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round"/><polyline points="74,16 98,34 74,52" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'arrow-double',
    name: 'Seta Dupla',
    category: 'arrows',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<line x1="20" y1="60" x2="100" y2="60" stroke="${c}" stroke-width="6.5" stroke-linecap="round"/><polyline points="42,38 18,60 42,82" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><polyline points="78,38 102,60 78,82" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`
      ),
  },

  // --- FORMAS GEOMÉTRICAS ---
  {
    id: 'shape-circle',
    name: 'Círculo',
    category: 'shapes',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(`<circle cx="60" cy="60" r="44" fill="${c}18" stroke="${c}" stroke-width="5.5"/>`),
  },
  {
    id: 'shape-square',
    name: 'Quadrado',
    category: 'shapes',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(`<rect x="18" y="18" width="84" height="84" rx="4" fill="${c}18" stroke="${c}" stroke-width="5.5"/>`),
  },
  {
    id: 'shape-triangle',
    name: 'Triângulo',
    category: 'shapes',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(`<polygon points="60,16 104,98 16,98" fill="${c}18" stroke="${c}" stroke-width="5.5" stroke-linejoin="round"/>`),
  },
  {
    id: 'shape-diamond',
    name: 'Losango',
    category: 'shapes',
    defaultSize: 92,
    renderSvg: (c) =>
      wrapSvg(`<polygon points="60,12 106,60 60,108 14,60" fill="${c}18" stroke="${c}" stroke-width="5.5" stroke-linejoin="round"/>`),
  },
  {
    id: 'shape-hexagon',
    name: 'Hexágono',
    category: 'shapes',
    defaultSize: 94,
    renderSvg: (c) =>
      wrapSvg(`<polygon points="60,12 102,36 102,84 60,108 18,84 18,36" fill="${c}18" stroke="${c}" stroke-width="5.5" stroke-linejoin="round"/>`),
  },
  {
    id: 'shape-cloud',
    name: 'Nuvem',
    category: 'shapes',
    defaultSize: 100,
    renderSvg: (c) =>
      wrapSvg(
        `<path d="M34 90 H88 A18 18 0 0 0 90 54 A24 24 0 0 0 46 38 A22 22 0 0 0 18 62 A20 20 0 0 0 34 90 Z" fill="${c}18" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`
      ),
  },
  {
    id: 'shape-speech',
    name: 'Balão de Fala',
    category: 'shapes',
    defaultSize: 96,
    renderSvg: (c) =>
      wrapSvg(
        `<path d="M16 24 H104 V82 H52 L28 102 V82 H16 Z" fill="${c}18" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>`
      ),
  },

  // --- CARINHAS & EXPRESSÕES ---
  {
    id: 'emo-happy',
    name: 'Feliz',
    category: 'emoticons',
    defaultSize: 90,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="45" fill="${c}18" stroke="${c}" stroke-width="5"/><circle cx="43" cy="48" r="5" fill="${c}"/><circle cx="77" cy="48" r="5" fill="${c}"/><path d="M38 72 Q60 92 82 72" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>`
      ),
  },
  {
    id: 'emo-wink',
    name: 'Piscadela',
    category: 'emoticons',
    defaultSize: 90,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="45" fill="${c}18" stroke="${c}" stroke-width="5"/><circle cx="43" cy="48" r="5" fill="${c}"/><path d="M68 48 Q77 40 86 48" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M38 72 Q60 90 82 72" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>`
      ),
  },
  {
    id: 'emo-study',
    name: 'Estudioso',
    category: 'emoticons',
    defaultSize: 90,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="45" fill="${c}18" stroke="${c}" stroke-width="5"/><rect x="30" y="40" width="24" height="18" rx="4" fill="none" stroke="${c}" stroke-width="4.5"/><rect x="66" y="40" width="24" height="18" rx="4" fill="none" stroke="${c}" stroke-width="4.5"/><line x1="54" y1="49" x2="66" y2="49" stroke="${c}" stroke-width="4.5"/><path d="M43 76 Q60 88 77 76" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`
      ),
  },
  {
    id: 'emo-wow',
    name: 'Surpreso',
    category: 'emoticons',
    defaultSize: 90,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="45" fill="${c}18" stroke="${c}" stroke-width="5"/><circle cx="43" cy="46" r="5" fill="${c}"/><circle cx="77" cy="46" r="5" fill="${c}"/><ellipse cx="60" cy="77" rx="10" ry="13" fill="none" stroke="${c}" stroke-width="5"/>`
      ),
  },
  {
    id: 'emo-think',
    name: 'Pensativo',
    category: 'emoticons',
    defaultSize: 90,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="45" fill="${c}18" stroke="${c}" stroke-width="5"/><circle cx="43" cy="48" r="5" fill="${c}"/><circle cx="77" cy="48" r="5" fill="${c}"/><line x1="42" y1="76" x2="76" y2="71" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M70 36 Q78 32 86 38" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`
      ),
  },
  {
    id: 'emo-sad',
    name: 'Dúvida / Triste',
    category: 'emoticons',
    defaultSize: 90,
    renderSvg: (c) =>
      wrapSvg(
        `<circle cx="60" cy="60" r="45" fill="${c}18" stroke="${c}" stroke-width="5"/><circle cx="43" cy="48" r="5" fill="${c}"/><circle cx="77" cy="48" r="5" fill="${c}"/><path d="M38 82 Q60 66 82 82" fill="none" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>`
      ),
  },
];

// --- 2D Line-Only S-Pen Stroke Classifier (Interpretação de Traço) ---

export interface StrokePt {
  x: number;
  y: number;
}

export interface InterpretedFigureResult {
  label: string;
  shapeId: string;
  svgDataUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function perpDistance(p: StrokePt, a: StrokePt, b: StrokePt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function rdpSimplify(pts: StrokePt[], epsilon: number): StrokePt[] {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = perpDistance(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(pts.slice(0, index + 1), epsilon);
    const right = rdpSimplify(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[end]];
}

function make2DLineSvg(inner: string, w: number, h: number): string {
  const vw = Math.max(80, Math.round(w));
  const vh = Math.max(80, Math.round(h));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}">${inner}</svg>`;
}

export function interpretStrokesTo2DLineSvg(
  strokes: Array<{ points: StrokePt[] }>,
  color = '#0f172a'
): InterpretedFigureResult | null {
  const validStrokes = strokes.filter((s) => s.points && s.points.length >= 2);
  if (validStrokes.length === 0) return null;

  const allPts = validStrokes.flatMap((s) => s.points);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of allPts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }

  const rawW = Math.max(24, maxX - minX);
  const rawH = Math.max(24, maxY - minY);
  const pad = 12;
  const outW = Math.max(76, Math.round(rawW + pad * 2));
  const outH = Math.max(76, Math.round(rawH + pad * 2));
  const sx = outW - pad * 2;
  const sy = outH - pad * 2;
  const sw = 3.2;

  const normalizeStroke = (pts: StrokePt[]) =>
    pts.map((p) => ({
      x: pad + ((p.x - minX) / rawW) * sx,
      y: pad + ((p.y - minY) / rawH) * sy,
    }));

  // Multi-stroke classification (House, Smiley Face, Arrow)
  if (validStrokes.length >= 2) {
    const s0 = validStrokes[0].points;
    const s1 = validStrokes[1].points;
    const s0Start = s0[0];
    const s0End = s0[s0.length - 1];
    const s0Closed = Math.hypot(s0Start.x - s0End.x, s0Start.y - s0End.y) < Math.max(rawW, rawH) * 0.42;

    // 1. Face: outer loop + inner dots/mouth strokes
    if (s0Closed && validStrokes.length >= 3 && Math.min(rawW, rawH) / Math.max(rawW, rawH) > 0.65) {
      const cx = outW / 2;
      const cy = outH / 2;
      const r = Math.min(sx, sy) / 2;
      const svg = make2DLineSvg(
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${sw}"/><circle cx="${cx - r * 0.34}" cy="${cy - r * 0.2}" r="${Math.max(2.5, r * 0.09)}" fill="none" stroke="${color}" stroke-width="${sw - 0.5}"/><circle cx="${cx + r * 0.34}" cy="${cy - r * 0.2}" r="${Math.max(2.5, r * 0.09)}" fill="none" stroke="${color}" stroke-width="${sw - 0.5}"/><path d="M ${cx - r * 0.42} ${cy + r * 0.2} Q ${cx} ${cy + r * 0.62} ${cx + r * 0.42} ${cy + r * 0.2}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`,
        outW,
        outH
      );
      return {
        label: 'Figurinha: Rosto (Traço 2D)',
        shapeId: 'face-2d',
        svgDataUrl: stickerSvgToDataUrl(svg),
        x: Math.max(8, minX - pad),
        y: Math.max(8, minY - pad),
        width: outW,
        height: outH,
      };
    }

    // 2. Arrow (shaft + V head in 2 strokes)
    if (validStrokes.length === 2) {
      const len0 = Math.hypot(s0End.x - s0Start.x, s0End.y - s0Start.y);
      const simp1 = rdpSimplify(s1, Math.max(rawW, rawH) * 0.08);
      if (len0 > Math.max(rawW, rawH) * 0.45 && simp1.length >= 2 && simp1.length <= 4) {
        const ns0 = normalizeStroke(s0);
        const a = ns0[0];
        const b = ns0[ns0.length - 1];
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const headLen = Math.min(24, Math.max(14, Math.hypot(b.x - a.x, b.y - a.y) * 0.28));
        const h1x = b.x - headLen * Math.cos(angle - Math.PI / 6);
        const h1y = b.y - headLen * Math.sin(angle - Math.PI / 6);
        const h2x = b.x - headLen * Math.cos(angle + Math.PI / 6);
        const h2y = b.y - headLen * Math.sin(angle + Math.PI / 6);
        const svg = make2DLineSvg(
          `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/><polyline points="${h1x.toFixed(1)},${h1y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${h2x.toFixed(1)},${h2y.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`,
          outW,
          outH
        );
        return {
          label: 'Figurinha: Seta (Traço 2D)',
          shapeId: 'arrow-2d',
          svgDataUrl: stickerSvgToDataUrl(svg),
          x: Math.max(8, minX - pad),
          y: Math.max(8, minY - pad),
          width: outW,
          height: outH,
        };
      }
    }

    // 3. House (triangle/roof peak at top + rectangle body below)
    const upperHalfPts = allPts.filter((p) => p.y < minY + rawH * 0.45);
    const lowerHalfPts = allPts.filter((p) => p.y >= minY + rawH * 0.45);
    if (upperHalfPts.length >= 3 && lowerHalfPts.length >= 4) {
      const roofY = pad + sy * 0.42;
      const bodyL = pad + sx * 0.14;
      const bodyR = outW - pad - sx * 0.14;
      const bodyB = outH - pad;
      const doorW = (bodyR - bodyL) * 0.28;
      const doorH = (bodyB - roofY) * 0.55;
      const svg = make2DLineSvg(
        `<polyline points="${pad},${roofY.toFixed(1)} ${(outW / 2).toFixed(1)},${pad} ${outW - pad},${roofY.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><rect x="${bodyL.toFixed(1)}" y="${roofY.toFixed(1)}" width="${(bodyR - bodyL).toFixed(1)}" height="${(bodyB - roofY).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/><rect x="${(outW / 2 - doorW / 2).toFixed(1)}" y="${(bodyB - doorH).toFixed(1)}" width="${doorW.toFixed(1)}" height="${doorH.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw - 0.4}"/>`,
        outW,
        outH
      );
      return {
        label: 'Figurinha: Casa (Traço 2D)',
        shapeId: 'house-2d',
        svgDataUrl: stickerSvgToDataUrl(svg),
        x: Math.max(8, minX - pad),
        y: Math.max(8, minY - pad),
        width: outW,
        height: outH,
      };
    }

    // Multi-stroke fallback: crisp normalized 2D lines of all strokes
    const paths = validStrokes
      .map((st) => {
        const simp = rdpSimplify(normalizeStroke(st.points), 2.5);
        const d = simp.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      })
      .join('');
    return {
      label: 'Figurinha: Desenho 2D',
      shapeId: 'sketch-2d',
      svgDataUrl: stickerSvgToDataUrl(make2DLineSvg(paths, outW, outH)),
      x: Math.max(8, minX - pad),
      y: Math.max(8, minY - pad),
      width: outW,
      height: outH,
    };
  }

  // Single-stroke shape classification
  const pts = validStrokes[0].points;
  const diag = Math.hypot(rawW, rawH);
  const start = pts[0];
  const end = pts[pts.length - 1];
  const closureDist = Math.hypot(end.x - start.x, end.y - start.y);
  const isClosed = closureDist < diag * 0.36;
  const simp = rdpSimplify(pts, Math.max(4, diag * 0.055));

  // Total stroke length
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) {
    totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }

  // Check if open stroke
  if (!isClosed) {
    // Straight line
    if (simp.length <= 2 || totalLen < closureDist * 1.15) {
      const a = normalizeStroke([start])[0];
      const b = normalizeStroke([end])[0];
      const svg = make2DLineSvg(
        `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`,
        outW,
        outH
      );
      return {
        label: 'Figurinha: Linha 2D',
        shapeId: 'line-2d',
        svgDataUrl: stickerSvgToDataUrl(svg),
        x: Math.max(8, minX - pad),
        y: Math.max(8, minY - pad),
        width: outW,
        height: outH,
      };
    }

    // Checkmark (V shape: 3 simplified points going down then up-right)
    if (simp.length === 3 && simp[1].y > simp[0].y && simp[1].y > simp[2].y && simp[2].x > simp[0].x) {
      const nSimp = normalizeStroke(simp);
      const ptsAttr = nSimp.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const svg = make2DLineSvg(
        `<polyline points="${ptsAttr}" fill="none" stroke="${color}" stroke-width="${sw + 0.5}" stroke-linecap="round" stroke-linejoin="round"/>`,
        outW,
        outH
      );
      return {
        label: 'Figurinha: Correto (Traço 2D)',
        shapeId: 'check-2d',
        svgDataUrl: stickerSvgToDataUrl(svg),
        x: Math.max(8, minX - pad),
        y: Math.max(8, minY - pad),
        width: outW,
        height: outH,
      };
    }

    // Single-stroke Arrow (long main segment + backtrack/hook at end)
    if (simp.length >= 3 && simp.length <= 6) {
      const lastSeg = Math.hypot(end.x - simp[simp.length - 2].x, end.y - simp[simp.length - 2].y);
      const mainDist = Math.hypot(simp[1].x - simp[0].x, simp[1].y - simp[0].y);
      if (mainDist > diag * 0.45 && lastSeg < diag * 0.52) {
        const na = normalizeStroke([simp[0]])[0];
        const nb = normalizeStroke([simp[1]])[0];
        const angle = Math.atan2(nb.y - na.y, nb.x - na.x);
        const headLen = Math.min(24, Math.max(14, Math.hypot(nb.x - na.x, nb.y - na.y) * 0.28));
        const h1x = nb.x - headLen * Math.cos(angle - Math.PI / 6);
        const h1y = nb.y - headLen * Math.sin(angle - Math.PI / 6);
        const h2x = nb.x - headLen * Math.cos(angle + Math.PI / 6);
        const h2y = nb.y - headLen * Math.sin(angle + Math.PI / 6);
        const svg = make2DLineSvg(
          `<line x1="${na.x.toFixed(1)}" y1="${na.y.toFixed(1)}" x2="${nb.x.toFixed(1)}" y2="${nb.y.toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/><polyline points="${h1x.toFixed(1)},${h1y.toFixed(1)} ${nb.x.toFixed(1)},${nb.y.toFixed(1)} ${h2x.toFixed(1)},${h2y.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`,
          outW,
          outH
        );
        return {
          label: 'Figurinha: Seta (Traço 2D)',
          shapeId: 'arrow-2d',
          svgDataUrl: stickerSvgToDataUrl(svg),
          x: Math.max(8, minX - pad),
          y: Math.max(8, minY - pad),
          width: outW,
          height: outH,
        };
      }
    }
  }

  // Closed shape analysis
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const radii = pts.map((p) =>
    Math.hypot((p.x - cx) / Math.max(1, rawW / 2), (p.y - cy) / Math.max(1, rawH / 2))
  );
  const meanR = radii.reduce((a, b) => a + b, 0) / radii.length;
  const varianceR =
    radii.reduce((acc, r) => acc + (r - meanR) * (r - meanR), 0) / radii.length;
  const stdR = Math.sqrt(varianceR);

  // Circle / Ellipse (low radial variance)
  if (isClosed && stdR < 0.16 && simp.length >= 6) {
    const aspect = rawW / rawH;
    const isCircle = aspect >= 0.78 && aspect <= 1.28;
    const rx = sx / 2;
    const ry = sy / 2;
    const svg = isCircle
      ? make2DLineSvg(
          `<circle cx="${(outW / 2).toFixed(1)}" cy="${(outH / 2).toFixed(1)}" r="${Math.min(rx, ry).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}"/>`,
          outW,
          outH
        )
      : make2DLineSvg(
          `<ellipse cx="${(outW / 2).toFixed(1)}" cy="${(outH / 2).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}"/>`,
          outW,
          outH
        );
    return {
      label: isCircle ? 'Figurinha: Círculo (Traço 2D)' : 'Figurinha: Elipse (Traço 2D)',
      shapeId: isCircle ? 'circle-2d' : 'ellipse-2d',
      svgDataUrl: stickerSvgToDataUrl(svg),
      x: Math.max(8, minX - pad),
      y: Math.max(8, minY - pad),
      width: outW,
      height: outH,
    };
  }

  // Vertex-count based polygon classification
  const polyVerts = simp.length > 2 && Math.hypot(simp[0].x - simp[simp.length - 1].x, simp[0].y - simp[simp.length - 1].y) < diag * 0.25
    ? simp.slice(0, -1)
    : simp;

  // Star detection (alternating inner/outer radii with >= 8 vertices)
  if (isClosed && polyVerts.length >= 8 && stdR >= 0.2) {
    const oCx = outW / 2;
    const oCy = outH / 2;
    const outerR = Math.min(sx, sy) * 0.48;
    const innerR = outerR * 0.42;
    const starPts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      starPts.push(`${(oCx + Math.cos(a) * r).toFixed(1)},${(oCy + Math.sin(a) * r).toFixed(1)}`);
    }
    const svg = make2DLineSvg(
      `<polygon points="${starPts.join(' ')}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`,
      outW,
      outH
    );
    return {
      label: 'Figurinha: Estrela (Traço 2D)',
      shapeId: 'star-2d',
      svgDataUrl: stickerSvgToDataUrl(svg),
      x: Math.max(8, minX - pad),
      y: Math.max(8, minY - pad),
      width: outW,
      height: outH,
    };
  }

  // Heart detection (top middle dip + bottom point)
  if (isClosed && polyVerts.length >= 5) {
    const topMidPts = pts.filter((p) => Math.abs(p.x - cx) < rawW * 0.16 && p.y < cy);
    const topSidePts = pts.filter((p) => Math.abs(p.x - cx) >= rawW * 0.2 && p.y < cy);
    if (topMidPts.length > 0 && topSidePts.length > 0) {
      const minMidY = Math.min(...topMidPts.map((p) => p.y));
      const minSideY = Math.min(...topSidePts.map((p) => p.y));
      if (minMidY > minSideY + rawH * 0.08) {
        const xMid = outW / 2;
        const svg = make2DLineSvg(
          `<path d="M ${xMid} ${(outH - pad).toFixed(1)} C ${xMid} ${(outH - pad).toFixed(1)} ${pad} ${(pad + sy * 0.62).toFixed(1)} ${pad} ${(pad + sy * 0.3).toFixed(1)} C ${pad} ${(pad + sy * 0.08).toFixed(1)} ${(pad + sx * 0.38).toFixed(1)} ${pad} ${xMid} ${(pad + sy * 0.24).toFixed(1)} C ${(outW - pad - sx * 0.38).toFixed(1)} ${pad} ${outW - pad} ${(pad + sy * 0.08).toFixed(1)} ${outW - pad} ${(pad + sy * 0.3).toFixed(1)} C ${outW - pad} ${(pad + sy * 0.62).toFixed(1)} ${xMid} ${(outH - pad).toFixed(1)} ${xMid} ${(outH - pad).toFixed(1)} Z" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`,
          outW,
          outH
        );
        return {
          label: 'Figurinha: Coração (Traço 2D)',
          shapeId: 'heart-2d',
          svgDataUrl: stickerSvgToDataUrl(svg),
          x: Math.max(8, minX - pad),
          y: Math.max(8, minY - pad),
          width: outW,
          height: outH,
        };
      }
    }
  }

  // Triangle (3 vertices)
  if (isClosed && polyVerts.length === 3) {
    const svg = make2DLineSvg(
      `<polygon points="${(outW / 2).toFixed(1)},${pad} ${(outW - pad).toFixed(1)},${(outH - pad).toFixed(1)} ${pad},${(outH - pad).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`,
      outW,
      outH
    );
    return {
      label: 'Figurinha: Triângulo (Traço 2D)',
      shapeId: 'triangle-2d',
      svgDataUrl: stickerSvgToDataUrl(svg),
      x: Math.max(8, minX - pad),
      y: Math.max(8, minY - pad),
      width: outW,
      height: outH,
    };
  }

  // 4-sided: Diamond vs Square vs Rectangle
  if (isClosed && polyVerts.length === 4) {
    const nearEdgeMid = polyVerts.filter(
      (v) =>
        (Math.abs(v.x - cx) < rawW * 0.2 && (v.y < minY + rawH * 0.2 || v.y > maxY - rawH * 0.2)) ||
        (Math.abs(v.y - cy) < rawH * 0.2 && (v.x < minX + rawW * 0.2 || v.x > maxX - rawW * 0.2))
    );
    if (nearEdgeMid.length >= 3) {
      const svg = make2DLineSvg(
        `<polygon points="${(outW / 2).toFixed(1)},${pad} ${(outW - pad).toFixed(1)},${(outH / 2).toFixed(1)} ${(outW / 2).toFixed(1)},${(outH - pad).toFixed(1)} ${pad},${(outH / 2).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`,
        outW,
        outH
      );
      return {
        label: 'Figurinha: Losango (Traço 2D)',
        shapeId: 'diamond-2d',
        svgDataUrl: stickerSvgToDataUrl(svg),
        x: Math.max(8, minX - pad),
        y: Math.max(8, minY - pad),
        width: outW,
        height: outH,
      };
    }
    const aspect = rawW / rawH;
    const isSquare = aspect >= 0.78 && aspect <= 1.28;
    const svg = make2DLineSvg(
      `<rect x="${pad}" y="${pad}" width="${sx.toFixed(1)}" height="${sy.toFixed(1)}" rx="2" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`,
      outW,
      outH
    );
    return {
      label: isSquare ? 'Figurinha: Quadrado (Traço 2D)' : 'Figurinha: Retângulo (Traço 2D)',
      shapeId: isSquare ? 'square-2d' : 'rect-2d',
      svgDataUrl: stickerSvgToDataUrl(svg),
      x: Math.max(8, minX - pad),
      y: Math.max(8, minY - pad),
      width: outW,
      height: outH,
    };
  }

  // Fallback: crisp simplified 2D line drawing preserving exact drawn contour
  const nSimp = normalizeStroke(simp);
  const d =
    nSimp.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
    (isClosed ? ' Z' : '');
  return {
    label: 'Figurinha: Traço 2D',
    shapeId: 'custom-2d',
    svgDataUrl: stickerSvgToDataUrl(
      make2DLineSvg(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`,
        outW,
        outH
      )
    ),
    x: Math.max(8, minX - pad),
    y: Math.max(8, minY - pad),
    width: outW,
    height: outH,
  };
}
