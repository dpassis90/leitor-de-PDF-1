import React, { useState } from 'react';
import { ClipboardPaste, PenTool, Smile, Sparkles } from 'lucide-react';
import {
  STICKER_TEMPLATES,
  stickerSvgToDataUrl,
  type StickerCategory,
  type StickerTemplate,
} from '../lib/stickerLibrary';
import type { CopiedStickerPayload } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface StickerPickerModalProps {
  open: boolean;
  minimized?: boolean;
  copiedSticker: CopiedStickerPayload | null;
  onMinimize?: () => void;
  onClose: () => void;
  onInsertSticker: (payload: { imageData: string; label: string; width: number; height: number }) => void;
  onActivateStrokeInterpret: () => void;
}

const CATEGORIES: Array<{ id: StickerCategory; label: string }> = [
  { id: 'icons', label: 'Ícones' },
  { id: 'arrows', label: 'Setas' },
  { id: 'shapes', label: 'Formas 2D' },
  { id: 'emoticons', label: 'Carinhas' },
];

const STICKER_COLORS = [
  '#1d4ed8',
  '#0f172a',
  '#dc2626',
  '#15803d',
  '#d97706',
  '#9333ea',
  '#0891b2',
  '#e11d48',
];

export const StickerPickerModal: React.FC<StickerPickerModalProps> = ({
  open,
  minimized = false,
  copiedSticker,
  onMinimize,
  onClose,
  onInsertSticker,
  onActivateStrokeInterpret,
}) => {
  const [category, setCategory] = useState<StickerCategory>('icons');
  const [color, setColor] = useState('#1d4ed8');
  const [sizePx, setSizePx] = useState(92);

  if (!open) return null;

  const filtered = STICKER_TEMPLATES.filter((s) => s.category === category);

  const handlePick = (tpl: StickerTemplate) => {
    const svg = tpl.renderSvg(color);
    onInsertSticker({
      imageData: stickerSvgToDataUrl(svg),
      label: `Figurinha: ${tpl.name}`,
      width: sizePx || tpl.defaultSize,
      height: sizePx || tpl.defaultSize,
    });
    onClose();
  };

  return (
    <div
      className={
        minimized
          ? 'hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4'
      }
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Smile className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
                Figurinhas 2D &amp; Interpretação de Traço
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                Segure 2 segundos em uma figurinha na página para copiar, colar ou editar o tamanho.
              </p>
            </div>
          </div>
          <WindowHeaderActions onMinimize={onMinimize} onClose={onClose} />
        </div>

        <div className="flex-1 overflow-auto p-4 space-y-4 text-xs">
          {/* Action strip: Stroke Interpretation + Paste Copied Sticker */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onActivateStrokeInterpret();
                onClose();
              }}
              title="Desenhe à mão livre com a S-Pen para transformar automaticamente em uma figura 2D de linhas"
              className="min-h-[38px] flex items-center gap-2 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-95"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>Interpretação de Traço (S-Pen → 2D)</span>
            </button>

            {copiedSticker && (
              <button
                type="button"
                onClick={() => {
                  onInsertSticker(copiedSticker);
                  onClose();
                }}
                title="Colar a figurinha copiada anteriormente na página atual"
                className="min-h-[38px] flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-emerald-600" />
                <span>Colar &ldquo;{copiedSticker.label.replace(/^Figurinha:\s*/, '')}&rdquo;</span>
              </button>
            )}
          </div>

          {/* Categories */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-[var(--bg-canvas)] p-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                title={`Exibir figurinhas da categoria ${cat.label}`}
                className={`flex-1 rounded-lg px-2.5 py-1.5 font-medium whitespace-nowrap transition-colors ${
                  category === cat.id
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Color & Initial Size */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)] mr-1">Cor:</span>
              {STICKER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  title={`Selecionar cor ${c} para a figurinha`}
                  style={{ backgroundColor: c }}
                  className={`h-5 w-5 rounded-full border transition-transform ${
                    color === c
                      ? 'scale-110 ring-2 ring-[var(--accent-primary)] ring-offset-1 border-white'
                      : 'border-slate-300'
                  }`}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                title="Escolher cor personalizada"
                className="h-5 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Tamanho: <span className="font-mono-nums">{sizePx}px</span>
              </span>
              <input
                type="range"
                min={48}
                max={220}
                step={4}
                value={sizePx}
                onChange={(e) => setSizePx(Number(e.target.value))}
                title="Ajustar tamanho inicial da figurinha"
                className="w-24 accent-[var(--accent-primary)]"
              />
            </div>
          </div>

          {/* Stickers Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {filtered.map((tpl) => {
              const previewUrl = stickerSvgToDataUrl(tpl.renderSvg(color));
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handlePick(tpl)}
                  title={`Inserir figurinha "${tpl.name}" na página`}
                  className="group flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/50 transition-colors"
                >
                  <img
                    src={previewUrl}
                    alt={tpl.name}
                    className="h-12 w-12 object-contain transition-transform group-hover:scale-110"
                  />
                  <span className="text-[11px] font-medium text-[var(--text-primary)] truncate w-full text-center">
                    {tpl.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
            <span>
              Dica: depois de inserir, você pode arrastar a figurinha para qualquer ponto (ou outra página) ou segurar por 2 segundos para copiar, colar e ajustar o tamanho.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
