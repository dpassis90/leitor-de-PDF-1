import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  PenTool,
  RefreshCw,
  Sparkles,
  Square,
  Type,
  X,
} from 'lucide-react';
import { getPenHandwritingStrokes, renderStrokesToPng } from '../lib/handwritingHelper';
import type { CustomFontItem, Stroke, TextBoxVariant } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface HandwritingConvertModalProps {
  open: boolean;
  minimized?: boolean;
  noteTitle: string;
  strokes: Stroke[];
  fonts: CustomFontItem[];
  selectedFontFamily: string;
  onSelectFont: (cssFamily: string) => void;
  onOpenFontManager: () => void;
  onInsertDigitalText: (payload: {
    text: string;
    variant: Extract<TextBoxVariant, 'free-text' | 'text-box'>;
    fontFamily: string;
    fontSize: number;
    color: string;
    x: number;
    y: number;
    width: number;
    replaceStrokeIds: string[];
  }) => void;
  onMinimize?: () => void;
  onClose: () => void;
}

export const HandwritingConvertModal: React.FC<HandwritingConvertModalProps> = ({
  open,
  minimized = false,
  noteTitle,
  strokes,
  fonts,
  selectedFontFamily,
  onSelectFont,
  onOpenFontManager,
  onInsertDigitalText,
  onMinimize,
  onClose,
}) => {
  const allPenStrokes = useMemo(() => getPenHandwritingStrokes(strokes), [strokes]);
  const [scopeMode, setScopeMode] = useState<'all' | 'recent'>('all');
  const [recentCount, setRecentCount] = useState(12);
  const [placement, setPlacement] = useState<'free-text' | 'text-box'>('free-text');
  const [fontSize, setFontSize] = useState(18);
  const [replaceInk, setReplaceInk] = useState(true);

  const [recognizing, setRecognizing] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [confidence, setConfidence] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const targetStrokes = useMemo(() => {
    if (scopeMode === 'recent') {
      return allPenStrokes.slice(-Math.max(1, recentCount));
    }
    return allPenStrokes;
  }, [allPenStrokes, scopeMode, recentCount]);

  const rendered = useMemo(() => {
    if (!open || targetStrokes.length === 0) return null;
    return renderStrokesToPng(targetStrokes);
  }, [open, targetStrokes]);

  const runRecognition = async () => {
    if (!rendered) return;
    setRecognizing(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/handwriting-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: rendered.imageDataUrl,
          mimeType: 'image/png',
          contextHint: noteTitle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao interpretar escrita à mão.');
      }
      setRecognizedText(data.recognizedText || '');
      setConfidence(data.confidence || '');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao reconhecer escrita manuscrita.'
      );
    } finally {
      setRecognizing(false);
    }
  };

  useEffect(() => {
    if (!open) {
      setRecognizedText('');
      setConfidence('');
      setErrorMsg(null);
      return;
    }
    if (rendered) {
      void runRecognition();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, scopeMode, recentCount]);

  if (!open) return null;

  const handleConfirm = () => {
    if (!rendered || !recognizedText.trim()) return;
    onInsertDigitalText({
      text: recognizedText.trim(),
      variant: placement,
      fontFamily: selectedFontFamily,
      fontSize,
      color: rendered.color || '#0f172a',
      x: rendered.bounds.x,
      y: rendered.bounds.y,
      width: rendered.bounds.width,
      replaceStrokeIds: replaceInk ? rendered.strokeIds : [],
    });
    onClose();
  };

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]'}>
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2">
            <PenTool className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Converter Escrita à Mão (S-Pen) para Fonte Digital
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Interpreta sua caligrafia e aplica a fonte selecionada livre no arquivo ou em caixa de texto
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar conversor de escrita"
            closeLabel="Fechar conversor de escrita"
          />
        </div>

        <div className="study-scroll flex-1 space-y-4 overflow-auto p-5 text-xs">
          {allPenStrokes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-6 text-center">
              <PenTool className="mx-auto mb-2 h-8 w-8 text-[var(--text-secondary)]" />
              <p className="font-semibold text-[var(--text-primary)]">
                Nenhuma escrita à mão encontrada nesta página
              </p>
              <p className="mt-1 text-[var(--text-secondary)]">
                Use a ferramenta Caneta S-Pen para escrever na folha ou sobre o PDF e depois acione esta opção para converter em texto digital.
              </p>
            </div>
          ) : (
            <>
              {/* Scope Selection + Ink Preview */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Escrita capturada ({targetStrokes.length} traços)
                    </span>
                    <button
                      type="button"
                      disabled={recognizing}
                      onClick={runRecognition}
                      className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${recognizing ? 'animate-spin' : ''}`} />
                      Reinterpretar
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setScopeMode('all')}
                      className={`flex-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        scopeMode === 'all'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Página inteira ({allPenStrokes.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setScopeMode('recent')}
                      className={`flex-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                        scopeMode === 'recent'
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Últimos traços
                    </button>
                  </div>

                  {scopeMode === 'recent' && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">Qtd:</span>
                      <input
                        type="range"
                        min={1}
                        max={Math.max(1, allPenStrokes.length)}
                        value={Math.min(recentCount, allPenStrokes.length)}
                        onChange={(e) => setRecentCount(Number(e.target.value))}
                        className="flex-1 accent-[var(--accent-primary)]"
                      />
                      <span className="font-mono-nums w-6 text-right font-semibold">
                        {Math.min(recentCount, allPenStrokes.length)}
                      </span>
                    </div>
                  )}

                  {rendered && (
                    <div className="mt-1 flex max-h-36 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white p-2">
                      <img
                        src={rendered.imageDataUrl}
                        alt="Prévia da escrita à mão"
                        className="max-h-32 w-auto object-contain"
                      />
                    </div>
                  )}
                </div>

                {/* Output Style & Font Picker */}
                <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-semibold text-[var(--text-primary)]">
                        Fonte Digital Selecionada
                      </span>
                      <button
                        type="button"
                        onClick={onOpenFontManager}
                        className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        + Importar Fonte
                      </button>
                    </div>
                    <select
                      value={selectedFontFamily}
                      onChange={(e) => onSelectFont(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                    >
                      {fonts.map((f) => (
                        <option key={f.id} value={f.cssFamily}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-semibold text-[var(--text-primary)]">Tamanho da Fonte</span>
                      <span className="font-mono-nums text-[var(--text-secondary)]">{fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={34}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-full accent-[var(--accent-primary)]"
                    />
                  </div>

                  <div>
                    <span className="mb-1 block font-semibold text-[var(--text-primary)]">
                      Formato no Arquivo / PDF
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPlacement('free-text')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          placement === 'free-text'
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        <Type className="h-3.5 w-3.5" />
                        Texto Livre
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlacement('text-box')}
                        className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          placement === 'text-box'
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        <Square className="h-3.5 w-3.5" />
                        Caixa de Texto
                      </button>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs text-[var(--text-primary)]">
                    <input
                      type="checkbox"
                      checked={replaceInk}
                      onChange={(e) => setReplaceInk(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                    <span>Substituir escrita à mão original pelo texto convertido</span>
                  </label>
                </div>
              </div>

              {/* Recognized Text Preview / Editor */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Texto Interpretado (prévia na fonte escolhida)
                  </span>
                  {confidence && !recognizing && (
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      Precisão estimada: {confidence}
                    </span>
                  )}
                </div>

                {recognizing ? (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-8 text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
                    <span>Interpretando caligrafia da S-Pen...</span>
                  </div>
                ) : (
                  <textarea
                    value={recognizedText}
                    onChange={(e) => setRecognizedText(e.target.value)}
                    rows={4}
                    placeholder="O texto reconhecido aparecerá aqui para revisão..."
                    style={{
                      fontFamily: selectedFontFamily,
                      fontSize: `${Math.min(26, Math.max(15, fontSize))}px`,
                    }}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 leading-snug text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                )}

                {errorMsg && (
                  <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                    {errorMsg}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!rendered || recognizing || !recognizedText.trim()}
            onClick={handleConfirm}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" />
            Inserir no Arquivo
          </button>
        </div>
      </div>
    </div>
  );
};
