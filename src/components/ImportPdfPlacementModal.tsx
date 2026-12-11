import React from 'react';
import { ArrowDownToLine, ArrowUpToLine, FilePlus2, FileUp } from 'lucide-react';
import { WindowHeaderActions } from './WindowControlsHeader';

interface ImportPdfPlacementModalProps {
  open: boolean;
  fileNames: string[];
  activeDocTitle: string;
  currentPageCount: number;
  onChooseNewTab: () => void;
  onChooseInsertBefore: () => void;
  onChooseInsertAfter: () => void;
  onCancel: () => void;
}

export const ImportPdfPlacementModal: React.FC<ImportPdfPlacementModalProps> = ({
  open,
  fileNames,
  activeDocTitle,
  currentPageCount,
  onChooseNewTab,
  onChooseInsertBefore,
  onChooseInsertAfter,
  onCancel,
}) => {
  if (!open || fileNames.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4 text-xs">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Onde deseja abrir o PDF importado?
            </h3>
          </div>
          <WindowHeaderActions onClose={onCancel} closeLabel="Cancelar importação" />
        </div>

        <div className="space-y-1 text-[var(--text-secondary)]">
          <p>
            Arquivo(s):{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              {fileNames.join(', ')}
            </span>
          </p>
          <p>
            Documento aberto no momento:{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              {activeDocTitle}
            </span>{' '}
            ({currentPageCount} pág.)
          </p>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onChooseNewTab}
            className="flex w-full items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-left hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/50 transition-colors"
          >
            <FilePlus2 className="mt-0.5 h-4 w-4 text-[var(--accent-primary)] shrink-0" />
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                Abrir em Nova Aba separada
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Cria um novo arquivo independente mantendo o documento atual intacto.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onChooseInsertBefore}
            className="flex w-full items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-left hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/50 transition-colors"
          >
            <ArrowUpToLine className="mt-0.5 h-4 w-4 text-blue-600 shrink-0" />
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                Inserir ANTES das páginas atuais
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Adiciona as páginas deste PDF no início de "{activeDocTitle}".
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onChooseInsertAfter}
            className="flex w-full items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-left hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/50 transition-colors"
          >
            <ArrowDownToLine className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
            <div>
              <div className="font-semibold text-[var(--text-primary)]">
                Inserir APÓS as páginas atuais
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Anexa as páginas deste PDF ao final de "{activeDocTitle}".
              </div>
            </div>
          </button>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[34px] rounded-xl border border-[var(--border-hairline)] px-4 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
