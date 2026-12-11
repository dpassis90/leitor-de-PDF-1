import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, FileUp, X } from 'lucide-react';
import type { StudyNote, SyncStatus } from '../types/study';

interface RightMinimizedTabsDockProps {
  openNotes: StudyNote[];
  activeNoteId: string;
  isNoteDirty: (noteId: string) => boolean;
  getNoteSyncStatus: (noteId: string) => SyncStatus;
  onRestoreTab: (noteId: string) => void;
  onRequestCloseTab: (noteId: string) => void;
}

export const RightMinimizedTabsDock: React.FC<RightMinimizedTabsDockProps> = ({
  openNotes,
  activeNoteId,
  isNoteDirty,
  getNoteSyncStatus,
  onRestoreTab,
  onRequestCloseTab,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (openNotes.length === 0) return null;

  return (
    <aside
      aria-label="Abas abertas recolhidas"
      className={`shrink-0 h-full border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col transition-all duration-150 ${
        expanded ? 'w-60' : 'w-12'
      }`}
    >
      <div className="h-10 px-2 border-b border-[var(--border-hairline)] flex items-center justify-between gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full h-7 rounded-md flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
          title={expanded ? 'Recolher barra lateral de abas' : 'Expandir abas abertas'}
        >
          {expanded ? (
            <>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Abas Abertas ({openNotes.length})</span>
            </>
          ) : (
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-2 px-1.5 space-y-1.5">
        {openNotes.map((tab) => {
          const isPdf = tab.docType === 'pdf';
          const dirty = isNoteDirty(tab.id);
          const syncStatus = getNoteSyncStatus(tab.id);
          const isActive = tab.id === activeNoteId;

          return (
            <div
              key={tab.id}
              onClick={() => onRestoreTab(tab.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onRestoreTab(tab.id);
              }}
              title={`${tab.title}${dirty ? ' (Alterações não salvas)' : ''} — Clique para reabrir`}
              className={`group relative rounded-lg border transition-colors cursor-pointer ${
                isActive
                  ? 'border-blue-500/60 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              } ${expanded ? 'px-2.5 py-2 flex items-center justify-between gap-2' : 'p-2 flex flex-col items-center justify-center gap-1'}`}
            >
              <div className="relative flex items-center gap-2 min-w-0">
                {isPdf ? (
                  <FileUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                )}
                {(dirty || syncStatus === 'pending') && (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      expanded ? '' : 'absolute -top-1 -right-1'
                    } ${syncStatus === 'pending' ? 'bg-amber-500' : 'bg-blue-500'}`}
                  />
                )}
                {expanded && (
                  <span className="text-xs font-medium truncate">{tab.title}</span>
                )}
              </div>

              {expanded && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRequestCloseTab(tab.id);
                  }}
                  className="p-0.5 rounded hover:bg-red-500/15 text-[var(--text-muted)] hover:text-red-500 shrink-0"
                  title="Fechar aba"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
