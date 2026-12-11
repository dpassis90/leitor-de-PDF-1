import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { WindowHeaderActions } from './WindowControlsHeader';

export interface PdfSearchOptions {
  query: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  scope: 'all' | 'current-page';
  includeAnnotations: boolean;
}

interface PdfSearchBarProps {
  open: boolean;
  minimizedToBar: boolean;
  initialOptions: PdfSearchOptions;
  currentMatchIdx: number;
  totalMatches: number;
  currentPageNumber: number;
  onSubmitSearch: (options: PdfSearchOptions) => void;
  onNextMatch: () => void;
  onPrevMatch: () => void;
  onReopenFilterModal: () => void;
  onClose: () => void;
}

export const PdfSearchBar: React.FC<PdfSearchBarProps> = ({
  open,
  minimizedToBar,
  initialOptions,
  currentMatchIdx,
  totalMatches,
  currentPageNumber,
  onSubmitSearch,
  onNextMatch,
  onPrevMatch,
  onReopenFilterModal,
  onClose,
}) => {
  const [query, setQuery] = useState(initialOptions.query);
  const [caseSensitive, setCaseSensitive] = useState(initialOptions.caseSensitive);
  const [wholeWord, setWholeWord] = useState(initialOptions.wholeWord);
  const [scope, setScope] = useState<'all' | 'current-page'>(initialOptions.scope);
  const [includeAnnotations, setIncludeAnnotations] = useState(initialOptions.includeAnnotations);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open && !minimizedToBar) {
      setQuery(initialOptions.query);
      setCaseSensitive(initialOptions.caseSensitive);
      setWholeWord(initialOptions.wholeWord);
      setScope(initialOptions.scope);
      setIncludeAnnotations(initialOptions.includeAnnotations);
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 40);
    }
  }, [open, minimizedToBar, initialOptions]);

  if (!open) return null;

  // Compact Floating Search Bar after user hits "Buscar"
  if (minimizedToBar) {
    return (
      <div className="fixed top-20 right-4 z-40 flex items-center gap-1 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)]/95 px-2.5 py-1.5 text-xs shadow-xl backdrop-blur-md max-w-[calc(100vw-24px)]">
        <Search className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
        <span className="max-w-[140px] truncate font-semibold text-[var(--text-primary)]">
          {initialOptions.query}
        </span>

        <span className="font-mono-nums rounded-md bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
          {totalMatches > 0 ? `${currentMatchIdx + 1} / ${totalMatches}` : '0 / 0'}
        </span>

        <button
          type="button"
          onClick={onPrevMatch}
          disabled={totalMatches === 0}
          title="Ocorrência anterior"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onNextMatch}
          disabled={totalMatches === 0}
          title="Próxima ocorrência"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-[var(--border-hairline)] mx-0.5" />

        <button
          type="button"
          onClick={onReopenFilterModal}
          title="Voltar à janela de filtros e alterar palavra buscada"
          className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] whitespace-nowrap"
        >
          <ArrowLeft className="h-3 w-3" />
          Voltar
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Fechar busca e limpar destaques"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  // Full Filter & Query Modal before confirming search
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    onSubmitSearch({
      query: cleaned,
      caseSensitive,
      wholeWord,
      scope,
      includeAnnotations,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Buscar Palavra ou Trecho no PDF
            </h3>
          </div>
          <WindowHeaderActions
            onClose={onClose}
            closeLabel="Fechar janela de busca"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block font-semibold text-[var(--text-secondary)]">
            Palavra ou expressão a localizar
          </label>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Digite a palavra ou frase do PDF..."
            className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Filtros de Busca
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                scope === 'all'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
            >
              Todo o PDF / Documento
            </button>
            <button
              type="button"
              onClick={() => setScope('current-page')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                scope === 'current-page'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
            >
              Somente Página {currentPageNumber}
            </button>
          </div>

          <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-[11px] text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={caseSensitive}
              onChange={(e) => setCaseSensitive(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
            />
            Diferenciar maiúsculas e minúsculas (Aa)
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={wholeWord}
              onChange={(e) => setWholeWord(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
            />
            Apenas palavra inteira (exata)
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={includeAnnotations}
              onChange={(e) => setIncludeAnnotations(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
            />
            Incluir anotações, post-its e caixas de texto
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] rounded-xl border border-[var(--border-hairline)] px-4 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!query.trim()}
            className="min-h-[36px] flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 font-semibold text-white hover:opacity-95 disabled:opacity-45"
          >
            <Search className="h-3.5 w-3.5" />
            Buscar e Minimizar
          </button>
        </div>
      </form>
    </div>
  );
};
