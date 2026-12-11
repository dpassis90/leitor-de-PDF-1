import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type { ChartDataPoint, EmbeddedChart } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface ChartBuilderModalProps {
  open: boolean;
  minimized?: boolean;
  onMinimize?: () => void;
  onClose: () => void;
  onInsertChart: (chart: EmbeddedChart) => void;
}

export const ChartBuilderModal: React.FC<ChartBuilderModalProps> = ({
  open,
  minimized = false,
  onMinimize,
  onClose,
  onInsertChart,
}) => {
  const [title, setTitle] = useState('Horas de Estudo por Matéria');
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie'>('bar');
  const [rows, setRows] = useState<ChartDataPoint[]>([
    { label: 'Biologia', value: 8 },
    { label: 'Química', value: 6 },
    { label: 'Física', value: 5 },
    { label: 'História', value: 4 },
  ]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const validRows = rows.filter((r) => r.label.trim().length > 0);
    if (validRows.length === 0) return;
    onInsertChart({
      id: `chart_${Date.now().toString(36)}`,
      title: title.trim() || 'Gráfico de Estudo',
      chartType,
      data: validRows,
    });
    onClose();
  };

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'}>
      <div className="w-full max-w-md max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Inserir Gráfico no Caderno
          </h3>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar criador de gráfico"
            closeLabel="Fechar criador de gráfico"
          />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Título do Gráfico
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[var(--bg-canvas)] p-1">
            {(
              [
                { id: 'bar', label: 'Barras' },
                { id: 'line', label: 'Linhas' },
                { id: 'pie', label: 'Pizza' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setChartType(opt.id)}
                className={`rounded-md py-1.5 text-xs font-medium ${
                  chartType === opt.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {rows.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={row.label}
                  placeholder="Rótulo"
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                    )
                  }
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <input
                  type="number"
                  value={row.value}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, value: Number(e.target.value) || 0 } : r
                      )
                    )
                  }
                  className="w-20 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-mono-nums text-[var(--text-primary)]"
                />
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-[var(--text-secondary)] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, { label: 'Novo item', value: 5 }])}
            className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar linha de dados
          </button>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
            >
              Inserir Gráfico
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
