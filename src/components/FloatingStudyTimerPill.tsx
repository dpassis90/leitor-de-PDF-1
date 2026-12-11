import React from 'react';
import { Check, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { formatDurationClock } from '../lib/studyPlannerStore';

interface FloatingStudyTimerPillProps {
  visible: boolean;
  running: boolean;
  elapsedSec: number;
  targetLabel: string;
  onToggleRun: () => void;
  onSaveSession: () => void;
  onReset: () => void;
  onOpenHubTimer: () => void;
}

export const FloatingStudyTimerPill: React.FC<FloatingStudyTimerPillProps> = ({
  visible,
  running,
  elapsedSec,
  targetLabel,
  onToggleRun,
  onSaveSession,
  onReset,
  onOpenHubTimer,
}) => {
  if (!visible) return null;

  return (
    <div
      className="fixed bottom-14 left-3 z-40 flex items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3 py-1.5 shadow-xl backdrop-blur-sm text-xs"
      role="region"
      aria-label="Cronômetro de Estudos Ativo"
    >
      <button
        type="button"
        onClick={onOpenHubTimer}
        title="Abrir central de Cronômetro, O que tem pra hoje? e Edital"
        className="flex items-center gap-2 min-w-0 hover:text-[var(--accent-primary)]"
      >
        <Timer
          className={`h-4 w-4 shrink-0 ${
            running ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--accent-primary)]'
          }`}
        />
        <span className="font-mono-nums font-bold text-sm text-[var(--text-primary)]">
          {formatDurationClock(elapsedSec)}
        </span>
        <span className="hidden sm:inline max-w-[130px] truncate text-[11px] text-[var(--text-secondary)]">
          · {targetLabel || 'Estudo Livre'}
        </span>
      </button>

      <div className="h-4 w-px bg-[var(--border-hairline)]" />

      <button
        type="button"
        onClick={onToggleRun}
        title={running ? 'Pausar cronômetro' : 'Retomar cronômetro'}
        className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
          running
            ? 'bg-amber-500/15 text-amber-600 hover:bg-amber-500/25'
            : 'bg-[var(--accent-primary)] text-white hover:opacity-95'
        }`}
      >
        {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>

      {elapsedSec > 0 && (
        <button
          type="button"
          onClick={onSaveSession}
          title="Salvar tempo registrado no histórico diário"
          className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
        >
          <Check className="h-3 w-3" />
          Salvar
        </button>
      )}

      {elapsedSec > 0 && !running && (
        <button
          type="button"
          onClick={onReset}
          title="Zerar cronômetro"
          className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
};
