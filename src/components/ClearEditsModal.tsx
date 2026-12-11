import React, { useState } from 'react';
import { AlertTriangle, Eraser, FileText, Layers } from 'lucide-react';
import { WindowHeaderActions } from './WindowControlsHeader';

interface ClearEditsModalProps {
  open: boolean;
  minimized?: boolean;
  pageNumber: number;
  totalPages: number;
  noteTitle: string;
  onMinimize?: () => void;
  onClose: () => void;
  onConfirmClear: (options: {
    scope: 'page' | 'all';
    clearStrokes: boolean;
    clearTexts: boolean;
    clearImages: boolean;
    clearAudios: boolean;
  }) => void;
}

export const ClearEditsModal: React.FC<ClearEditsModalProps> = ({
  open,
  minimized = false,
  pageNumber,
  totalPages,
  noteTitle,
  onMinimize,
  onClose,
  onConfirmClear,
}) => {
  const [scope, setScope] = useState<'page' | 'all'>('page');
  const [clearStrokes, setClearStrokes] = useState(true);
  const [clearTexts, setClearTexts] = useState(true);
  const [clearImages, setClearImages] = useState(false);
  const [clearAudios, setClearAudios] = useState(false);

  if (!open) return null;

  const nothingSelected = !clearStrokes && !clearTexts && !clearImages && !clearAudios;

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4'}>
      <div className="w-full max-w-md max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600">
              <Eraser className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                Limpar Edições do Documento
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-[260px]">
                {noteTitle}
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar janela de limpeza"
            closeLabel="Fechar janela de limpeza"
          />
        </div>

        <div className="space-y-4 text-xs">
          <div>
            <p className="mb-1.5 font-semibold text-[var(--text-primary)]">Escopo da limpeza:</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope('page')}
                className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                  scope === 'page'
                    ? 'border-red-500 bg-red-50/70 dark:bg-red-950/30'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)]'
                }`}
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">Página Atual</div>
                  <div className="font-mono-nums text-[10px] text-[var(--text-secondary)]">
                    Somente Página {pageNumber}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope('all')}
                className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-colors ${
                  scope === 'all'
                    ? 'border-red-500 bg-red-50/70 dark:bg-red-950/30'
                    : 'border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)]'
                }`}
              >
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">Todo o PDF</div>
                  <div className="font-mono-nums text-[10px] text-[var(--text-secondary)]">
                    Todas as {totalPages} páginas
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-semibold text-[var(--text-primary)]">O que deseja remover:</p>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 py-2 hover:bg-[var(--bg-canvas)]">
              <input
                type="checkbox"
                checked={clearStrokes}
                onChange={(e) => setClearStrokes(e.target.checked)}
                className="h-4 w-4 accent-red-600"
              />
              <span>Riscos da caneta, marca-texto e formas</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 py-2 hover:bg-[var(--bg-canvas)]">
              <input
                type="checkbox"
                checked={clearTexts}
                onChange={(e) => setClearTexts(e.target.checked)}
                className="h-4 w-4 accent-red-600"
              />
              <span>Caixas de texto, texto livre e notas adesivas (post-its)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 py-2 hover:bg-[var(--bg-canvas)]">
              <input
                type="checkbox"
                checked={clearImages}
                onChange={(e) => setClearImages(e.target.checked)}
                className="h-4 w-4 accent-red-600"
              />
              <span>Imagens e recortes inseridos sobre a folha</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] px-3 py-2 hover:bg-[var(--bg-canvas)]">
              <input
                type="checkbox"
                checked={clearAudios}
                onChange={(e) => setClearAudios(e.target.checked)}
                className="h-4 w-4 accent-red-600"
              />
              <span>Gravações de áudio anexadas</span>
            </label>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Confirma limpar as edições selecionadas{' '}
              <strong>
                {scope === 'page' ? `da Página ${pageNumber}` : `de todas as ${totalPages} páginas do PDF`}
              </strong>
              ? O conteúdo original do PDF permanece intacto.
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={nothingSelected}
            onClick={() => {
              onConfirmClear({
                scope,
                clearStrokes,
                clearTexts,
                clearImages,
                clearAudios,
              });
              onClose();
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
          >
            Confirmar Limpeza
          </button>
        </div>
      </div>
    </div>
  );
};
