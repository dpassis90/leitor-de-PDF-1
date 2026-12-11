import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  FlipHorizontal,
  FlipVertical,
  Pen,
  RotateCcw,
  RotateCw,
  Sliders,
  Undo2,
  X,
} from 'lucide-react';
import { compressCanvasImage, loadImageElement, type NormalizedCropRect } from '../lib/imageUtils';
import type { ImageEditTarget } from '../types/study';

interface ImageEditorTabProps {
  target: ImageEditTarget;
  onSave: (target: ImageEditTarget, updatedDataUrl: string) => void;
  onCloseTab: () => void;
}

interface DrawPath {
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>; // normalized 0..1 on current canvas
}

type FilterPreset = 'none' | 'document-bw' | 'high-contrast' | 'warm-paper' | 'invert';

export const ImageEditorTab: React.FC<ImageEditorTabProps> = ({
  target,
  onSave,
  onCloseTab,
}) => {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [rotationDeg, setRotationDeg] = useState(0);
  const [fineAngle, setFineAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [preset, setPreset] = useState<FilterPreset>('none');

  const [cropActive, setCropActive] = useState(false);
  const [cropRect, setCropRect] = useState<NormalizedCropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [aspectLock, setAspectLock] = useState<'free' | '1:1' | '4:3' | '16:9'>('free');

  const [drawMode, setDrawMode] = useState(false);
  const [brushColor, setBrushColor] = useState('#dc2626');
  const [brushSize, setBrushSize] = useState(4);
  const [paths, setPaths] = useState<DrawPath[]>([]);
  const activePathRef = useRef<DrawPath | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cropDragRef = useRef<{
    handle: 'tl' | 'tr' | 'bl' | 'br' | 'move';
    startX: number;
    startY: number;
    orig: NormalizedCropRect;
  } | null>(null);

  useEffect(() => {
    setLoadErr(null);
    loadImageElement(target.src)
      .then((el) => setImgEl(el))
      .catch(() => setLoadErr('Não foi possível carregar a imagem para edição.'));
  }, [target.src]);

  const computeFilterString = useCallback(() => {
    let b = brightness;
    let c = contrast;
    let s = saturate;
    let extra = '';
    if (preset === 'document-bw') {
      s = 0;
      c = Math.max(c, 145);
      b = Math.max(b, 108);
    } else if (preset === 'high-contrast') {
      c = Math.max(c, 135);
      s = Math.max(s, 118);
    } else if (preset === 'warm-paper') {
      extra = ' sepia(32%)';
    } else if (preset === 'invert') {
      extra = ' invert(100%)';
    }
    return `brightness(${b}%) contrast(${c}%) saturate(${s}%)${extra}`;
  }, [brightness, contrast, saturate, preset]);

  const renderPreview = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !imgEl) return;

    const totalRad = ((rotationDeg + fineAngle) * Math.PI) / 180;
    const isQuarterTurn = Math.abs(rotationDeg % 180) === 90;
    const baseW = isQuarterTurn ? imgEl.naturalHeight : imgEl.naturalWidth;
    const baseH = isQuarterTurn ? imgEl.naturalWidth : imgEl.naturalHeight;

    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(baseW, baseH));
    const cw = Math.max(60, Math.round(baseW * scale));
    const ch = Math.max(60, Math.round(baseH * scale));

    canvas.width = cw;
    canvas.height = ch;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.filter = computeFilterString();
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate(totalRad);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(
      imgEl,
      (-imgEl.naturalWidth * scale) / 2,
      (-imgEl.naturalHeight * scale) / 2,
      imgEl.naturalWidth * scale,
      imgEl.naturalHeight * scale
    );
    ctx.restore();

    const allPaths = activePathRef.current ? [...paths, activePathRef.current] : paths;
    for (const path of allPaths) {
      if (path.points.length === 0) continue;
      ctx.save();
      ctx.strokeStyle = path.color;
      ctx.fillStyle = path.color;
      ctx.lineWidth = path.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (path.points.length === 1) {
        ctx.beginPath();
        ctx.arc(path.points[0].x * cw, path.points[0].y * ch, path.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(path.points[0].x * cw, path.points[0].y * ch);
        for (let i = 1; i < path.points.length; i++) {
          ctx.lineTo(path.points[i].x * cw, path.points[i].y * ch);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }, [imgEl, rotationDeg, fineAngle, flipH, flipV, computeFilterString, paths]);

  useEffect(() => {
    renderPreview();
  }, [renderPreview]);

  const applyAspectPreset = (nextAspect: 'free' | '1:1' | '4:3' | '16:9') => {
    setAspectLock(nextAspect);
    if (nextAspect === 'free' || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const canvasRatio = canvas.width / canvas.height;
    const targetRatio = nextAspect === '1:1' ? 1 : nextAspect === '4:3' ? 4 / 3 : 16 / 9;

    let w = 0.78;
    let h = (w * canvasRatio) / targetRatio;
    if (h > 0.84) {
      h = 0.84;
      w = (h * targetRatio) / canvasRatio;
    }
    setCropRect({
      x: (1 - w) / 2,
      y: (1 - h) / 2,
      w,
      h,
    });
  };

  const startCropDrag = (
    handle: 'tl' | 'tr' | 'bl' | 'br' | 'move',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    cropDragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...cropRect },
    };
  };

  const moveCropDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropDragRef.current || !previewCanvasRef.current) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const dx = (e.clientX - cropDragRef.current.startX) / rect.width;
    const dy = (e.clientY - cropDragRef.current.startY) / rect.height;
    const o = cropDragRef.current.orig;
    const minSize = 0.08;

    let next = { ...o };
    if (cropDragRef.current.handle === 'move') {
      next.x = Math.max(0, Math.min(1 - o.w, o.x + dx));
      next.y = Math.max(0, Math.min(1 - o.h, o.y + dy));
    } else if (cropDragRef.current.handle === 'tl') {
      const nx = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
      const ny = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
      next = { x: nx, y: ny, w: o.x + o.w - nx, h: o.y + o.h - ny };
    } else if (cropDragRef.current.handle === 'tr') {
      const nw = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
      const ny = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
      next = { x: o.x, y: ny, w: nw, h: o.y + o.h - ny };
    } else if (cropDragRef.current.handle === 'bl') {
      const nx = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
      const nh = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
      next = { x: nx, y: o.y, w: o.x + o.w - nx, h: nh };
    } else if (cropDragRef.current.handle === 'br') {
      const nw = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
      const nh = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
      next = { x: o.x, y: o.y, w: nw, h: nh };
    }
    setCropRect(next);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode || cropActive) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const pt = {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
    activePathRef.current = { color: brushColor, size: brushSize, points: [pt] };
    renderPreview();
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activePathRef.current || !previewCanvasRef.current) return;
    const rect = previewCanvasRef.current.getBoundingClientRect();
    const pt = {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
    activePathRef.current.points.push(pt);
    renderPreview();
  };

  const handleCanvasPointerUp = () => {
    if (!activePathRef.current) return;
    const finished = activePathRef.current;
    activePathRef.current = null;
    setPaths((prev) => [...prev, finished]);
  };

  const handleSave = () => {
    const srcCanvas = previewCanvasRef.current;
    if (!srcCanvas) return;

    let finalCanvas = srcCanvas;
    if (cropActive) {
      const sx = Math.round(cropRect.x * srcCanvas.width);
      const sy = Math.round(cropRect.y * srcCanvas.height);
      const sw = Math.max(20, Math.round(cropRect.w * srcCanvas.width));
      const sh = Math.max(20, Math.round(cropRect.h * srcCanvas.height));
      const out = document.createElement('canvas');
      out.width = sw;
      out.height = sh;
      const octx = out.getContext('2d');
      if (octx) {
        octx.fillStyle = '#ffffff';
        octx.fillRect(0, 0, sw, sh);
        octx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
        finalCanvas = out;
      }
    }

    const compressed = compressCanvasImage(finalCanvas);
    onSave(target, compressed);
  };

  const resetAll = () => {
    setRotationDeg(0);
    setFineAngle(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setPreset('none');
    setCropActive(false);
    setPaths([]);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-[var(--bg-canvas)]">
      {/* Sub-header for Advanced Image Editor Tab */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5">
        <div className="min-w-0">
          <h2 className="font-display truncate text-sm font-semibold text-[var(--text-primary)]">
            Editor Avançado de Imagem — {target.label}
          </h2>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Ajuste rotação, cores, realce de documento, recorte proporcional e anotações.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={resetAll}
            className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Restaurar
          </button>
          <button
            type="button"
            onClick={onCloseTab}
            className="min-h-[36px] flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[36px] flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white hover:opacity-95"
          >
            <Check className="h-3.5 w-3.5" />
            Salvar no Documento
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Stage + Tool Deck */}
      <div className="flex flex-1 flex-col lg:flex-row overflow-hidden">
        {/* Preview Stage */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 flex items-center justify-center bg-slate-950/5 dark:bg-black/30">
          {loadErr ? (
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-700">
              {loadErr}
            </div>
          ) : (
            <div className="relative inline-block max-w-full rounded-lg border border-[var(--border-hairline)] bg-white shadow-md overflow-hidden">
              <canvas
                ref={previewCanvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                style={{ touchAction: drawMode ? 'none' : 'auto' }}
                className={`block max-h-[68vh] max-w-full h-auto w-auto ${
                  drawMode && !cropActive ? 'cursor-crosshair' : ''
                }`}
              />

              {/* Interactive Crop Frame */}
              {cropActive && (
                <div className="absolute inset-0 bg-black/45">
                  <div
                    onPointerDown={(e) => startCropDrag('move', e)}
                    onPointerMove={moveCropDrag}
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
                    className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] cursor-move"
                  >
                    {(['tl', 'tr', 'bl', 'br'] as const).map((h) => (
                      <div
                        key={h}
                        onPointerDown={(e) => startCropDrag(h, e)}
                        onPointerMove={moveCropDrag}
                        onPointerUp={() => {
                          cropDragRef.current = null;
                        }}
                        style={{ touchAction: 'none' }}
                        className={`absolute h-4 w-4 rounded-sm border border-slate-800 bg-white ${
                          h === 'tl'
                            ? '-left-2 -top-2 cursor-nwse-resize'
                            : h === 'tr'
                              ? '-right-2 -top-2 cursor-nesw-resize'
                              : h === 'bl'
                                ? '-left-2 -bottom-2 cursor-nesw-resize'
                                : '-right-2 -bottom-2 cursor-nwse-resize'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Controls Deck */}
        <aside className="w-full lg:w-[320px] shrink-0 overflow-y-auto border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-5">
          {/* Transform & Crop */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Crop className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Transformação & Recorte
            </h3>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setRotationDeg((d) => (d - 90) % 360)}
                className="min-h-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-surface-muted)]"
                title="Girar 90° esquerda"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((d) => (d + 90) % 360)}
                className="min-h-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-surface-muted)]"
                title="Girar 90° direita"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setFlipH((v) => !v)}
                className={`min-h-[36px] flex items-center justify-center rounded-lg border text-xs ${
                  flipH
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]'
                }`}
                title="Espelhar horizontal"
              >
                <FlipHorizontal className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setFlipV((v) => !v)}
                className={`min-h-[36px] flex items-center justify-center rounded-lg border text-xs ${
                  flipV
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-surface-muted)]'
                }`}
                title="Espelhar vertical"
              >
                <FlipVertical className="h-4 w-4" />
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Ajuste fino de ângulo</span>
                <span className="font-mono-nums">{fineAngle}°</span>
              </div>
              <input
                type="range"
                min={-45}
                max={45}
                value={fineAngle}
                onChange={(e) => setFineAngle(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCropActive((v) => !v);
                  setDrawMode(false);
                }}
                className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg border text-xs font-medium ${
                  cropActive
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                <Crop className="h-3.5 w-3.5" />
                {cropActive ? 'Recorte Ativo' : 'Ativar Recorte'}
              </button>
            </div>

            {cropActive && (
              <div className="grid grid-cols-4 gap-1">
                {(['free', '1:1', '4:3', '16:9'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => applyAspectPreset(ratio)}
                    className={`rounded-md py-1 text-[11px] font-medium border ${
                      aspectLock === ratio
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {ratio === 'free' ? 'Livre' : ratio}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Filters & Color Adjustments */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Sliders className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Ajustes & Filtros de Estudo
            </h3>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Original' },
                  { id: 'document-bw', label: 'Scanner P&B' },
                  { id: 'high-contrast', label: 'Alto Contraste' },
                  { id: 'warm-paper', label: 'Papel Sépia' },
                  { id: 'invert', label: 'Negativo' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium text-left ${
                    preset === p.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-1">
              <div>
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Brilho</span>
                  <span className="font-mono-nums">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={175}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Contraste</span>
                  <span className="font-mono-nums">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Saturação</span>
                  <span className="font-mono-nums">{saturate}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={saturate}
                  onChange={(e) => setSaturate(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>
          </section>

          {/* Annotation Brush */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Pen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Desenhar na Imagem
              </h3>
              {paths.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPaths((prev) => prev.slice(0, -1))}
                  className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <Undo2 className="h-3 w-3" />
                  Desfazer
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setDrawMode((v) => !v);
                setCropActive(false);
              }}
              className={`w-full min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg border text-xs font-medium ${
                drawMode
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              <Pen className="h-3.5 w-3.5" />
              {drawMode ? 'Pincel Ativado' : 'Ativar Pincel'}
            </button>

            {drawMode && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  {['#dc2626', '#1d4ed8', '#15803d', '#facc15', '#0f172a'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBrushColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-5 w-5 rounded-full border ${
                        brushColor === c ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1' : 'border-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={2}
                  max={14}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="w-20 accent-[var(--accent-primary)]"
                  title={`Espessura ${brushSize}px`}
                />
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
