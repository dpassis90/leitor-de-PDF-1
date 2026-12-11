import React, { useEffect, useState } from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { sanitizeHref } from '../lib/linkUtils';
import { WindowHeaderActions } from './WindowControlsHeader';

interface HyperlinkPromptModalProps {
  open: boolean;
  minimized?: boolean;
  initialExcerpt?: string;
  onMinimize?: () => void;
  onClose: () => void;
  onConfirm: (payload: { label: string; url: string }) => void;
}

export const HyperlinkPromptModal: React.FC<HyperlinkPromptModalProps> = ({
  open,
  minimized = false,
  initialExcerpt = '',
  onMinimize,
  onClose,
  onConfirm,
}) => {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLabel(initialExcerpt.trim().slice(0, 80));
      setUrl('');
      setErrorMsg(null);
    }
  }, [open, initialExcerpt]);

  if (!open || minimized) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = sanitizeHref(url);
    if (!safeUrl) {
      setErrorMsg('Informe um endereço válido (ex: https://..., whatsapp://, notion://).');
      return;
    }
    const cleanLabel = label.trim() || 'Abrir Link';
    onConfirm({ label: cleanLabel, url: safeUrl });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
            <h3 className="font-display truncate text-sm font-bold text-[var(--text-primary)]">
              Vincular Hiperlink com Nome
            </h3>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar janela"
            closeLabel="Fechar"
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
              Nome / Título visível do link
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex: Aula no YouTube, Questões no QConcursos, Abrir Notion..."
              autoFocus
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
              Link do site ou aplicativo
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="https://... ou whatsapp:// / anki:// / notion://"
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 px-2.5 py-1.5 text-[11px] text-red-600 dark:text-red-400">
              {errorMsg}
            </p>
          )}

          <p className="text-[11px] text-[var(--text-secondary)]">
            Apenas o título aparecerá no texto ou na folha — ao clicar, você abre o site ou app vinculado diretamente.
          </p>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Salvar Hiperlink
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
