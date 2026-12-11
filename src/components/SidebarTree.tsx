import React, { useMemo, useRef, useState } from 'react';
import {
  ArchiveRestore,
  ArrowUp,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CloudOff,
  Copy,
  Download,
  FileText,
  Folder as FolderIcon,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  LayoutGrid,
  List,
  ListTree,
  LogIn,
  LogOut,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Square,
  SquareStack,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { ICON_SCALE_MAP, type AppIconSize } from '../lib/offlineStorage';
import type { Folder, NotePage, StudyNote, SyncStatus } from '../types/study';

export type ExplorerViewMode = 'compact' | 'details' | 'grid-sm' | 'grid-lg';
export type ExplorerSortMode = 'order' | 'pinned' | 'name' | 'recent' | 'type';

interface SidebarTreeProps {
  user: User | null;
  authError: string | null;
  isOnline: boolean;
  syncing: boolean;
  folders: Folder[];
  notes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
  activeNoteId: string;
  selectedFolderId: string;
  filterMode: 'all' | 'favorites' | 'pinned' | 'pdf';
  searchQuery: string;
  desktopVisible: boolean;
  mobileOpen: boolean;
  iconSize?: AppIconSize;
  sidebarWidth?: number;
  onChangeSidebarWidth?: (width: number) => void;
  getNoteSyncStatus?: (noteId: string) => SyncStatus;
  getFolderSyncStatus?: (folderId: string) => SyncStatus;
  onSyncNote?: (noteId: string) => void;
  onSyncFolder?: (folderId: string) => void;
  onCloseMobile: () => void;
  onToggleDesktopSidebar: () => void;
  onSelectNote: (noteId: string) => void;
  onSelectFolder: (folderId: string) => void;
  onChangeFilterMode: (mode: 'all' | 'favorites' | 'pinned' | 'pdf') => void;
  onChangeSearch: (q: string) => void;
  onCreateNote: () => void;
  onDuplicateNote: (note: StudyNote) => void;
  onRenameNote: (noteId: string, title: string) => void;
  onMoveNote: (noteId: string, folderId: string) => void;
  onCreateFolder: (name: string, parentId?: string) => void;
  onRenameFolder: (folderId: string, name: string, color?: string) => void;
  onMoveFolder: (folderId: string, newParentId: string) => void;
  onReorderFolder?: (sourceId: string, targetId: string) => void;
  onReorderNote?: (sourceId: string, targetId: string, targetFolderId?: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onTogglePin: (note: StudyNote) => void;
  onToggleFavorite: (note: StudyNote) => void;
  onLoginGoogle: () => void;
  onLogout: () => void;
  onOpenMobileModal: () => void;
  onExportFullBackup?: () => void;
  onRestoreBackupFile?: (file: File) => void;
}

const FOLDER_COLORS = ['#1d4ed8', '#15803d', '#d97706', '#9333ea', '#dc2626', '#0f766e', '#475569'];

export const SidebarTree: React.FC<SidebarTreeProps> = ({
  user,
  authError,
  isOnline,
  syncing,
  folders,
  notes,
  pagesByNote,
  activeNoteId,
  selectedFolderId,
  filterMode,
  searchQuery,
  desktopVisible,
  mobileOpen,
  iconSize = 'medium',
  sidebarWidth = 300,
  onChangeSidebarWidth,
  getNoteSyncStatus,
  getFolderSyncStatus,
  onSyncNote,
  onSyncFolder,
  onCloseMobile,
  onToggleDesktopSidebar,
  onSelectNote,
  onSelectFolder,
  onChangeFilterMode,
  onChangeSearch,
  onCreateNote,
  onDuplicateNote,
  onRenameNote,
  onMoveNote,
  onCreateFolder,
  onRenameFolder,
  onMoveFolder,
  onReorderFolder,
  onReorderNote,
  onDeleteFolder,
  onDeleteNote,
  onTogglePin,
  onToggleFavorite,
  onLoginGoogle,
  onLogout,
  onOpenMobileModal,
  onExportFullBackup,
  onRestoreBackupFile,
}) => {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    folder_biologia: true,
  });
  const [viewMode, setViewMode] = useState<ExplorerViewMode>(() => {
    try {
      const saved = localStorage.getItem('caderno_explorer_view') as ExplorerViewMode | null;
      return saved || 'details';
    } catch {
      return 'details';
    }
  });
  const [sortMode, setSortMode] = useState<ExplorerSortMode>('order');

  const [newFolderParent, setNewFolderParent] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');

  // Inline renaming state
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [editingFolderColor, setEditingFolderColor] = useState('#1d4ed8');
  const [movingFolderId, setMovingFolderId] = useState<string | null>(null);
  const [folderMenuId, setFolderMenuId] = useState<string | null>(null);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteTitle, setEditingNoteTitle] = useState('');
  const [movingNoteId, setMovingNoteId] = useState<string | null>(null);
  const [noteMenuId, setNoteMenuId] = useState<string | null>(null);

  // Drag-and-drop state
  const [dragItem, setDragItem] = useState<{ type: 'note' | 'folder'; id: string } | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [dragOverNoteId, setDragOverNoteId] = useState<string | null>(null);

  // Multi-select batch mode state
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [batchMoveOpen, setBatchMoveOpen] = useState(false);
  const [batchMoveTarget, setBatchMoveTarget] = useState('');
  const [batchConfirmDelete, setBatchConfirmDelete] = useState(false);

  // Long-press (~520ms) detection for folder & note edit actions
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  };

  const makeLongPressHandlers = (onLongPress: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button === 2) return;
      if ((e.target as HTMLElement).closest('button[data-skip-longpress="true"], input, select, form')) {
        return;
      }
      clearLongPress();
      longPressTriggeredRef.current = false;
      longPressStartRef.current = { x: e.clientX, y: e.clientY };
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = true;
        onLongPress();
        clearLongPress();
      }, 520);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!longPressStartRef.current) return;
      const dx = e.clientX - longPressStartRef.current.x;
      const dy = e.clientY - longPressStartRef.current.y;
      if (Math.hypot(dx, dy) > 8) {
        clearLongPress();
      }
    },
    onPointerUp: () => clearLongPress(),
    onPointerCancel: () => clearLongPress(),
    onDragStartCapture: () => clearLongPress(),
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      clearLongPress();
      onLongPress();
    },
  });

  const consumeLongPressSuppress = () => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return true;
    }
    return false;
  };

  // Proportional scaling based on Tamanho dos Ícones (Pequeno 70%, Médio 100%, Grande 120%)
  const iconScale = ICON_SCALE_MAP[iconSize];
  const folderPx = Math.round(16 * iconScale);
  const filePx = Math.round(14 * iconScale);
  const sbScale =
    iconSize === 'small'
      ? {
          headerPad: 'p-2.5 space-y-1.5',
          bodyPad: 'p-2.5 space-y-3',
          btnHeight: 'min-h-[28px] text-[11px]',
          iconCls: 'h-3 w-3',
          rowPad: 'py-0.5 text-[11px]',
          rowMinH: 'min-h-[24px]',
          notePad: 'p-1.5',
          noteTitle: 'text-[11px]',
          gap: 'gap-1',
        }
      : iconSize === 'large'
        ? {
            headerPad: 'p-3.5 space-y-3',
            bodyPad: 'p-3.5 space-y-5',
            btnHeight: 'min-h-[42px] text-[13px]',
            iconCls: 'h-[17px] w-[17px]',
            rowPad: 'py-1.5 text-[13px]',
            rowMinH: 'min-h-[36px]',
            notePad: 'p-2.5',
            noteTitle: 'text-[13px]',
            gap: 'gap-2',
          }
        : {
            headerPad: 'p-3 space-y-2.5',
            bodyPad: 'p-3 space-y-4',
            btnHeight: 'min-h-[36px] text-xs',
            iconCls: 'h-3.5 w-3.5',
            rowPad: 'py-1 text-xs',
            rowMinH: 'min-h-[30px]',
            notePad: 'p-2',
            noteTitle: 'text-xs',
            gap: 'gap-1.5',
          };

  const toggleSelectFolderId = (fid: string) => {
    setSelectedFolderIds((prev) =>
      prev.includes(fid) ? prev.filter((id) => id !== fid) : [...prev, fid]
    );
  };

  const toggleSelectNoteId = (nid: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(nid) ? prev.filter((id) => id !== nid) : [...prev, nid]
    );
  };

  const enterMultiSelect = (initial?: { type: 'folder' | 'note'; id: string }) => {
    setMultiSelectMode(true);
    setBatchConfirmDelete(false);
    setBatchMoveOpen(false);
    setFolderMenuId(null);
    setNoteMenuId(null);
    if (initial?.type === 'folder') {
      setSelectedFolderIds((prev) => (prev.includes(initial.id) ? prev : [...prev, initial.id]));
    } else if (initial?.type === 'note') {
      setSelectedNoteIds((prev) => (prev.includes(initial.id) ? prev : [...prev, initial.id]));
    }
  };

  const exitMultiSelect = () => {
    setMultiSelectMode(false);
    setSelectedFolderIds([]);
    setSelectedNoteIds([]);
    setBatchMoveOpen(false);
    setBatchConfirmDelete(false);
  };

  const changeViewMode = (mode: ExplorerViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('caderno_explorer_view', mode);
    } catch {
      // ignore
    }
  };

  // Build Windows-style folder path helper
  const folderMap = useMemo(() => {
    const map = new Map<string, Folder>();
    for (const f of folders) map.set(f.id, f);
    return map;
  }, [folders]);

  const getFolderBreadcrumb = (folderId: string): Folder[] => {
    const trail: Folder[] = [];
    const seen = new Set<string>();
    let cur = folderId;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const found = folderMap.get(cur);
      if (!found) break;
      trail.unshift(found);
      cur = found.parentId || '';
    }
    return trail;
  };

  const getFolderPathLabel = (folderId: string): string => {
    if (!folderId) return 'Raiz';
    const trail = getFolderBreadcrumb(folderId);
    return trail.length > 0 ? trail.map((f) => f.name).join(' > ') : 'Raiz';
  };

  const activeBreadcrumb = useMemo(
    () => getFolderBreadcrumb(selectedFolderId),
    [selectedFolderId, folderMap]
  );

  // Collect selected folder + all nested descendants
  const getDescendantIds = (rootId: string): Set<string> => {
    const set = new Set<string>([rootId]);
    let added = true;
    while (added) {
      added = false;
      for (const f of folders) {
        if (f.parentId && set.has(f.parentId) && !set.has(f.id)) {
          set.add(f.id);
          added = true;
        }
      }
    }
    return set;
  };

  const immediateSubfolders = useMemo(
    () =>
      folders
        .filter((f) => (f.parentId || '') === selectedFolderId)
        .sort((a, b) => (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999)),
    [folders, selectedFolderId]
  );

  const renderSyncIcon = (status: SyncStatus, onRetry?: () => void) => {
    if (status === 'synced') {
      return (
        <span
          className="inline-flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0"
          title="Sincronizado na nuvem"
        >
          <RefreshCw className="h-3 w-3" />
        </span>
      );
    }
    if (status === 'pending') {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRetry?.();
          }}
          className="inline-flex items-center justify-center text-amber-500 hover:text-amber-600 dark:text-amber-400 shrink-0"
          title="Sincronização pendente"
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      );
    }
    return (
      <span
        className="inline-flex items-center justify-center text-slate-400 shrink-0"
        title="Arquivo offline local"
      >
        <CloudOff className="h-3 w-3" />
      </span>
    );
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const allowedFolders = selectedFolderId ? getDescendantIds(selectedFolderId) : null;

    const list = notes.filter((n) => {
      if (filterMode === 'favorites' && !n.isFavorite) return false;
      if (filterMode === 'pinned' && !n.isPinned) return false;
      if (filterMode === 'pdf' && n.docType !== 'pdf') return false;
      if (allowedFolders && !allowedFolders.has(n.folderId)) return false;
      if (q) {
        const matchTitle = n.title.toLowerCase().includes(q);
        const matchText = n.plainText.toLowerCase().includes(q);
        const matchPath = getFolderPathLabel(n.folderId).toLowerCase().includes(q);
        if (!matchTitle && !matchText && !matchPath) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortMode === 'order') {
      sorted.sort((a, b) => (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999));
    } else if (sortMode === 'name') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
    } else if (sortMode === 'recent') {
      sorted.sort((a, b) => (b.localUpdatedMs || 0) - (a.localUpdatedMs || 0));
    } else if (sortMode === 'type') {
      sorted.sort((a, b) => a.docType.localeCompare(b.docType));
    } else {
      sorted.sort(
        (a, b) =>
          Number(b.isPinned) - Number(a.isPinned) ||
          (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999)
      );
    }
    return sorted;
  }, [notes, folders, filterMode, selectedFolderId, searchQuery, sortMode]);

  const submitNewFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim(), newFolderParent || '');
    if (newFolderParent) {
      setExpandedFolders((prev) => ({ ...prev, [newFolderParent]: true }));
    }
    setNewFolderName('');
    setNewFolderParent(null);
  };

  const commitFolderRename = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (editingFolderId && editingFolderName.trim()) {
      onRenameFolder(editingFolderId, editingFolderName.trim(), editingFolderColor);
    }
    setEditingFolderId(null);
  };

  const commitNoteRename = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (editingNoteId && editingNoteTitle.trim()) {
      onRenameNote(editingNoteId, editingNoteTitle.trim());
    }
    setEditingNoteId(null);
  };

  const handleDropOnFolder = (targetFolderId: string, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverFolderId(null);
    if (!dragItem) return;
    if (dragItem.type === 'note') {
      onMoveNote(dragItem.id, targetFolderId);
    } else if (dragItem.type === 'folder' && dragItem.id !== targetFolderId) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nearTopEdge = targetFolderId !== '' && e.clientY - rect.top < rect.height * 0.28;
      if (nearTopEdge && onReorderFolder) {
        onReorderFolder(dragItem.id, targetFolderId);
      } else {
        onMoveFolder(dragItem.id, targetFolderId);
        if (targetFolderId) {
          setExpandedFolders((prev) => ({ ...prev, [targetFolderId]: true }));
        }
      }
    }
    setDragItem(null);
  };

  const handleDropOnNote = (targetNote: StudyNote, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverNoteId(null);
    if (!dragItem || dragItem.type !== 'note' || dragItem.id === targetNote.id) {
      setDragItem(null);
      return;
    }
    onReorderNote?.(dragItem.id, targetNote.id, targetNote.folderId);
    setDragItem(null);
  };

  const totalBatchSelected = selectedFolderIds.length + selectedNoteIds.length;

  const availableBatchMoveFolders = useMemo(() => {
    const blocked = new Set<string>();
    for (const fid of selectedFolderIds) {
      const desc = getDescendantIds(fid);
      desc.forEach((id) => blocked.add(id));
    }
    return folders.filter((f) => !blocked.has(f.id));
  }, [folders, selectedFolderIds]);

  const handleBatchMoveConfirm = () => {
    for (const fid of selectedFolderIds) {
      if (fid !== batchMoveTarget) {
        onMoveFolder(fid, batchMoveTarget);
      }
    }
    for (const nid of selectedNoteIds) {
      onMoveNote(nid, batchMoveTarget);
    }
    if (batchMoveTarget) {
      setExpandedFolders((prev) => ({ ...prev, [batchMoveTarget]: true }));
    }
    setBatchMoveOpen(false);
    exitMultiSelect();
  };

  const handleBatchDeleteConfirm = () => {
    for (const nid of selectedNoteIds) {
      onDeleteNote(nid);
    }
    for (const fid of selectedFolderIds) {
      onDeleteFolder(fid);
    }
    setBatchConfirmDelete(false);
    exitMultiSelect();
  };

  const renderFolderBranch = (parentId = '', depth = 0) => {
    const children = folders
      .filter((f) => (f.parentId || '') === parentId)
      .sort((a, b) => (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999));
    return children.map((folder) => {
      const hasKids = folders.some((f) => f.parentId === folder.id);
      const isExpanded = !!expandedFolders[folder.id];
      const isSelected = selectedFolderId === folder.id;
      const isChecked = selectedFolderIds.includes(folder.id);
      const isEditing = editingFolderId === folder.id;
      const isDragOver = dragOverFolderId === folder.id;
      const folderCount = notes.filter((n) => n.folderId === folder.id).length;
      const folderHoldHandlers = makeLongPressHandlers(() => {
        setNoteMenuId(null);
        setFolderMenuId(folder.id);
      });
      const invalidMoveTargets = getDescendantIds(folder.id);

      return (
        <div key={folder.id}>
          {isEditing ? (
            <form
              onSubmit={commitFolderRename}
              style={{ paddingLeft: `${10 + depth * 14}px` }}
              className="my-1 rounded-lg border border-[var(--accent-primary)] bg-[var(--bg-canvas)] p-2 space-y-1.5"
            >
              <input
                type="text"
                autoFocus
                value={editingFolderName}
                onChange={(e) => setEditingFolderName(e.target.value)}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1">
                  {FOLDER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEditingFolderColor(c)}
                      className={`h-3.5 w-3.5 rounded-full ${
                        editingFolderColor === c ? 'ring-2 ring-[var(--accent-primary)] ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="submit"
                    className="rounded bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-semibold text-white"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingFolderId(null)}
                    className="rounded px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div
              draggable={!multiSelectMode}
              onDragStart={(e) => {
                e.stopPropagation();
                clearLongPress();
                setDragItem({ type: 'folder', id: folder.id });
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverFolderId(folder.id);
              }}
              onDragLeave={() => {
                if (dragOverFolderId === folder.id) setDragOverFolderId(null);
              }}
              onDrop={(e) => handleDropOnFolder(folder.id, e)}
              {...folderHoldHandlers}
              style={{ paddingLeft: `${8 + depth * 14}px` }}
              title="Clique para abrir; clique e segure ou toque nos 3 pontos para editar, mover, selecionar vários ou excluir"
              className={`group relative flex items-center justify-between rounded-lg pr-1 ${sbScale.rowPad} transition-colors ${
                isDragOver
                  ? 'ring-2 ring-[var(--accent-primary)] bg-[var(--accent-soft)]'
                  : isChecked
                    ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                    : isSelected
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              <div className={`flex min-w-0 flex-1 items-center ${sbScale.gap}`}>
                {multiSelectMode ? (
                  <button
                    type="button"
                    data-skip-longpress="true"
                    onClick={() => toggleSelectFolderId(folder.id)}
                    className="flex h-6 w-5 shrink-0 items-center justify-center text-[var(--accent-primary)]"
                    title={isChecked ? 'Desmarcar pasta' : 'Selecionar pasta'}
                  >
                    {isChecked ? (
                      <CheckSquare className="h-3.5 w-3.5" />
                    ) : (
                      <Square className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-skip-longpress="true"
                    onClick={() =>
                      setExpandedFolders((prev) => ({ ...prev, [folder.id]: !prev[folder.id] }))
                    }
                    className="flex h-6 w-5 shrink-0 items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    title={hasKids ? 'Expandir / Recolher' : undefined}
                  >
                    {hasKids ? (
                      isExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )
                    ) : (
                      <span className="h-1 w-1 rounded-full bg-[var(--border-hairline)]" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (consumeLongPressSuppress()) return;
                    if (multiSelectMode) {
                      toggleSelectFolderId(folder.id);
                      return;
                    }
                    onSelectFolder(isSelected ? '' : folder.id);
                    if (hasKids) {
                      setExpandedFolders((prev) => ({ ...prev, [folder.id]: true }));
                    }
                  }}
                  className={`flex min-w-0 flex-1 items-center ${sbScale.gap} text-left ${sbScale.rowMinH}`}
                >
                  {isSelected || isExpanded ? (
                    <FolderOpen
                      className="shrink-0"
                      style={{
                        width: `${folderPx}px`,
                        height: `${folderPx}px`,
                        color: folder.color || '#1d4ed8',
                      }}
                    />
                  ) : (
                    <FolderIcon
                      className="shrink-0"
                      style={{
                        width: `${folderPx}px`,
                        height: `${folderPx}px`,
                        color: folder.color || '#1d4ed8',
                      }}
                    />
                  )}
                  <span className="truncate">{folder.name}</span>
                  {folderCount > 0 && (
                    <span className="ml-auto font-mono-nums text-[10px] text-[var(--text-secondary)] pr-1">
                      {folderCount}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {getFolderSyncStatus &&
                  renderSyncIcon(getFolderSyncStatus(folder.id), () =>
                    onSyncFolder?.(folder.id)
                  )}
                <button
                  type="button"
                  data-skip-longpress="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNoteMenuId(null);
                    setFolderMenuId((prev) => (prev === folder.id ? null : folder.id));
                  }}
                  title="Opções da pasta (Mover, Selecionar vários, Editar nome, Excluir)"
                  className="rounded p-1 text-[var(--text-secondary)] opacity-75 group-hover:opacity-100 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                >
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </div>

              {folderMenuId === folder.id && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-1 top-8 z-30 w-48 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-xl text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMovingFolderId(folder.id);
                      setFolderMenuId(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <FolderInput className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Mover
                  </button>
                  <button
                    type="button"
                    onClick={() => enterMultiSelect({ type: 'folder', id: folder.id })}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Selecionar vários
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFolderId(folder.id);
                      setEditingFolderName(folder.name);
                      setEditingFolderColor(folder.color || '#1d4ed8');
                      setFolderMenuId(null);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar nome / Cor
                  </button>
                  {depth < 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewFolderParent(folder.id);
                        setFolderMenuId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      Nova Subpasta
                    </button>
                  )}
                  {onSyncFolder && (
                    <button
                      type="button"
                      onClick={() => {
                        onSyncFolder(folder.id);
                        setFolderMenuId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                      Sincronizar pasta
                    </button>
                  )}
                  <div className="my-1 border-t border-[var(--border-hairline)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setFolderMenuId(null);
                      onDeleteFolder(folder.id);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Inline Move Folder Picker */}
          {movingFolderId === folder.id && (
            <div
              style={{ paddingLeft: `${12 + depth * 14}px` }}
              className="my-1 mr-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2 text-[11px] space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)]">Mover para:</span>
                <button
                  type="button"
                  onClick={() => setMovingFolderId(null)}
                  className="text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <select
                value={folder.parentId}
                onChange={(e) => {
                  onMoveFolder(folder.id, e.target.value);
                  setMovingFolderId(null);
                }}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]"
              >
                <option value="">Raiz (Arquivos)</option>
                {folders
                  .filter((f) => !invalidMoveTargets.has(f.id))
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {getFolderPathLabel(f.id)}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {hasKids && isExpanded && renderFolderBranch(folder.id, depth + 1)}
        </div>
      );
    });
  };

  const renderNoteActionsMenu = (note: StudyNote) => {
    if (noteMenuId !== note.id) return null;
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute right-1 top-8 z-30 w-48 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-xl text-xs"
      >
        <button
          type="button"
          onClick={() => {
            setMovingNoteId(note.id);
            setNoteMenuId(null);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <FolderInput className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Mover
        </button>
        <button
          type="button"
          onClick={() => enterMultiSelect({ type: 'note', id: note.id })}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <CheckSquare className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Selecionar vários
        </button>
        <button
          type="button"
          onClick={() => {
            setEditingNoteId(note.id);
            setEditingNoteTitle(note.title);
            setNoteMenuId(null);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <Pencil className="h-3.5 w-3.5" />
          Editar nome
        </button>
        <button
          type="button"
          onClick={() => {
            onDuplicateNote(note);
            setNoteMenuId(null);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicar
        </button>
        <button
          type="button"
          onClick={() => {
            onTogglePin(note);
            setNoteMenuId(null);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <Pin className="h-3.5 w-3.5" />
          {note.isPinned ? 'Desafixar' : 'Fixar no Topo'}
        </button>
        <button
          type="button"
          onClick={() => {
            onToggleFavorite(note);
            setNoteMenuId(null);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
        >
          <Star className="h-3.5 w-3.5" />
          {note.isFavorite ? 'Remover Favorito' : 'Favoritar'}
        </button>
        {onSyncNote && (
          <button
            type="button"
            onClick={() => {
              onSyncNote(note.id);
              setNoteMenuId(null);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
            Sincronizar arquivo
          </button>
        )}
        <div className="my-1 border-t border-[var(--border-hairline)]" />
        <button
          type="button"
          onClick={() => {
            setNoteMenuId(null);
            onDeleteNote(note.id);
          }}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Excluir
        </button>
      </div>
    );
  };

  const renderMoveNoteBox = (note: StudyNote) => {
    if (movingNoteId !== note.id) return null;
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--bg-canvas)] p-2 space-y-1.5 text-[11px]"
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold text-[var(--text-primary)]">Mover para pasta:</span>
          <button type="button" onClick={() => setMovingNoteId(null)}>
            <X className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          </button>
        </div>
        <select
          value={note.folderId}
          onChange={(e) => {
            onMoveNote(note.id, e.target.value);
            setMovingNoteId(null);
          }}
          className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]"
        >
          <option value="">Raiz (Arquivos)</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {getFolderPathLabel(f.id)}
            </option>
          ))}
        </select>
      </div>
    );
  };

  const sidebarBody = (
    <div className="flex h-full flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Explorer Header + Easy Hide Button + Search + New Note */}
      <div className={`border-b border-[var(--border-hairline)] ${sbScale.headerPad}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-xs font-bold tracking-wide text-[var(--text-secondary)] uppercase">
            Explorador de Arquivos
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleDesktopSidebar}
              title="Ocultar menu lateral"
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              title="Fechar menu lateral"
              className="lg:hidden min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Windows-Style Path Address Bar (Breadcrumb) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOverFolderId('__ROOT__');
          }}
          onDragLeave={() => {
            if (dragOverFolderId === '__ROOT__') setDragOverFolderId(null);
          }}
          onDrop={(e) => handleDropOnFolder('', e)}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] overflow-x-auto whitespace-nowrap ${
            dragOverFolderId === '__ROOT__'
              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
          }`}
          title="Caminho atual (arraste arquivos para a Raiz ou entre pastas)"
        >
          {selectedFolderId && (
            <button
              type="button"
              onClick={() => {
                const parent = folderMap.get(selectedFolderId)?.parentId || '';
                onSelectFolder(parent);
              }}
              title="Voltar para a pasta anterior"
              className="mr-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] shrink-0"
            >
              <ArrowUp className="h-3 w-3" />
              <span>Voltar</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectFolder('')}
            className={`font-medium hover:text-[var(--accent-primary)] shrink-0 ${
              !selectedFolderId ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-secondary)]'
            }`}
          >
            Arquivos
          </button>
          {activeBreadcrumb.map((folder, idx) => (
            <React.Fragment key={folder.id}>
              <ChevronRight className="h-3 w-3 shrink-0 text-[var(--text-secondary)]" />
              <button
                type="button"
                onClick={() => onSelectFolder(folder.id)}
                className={`truncate max-w-[110px] hover:text-[var(--accent-primary)] ${
                  idx === activeBreadcrumb.length - 1
                    ? 'font-semibold text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {folder.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Buscar arquivos ou pastas..."
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className={`flex ${sbScale.gap}`}>
          <button
            type="button"
            onClick={() => {
              onCreateNote();
              onCloseMobile();
            }}
            className={`flex-1 ${sbScale.btnHeight} flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap`}
          >
            <Plus className={sbScale.iconCls} />
            Novo Arquivo
          </button>
          <button
            type="button"
            onClick={() => setNewFolderParent(selectedFolderId || '')}
            title="Nova pasta no caminho atual"
            className={`${sbScale.btnHeight} flex items-center justify-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap`}
          >
            <FolderPlus className={`${sbScale.iconCls} text-[var(--accent-primary)]`} />
            Pasta
          </button>
          <button
            type="button"
            onClick={() => (multiSelectMode ? exitMultiSelect() : enterMultiSelect())}
            title={multiSelectMode ? 'Sair da seleção múltipla' : 'Selecionar vários arquivos e pastas'}
            className={`${sbScale.btnHeight} flex items-center justify-center rounded-lg border px-2 transition-colors shrink-0 ${
              multiSelectMode
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CheckSquare className={sbScale.iconCls} />
          </button>
        </div>
      </div>

      {/* Multi-Select Batch Action Bar */}
      {multiSelectMode && (
        <div className="border-b border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3 py-2 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[var(--accent-primary)]">
              {totalBatchSelected} selecionado(s)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedNoteIds(filteredNotes.map((n) => n.id));
                }}
                className="font-medium text-[var(--accent-primary)] hover:underline"
              >
                Sel. arquivos
              </button>
              <button
                type="button"
                onClick={exitMultiSelect}
                className="rounded px-1.5 py-0.5 text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                Sair
              </button>
            </div>
          </div>
          {totalBatchSelected > 0 && !batchConfirmDelete && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setBatchMoveOpen((v) => !v)}
                className="flex-1 flex items-center justify-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <FolderInput className="h-3 w-3 text-[var(--accent-primary)]" />
                Mover
              </button>
              <button
                type="button"
                onClick={() => setBatchConfirmDelete(true)}
                className="flex-1 flex items-center justify-center gap-1 rounded-md border border-red-300 bg-red-50 dark:bg-red-950/40 dark:border-red-800 px-2 py-1 text-[11px] font-medium text-red-600"
              >
                <Trash2 className="h-3 w-3" />
                Excluir
              </button>
            </div>
          )}
          {batchMoveOpen && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 space-y-1.5 text-[11px]">
              <span className="block font-semibold text-[var(--text-primary)]">Destino:</span>
              <select
                value={batchMoveTarget}
                onChange={(e) => setBatchMoveTarget(e.target.value)}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)]"
              >
                <option value="">Raiz (Arquivos)</option>
                {availableBatchMoveFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {getFolderPathLabel(f.id)}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setBatchMoveOpen(false)}
                  className="rounded px-2 py-1 text-[var(--text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleBatchMoveConfirm}
                  className="rounded bg-[var(--accent-primary)] px-2.5 py-1 font-semibold text-white"
                >
                  Mover agora
                </button>
              </div>
            </div>
          )}
          {batchConfirmDelete && (
            <div className="rounded-lg border border-red-300 bg-[var(--bg-surface)] p-2 space-y-1.5 text-[11px]">
              <span className="block font-semibold text-red-600">
                Confirmar exclusão de {totalBatchSelected} item(ns)?
              </span>
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => setBatchConfirmDelete(false)}
                  className="rounded px-2 py-1 text-[var(--text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleBatchDeleteConfirm}
                  className="rounded bg-red-600 px-2.5 py-1 font-semibold text-white"
                >
                  Excluir
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Filters, Hierarchy Tree, View Modes & Files */}
      <div className={`study-scroll flex-1 overflow-y-auto ${sbScale.bodyPad}`}>
        {/* Quick Views */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[var(--bg-canvas)]">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'pinned', label: 'Fixados' },
              { id: 'favorites', label: 'Fav.' },
              { id: 'pdf', label: 'PDFs' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onChangeFilterMode(tab.id);
                onSelectFolder('');
              }}
              className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                filterMode === tab.id && !selectedFolderId
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Windows-Style Folder Hierarchy Tree */}
        <div>
          <div className="mb-1 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Árvore de Pastas
            </span>
            {selectedFolderId && (
              <button
                type="button"
                onClick={() => onSelectFolder('')}
                className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
              >
                Ver todas
              </button>
            )}
          </div>

          {newFolderParent !== null && (
            <form onSubmit={submitNewFolder} className="mb-2 flex gap-1">
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder={newFolderParent ? 'Nome da subpasta...' : 'Nome da pasta...'}
                className="min-w-0 flex-1 rounded-md border border-[var(--accent-primary)] bg-[var(--bg-canvas)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-[var(--accent-primary)] px-2 py-1 text-xs font-medium text-white"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setNewFolderParent(null)}
                className="rounded-md px-1.5 py-1 text-xs text-[var(--text-secondary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          <div className="space-y-0.5">{renderFolderBranch('', 0)}</div>
        </div>

        {/* Explorer View Controls + Subfolders/Files Section */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-1 px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
              Arquivos ({filteredNotes.length})
            </span>

            <div className="flex items-center gap-1">
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as ExplorerSortMode)}
                aria-label="Ordenar arquivos"
                title="Ordenar arquivos (arraste arquivos ou pastas para reordenar)"
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] focus:outline-none"
              >
                <option value="order">Ordem Manual</option>
                <option value="pinned">Fixados</option>
                <option value="name">Nome A–Z</option>
                <option value="recent">Recentes</option>
                <option value="type">Tipo</option>
              </select>

              {/* View Mode Switcher: Compact, Details, Medium Grid, Large Grid */}
              <div className="flex items-center rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                <button
                  type="button"
                  onClick={() => changeViewMode('compact')}
                  title="Lista Compacta"
                  className={`rounded p-1 ${
                    viewMode === 'compact'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <List className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode('details')}
                  title="Lista com Detalhes e Caminho"
                  className={`rounded p-1 ${
                    viewMode === 'details'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <ListTree className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode('grid-sm')}
                  title="Ícones Médios"
                  className={`rounded p-1 ${
                    viewMode === 'grid-sm'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <LayoutGrid className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode('grid-lg')}
                  title="Ícones Grandes com Prévia"
                  className={`rounded p-1 ${
                    viewMode === 'grid-lg'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <SquareStack className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Subfolders inside selected folder (Explorer style) */}
          {immediateSubfolders.length > 0 && selectedFolderId && (
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              {immediateSubfolders.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => onSelectFolder(sub.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverFolderId(sub.id);
                  }}
                  onDrop={(e) => handleDropOnFolder(sub.id, e)}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1.5 text-left text-xs hover:border-[var(--accent-primary)]"
                >
                  <FolderIcon
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: sub.color || '#1d4ed8' }}
                  />
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {sub.name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {filteredNotes.length === 0 ? (
            <p className="px-2 py-4 text-xs text-[var(--text-secondary)]">
              Nenhum arquivo encontrado neste caminho.
            </p>
          ) : viewMode === 'grid-sm' || viewMode === 'grid-lg' ? (
            <div className={`grid ${sbScale.gap} ${viewMode === 'grid-sm' ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {filteredNotes.map((note) => {
                const isActive = note.id === activeNoteId;
                const isChecked = selectedNoteIds.includes(note.id);
                const firstPage = (pagesByNote[note.id] || [])[0];
                const pathLabel = getFolderPathLabel(note.folderId);
                const noteHoldHandlers = makeLongPressHandlers(() => {
                  setFolderMenuId(null);
                  setNoteMenuId(note.id);
                });

                return (
                  <div
                    key={note.id}
                    draggable={!multiSelectMode}
                    onDragStart={() => {
                      clearLongPress();
                      setDragItem({ type: 'note', id: note.id });
                    }}
                    onDragOver={(e) => {
                      if (dragItem?.type === 'note' && dragItem.id !== note.id) {
                        e.preventDefault();
                        setDragOverNoteId(note.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverNoteId === note.id) setDragOverNoteId(null);
                    }}
                    onDrop={(e) => handleDropOnNote(note, e)}
                    {...noteHoldHandlers}
                    title="Clique para abrir; clique e segure ou toque nos 3 pontos para editar, mover, selecionar vários ou excluir"
                    className={`group relative rounded-xl border ${sbScale.notePad} transition-colors ${
                      dragOverNoteId === note.id
                        ? 'ring-2 ring-[var(--accent-primary)] bg-[var(--accent-soft)]/70'
                        : isChecked
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]'
                          : isActive
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/60'
                    }`}
                  >
                    {viewMode === 'grid-lg' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (consumeLongPressSuppress()) return;
                          if (multiSelectMode) {
                            toggleSelectNoteId(note.id);
                            return;
                          }
                          onSelectNote(note.id);
                          onCloseMobile();
                        }}
                        className="mb-2 block w-full overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white h-24"
                      >
                        {firstPage?.backgroundImage ? (
                          <img
                            src={firstPage.backgroundImage}
                            alt={note.title}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-start justify-center p-2.5 text-left paper-lined">
                            <p className="line-clamp-3 text-[11px] text-slate-600">
                              {note.plainText || 'Documento em branco'}
                            </p>
                          </div>
                        )}
                      </button>
                    )}

                    <div className="flex items-start justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (consumeLongPressSuppress()) return;
                          if (multiSelectMode) {
                            toggleSelectNoteId(note.id);
                            return;
                          }
                          onSelectNote(note.id);
                          onCloseMobile();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          {multiSelectMode && (
                            <span className="shrink-0 text-[var(--accent-primary)]">
                              {isChecked ? (
                                <CheckSquare className="h-3.5 w-3.5" />
                              ) : (
                                <Square className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                              )}
                            </span>
                          )}
                          {note.docType === 'image' ? (
                            <ImageIcon
                              className="shrink-0 text-[var(--accent-primary)]"
                              style={{ width: `${filePx}px`, height: `${filePx}px` }}
                            />
                          ) : (
                            <FileText
                              className="shrink-0 text-[var(--accent-primary)]"
                              style={{ width: `${filePx}px`, height: `${filePx}px` }}
                            />
                          )}
                          <span className={`truncate ${sbScale.noteTitle} font-semibold text-[var(--text-primary)]`}>
                            {note.title}
                          </span>
                          {getNoteSyncStatus &&
                            renderSyncIcon(getNoteSyncStatus(note.id), () => onSyncNote?.(note.id))}
                        </div>
                        <p className="mt-0.5 truncate text-[10px] text-[var(--text-secondary)]">
                          {viewMode === 'grid-lg' ? `${pathLabel} · ` : ''}
                          {note.docType.toUpperCase()} · {note.pageCount} pág.
                        </p>
                      </button>

                      <button
                        type="button"
                        data-skip-longpress="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFolderMenuId(null);
                          setNoteMenuId((prev) => (prev === note.id ? null : note.id));
                        }}
                        title="Opções do arquivo (Mover, Selecionar vários, Editar nome, Excluir)"
                        className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {editingNoteId === note.id && (
                      <form onSubmit={commitNoteRename} className="mt-1.5 flex gap-1">
                        <input
                          type="text"
                          autoFocus
                          value={editingNoteTitle}
                          onChange={(e) => setEditingNoteTitle(e.target.value)}
                          className="min-w-0 flex-1 rounded border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-xs"
                        />
                        <button
                          type="submit"
                          className="rounded bg-[var(--accent-primary)] px-1.5 py-0.5 text-[10px] text-white"
                        >
                          Ok
                        </button>
                      </form>
                    )}
                    {renderMoveNoteBox(note)}
                    {renderNoteActionsMenu(note)}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredNotes.map((note) => {
                const isActive = note.id === activeNoteId;
                const isChecked = selectedNoteIds.includes(note.id);
                const pathLabel = getFolderPathLabel(note.folderId);
                const updatedStr = note.localUpdatedMs
                  ? new Date(note.localUpdatedMs).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                    })
                  : '';
                const noteHoldHandlers = makeLongPressHandlers(() => {
                  setFolderMenuId(null);
                  setNoteMenuId(note.id);
                });

                return (
                  <div
                    key={note.id}
                    draggable={!multiSelectMode}
                    onDragStart={() => {
                      clearLongPress();
                      setDragItem({ type: 'note', id: note.id });
                    }}
                    onDragOver={(e) => {
                      if (dragItem?.type === 'note' && dragItem.id !== note.id) {
                        e.preventDefault();
                        setDragOverNoteId(note.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverNoteId === note.id) setDragOverNoteId(null);
                    }}
                    onDrop={(e) => handleDropOnNote(note, e)}
                    {...noteHoldHandlers}
                    title="Clique para abrir; clique e segure ou toque nos 3 pontos para editar, mover, selecionar vários ou excluir"
                    className={`group relative rounded-lg border transition-colors ${
                      dragOverNoteId === note.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/70'
                        : isChecked
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                          : isActive
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                            : 'border-transparent hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <div
                      className={`flex items-start justify-between gap-1 ${
                        viewMode === 'compact' ? 'px-2 py-1.5' : sbScale.notePad
                      }`}
                    >
                      {editingNoteId === note.id ? (
                        <form onSubmit={commitNoteRename} className="flex flex-1 gap-1">
                          <input
                            type="text"
                            autoFocus
                            value={editingNoteTitle}
                            onChange={(e) => setEditingNoteTitle(e.target.value)}
                            className="min-w-0 flex-1 rounded border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-primary)]"
                          />
                          <button
                            type="submit"
                            className="rounded bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-semibold text-white"
                          >
                            Ok
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (consumeLongPressSuppress()) return;
                            if (multiSelectMode) {
                              toggleSelectNoteId(note.id);
                              return;
                            }
                            onSelectNote(note.id);
                            onCloseMobile();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            {multiSelectMode && (
                              <span className="shrink-0 text-[var(--accent-primary)]">
                                {isChecked ? (
                                  <CheckSquare className="h-3.5 w-3.5" />
                                ) : (
                                  <Square className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                                )}
                              </span>
                            )}
                            {note.docType === 'image' ? (
                              <ImageIcon
                                className="shrink-0 text-[var(--accent-primary)]"
                                style={{ width: `${filePx}px`, height: `${filePx}px` }}
                              />
                            ) : (
                              <FileText
                                className="shrink-0 text-[var(--accent-primary)]"
                                style={{ width: `${filePx}px`, height: `${filePx}px` }}
                              />
                            )}
                            <span className={`truncate ${sbScale.noteTitle} font-medium text-[var(--text-primary)]`}>
                              {note.title}
                            </span>
                            {getNoteSyncStatus &&
                              renderSyncIcon(getNoteSyncStatus(note.id), () =>
                                onSyncNote?.(note.id)
                              )}
                            {note.isPinned && (
                              <Pin className="h-3 w-3 shrink-0 text-[var(--accent-primary)]" />
                            )}
                          </div>

                          {viewMode === 'details' && (
                            <>
                              <div className="mt-0.5 truncate text-[10px] text-[var(--text-secondary)]">
                                {pathLabel}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                                <span>
                                  {note.docType === 'pdf'
                                    ? 'PDF'
                                    : note.docType === 'image'
                                      ? 'Img'
                                      : 'Nota'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-nums">{note.pageCount} pág.</span>
                                {updatedStr && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{updatedStr}</span>
                                  </>
                                )}
                              </div>
                            </>
                          )}
                        </button>
                      )}

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          data-skip-longpress="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFolderMenuId(null);
                            setNoteMenuId((prev) => (prev === note.id ? null : note.id));
                          }}
                          title="Opções do arquivo (Mover, Selecionar vários, Editar nome, Excluir)"
                          className="p-1 rounded text-[var(--text-secondary)] opacity-75 group-hover:opacity-100 hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {renderMoveNoteBox(note)}
                    {renderNoteActionsMenu(note)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer: Backup Zip, Mobile APK/PWA & Sync Account */}
      <div className="border-t border-[var(--border-hairline)] p-3 space-y-2">
        {(onExportFullBackup || onRestoreBackupFile) && (
          <div className="grid grid-cols-2 gap-1.5">
            {onRestoreBackupFile && (
              <input
                ref={backupInputRef}
                type="file"
                accept=".zip,.json,application/zip,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) onRestoreBackupFile(file);
                }}
              />
            )}
            {onExportFullBackup && (
              <button
                type="button"
                onClick={onExportFullBackup}
                title="Gerar arquivo .zip de backup completo de pastas, PDFs, anotações e áudios"
                className="min-h-[34px] flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Backup .zip
              </button>
            )}
            {onRestoreBackupFile && (
              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                title="Restaurar arquivo de backup (.zip ou .json) exportado do Caderno Studio"
                className="min-h-[34px] flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <ArchiveRestore className="h-3.5 w-3.5 text-emerald-600" />
                Restaurar
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenMobileModal}
          title="Instalar versão Android / PWA ou conferir armazenamento offline"
          className="w-full min-h-[36px] flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors"
        >
          <span className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[var(--accent-primary)]" />
            Instalar no Android (10+)
          </span>
          <Star className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
        </button>

        {user ? (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-2.5 py-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {user.displayName || 'Conta Google'}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                {!isOnline
                  ? 'Offline · Salvando localmente'
                  : syncing
                    ? 'Sincronizando na nuvem...'
                    : 'Nuvem sincronizada'}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sair da conta"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={onLoginGoogle}
              className="w-full min-h-[38px] flex items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
            >
              <LogIn className="h-4 w-4 text-[var(--accent-primary)]" />
              Sincronizar com Google
            </button>
            {authError && (
              <p className="mt-1 text-[11px] text-red-600 break-words">{authError}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {desktopVisible ? (
        <aside
          style={{ width: `${Math.max(220, Math.min(520, sidebarWidth || 300))}px` }}
          className="relative hidden lg:block shrink-0 h-full"
        >
          {sidebarBody}
          {onChangeSidebarWidth && (
            <div
              role="separator"
              aria-orientation="vertical"
              title="Arraste para redimensionar a largura da barra lateral"
              onPointerDown={(e) => {
                e.preventDefault();
                const startX = e.clientX;
                const startW = Math.max(220, Math.min(520, sidebarWidth || 300));
                const onMove = (ev: PointerEvent) => {
                  const next = Math.max(
                    220,
                    Math.min(520, Math.round(startW + (ev.clientX - startX)))
                  );
                  onChangeSidebarWidth(next);
                };
                const onUp = () => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  window.removeEventListener('pointercancel', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
              }}
              className="absolute right-0 top-0 bottom-0 z-20 w-1.5 cursor-col-resize hover:bg-[var(--accent-primary)]/45 active:bg-[var(--accent-primary)] transition-colors"
            />
          )}
        </aside>
      ) : (
        <div className="hidden lg:flex w-10 shrink-0 h-full flex-col items-center pt-3 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            title="Mostrar menu lateral de pastas"
            aria-label="Mostrar menu lateral de pastas"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/45" onClick={onCloseMobile} />
          <aside className="relative z-10 w-[310px] max-w-[88vw] h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
};
