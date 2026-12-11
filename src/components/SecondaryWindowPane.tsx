import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  ExternalLink,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { StylusCanvas } from './StylusCanvas';
import type {
  ActiveTool,
  CustomFontItem,
  NotePage,
  PaperStyle,
  StudyNote,
} from '../types/study';

interface SecondaryWindowPaneProps {
  mode: 'split' | 'floating';
  note: StudyNote | undefined;
  allNotes: StudyNote[];
  pages: NotePage[];
  defaultPaper: PaperStyle;
  defaultSpacing: number;
  isDarkTheme: boolean;
  allFonts: CustomFontItem[];
  activeFontFamily: string;
  activeTool: ActiveTool;
  penColor: string;
  penWidth: number;
  highlightOpacity: number;
  palmRejection: boolean;
  onSelectSecondaryNote: (noteId: string) => void;
  onPromoteToMain: (noteId: string) => void;
  onToggleMode: () => void;
  onUpdatePage: (noteId: string, pageId: string, patch: Partial<NotePage>) => void;
  onClose: () => void;
}

export const SecondaryWindowPane: React.FC<SecondaryWindowPaneProps> = ({
  mode,
  note,
  allNotes,
  pages,
  defaultPaper,
  defaultSpacing,
  isDarkTheme,
  allFonts,
  activeFontFamily,
  activeTool,
  penColor,
  penWidth,
  highlightOpacity,
  palmRejection,
  onSelectSecondaryNote,
  onPromoteToMain,
  onToggleMode,
  onUpdatePage,
  onClose,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState(0.76);
  const [floatPos, setFloatPos] = useState({ x: 36, y: 84 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  useEffect(() => {
    setPageIdx(0);
  }, [note?.id]);

  if (!note) return null;

  const safeIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIdx];

  const innerContent = (
    <>
      {/* Secondary Window Header */}
      <div
        onPointerDown={(e) => {
          if (mode !== 'floating') return;
          if ((e.target as HTMLElement).closest('button, select, input')) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: floatPos.x,
            origY: floatPos.y,
          };
        }}
        onPointerMove={(e) => {
          if (mode !== 'floating' || !dragRef.current) return;
          const nx = Math.max(8, Math.min(window.innerWidth - 300, dragRef.current.origX + (e.clientX - dragRef.current.startX)));
          const ny = Math.max(8, Math.min(window.innerHeight - 160, dragRef.current.origY + (e.clientY - dragRef.current.startY)));
          setFloatPos({ x: nx, y: ny });
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs ${
          mode === 'floating' ? 'cursor-move' : ''
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Columns2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
          <select
            value={note.id}
            onChange={(e) => onSelectSecondaryNote(e.target.value)}
            aria-label="Documento na janela secundária"
            className="min-w-0 flex-1 max-w-[220px] truncate rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
          >
            {allNotes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {pages.length > 1 && (
            <>
              <button
                type="button"
                disabled={safeIdx <= 0}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                className="rounded p-1 hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                title="Página anterior"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-nums text-[11px] text-[var(--text-secondary)]">
                {safeIdx + 1}/{pages.length}
              </span>
              <button
                type="button"
                disabled={safeIdx >= pages.length - 1}
                onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
                className="rounded p-1 hover:bg-[var(--bg-surface-muted)] disabled:opacity-30"
                title="Próxima página"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
            className="rounded p-1 hover:bg-[var(--bg-surface-muted)]"
            title="Diminuir zoom"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.3, Math.round((z + 0.1) * 10) / 10))}
            className="rounded p-1 hover:bg-[var(--bg-surface-muted)]"
            title="Aumentar zoom"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onPromoteToMain(note.id)}
            title="Trazer para aba principal"
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--accent-primary)]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMode}
            title={mode === 'split' ? 'Destacar em janela flutuante' : 'Fixar lado a lado'}
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
          >
            {mode === 'split' ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Fechar janela secundária"
            className="rounded p-1 text-[var(--text-secondary)] hover:bg-red-50 hover:text-red-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Secondary Document View */}
      <div className="study-scroll flex-1 overflow-auto bg-[var(--bg-canvas)] p-3 space-y-4">
        {note.plainText && !currentPage?.backgroundImage && (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap">
            {note.plainText}
          </div>
        )}
        {currentPage ? (
          <StylusCanvas
            noteId={note.id}
            page={currentPage}
            pageIndex={safeIdx}
            totalPages={pages.length}
            continuousMode={false}
            paperStyle={note.paperStyle || defaultPaper}
            paperSpacing={note.paperSpacing ?? defaultSpacing}
            notePageSize={note.pageSize}
            notePageOrientation={note.pageOrientation}
            notePageBgColor={note.pageBgColor}
            isDarkTheme={isDarkTheme}
            activeTool={activeTool === 'cursor' || activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'eraser' ? activeTool : 'cursor'}
            penColor={penColor}
            penWidth={penWidth}
            highlightOpacity={highlightOpacity}
            palmRejection={palmRejection}
            zoom={zoom}
            allFonts={allFonts}
            activeFontFamily={activeFontFamily}
            onUpdatePage={(patch) => onUpdatePage(note.id, currentPage.id, patch)}
            onTextSelectionChange={() => {}}
            onOpenImageEditor={() => {}}
          />
        ) : (
          <div className="p-6 text-center text-xs text-[var(--text-secondary)]">
            Carregando páginas do documento...
          </div>
        )}
      </div>
    </>
  );

  if (mode === 'floating') {
    return (
      <div
        style={{ left: `${floatPos.x}px`, top: `${floatPos.y}px` }}
        className="fixed z-40 flex h-[74vh] w-[min(92vw,540px)] flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
      >
        {innerContent}
      </div>
    );
  }

  return (
    <aside className="hidden md:flex w-[44%] min-w-[360px] max-w-[660px] flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {innerContent}
    </aside>
  );
};
