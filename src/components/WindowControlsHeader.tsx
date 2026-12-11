import React from 'react';
import { Maximize2, Minus, X } from 'lucide-react';

export interface MinimizedWindowEntry {
  id: string;
  title: string;
  onRestore: () => void;
  onClose: () => void;
}

interface WindowHeaderActionsProps {
  onMinimize?: () => void;
  onClose: () => void;
  minimizeLabel?: string;
  closeLabel?: string;
}

export const WindowHeaderActions: React.FC<WindowHeaderActionsProps> = ({
  onMinimize,
  onClose,
  minimizeLabel = 'Ocultar janela mantendo estado',
  closeLabel = 'Fechar janela',
}) => {
  return (
    <div className="flex items-center gap-1 shrink-0">
      {onMinimize && (
        <button
          type="button"
          onClick={onMinimize}
          title={minimizeLabel}
          aria-label={minimizeLabel}
          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors"
        >
          <Minus className="h-4 w-4" />
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        title={closeLabel}
        aria-label={closeLabel}
        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600 transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

interface MinimizedWindowsDockProps {
  items: MinimizedWindowEntry[];
}

export const MinimizedWindowsDock: React.FC<MinimizedWindowsDockProps> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <div className="fixed bottom-3 left-3 z-40 flex flex-wrap items-center gap-1.5 max-w-[calc(100vw-110px)]">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs shadow-lg"
        >
          <button
            type="button"
            onClick={item.onRestore}
            title={`Restaurar janela "${item.title}"`}
            className="flex items-center gap-1.5 px-1.5 py-1 font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] whitespace-nowrap"
          >
            <Maximize2 className="h-3 w-3 text-[var(--accent-primary)] shrink-0" />
            <span className="max-w-[140px] truncate">{item.title}</span>
          </button>
          <button
            type="button"
            onClick={item.onClose}
            title={`Fechar "${item.title}"`}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
};
