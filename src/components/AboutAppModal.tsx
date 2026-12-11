import React from 'react';
import { Info, ShieldAlert } from 'lucide-react';
import { WindowHeaderActions } from './WindowControlsHeader';

interface AboutAppModalProps {
  open: boolean;
  minimized?: boolean;
  onMinimize?: () => void;
  onClose: () => void;
}

export const AboutAppModal: React.FC<AboutAppModalProps> = ({
  open,
  minimized = false,
  onMinimize,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className={
        minimized
          ? 'hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4'
      }
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <Info className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
              Sobre o Aplicativo
            </h3>
          </div>
          <WindowHeaderActions onMinimize={onMinimize} onClose={onClose} />
        </div>

        <div className="flex-1 overflow-auto p-5 text-sm leading-relaxed text-[var(--text-primary)] space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
            <p className="font-semibold text-[var(--text-primary)]">
              Aplicativo criado por Daniel Passos Assis, o lindo, gostoso, Ranger Verde, másculo, charmoso, sexy e humilde.
            </p>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Todos direitos reservados.
            </p>
            <div className="flex items-start gap-2 pt-1 text-xs text-[var(--text-secondary)]">
              <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <p>
                Proibido copiar e reproduzir sem autorização, sob risco de sofrer as consequências da espada da justiça.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              title="Fechar janela Sobre o Aplicativo"
              className="min-h-[36px] rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
