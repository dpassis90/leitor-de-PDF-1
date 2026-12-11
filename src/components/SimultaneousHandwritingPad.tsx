import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  CornerDownLeft,
  Eraser,
  Hand,
  Loader2,
  PenTool,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type { CustomFontItem, StrokePoint } from '../types/study';

interface PadStroke {
  id: string;
  points: StrokePoint[];
  color: string;
  width: number;
}

interface SimultaneousHandwritingPadProps {
  open: boolean;
  pageNumber: number;
  noteTitle: string;
  fonts: CustomFontItem[];
  fontFamily: string;
  fontSize: number;
  textColor: string;
  bgColor: string;
  textAlign: 'left' | 'center' | 'right';
  currentText: string;
  onChangeFontFamily: (css: string) => void;
  onOpenFontManager: () => void;
  onLiveUpdateBox: (patch: {
    text?: string;
    fontFamily?: string;
    fontSize?: number;
    color?: string;
    bgColor?: string;
    textAlign?: 'left' | 'center' | 'right';
    width?: number;
    height?: number;
  }) => void;
  onFinish: () => void;
  onCancelAndRemove?: () => void;
}

const PAD_WIDTH = 2200;
const PAD_HEIGHT = 760;
const LINE_GAP = 74;

const TEXT_COLORS = ['#0f172a', '#1d4ed8', '#dc2626', '#15803d', '#7c3aed', '#b45309'];
const BG_COLORS = [
  { id: 'rgba(255, 255, 255, 0.95)', label: 'Branco' },
  { id: 'transparent', label: 'Transparente' },
  { id: '#fef9c3', label: 'Creme' },
  { id: '#e0f2fe', label: 'Azul Claro' },
  { id: '#dcfce7', label: 'Verde Claro' },
  { id: '#fce7f3', label: 'Rosa Claro' },
];

export const SimultaneousHandwritingPad: React.FC<SimultaneousHandwritingPadProps> = ({
  open,
  pageNumber,
  noteTitle,
  fonts,
  fontFamily,
  fontSize,
  textColor,
  bgColor,
  textAlign,
  currentText,
  onChangeFontFamily,
  onOpenFontManager,
  onLiveUpdateBox,
  onFinish,
  onCancelAndRemove,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<PadStroke[]>([]);
  const activeStrokeRef = useRef<PadStroke | null>(null);
  const isDrawingRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const currentLineRef = useRef(1);

  const [strokeCount, setStrokeCount] = useState(0);
  const [inputMode, setInputMode] = useState<'write' | 'scroll'>('write');
  const [recognizing, setRecognizing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const redrawPad = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, PAD_WIDTH, PAD_HEIGHT);

    // Subtle ruled writing lines for aligned multi-line S-Pen writing
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.22)';
    ctx.lineWidth = 1;
    for (let y = LINE_GAP; y < PAD_HEIGHT; y += LINE_GAP) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(PAD_WIDTH, y);
      ctx.stroke();
    }
    ctx.restore();

    const drawStroke = (s: PadStroke) => {
      const pts = s.points;
      if (pts.length === 0) return;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, s.width / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1];
        const curr = pts[i];
        const pf = 0.6 + ((prev.p + curr.p) / 2) * 0.75;
        ctx.lineWidth = Math.max(1.8, s.width * pf);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
      ctx.restore();
    };

    strokesRef.current.forEach(drawStroke);
    if (activeStrokeRef.current) drawStroke(activeStrokeRef.current);
  }, []);

  useEffect(() => {
    if (!open) {
      strokesRef.current = [];
      activeStrokeRef.current = null;
      isDrawingRef.current = false;
      currentLineRef.current = 1;
      setStrokeCount(0);
      setStatusError(null);
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
      if (abortRef.current) abortRef.current.abort();
      return;
    }
    redrawPad();
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: 0, top: 0 });
    }
  }, [open, redrawPad]);

  const renderInkCropDataUrl = (): string | null => {
    const strokes = strokesRef.current;
    if (strokes.length === 0) return null;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const s of strokes) {
      for (const p of s.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
    if (!Number.isFinite(minX)) return null;

    const pad = 22;
    const x0 = Math.max(0, minX - pad);
    const y0 = Math.max(0, minY - pad);
    const w = Math.max(120, Math.min(PAD_WIDTH - x0, maxX - minX + pad * 2));
    const h = Math.max(64, Math.min(PAD_HEIGHT - y0, maxY - minY + pad * 2));

    const off = document.createElement('canvas');
    off.width = Math.min(1800, Math.round(w));
    off.height = Math.min(900, Math.round(h));
    const scaleX = off.width / w;
    const scaleY = off.height / h;
    const ctx = off.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, off.width, off.height);

    // Draw faint horizontal baseline markers so OCR respects line breaks cleanly
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.lineWidth = 1;
    for (let y = LINE_GAP; y < PAD_HEIGHT; y += LINE_GAP) {
      const sy = (y - y0) * scaleY;
      if (sy >= 0 && sy <= off.height) {
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(off.width, sy);
        ctx.stroke();
      }
    }

    for (const s of strokes) {
      const pts = s.points;
      if (pts.length === 0) continue;
      ctx.strokeStyle = '#0f172a';
      ctx.fillStyle = '#0f172a';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc((pts[0].x - x0) * scaleX, (pts[0].y - y0) * scaleY, 2.5, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo((pts[0].x - x0) * scaleX, (pts[0].y - y0) * scaleY);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo((pts[i].x - x0) * scaleX, (pts[i].y - y0) * scaleY);
      }
      ctx.stroke();
    }

    return off.toDataURL('image/png');
  };

  const recognizeNow = useCallback(async () => {
    const dataUrl = renderInkCropDataUrl();
    if (!dataUrl) return;

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRecognizing(true);
    setStatusError(null);
    try {
      const res = await fetch('/api/ai/handwriting-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: 'image/png',
          contextHint: `${noteTitle} (preserve natural line breaks across ruled lines)`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao converter escrita simultânea.');
      }
      if (data.recognizedText) {
        const clean = String(data.recognizedText).trim();
        const lineCount = Math.max(1, clean.split('\n').length);
        onLiveUpdateBox({
          text: clean,
          height: Math.max(54, lineCount * Math.round(fontSize * 1.45) + 24),
        });
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setStatusError(
        err instanceof Error ? err.message : 'Erro ao interpretar traços.'
      );
    } finally {
      setRecognizing(false);
    }
  }, [fontSize, noteTitle, onLiveUpdateBox]);

  const scheduleRecognition = useCallback(() => {
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void recognizeNow();
    }, 680);
  }, [recognizeNow]);

  const toPadCoords = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * PAD_WIDTH;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * PAD_HEIGHT;
    const p = e.pressure && e.pressure > 0 ? e.pressure : 0.55;
    return { x, y, p };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Allow finger touch to scroll horizontally and vertically effortlessly when writing with S-Pen
    if (e.pointerType === 'touch' && inputMode === 'write') {
      return;
    }
    if (inputMode === 'scroll') return;

    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toPadCoords(e);
    activeStrokeRef.current = {
      id: `ps_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      points: [pt],
      color: textColor === 'transparent' ? '#0f172a' : textColor,
      width: 3.2,
    };
    isDrawingRef.current = true;
    redrawPad();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    const pt = toPadCoords(e);
    const pts = activeStrokeRef.current.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.8) {
      pts.push(pt);
    }
    redrawPad();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawPad();
    scheduleRecognition();
  };

  const handleUndoPadStroke = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawPad();
    if (strokesRef.current.length === 0) {
      onLiveUpdateBox({ text: '' });
    } else {
      scheduleRecognition();
    }
  };

  const handleClearPad = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setStatusError(null);
    onLiveUpdateBox({ text: '' });
    redrawPad();
  };

  const handleNewLine = () => {
    currentLineRef.current = Math.min(8, currentLineRef.current + 1);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        left: 0,
        top: Math.max(0, (currentLineRef.current - 1) * LINE_GAP - 16),
        behavior: 'smooth',
      });
    }
  };

  if (!open) return null;

  return (
    <div className="fixed bottom-3 left-1/2 z-50 w-[min(97vw,860px)] -translate-x-1/2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
      {/* Top Bar: Title, Font, Size, Align, Colors */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <PenTool className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
          <span className="font-display font-semibold text-[var(--text-primary)] whitespace-nowrap">
            Escrita S-Pen Simultânea · Pág. {pageNumber}
          </span>
          {recognizing && (
            <span className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] whitespace-nowrap">
              <Loader2 className="h-3 w-3 animate-spin" />
              Convertendo...
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Touch vs Pen Toggle */}
          <button
            type="button"
            onClick={() => setInputMode((m) => (m === 'write' ? 'scroll' : 'write'))}
            title="Alterne entre escrever no quadro ou percorrer/rolar horizontalmente e verticalmente"
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
              inputMode === 'scroll'
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            {inputMode === 'scroll' ? (
              <>
                <Hand className="h-3 w-3" /> Rolar Quadro
              </>
            ) : (
              <>
                <PenTool className="h-3 w-3" /> Escrever (Dedo Rola)
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleNewLine}
            title="Voltar ao início da linha e descer para continuar escrevendo abaixo"
            className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
          >
            <CornerDownLeft className="h-3 w-3 text-[var(--accent-primary)]" />
            Nova Linha
          </button>

          <button
            type="button"
            disabled={strokeCount === 0}
            onClick={handleUndoPadStroke}
            title="Desfazer último traço"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={strokeCount === 0}
            onClick={handleClearPad}
            title="Limpar escrita do quadro"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-red-600 disabled:opacity-35"
          >
            <Eraser className="h-3.5 w-3.5" />
          </button>

          {onCancelAndRemove && (
            <button
              type="button"
              onClick={onCancelAndRemove}
              title="Cancelar e remover esta caixa de texto"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={onFinish}
            className="flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-95 whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5" />
            Concluir
          </button>
          <button
            type="button"
            onClick={onFinish}
            aria-label="Fechar painel de escrita"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Formatting Bar: Reflected Live on Target TextBox */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] px-3.5 py-1.5 text-[11px]">
        <div className="flex items-center gap-1">
          <select
            value={fontFamily}
            onChange={(e) => {
              onChangeFontFamily(e.target.value);
              onLiveUpdateBox({ fontFamily: e.target.value });
            }}
            aria-label="Fonte da caixa de texto"
            className="max-w-[165px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:outline-none"
          >
            {fonts.map((f) => (
              <option key={f.id} value={f.cssFamily}>
                {f.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onOpenFontManager}
            className="font-semibold text-[var(--accent-primary)] hover:underline whitespace-nowrap"
          >
            +Fonte
          </button>
        </div>

        <div className="h-4 w-px bg-[var(--border-hairline)]" />

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onLiveUpdateBox({ fontSize: Math.max(11, fontSize - 1) })}
            className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-semibold hover:bg-[var(--bg-surface-muted)]"
          >
            A-
          </button>
          <span className="font-mono-nums w-8 text-center font-semibold">{fontSize}</span>
          <button
            type="button"
            onClick={() => onLiveUpdateBox({ fontSize: Math.min(36, fontSize + 1) })}
            className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 font-semibold hover:bg-[var(--bg-surface-muted)]"
          >
            A+
          </button>
        </div>

        <div className="h-4 w-px bg-[var(--border-hairline)]" />

        <div className="flex items-center gap-0.5">
          {(['left', 'center', 'right'] as const).map((al) => (
            <button
              key={al}
              type="button"
              onClick={() => onLiveUpdateBox({ textAlign: al })}
              className={`rounded p-1 ${
                textAlign === al
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
              title={`Alinhamento ${al}`}
            >
              {al === 'left' ? (
                <AlignLeft className="h-3.5 w-3.5" />
              ) : al === 'center' ? (
                <AlignCenter className="h-3.5 w-3.5" />
              ) : (
                <AlignRight className="h-3.5 w-3.5" />
              )}
            </button>
          ))}
        </div>

        <div className="h-4 w-px bg-[var(--border-hairline)]" />

        <div className="flex items-center gap-1" title="Cor do texto">
          <span className="text-[var(--text-secondary)]">Texto:</span>
          {TEXT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onLiveUpdateBox({ color: c })}
              className={`h-4 w-4 rounded-full border ${
                textColor === c ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1' : 'border-slate-300'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <div className="h-4 w-px bg-[var(--border-hairline)]" />

        <div className="flex items-center gap-1" title="Cor de fundo da caixa de texto">
          <span className="text-[var(--text-secondary)]">Fundo:</span>
          {BG_COLORS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onLiveUpdateBox({ bgColor: b.id })}
              title={b.label}
              className={`h-4 w-4 rounded border ${
                bgColor === b.id ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1' : 'border-slate-300'
              }`}
              style={{
                backgroundColor: b.id === 'transparent' ? '#fff' : b.id,
                backgroundImage:
                  b.id === 'transparent'
                    ? 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%), linear-gradient(45deg, #cbd5e1 25%, transparent 25%, transparent 75%, #cbd5e1 75%)'
                    : undefined,
                backgroundSize: b.id === 'transparent' ? '6px 6px' : undefined,
              }}
            />
          ))}
        </div>
      </div>

      {/* Live Converted Text Line + Manual Edit Escape Hatch */}
      <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/50 px-3.5 py-1.5 text-xs">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
        <input
          type="text"
          value={currentText}
          onChange={(e) => onLiveUpdateBox({ text: e.target.value })}
          placeholder="Escreva abaixo com a S-Pen; o texto alinhado aparecerá ao vivo na caixa da página..."
          style={{ fontFamily }}
          className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
        />
        <button
          type="button"
          disabled={strokeCount === 0 || recognizing}
          onClick={() => void recognizeNow()}
          className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] disabled:opacity-40 whitespace-nowrap"
        >
          Atualizar Texto
        </button>
      </div>

      {statusError && (
        <div className="bg-red-50 dark:bg-red-950/30 px-3.5 py-1 text-[11px] text-red-700 dark:text-red-300">
          {statusError}
        </div>
      )}

      {/* Horizontal + Vertical Scrollable Ruled S-Pen Pad */}
      <div
        ref={scrollRef}
        style={{
          touchAction: inputMode === 'scroll' ? 'pan-x pan-y' : 'pan-x pan-y',
        }}
        className="study-scroll relative h-[215px] w-full overflow-auto bg-white"
      >
        <canvas
          ref={canvasRef}
          width={PAD_WIDTH}
          height={PAD_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            width: `${PAD_WIDTH}px`,
            height: `${PAD_HEIGHT}px`,
            touchAction: inputMode === 'scroll' ? 'pan-x pan-y' : 'none',
          }}
          className={`block ${inputMode === 'scroll' ? 'cursor-grab' : 'cursor-crosshair'}`}
        />
        {strokeCount === 0 && (
          <div className="pointer-events-none absolute left-4 top-3 text-xs text-slate-400">
            Escreva aqui com a S-Pen (ou mouse). Arraste com o dedo para rolar horizontalmente/verticalmente e continuar na linha abaixo.
          </div>
        )}
      </div>
    </div>
  );
};
