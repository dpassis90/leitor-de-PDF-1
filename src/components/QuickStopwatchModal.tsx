import React, { useMemo } from 'react';
import {
  Bell,
  Clock,
  FileText,
  Hourglass,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
  Volume2,
} from 'lucide-react';
import {
  formatDurationClock,
  formatDurationHuman,
  getNoteStudyStats,
  playStopwatchAlertChime,
  type StudySessionLog,
} from '../lib/studyPlannerStore';
import type { StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

export type StopwatchMode = 'countup' | 'countdown';

interface QuickStopwatchModalProps {
  open: boolean;
  activeNote: StudyNote | undefined;
  sessionLogs: StudySessionLog[];
  recordLabel: string;
  onChangeRecordLabel: (label: string) => void;
  mode: StopwatchMode;
  onChangeMode: (mode: StopwatchMode) => void;
  targetMinutes: number;
  onChangeTargetMinutes: (mins: number) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  elapsedSec: number;
  running: boolean;
  hasStarted: boolean;
  onStart: () => void;
  onPauseResume: () => void;
  onSaveAndStop: () => void;
  onReset: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

const COUNTDOWN_PRESETS = [15, 25, 45, 60, 90];

export const QuickStopwatchModal: React.FC<QuickStopwatchModalProps> = ({
  open,
  activeNote,
  sessionLogs,
  recordLabel,
  onChangeRecordLabel,
  mode,
  onChangeMode,
  targetMinutes,
  onChangeTargetMinutes,
  soundEnabled,
  onToggleSound,
  elapsedSec,
  running,
  hasStarted,
  onStart,
  onPauseResume,
  onSaveAndStop,
  onReset,
  onMinimize,
  onClose,
}) => {
  const noteStats = useMemo(() => {
    if (!activeNote) return { totalSec: 0, lastDaySec: 0, lastDateISO: null };
    return getNoteStudyStats(sessionLogs, activeNote.id);
  }, [activeNote, sessionLogs]);

  if (!open) return null;

  const targetSec = Math.max(60, Math.round(targetMinutes * 60));
  const displayedSec =
    mode === 'countdown' ? Math.max(0, targetSec - elapsedSec) : elapsedSec;

  const lastDateLabel = noteStats.lastDateISO
    ? noteStats.lastDateISO.split('-').reverse().join('/')
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onMinimize}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        role="dialog"
        aria-label="Cronometrar Estudo"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Timer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                Cronometrar Estudo
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {activeNote ? `Vinculado a: ${activeNote.title}` : 'Sessão livre de estudos'}
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar janela mantendo cronômetro"
            closeLabel="Fechar janela"
          />
        </div>

        <div className="p-4 space-y-4 text-xs">
          {/* Active PDF Stats */}
          {activeNote && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                <div className="min-w-0">
                  <p className="font-semibold text-[var(--text-primary)] truncate">
                    {activeNote.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {lastDateLabel
                      ? `Último estudo (${lastDateLabel}): ${formatDurationHuman(noteStats.lastDaySec)}`
                      : 'Nenhum registro anterior neste documento'}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[10px] uppercase tracking-wide text-[var(--text-secondary)]">
                  Total no PDF
                </div>
                <div className="font-mono-nums text-xs font-bold text-[var(--accent-primary)]">
                  {formatDurationHuman(noteStats.totalSec)}
                </div>
              </div>
            </div>
          )}

          {/* Editable Record Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="quick-stopwatch-label"
              className="block text-[11px] font-semibold text-[var(--text-secondary)]"
            >
              Nome do registro do cronômetro
            </label>
            <input
              id="quick-stopwatch-label"
              type="text"
              value={recordLabel}
              onChange={(e) => onChangeRecordLabel(e.target.value)}
              placeholder={activeNote ? activeNote.title : 'Ex.: Revisão de Direito Administrativo'}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          {/* Count-up vs Countdown Mode Switch */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={hasStarted && elapsedSec > 0}
              onClick={() => onChangeMode('countup')}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-60 ${
                mode === 'countup'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Progressiva</div>
                <div className="text-[10px] opacity-85">Conta de 00:00 em diante</div>
              </div>
            </button>
            <button
              type="button"
              disabled={hasStarted && elapsedSec > 0}
              onClick={() => onChangeMode('countdown')}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors disabled:opacity-60 ${
                mode === 'countdown'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Hourglass className="h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Regressiva</div>
                <div className="text-[10px] opacity-85">Com alerta ao terminar</div>
              </div>
            </button>
          </div>

          {/* Countdown Target Settings */}
          {mode === 'countdown' && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                  Tempo estabelecido (minutos)
                </span>
                <input
                  type="number"
                  min={1}
                  max={480}
                  disabled={hasStarted && elapsedSec > 0}
                  value={targetMinutes}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isNaN(v)) onChangeTargetMinutes(Math.max(1, Math.min(480, v)));
                  }}
                  className="w-20 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-center font-mono-nums text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {COUNTDOWN_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    disabled={hasStarted && elapsedSec > 0}
                    onClick={() => onChangeTargetMinutes(mins)}
                    className={`rounded-lg border px-2.5 py-1 font-mono-nums text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                      targetMinutes === mins
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-primary)]"
                >
                  <Bell
                    className={`h-3.5 w-3.5 ${
                      soundEnabled ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] opacity-50'
                    }`}
                  />
                  Alerta sonoro ao atingir 00:00:00: {soundEnabled ? 'Ativado' : 'Desativado'}
                </button>
                <button
                  type="button"
                  onClick={() => playStopwatchAlertChime()}
                  title="Testar som de alerta"
                  className="flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                >
                  <Volume2 className="h-3 w-3" />
                  Testar som
                </button>
              </div>
            </div>
          )}

          {/* Live Clock Display */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-5 px-4 text-center space-y-1">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {mode === 'countdown' ? 'Tempo Restante' : 'Tempo Decorrido'}
            </div>
            <div className="font-mono-nums text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {formatDurationClock(displayedSec)}
            </div>
            {mode === 'countdown' && elapsedSec > 0 && (
              <div className="font-mono-nums text-[11px] text-[var(--text-secondary)]">
                Estudado até agora: {formatDurationClock(elapsedSec)}
              </div>
            )}
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {!hasStarted ? (
              <button
                type="button"
                onClick={onStart}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
              >
                <Play className="h-4 w-4" />
                Iniciar Contagem
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onPauseResume}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 ${
                    running ? 'bg-amber-600' : 'bg-[var(--accent-primary)]'
                  }`}
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? 'Pausar' : 'Retomar'}
                </button>
                <button
                  type="button"
                  onClick={onSaveAndStop}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Square className="h-3.5 w-3.5" />
                  Salvar &amp; Encerrar
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  title="Zerar cronômetro sem salvar"
                  className="flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5 text-[var(--text-secondary)] hover:text-red-600"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
