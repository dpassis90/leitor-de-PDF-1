import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Edit3, Flag, Plus, Star, Tag, Trash2, X } from 'lucide-react';
import type { BookmarkShape, NotePage, TextBoxAnnotation } from '../types/study';

interface BookmarksDrawerProps {
  isOpen: boolean;
  pages: NotePage[];
  onClose: () => void;
  onNavigateToBookmark: (pageNumber: number, bookmarkId: string) => void;
  onActivateBookmarkTool: () => void;
  onRenameBookmark: (pageId: string, bookmarkId: string, newTitle: string) => void;
  onDeleteBookmark: (pageId: string, bookmarkId: string) => void;
}

const BookmarkShapeMini: React.FC<{ shape?: BookmarkShape; color: string; opacity?: number }> = ({
  shape = 'ribbon',
  color,
  opacity = 1,
}) => {
  const style = { color, opacity };
  if (shape === 'flag') return <Flag className="w-4 h-4 shrink-0" style={style} />;
  if (shape === 'tag') return <Tag className="w-4 h-4 shrink-0" style={style} />;
  if (shape === 'star') return <Star className="w-4 h-4 shrink-0" style={style} />;
  return <Bookmark className="w-4 h-4 shrink-0 fill-current" style={style} />;
};

export const BookmarksDrawer: React.FC<BookmarksDrawerProps> = ({
  isOpen,
  pages,
  onClose,
  onNavigateToBookmark,
  onActivateBookmarkTool,
  onRenameBookmark,
  onDeleteBookmark,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const items = useMemo(() => {
    const collected: Array<{
      pageId: string;
      pageNumber: number;
      bookmark: TextBoxAnnotation;
    }> = [];
    for (const pg of pages) {
      for (const tb of pg.textBoxes || []) {
        if (tb.kind === 'bookmark') {
          collected.push({
            pageId: pg.id,
            pageNumber: pg.pageNumber,
            bookmark: tb,
          });
        }
      }
    }
    return collected.sort((a, b) => a.pageNumber - b.pageNumber);
  }, [pages]);

  if (!isOpen) return null;

  return (
    <aside className="w-72 shrink-0 h-full border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-col z-20">
      <div className="px-3.5 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bookmark className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <h3 className="text-xs font-bold text-[var(--text-primary)] truncate">
            Marcadores ({items.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          title="Fechar painel de marcadores"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-[var(--border-hairline)]">
        <button
          type="button"
          onClick={onActivateBookmarkTool}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Adicionar Marcador no PDF</span>
        </button>
        <p className="text-[11px] text-[var(--text-muted)] mt-1.5 leading-snug">
          Clique no documento para fixar o marcador e escolher cor, tamanho, formato e transparência.
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {items.length === 0 ? (
          <div className="text-center py-8 px-3 text-xs text-[var(--text-muted)]">
            Nenhum marcador adicionado ainda.
          </div>
        ) : (
          items.map(({ pageId, pageNumber, bookmark }) => {
            const title = bookmark.label?.trim() || bookmark.text?.trim() || `Marcador (Pág. ${pageNumber})`;
            const isEditing = editingId === bookmark.id;

            return (
              <div
                key={bookmark.id}
                className="group p-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-blue-500/50 transition-colors"
              >
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          onRenameBookmark(pageId, bookmark.id, draftTitle.trim() || title);
                          setEditingId(null);
                        }
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onRenameBookmark(pageId, bookmark.id, draftTitle.trim() || title);
                        setEditingId(null);
                      }}
                      className="p-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                      title="Salvar título"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigateToBookmark(pageNumber, bookmark.id)}
                      className="flex-1 min-w-0 flex items-start gap-2 text-left"
                    >
                      <BookmarkShapeMini
                        shape={bookmark.bookmarkShape}
                        color={bookmark.color || '#dc2626'}
                        opacity={bookmark.opacity ?? 1}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] font-mono-nums">
                          Página {pageNumber}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(bookmark.id);
                          setDraftTitle(title);
                        }}
                        className="p-1 rounded hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        title="Renomear marcador"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBookmark(pageId, bookmark.id)}
                        className="p-1 rounded hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-500"
                        title="Remover marcador"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
