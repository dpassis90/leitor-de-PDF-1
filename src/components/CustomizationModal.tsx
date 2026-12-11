import React from 'react';
import { X } from 'lucide-react';
import {
  PAPER_OPTIONS,
  THEME_OPTIONS,
  type AppTheme,
  type PaperStyle,
} from '../types/study';

interface CustomizationModalProps {
  open: boolean;
  theme: AppTheme;
  defaultPaper: PaperStyle;
  currentNotePaper: PaperStyle;
  aiFloatingVisible: boolean;
  aiPaused: boolean;
  onClose: () => void;
  onChangeTheme: (theme: AppTheme) => void;
  onChangeNotePaper: (paper: PaperStyle) => void;
  onChangeDefaultPaper: (paper: PaperStyle) => void;
  onToggleAiVisible: () => void;
  onToggleAiPaused: () => void;
  onOpenPageFormatModal?: () => void;
}

export const CustomizationModal: React.FC<CustomizationModalProps> = ({
  open,
  theme,
  defaultPaper,
  currentNotePaper,
  aiFloatingVisible,
  aiPaused,
  onClose,
  onChangeTheme,
  onChangeNotePaper,
  onChangeDefaultPaper,
  onToggleAiVisible,
  onToggleAiPaused,
  onOpenPageFormatModal,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl max-h-[88vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Temas, Cadernos e Interface
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5">
          {/* App Theme */}
          <div>
            <h4 className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              Tema Visual do Aplicativo
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-medium transition-colors ${
                    theme === t.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]'
                  }`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-full border border-slate-300"
                    style={{ backgroundColor: t.swatch }}
                  />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Paper Background for Current Note */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[var(--text-secondary)]">
                Plano de Fundo Padrão deste Caderno
              </h4>
              {onOpenPageFormatModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPageFormatModal();
                  }}
                  className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Ajustar espaçamento e página atual →
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
              {PAPER_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChangeNotePaper(p.id);
                    if (defaultPaper !== p.id) onChangeDefaultPaper(p.id);
                  }}
                  className={`rounded-xl border p-2 text-xs font-medium transition-colors truncate ${
                    currentNotePaper === p.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Floating AI Button Controls */}
          <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <h4 className="text-xs font-semibold text-[var(--text-secondary)]">
              Botão Flutuante de IA
            </h4>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Exibir botão flutuante na tela de leitura
              </span>
              <input
                type="checkbox"
                checked={aiFloatingVisible}
                onChange={onToggleAiVisible}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3.5 py-2.5 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                Pausar funções de IA temporariamente
              </span>
              <input
                type="checkbox"
                checked={aiPaused}
                onChange={onToggleAiPaused}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
