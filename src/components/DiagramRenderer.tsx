import React from 'react';
import { Trash2 } from 'lucide-react';
import type { DiagramData, DiagramNode, EmbeddedChart } from '../types/study';

export const DiagramRenderer: React.FC<{
  diagram: DiagramData;
  compact?: boolean;
}> = ({ diagram, compact = false }) => {
  const nodes = Array.isArray(diagram.nodes) ? diagram.nodes : [];
  const root = nodes.find((n) => !n.parentId || n.level === 0) || nodes[0];

  const getChildren = (parentId: string): DiagramNode[] =>
    nodes.filter((n) => n.parentId === parentId && n.id !== parentId);

  if (!root) {
    return (
      <div className="p-4 text-sm text-[var(--text-secondary)]">
        Estrutura de diagrama vazia.
      </div>
    );
  }

  const level1 = getChildren(root.id);
  const orphans = nodes.filter(
    (n) => n.id !== root.id && n.parentId !== root.id && !level1.some((l1) => l1.id === n.parentId)
  );
  const topBranches = level1.length > 0 ? level1 : orphans;

  return (
    <div
      className={`rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] ${
        compact ? 'p-3' : 'p-5'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
        <div>
          <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
            {diagram.title}
          </h4>
          {diagram.summary && (
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{diagram.summary}</p>
          )}
        </div>
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          {diagram.diagramType === 'mindmap'
            ? 'Mapa Mental'
            : diagram.diagramType === 'flowchart'
              ? 'Fluxograma'
              : 'Organograma'}
        </span>
      </div>

      {/* Root Node */}
      <div className="flex flex-col items-center">
        <div className="max-w-sm rounded-lg border-2 border-[var(--accent-primary)] bg-[var(--accent-soft)] px-4 py-2.5 text-center">
          <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
            {root.label}
          </div>
          {root.detail && (
            <div className="mt-0.5 text-xs text-[var(--text-secondary)]">{root.detail}</div>
          )}
        </div>

        {topBranches.length > 0 && (
          <>
            <div className="h-5 w-px bg-[var(--border-hairline)]" />
            <div className="w-full border-t border-[var(--border-hairline)] pt-4">
              <div
                className={`grid gap-3 ${
                  compact
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {topBranches.map((branch) => {
                  const subNodes = getChildren(branch.id);
                  return (
                    <div
                      key={branch.id}
                      className="flex flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                    >
                      <div className="font-display text-xs font-semibold text-[var(--accent-primary)]">
                        {branch.label}
                      </div>
                      {branch.detail && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {branch.detail}
                        </p>
                      )}
                      {subNodes.length > 0 && (
                        <ul className="mt-2.5 space-y-1.5 border-t border-[var(--border-hairline)] pt-2">
                          {subNodes.map((sub) => (
                            <li key={sub.id} className="text-xs text-[var(--text-primary)]">
                              <span className="font-medium">{sub.label}</span>
                              {sub.detail ? (
                                <span className="text-[var(--text-secondary)]"> — {sub.detail}</span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const CHART_COLORS = ['#1d4ed8', '#0f766e', '#d97706', '#7c3aed', '#dc2626', '#0284c7'];

export const EmbeddedChartCard: React.FC<{
  chart: EmbeddedChart;
  onRemove?: (id: string) => void;
}> = ({ chart, onRemove }) => {
  const maxVal = Math.max(1, ...chart.data.map((d) => d.value));
  const totalVal = Math.max(
    1,
    chart.data.reduce((acc, d) => acc + Math.max(0, d.value), 0)
  );

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="font-display text-sm font-semibold text-[var(--text-primary)]">
          {chart.title}
        </h4>
        {onRemove && (
          <button
            type="button"
            onClick={() => onRemove(chart.id)}
            title="Remover gráfico"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {chart.chartType === 'bar' && (
        <div className="space-y-2.5">
          {chart.data.map((item, idx) => {
            const pct = Math.round((item.value / maxVal) * 100);
            return (
              <div key={`${item.label}-${idx}`} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                  <span className="font-mono-nums text-[var(--text-secondary)]">{item.value}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {chart.chartType === 'line' && (
        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 420 150" className="h-36 w-full min-w-[280px]">
            <line x1="28" y1="120" x2="400" y2="120" stroke="currentColor" strokeOpacity="0.2" />
            <polyline
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="2.5"
              points={chart.data
                .map((d, i) => {
                  const x =
                    chart.data.length === 1
                      ? 210
                      : 36 + (i * 340) / Math.max(1, chart.data.length - 1);
                  const y = 114 - (d.value / maxVal) * 88;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {chart.data.map((d, i) => {
              const x =
                chart.data.length === 1
                  ? 210
                  : 36 + (i * 340) / Math.max(1, chart.data.length - 1);
              const y = 114 - (d.value / maxVal) * 88;
              return (
                <g key={`${d.label}-${i}`}>
                  <circle cx={x} cy={y} r="4" fill="#1d4ed8" />
                  <text
                    x={x}
                    y={y - 9}
                    textAnchor="middle"
                    className="fill-current text-[10px] font-mono-nums"
                  >
                    {d.value}
                  </text>
                  <text
                    x={x}
                    y="138"
                    textAnchor="middle"
                    className="fill-current text-[10px] opacity-75"
                  >
                    {d.label.slice(0, 10)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {chart.chartType === 'pie' && (
        <div className="flex flex-wrap items-center gap-6">
          <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0 -rotate-90">
            {chart.data.reduce<{ offset: number; els: React.ReactNode[] }>(
              (acc, d, idx) => {
                const frac = Math.max(0, d.value) / totalVal;
                const circumference = 2 * Math.PI * 40;
                const dash = frac * circumference;
                const el = (
                  <circle
                    key={`${d.label}-${idx}`}
                    cx="60"
                    cy="60"
                    r="40"
                    fill="transparent"
                    stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                    strokeWidth="22"
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={-acc.offset}
                  />
                );
                return {
                  offset: acc.offset + dash,
                  els: [...acc.els, el],
                };
              },
              { offset: 0, els: [] }
            ).els}
          </svg>
          <div className="flex-1 space-y-1.5">
            {chart.data.map((d, idx) => (
              <div key={`${d.label}-${idx}`} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[var(--text-primary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  {d.label}
                </span>
                <span className="font-mono-nums text-[var(--text-secondary)]">
                  {d.value} ({Math.round((d.value / totalVal) * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
