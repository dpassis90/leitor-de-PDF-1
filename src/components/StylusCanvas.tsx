import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bold,
  Bookmark,
  Check,
  ClipboardPaste,
  Copy,
  Crop,
  ExternalLink,
  Flag,
  GripVertical,
  ImagePlus,
  Italic,
  Layers,
  Link2,
  Maximize2,
  Mic,
  Minimize2,
  Move,
  Palette,
  Pause,
  Pencil,
  PenTool,
  Play,
  Plus,
  Scissors,
  Settings,
  Sliders,
  Smile,
  Square,
  Star,
  StickyNote,
  Tag,
  Trash2,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { cropImageDataUrl, loadImageElement, type NormalizedCropRect } from '../lib/imageUtils';
import { openExternalOrAppLink } from '../lib/linkUtils';
import { DEFAULT_QUICK_ADD_TOOLS, loadAudioRecording } from '../lib/offlineStorage';
import { getPageDimensions } from '../lib/paperTemplates';
import { interpretStrokesTo2DLineSvg } from '../lib/stickerLibrary';
import { formatAudioDuration } from './AudioRecorderBar';
import { PaperBackgroundLayer } from './PaperBackgroundLayer';
import type {
  ActiveTool,
  BookmarkShape,
  CopiedStickerPayload,
  CopiedTextFormat,
  CustomFontItem,
  EraserMode,
  EraserTarget,
  HighlighterStyle,
  ImageEditTarget,
  NotePage,
  PageOrientation,
  PageSizePreset,
  PaperStyle,
  PenNibStyle,
  QuickAddToolId,
  Stroke,
  StrokePoint,
  TextBoxAnnotation,
} from '../types/study';

interface StylusCanvasProps {
  noteId: string;
  page: NotePage;
  pageIndex?: number;
  totalPages?: number;
  continuousMode?: boolean;
  paperStyle: PaperStyle;
  paperSpacing?: number;
  notePageSize?: PageSizePreset;
  notePageOrientation?: PageOrientation;
  notePageBgColor?: string;
  highlightedBookmarkId?: string | null;
  isDarkTheme?: boolean;
  activeTool: ActiveTool;
  penColor: string;
  penWidth: number;
  penNib?: PenNibStyle;
  pressureSensitivity?: number;
  highlightOpacity?: number;
  highlightStyle?: HighlighterStyle;
  highlightBehindText?: boolean;
  highlightAutoFit?: boolean;
  eraserMode?: EraserMode;
  eraserSize?: number;
  eraserTarget?: EraserTarget;
  palmRejection: boolean;
  zoom: number;
  allFonts?: CustomFontItem[];
  activeFontFamily?: string;
  activeHandwritingBoxId?: string | null;
  croppingBackground?: boolean;
  copiedFormat?: CopiedTextFormat | null;
  copiedSticker?: CopiedStickerPayload | null;
  onCopySticker?: (payload: CopiedStickerPayload) => void;
  copiedStroke?: Stroke | null;
  onCopyStroke?: (stroke: Stroke) => void;
  copiedTextBox?: TextBoxAnnotation | null;
  onCopyTextBox?: (tb: TextBoxAnnotation) => void;
  quickAddTools?: QuickAddToolId[];
  onUpdateQuickAddTools?: (next: QuickAddToolId[]) => void;
  onRunQuickAdd?: (tool: QuickAddToolId, pageId: string, x: number, y: number) => void;
  onNavigatePage?: (direction: 'prev' | 'next') => void;
  pdfSearchQuery?: string;
  pdfActiveMatchPageId?: string | null;
  pdfActiveMatchSpanIdx?: number | null;
  onShowToast?: (msg: string) => void;
  onCancelBackgroundCrop?: () => void;
  onSwitchTool?: (tool: ActiveTool, reason?: string) => void;
  onRequestPlaceAudio?: (pageId: string, x: number, y: number) => void;
  onRequestStartLiveHandwriting?: (pageId: string, x: number, y: number) => void;
  onSnipCaptured?: (payload: {
    imageDataUrl: string;
    pageTextExcerpt: string;
    pageNumber: number;
  }) => void;
  onDeleteAudioBox?: (pageId: string, boxId: string, audioId?: string) => void;
  onUpdatePage: (patch: Partial<NotePage>) => void;
  onMoveAnnotationToPage?: (
    fromPageId: string,
    toPageId: string,
    itemId: string,
    newX: number,
    newY: number
  ) => void;
  onMoveAnnotationStep?: (
    fromPageId: string,
    direction: 'prev' | 'next',
    itemId: string
  ) => void;
  onTextSelectionChange: (selected: string) => void;
  onOpenImageEditor: (target: ImageEditTarget) => void;
}

const BOOKMARK_COLORS = ['#dc2626', '#2563eb', '#d97706', '#16a34a', '#7c3aed', '#0f172a'];
const BOOKMARK_SHAPES: Array<{ id: BookmarkShape; label: string }> = [
  { id: 'ribbon', label: 'Fita' },
  { id: 'flag', label: 'Bandeira' },
  { id: 'tag', label: 'Etiqueta' },
  { id: 'star', label: 'Estrela' },
];

const ALL_QUICK_ADD_CATALOG: Array<{ id: QuickAddToolId; label: string }> = [
  { id: 'postit', label: 'Post-it Flutuante' },
  { id: 'text-box', label: 'Caixa de Texto' },
  { id: 'free-text', label: 'Texto Livre' },
  { id: 'sticker', label: 'Figurinha 2D' },
  { id: 'bookmark', label: 'Marcador' },
  { id: 'audio', label: 'Gravar Áudio' },
  { id: 'handwriting-live', label: 'Escrita à Mão' },
  { id: 'image', label: 'Imagem' },
  { id: 'shape-rect', label: 'Retângulo' },
  { id: 'shape-arrow', label: 'Seta' },
  { id: 'snip', label: 'Captura OCR' },
];

function getStrokeBounds(stroke: Stroke): { x: number; y: number; w: number; h: number } {
  const pts = stroke.points || [];
  if (pts.length === 0) return { x: 0, y: 0, w: 32, h: 32 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const pad = Math.max(10, Math.round((stroke.width || 4) / 2) + 6);
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const w = Math.max(28, maxX - minX + pad * 2);
  const h = Math.max(28, maxY - minY + pad * 2);
  return { x, y, w, h };
}

function hitTestStrokes(strokes: Stroke[], pt: { x: number; y: number }): Stroke | null {
  for (let idx = strokes.length - 1; idx >= 0; idx--) {
    const s = strokes[idx];
    const pts = s.points || [];
    if (pts.length === 0) continue;
    const hitTol = Math.max(14, (s.width || 4) / 2 + 8);
    if (s.tool === 'highlighter' && s.highlightStyle === 'block' && pts.length >= 2) {
      const a = pts[0];
      const b = pts[pts.length - 1];
      const rx = Math.min(a.x, b.x);
      const ry = Math.min(a.y, b.y);
      const rw = Math.max(20, Math.abs(b.x - a.x));
      const rh = Math.max(Math.max(18, s.width), Math.abs(b.y - a.y));
      if (pt.x >= rx - 8 && pt.x <= rx + rw + 8 && pt.y >= ry - 8 && pt.y <= ry + rh + 8) return s;
      continue;
    }
    if ((s.tool === 'shape-rect' || s.tool === 'shape-circle') && pts.length >= 2) {
      const bounds = getStrokeBounds(s);
      if (
        pt.x >= bounds.x &&
        pt.x <= bounds.x + bounds.w &&
        pt.y >= bounds.y &&
        pt.y <= bounds.y + bounds.h
      ) {
        return s;
      }
      continue;
    }
    if (pts.length === 1) {
      if (Math.hypot(pts[0].x - pt.x, pts[0].y - pt.y) <= hitTol) return s;
      continue;
    }
    for (let i = 1; i < pts.length; i++) {
      if (distToSegment(pt, pts[i - 1], pts[i]) <= hitTol) return s;
    }
  }
  return null;
}

function translateStroke(stroke: Stroke, dx: number, dy: number): Stroke {
  return {
    ...stroke,
    points: stroke.points.map((p) => ({
      ...p,
      x: Math.round((p.x + dx) * 10) / 10,
      y: Math.round((p.y + dy) * 10) / 10,
    })),
  };
}

function scaleStrokeInBounds(
  stroke: Stroke,
  origBounds: { x: number; y: number; w: number; h: number },
  nextW: number,
  nextH: number
): Stroke {
  const sx = Math.max(0.15, nextW / Math.max(16, origBounds.w));
  const sy = Math.max(0.15, nextH / Math.max(16, origBounds.h));
  return {
    ...stroke,
    points: stroke.points.map((p) => ({
      ...p,
      x: Math.round((origBounds.x + (p.x - origBounds.x) * sx) * 10) / 10,
      y: Math.round((origBounds.y + (p.y - origBounds.y) * sy) * 10) / 10,
    })),
  };
}

function distToSegment(p: { x: number; y: number }, v: StrokePoint, w: StrokePoint): number {
  const l2 = (w.x - v.x) ** 2 + (w.y - v.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - v.x, p.y - v.y);
  let t = ((p.x - v.x) * (w.x - v.x) + (p.y - v.y) * (w.y - v.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (v.x + t * (w.x - v.x)), p.y - (v.y + t * (w.y - v.y)));
}

function drawStrokeOnCtx(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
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
    const rx = Math.min(start.x, end.x);
    const ry = Math.min(start.y, end.y);
    const rw = Math.max(20, Math.abs(end.x - start.x));
    const rh = Math.max(Math.max(18, stroke.width), Math.abs(end.y - start.y));
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
    return;
  }

  if (stroke.tool === 'highlighter' && stroke.highlightStyle === 'vector' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.lineWidth = Math.max(4, stroke.width);
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'shape-rect' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.lineWidth = stroke.width;
    ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
    ctx.restore();
    return;
  }

  if (stroke.tool === 'shape-circle' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    const rx = Math.abs(end.x - start.x) / 2;
    const ry = Math.abs(end.y - start.y) / 2;
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    ctx.lineWidth = stroke.width;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'shape-arrow' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.lineWidth = stroke.width;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = Math.max(10, stroke.width * 3.5);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - Math.PI / 6),
      end.y - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + Math.PI / 6),
      end.y - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, (stroke.width * (0.6 + pts[0].p * 0.8)) / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Smooth continuous path for Freehand Highlighter (single stroke avoids multi-tap circle overlap)
  if (stroke.tool === 'highlighter') {
    ctx.lineWidth = Math.max(4, stroke.width);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const nib: PenNibStyle = stroke.penNib || 'pen';
  const strokeOpacity = nib === 'pencil' ? stroke.opacity * 0.8 : stroke.opacity;
  ctx.globalAlpha = strokeOpacity;

  const pressureWidth = (p: number) => {
    if (nib === 'brush') return Math.max(0.9, stroke.width * (0.24 + p * 1.65));
    if (nib === 'pencil') return Math.max(0.8, stroke.width * (0.68 + p * 0.44));
    return Math.max(1, stroke.width * (0.72 + p * 0.56));
  };

  if (pts.length === 2) {
    const avgP = (pts[0].p + pts[1].p) / 2;
    ctx.lineWidth = pressureWidth(avgP);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Smoothed midpoint quadratic Bezier spans with nib & pressure dynamics
  let prevMidX = pts[0].x;
  let prevMidY = pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const nextMidX = i < pts.length - 1 ? (curr.x + pts[i + 1].x) / 2 : curr.x;
    const nextMidY = i < pts.length - 1 ? (curr.y + pts[i + 1].y) / 2 : curr.y;
    const avgP = (prev.p + curr.p) / 2;
    const lw = pressureWidth(avgP);

    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(prevMidX, prevMidY);
    ctx.quadraticCurveTo(curr.x, curr.y, nextMidX, nextMidY);
    ctx.stroke();

    if (nib === 'pencil') {
      ctx.save();
      ctx.globalAlpha = strokeOpacity * 0.32;
      ctx.lineWidth = Math.max(0.6, lw * 0.55);
      ctx.beginPath();
      ctx.moveTo(prevMidX + 0.65, prevMidY - 0.55);
      ctx.quadraticCurveTo(curr.x + 0.65, curr.y - 0.55, nextMidX + 0.65, nextMidY - 0.55);
      ctx.stroke();
      ctx.restore();
    }

    prevMidX = nextMidX;
    prevMidY = nextMidY;
  }
  ctx.restore();
}

function eraseStrokesAtPoint(
  strokes: Stroke[],
  pt: StrokePoint,
  mode: EraserMode,
  eraserSize: number,
  target: EraserTarget
): Stroke[] {
  const radius = Math.max(8, eraserSize / 2);
  const matchesTarget = (s: Stroke) => {
    if (target === 'pen') return s.tool !== 'highlighter';
    if (target === 'highlighter') return s.tool === 'highlighter';
    return true;
  };

  if (mode === 'stroke') {
    return strokes.filter((s) => {
      if (!matchesTarget(s)) return true;
      for (let i = 0; i < s.points.length; i++) {
        const a = s.points[i];
        const b = s.points[Math.min(i + 1, s.points.length - 1)];
        if (distToSegment(pt, a, b) <= radius) return false;
      }
      return true;
    });
  }

  // Area eraser mode: splits freehand strokes into clean remaining segments
  const next: Stroke[] = [];
  for (const s of strokes) {
    if (!matchesTarget(s)) {
      next.push(s);
      continue;
    }

    const isGeometric =
      s.tool === 'shape-rect' ||
      s.tool === 'shape-circle' ||
      s.tool === 'shape-arrow' ||
      (s.tool === 'highlighter' && (s.highlightStyle === 'vector' || s.highlightStyle === 'block'));

    if (isGeometric && s.points.length >= 2) {
      const a = s.points[0];
      const b = s.points[s.points.length - 1];
      if (s.tool === 'highlighter' && s.highlightStyle === 'block') {
        const rx = Math.min(a.x, b.x);
        const ry = Math.min(a.y, b.y);
        const rw = Math.max(20, Math.abs(b.x - a.x));
        const rh = Math.max(Math.max(18, s.width), Math.abs(b.y - a.y));
        const inside =
          pt.x >= rx - radius &&
          pt.x <= rx + rw + radius &&
          pt.y >= ry - radius &&
          pt.y <= ry + rh + radius;
        if (!inside) next.push(s);
        continue;
      }
      if (distToSegment(pt, a, b) > radius) {
        next.push(s);
      }
      continue;
    }

    if (s.points.length === 1) {
      if (Math.hypot(s.points[0].x - pt.x, s.points[0].y - pt.y) > radius + s.width / 2) {
        next.push(s);
      }
      continue;
    }

    const runs: StrokePoint[][] = [];
    let currentRun: StrokePoint[] = [];
    for (let i = 0; i < s.points.length; i++) {
      const p = s.points[i];
      const hitPt = Math.hypot(p.x - pt.x, p.y - pt.y) <= radius;
      const hitSeg =
        i > 0 && distToSegment(pt, s.points[i - 1], p) <= radius;

      if (hitPt) {
        if (currentRun.length >= 2) runs.push(currentRun);
        currentRun = [];
      } else if (hitSeg && currentRun.length > 0) {
        if (currentRun.length >= 2) runs.push(currentRun);
        currentRun = [p];
      } else {
        currentRun.push(p);
      }
    }
    if (currentRun.length >= 2) runs.push(currentRun);

    runs.forEach((pts, idx) => {
      next.push({
        ...s,
        id: idx === 0 ? s.id : `${s.id}_e${idx}_${Math.random().toString(36).slice(2, 4)}`,
        points: pts,
      });
    });
  }
  return next;
}

const BOX_TEXT_COLORS = ['#0f172a', '#1d4ed8', '#dc2626', '#15803d', '#7c3aed', '#b45309'];
const BOX_BG_COLORS = [
  'transparent',
  'rgba(255, 255, 255, 0.94)',
  '#fef9c3',
  '#e0f2fe',
  '#dcfce7',
  '#fce7f3',
];

export const StylusCanvas: React.FC<StylusCanvasProps> = ({
  noteId,
  page,
  pageIndex = 0,
  totalPages = 1,
  continuousMode = false,
  paperStyle,
  paperSpacing,
  notePageSize,
  notePageOrientation,
  notePageBgColor,
  highlightedBookmarkId = null,
  isDarkTheme = false,
  activeTool,
  penColor,
  penWidth,
  penNib = 'pen',
  pressureSensitivity = 70,
  highlightOpacity = 0.38,
  highlightStyle = 'freehand',
  highlightBehindText = true,
  highlightAutoFit = false,
  eraserMode = 'stroke',
  eraserSize = 24,
  eraserTarget = 'both',
  palmRejection,
  zoom,
  allFonts = [],
  activeFontFamily = "'DM Sans', sans-serif",
  activeHandwritingBoxId = null,
  croppingBackground = false,
  copiedFormat = null,
  copiedSticker = null,
  onCopySticker,
  copiedStroke = null,
  onCopyStroke,
  copiedTextBox = null,
  onCopyTextBox,
  quickAddTools = DEFAULT_QUICK_ADD_TOOLS,
  onUpdateQuickAddTools,
  onRunQuickAdd,
  onNavigatePage,
  pdfSearchQuery = '',
  pdfActiveMatchPageId = null,
  pdfActiveMatchSpanIdx = null,
  onShowToast,
  onCancelBackgroundCrop,
  onSwitchTool,
  onRequestPlaceAudio,
  onRequestStartLiveHandwriting,
  onSnipCaptured,
  onDeleteAudioBox,
  onUpdatePage,
  onMoveAnnotationToPage,
  onMoveAnnotationStep,
  onTextSelectionChange,
  onOpenImageEditor,
}) => {
  const pageDims = getPageDimensions(
    page.pageSize || notePageSize || 'a4',
    page.pageOrientation || notePageOrientation || 'portrait',
    page.customWidth,
    page.customHeight
  );
  const LOGICAL_WIDTH = pageDims.width;
  const LOGICAL_HEIGHT = pageDims.height;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const bgPixelsRef = useRef<{ src: string; canvas: HTMLCanvasElement } | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [draggingBoxId, setDraggingBoxId] = useState<string | null>(null);
  const [crossPageTarget, setCrossPageTarget] = useState<{ pageId: string; pageNumber: number } | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const iconDragMetaRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    moved: boolean;
  } | null>(null);
  const [focusedTextId, setFocusedTextId] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // Audio Pin state
  const [openAudioId, setOpenAudioId] = useState<string | null>(null);
  const [repositioningAudioId, setRepositioningAudioId] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });
  const [editingAudioNameId, setEditingAudioNameId] = useState<string | null>(null);
  const [audioNameDraft, setAudioNameDraft] = useState('');
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioObjUrlRef = useRef<string | null>(null);

  // Bookmark Pin state
  const [openBookmarkId, setOpenBookmarkId] = useState<string | null>(null);

  // Eraser circular hover indicator & Windows Snip marquee
  const [eraserHoverPt, setEraserHoverPt] = useState<{ x: number; y: number } | null>(null);
  const snipDragRef = useRef<{ startX: number; startY: number; currX: number; currY: number } | null>(null);
  const [snipPreviewRect, setSnipPreviewRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // S-Pen tap / 2s hold gesture tracking
  const tapHistoryRef = useRef<number[]>([]);
  const recentTapStrokesRef = useRef<{ id: string; time: number }[]>([]);
  const doubleTapTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const pointerDownMetaRef = useRef<{ x: number; y: number; time: number; strokeId: string | null } | null>(null);

  // Selected overlay image / stroke / 2s hold menus / S-Pen barrel & 2-finger gesture state
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [stickerMenuId, setStickerMenuId] = useState<string | null>(null);
  const [selectedStrokeId, setSelectedStrokeId] = useState<string | null>(null);
  const [strokeMenuId, setStrokeMenuId] = useState<string | null>(null);
  const [textBoxMenuId, setTextBoxMenuId] = useState<string | null>(null);
  const [emptyHoldMenu, setEmptyHoldMenu] = useState<{ x: number; y: number } | null>(null);
  const [editingQuickAddList, setEditingQuickAddList] = useState(false);
  const [renderedPageWidth, setRenderedPageWidth] = useState<number>(LOGICAL_WIDTH);

  const stickerHoldTimerRef = useRef<number | null>(null);
  const stickerHoldStartRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const itemHoldTimerRef = useRef<number | null>(null);
  const itemHoldStartRef = useRef<{ x: number; y: number } | null>(null);
  const strokeDragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startPt: { x: number; y: number };
    startClientX: number;
    startClientY: number;
    origStroke: Stroke;
    origBounds: { x: number; y: number; w: number; h: number };
  } | null>(null);
  const spenBarrelDownRef = useRef<boolean>(false);
  const spenClickCountRef = useRef<number>(0);
  const spenTapWindowTimerRef = useRef<number | null>(null);
  const spenHoldPenTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('');
  const twoFingerRef = useRef<{
    startMidX: number;
    startMidY: number;
    lastMidX: number;
    lastMidY: number;
    startTime: number;
  } | null>(null);

  const interpretBufferRef = useRef<Stroke[]>([]);
  const interpretTimerRef = useRef<number | null>(null);
  const latestStrokesRef = useRef<Stroke[]>(page.strokes || []);
  const latestTextBoxesRef = useRef<TextBoxAnnotation[]>(page.textBoxes || []);
  latestStrokesRef.current = page.strokes || [];
  latestTextBoxesRef.current = page.textBoxes || [];

  const [croppingOverlayId, setCroppingOverlayId] = useState<string | null>(null);
  const [cropRect, setCropRect] = useState<NormalizedCropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [bgCropRect, setBgCropRect] = useState<NormalizedCropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [applyingCrop, setApplyingCrop] = useState(false);

  const resizeRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const cropDragRef = useRef<{
    target: 'overlay' | 'bg';
    handle: 'tl' | 'tr' | 'bl' | 'br' | 'move';
    startX: number;
    startY: number;
    containerRect: DOMRect;
    orig: NormalizedCropRect;
  } | null>(null);

  const stopAudioPlayback = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (audioObjUrlRef.current) {
      URL.revokeObjectURL(audioObjUrlRef.current);
      audioObjUrlRef.current = null;
    }
    setPlayingAudioId(null);
    setAudioProgress({ current: 0, duration: 0 });
  }, []);

  const cancelStickerHold = () => {
    if (stickerHoldTimerRef.current) {
      window.clearTimeout(stickerHoldTimerRef.current);
      stickerHoldTimerRef.current = null;
    }
    stickerHoldStartRef.current = null;
  };

  const cancelItemHold = () => {
    if (itemHoldTimerRef.current) {
      window.clearTimeout(itemHoldTimerRef.current);
      itemHoldTimerRef.current = null;
    }
    itemHoldStartRef.current = null;
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 20) {
          setRenderedPageWidth(entry.contentRect.width);
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [LOGICAL_WIDTH]);

  useEffect(() => {
    setImgFailed(false);
    setSelectedOverlayId(null);
    setStickerMenuId(null);
    setSelectedStrokeId(null);
    setStrokeMenuId(null);
    setTextBoxMenuId(null);
    setEmptyHoldMenu(null);
    setCroppingOverlayId(null);
    setOpenAudioId(null);
    setOpenBookmarkId(null);
    setRepositioningAudioId(null);
    stopAudioPlayback();
  }, [page.backgroundImage, page.id, stopAudioPlayback]);

  useEffect(() => {
    return () => {
      stopAudioPlayback();
      if (doubleTapTimerRef.current) window.clearTimeout(doubleTapTimerRef.current);
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
      if (stickerHoldTimerRef.current) window.clearTimeout(stickerHoldTimerRef.current);
      if (itemHoldTimerRef.current) window.clearTimeout(itemHoldTimerRef.current);
      if (spenTapWindowTimerRef.current) window.clearTimeout(spenTapWindowTimerRef.current);
      if (spenHoldPenTimerRef.current) window.clearTimeout(spenHoldPenTimerRef.current);
      if (interpretTimerRef.current) window.clearTimeout(interpretTimerRef.current);
    };
  }, [stopAudioPlayback]);

  // Cache decoded background pixels in logical page coordinates for Auto-Fit Highlighter & Snip
  useEffect(() => {
    let active = true;
    const src = page.backgroundImage;
    if (!src) {
      bgPixelsRef.current = null;
      return;
    }
    if (
      bgPixelsRef.current?.src === src &&
      bgPixelsRef.current.canvas.width === LOGICAL_WIDTH &&
      bgPixelsRef.current.canvas.height === LOGICAL_HEIGHT
    ) {
      return;
    }
    void loadImageElement(src)
      .then((img) => {
        if (!active) return;
        const off = document.createElement('canvas');
        off.width = LOGICAL_WIDTH;
        off.height = LOGICAL_HEIGHT;
        const octx = off.getContext('2d', { willReadFrequently: true });
        if (!octx) return;
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        const scale = Math.min(
          LOGICAL_WIDTH / Math.max(1, img.naturalWidth),
          LOGICAL_HEIGHT / Math.max(1, img.naturalHeight)
        );
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const dx = (LOGICAL_WIDTH - dw) / 2;
        const dy = (LOGICAL_HEIGHT - dh) / 2;
        octx.drawImage(img, dx, dy, dw, dh);
        bgPixelsRef.current = { src, canvas: off };
      })
      .catch(() => {
        if (active) bgPixelsRef.current = null;
      });
    return () => {
      active = false;
    };
  }, [LOGICAL_HEIGHT, LOGICAL_WIDTH, page.backgroundImage]);

  useEffect(() => {
    if (croppingBackground) {
      setBgCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
    }
  }, [croppingBackground]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const allStrokes = page.strokes || [];
    // Pass 1: Background-layer highlighters
    for (const s of allStrokes) {
      if (s.tool === 'highlighter' && s.behindText) {
        drawStrokeOnCtx(ctx, s, true);
      }
    }
    if (
      activeStrokeRef.current &&
      activeStrokeRef.current.tool === 'highlighter' &&
      activeStrokeRef.current.behindText
    ) {
      drawStrokeOnCtx(ctx, activeStrokeRef.current, true);
    }

    // Pass 2: Standard foreground strokes
    for (const s of allStrokes) {
      if (!(s.tool === 'highlighter' && s.behindText)) {
        drawStrokeOnCtx(ctx, s, false);
      }
    }
    if (
      activeStrokeRef.current &&
      !(activeStrokeRef.current.tool === 'highlighter' && activeStrokeRef.current.behindText)
    ) {
      drawStrokeOnCtx(ctx, activeStrokeRef.current, false);
    }
  }, [page.strokes]);

  useEffect(() => {
    redraw();
  }, [redraw, LOGICAL_WIDTH, LOGICAL_HEIGHT]);

  const isHumanTouchBlocked = (e: React.PointerEvent) =>
    palmRejection && e.pointerType === 'touch';

  const toLogicalCoords = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    const rawP = e.pressure && e.pressure > 0 ? Math.min(1, Math.max(0.05, e.pressure)) : 0.55;
    const sens = Math.max(0, Math.min(1, pressureSensitivity / 100));
    const p = 0.5 * (1 - sens) + rawP * sens;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, p };
  };

  const isDrawingTool =
    activeTool === 'pen' ||
    activeTool === 'highlighter' ||
    activeTool === 'eraser' ||
    activeTool === 'shape-rect' ||
    activeTool === 'shape-circle' ||
    activeTool === 'shape-arrow' ||
    activeTool === 'shape-interpret' ||
    activeTool === 'textbox' ||
    activeTool === 'audio' ||
    activeTool === 'bookmark' ||
    activeTool === 'handwriting-live' ||
    activeTool === 'snip';

  const autoFitHighlighterStroke = useCallback(
    (stroke: Stroke): Stroke => {
      if (stroke.tool !== 'highlighter' || !highlightAutoFit || stroke.points.length === 0) {
        return stroke;
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let sumY = 0;
      for (const p of stroke.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        sumY += p.y;
      }
      const midY = sumY / stroke.points.length;

      // 1) First check if highlight crosses a page digital TextBox -> exact font size fit
      const hitBox = (page.textBoxes || []).find(
        (tb) =>
          tb.kind !== 'image' &&
          tb.kind !== 'audio' &&
          tb.kind !== 'bookmark' &&
          maxX >= tb.x &&
          minX <= tb.x + (tb.width || 250) &&
          midY >= tb.y - 8 &&
          midY <= tb.y + (tb.height || 120)
      );
      if (hitBox) {
        const fs = hitBox.fontSize || 14;
        return {
          ...stroke,
          width: Math.max(12, Math.min(54, Math.round(fs * 1.25))),
        };
      }

      // 2) Otherwise inspect rasterized PDF text band luminance around midY
      const cached = bgPixelsRef.current;
      if (cached && cached.src === page.backgroundImage) {
        const ctx = cached.canvas.getContext('2d');
        if (ctx) {
          const x0 = Math.max(0, Math.floor(minX - 12));
          const x1 = Math.min(LOGICAL_WIDTH - 1, Math.ceil(maxX + 12));
          const y0 = Math.max(0, Math.floor(midY - 40));
          const y1 = Math.min(LOGICAL_HEIGHT - 1, Math.ceil(midY + 40));
          const sw = Math.max(1, x1 - x0);
          const sh = Math.max(1, y1 - y0);
          const imgData = ctx.getImageData(x0, y0, sw, sh).data;

          const rowCounts = new Array<number>(sh).fill(0);
          for (let row = 0; row < sh; row++) {
            let dark = 0;
            for (let col = 0; col < sw; col += 2) {
              const idx = (row * sw + col) * 4;
              const lum = 0.299 * imgData[idx] + 0.587 * imgData[idx + 1] + 0.114 * imgData[idx + 2];
              if (lum < 185) dark++;
            }
            rowCounts[row] = dark;
          }

          const relMid = Math.round(midY - y0);
          const thresh = Math.max(2, Math.round(sw * 0.015));
          let top = relMid;
          let bottom = relMid;
          let started = rowCounts[relMid] >= thresh;

          if (!started) {
            for (let offset = 1; offset <= 18; offset++) {
              if (relMid - offset >= 0 && rowCounts[relMid - offset] >= thresh) {
                top = bottom = relMid - offset;
                started = true;
                break;
              }
              if (relMid + offset < sh && rowCounts[relMid + offset] >= thresh) {
                top = bottom = relMid + offset;
                started = true;
                break;
              }
            }
          }

          if (started) {
            while (top > 0 && (rowCounts[top - 1] >= thresh || (top > 1 && rowCounts[top - 2] >= thresh))) {
              top--;
            }
            while (
              bottom < sh - 1 &&
              (rowCounts[bottom + 1] >= thresh || (bottom < sh - 2 && rowCounts[bottom + 2] >= thresh))
            ) {
              bottom++;
            }
            const detectedHeight = Math.max(8, bottom - top + 1);
            const fittedWidth = Math.max(11, Math.min(58, detectedHeight + 6));
            const bandCenterY = y0 + (top + bottom) / 2;
            const shiftY = bandCenterY - midY;
            const adjustedPoints =
              Math.abs(shiftY) <= 18
                ? stroke.points.map((p) => ({ ...p, y: Math.round((p.y + shiftY * 0.65) * 10) / 10 }))
                : stroke.points;
            return {
              ...stroke,
              width: fittedWidth,
              points: adjustedPoints,
            };
          }
        }
      }
      return stroke;
    },
    [highlightAutoFit, page.backgroundImage, page.textBoxes]
  );

  const captureSnipImage = useCallback(
    async (rect: { x: number; y: number; w: number; h: number }) => {
      const rx = Math.max(0, Math.round(rect.x));
      const ry = Math.max(0, Math.round(rect.y));
      const rw = Math.max(16, Math.min(LOGICAL_WIDTH - rx, Math.round(rect.w)));
      const rh = Math.max(16, Math.min(LOGICAL_HEIGHT - ry, Math.round(rect.h)));

      const full = document.createElement('canvas');
      full.width = LOGICAL_WIDTH;
      full.height = LOGICAL_HEIGHT;
      const ctx = full.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = isDarkTheme && !page.backgroundImage ? '#0f172a' : '#ffffff';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      if (page.backgroundImage) {
        try {
          const img = await loadImageElement(page.backgroundImage);
          const scale = Math.min(
            LOGICAL_WIDTH / Math.max(1, img.naturalWidth),
            LOGICAL_HEIGHT / Math.max(1, img.naturalHeight)
          );
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          const dx = (LOGICAL_WIDTH - dw) / 2;
          const dy = (LOGICAL_HEIGHT - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);
        } catch {
          // ignore background draw error
        }
      }

      const allStrokes = page.strokes || [];
      for (const s of allStrokes) {
        if (s.tool === 'highlighter' && s.behindText) drawStrokeOnCtx(ctx, s, true);
      }
      for (const s of allStrokes) {
        if (!(s.tool === 'highlighter' && s.behindText)) drawStrokeOnCtx(ctx, s, false);
      }

      // Draw overlay images
      for (const tb of page.textBoxes || []) {
        if (tb.kind === 'image' && tb.imageData) {
          try {
            const oImg = await loadImageElement(tb.imageData);
            ctx.drawImage(oImg, tb.x, tb.y, tb.width || 240, tb.height || 180);
          } catch {
            // ignore
          }
        }
      }

      // Draw digital text annotations intersecting the capture
      const collectedTexts: string[] = [];
      for (const tb of page.textBoxes || []) {
        if (tb.kind === 'image' || tb.kind === 'audio' || tb.kind === 'bookmark') continue;
        const bw = tb.width || 240;
        const bh = tb.height || 90;
        if (tb.x + bw >= rx && tb.x <= rx + rw && tb.y + bh >= ry && tb.y <= ry + rh) {
          if (tb.text.trim()) collectedTexts.push(tb.text.trim());
          if (tb.bgColor && tb.bgColor !== 'transparent') {
            ctx.fillStyle = tb.bgColor;
            ctx.fillRect(tb.x, tb.y, bw, bh);
          }
          ctx.fillStyle = tb.color || '#0f172a';
          const fs = tb.fontSize || 14;
          ctx.font = `${tb.fontWeight === 'bold' ? 'bold ' : ''}${fs}px sans-serif`;
          tb.text.split('\n').forEach((line, idx) => {
            ctx.fillText(line, tb.x + 6, tb.y + 18 + idx * (fs * 1.35), bw - 12);
          });
        }
      }

      const out = document.createElement('canvas');
      out.width = rw;
      out.height = rh;
      const octx = out.getContext('2d');
      if (!octx) return;
      octx.drawImage(full, rx, ry, rw, rh, 0, 0, rw, rh);

      onSnipCaptured?.({
        imageDataUrl: out.toDataURL('image/png'),
        pageTextExcerpt: collectedTexts.join('\n'),
        pageNumber: page.pageNumber,
      });
    },
    [LOGICAL_HEIGHT, LOGICAL_WIDTH, isDarkTheme, onSnipCaptured, page.backgroundImage, page.pageNumber, page.strokes, page.textBoxes]
  );

  const clientToLogical = (clientX: number, clientY: number): { x: number; y: number } => {
    const el = containerRef.current;
    if (!el) return { x: 40, y: 40 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(LOGICAL_WIDTH, ((clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_WIDTH)),
      y: Math.max(0, Math.min(LOGICAL_HEIGHT, ((clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_HEIGHT)),
    };
  };

  const isSpenBarrelEvent = (e: React.PointerEvent) =>
    e.pointerType === 'pen' &&
    (e.button === 5 || e.button === 2 || (e.buttons & 32) !== 0 || (e.buttons & 2) !== 0);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isHumanTouchBlocked(e) || isSpenBarrelEvent(e)) return;
    const pt = toLogicalCoords(e);

    // If user clicked 'Reposicionar com Toque' on an audio pin, relocate it right here
    if (repositioningAudioId) {
      e.stopPropagation();
      updateTextBox(repositioningAudioId, {
        x: Math.max(8, Math.min(LOGICAL_WIDTH - 44, pt.x - 16)),
        y: Math.max(8, Math.min(LOGICAL_HEIGHT - 44, pt.y - 16)),
      });
      setOpenAudioId(repositioningAudioId);
      setRepositioningAudioId(null);
      return;
    }

    if (activeTool === 'cursor') {
      setSelectedOverlayId(null);
      setStickerMenuId(null);
      setOpenAudioId(null);
      setOpenBookmarkId(null);
      return;
    }
    if (!isDrawingTool) return;

    if (activeTool === 'shape-interpret' && interpretTimerRef.current) {
      window.clearTimeout(interpretTimerRef.current);
      interpretTimerRef.current = null;
    }

    if (activeTool === 'audio') {
      onRequestPlaceAudio?.(
        page.id,
        Math.min(LOGICAL_WIDTH - 48, Math.max(16, pt.x - 16)),
        Math.min(LOGICAL_HEIGHT - 48, Math.max(16, pt.y - 16))
      );
      return;
    }

    if (activeTool === 'bookmark') {
      const bmId = `bm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const existingCount = (page.textBoxes || []).filter((tb) => tb.kind === 'bookmark').length;
      const newBm: TextBoxAnnotation = {
        id: bmId,
        x: Math.min(LOGICAL_WIDTH - 44, Math.max(12, pt.x - 14)),
        y: Math.min(LOGICAL_HEIGHT - 44, Math.max(12, pt.y - 14)),
        text: '',
        label: `Marcador Pág. ${page.pageNumber}${existingCount > 0 ? ` (${existingCount + 1})` : ''}`,
        color: '#dc2626',
        bgColor: 'transparent',
        kind: 'bookmark',
        iconSize: 30,
        bookmarkShape: 'ribbon',
        opacity: 0.92,
        createdAtMs: Date.now(),
      };
      onUpdatePage({ textBoxes: [...(page.textBoxes || []), newBm] });
      setOpenBookmarkId(bmId);
      return;
    }

    if (activeTool === 'handwriting-live') {
      onRequestStartLiveHandwriting?.(
        page.id,
        Math.min(LOGICAL_WIDTH - 280, Math.max(16, pt.x)),
        Math.min(LOGICAL_HEIGHT - 96, Math.max(16, pt.y))
      );
      return;
    }

    if (activeTool === 'textbox') {
      const newBox: TextBoxAnnotation = {
        id: `tb_${Date.now().toString(36)}`,
        x: Math.min(LOGICAL_WIDTH - 64, Math.max(16, pt.x)),
        y: Math.min(LOGICAL_HEIGHT - 64, Math.max(16, pt.y)),
        text: '',
        color: '#1e293b',
        bgColor: '#fef08a',
        kind: 'text',
        variant: 'postit',
        minimized: false,
        iconSize: 30,
        fontFamily: activeFontFamily,
        fontSize: 13,
      };
      onUpdatePage({ textBoxes: [...(page.textBoxes || []), newBox] });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    if (activeTool === 'snip') {
      snipDragRef.current = { startX: pt.x, startY: pt.y, currX: pt.x, currY: pt.y };
      setSnipPreviewRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      setIsDrawing(true);
      return;
    }

    if (activeTool === 'eraser') {
      setIsDrawing(true);
      setEraserHoverPt({ x: pt.x, y: pt.y });
      pointerDownMetaRef.current = { x: pt.x, y: pt.y, time: Date.now(), strokeId: null };
      const remaining = eraseStrokesAtPoint(
        page.strokes || [],
        pt,
        eraserMode,
        eraserSize,
        eraserTarget
      );
      if (remaining !== page.strokes && remaining.length !== (page.strokes || []).length) {
        onUpdatePage({ strokes: remaining });
      } else if (eraserMode === 'area' && remaining.length > 0) {
        onUpdatePage({ strokes: remaining });
      }
      return;
    }

    const strokeTool: Stroke['tool'] =
      activeTool === 'shape-interpret' ? 'pen' : (activeTool as Stroke['tool']);
    const isHL = strokeTool === 'highlighter';
    const strokeId = `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    pointerDownMetaRef.current = { x: pt.x, y: pt.y, time: Date.now(), strokeId };

    activeStrokeRef.current = {
      id: strokeId,
      tool: strokeTool,
      color: penColor,
      width: isHL ? Math.max(12, penWidth * 4.2) : penWidth,
      opacity: isHL ? highlightOpacity : 1,
      points: isHL && (highlightStyle === 'vector' || highlightStyle === 'block') ? [pt, pt] : [pt],
      ...(isHL ? { highlightStyle, behindText: highlightBehindText } : { penNib }),
    };
    setIsDrawing(true);
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isHumanTouchBlocked(e)) return;
    const pt = toLogicalCoords(e);

    if (activeTool === 'eraser') {
      setEraserHoverPt({ x: pt.x, y: pt.y });
    }

    if (!isDrawing) return;

    if (activeTool === 'snip' && snipDragRef.current) {
      snipDragRef.current.currX = pt.x;
      snipDragRef.current.currY = pt.y;
      setSnipPreviewRect({
        x: Math.min(snipDragRef.current.startX, pt.x),
        y: Math.min(snipDragRef.current.startY, pt.y),
        w: Math.abs(pt.x - snipDragRef.current.startX),
        h: Math.abs(pt.y - snipDragRef.current.startY),
      });
      return;
    }

    if (activeTool === 'eraser') {
      const currentStrokes = page.strokes || [];
      const remaining = eraseStrokesAtPoint(
        currentStrokes,
        pt,
        eraserMode,
        eraserSize,
        eraserTarget
      );
      if (
        remaining.length !== currentStrokes.length ||
        (eraserMode === 'area' &&
          remaining.some((r, idx) => r.points.length !== currentStrokes[idx]?.points.length))
      ) {
        onUpdatePage({ strokes: remaining });
      }
      return;
    }

    if (!activeStrokeRef.current) return;
    if (
      activeStrokeRef.current.tool === 'shape-rect' ||
      activeStrokeRef.current.tool === 'shape-circle' ||
      activeStrokeRef.current.tool === 'shape-arrow'
    ) {
      activeStrokeRef.current.points = [activeStrokeRef.current.points[0], pt];
    } else if (
      activeStrokeRef.current.tool === 'highlighter' &&
      activeStrokeRef.current.highlightStyle === 'vector'
    ) {
      const start = activeStrokeRef.current.points[0];
      const nearlyHorizontal =
        Math.abs(pt.y - start.y) < 14 && Math.abs(pt.x - start.x) > 32;
      const snappedEnd: StrokePoint = nearlyHorizontal
        ? { ...pt, y: start.y }
        : pt;
      activeStrokeRef.current.points = [start, snappedEnd];
    } else if (
      activeStrokeRef.current.tool === 'highlighter' &&
      activeStrokeRef.current.highlightStyle === 'block'
    ) {
      activeStrokeRef.current.points = [activeStrokeRef.current.points[0], pt];
    } else {
      const pts = activeStrokeRef.current.points;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        pts.push(pt);
      }
    }
    if (activeStrokeRef.current.tool === 'highlighter' && highlightAutoFit) {
      activeStrokeRef.current = autoFitHighlighterStroke(activeStrokeRef.current);
    }
    redraw();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    setIsDrawing(false);

    if (activeTool === 'snip' && snipDragRef.current) {
      const rect = {
        x: Math.min(snipDragRef.current.startX, snipDragRef.current.currX),
        y: Math.min(snipDragRef.current.startY, snipDragRef.current.currY),
        w: Math.abs(snipDragRef.current.currX - snipDragRef.current.startX),
        h: Math.abs(snipDragRef.current.currY - snipDragRef.current.startY),
      };
      snipDragRef.current = null;
      setSnipPreviewRect(null);
      if (rect.w > 16 && rect.h > 16) {
        void captureSnipImage(rect);
      }
      return;
    }

    const pt = toLogicalCoords(e);
    const meta = pointerDownMetaRef.current;
    pointerDownMetaRef.current = null;

    let finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (finished && finished.tool === 'highlighter' && highlightAutoFit) {
      finished = autoFitHighlighterStroke(finished);
    }

    const nextStrokes = finished
      ? [...(page.strokes || []), finished].slice(-400)
      : page.strokes || [];

    if (finished && onUpdatePage) {
      onUpdatePage({ strokes: nextStrokes });
    }

    // S-Pen Stroke Interpretation -> 2D lines-only sticker figure
    if (activeTool === 'shape-interpret' && finished) {
      interpretBufferRef.current = [...interpretBufferRef.current, finished];
      if (interpretTimerRef.current) window.clearTimeout(interpretTimerRef.current);
      interpretTimerRef.current = window.setTimeout(() => {
        interpretTimerRef.current = null;
        const buffered = interpretBufferRef.current;
        interpretBufferRef.current = [];
        if (buffered.length === 0) return;

        const figure = interpretStrokesTo2DLineSvg(buffered, penColor);
        if (!figure) return;

        const removeIds = new Set(buffered.map((s) => s.id));
        const cleanedStrokes = latestStrokesRef.current.filter((s) => !removeIds.has(s.id));
        const stickerId = `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        const stickerBox: TextBoxAnnotation = {
          id: stickerId,
          kind: 'image',
          x: figure.x,
          y: figure.y,
          width: figure.width,
          height: figure.height,
          imageData: figure.svgDataUrl,
          label: figure.label,
          text: '',
          color: penColor,
          bgColor: 'transparent',
          createdAtMs: Date.now(),
        };
        onUpdatePage({
          strokes: cleanedStrokes,
          textBoxes: [...latestTextBoxesRef.current, stickerBox],
        });
        setSelectedOverlayId(stickerId);
        onSwitchTool?.('cursor', `${figure.label} criada! (Segure 2s para copiar/colar/redimensionar)`);
      }, 720);
      return;
    }
  };

  const updateTextBox = (id: string, patch: Partial<TextBoxAnnotation>) => {
    onUpdatePage({
      textBoxes: (page.textBoxes || []).map((tb) => (tb.id === id ? { ...tb, ...patch } : tb)),
    });
  };

  const removeTextBox = (id: string) => {
    if (selectedOverlayId === id) setSelectedOverlayId(null);
    if (croppingOverlayId === id) setCroppingOverlayId(null);
    onUpdatePage({
      textBoxes: (page.textBoxes || []).filter((tb) => tb.id !== id),
    });
  };

  const findDropTargetPage = (clientX: number, clientY: number) => {
    const candidates = Array.from(document.querySelectorAll<HTMLElement>('[data-stylus-page-id]'));
    for (const el of candidates) {
      const r = el.getBoundingClientRect();
      if (clientY >= r.top && clientY <= r.bottom && clientX >= r.left - 48 && clientX <= r.right + 48) {
        const targetPageId = el.getAttribute('data-stylus-page-id') || '';
        const targetPageNumber = Number(el.getAttribute('data-stylus-page-number')) || 1;
        const targetW = Number(el.getAttribute('data-stylus-logical-w')) || LOGICAL_WIDTH;
        const targetH = Number(el.getAttribute('data-stylus-logical-h')) || LOGICAL_HEIGHT;
        return { el, rect: r, targetPageId, targetPageNumber, targetW, targetH };
      }
    }
    return null;
  };

  const finishBoxDrag = (
    e: React.PointerEvent,
    tb: TextBoxAnnotation,
    itemW: number,
    itemH: number
  ) => {
    const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
    setCrossPageTarget(null);
    setDraggingBoxId(null);
    resizeRef.current = null;
    if (drop && drop.targetPageId && drop.targetPageId !== page.id && onMoveAnnotationToPage) {
      const destX = Math.max(
        8,
        Math.min(
          drop.targetW - itemW - 8,
          ((e.clientX - drop.rect.left - dragOffsetRef.current.dx) / Math.max(1, drop.rect.width)) *
            drop.targetW
        )
      );
      const destY = Math.max(
        8,
        Math.min(
          drop.targetH - itemH - 8,
          ((e.clientY - drop.rect.top - dragOffsetRef.current.dy) / Math.max(1, drop.rect.height)) *
            drop.targetH
        )
      );
      onMoveAnnotationToPage(page.id, drop.targetPageId, tb.id, destX, destY);
      return true;
    }
    // Ensure stayed within page bounds
    const clampedX = Math.max(8, Math.min(LOGICAL_WIDTH - itemW - 8, tb.x));
    const clampedY = Math.max(8, Math.min(LOGICAL_HEIGHT - itemH - 8, tb.y));
    if (clampedX !== tb.x || clampedY !== tb.y) {
      updateTextBox(tb.id, { x: clampedX, y: clampedY });
    }
    return false;
  };

  const startCropPointer = (
    target: 'overlay' | 'bg',
    handle: 'tl' | 'tr' | 'bl' | 'br' | 'move',
    containerEl: HTMLElement,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (isHumanTouchBlocked(e)) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    cropDragRef.current = {
      target,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      containerRect: containerEl.getBoundingClientRect(),
      orig: target === 'overlay' ? { ...cropRect } : { ...bgCropRect },
    };
  };

  const moveCropPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropDragRef.current || isHumanTouchBlocked(e)) return;
    e.stopPropagation();
    const { target, handle, startX, startY, containerRect, orig } = cropDragRef.current;
    const dx = (e.clientX - startX) / Math.max(1, containerRect.width);
    const dy = (e.clientY - startY) / Math.max(1, containerRect.height);
    const minSize = 0.08;

    let next = { ...orig };
    if (handle === 'move') {
      next.x = Math.max(0, Math.min(1 - orig.w, orig.x + dx));
      next.y = Math.max(0, Math.min(1 - orig.h, orig.y + dy));
    } else if (handle === 'tl') {
      const nx = Math.max(0, Math.min(orig.x + orig.w - minSize, orig.x + dx));
      const ny = Math.max(0, Math.min(orig.y + orig.h - minSize, orig.y + dy));
      next = { x: nx, y: ny, w: orig.x + orig.w - nx, h: orig.y + orig.h - ny };
    } else if (handle === 'tr') {
      const nw = Math.max(minSize, Math.min(1 - orig.x, orig.w + dx));
      const ny = Math.max(0, Math.min(orig.y + orig.h - minSize, orig.y + dy));
      next = { x: orig.x, y: ny, w: nw, h: orig.y + orig.h - ny };
    } else if (handle === 'bl') {
      const nx = Math.max(0, Math.min(orig.x + orig.w - minSize, orig.x + dx));
      const nh = Math.max(minSize, Math.min(1 - orig.y, orig.h + dy));
      next = { x: nx, y: orig.y, w: orig.x + orig.w - nx, h: nh };
    } else if (handle === 'br') {
      const nw = Math.max(minSize, Math.min(1 - orig.x, orig.w + dx));
      const nh = Math.max(minSize, Math.min(1 - orig.y, orig.h + dy));
      next = { x: orig.x, y: orig.y, w: nw, h: nh };
    }

    if (target === 'overlay') {
      setCropRect(next);
    } else {
      setBgCropRect(next);
    }
  };

  const applyOverlayCrop = async (tb: TextBoxAnnotation) => {
    if (!tb.imageData) return;
    setApplyingCrop(true);
    try {
      const cropped = await cropImageDataUrl(tb.imageData, cropRect);
      const currW = tb.width || 260;
      const newW = Math.max(90, Math.round(currW * cropRect.w));
      const newH = Math.max(60, Math.round((newW * cropped.height) / Math.max(1, cropped.width)));
      updateTextBox(tb.id, {
        imageData: cropped.dataUrl,
        width: newW,
        height: newH,
      });
      setCroppingOverlayId(null);
    } finally {
      setApplyingCrop(false);
    }
  };

  const applyBackgroundCrop = async () => {
    if (!page.backgroundImage) return;
    setApplyingCrop(true);
    try {
      const cropped = await cropImageDataUrl(page.backgroundImage, bgCropRect);
      onUpdatePage({ backgroundImage: cropped.dataUrl });
      onCancelBackgroundCrop?.();
    } finally {
      setApplyingCrop(false);
    }
  };

  const scaledWidth = Math.round(LOGICAL_WIDTH * zoom);
  const scaledHeight = Math.round(LOGICAL_HEIGHT * zoom);

  const textNotes = (page.textBoxes || []).filter(
    (tb) => tb.kind !== 'image' && tb.kind !== 'audio' && tb.kind !== 'bookmark'
  );
  const audioPins = (page.textBoxes || []).filter((tb) => tb.kind === 'audio');
  const bookmarkPins = (page.textBoxes || []).filter((tb) => tb.kind === 'bookmark');
  const overlayImages = (page.textBoxes || []).filter((tb) => tb.kind === 'image' && tb.imageData);

  const effectivePaperStyle = page.paperStyle || paperStyle;
  const effectivePaperSpacing = page.paperSpacing ?? paperSpacing;
  const effectivePageBgColor = page.pageBgColor || notePageBgColor;
  const hasBgImage = Boolean(page.backgroundImage && !imgFailed);

  const toggleAudioPinPlayback = async (tb: TextBoxAnnotation) => {
    if (playingAudioId === tb.id && audioElRef.current) {
      if (audioElRef.current.paused) {
        await audioElRef.current.play();
      } else {
        audioElRef.current.pause();
        setPlayingAudioId(null);
      }
      return;
    }
    stopAudioPlayback();
    if (!tb.audioId) return;
    const blob = await loadAudioRecording(tb.audioId);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    audioObjUrlRef.current = url;
    const audio = new Audio(url);
    audioElRef.current = audio;
    setPlayingAudioId(tb.id);
    audio.ontimeupdate = () => {
      setAudioProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : tb.durationSec || 0,
      });
    };
    audio.onended = () => {
      stopAudioPlayback();
    };
    await audio.play();
  };

  const cancelLongHoldTimer = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartPosRef.current = null;
  };

  const pasteFromWorkspaceAt = async (x: number, y: number) => {
    setEmptyHoldMenu(null);
    if (copiedSticker) {
      const pastedId = `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const pasted: TextBoxAnnotation = {
        id: pastedId,
        kind: 'image',
        x: Math.max(8, Math.min(LOGICAL_WIDTH - copiedSticker.width - 8, x)),
        y: Math.max(8, Math.min(LOGICAL_HEIGHT - copiedSticker.height - 8, y)),
        width: copiedSticker.width,
        height: copiedSticker.height,
        imageData: copiedSticker.imageData,
        label: copiedSticker.label,
        text: '',
        color: '#0f172a',
        bgColor: 'transparent',
        createdAtMs: Date.now(),
      };
      onUpdatePage({ textBoxes: [...(page.textBoxes || []), pasted] });
      setSelectedOverlayId(pastedId);
      onShowToast?.('Figurinha / imagem colada na página!');
      return;
    }
    if (copiedTextBox) {
      const pastedId = `tb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const w = copiedTextBox.width || 240;
      const h = copiedTextBox.height || 100;
      const pasted: TextBoxAnnotation = {
        ...copiedTextBox,
        id: pastedId,
        x: Math.max(8, Math.min(LOGICAL_WIDTH - w - 8, x)),
        y: Math.max(8, Math.min(LOGICAL_HEIGHT - h - 8, y)),
        createdAtMs: Date.now(),
      };
      onUpdatePage({ textBoxes: [...(page.textBoxes || []), pasted] });
      setFocusedTextId(pastedId);
      onShowToast?.('Item colado na página!');
      return;
    }
    if (copiedStroke) {
      const b = getStrokeBounds(copiedStroke);
      const dx = x - b.x;
      const dy = y - b.y;
      const newStrokeId = `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const pastedStroke: Stroke = {
        ...translateStroke(copiedStroke, dx, dy),
        id: newStrokeId,
      };
      onUpdatePage({ strokes: [...(page.strokes || []), pastedStroke].slice(-400) });
      setSelectedStrokeId(newStrokeId);
      onShowToast?.('Traço / marcação colada na página!');
      return;
    }
    try {
      const clipText = (await navigator.clipboard?.readText?.())?.trim() || '';
      if (clipText) {
        const pastedId = `tb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
        const pasted: TextBoxAnnotation = {
          id: pastedId,
          x: Math.max(12, Math.min(LOGICAL_WIDTH - 260, x)),
          y: Math.max(12, Math.min(LOGICAL_HEIGHT - 90, y)),
          width: 250,
          height: 84,
          text: clipText,
          color: '#0f172a',
          bgColor: 'rgba(255,255,255,0.94)',
          kind: 'text',
          variant: 'text-box',
          fontFamily: activeFontFamily,
          fontSize: 13,
          createdAtMs: Date.now(),
        };
        onUpdatePage({ textBoxes: [...(page.textBoxes || []), pasted] });
        setFocusedTextId(pastedId);
        onShowToast?.('Texto da área de transferência colado!');
        return;
      }
    } catch {
      // ignore clipboard permission errors
    }
    onShowToast?.('Área de transferência vazia. Copie um texto ou item primeiro.');
  };

  const selectedStroke = selectedStrokeId
    ? (page.strokes || []).find((s) => s.id === selectedStrokeId) || null
    : null;
  const pdfTextScale = renderedPageWidth / Math.max(1, LOGICAL_WIDTH);
  const normalizedSearch = pdfSearchQuery.trim().toLowerCase();

  return (
    <div
      className="flex flex-col items-center gap-3"
      style={{ touchAction: palmRejection ? 'none' : 'auto' }}
      onTouchStart={(e) => {
        if (e.touches.length === 2 && onNavigatePage) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          const midX = (t1.clientX + t2.clientX) / 2;
          const midY = (t1.clientY + t2.clientY) / 2;
          twoFingerRef.current = {
            startMidX: midX,
            startMidY: midY,
            lastMidX: midX,
            lastMidY: midY,
            startTime: Date.now(),
          };
          e.preventDefault();
          return;
        }
        if (palmRejection && e.touches.length === 1) {
          e.preventDefault();
        }
      }}
      onTouchMove={(e) => {
        if (e.touches.length === 2 && twoFingerRef.current) {
          const t1 = e.touches[0];
          const t2 = e.touches[1];
          twoFingerRef.current.lastMidX = (t1.clientX + t2.clientX) / 2;
          twoFingerRef.current.lastMidY = (t1.clientY + t2.clientY) / 2;
          e.preventDefault();
        }
      }}
      onTouchEnd={(e) => {
        if (twoFingerRef.current && e.touches.length < 2 && onNavigatePage) {
          const gesture = twoFingerRef.current;
          twoFingerRef.current = null;
          const dx = gesture.lastMidX - gesture.startMidX;
          const dy = gesture.lastMidY - gesture.startMidY;
          const elapsed = Date.now() - gesture.startTime;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
            onNavigatePage(dx < 0 ? 'next' : 'prev');
            return;
          }
          if (elapsed < 380 && Math.hypot(dx, dy) < 22 && containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const midPageX = rect.left + rect.width / 2;
            onNavigatePage(gesture.startMidX >= midPageX ? 'next' : 'prev');
          }
        }
      }}
    >
      <div
        ref={containerRef}
        data-stylus-page-id={page.id}
        data-stylus-page-number={page.pageNumber}
        data-stylus-logical-w={LOGICAL_WIDTH}
        data-stylus-logical-h={LOGICAL_HEIGHT}
        onContextMenu={(e) => {
          if (lastPointerTypeRef.current === 'pen' || activeTool === 'cursor') {
            e.preventDefault();
          }
        }}
        onPointerDownCapture={(e) => {
          lastPointerTypeRef.current = e.pointerType;

          // Hardware S-Pen side barrel button gestures:
          // - 2 quick clicks -> Marca-texto
          // - 3 quick clicks -> Borracha
          // - 1 click + hold 2nd >= 1.8s -> Caneta
          if (isSpenBarrelEvent(e)) {
            e.preventDefault();
            e.stopPropagation();
            if (!spenBarrelDownRef.current && onSwitchTool) {
              spenBarrelDownRef.current = true;
              if (spenTapWindowTimerRef.current) {
                window.clearTimeout(spenTapWindowTimerRef.current);
                spenTapWindowTimerRef.current = null;
              }
              spenClickCountRef.current += 1;
              if (spenClickCountRef.current === 2) {
                if (spenHoldPenTimerRef.current) window.clearTimeout(spenHoldPenTimerRef.current);
                spenHoldPenTimerRef.current = window.setTimeout(() => {
                  spenHoldPenTimerRef.current = null;
                  spenClickCountRef.current = 0;
                  onSwitchTool('pen', 'Modo Caneta ativado (botão S-Pen: 1 clique + segurar 2s)');
                }, 1800);
              }
            }
            return;
          }

          if (isHumanTouchBlocked(e)) return;
          if ((e.target as HTMLElement).closest('button, input, textarea, select, [data-overlay-id], [data-stroke-overlay]')) {
            return;
          }

          // Cursor (Selecionar / Rolar) mode: hit-test strokes OR start 2s hold for empty-space Colar / Adicionar
          if (activeTool === 'cursor') {
            const pt = clientToLogical(e.clientX, e.clientY);
            const hit = hitTestStrokes(page.strokes || [], pt);
            setEmptyHoldMenu(null);
            setTextBoxMenuId(null);

            if (hit) {
              setSelectedStrokeId(hit.id);
              setStrokeMenuId(null);
              setSelectedOverlayId(null);
              const bounds = getStrokeBounds(hit);
              strokeDragRef.current = {
                id: hit.id,
                mode: 'move',
                startPt: pt,
                startClientX: e.clientX,
                startClientY: e.clientY,
                origStroke: hit,
                origBounds: bounds,
              };
              cancelLongHoldTimer();
              holdStartPosRef.current = { x: e.clientX, y: e.clientY };
              holdTimerRef.current = window.setTimeout(() => {
                holdTimerRef.current = null;
                holdStartPosRef.current = null;
                strokeDragRef.current = null;
                setStrokeMenuId(hit.id);
              }, 2000);
              return;
            }

            // Clicking empty background in cursor mode
            setSelectedStrokeId(null);
            setStrokeMenuId(null);
            setSelectedOverlayId(null);
            cancelLongHoldTimer();
            holdStartPosRef.current = { x: e.clientX, y: e.clientY };
            holdTimerRef.current = window.setTimeout(() => {
              holdTimerRef.current = null;
              holdStartPosRef.current = null;
              const selText = window.getSelection()?.toString().trim() || '';
              if (selText.length > 0) return;
              setEmptyHoldMenu({
                x: Math.max(16, Math.min(LOGICAL_WIDTH - 245, pt.x)),
                y: Math.max(16, Math.min(LOGICAL_HEIGHT - 240, pt.y)),
              });
            }, 2000);
          }
        }}
        onPointerMoveCapture={(e) => {
          if (holdStartPosRef.current) {
            if (
              Math.hypot(
                e.clientX - holdStartPosRef.current.x,
                e.clientY - holdStartPosRef.current.y
              ) > 10
            ) {
              cancelLongHoldTimer();
            }
          }
          if (activeTool === 'cursor' && strokeDragRef.current && !isHumanTouchBlocked(e)) {
            const drag = strokeDragRef.current;
            if (drag.mode === 'move') {
              if (Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY) > 5) {
                const currPt = clientToLogical(e.clientX, e.clientY);
                const dx = currPt.x - drag.startPt.x;
                const dy = currPt.y - drag.startPt.y;
                const movedStroke = translateStroke(drag.origStroke, dx, dy);
                onUpdatePage({
                  strokes: (page.strokes || []).map((s) => (s.id === drag.id ? movedStroke : s)),
                });
              }
            }
          }
        }}
        onPointerUpCapture={(e) => {
          if (spenBarrelDownRef.current) {
            spenBarrelDownRef.current = false;
            if (spenHoldPenTimerRef.current) {
              window.clearTimeout(spenHoldPenTimerRef.current);
              spenHoldPenTimerRef.current = null;
            }
            const count = spenClickCountRef.current;
            if (count >= 3 && onSwitchTool) {
              spenClickCountRef.current = 0;
              if (spenTapWindowTimerRef.current) {
                window.clearTimeout(spenTapWindowTimerRef.current);
                spenTapWindowTimerRef.current = null;
              }
              onSwitchTool('eraser', 'Borracha ativada (3 cliques no botão da S-Pen)');
            } else if (count > 0 && onSwitchTool) {
              if (spenTapWindowTimerRef.current) window.clearTimeout(spenTapWindowTimerRef.current);
              spenTapWindowTimerRef.current = window.setTimeout(() => {
                const finalCount = spenClickCountRef.current;
                spenClickCountRef.current = 0;
                spenTapWindowTimerRef.current = null;
                if (finalCount === 2) {
                  onSwitchTool('highlighter', 'Marca-texto ativado (2 cliques no botão da S-Pen)');
                }
              }, 420);
            }
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          strokeDragRef.current = null;
          cancelLongHoldTimer();
        }}
        onPointerCancelCapture={() => {
          spenBarrelDownRef.current = false;
          strokeDragRef.current = null;
          cancelLongHoldTimer();
        }}
        className={`relative rounded-xl border border-[var(--border-hairline)] shadow-sm ${
          draggingBoxId || openAudioId || openBookmarkId || emptyHoldMenu || strokeMenuId || textBoxMenuId
            ? 'overflow-visible z-30'
            : 'overflow-hidden'
        } ${palmRejection ? 'spen-lock-surface' : ''}`}
        style={{
          width: `${scaledWidth}px`,
          maxWidth: '100%',
          aspectRatio: `${LOGICAL_WIDTH} / ${LOGICAL_HEIGHT}`,
          touchAction: palmRejection ? 'none' : 'auto',
        }}
      >
        <PaperBackgroundLayer
          paperStyle={effectivePaperStyle}
          paperSpacing={effectivePaperSpacing}
          dark={isDarkTheme}
          pageBgColor={effectivePageBgColor}
          className="absolute inset-0 h-full w-full"
        />

        {draggingBoxId && crossPageTarget && (
          <div className="pointer-events-none sticky top-2 left-1/2 z-40 mx-auto w-fit rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-white shadow-md">
            Solte para mover para a Página {crossPageTarget.pageNumber}
          </div>
        )}

        {repositioningAudioId && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-40 -translate-x-1/2 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg whitespace-nowrap">
            Toque no ponto da página onde deseja posicionar o ícone de áudio
          </div>
        )}

        {/* PDF / Image Background Layer */}
        {hasBgImage && (
          <>
            <img
              src={page.backgroundImage}
              alt={`Página ${page.pageNumber}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-contain bg-white"
            />
            {effectivePaperStyle !== 'blank' && (
              <PaperBackgroundLayer
                paperStyle={effectivePaperStyle}
                paperSpacing={effectivePaperSpacing}
                dark={false}
                pageBgColor={effectivePageBgColor}
                overlayMode
                className="absolute inset-0 h-full w-full mix-blend-multiply"
              />
            )}
          </>
        )}

        {/* Direct PDF Text Selection & Search Match Overlay */}
        {page.pdfTextItems && page.pdfTextItems.length > 0 && (
          <div
            aria-label={`Texto selecionável da página ${page.pageNumber}`}
            className={`absolute inset-0 z-[5] overflow-hidden ${
              activeTool === 'cursor' || activeTool === 'text'
                ? 'pointer-events-auto select-text cursor-text'
                : 'pointer-events-none select-none'
            }`}
          >
            {page.pdfTextItems.map((span, idx) => {
              const isMatch =
                normalizedSearch.length > 0 && span.s.toLowerCase().includes(normalizedSearch);
              const isActiveMatch =
                isMatch &&
                pdfActiveMatchPageId === page.id &&
                pdfActiveMatchSpanIdx === idx;
              return (
                <span
                  key={idx}
                  data-pdf-search-match={isMatch ? `${page.id}_${idx}` : undefined}
                  style={{
                    left: `${(span.x / LOGICAL_WIDTH) * 100}%`,
                    top: `${(span.y / LOGICAL_HEIGHT) * 100}%`,
                    minWidth: `${(span.w / LOGICAL_WIDTH) * 100}%`,
                    height: `${(span.h / LOGICAL_HEIGHT) * 100}%`,
                    fontSize: `${Math.max(6, span.f * pdfTextScale)}px`,
                    lineHeight: 1.05,
                  }}
                  className={`absolute whitespace-pre text-transparent selection:bg-blue-500/35 ${
                    isActiveMatch
                      ? 'bg-orange-400/55 ring-2 ring-orange-600 rounded-[2px]'
                      : isMatch
                        ? 'bg-amber-300/45 ring-1 ring-amber-500/70 rounded-[2px]'
                        : ''
                  }`}
                >
                  {span.s}
                </span>
              );
            })}
          </div>
        )}

        {/* Stylus Vector Canvas Layer (mix-blend-multiply keeps behind-text highlighters crisp over PDF raster text) */}
        <canvas
          ref={canvasRef}
          width={LOGICAL_WIDTH}
          height={LOGICAL_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setEraserHoverPt(null)}
          style={{
            touchAction: palmRejection || isDrawingTool ? 'none' : 'pan-y',
          }}
          className={`absolute inset-0 h-full w-full mix-blend-multiply dark:mix-blend-normal ${
            activeTool === 'cursor' || activeTool === 'text'
              ? repositioningAudioId
                ? 'cursor-crosshair'
                : 'pointer-events-none'
              : activeTool === 'eraser'
                ? 'cursor-cell'
                : 'cursor-crosshair'
          }`}
        />

        {/* Selected Stroke Selection Box (Move, Resize, Format, 2s Long-Press Menu) */}
        {activeTool === 'cursor' && selectedStroke && (() => {
          const b = getStrokeBounds(selectedStroke);
          const STROKE_COLORS = ['#0f172a', '#1d4ed8', '#dc2626', '#15803d', '#9333ea', '#facc15'];
          return (
            <div
              data-stroke-overlay={selectedStroke.id}
              style={{
                left: `${(b.x / LOGICAL_WIDTH) * 100}%`,
                top: `${(b.y / LOGICAL_HEIGHT) * 100}%`,
                width: `${(b.w / LOGICAL_WIDTH) * 100}%`,
                height: `${(b.h / LOGICAL_HEIGHT) * 100}%`,
                touchAction: 'none',
              }}
              onPointerDown={(e) => {
                if (isHumanTouchBlocked(e)) return;
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                const pt = clientToLogical(e.clientX, e.clientY);
                strokeDragRef.current = {
                  id: selectedStroke.id,
                  mode: 'move',
                  startPt: pt,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origStroke: selectedStroke,
                  origBounds: b,
                };
                cancelLongHoldTimer();
                holdStartPosRef.current = { x: e.clientX, y: e.clientY };
                holdTimerRef.current = window.setTimeout(() => {
                  holdTimerRef.current = null;
                  holdStartPosRef.current = null;
                  strokeDragRef.current = null;
                  setStrokeMenuId(selectedStroke.id);
                }, 2000);
              }}
              onPointerMove={(e) => {
                if (!strokeDragRef.current || strokeDragRef.current.id !== selectedStroke.id) return;
                e.stopPropagation();
                const drag = strokeDragRef.current;
                const pt = clientToLogical(e.clientX, e.clientY);
                if (drag.mode === 'move') {
                  const dx = pt.x - drag.startPt.x;
                  const dy = pt.y - drag.startPt.y;
                  const moved = translateStroke(drag.origStroke, dx, dy);
                  onUpdatePage({
                    strokes: (page.strokes || []).map((s) => (s.id === drag.id ? moved : s)),
                  });
                } else if (drag.mode === 'resize') {
                  const nextW = Math.max(24, drag.origBounds.w + (pt.x - drag.startPt.x));
                  const nextH = Math.max(24, drag.origBounds.h + (pt.y - drag.startPt.y));
                  const scaled = scaleStrokeInBounds(drag.origStroke, drag.origBounds, nextW, nextH);
                  onUpdatePage({
                    strokes: (page.strokes || []).map((s) => (s.id === drag.id ? scaled : s)),
                  });
                }
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                strokeDragRef.current = null;
                cancelLongHoldTimer();
              }}
              className="absolute z-20 cursor-move rounded-lg border-2 border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary)]/5"
            >
              {/* Compact Inline Stroke Bar */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute -top-9 left-0 z-30 flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 shadow-md whitespace-nowrap"
              >
                <button
                  type="button"
                  onClick={() =>
                    setStrokeMenuId((curr) => (curr === selectedStroke.id ? null : selectedStroke.id))
                  }
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  title="Editar cor, espessura e opacidade da marcação"
                >
                  <Palette className="h-3 w-3 text-[var(--accent-primary)]" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCopyStroke?.(selectedStroke);
                    onShowToast?.('Marcação copiada! Segure 2s onde quiser colar.');
                  }}
                  className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  title="Copiar marcação"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const dupId = `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
                    const dup: Stroke = {
                      ...translateStroke(selectedStroke, 18, 18),
                      id: dupId,
                    };
                    onUpdatePage({ strokes: [...(page.strokes || []), dup].slice(-400) });
                    setSelectedStrokeId(dupId);
                  }}
                  className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  title="Duplicar marcação"
                >
                  <Layers className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePage({
                      strokes: (page.strokes || []).filter((s) => s.id !== selectedStroke.id),
                    });
                    setSelectedStrokeId(null);
                    setStrokeMenuId(null);
                  }}
                  className="rounded p-1 text-[var(--text-secondary)] hover:text-red-600"
                  title="Excluir marcação"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              {/* Resize Corner Handle */}
              <div
                onPointerDown={(e) => {
                  if (isHumanTouchBlocked(e)) return;
                  e.stopPropagation();
                  e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
                  const pt = clientToLogical(e.clientX, e.clientY);
                  strokeDragRef.current = {
                    id: selectedStroke.id,
                    mode: 'resize',
                    startPt: pt,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    origStroke: selectedStroke,
                    origBounds: b,
                  };
                }}
                title="Arraste para aumentar ou diminuir o tamanho"
                className="absolute -bottom-2 -right-2 z-20 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-[var(--accent-primary)] shadow"
              />

              {/* Expanded Stroke Config / Format Menu (opened via 2s hold or Editar button) */}
              {strokeMenuId === selectedStroke.id && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute left-0 top-full z-40 mt-2 w-[240px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs shadow-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Configurar Marcação / Traço
                    </span>
                    <button
                      type="button"
                      onClick={() => setStrokeMenuId(null)}
                      className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <p className="mb-1 text-[10px] font-semibold text-[var(--text-secondary)]">Cor</p>
                    <div className="flex items-center gap-1.5">
                      {STROKE_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            onUpdatePage({
                              strokes: (page.strokes || []).map((s) =>
                                s.id === selectedStroke.id ? { ...s, color: c } : s
                              ),
                            })
                          }
                          style={{ backgroundColor: c }}
                          className={`h-5 w-5 rounded-full border ${
                            selectedStroke.color === c
                              ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 border-white'
                              : 'border-black/15'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedStroke.color}
                        onChange={(e) =>
                          onUpdatePage({
                            strokes: (page.strokes || []).map((s) =>
                              s.id === selectedStroke.id ? { ...s, color: e.target.value } : s
                            ),
                          })
                        }
                        className="h-5 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
                        title="Escolher cor personalizada"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-0.5 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                      <span>Espessura</span>
                      <span className="font-mono-nums">{Math.round(selectedStroke.width)}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={40}
                      value={Math.round(selectedStroke.width)}
                      onChange={(e) =>
                        onUpdatePage({
                          strokes: (page.strokes || []).map((s) =>
                            s.id === selectedStroke.id
                              ? { ...s, width: Number(e.target.value) }
                              : s
                          ),
                        })
                      }
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </div>

                  <div>
                    <div className="mb-0.5 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                      <span>Opacidade</span>
                      <span className="font-mono-nums">
                        {Math.round((selectedStroke.opacity ?? 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={Math.round((selectedStroke.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        onUpdatePage({
                          strokes: (page.strokes || []).map((s) =>
                            s.id === selectedStroke.id
                              ? { ...s, opacity: Number(e.target.value) / 100 }
                              : s
                          ),
                        })
                      }
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Empty-Space 2-Second Long-Press Context Menu: Colar + 5 Quick-Add Tools */}
        {emptyHoldMenu && (
          <div
            data-overlay-id="empty-hold-menu"
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              left: `${(emptyHoldMenu.x / LOGICAL_WIDTH) * 100}%`,
              top: `${(emptyHoldMenu.y / LOGICAL_HEIGHT) * 100}%`,
            }}
            className="absolute z-40 w-[238px] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs shadow-2xl space-y-2"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
              <span className="font-semibold text-[var(--text-primary)]">
                Ações Rápidas no Ponto
              </span>
              <button
                type="button"
                onClick={() => {
                  setEmptyHoldMenu(null);
                  setEditingQuickAddList(false);
                }}
                className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => void pasteFromWorkspaceAt(emptyHoldMenu.x, emptyHoldMenu.y)}
              className="flex w-full items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-left font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
              title="Colar figurinha, texto ou item copiado da área de transferência"
            >
              <ClipboardPaste className="h-4 w-4 text-emerald-600" />
              <span>Colar da Área de Trabalho</span>
            </button>

            <div className="space-y-1">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Adicionar (5 atalhos)
                </span>
                {onUpdateQuickAddTools && (
                  <button
                    type="button"
                    onClick={() => setEditingQuickAddList((v) => !v)}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                    title="Escolher quais 5 opções aparecem no menu Adicionar"
                  >
                    <Settings className="h-3 w-3" />
                    {editingQuickAddList ? 'Concluir' : 'Personalizar'}
                  </button>
                )}
              </div>

              {editingQuickAddList && onUpdateQuickAddTools ? (
                <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1.5">
                  {ALL_QUICK_ADD_CATALOG.map((opt) => {
                    const active = quickAddTools.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (active) {
                            if (quickAddTools.length > 1) {
                              onUpdateQuickAddTools(quickAddTools.filter((t) => t !== opt.id));
                            }
                          } else {
                            const next = [...quickAddTools, opt.id].slice(-5);
                            onUpdateQuickAddTools(next);
                          }
                        }}
                        className={`flex w-full items-center justify-between rounded px-2 py-1 text-[11px] ${
                          active
                            ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <Check className="h-3 w-3" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-1">
                  {quickAddTools.slice(0, 5).map((toolId) => {
                    const meta = ALL_QUICK_ADD_CATALOG.find((c) => c.id === toolId);
                    const icon =
                      toolId === 'postit' ? (
                        <StickyNote className="h-3.5 w-3.5 text-amber-500" />
                      ) : toolId === 'text-box' ? (
                        <Type className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      ) : toolId === 'free-text' ? (
                        <PenTool className="h-3.5 w-3.5 text-indigo-500" />
                      ) : toolId === 'sticker' ? (
                        <Smile className="h-3.5 w-3.5 text-pink-500" />
                      ) : toolId === 'bookmark' ? (
                        <Bookmark className="h-3.5 w-3.5 text-red-500" />
                      ) : toolId === 'audio' ? (
                        <Mic className="h-3.5 w-3.5 text-rose-500" />
                      ) : toolId === 'image' ? (
                        <ImagePlus className="h-3.5 w-3.5 text-emerald-500" />
                      ) : toolId === 'shape-rect' ? (
                        <Square className="h-3.5 w-3.5 text-sky-500" />
                      ) : toolId === 'shape-arrow' ? (
                        <ArrowRight className="h-3.5 w-3.5 text-sky-500" />
                      ) : toolId === 'snip' ? (
                        <Scissors className="h-3.5 w-3.5 text-violet-500" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      );
                    return (
                      <button
                        key={toolId}
                        type="button"
                        onClick={() => {
                          const targetX = emptyHoldMenu.x;
                          const targetY = emptyHoldMenu.y;
                          setEmptyHoldMenu(null);
                          onRunQuickAdd?.(toolId, page.id, targetX, targetY);
                        }}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)]"
                      >
                        {icon}
                        <span>{meta?.label || toolId}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Circular Area Eraser Cursor Preview */}
        {activeTool === 'eraser' && eraserMode === 'area' && eraserHoverPt && (
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-red-500/80 bg-red-500/10"
            style={{
              left: `${(eraserHoverPt.x / LOGICAL_WIDTH) * 100}%`,
              top: `${(eraserHoverPt.y / LOGICAL_HEIGHT) * 100}%`,
              width: `${(eraserSize / LOGICAL_WIDTH) * 100}%`,
              height: `${(eraserSize / LOGICAL_HEIGHT) * 100}%`,
            }}
          />
        )}

        {/* Windows Snipping Tool Marquee Preview */}
        {activeTool === 'snip' && snipPreviewRect && snipPreviewRect.w > 4 && snipPreviewRect.h > 4 && (
          <div
            className="pointer-events-none absolute z-30 border-2 border-dashed border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.22)]"
            style={{
              left: `${(snipPreviewRect.x / LOGICAL_WIDTH) * 100}%`,
              top: `${(snipPreviewRect.y / LOGICAL_HEIGHT) * 100}%`,
              width: `${(snipPreviewRect.w / LOGICAL_WIDTH) * 100}%`,
              height: `${(snipPreviewRect.h / LOGICAL_HEIGHT) * 100}%`,
            }}
          />
        )}

        {/* Overlay Images & 2D Stickers placed directly on PDF/Stylus page (2s Hold Menu + Direct Resize + Crop + Editor) */}
        {overlayImages.map((imgBox) => {
          const isSelected = selectedOverlayId === imgBox.id;
          const isStickerMenuOpen = stickerMenuId === imgBox.id;
          const isCropping = croppingOverlayId === imgBox.id;
          const w = imgBox.width || 240;
          const h = imgBox.height || 180;

          return (
            <div
              key={imgBox.id}
              data-overlay-id={imgBox.id}
              style={{
                left: `${(imgBox.x / LOGICAL_WIDTH) * 100}%`,
                top: `${(imgBox.y / LOGICAL_HEIGHT) * 100}%`,
                width: `${(w / LOGICAL_WIDTH) * 100}%`,
                height: `${(h / LOGICAL_HEIGHT) * 100}%`,
                touchAction: palmRejection ? 'none' : 'auto',
              }}
              onPointerDown={(e) => {
                if (isHumanTouchBlocked(e)) return;
                if (isDrawingTool) return;
                e.stopPropagation();
                setSelectedOverlayId(imgBox.id);
                if (stickerMenuId && stickerMenuId !== imgBox.id) {
                  setStickerMenuId(null);
                }
                if (isCropping) return;

                // Start 2-second hold timer for sticker Copy / Paste / Edit Size menu
                cancelStickerHold();
                stickerHoldStartRef.current = { id: imgBox.id, x: e.clientX, y: e.clientY };
                stickerHoldTimerRef.current = window.setTimeout(() => {
                  stickerHoldTimerRef.current = null;
                  stickerHoldStartRef.current = null;
                  setDraggingBoxId(null);
                  setStickerMenuId(imgBox.id);
                }, 2000);

                const parent = containerRef.current;
                if (!parent) return;
                const boxRect = e.currentTarget.getBoundingClientRect();
                e.currentTarget.setPointerCapture(e.pointerId);
                dragOffsetRef.current = {
                  dx: e.clientX - boxRect.left,
                  dy: e.clientY - boxRect.top,
                };
                setDraggingBoxId(imgBox.id);
              }}
              onPointerMove={(e) => {
                if (isHumanTouchBlocked(e)) return;
                if (
                  stickerHoldStartRef.current &&
                  stickerHoldStartRef.current.id === imgBox.id &&
                  Math.hypot(
                    e.clientX - stickerHoldStartRef.current.x,
                    e.clientY - stickerHoldStartRef.current.y
                  ) > 8
                ) {
                  cancelStickerHold();
                }

                if (resizeRef.current?.id === imgBox.id && containerRef.current) {
                  e.stopPropagation();
                  const pRect = containerRef.current.getBoundingClientRect();
                  const scaleX = LOGICAL_WIDTH / pRect.width;
                  const scaleY = LOGICAL_HEIGHT / pRect.height;
                  const dx = (e.clientX - resizeRef.current.startX) * scaleX;
                  const dy = (e.clientY - resizeRef.current.startY) * scaleY;
                  updateTextBox(imgBox.id, {
                    width: Math.max(40, Math.min(LOGICAL_WIDTH - imgBox.x - 10, Math.round(resizeRef.current.origW + dx))),
                    height: Math.max(40, Math.min(LOGICAL_HEIGHT - imgBox.y - 10, Math.round(resizeRef.current.origH + dy))),
                  });
                  return;
                }
                if (draggingBoxId !== imgBox.id || !containerRef.current) return;
                e.stopPropagation();
                const rect = containerRef.current.getBoundingClientRect();
                const nx = ((e.clientX - rect.left - dragOffsetRef.current.dx) / rect.width) * LOGICAL_WIDTH;
                const ny = ((e.clientY - rect.top - dragOffsetRef.current.dy) / rect.height) * LOGICAL_HEIGHT;
                const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
                if (drop && drop.targetPageId !== page.id) {
                  setCrossPageTarget({ pageId: drop.targetPageId, pageNumber: drop.targetPageNumber });
                } else {
                  setCrossPageTarget(null);
                }
                updateTextBox(imgBox.id, {
                  x: Math.max(8, Math.min(LOGICAL_WIDTH - w - 8, nx)),
                  y: continuousMode && onMoveAnnotationToPage ? ny : Math.max(8, Math.min(LOGICAL_HEIGHT - h - 8, ny)),
                });
              }}
              onPointerUp={(e) => {
                cancelStickerHold();
                finishBoxDrag(e, imgBox, w, h);
              }}
              onPointerCancel={() => cancelStickerHold()}
              title={
                imgBox.label?.startsWith('Figurinha')
                  ? `${imgBox.label} — Segure 2s para Copiar, Colar ou Editar Tamanho`
                  : imgBox.label || 'Imagem no documento (arraste ou redimensione)'
              }
              className={`absolute select-none ${isStickerMenuOpen ? 'z-30' : 'z-10'} ${
                isSelected ? 'ring-2 ring-[var(--accent-primary)] shadow-md' : 'hover:ring-1 hover:ring-slate-400'
              } ${
                isDrawingTool
                  ? 'pointer-events-none'
                  : 'cursor-move'
              }`}
            >
              <img
                src={imgBox.imageData}
                alt={imgBox.label || 'Imagem no documento'}
                draggable={false}
                className="h-full w-full rounded object-fill pointer-events-none"
              />

              {/* 2-Second Long-Press Sticker Context Menu (Copiar, Colar, Editar Tamanho) */}
              {isStickerMenuOpen && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute left-0 top-full z-40 mt-2 w-[236px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 shadow-2xl text-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-1.5">
                    <span className="font-semibold text-[var(--text-primary)] truncate">
                      {imgBox.label || 'Figurinha / Imagem'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStickerMenuId(null)}
                      title="Fechar menu da figurinha"
                      className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (imgBox.imageData) {
                          onCopySticker?.({
                            imageData: imgBox.imageData,
                            label: imgBox.label || 'Figurinha 2D',
                            width: Math.round(w),
                            height: Math.round(h),
                          });
                        }
                        setStickerMenuId(null);
                      }}
                      title="Copiar esta figurinha para colar em qualquer ponto ou página"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copiar
                    </button>

                    <button
                      type="button"
                      disabled={!copiedSticker}
                      onClick={() => {
                        if (!copiedSticker) return;
                        const pastedId = `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
                        const pasted: TextBoxAnnotation = {
                          id: pastedId,
                          kind: 'image',
                          x: Math.min(LOGICAL_WIDTH - copiedSticker.width - 12, imgBox.x + 28),
                          y: Math.min(LOGICAL_HEIGHT - copiedSticker.height - 12, imgBox.y + 28),
                          width: copiedSticker.width,
                          height: copiedSticker.height,
                          imageData: copiedSticker.imageData,
                          label: copiedSticker.label,
                          text: '',
                          color: imgBox.color || '#0f172a',
                          bgColor: 'transparent',
                          createdAtMs: Date.now(),
                        };
                        onUpdatePage({ textBoxes: [...(page.textBoxes || []), pasted] });
                        setStickerMenuId(null);
                        setSelectedOverlayId(pastedId);
                      }}
                      title="Colar figurinha copiada próxima a esta"
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40"
                    >
                      <ClipboardPaste className="h-3.5 w-3.5 text-emerald-600" />
                      Colar
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                      <span className="flex items-center gap-1 font-semibold">
                        <Maximize2 className="h-3 w-3 text-[var(--accent-primary)]" />
                        Editar Tamanho
                      </span>
                      <span className="font-mono-nums">
                        {Math.round(w)}×{Math.round(h)}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={40}
                      max={380}
                      step={4}
                      value={Math.round(w)}
                      onChange={(e) => {
                        const nextW = Number(e.target.value);
                        const ratio = h / Math.max(1, w);
                        updateTextBox(imgBox.id, {
                          width: nextW,
                          height: Math.max(40, Math.round(nextW * ratio)),
                        });
                      }}
                      title="Ajustar largura e altura proporcional da figurinha"
                      className="w-full accent-[var(--accent-primary)]"
                    />
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { label: 'Pequeno', size: 64 },
                        { label: 'Médio', size: 100 },
                        { label: 'Grande', size: 156 },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            const ratio = h / Math.max(1, w);
                            updateTextBox(imgBox.id, {
                              width: preset.size,
                              height: Math.max(40, Math.round(preset.size * ratio)),
                            });
                          }}
                          className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-1 text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Compact Inline Toolbar above selected image */}
              {isSelected && !isStickerMenuOpen && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute -top-9 left-0 z-20 flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 shadow-md whitespace-nowrap"
                >
                  {!isCropping ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setStickerMenuId(imgBox.id);
                        }}
                        className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                        title="Copiar, colar ou editar tamanho da figurinha/imagem (também via toque contínuo de 2s)"
                      >
                        <Copy className="h-3 w-3 text-[var(--accent-primary)]" />
                        Copiar / Tam.
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
                          setCroppingOverlayId(imgBox.id);
                        }}
                        className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                        title="Recortar diretamente no PDF"
                      >
                        <Crop className="h-3 w-3 text-[var(--accent-primary)]" />
                        Recortar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenImageEditor({
                            source: 'page-overlay',
                            noteId,
                            pageId: page.id,
                            overlayId: imgBox.id,
                            src: imgBox.imageData!,
                            label: imgBox.label || `Imagem Pág. ${page.pageNumber}`,
                          })
                        }
                        className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                        title="Abrir edição avançada em nova aba"
                      >
                        <Sliders className="h-3 w-3" />
                        Edição Avançada
                      </button>
                      {totalPages > 1 && onMoveAnnotationStep && (
                        <>
                          <button
                            type="button"
                            disabled={pageIndex <= 0}
                            onClick={() => onMoveAnnotationStep(page.id, 'prev', imgBox.id)}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                            title="Mover imagem para página anterior"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={pageIndex >= totalPages - 1}
                            onClick={() => onMoveAnnotationStep(page.id, 'next', imgBox.id)}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                            title="Mover imagem para próxima página"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => removeTextBox(imgBox.id)}
                        className="rounded p-1 text-slate-500 hover:text-red-600"
                        title="Remover imagem"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={applyingCrop}
                        onClick={() => applyOverlayCrop(imgBox)}
                        className="flex items-center gap-1 rounded bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        Aplicar
                      </button>
                      <button
                        type="button"
                        onClick={() => setCroppingOverlayId(null)}
                        className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <X className="h-3 w-3" />
                        Cancelar
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* Direct Resize Handle (bottom-right) */}
              {isSelected && !isCropping && (
                <div
                  onPointerDown={(e) => {
                    if (isHumanTouchBlocked(e)) return;
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    resizeRef.current = {
                      id: imgBox.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origW: w,
                      origH: h,
                    };
                  }}
                  title="Arraste para redimensionar diretamente no PDF"
                  className="absolute -bottom-2 -right-2 z-20 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-[var(--accent-primary)] shadow"
                />
              )}

              {/* Inline Direct Crop Overlay */}
              {isCropping && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute inset-0 z-10 bg-black/45"
                >
                  <div
                    onPointerDown={(e) => {
                      const parent = e.currentTarget.parentElement;
                      if (parent) startCropPointer('overlay', 'move', parent, e);
                    }}
                    onPointerMove={moveCropPointer}
                    onPointerUp={() => {
                      cropDragRef.current = null;
                    }}
                    style={{
                      left: `${cropRect.x * 100}%`,
                      top: `${cropRect.y * 100}%`,
                      width: `${cropRect.w * 100}%`,
                      height: `${cropRect.h * 100}%`,
                      touchAction: 'none',
                    }}
                    className="absolute border-2 border-white cursor-move"
                  >
                    {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
                      <div
                        key={corner}
                        onPointerDown={(e) => {
                          const parent = e.currentTarget.parentElement?.parentElement;
                          if (parent) startCropPointer('overlay', corner, parent, e);
                        }}
                        onPointerMove={moveCropPointer}
                        onPointerUp={() => {
                          cropDragRef.current = null;
                        }}
                        style={{ touchAction: 'none' }}
                        className={`absolute h-3.5 w-3.5 rounded-sm border border-slate-800 bg-white ${
                          corner === 'tl'
                            ? '-left-1.5 -top-1.5 cursor-nwse-resize'
                            : corner === 'tr'
                              ? '-right-1.5 -top-1.5 cursor-nesw-resize'
                              : corner === 'bl'
                                ? '-left-1.5 -bottom-1.5 cursor-nesw-resize'
                                : '-right-1.5 -bottom-1.5 cursor-nwse-resize'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Minimalist Audio Recording Pins on PDF/Page */}
        {audioPins.map((tb) => {
          const iconSize = Math.max(24, Math.min(48, tb.iconSize || 32));
          const isOpen = openAudioId === tb.id;
          const isPlaying = playingAudioId === tb.id;
          const allowAudioPointer =
            activeTool === 'cursor' || activeTool === 'text' || activeTool === 'audio';

          return (
            <div
              key={tb.id}
              style={{
                left: `${(tb.x / LOGICAL_WIDTH) * 100}%`,
                top: `${(tb.y / LOGICAL_HEIGHT) * 100}%`,
                touchAction: palmRejection ? 'none' : 'auto',
              }}
              className={`absolute z-20 select-none ${allowAudioPointer ? '' : 'pointer-events-none'}`}
            >
              {/* Minimalist Circular Pin Icon */}
              <button
                type="button"
                title={`${tb.label || 'Áudio explicativo'} (${formatAudioDuration(tb.durationSec || 0)})`}
                style={{ width: `${iconSize}px`, height: `${iconSize}px` }}
                onPointerDown={(e) => {
                  if (isHumanTouchBlocked(e) || !allowAudioPointer) return;
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  dragOffsetRef.current = {
                    dx: e.clientX - rect.left,
                    dy: e.clientY - rect.top,
                  };
                  iconDragMetaRef.current = {
                    id: tb.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    moved: false,
                  };
                  setDraggingBoxId(tb.id);
                }}
                onPointerMove={(e) => {
                  if (isHumanTouchBlocked(e)) return;
                  if (draggingBoxId !== tb.id || !containerRef.current) return;
                  e.stopPropagation();
                  if (
                    iconDragMetaRef.current?.id === tb.id &&
                    Math.hypot(
                      e.clientX - iconDragMetaRef.current.startClientX,
                      e.clientY - iconDragMetaRef.current.startClientY
                    ) > 5
                  ) {
                    iconDragMetaRef.current.moved = true;
                  }
                  const parentRect = containerRef.current.getBoundingClientRect();
                  const nx =
                    ((e.clientX - parentRect.left - dragOffsetRef.current.dx) / parentRect.width) *
                    LOGICAL_WIDTH;
                  const ny =
                    ((e.clientY - parentRect.top - dragOffsetRef.current.dy) / parentRect.height) *
                    LOGICAL_HEIGHT;
                  const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
                  if (drop && drop.targetPageId !== page.id) {
                    setCrossPageTarget({ pageId: drop.targetPageId, pageNumber: drop.targetPageNumber });
                  } else {
                    setCrossPageTarget(null);
                  }
                  updateTextBox(tb.id, {
                    x: Math.max(8, Math.min(LOGICAL_WIDTH - iconSize - 8, nx)),
                    y: continuousMode && onMoveAnnotationToPage
                      ? ny
                      : Math.max(8, Math.min(LOGICAL_HEIGHT - iconSize - 8, ny)),
                  });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  const wasClick =
                    iconDragMetaRef.current?.id === tb.id && !iconDragMetaRef.current.moved;
                  iconDragMetaRef.current = null;
                  if (wasClick) {
                    setDraggingBoxId(null);
                    setCrossPageTarget(null);
                    setOpenAudioId((curr) => (curr === tb.id ? null : tb.id));
                  } else {
                    finishBoxDrag(e, tb, iconSize, iconSize);
                  }
                }}
                className={`flex items-center justify-center rounded-full border shadow-md transition-transform hover:scale-110 ${
                  isPlaying
                    ? 'border-white bg-red-600 text-white animate-pulse'
                    : isOpen
                      ? 'border-white bg-[var(--accent-primary)] text-white'
                      : 'border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                }`}
              >
                <Volume2 className="h-[55%] w-[55%] pointer-events-none" />
              </button>

              {/* Minimalist Audio Popover (Play, Pause, Rename, Move, Delete) */}
              {isOpen && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="mt-1.5 w-[240px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 shadow-xl text-xs"
                >
                  <div className="mb-2 flex items-center justify-between gap-1.5">
                    {editingAudioNameId === tb.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          updateTextBox(tb.id, {
                            label: audioNameDraft.trim() || `Explicação Pág. ${page.pageNumber}`,
                          });
                          setEditingAudioNameId(null);
                        }}
                        className="flex flex-1 items-center gap-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={audioNameDraft}
                          onChange={(e) => setAudioNameDraft(e.target.value)}
                          className="min-w-0 flex-1 rounded border border-[var(--accent-primary)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[11px] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded bg-[var(--accent-primary)] p-1 text-white"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-center gap-1">
                        <span className="truncate font-semibold text-[var(--text-primary)]">
                          {tb.label || `Áudio Pág. ${page.pageNumber}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAudioNameId(tb.id);
                            setAudioNameDraft(tb.label || `Explicação Pág. ${page.pageNumber}`);
                          }}
                          title="Renomear gravação"
                          className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpenAudioId(null)}
                      className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Play / Pause & Progress */}
                  <div className="mb-2 flex items-center gap-2 rounded-lg bg-[var(--bg-canvas)] p-2">
                    <button
                      type="button"
                      onClick={() => void toggleAudioPinPlayback(tb)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white hover:opacity-95"
                      title={isPlaying ? 'Pausar' : 'Reproduzir'}
                    >
                      {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full bg-[var(--accent-primary)] transition-all"
                          style={{
                            width: `${
                              isPlaying && audioProgress.duration > 0
                                ? Math.min(100, (audioProgress.current / audioProgress.duration) * 100)
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <div className="font-mono-nums text-[10px] text-[var(--text-secondary)]">
                        {isPlaying
                          ? `${formatAudioDuration(audioProgress.current)} / ${formatAudioDuration(
                              audioProgress.duration || tb.durationSec || 0
                            )}`
                          : formatAudioDuration(tb.durationSec || 0)}
                      </div>
                    </div>
                  </div>

                  {/* Move, Resize Icon & Delete */}
                  <div className="flex items-center justify-between gap-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenAudioId(null);
                        setRepositioningAudioId(tb.id);
                      }}
                      className="flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-1 font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                      title="Clique e depois toque na posição desejada do PDF"
                    >
                      <Move className="h-3 w-3 text-[var(--accent-primary)]" />
                      Mover Posição
                    </button>
                    <div className="flex items-center gap-0.5">
                      {totalPages > 1 && onMoveAnnotationStep && (
                        <>
                          <button
                            type="button"
                            disabled={pageIndex <= 0}
                            onClick={() => onMoveAnnotationStep(page.id, 'prev', tb.id)}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                            title="Página anterior"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={pageIndex >= totalPages - 1}
                            onClick={() => onMoveAnnotationStep(page.id, 'next', tb.id)}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                            title="Próxima página"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (isPlaying) stopAudioPlayback();
                          setOpenAudioId(null);
                          if (onDeleteAudioBox) {
                            onDeleteAudioBox(page.id, tb.id, tb.audioId);
                          } else {
                            removeTextBox(tb.id);
                          }
                        }}
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-red-600"
                        title="Excluir gravação"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Visual Page Bookmarks (Marcadores configuráveis por forma, tamanho, cor e transparência) */}
        {bookmarkPins.map((tb) => {
          const iconSize = Math.max(20, Math.min(52, tb.iconSize || 30));
          const bmColor = tb.color || '#dc2626';
          const bmShape: BookmarkShape = tb.bookmarkShape || 'ribbon';
          const bmOpacity = typeof tb.opacity === 'number' ? Math.max(0.25, Math.min(1, tb.opacity)) : 0.92;
          const isOpen = openBookmarkId === tb.id;
          const isHighlighted = highlightedBookmarkId === tb.id;
          const allowBmPointer =
            activeTool === 'cursor' || activeTool === 'text' || activeTool === 'bookmark';

          const ShapeIcon =
            bmShape === 'flag'
              ? Flag
              : bmShape === 'tag'
                ? Tag
                : bmShape === 'star'
                  ? Star
                  : Bookmark;

          return (
            <div
              key={tb.id}
              style={{
                left: `${(tb.x / LOGICAL_WIDTH) * 100}%`,
                top: `${(tb.y / LOGICAL_HEIGHT) * 100}%`,
                touchAction: palmRejection ? 'none' : 'auto',
              }}
              className={`absolute z-20 select-none ${allowBmPointer ? '' : 'pointer-events-none'}`}
            >
              <button
                type="button"
                title={tb.label || `Marcador Pág. ${page.pageNumber}`}
                style={{
                  width: `${iconSize}px`,
                  height: `${iconSize}px`,
                  color: bmColor,
                  opacity: isOpen ? 1 : bmOpacity,
                }}
                onPointerDown={(e) => {
                  if (isHumanTouchBlocked(e) || !allowBmPointer) return;
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  const rect = e.currentTarget.getBoundingClientRect();
                  dragOffsetRef.current = {
                    dx: e.clientX - rect.left,
                    dy: e.clientY - rect.top,
                  };
                  iconDragMetaRef.current = {
                    id: tb.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    moved: false,
                  };
                  setDraggingBoxId(tb.id);
                }}
                onPointerMove={(e) => {
                  if (isHumanTouchBlocked(e)) return;
                  if (draggingBoxId !== tb.id || !containerRef.current) return;
                  e.stopPropagation();
                  if (
                    iconDragMetaRef.current?.id === tb.id &&
                    Math.hypot(
                      e.clientX - iconDragMetaRef.current.startClientX,
                      e.clientY - iconDragMetaRef.current.startClientY
                    ) > 5
                  ) {
                    iconDragMetaRef.current.moved = true;
                  }
                  const parentRect = containerRef.current.getBoundingClientRect();
                  const nx =
                    ((e.clientX - parentRect.left - dragOffsetRef.current.dx) / parentRect.width) *
                    LOGICAL_WIDTH;
                  const ny =
                    ((e.clientY - parentRect.top - dragOffsetRef.current.dy) / parentRect.height) *
                    LOGICAL_HEIGHT;
                  const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
                  if (drop && drop.targetPageId !== page.id) {
                    setCrossPageTarget({ pageId: drop.targetPageId, pageNumber: drop.targetPageNumber });
                  } else {
                    setCrossPageTarget(null);
                  }
                  updateTextBox(tb.id, {
                    x: Math.max(8, Math.min(LOGICAL_WIDTH - iconSize - 8, nx)),
                    y: continuousMode && onMoveAnnotationToPage
                      ? ny
                      : Math.max(8, Math.min(LOGICAL_HEIGHT - iconSize - 8, ny)),
                  });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  const wasClick =
                    iconDragMetaRef.current?.id === tb.id && !iconDragMetaRef.current.moved;
                  iconDragMetaRef.current = null;
                  if (wasClick) {
                    setDraggingBoxId(null);
                    setCrossPageTarget(null);
                    setOpenBookmarkId((curr) => (curr === tb.id ? null : tb.id));
                  } else {
                    finishBoxDrag(e, tb, iconSize, iconSize);
                  }
                }}
                className={`flex items-center justify-center rounded-md transition-transform hover:scale-110 ${
                  isHighlighted ? 'ring-4 ring-amber-400 animate-pulse bg-white/80' : 'drop-shadow-sm'
                }`}
              >
                <ShapeIcon
                  className="h-[88%] w-[88%] pointer-events-none"
                  fill="currentColor"
                  strokeWidth={1.6}
                />
              </button>

              {isOpen && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="mt-1.5 w-[245px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 shadow-xl text-xs space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                      Editar Marcador
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenBookmarkId(null)}
                      className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-semibold text-[var(--text-secondary)]">
                      Título na lista de marcadores
                    </label>
                    <input
                      type="text"
                      value={tb.label || ''}
                      onChange={(e) => updateTextBox(tb.id, { label: e.target.value })}
                      placeholder={`Marcador Pág. ${page.pageNumber}`}
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-semibold text-[var(--text-secondary)]">
                      Formato
                    </label>
                    <div className="grid grid-cols-4 gap-1">
                      {BOOKMARK_SHAPES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => updateTextBox(tb.id, { bookmarkShape: s.id })}
                          className={`rounded-md border px-1.5 py-1 text-[10px] font-medium ${
                            bmShape === s.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-semibold text-[var(--text-secondary)]">
                      Cor
                    </label>
                    <div className="flex items-center gap-1.5">
                      {BOOKMARK_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateTextBox(tb.id, { color: c })}
                          style={{ backgroundColor: c }}
                          className={`h-5 w-5 rounded-md border ${
                            bmColor === c ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1 border-white' : 'border-black/15'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={bmColor}
                        onChange={(e) => updateTextBox(tb.id, { color: e.target.value })}
                        className="h-5 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
                        title="Cor personalizada"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="mb-0.5 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                        <span>Tamanho</span>
                        <span className="font-mono-nums">{iconSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={52}
                        value={iconSize}
                        onChange={(e) => updateTextBox(tb.id, { iconSize: Number(e.target.value) })}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <div className="mb-0.5 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                        <span>Opacidade</span>
                        <span className="font-mono-nums">{Math.round(bmOpacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={25}
                        max={100}
                        value={Math.round(bmOpacity * 100)}
                        onChange={(e) => updateTextBox(tb.id, { opacity: Number(e.target.value) / 100 })}
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)]">
                    <div className="flex items-center gap-1">
                      {totalPages > 1 && onMoveAnnotationStep && (
                        <>
                          <button
                            type="button"
                            disabled={pageIndex <= 0}
                            onClick={() => onMoveAnnotationStep(page.id, 'prev', tb.id)}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                            title="Mover para página anterior"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={pageIndex >= totalPages - 1}
                            onClick={() => onMoveAnnotationStep(page.id, 'next', tb.id)}
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                            title="Mover para próxima página"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenBookmarkId(null);
                        removeTextBox(tb.id);
                      }}
                      className="flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Floating Sticky Notes (Minimizable Post-its), Free Digital Text & Rich Resizable Text Boxes */}
        {textNotes.map((tb) => {
          const isPostit = tb.variant === 'postit';
          const isFreeText = tb.variant === 'free-text';
          const isMinimized = isPostit && tb.minimized !== false;
          const iconSize = Math.max(20, Math.min(52, tb.iconSize || 30));
          const textFont = tb.fontFamily || activeFontFamily;
          const textSize = Math.max(11, Math.min(36, tb.fontSize || (isFreeText ? 18 : 13)));
          const postitColors = ['#fef08a', '#bbf7d0', '#bae6fd', '#fbcfe8', '#ddd6fe', '#fed7aa'];
          const allowNotePointer =
            activeTool === 'cursor' ||
            activeTool === 'text' ||
            activeTool === 'textbox' ||
            activeTool === 'handwriting-live';

          if (isPostit && isMinimized) {
            return (
              <div
                key={tb.id}
                role="button"
                tabIndex={0}
                title={
                  tb.text.trim()
                    ? `${tb.text.trim().slice(0, 90)}${tb.text.trim().length > 90 ? '...' : ''} (Clique para abrir ou arraste)`
                    : 'Nota adesiva minimizada (Clique para abrir ou arraste)'
                }
                style={{
                  left: `${(tb.x / LOGICAL_WIDTH) * 100}%`,
                  top: `${(tb.y / LOGICAL_HEIGHT) * 100}%`,
                  width: `${iconSize}px`,
                  height: `${iconSize}px`,
                  backgroundColor: tb.bgColor || '#fef08a',
                  touchAction: palmRejection ? 'none' : 'auto',
                }}
                onPointerDown={(e) => {
                  if (isHumanTouchBlocked(e) || !allowNotePointer) return;
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  cancelItemHold();
                  itemHoldStartRef.current = { x: e.clientX, y: e.clientY };
                  itemHoldTimerRef.current = window.setTimeout(() => {
                    itemHoldTimerRef.current = null;
                    itemHoldStartRef.current = null;
                    setDraggingBoxId(null);
                    updateTextBox(tb.id, { minimized: false });
                    setTextBoxMenuId(tb.id);
                  }, 2000);
                  const rect = e.currentTarget.getBoundingClientRect();
                  dragOffsetRef.current = {
                    dx: e.clientX - rect.left,
                    dy: e.clientY - rect.top,
                  };
                  iconDragMetaRef.current = {
                    id: tb.id,
                    startClientX: e.clientX,
                    startClientY: e.clientY,
                    moved: false,
                  };
                  setDraggingBoxId(tb.id);
                }}
                onPointerMove={(e) => {
                  if (isHumanTouchBlocked(e)) return;
                  if (
                    itemHoldStartRef.current &&
                    Math.hypot(
                      e.clientX - itemHoldStartRef.current.x,
                      e.clientY - itemHoldStartRef.current.y
                    ) > 6
                  ) {
                    cancelItemHold();
                  }
                  if (draggingBoxId !== tb.id || !containerRef.current) return;
                  e.stopPropagation();
                  if (
                    iconDragMetaRef.current &&
                    iconDragMetaRef.current.id === tb.id &&
                    Math.hypot(
                      e.clientX - iconDragMetaRef.current.startClientX,
                      e.clientY - iconDragMetaRef.current.startClientY
                    ) > 5
                  ) {
                    iconDragMetaRef.current.moved = true;
                  }
                  const parentRect = containerRef.current.getBoundingClientRect();
                  const nx =
                    ((e.clientX - parentRect.left - dragOffsetRef.current.dx) / parentRect.width) *
                    LOGICAL_WIDTH;
                  const ny =
                    ((e.clientY - parentRect.top - dragOffsetRef.current.dy) / parentRect.height) *
                    LOGICAL_HEIGHT;
                  const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
                  if (drop && drop.targetPageId !== page.id) {
                    setCrossPageTarget({ pageId: drop.targetPageId, pageNumber: drop.targetPageNumber });
                  } else {
                    setCrossPageTarget(null);
                  }
                  updateTextBox(tb.id, {
                    x: Math.max(8, Math.min(LOGICAL_WIDTH - iconSize - 8, nx)),
                    y: continuousMode && onMoveAnnotationToPage
                      ? ny
                      : Math.max(8, Math.min(LOGICAL_HEIGHT - iconSize - 8, ny)),
                  });
                }}
                onPointerUp={(e) => {
                  cancelItemHold();
                  e.stopPropagation();
                  const wasClick =
                    iconDragMetaRef.current?.id === tb.id && !iconDragMetaRef.current.moved;
                  iconDragMetaRef.current = null;
                  if (wasClick) {
                    setDraggingBoxId(null);
                    setCrossPageTarget(null);
                    updateTextBox(tb.id, { minimized: false });
                  } else {
                    finishBoxDrag(e, tb, iconSize, iconSize);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    updateTextBox(tb.id, { minimized: false });
                  }
                }}
                className={`absolute z-10 flex items-center justify-center rounded-md border border-black/15 shadow-sm transition-transform hover:scale-110 select-none ${
                  allowNotePointer ? 'cursor-pointer' : 'pointer-events-none opacity-85'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-[62%] w-[62%] text-slate-800/80 pointer-events-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z" />
                  <path d="M15 3v6h6" />
                </svg>
                {tb.text.trim().length > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[var(--accent-primary)] ring-1 ring-white"
                  />
                )}
              </div>
            );
          }

          if (isPostit) {
            const clampedLeft = Math.min(LOGICAL_WIDTH - 255, Math.max(8, tb.x));
            const clampedTop = Math.min(LOGICAL_HEIGHT - 220, Math.max(8, tb.y));
            return (
              <div
                key={tb.id}
                style={{
                  left: `${(clampedLeft / LOGICAL_WIDTH) * 100}%`,
                  top: `${(clampedTop / LOGICAL_HEIGHT) * 100}%`,
                  backgroundColor: tb.bgColor || '#fef08a',
                  color: tb.color || '#1e293b',
                  touchAction: palmRejection ? 'none' : 'auto',
                }}
                className={`absolute z-20 w-[240px] rounded-xl border border-black/15 p-2.5 shadow-lg ${
                  allowNotePointer ? '' : 'pointer-events-none'
                }`}
                onPointerMove={(e) => {
                  if (isHumanTouchBlocked(e)) return;
                  if (draggingBoxId !== tb.id || !containerRef.current) return;
                  const parentRect = containerRef.current.getBoundingClientRect();
                  const nx =
                    ((e.clientX - parentRect.left - dragOffsetRef.current.dx) / parentRect.width) *
                    LOGICAL_WIDTH;
                  const ny =
                    ((e.clientY - parentRect.top - dragOffsetRef.current.dy) / parentRect.height) *
                    LOGICAL_HEIGHT;
                  const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
                  if (drop && drop.targetPageId !== page.id) {
                    setCrossPageTarget({ pageId: drop.targetPageId, pageNumber: drop.targetPageNumber });
                  } else {
                    setCrossPageTarget(null);
                  }
                  updateTextBox(tb.id, {
                    x: Math.max(8, Math.min(LOGICAL_WIDTH - 250, nx)),
                    y: continuousMode && onMoveAnnotationToPage
                      ? ny
                      : Math.max(8, Math.min(LOGICAL_HEIGHT - 190, ny)),
                  });
                }}
                onPointerUp={(e) => {
                  finishBoxDrag(e, tb, 240, 180);
                }}
              >
                <div className="mb-2 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      if (isHumanTouchBlocked(e)) return;
                      e.stopPropagation();
                      e.currentTarget.parentElement?.parentElement?.setPointerCapture(e.pointerId);
                      const rect = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect();
                      dragOffsetRef.current = {
                        dx: e.clientX - rect.left,
                        dy: e.clientY - rect.top,
                      };
                      setDraggingBoxId(tb.id);
                    }}
                    className="cursor-grab text-slate-600 hover:text-slate-900"
                    title="Arrastar nota adesiva (inclusive para outra página)"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    {postitColors.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateTextBox(tb.id, { bgColor: c })}
                        aria-label={`Cor do post-it ${c}`}
                        className={`h-3.5 w-3.5 rounded-full border ${
                          tb.bgColor === c ? 'border-slate-900 scale-110' : 'border-black/20'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-0.5">
                    {totalPages > 1 && onMoveAnnotationStep && (
                      <>
                        <button
                          type="button"
                          disabled={pageIndex <= 0}
                          onClick={() => onMoveAnnotationStep(page.id, 'prev', tb.id)}
                          className="rounded p-1 text-slate-700 hover:bg-black/10 disabled:opacity-30"
                          title="Mover para página anterior"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={pageIndex >= totalPages - 1}
                          onClick={() => onMoveAnnotationStep(page.id, 'next', tb.id)}
                          className="rounded p-1 text-slate-700 hover:bg-black/10 disabled:opacity-30"
                          title="Mover para próxima página"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => updateTextBox(tb.id, { minimized: true })}
                      className="rounded p-1 text-slate-700 hover:bg-black/10"
                      title="Minimizar para ícone pequeno"
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTextBox(tb.id)}
                      className="rounded p-1 text-slate-600 hover:text-red-700"
                      title="Excluir post-it"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  data-textbox-id={tb.id}
                  data-page-id={page.id}
                  value={tb.text}
                  onChange={(e) => updateTextBox(tb.id, { text: e.target.value })}
                  onPointerDown={(e) => {
                    if (isHumanTouchBlocked(e)) e.preventDefault();
                  }}
                  placeholder="Escreva informações para este post-it..."
                  style={{ fontFamily: textFont }}
                  rows={4}
                  className="w-full resize-none rounded-lg bg-white/45 p-1.5 text-xs leading-snug text-slate-900 placeholder:text-slate-600 focus:outline-none"
                />

                {tb.links && tb.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {tb.links.map((lk) => (
                      <div
                        key={lk.id}
                        className="inline-flex max-w-full items-center gap-1 rounded-md border border-blue-300 bg-white/85 px-1.5 py-0.5 text-[10px] font-medium text-blue-700"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openExternalOrAppLink(lk.url);
                          }}
                          title={`Abrir: ${lk.url}`}
                          className="flex items-center gap-1 truncate hover:underline"
                        >
                          <Link2 className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate max-w-[155px]">{lk.label}</span>
                          <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-75" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateTextBox(tb.id, {
                              links: (tb.links || []).filter((item) => item.id !== lk.id),
                            });
                          }}
                          title="Remover link"
                          className="rounded p-0.5 text-slate-500 hover:text-red-600"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-700">
                  <span className="whitespace-nowrap font-medium">Ícone: {iconSize}px</span>
                  <input
                    type="range"
                    min={20}
                    max={52}
                    value={iconSize}
                    onChange={(e) => updateTextBox(tb.id, { iconSize: Number(e.target.value) })}
                    className="w-24 accent-slate-800"
                    title="Editar tamanho do ícone minimizado"
                  />
                </div>
              </div>
            );
          }

          // Rich Editable & Expandable TextBox / Free Digital Text
          const boxW = tb.width || (isFreeText ? 280 : 250);
          const boxH = tb.height || Math.max(54, tb.text.split('\n').length * Math.round(textSize * 1.45) + 26);
          const isFocused = focusedTextId === tb.id || activeHandwritingBoxId === tb.id;

          return (
            <div
              key={tb.id}
              style={{
                left: `${(tb.x / LOGICAL_WIDTH) * 100}%`,
                top: `${(tb.y / LOGICAL_HEIGHT) * 100}%`,
                width: `${(boxW / LOGICAL_WIDTH) * 100}%`,
                minHeight: `${(boxH / LOGICAL_HEIGHT) * 100}%`,
                minWidth: '140px',
                backgroundColor:
                  tb.bgColor ||
                  (isFreeText ? 'transparent' : 'rgba(255, 255, 255, 0.94)'),
                color: tb.color || '#0f172a',
                touchAction: palmRejection ? 'none' : 'auto',
              }}
              className={`group absolute z-10 rounded-lg p-1.5 transition-shadow ${
                activeHandwritingBoxId === tb.id
                  ? 'border-2 border-dashed border-[var(--accent-primary)] shadow-md'
                  : isFreeText && (!tb.bgColor || tb.bgColor === 'transparent')
                    ? isFocused
                      ? 'ring-1 ring-dashed ring-[var(--accent-primary)] bg-white/40 dark:bg-slate-900/35'
                      : 'hover:ring-1 hover:ring-dashed hover:ring-slate-400/70'
                    : 'border border-[var(--border-hairline)] shadow-sm'
              } ${allowNotePointer ? '' : 'pointer-events-none'}`}
              onPointerDown={(e) => {
                if (isHumanTouchBlocked(e)) return;
                e.stopPropagation();
                setFocusedTextId(tb.id);
                setSelectedStrokeId(null);
                setSelectedOverlayId(null);
                cancelItemHold();
                itemHoldStartRef.current = { x: e.clientX, y: e.clientY };
                itemHoldTimerRef.current = window.setTimeout(() => {
                  itemHoldTimerRef.current = null;
                  itemHoldStartRef.current = null;
                  setDraggingBoxId(null);
                  setTextBoxMenuId(tb.id);
                }, 2000);
              }}
              onPointerMove={(e) => {
                if (isHumanTouchBlocked(e)) return;
                if (
                  itemHoldStartRef.current &&
                  Math.hypot(
                    e.clientX - itemHoldStartRef.current.x,
                    e.clientY - itemHoldStartRef.current.y
                  ) > 8
                ) {
                  cancelItemHold();
                }
                if (resizeRef.current?.id === tb.id && containerRef.current) {
                  e.stopPropagation();
                  const pRect = containerRef.current.getBoundingClientRect();
                  const scaleX = LOGICAL_WIDTH / pRect.width;
                  const scaleY = LOGICAL_HEIGHT / pRect.height;
                  const dx = (e.clientX - resizeRef.current.startX) * scaleX;
                  const dy = (e.clientY - resizeRef.current.startY) * scaleY;
                  updateTextBox(tb.id, {
                    width: Math.max(130, Math.min(LOGICAL_WIDTH - tb.x - 10, Math.round(resizeRef.current.origW + dx))),
                    height: Math.max(44, Math.min(LOGICAL_HEIGHT - tb.y - 10, Math.round(resizeRef.current.origH + dy))),
                  });
                  return;
                }
                if (draggingBoxId !== tb.id || !containerRef.current) return;
                e.stopPropagation();
                const parentRect = containerRef.current.getBoundingClientRect();
                const nx =
                  ((e.clientX - parentRect.left - dragOffsetRef.current.dx) / parentRect.width) *
                  LOGICAL_WIDTH;
                const ny =
                  ((e.clientY - parentRect.top - dragOffsetRef.current.dy) / parentRect.height) *
                  LOGICAL_HEIGHT;
                const drop = onMoveAnnotationToPage ? findDropTargetPage(e.clientX, e.clientY) : null;
                if (drop && drop.targetPageId !== page.id) {
                  setCrossPageTarget({ pageId: drop.targetPageId, pageNumber: drop.targetPageNumber });
                } else {
                  setCrossPageTarget(null);
                }
                updateTextBox(tb.id, {
                  x: Math.max(8, Math.min(LOGICAL_WIDTH - boxW - 8, nx)),
                  y: continuousMode && onMoveAnnotationToPage
                    ? ny
                    : Math.max(8, Math.min(LOGICAL_HEIGHT - 44, ny)),
                });
              }}
              onPointerUp={(e) => {
                cancelItemHold();
                finishBoxDrag(e, tb, boxW, boxH);
              }}
              onPointerCancel={() => cancelItemHold()}
            >
              {/* Rich Inline Formatting Bar */}
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`-top-9 left-0 absolute z-20 flex flex-nowrap items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 text-[10px] shadow-md transition-opacity whitespace-nowrap ${
                  isFocused || textBoxMenuId === tb.id
                    ? 'opacity-100'
                    : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
                }`}
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    if (isHumanTouchBlocked(e)) return;
                    e.stopPropagation();
                    e.currentTarget.parentElement?.parentElement?.setPointerCapture(e.pointerId);
                    const rect = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect();
                    dragOffsetRef.current = {
                      dx: e.clientX - rect.left,
                      dy: e.clientY - rect.top,
                    };
                    setDraggingBoxId(tb.id);
                  }}
                  className="cursor-grab text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  title="Mover caixa de texto (inclusive entre páginas)"
                >
                  <GripVertical className="h-3.5 w-3.5" />
                </button>

                {allFonts.length > 0 && (
                  <select
                    value={textFont}
                    onChange={(e) => updateTextBox(tb.id, { fontFamily: e.target.value })}
                    aria-label="Fonte"
                    className="max-w-[92px] rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1 py-0.5 text-[10px] text-[var(--text-primary)] focus:outline-none"
                  >
                    {allFonts.map((f) => (
                      <option key={f.id} value={f.cssFamily}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => updateTextBox(tb.id, { fontSize: Math.max(11, textSize - 1) })}
                  className="rounded px-1 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  title="Diminuir fonte"
                >
                  A-
                </button>
                <button
                  type="button"
                  onClick={() => updateTextBox(tb.id, { fontSize: Math.min(36, textSize + 1) })}
                  className="rounded px-1 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  title="Aumentar fonte"
                >
                  A+
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateTextBox(tb.id, {
                      fontWeight: tb.fontWeight === 'bold' ? 'normal' : 'bold',
                    })
                  }
                  className={`rounded p-0.5 ${
                    tb.fontWeight === 'bold'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                  title="Negrito"
                >
                  <Bold className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateTextBox(tb.id, {
                      fontStyle: tb.fontStyle === 'italic' ? 'normal' : 'italic',
                    })
                  }
                  className={`rounded p-0.5 ${
                    tb.fontStyle === 'italic'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                  title="Itálico"
                >
                  <Italic className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const order: Array<'left' | 'center' | 'right'> = ['left', 'center', 'right'];
                    const curr = tb.textAlign || 'left';
                    const next = order[(order.indexOf(curr) + 1) % order.length];
                    updateTextBox(tb.id, { textAlign: next });
                  }}
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                  title="Alternar alinhamento"
                >
                  {tb.textAlign === 'center' ? (
                    <AlignCenter className="h-3 w-3" />
                  ) : tb.textAlign === 'right' ? (
                    <AlignRight className="h-3 w-3" />
                  ) : (
                    <AlignLeft className="h-3 w-3" />
                  )}
                </button>

                <span className="h-3 w-px bg-[var(--border-hairline)]" />

                {/* Text colors */}
                {BOX_TEXT_COLORS.slice(0, 4).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updateTextBox(tb.id, { color: c })}
                    className={`h-3 w-3 rounded-full border ${
                      tb.color === c ? 'ring-1 ring-[var(--accent-primary)] ring-offset-1' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: c }}
                    title="Cor do texto"
                  />
                ))}

                <span className="h-3 w-px bg-[var(--border-hairline)]" />

                {/* Background colors */}
                {BOX_BG_COLORS.slice(0, 5).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => updateTextBox(tb.id, { bgColor: bg })}
                    className={`h-3 w-3 rounded border ${
                      tb.bgColor === bg ? 'ring-1 ring-[var(--accent-primary)] ring-offset-1' : 'border-slate-300'
                    }`}
                    style={{
                      backgroundColor: bg === 'transparent' ? '#ffffff' : bg,
                      backgroundImage:
                        bg === 'transparent'
                          ? 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%)'
                          : undefined,
                      backgroundSize: bg === 'transparent' ? '6px 6px' : undefined,
                    }}
                    title={bg === 'transparent' ? 'Fundo transparente' : 'Cor de fundo'}
                  />
                ))}

                {totalPages > 1 && onMoveAnnotationStep && (
                  <>
                    <button
                      type="button"
                      disabled={pageIndex <= 0}
                      onClick={() => onMoveAnnotationStep(page.id, 'prev', tb.id)}
                      className="rounded p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                      title="Mover para página anterior"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={pageIndex >= totalPages - 1}
                      onClick={() => onMoveAnnotationStep(page.id, 'next', tb.id)}
                      className="rounded p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                      title="Mover para próxima página"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onCopyTextBox?.(tb);
                    onShowToast?.('Caixa de texto copiada!');
                  }}
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  title="Copiar caixa de texto"
                >
                  <Copy className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const dup: TextBoxAnnotation = {
                      ...tb,
                      id: `tb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
                      x: Math.min(LOGICAL_WIDTH - boxW - 10, tb.x + 22),
                      y: Math.min(LOGICAL_HEIGHT - boxH - 10, tb.y + 22),
                    };
                    onUpdatePage({ textBoxes: [...(page.textBoxes || []), dup] });
                    setFocusedTextId(dup.id);
                  }}
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                  title="Duplicar caixa de texto"
                >
                  <Layers className="h-3 w-3" />
                </button>

                <button
                  type="button"
                  onClick={() => removeTextBox(tb.id)}
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:text-red-600"
                  title="Excluir caixa de texto"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>

              <textarea
                data-textbox-id={tb.id}
                data-page-id={page.id}
                value={tb.text}
                onFocus={() => setFocusedTextId(tb.id)}
                onBlur={() => setFocusedTextId((curr) => (curr === tb.id ? null : curr))}
                onChange={(e) => updateTextBox(tb.id, { text: e.target.value })}
                onPointerDown={(e) => {
                  if (isHumanTouchBlocked(e)) e.preventDefault();
                }}
                onSelect={() => {
                  const sel = window.getSelection()?.toString().trim();
                  if (sel) {
                    onTextSelectionChange(sel);
                    if (copiedFormat?.active) {
                      const parsedPx = copiedFormat.fontSize ? parseInt(copiedFormat.fontSize, 10) : NaN;
                      updateTextBox(tb.id, {
                        ...(copiedFormat.fontFamily ? { fontFamily: copiedFormat.fontFamily } : {}),
                        ...(copiedFormat.fontWeight ? { fontWeight: copiedFormat.fontWeight } : {}),
                        ...(copiedFormat.fontStyle ? { fontStyle: copiedFormat.fontStyle } : {}),
                        ...(copiedFormat.color ? { color: copiedFormat.color } : {}),
                        ...(copiedFormat.backgroundColor && copiedFormat.backgroundColor !== 'transparent'
                          ? { bgColor: copiedFormat.backgroundColor }
                          : {}),
                        ...(!Number.isNaN(parsedPx)
                          ? { fontSize: Math.max(11, Math.min(36, parsedPx)) }
                          : {}),
                      });
                    }
                  }
                }}
                placeholder={activeHandwritingBoxId === tb.id ? 'Convertendo escrita S-Pen ao vivo...' : 'Digite ou edite...'}
                style={{
                  fontFamily: textFont,
                  fontSize: `${textSize}px`,
                  fontWeight: tb.fontWeight || 'normal',
                  fontStyle: tb.fontStyle || 'normal',
                  textAlign: tb.textAlign || 'left',
                  color: tb.color || '#0f172a',
                  minHeight: `${Math.max(36, boxH - (tb.links && tb.links.length > 0 ? 32 : 14))}px`,
                }}
                rows={Math.max(2, Math.min(12, tb.text.split('\n').length))}
                className="w-full h-full resize-none bg-transparent px-1 py-0.5 leading-snug focus:outline-none"
              />

              {tb.links && tb.links.length > 0 && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="mt-1 flex flex-wrap gap-1 px-1 pb-0.5"
                >
                  {tb.links.map((lk) => (
                    <div
                      key={lk.id}
                      className="inline-flex max-w-full items-center gap-1 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openExternalOrAppLink(lk.url);
                        }}
                        title={`Abrir link: ${lk.url}`}
                        className="flex items-center gap-1 truncate hover:underline"
                      >
                        <Link2 className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate max-w-[180px]">{lk.label}</span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-75" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateTextBox(tb.id, {
                            links: (tb.links || []).filter((item) => item.id !== lk.id),
                          });
                        }}
                        title="Remover link"
                        className="rounded p-0.5 text-[var(--text-secondary)] hover:text-red-600"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Direct Expand / Resize Handle (bottom-right) */}
              <div
                onPointerDown={(e) => {
                  if (isHumanTouchBlocked(e)) return;
                  e.stopPropagation();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  resizeRef.current = {
                    id: tb.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origW: boxW,
                    origH: boxH,
                  };
                }}
                title="Arraste para expandir ou redimensionar a caixa de texto"
                className={`absolute -bottom-1.5 -right-1.5 z-20 h-3.5 w-3.5 cursor-nwse-resize rounded-sm border border-white bg-[var(--accent-primary)] shadow transition-opacity ${
                  isFocused ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              />
            </div>
          );
        })}

        {/* Direct Crop Overlay for Page Background Image / PDF Snapshot */}
        {croppingBackground && page.backgroundImage && (
          <div className="absolute inset-0 z-30 bg-black/45">
            <div className="absolute left-3 top-3 z-40 flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 shadow-lg">
              <span className="text-xs font-medium text-[var(--text-primary)]">
                Recorte direto da imagem da página
              </span>
              <button
                type="button"
                disabled={applyingCrop}
                onClick={applyBackgroundCrop}
                className="flex items-center gap-1 rounded bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                Aplicar Recorte
              </button>
              <button
                type="button"
                onClick={() => onCancelBackgroundCrop?.()}
                className="flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
              >
                <X className="h-3.5 w-3.5" />
                Cancelar
              </button>
            </div>

            <div
              onPointerDown={(e) => {
                const parent = e.currentTarget.parentElement;
                if (parent) startCropPointer('bg', 'move', parent, e);
              }}
              onPointerMove={moveCropPointer}
              onPointerUp={() => {
                cropDragRef.current = null;
              }}
              style={{
                left: `${bgCropRect.x * 100}%`,
                top: `${bgCropRect.y * 100}%`,
                width: `${bgCropRect.w * 100}%`,
                height: `${bgCropRect.h * 100}%`,
                touchAction: 'none',
              }}
              className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.3)] cursor-move"
            >
              {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
                <div
                  key={corner}
                  onPointerDown={(e) => {
                    const parent = e.currentTarget.parentElement?.parentElement;
                    if (parent) startCropPointer('bg', corner, parent, e);
                  }}
                  onPointerMove={moveCropPointer}
                  onPointerUp={() => {
                    cropDragRef.current = null;
                  }}
                  style={{ touchAction: 'none' }}
                  className={`absolute h-4 w-4 rounded-sm border border-slate-800 bg-white ${
                    corner === 'tl'
                      ? '-left-2 -top-2 cursor-nwse-resize'
                      : corner === 'tr'
                        ? '-right-2 -top-2 cursor-nesw-resize'
                        : corner === 'bl'
                          ? '-left-2 -bottom-2 cursor-nesw-resize'
                          : '-right-2 -bottom-2 cursor-nwse-resize'
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Extracted PDF/Page Text Layer for reading, copying & AI excerpt selection */}
      {page.extractedText && (
        <details className="w-full max-w-[860px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
          <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--text-secondary)]">
            Texto extraído da página {page.pageNumber} (selecione trechos para enviar à IA)
          </summary>
          <div
            onMouseUp={() => {
              const sel = window.getSelection()?.toString().trim() || '';
              if (sel) onTextSelectionChange(sel);
            }}
            onKeyUp={() => {
              const sel = window.getSelection()?.toString().trim() || '';
              if (sel) onTextSelectionChange(sel);
            }}
            className="mt-2.5 max-h-56 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-[var(--text-primary)] select-text"
          >
            {page.extractedText}
          </div>
        </details>
      )}
    </div>
  );
};
