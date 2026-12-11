import React from 'react';
import { Save, X } from 'lucide-react';

interface CloseDocumentPromptModalProps {
  isOpen: boolean;
  documentTitle: string;
  hasUnsavedEdits: boolean;
  isSaving?: boolean;
  onSaveAndClose: () => void;
  onCloseWithoutSaving: () => void;
  onCancel: () => void;
}

export const CloseDocumentPromptModal: React.FC<CloseDocumentPromptModalProps> = ({
  isOpen,
  documentTitle,
  hasUnsavedEdits,
  isSaving = false,
  onSaveAndClose,
  onCloseWithoutSaving,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Save className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Salvar antes de fechar?
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            Deseja salvar as alterações em{' '}
            <span className="font-semibold">"{documentTitle}"</span> antes de fechar a aba?
          </p>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            {hasUnsavedEdits
              ? 'Um rascunho temporário foi mantido localmente para evitar perda de dados. Ao salvar, as anotações são gravadas em definitivo.'
              : 'Confirme para gravar definitivamente o estado atual do arquivo ou fechar sem salvar modificações pendentes.'}
          </p>
        </div>

        <div className="px-5 py-3.5 bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onCloseWithoutSaving}
            disabled={isSaving}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-hairline)] text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
          >
            Fechar sem Salvar
          </button>
          <button
            type="button"
            onClick={onSaveAndClose}
            disabled={isSaving}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-60"
          >
            {isSaving ? 'Salvando...' : 'Salvar e Fechar'}
          </button>
        </div>
      </div>
    </div>
  );
};
