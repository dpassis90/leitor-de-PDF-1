import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchiveRestore,
  ArrowLeft,
  ArrowUpCircle,
  BookOpen,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronRight,
  Clock,
  CloudOff,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FilePlus2,
  FileUp,
  FolderInput,
  FolderOpen,
  FolderPlus,
  History,
  Home,
  Info,
  LayoutGrid,
  List,
  Menu,
  Minus,
  MoreVertical,
  Pencil,
  Pin,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Square,
  SquareStack,
  Star,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { WindowHeaderActions } from './WindowControlsHeader';
import {
  getDefaultArquivosDisplayPrefs,
  ICON_SCALE_MAP,
  loadArquivosDisplayPrefs,
  saveArquivosDisplayPrefs,
  type AppIconSize,
  type ArquivosDisplayPrefs,
  type ArquivosSortMode,
  type ArquivosViewMode,
  type FileFormatStyle,
  type FolderIconStyle,
} from '../lib/offlineStorage';
import {
  formatDurationHuman,
  getFolderStudyTotalSec,
  getNoteStudyStats,
  type StudySessionLog,
} from '../lib/studyPlannerStore';
import {
  getPaperMeta,
  PAPER_OPTIONS,
  type Folder,
  type PaperStyle,
  type StudyNote,
  type SyncStatus,
} from '../types/study';

interface HomeDashboardProps {
  folders: Folder[];
  notes: StudyNote[];
  sessionLogs?: StudySessionLog[];
  recentModifiedPdfIds: string[];
  appVersion?: string;
  iconSize?: AppIconSize;
  onChangeIconSize?: (size: AppIconSize) => void;
  getNoteSyncStatus: (noteId: string) => SyncStatus;
  getFolderSyncStatus: (folderId: string) => SyncStatus;
  onSyncNote: (noteId: string) => void;
  onSyncFolder: (folderId: string) => void;
  onOpenNoteInTab: (noteId: string) => void;
  onOpenInSecondaryWindow?: (noteId: string) => void;
  onDuplicateNote?: (note: StudyNote) => void;
  onTogglePin?: (note: StudyNote) => void;
  onToggleFavorite?: (note: StudyNote) => void;
  onCreateNote: (folderId?: string) => void;
  onImportPdf: (folderId?: string) => void;
  onCreateFolder: (name: string, parentId?: string) => void;
  onRenameFolder: (folderId: string, name: string, color?: string) => void;
  onMoveFolder: (folderId: string, newParentId: string) => void;
  onReorderFolder?: (sourceId: string, targetId: string) => void;
  onReorderNote?: (sourceId: string, targetId: string, targetFolderId?: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onRenameNote: (noteId: string, title: string) => void;
  onMoveNote: (noteId: string, folderId: string) => void;
  onChangeNotePaper: (noteId: string, paperStyle: PaperStyle) => void;
  onDeleteNote: (noteId: string) => void;
  onOpenEditalModal: () => void;
  onOpenUpdateModal: () => void;
  onOpenContentGenerator: () => void;
  onOpenAboutModal: () => void;
  onDownloadUserGuide?: () => void;
  onOpenUserGuideInApp?: () => void;
  onExportFullBackup?: () => void;
  onExportFolderBackup?: (folderId: string) => void;
  onRestoreBackupFile?: (file: File) => void;
  isAuthenticated: boolean;
}

const ANDROID_FOLDER_COLORS = [
  '#1d4ed8',
  '#0284c7',
  '#0f766e',
  '#15803d',
  '#d97706',
  '#9333ea',
  '#dc2626',
  '#475569',
];

const SyncStatusBadge: React.FC<{
  status: SyncStatus;
  onRetrySync?: () => void;
}> = ({ status, onRetrySync }) => {
  if (status === 'synced') {
    return (
      <span
        className="inline-flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400"
        title="Sincronizado na nuvem"
      >
        <RefreshCw className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRetrySync?.();
        }}
        className="inline-flex items-center justify-center shrink-0 text-amber-500 hover:text-amber-600 dark:text-amber-400 transition-colors"
        title="Sincronização pendente (clique para sincronizar)"
      >
        <RefreshCw className="w-3.5 h-3.5" />
      </button>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center shrink-0 text-slate-400 dark:text-slate-500"
      title="Arquivo offline local"
    >
      <CloudOff className="w-3.5 h-3.5" />
    </span>
  );
};

/* Modern Android Material Two-Tone / Solid / Minimal Folder SVG */
const AndroidFolderGraphic: React.FC<{
  color: string;
  styleVariant?: FolderIconStyle;
  size?: 'sm' | 'md' | 'lg';
  scale?: number;
}> = ({ color, styleVariant = 'android', size = 'md', scale = 1 }) => {
  const base = size === 'lg' ? 48 : size === 'sm' ? 28 : 38;
  const dim = Math.max(16, Math.round(base * scale));
  if (styleVariant === 'minimal') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M6 12C6 9.79 7.79 8 10 8H19L23 13H38C40.21 13 42 14.79 42 17V36C42 38.21 40.21 40 38 40H10C7.79 40 6 38.21 6 36V12Z"
          stroke={color}
          strokeWidth="2.4"
          fill={`${color}18`}
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (styleVariant === 'filled') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M6 11C6 8.79 7.79 7 10 7H19.5L23.5 12H38C40.21 12 42 13.79 42 16V37C42 39.21 40.21 41 38 41H10C7.79 41 6 39.21 6 37V11Z"
          fill={color}
        />
        <rect x="10" y="19" width="28" height="2" rx="1" fill="#ffffff" fillOpacity="0.28" />
      </svg>
    );
  }
  // Classic Modern Android Material Two-Tone Folder
  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 48 48"
      fill="none"
      className="shrink-0 drop-shadow-xs"
      aria-hidden="true"
    >
      {/* Back Tab */}
      <path
        d="M6 11.5C6 9.01 8.01 7 10.5 7H19.2C20.2 7 21.14 7.48 21.74 8.28L24.5 12H38C40.21 12 42 13.79 42 16V20H6V11.5Z"
        fill={color}
        fillOpacity="0.82"
      />
      {/* Front Rounded Body */}
      <rect x="6" y="15" width="36" height="26" rx="5" fill={color} />
      {/* Subtle Android Top Edge Highlight */}
      <rect x="8" y="16.2" width="32" height="1.6" rx="0.8" fill="#ffffff" fillOpacity="0.28" />
    </svg>
  );
};

/* Modern Android Material Document / PDF / Image SVG */
const AndroidFileGraphic: React.FC<{
  docType: StudyNote['docType'];
  accentColor?: string;
  formatStyle?: FileFormatStyle;
  size?: 'sm' | 'md' | 'lg';
  scale?: number;
}> = ({ docType, accentColor, formatStyle = 'android', size = 'md', scale = 1 }) => {
  const base = size === 'lg' ? 44 : size === 'sm' ? 28 : 36;
  const dim = Math.max(16, Math.round(base * scale));
  const defaultColor =
    docType === 'pdf' ? '#dc2626' : docType === 'image' ? '#7c3aed' : '#2563eb';
  const color = accentColor || defaultColor;
  const tagText = docType === 'pdf' ? 'PDF' : docType === 'image' ? 'IMG' : 'DOC';

  if (formatStyle === 'minimal') {
    return (
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 44 44"
        fill="none"
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M10 6H27L35 14V36C35 37.66 33.66 39 32 39H10C8.34 39 7 37.66 7 36V9C7 7.34 8.34 6 10 6Z"
          stroke={color}
          strokeWidth="2.2"
          fill={`${color}14`}
          strokeLinejoin="round"
        />
        <path d="M27 6V14H35" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
        <line x1="13" y1="22" x2="29" y2="22" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <line x1="13" y1="28" x2="24" y2="28" stroke={color} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 44 44"
      fill="none"
      className="shrink-0 drop-shadow-xs"
      aria-hidden="true"
    >
      <path
        d="M10 5H27L36 14V36C36 38.21 34.21 40 32 40H10C7.79 40 6 38.21 6 36V9C6 6.79 7.79 5 10 5Z"
        fill={formatStyle === 'card' ? color : `${color}1C`}
        stroke={color}
        strokeWidth="1.8"
      />
      <path
        d="M27 5V12C27 13.1 27.9 14 29 14H36"
        fill={formatStyle === 'card' ? '#ffffff' : `${color}33`}
        fillOpacity={formatStyle === 'card' ? '0.28' : '1'}
      />
      <rect
        x="10"
        y="24"
        width="22"
        height="10"
        rx="2.5"
        fill={formatStyle === 'card' ? '#ffffff' : color}
        fillOpacity={formatStyle === 'card' ? '0.92' : '1'}
      />
      <text
        x="21"
        y="31.5"
        textAnchor="middle"
        fontSize="7"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
        fill={formatStyle === 'card' ? color : '#ffffff'}
      >
        {tagText}
      </text>
    </svg>
  );
};

function formatModifiedDate(ms?: number): string {
  if (!ms) return 'Agora';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Recente';
  }
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  folders,
  notes,
  sessionLogs = [],
  recentModifiedPdfIds,
  appVersion = '2.4.0',
  iconSize,
  onChangeIconSize,
  getNoteSyncStatus,
  getFolderSyncStatus,
  onSyncNote,
  onSyncFolder,
  onOpenNoteInTab,
  onOpenInSecondaryWindow,
  onDuplicateNote,
  onTogglePin,
  onToggleFavorite,
  onCreateNote,
  onImportPdf,
  onCreateFolder,
  onRenameFolder,
  onMoveFolder,
  onReorderFolder,
  onReorderNote,
  onDeleteFolder,
  onRenameNote,
  onMoveNote,
  onChangeNotePaper,
  onDeleteNote,
  onOpenEditalModal,
  onOpenUpdateModal,
  onOpenContentGenerator,
  onOpenAboutModal,
  onDownloadUserGuide,
  onOpenUserGuideInApp,
  onExportFullBackup,
  onExportFolderBackup,
  onRestoreBackupFile,
  isAuthenticated,
}) => {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [displayPrefs, setDisplayPrefs] = useState<ArquivosDisplayPrefs>(() =>
    loadArquivosDisplayPrefs()
  );

  const [currentFolderId, setCurrentFolderId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newSubfolderParentId, setNewSubfolderParentId] = useState<string | null>(null);
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const [editModalMinimized, setEditModalMinimized] = useState(false);
  const [sortMode, setSortMode] = useState<ArquivosSortMode>(
    () => displayPrefs.defaultSortMode || 'order'
  );
  const [showStudyDetails, setShowStudyDetails] = useState<boolean>(
    () => displayPrefs.showStudyDetails !== false
  );
  const [dragItem, setDragItem] = useState<{ type: 'folder' | 'note'; id: string } | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Home Configuration Modal
  const [showHomeSettingsModal, setShowHomeSettingsModal] = useState(false);
  const [homeSettingsMinimized, setHomeSettingsMinimized] = useState(false);

  // 3-Dot / Long-Press Context Action Menu
  const [contextMenu, setContextMenu] = useState<{
    kind: 'folder' | 'note';
    id: string;
    x: number;
    y: number;
  } | null>(null);

  // Quick Rename Modal
  const [renameTarget, setRenameTarget] = useState<{
    kind: 'folder' | 'note';
    id: string;
    name: string;
  } | null>(null);

  // Dedicated Move Picker Modal (single or batch)
  const [moveModalState, setMoveModalState] = useState<{
    folderIds: string[];
    noteIds: string[];
    targetFolderId: string;
    label: string;
  } | null>(null);

  // Dedicated Delete Confirmation Modal (single or batch)
  const [deleteModalState, setDeleteModalState] = useState<{
    folderIds: string[];
    noteIds: string[];
    label: string;
  } | null>(null);

  // Multi-select mode state
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedFolderIds, setSelectedFolderIds] = useState<string[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);

  // Long-press refs (520ms hold opens 3-dot edit menu; cancelled on pointer move > 8px or drag)
  const longPressTimerRef = useRef<number | null>(null);
  const longPressStartRef = useRef<{ x: number; y: number } | null>(null);
  const longPressHandledRef = useRef(false);

  const effectiveIconSize: AppIconSize = iconSize ?? displayPrefs.iconSize ?? 'medium';
  const iconScale = ICON_SCALE_MAP[effectiveIconSize];

  const updateDisplayPrefs = (updater: (prev: ArquivosDisplayPrefs) => ArquivosDisplayPrefs) => {
    setDisplayPrefs((prev) => {
      const next = updater(prev);
      saveArquivosDisplayPrefs(next);
      return next;
    });
  };

  const handleSetIconSize = (nextSize: AppIconSize) => {
    updateDisplayPrefs((prev) => ({ ...prev, iconSize: nextSize }));
    onChangeIconSize?.(nextSize);
  };

  useEffect(() => {
    if (!contextMenu) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [contextMenu]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  // Breadcrumb path from Arquivos (root) -> currentFolderId
  const breadcrumbs = useMemo(() => {
    const chain: Folder[] = [];
    let cursor = currentFolderId;
    const guard = new Set<string>();
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor);
      const found = folders.find((f) => f.id === cursor);
      if (!found) break;
      chain.unshift(found);
      cursor = found.parentId || '';
    }
    return chain;
  }, [folders, currentFolderId]);

  const currentFolder = useMemo(
    () => folders.find((f) => f.id === currentFolderId),
    [folders, currentFolderId]
  );

  const folderNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    folders.forEach((f) => {
      map[f.id] = f.name;
    });
    return map;
  }, [folders]);

  // Last 10 modified PDFs
  const recentPdfs = useMemo(() => {
    const allPdfs = notes.filter((n) => n.docType === 'pdf');
    const byId = new Map(allPdfs.map((n) => [n.id, n]));
    const ordered: StudyNote[] = [];
    recentModifiedPdfIds.forEach((id) => {
      const item = byId.get(id);
      if (item) {
        ordered.push(item);
        byId.delete(id);
      }
    });
    const remaining = Array.from(byId.values()).sort(
      (a, b) => (b.localUpdatedMs || 0) - (a.localUpdatedMs || 0)
    );
    return [...ordered, ...remaining].slice(0, 10);
  }, [notes, recentModifiedPdfIds]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const folderStudySecMap = useMemo(() => {
    const map: Record<string, number> = {};
    folders.forEach((f) => {
      map[f.id] = getFolderStudyTotalSec(sessionLogs, folders, notes, f.id);
    });
    return map;
  }, [folders, notes, sessionLogs]);

  const noteStudyStatsMap = useMemo(() => {
    const map: Record<string, ReturnType<typeof getNoteStudyStats>> = {};
    notes.forEach((n) => {
      map[n.id] = getNoteStudyStats(sessionLogs, n.id);
    });
    return map;
  }, [notes, sessionLogs]);

  const visibleSubfolders = useMemo(() => {
    const list = trimmedQuery
      ? folders.filter((f) => f.name.toLowerCase().includes(trimmedQuery))
      : folders.filter((f) => (f.parentId || '') === currentFolderId);
    return [...list].sort((a, b) => {
      if (sortMode === 'study-time') {
        const diff = (folderStudySecMap[b.id] || 0) - (folderStudySecMap[a.id] || 0);
        if (diff !== 0) return diff;
      }
      if (sortMode === 'name' || sortMode === 'study-time') {
        return a.name.localeCompare(b.name, 'pt-BR');
      }
      return (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999);
    });
  }, [folders, currentFolderId, trimmedQuery, sortMode, folderStudySecMap]);

  const visibleFiles = useMemo(() => {
    const list = trimmedQuery
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(trimmedQuery) ||
            n.pdfFileName.toLowerCase().includes(trimmedQuery)
        )
      : notes.filter((n) => (n.folderId || '') === currentFolderId);
    return [...list].sort((a, b) => {
      if (sortMode === 'study-time') {
        const diff =
          (noteStudyStatsMap[b.id]?.totalSec || 0) - (noteStudyStatsMap[a.id]?.totalSec || 0);
        if (diff !== 0) return diff;
      }
      if (sortMode === 'name') {
        return a.title.localeCompare(b.title, 'pt-BR');
      }
      if (sortMode === 'order') {
        const diff = (a.sortOrder ?? 99999) - (b.sortOrder ?? 99999);
        if (diff !== 0) return diff;
      }
      return (b.localUpdatedMs || 0) - (a.localUpdatedMs || 0);
    });
  }, [notes, currentFolderId, trimmedQuery, sortMode, noteStudyStatsMap]);

  const handleDropOnFolderCard = (targetFolderId: string, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);
    if (!dragItem) return;
    if (dragItem.type === 'folder' && dragItem.id !== targetFolderId) {
      onReorderFolder?.(dragItem.id, targetFolderId);
      setSortMode('order');
    } else if (dragItem.type === 'note') {
      onMoveNote(dragItem.id, targetFolderId);
    }
    setDragItem(null);
  };

  const handleDropOnFileCard = (targetNote: StudyNote, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverId(null);
    if (!dragItem || dragItem.type !== 'note' || dragItem.id === targetNote.id) {
      setDragItem(null);
      return;
    }
    onReorderNote?.(dragItem.id, targetNote.id, targetNote.folderId);
    setSortMode('order');
    setDragItem(null);
  };

  // Edit Modal State (Folder, Subfolder, or File)
  const [editTarget, setEditTarget] = useState<
    | { kind: 'folder'; folderId: string }
    | { kind: 'note'; noteId: string }
    | null
  >(null);
  const [editName, setEditName] = useState('');
  const [editFolderColor, setEditFolderColor] = useState('#1d4ed8');
  const [editFolderIconStyle, setEditFolderIconStyle] = useState<FolderIconStyle>('android');
  const [editNoteFormatStyle, setEditNoteFormatStyle] = useState<FileFormatStyle>('android');
  const [editNotePaper, setEditNotePaper] = useState<PaperStyle>('lined');
  const [editNoteAccent, setEditNoteAccent] = useState('');
  const [editItemViewMode, setEditItemViewMode] = useState<ArquivosViewMode | 'default'>('default');
  const [editParentFolderId, setEditParentFolderId] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressStartRef.current = null;
  };

  const openContextMenuAt = (
    kind: 'folder' | 'note',
    id: string,
    clientX: number,
    clientY: number
  ) => {
    const menuW = 236;
    const menuH = kind === 'folder' ? 310 : 390;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const x = Math.max(8, Math.min(vw - menuW - 8, clientX));
    const y = Math.max(8, Math.min(vh - menuH - 8, clientY));
    setContextMenu({ kind, id, x, y });
  };

  const makeItemPointerHandlers = (kind: 'folder' | 'note', id: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, input, select')) return;
      longPressHandledRef.current = false;
      clearLongPress();
      const x = e.clientX;
      const y = e.clientY;
      longPressStartRef.current = { x, y };
      longPressTimerRef.current = window.setTimeout(() => {
        longPressHandledRef.current = true;
        longPressTimerRef.current = null;
        openContextMenuAt(kind, id, x, y);
      }, 520);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!longPressStartRef.current || !longPressTimerRef.current) return;
      const dx = e.clientX - longPressStartRef.current.x;
      const dy = e.clientY - longPressStartRef.current.y;
      if (dx * dx + dy * dy > 64) {
        clearLongPress();
      }
    },
    onPointerUp: () => clearLongPress(),
    onPointerCancel: () => clearLongPress(),
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      clearLongPress();
      openContextMenuAt(kind, id, e.clientX, e.clientY);
    },
  });

  const toggleSelectFolder = (folderId: string) => {
    setSelectedFolderIds((prev) =>
      prev.includes(folderId) ? prev.filter((id) => id !== folderId) : [...prev, folderId]
    );
  };

  const toggleSelectNote = (noteId: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId]
    );
  };

  const exitMultiSelect = () => {
    setMultiSelectMode(false);
    setSelectedFolderIds([]);
    setSelectedNoteIds([]);
  };

  const totalSelectedCount = selectedFolderIds.length + selectedNoteIds.length;

  const getBlockedFolderIdsForMove = (movingFolderIds: string[]): Set<string> => {
    const blocked = new Set<string>(movingFolderIds);
    let added = true;
    while (added) {
      added = false;
      folders.forEach((f) => {
        if (f.parentId && blocked.has(f.parentId) && !blocked.has(f.id)) {
          blocked.add(f.id);
          added = true;
        }
      });
    }
    return blocked;
  };

  const validBatchMoveTargets = useMemo(() => {
    if (!moveModalState) return folders;
    const blocked = getBlockedFolderIdsForMove(moveModalState.folderIds);
    return folders.filter((f) => !blocked.has(f.id));
  }, [folders, moveModalState]);

  const handleConfirmMoveModal = () => {
    if (!moveModalState) return;
    const dest = moveModalState.targetFolderId;
    const blocked = getBlockedFolderIdsForMove(moveModalState.folderIds);
    moveModalState.folderIds.forEach((fid) => {
      if (fid !== dest && !blocked.has(dest)) {
        onMoveFolder(fid, dest);
      }
    });
    moveModalState.noteIds.forEach((nid) => {
      onMoveNote(nid, dest);
    });
    setMoveModalState(null);
    if (multiSelectMode) exitMultiSelect();
  };

  const handleConfirmDeleteModal = () => {
    if (!deleteModalState) return;
    const deletingFolders = new Set(deleteModalState.folderIds);
    if (currentFolderId && deletingFolders.has(currentFolderId)) {
      const parent = folders.find((f) => f.id === currentFolderId)?.parentId || '';
      setCurrentFolderId(parent);
    }
    deleteModalState.noteIds.forEach((nid) => onDeleteNote(nid));
    deleteModalState.folderIds.forEach((fid) => onDeleteFolder(fid));
    setDeleteModalState(null);
    if (multiSelectMode) exitMultiSelect();
  };

  const handleConfirmRenameTarget = () => {
    if (!renameTarget) return;
    const clean = renameTarget.name.trim();
    if (!clean) return;
    if (renameTarget.kind === 'folder') {
      const folder = folders.find((f) => f.id === renameTarget.id);
      if (folder) onRenameFolder(folder.id, clean, folder.color);
    } else {
      onRenameNote(renameTarget.id, clean);
    }
    setRenameTarget(null);
  };

  const totalPdfs = useMemo(() => notes.filter((n) => n.docType === 'pdf').length, [notes]);

  const canGoBack = Boolean(currentFolderId) || Boolean(trimmedQuery);

  const handleGoBack = () => {
    if (trimmedQuery) {
      setSearchQuery('');
      return;
    }
    if (!currentFolderId) return;
    setCurrentFolderId(currentFolder?.parentId || '');
  };

  const handleConfirmCreateFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    const targetParent = newSubfolderParentId !== null ? newSubfolderParentId : currentFolderId;
    onCreateFolder(clean, targetParent);
    setNewFolderName('');
    setNewSubfolderParentId(null);
    setCreatingFolder(false);
  };

  const openEditFolder = (folder: Folder) => {
    const ov = displayPrefs.folderOverrides[folder.id];
    setEditModalMinimized(false);
    setEditTarget({ kind: 'folder', folderId: folder.id });
    setEditName(folder.name);
    setEditFolderColor(folder.color || '#1d4ed8');
    setEditFolderIconStyle(ov?.iconStyle || 'android');
    setEditItemViewMode(ov?.displayMode || 'default');
    setEditParentFolderId(folder.parentId || '');
    setConfirmingDelete(false);
  };

  const openEditNote = (note: StudyNote) => {
    const ov = displayPrefs.noteOverrides[note.id];
    setEditModalMinimized(false);
    setEditTarget({ kind: 'note', noteId: note.id });
    setEditName(note.title);
    setEditNotePaper(note.paperStyle || 'lined');
    setEditNoteFormatStyle(ov?.formatStyle || 'android');
    setEditNoteAccent(ov?.accentColor || '');
    setEditItemViewMode(ov?.displayMode || 'default');
    setEditParentFolderId(note.folderId || '');
    setConfirmingDelete(false);
  };

  const handleSaveEdit = () => {
    if (!editTarget) return;
    const cleanName = editName.trim();

    if (editTarget.kind === 'folder') {
      const folder = folders.find((f) => f.id === editTarget.folderId);
      if (folder) {
        if (cleanName && (cleanName !== folder.name || editFolderColor !== folder.color)) {
          onRenameFolder(folder.id, cleanName, editFolderColor);
        }
        if (editParentFolderId !== (folder.parentId || '')) {
          onMoveFolder(folder.id, editParentFolderId);
        }
        updateDisplayPrefs((prev) => ({
          ...prev,
          folderOverrides: {
            ...prev.folderOverrides,
            [folder.id]: {
              displayMode: editItemViewMode === 'default' ? undefined : editItemViewMode,
              iconStyle: editFolderIconStyle,
            },
          },
        }));
      }
    } else {
      const note = notes.find((n) => n.id === editTarget.noteId);
      if (note) {
        if (cleanName && cleanName !== note.title) {
          onRenameNote(note.id, cleanName);
        }
        if (editParentFolderId !== (note.folderId || '')) {
          onMoveNote(note.id, editParentFolderId);
        }
        if (editNotePaper !== note.paperStyle) {
          onChangeNotePaper(note.id, editNotePaper);
        }
        updateDisplayPrefs((prev) => ({
          ...prev,
          noteOverrides: {
            ...prev.noteOverrides,
            [note.id]: {
              displayMode: editItemViewMode === 'default' ? undefined : editItemViewMode,
              formatStyle: editNoteFormatStyle,
              accentColor: editNoteAccent || undefined,
            },
          },
        }));
      }
    }
    setEditTarget(null);
  };

  const handleDeleteEditTarget = () => {
    if (!editTarget) return;
    if (editTarget.kind === 'folder') {
      if (currentFolderId === editTarget.folderId) {
        const parent = folders.find((f) => f.id === editTarget.folderId)?.parentId || '';
        setCurrentFolderId(parent);
      }
      onDeleteFolder(editTarget.folderId);
    } else {
      onDeleteNote(editTarget.noteId);
    }
    setEditTarget(null);
  };

  // Helper to get effective display mode per item
  const getFolderMode = (folderId: string): ArquivosViewMode =>
    displayPrefs.folderOverrides[folderId]?.displayMode || displayPrefs.globalViewMode;

  const getNoteMode = (noteId: string): ArquivosViewMode =>
    displayPrefs.noteOverrides[noteId]?.displayMode || displayPrefs.globalViewMode;

  // Compute non-descendant folders for safe folder move picker
  const validFolderMoveTargets = useMemo(() => {
    if (!editTarget || editTarget.kind !== 'folder') return folders;
    const blocked = getBlockedFolderIdsForMove([editTarget.folderId]);
    return folders.filter((f) => !blocked.has(f.id));
  }, [folders, editTarget]);

  const viewModeLabel =
    displayPrefs.globalViewMode === 'icon'
      ? 'Ícone'
      : displayPrefs.globalViewMode === 'text'
      ? 'Texto'
      : 'Ícone + Texto';

  // Proportional layout classes for Small (70%), Medium (100%), Large (120%)
  const sizeStyles = useMemo(() => {
    if (effectiveIconSize === 'small') {
      return {
        pagePad: 'px-3 sm:px-6 py-3.5',
        sectionGap: 'space-y-3.5 pb-10',
        heroGap: 'gap-2.5 pb-3',
        heroTitle: 'text-lg sm:text-xl',
        heroActionsGap: 'gap-1.5',
        heroBtn: 'min-h-[30px] gap-1 px-2.5 py-1 text-[11px] rounded-lg',
        heroIcon: 'w-3 h-3',
        recentGrid: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2',
        recentCard: 'p-2 rounded-xl gap-1.5',
        recentTitle: 'text-[11px]',
        recentMeta: 'text-[10px]',
        arquivosHeader: 'px-3 sm:px-4 py-2 gap-1.5',
        arquivosBody: 'p-3 sm:p-4 space-y-3.5',
        toolbarBtn: 'min-h-[30px] px-2 py-1 text-[11px] rounded-lg gap-1',
        toolbarIconBtn: 'min-h-[30px] min-w-[30px] rounded-lg',
        toolbarIcon: 'w-3.5 h-3.5',
        iconGrid: 'grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5',
        iconCard: 'p-2 rounded-xl gap-1 min-h-[76px]',
        iconCardText: 'text-[10px]',
        folderGrid: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2',
        folderCard: 'p-2 rounded-xl gap-1.5 min-h-[46px]',
        textRow: 'px-2.5 py-1.5 min-h-[34px] gap-1.5',
        fileRow: 'px-2.5 py-1.5 min-h-[40px] gap-2',
        itemTitle: 'text-[11px]',
        itemMeta: 'text-[10px]',
        actionBtn: 'min-h-[24px] min-w-[24px] rounded-md',
        actionIcon: 'w-3 h-3',
        syncIcon: 'w-3 h-3',
        footerBtn: 'min-h-[30px] px-2.5 py-1 text-[11px] rounded-lg gap-1',
      };
    }
    if (effectiveIconSize === 'large') {
      return {
        pagePad: 'px-5 sm:px-9 py-6',
        sectionGap: 'space-y-6 pb-14',
        heroGap: 'gap-5 pb-5',
        heroTitle: 'text-2xl sm:text-3xl',
        heroActionsGap: 'gap-2.5',
        heroBtn: 'min-h-[44px] gap-2 px-4 py-2 text-[13px] rounded-xl',
        heroIcon: 'w-4 h-4',
        recentGrid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5',
        recentCard: 'p-3.5 rounded-2xl gap-2.5',
        recentTitle: 'text-[13px]',
        recentMeta: 'text-xs',
        arquivosHeader: 'px-5 sm:px-6 py-4 gap-2.5',
        arquivosBody: 'p-5 sm:p-6 space-y-6',
        toolbarBtn: 'min-h-[44px] px-3.5 py-2 text-[13px] rounded-xl gap-2',
        toolbarIconBtn: 'min-h-[44px] min-w-[44px] rounded-xl',
        toolbarIcon: 'w-4 h-4',
        iconGrid: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5',
        iconCard: 'p-4 rounded-2xl gap-2 min-h-[126px]',
        iconCardText: 'text-xs',
        folderGrid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5',
        folderCard: 'p-3.5 rounded-2xl gap-3 min-h-[74px]',
        textRow: 'px-4 py-3 min-h-[52px] gap-3',
        fileRow: 'px-4 py-3 min-h-[62px] gap-3.5',
        itemTitle: 'text-[13px]',
        itemMeta: 'text-xs',
        actionBtn: 'min-h-[38px] min-w-[38px] rounded-xl',
        actionIcon: 'w-4 h-4',
        syncIcon: 'w-4 h-4',
        footerBtn: 'min-h-[42px] px-3.5 py-2 text-[13px] rounded-xl gap-2',
      };
    }
    // Medium (default 100%)
    return {
      pagePad: 'px-4 sm:px-8 py-5',
      sectionGap: 'space-y-5 pb-12',
      heroGap: 'gap-4 pb-4',
      heroTitle: 'text-xl sm:text-2xl',
      heroActionsGap: 'gap-2',
      heroBtn: 'min-h-[38px] gap-1.5 px-3.5 py-1.5 text-xs rounded-xl',
      heroIcon: 'w-3.5 h-3.5',
      recentGrid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5',
      recentCard: 'p-2.5 rounded-2xl gap-2',
      recentTitle: 'text-xs',
      recentMeta: 'text-[11px]',
      arquivosHeader: 'px-4 sm:px-5 py-3 gap-2',
      arquivosBody: 'p-4 sm:p-5 space-y-5',
      toolbarBtn: 'min-h-[38px] px-3 py-1.5 text-xs rounded-xl gap-1.5',
      toolbarIconBtn: 'min-h-[38px] min-w-[38px] rounded-xl',
      toolbarIcon: 'w-4 h-4',
      iconGrid: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5',
      iconCard: 'p-3 rounded-2xl gap-1.5 min-h-[104px]',
      iconCardText: 'text-[11px]',
      folderGrid: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5',
      folderCard: 'p-3 rounded-2xl gap-2 min-h-[60px]',
      textRow: 'px-3.5 py-2.5 min-h-[44px] gap-2',
      fileRow: 'px-3.5 py-2.5 min-h-[52px] gap-3',
      itemTitle: 'text-xs',
      itemMeta: 'text-[11px]',
      actionBtn: 'min-h-[32px] min-w-[32px] rounded-lg',
      actionIcon: 'w-3.5 h-3.5',
      syncIcon: 'w-3.5 h-3.5',
      footerBtn: 'min-h-[36px] px-3 py-1.5 text-xs rounded-xl gap-1.5',
    };
  }, [effectiveIconSize]);

  const compactActions = Boolean(displayPrefs.compactQuickActions);

  return (
    <div className={`flex-1 overflow-y-auto ${sizeStyles.pagePad}`}>
      <div className={`max-w-6xl mx-auto ${sizeStyles.sectionGap}`}>
        {/* Top Hero / Quick Actions Header */}
        <div className={`flex flex-col lg:flex-row lg:items-center justify-between border-b border-[var(--border-hairline)] ${sizeStyles.heroGap}`}>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--accent-primary)]">
              <Home className="w-3.5 h-3.5" />
              <span>Página Principal</span>
              <span className="text-[var(--text-secondary)]">·</span>
              <span className="text-[var(--text-secondary)] font-mono-nums">
                {folders.length} pastas · {notes.length} arquivos ({totalPdfs} PDFs)
              </span>
              <span className="text-[var(--text-secondary)]">·</span>
              <span className="text-[var(--text-secondary)] font-mono-nums">v{appVersion}</span>
            </div>
            <h1 className={`font-display ${sizeStyles.heroTitle} font-bold tracking-tight text-[var(--text-primary)] mt-1`}>
              Biblioteca de Estudos & Documentos
            </h1>
          </div>

          <div className={`flex flex-wrap items-center ${sizeStyles.heroActionsGap}`}>
            <button
              type="button"
              onClick={() => onCreateNote(currentFolderId)}
              title="Criar um novo caderno em branco na pasta atual"
              className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--accent-primary)] hover:opacity-95 text-white transition-opacity whitespace-nowrap shrink-0`}
            >
              <FilePlus2 className={sizeStyles.heroIcon} />
              {!compactActions && <span>Novo Caderno</span>}
            </button>
            <button
              type="button"
              onClick={() => onImportPdf(currentFolderId)}
              title="Importar um arquivo PDF ou texto para estudar e anotar"
              className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap shrink-0`}
            >
              <FileUp className={`${sizeStyles.heroIcon} text-emerald-600 dark:text-emerald-400`} />
              {!compactActions && <span>Importar PDF</span>}
            </button>
            <button
              type="button"
              onClick={onOpenContentGenerator}
              title="Gerar um novo documento em PDF a partir de PDFs anexados e instruções para a I.A."
              className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap shrink-0`}
            >
              <Wand2 className={sizeStyles.heroIcon} />
              {!compactActions && <span>Gerador I.A. (PDF)</span>}
            </button>
            <button
              type="button"
              onClick={onOpenEditalModal}
              title="Abrir Planejamento de Hoje, Cronômetro de Estudos e Edital"
              className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap shrink-0`}
            >
              <CalendarDays className={`${sizeStyles.heroIcon} text-violet-600 dark:text-violet-400`} />
              {!compactActions && <span>Estudos, Hoje &amp; Edital</span>}
            </button>
            <button
              type="button"
              onClick={onOpenUpdateModal}
              title="Ler arquivo .APK ou .EXE para atualizar mantendo predefinições"
              className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap shrink-0`}
            >
              <ArrowUpCircle className={`${sizeStyles.heroIcon} text-[var(--accent-primary)]`} />
              {!compactActions && <span>Atualizar App</span>}
            </button>
            {(onExportFullBackup || onRestoreBackupFile) && (
              <>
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
                    title="Exportar backup completo (.zip) de todas as pastas, PDFs, anotações e áudios"
                    className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap shrink-0`}
                  >
                    <Download className={`${sizeStyles.heroIcon} text-[var(--accent-primary)]`} />
                    {!compactActions && <span>Backup (.zip)</span>}
                  </button>
                )}
                {onRestoreBackupFile && (
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    title="Restaurar backup (.zip ou .json) salvo no computador ou celular"
                    className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-emerald-500 hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap shrink-0`}
                  >
                    <ArchiveRestore className={`${sizeStyles.heroIcon} text-emerald-600 dark:text-emerald-400`} />
                    {!compactActions && <span>Restaurar</span>}
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setHomeSettingsMinimized(false);
                setShowHomeSettingsModal(true);
              }}
              title="Configurações da Página Principal (tamanho dos ícones, exibição, ordenação e seções)"
              className={`${sizeStyles.heroBtn} inline-flex items-center font-semibold bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)] transition-colors whitespace-nowrap shrink-0`}
            >
              <SlidersHorizontal className={`${sizeStyles.heroIcon} text-[var(--accent-primary)]`} />
              {!compactActions && <span>Config. Página</span>}
            </button>
          </div>
        </div>

        {/* Search & Sync Status Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className={`${sizeStyles.toolbarIcon} text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar em Arquivos: pastas, subpastas ou PDFs..."
              className={`w-full pl-9 pr-8 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40 ${sizeStyles.toolbarBtn}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                aria-label="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {displayPrefs.showSyncLegend !== false && (
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Sincronizado</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                <span>Pendente</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CloudOff className="w-3.5 h-3.5 text-slate-400" />
                <span>{isAuthenticated ? 'Offline' : 'Local (offline)'}</span>
              </span>
            </div>
          )}
        </div>

        {/* Últimos 10 PDFs Modificados */}
        {!trimmedQuery && displayPrefs.showRecentPdfs !== false && (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[var(--accent-primary)]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Últimos 10 PDFs Modificados
                </h2>
              </div>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Abrir em nova aba · Segure para opções
              </span>
            </div>

            {recentPdfs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-4 text-center text-xs text-[var(--text-secondary)]">
                Nenhum PDF modificado recentemente. Importe um PDF para vê-lo listado aqui.
              </div>
            ) : (
              <div className={`grid ${sizeStyles.recentGrid}`}>
                {recentPdfs.map((pdf) => {
                  const status = getNoteSyncStatus(pdf.id);
                  return (
                    <div
                      key={pdf.id}
                      {...makeItemPointerHandlers('note', pdf.id)}
                      onClick={() => {
                        if (longPressHandledRef.current) {
                          longPressHandledRef.current = false;
                          return;
                        }
                        onOpenNoteInTab(pdf.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') onOpenNoteInTab(pdf.id);
                      }}
                      className={`group text-left bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-surface-muted)]/60 transition-colors cursor-pointer flex flex-col justify-between ${sizeStyles.recentCard}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <AndroidFileGraphic docType="pdf" size="sm" scale={iconScale} />
                          <span className={`${sizeStyles.recentTitle} font-semibold text-[var(--text-primary)] truncate`}>
                            {pdf.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <SyncStatusBadge
                            status={status}
                            onRetrySync={() => onSyncNote(pdf.id)}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              openContextMenuAt('note', pdf.id, rect.right - 220, rect.bottom + 4);
                            }}
                            title="Opções do arquivo (Mover, Renomear, Excluir, Editar)"
                            aria-label="Opções do arquivo"
                            className={`${sizeStyles.actionBtn} flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]`}
                          >
                            <MoreVertical className={sizeStyles.actionIcon} />
                          </button>
                        </div>
                      </div>

                      <div className={`flex items-center justify-between ${sizeStyles.recentMeta} text-[var(--text-secondary)] pt-1 border-t border-[var(--border-hairline)]`}>
                        <span className="truncate max-w-[110px]">
                          {folderNameMap[pdf.folderId] || 'Arquivos'}
                        </span>
                        <span className="font-mono-nums shrink-0">
                          {pdf.pageCount}p · {formatModifiedDate(pdf.localUpdatedMs)}
                        </span>
                      </div>
                      {(noteStudyStatsMap[pdf.id]?.totalSec || 0) > 0 && (
                        <div className="flex items-center justify-between text-[10px] text-[var(--accent-primary)] font-mono-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-2.5 w-2.5" />
                            Total: {formatDurationHuman(noteStudyStatsMap[pdf.id].totalSec)}
                          </span>
                          {noteStudyStatsMap[pdf.id].lastDateISO && (
                            <span>
                              Último: {formatDurationHuman(noteStudyStatsMap[pdf.id].lastDaySec)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* MASTER CONTAINER: ARQUIVOS (Android Files-Style Unified Container) */}
        <section className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-visible shadow-xs">
          {/* Top Bar of Arquivos: Voltar + Breadcrumb + Minimalist 3-Line Menu */}
          <div className={`relative flex flex-wrap items-center justify-between border-b border-[var(--border-hairline)] ${sizeStyles.arquivosHeader}`}>
            <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
              <button
                type="button"
                disabled={!canGoBack}
                onClick={handleGoBack}
                title={
                  currentFolderId
                    ? `Voltar para ${
                        currentFolder?.parentId
                          ? folderNameMap[currentFolder.parentId] || 'Pasta anterior'
                          : 'Arquivos'
                      }`
                    : 'Voltar para Arquivos'
                }
                className={`${sizeStyles.toolbarBtn} inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-35 disabled:pointer-events-none transition-colors shrink-0`}
              >
                <ArrowLeft className={sizeStyles.heroIcon} />
                <span>Voltar</span>
              </button>

              {/* Clickable Android Path Breadcrumb */}
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)] flex-wrap min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentFolderId('');
                  }}
                  className={`inline-flex items-center gap-2 px-1.5 py-1 rounded-lg hover:text-[var(--accent-primary)] transition-colors ${
                    currentFolderId === '' && !trimmedQuery
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <AndroidFolderGraphic color="#2563eb" size="sm" scale={iconScale} />
                  <span>Arquivos</span>
                </button>

                {breadcrumbs.map((crumb) => (
                  <React.Fragment key={crumb.id}>
                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCurrentFolderId(crumb.id);
                      }}
                      className={`px-1.5 py-1 rounded-lg truncate max-w-[180px] hover:text-[var(--accent-primary)] transition-colors ${
                        currentFolderId === crumb.id
                          ? 'text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {crumb.name}
                    </button>
                  </React.Fragment>
                ))}

                {trimmedQuery && (
                  <>
                    <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                    <span className="text-xs font-medium text-[var(--accent-primary)]">
                      Busca: &ldquo;{searchQuery}&rdquo;
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Right Controls: Sort + Multi-Select + Study Details + Nova Pasta + Minimalist 3-Line Menu */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="hidden xl:inline text-[11px] text-[var(--text-secondary)] font-mono-nums">
                {visibleSubfolders.length} pastas · {visibleFiles.length} arq. · {viewModeLabel}
              </span>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as ArquivosSortMode)}
                aria-label="Classificar pastas e arquivos"
                title="Classificar pastas e arquivos (ou arraste os itens para ordenar manualmente)"
                className={`${sizeStyles.toolbarBtn} border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none`}
              >
                <option value="order">Ordem Manual (Arrastar)</option>
                <option value="recent">Mais Recentes</option>
                <option value="name">Nome (A–Z)</option>
                <option value="study-time">Maior Tempo de Estudo</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  if (multiSelectMode) {
                    exitMultiSelect();
                  } else {
                    setMultiSelectMode(true);
                  }
                }}
                aria-pressed={multiSelectMode}
                title="Selecionar várias pastas e arquivos para mover ou excluir em lote"
                className={`${sizeStyles.toolbarBtn} inline-flex items-center font-medium border transition-colors whitespace-nowrap ${
                  multiSelectMode
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CheckSquare className={sizeStyles.heroIcon} />
                <span className="hidden md:inline">
                  {multiSelectMode ? `Selecionando (${totalSelectedCount})` : 'Selecionar'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !showStudyDetails;
                  setShowStudyDetails(next);
                  updateDisplayPrefs((prev) => ({ ...prev, showStudyDetails: next }));
                }}
                aria-pressed={showStudyDetails}
                title="Exibir ou ocultar detalhamento de horas de estudo em pastas e PDFs"
                className={`${sizeStyles.toolbarBtn} inline-flex items-center font-medium border transition-colors whitespace-nowrap ${
                  showStudyDetails
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Clock className={sizeStyles.heroIcon} />
                <span className="hidden md:inline">Tempos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setNewSubfolderParentId(null);
                  setCreatingFolder((prev) => !prev);
                }}
                className={`${sizeStyles.toolbarBtn} inline-flex items-center font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors whitespace-nowrap`}
              >
                <FolderPlus className={`${sizeStyles.heroIcon} text-[var(--accent-primary)]`} />
                <span className="hidden sm:inline">
                  {currentFolderId ? 'Nova Subpasta' : 'Nova Pasta'}
                </span>
              </button>

              {/* Minimalist 3-Line Menu Icon at Top of Arquivos */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTopMenuOpen((v) => !v)}
                  aria-label="Menu de exibição e organização de Arquivos"
                  title="Exibição (Ícone, Texto, Ícone + Texto) e opções de Arquivos"
                  className={`${sizeStyles.toolbarIconBtn} inline-flex items-center justify-center border transition-colors ${
                    topMenuOpen
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <Menu className={sizeStyles.toolbarIcon} />
                </button>

                {topMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setTopMenuOpen(false)}
                    />
                    <div className="absolute right-0 top-11 z-40 w-64 max-h-[70vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl text-xs">
                      <div className="mb-1 flex items-center justify-between border-b border-[var(--border-hairline)] px-2 pb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Opções de Arquivos
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => setTopMenuOpen(false)}
                            title="Ocultar menu"
                            className="rounded p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setTopMenuOpen(false)}
                            title="Fechar menu"
                            className="rounded p-0.5 text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Modo de Exibição em Arquivos
                      </p>

                      {(
                        [
                          {
                            id: 'icon',
                            label: 'Ícone',
                            desc: 'Somente ícones estilo Android',
                            icon: LayoutGrid,
                          },
                          {
                            id: 'text',
                            label: 'Texto',
                            desc: 'Lista minimalista sem ícones',
                            icon: List,
                          },
                          {
                            id: 'icon-text',
                            label: 'Ícone + Texto',
                            desc: 'Ícone Android e detalhes',
                            icon: SquareStack,
                          },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = displayPrefs.globalViewMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              updateDisplayPrefs((prev) => ({
                                ...prev,
                                globalViewMode: opt.id,
                              }));
                              setTopMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                              active
                                ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <div className="min-w-0">
                                <div className="font-semibold">{opt.label}</div>
                                <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                  {opt.desc}
                                </div>
                              </div>
                            </div>
                            {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}

                      <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Adicionar em {currentFolder ? currentFolder.name : 'Arquivos'}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          setNewSubfolderParentId(null);
                          setCreatingFolder(true);
                          setTopMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <FolderPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>{currentFolderId ? 'Nova Subpasta' : 'Nova Pasta'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTopMenuOpen(false);
                          onCreateNote(currentFolderId);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <FilePlus2 className="w-3.5 h-3.5 text-blue-600" />
                        <span>Novo Caderno Aqui</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTopMenuOpen(false);
                          onImportPdf(currentFolderId);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <FileUp className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Importar PDF Aqui</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTopMenuOpen(false);
                          setMultiSelectMode(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Selecionar Vários Itens</span>
                      </button>

                      <div className="my-1.5 border-t border-[var(--border-hairline)]" />

                      <button
                        type="button"
                        title="Configurar tamanho dos ícones, visualização padrão, ordenação e seções da Página Principal"
                        onClick={() => {
                          setTopMenuOpen(false);
                          setHomeSettingsMinimized(false);
                          setShowHomeSettingsModal(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-primary)] font-semibold hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Settings className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Configurações da Página Principal</span>
                      </button>

                      <button
                        type="button"
                        title="Gerar novo documento PDF estruturado a partir de PDFs e prompt I.A."
                        onClick={() => {
                          setTopMenuOpen(false);
                          onOpenContentGenerator();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--accent-primary)] font-semibold hover:bg-[var(--accent-soft)]"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>Gerador de Conteúdo I.A.</span>
                      </button>

                      <button
                        type="button"
                        title="Ler arquivo .APK ou .EXE para atualizar mantendo predefinições"
                        onClick={() => {
                          setTopMenuOpen(false);
                          onOpenUpdateModal();
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span>Atualizar App (.APK / .EXE)</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Multi-Select Batch Action Toolbar */}
          {multiSelectMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-b border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]/70 text-xs">
              <div className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                <span className="font-semibold text-[var(--text-primary)]">
                  {totalSelectedCount === 0
                    ? 'Toque nos itens para selecionar'
                    : `${totalSelectedCount} item(ns) selecionado(s)`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const allFolders = visibleSubfolders.map((f) => f.id);
                    const allNotes = visibleFiles.map((n) => n.id);
                    const allSelected =
                      allFolders.every((id) => selectedFolderIds.includes(id)) &&
                      allNotes.every((id) => selectedNoteIds.includes(id)) &&
                      allFolders.length + allNotes.length > 0;
                    if (allSelected) {
                      setSelectedFolderIds([]);
                      setSelectedNoteIds([]);
                    } else {
                      setSelectedFolderIds(allFolders);
                      setSelectedNoteIds(allNotes);
                    }
                  }}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                >
                  Selecionar Tudo
                </button>
                {totalSelectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFolderIds([]);
                      setSelectedNoteIds([]);
                    }}
                    className="rounded-lg px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Limpar
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={totalSelectedCount === 0}
                  onClick={() =>
                    setMoveModalState({
                      folderIds: selectedFolderIds,
                      noteIds: selectedNoteIds,
                      targetFolderId: currentFolderId,
                      label: `${totalSelectedCount} item(ns) selecionado(s)`,
                    })
                  }
                  className="min-h-[32px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                  <span>Mover ({totalSelectedCount})</span>
                </button>
                <button
                  type="button"
                  disabled={totalSelectedCount === 0}
                  onClick={() =>
                    setDeleteModalState({
                      folderIds: selectedFolderIds,
                      noteIds: selectedNoteIds,
                      label: `${totalSelectedCount} item(ns) selecionado(s)`,
                    })
                  }
                  className="min-h-[32px] inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Excluir ({totalSelectedCount})</span>
                </button>
                <button
                  type="button"
                  onClick={exitMultiSelect}
                  className="min-h-[32px] inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Concluir</span>
                </button>
              </div>
            </div>
          )}

          {/* Inline New Folder / Subfolder Bar */}
          {creatingFolder && (
            <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              <div className="flex flex-wrap items-center gap-2 max-w-lg">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmCreateFolder();
                    if (e.key === 'Escape') {
                      setNewSubfolderParentId(null);
                      setCreatingFolder(false);
                    }
                  }}
                  placeholder={
                    newSubfolderParentId
                      ? `Nova subpasta em "${folderNameMap[newSubfolderParentId] || 'Pasta'}"...`
                      : currentFolderId
                        ? 'Nome da nova subpasta...'
                        : 'Nome da nova pasta...'
                  }
                  autoFocus
                  className="flex-1 min-w-[200px] min-h-[36px] px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                />
                <button
                  type="button"
                  onClick={handleConfirmCreateFolder}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-white hover:opacity-95"
                >
                  Criar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewSubfolderParentId(null);
                    setCreatingFolder(false);
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Unified Body inside Arquivos: Pastas & Subpastas + Documentos/PDFs Soltos */}
          <div className={sizeStyles.arquivosBody}>
            {visibleSubfolders.length === 0 && visibleFiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-10 text-center space-y-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  {trimmedQuery
                    ? 'Nenhuma pasta ou arquivo encontrado para esta busca.'
                    : 'Esta pasta está vazia. Crie uma subpasta, caderno ou importe um PDF.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setNewSubfolderParentId(null);
                      setCreatingFolder(true);
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    {currentFolderId ? 'Criar Subpasta' : 'Criar Pasta'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreateNote(currentFolderId)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--accent-primary)] text-white hover:opacity-95"
                  >
                    Criar Caderno Aqui
                  </button>
                  <button
                    type="button"
                    onClick={() => onImportPdf(currentFolderId)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    Importar PDF Aqui
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* 1. Pastas e Subpastas dentro de Arquivos */}
                {visibleSubfolders.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        {currentFolderId ? 'Subpastas' : 'Pastas'} ({visibleSubfolders.length})
                      </span>
                    </div>

                    <div
                      className={
                        displayPrefs.globalViewMode === 'icon'
                          ? `grid ${sizeStyles.iconGrid}`
                          : displayPrefs.globalViewMode === 'text'
                          ? 'divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden'
                          : `grid ${sizeStyles.folderGrid}`
                      }
                    >
                      {visibleSubfolders.map((folder) => {
                        const fStatus = getFolderSyncStatus(folder.id);
                        const childFolderCount = folders.filter(
                          (c) => c.parentId === folder.id
                        ).length;
                        const childFilesCount = notes.filter(
                          (n) => n.folderId === folder.id
                        ).length;
                        const itemMode = getFolderMode(folder.id);
                        const folderStyle =
                          displayPrefs.folderOverrides[folder.id]?.iconStyle || 'android';
                        const fColor = folder.color || '#1d4ed8';
                        const folderStudySec = folderStudySecMap[folder.id] || 0;
                        const isSelected = selectedFolderIds.includes(folder.id);
                        const handleFolderActivate = () => {
                          if (longPressHandledRef.current) {
                            longPressHandledRef.current = false;
                            return;
                          }
                          if (multiSelectMode) {
                            toggleSelectFolder(folder.id);
                            return;
                          }
                          setSearchQuery('');
                          setCurrentFolderId(folder.id);
                        };
                        const threeDotBtn = (extraCls = '') => (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              openContextMenuAt('folder', folder.id, rect.right - 220, rect.bottom + 4);
                            }}
                            title="Mais opções da pasta (Mover, Selecionar vários, Editar nome, Excluir)"
                            aria-label="Mais opções da pasta"
                            className={`${sizeStyles.actionBtn} flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] ${extraCls}`}
                          >
                            <MoreVertical className={sizeStyles.actionIcon} />
                          </button>
                        );

                        if (itemMode === 'icon') {
                          return (
                            <div
                              key={folder.id}
                              draggable={!multiSelectMode}
                              onDragStart={() => {
                                clearLongPress();
                                setDragItem({ type: 'folder', id: folder.id });
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverId(`folder:${folder.id}`);
                              }}
                              onDragLeave={() => {
                                if (dragOverId === `folder:${folder.id}`) setDragOverId(null);
                              }}
                              onDrop={(e) => handleDropOnFolderCard(folder.id, e)}
                              {...makeItemPointerHandlers('folder', folder.id)}
                              onClick={handleFolderActivate}
                              role="button"
                              tabIndex={0}
                              title={`${folder.name} (${childFilesCount} arq · ${childFolderCount} sub${folderStudySec > 0 ? ` · Estudo: ${formatDurationHuman(folderStudySec)}` : ''}) · Segure para editar ou arraste para reordenar`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') handleFolderActivate();
                              }}
                              className={`group relative flex flex-col items-center justify-center border bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer select-none ${sizeStyles.iconCard} ${
                                isSelected
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50 ring-2 ring-[var(--accent-primary)]/50'
                                  : dragOverId === `folder:${folder.id}`
                                    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/50'
                                    : 'border-[var(--border-hairline)]'
                              }`}
                            >
                              {multiSelectMode && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSelectFolder(folder.id);
                                  }}
                                  aria-label={isSelected ? 'Desmarcar pasta' : 'Selecionar pasta'}
                                  className="absolute left-1.5 top-1.5 flex items-center justify-center rounded-md p-0.5 text-[var(--accent-primary)]"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[var(--text-secondary)]" />
                                  )}
                                </button>
                              )}

                              {threeDotBtn('absolute right-1.5 top-1.5 opacity-85 sm:opacity-0 group-hover:opacity-100 transition-opacity')}

                              <div className="relative">
                                <AndroidFolderGraphic
                                  color={fColor}
                                  styleVariant={folderStyle}
                                  size="lg"
                                  scale={iconScale}
                                />
                                <span className="absolute -bottom-0.5 -right-1 rounded-full bg-[var(--bg-surface)] p-0.5 shadow-xs">
                                  <SyncStatusBadge
                                    status={fStatus}
                                    onRetrySync={() => onSyncFolder(folder.id)}
                                  />
                                </span>
                              </div>

                              <span className={`w-full text-center ${sizeStyles.iconCardText} font-medium text-[var(--text-primary)] truncate`}>
                                {folder.name}
                              </span>
                            </div>
                          );
                        }

                        if (itemMode === 'text') {
                          return (
                            <div
                              key={folder.id}
                              draggable={!multiSelectMode}
                              onDragStart={() => {
                                clearLongPress();
                                setDragItem({ type: 'folder', id: folder.id });
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setDragOverId(`folder:${folder.id}`);
                              }}
                              onDragLeave={() => {
                                if (dragOverId === `folder:${folder.id}`) setDragOverId(null);
                              }}
                              onDrop={(e) => handleDropOnFolderCard(folder.id, e)}
                              {...makeItemPointerHandlers('folder', folder.id)}
                              onClick={handleFolderActivate}
                              role="button"
                              tabIndex={0}
                              title={`${folder.name} · Segure para opções ou arraste para reordenar`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') handleFolderActivate();
                              }}
                              className={`group flex items-center justify-between hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer select-none ${sizeStyles.textRow} ${
                                isSelected
                                  ? 'bg-[var(--accent-soft)]/70'
                                  : dragOverId === `folder:${folder.id}`
                                    ? 'bg-[var(--accent-soft)]'
                                    : ''
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                {multiSelectMode && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleSelectFolder(folder.id);
                                    }}
                                    className="shrink-0 text-[var(--accent-primary)]"
                                  >
                                    {isSelected ? (
                                      <CheckSquare className="w-4 h-4" />
                                    ) : (
                                      <Square className="w-4 h-4 text-[var(--text-secondary)]" />
                                    )}
                                  </button>
                                )}
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: fColor }}
                                />
                                <span className={`${sizeStyles.itemTitle} font-semibold text-[var(--text-primary)] truncate`}>
                                  {folder.name}
                                </span>
                                <span className={`${sizeStyles.itemMeta} text-[var(--text-secondary)] font-mono-nums shrink-0`}>
                                  · {childFilesCount} arq · {childFolderCount} sub
                                </span>
                                {(showStudyDetails || sortMode === 'study-time') && folderStudySec > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-mono-nums font-semibold text-[var(--accent-primary)] shrink-0">
                                    <Clock className="h-2.5 w-2.5" />
                                    {formatDurationHuman(folderStudySec)}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <SyncStatusBadge
                                  status={fStatus}
                                  onRetrySync={() => onSyncFolder(folder.id)}
                                />
                                {threeDotBtn()}
                              </div>
                            </div>
                          );
                        }

                        // Default Android 'icon-text' card
                        return (
                          <div
                            key={folder.id}
                            draggable={!multiSelectMode}
                            onDragStart={() => {
                              clearLongPress();
                              setDragItem({ type: 'folder', id: folder.id });
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setDragOverId(`folder:${folder.id}`);
                            }}
                            onDragLeave={() => {
                              if (dragOverId === `folder:${folder.id}`) setDragOverId(null);
                            }}
                            onDrop={(e) => handleDropOnFolderCard(folder.id, e)}
                            {...makeItemPointerHandlers('folder', folder.id)}
                            onClick={handleFolderActivate}
                            role="button"
                            tabIndex={0}
                            title={`${folder.name} · Segure para opções ou arraste para reordenar`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') handleFolderActivate();
                            }}
                            className={`group bg-[var(--bg-canvas)] border hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer flex items-center justify-between select-none ${sizeStyles.folderCard} ${
                              isSelected
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50 ring-2 ring-[var(--accent-primary)]/40'
                                : dragOverId === `folder:${folder.id}`
                                  ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/40'
                                  : 'border-[var(--border-hairline)]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              {multiSelectMode && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSelectFolder(folder.id);
                                  }}
                                  className="shrink-0 text-[var(--accent-primary)]"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[var(--text-secondary)]" />
                                  )}
                                </button>
                              )}
                              <AndroidFolderGraphic
                                color={fColor}
                                styleVariant={folderStyle}
                                size="md"
                                scale={iconScale}
                              />
                              <div className="min-w-0 flex-1">
                                <div className={`${sizeStyles.itemTitle} font-semibold text-[var(--text-primary)] truncate`}>
                                  {folder.name}
                                </div>
                                <div className={`${sizeStyles.itemMeta} text-[var(--text-secondary)] font-mono-nums`}>
                                  {childFilesCount} arq · {childFolderCount} sub
                                </div>
                                {(showStudyDetails || sortMode === 'study-time') && folderStudySec > 0 && (
                                  <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-mono-nums font-semibold text-[var(--accent-primary)]">
                                    <Clock className="h-2.5 w-2.5" />
                                    Acumulado na pasta: {formatDurationHuman(folderStudySec)}
                                  </div>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <SyncStatusBadge
                                status={fStatus}
                                onRetrySync={() => onSyncFolder(folder.id)}
                              />
                              {threeDotBtn()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Arquivos Soltos / Documentos dentro da pasta atual ou raiz */}
                {visibleFiles.length > 0 && (
                  <div className="space-y-2.5">
                    {visibleSubfolders.length > 0 && (
                      <div className="border-t border-[var(--border-hairline)] pt-3" />
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        {trimmedQuery
                          ? `Documentos encontrados (${visibleFiles.length})`
                          : currentFolderId
                          ? `Arquivos em "${folderNameMap[currentFolderId] || 'Pasta'}" (${visibleFiles.length})`
                          : `Arquivos Soltos (${visibleFiles.length})`}
                      </span>
                    </div>

                    <div
                      className={
                        displayPrefs.globalViewMode === 'icon'
                          ? `grid ${sizeStyles.iconGrid}`
                          : 'divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-hidden'
                      }
                    >
                      {visibleFiles.map((note) => {
                        const status = getNoteSyncStatus(note.id);
                        const itemMode = getNoteMode(note.id);
                        const ov = displayPrefs.noteOverrides[note.id];
                        const paperLabel = getPaperMeta(note.paperStyle).label;
                        const noteStats = noteStudyStatsMap[note.id] || {
                          totalSec: 0,
                          lastDaySec: 0,
                          lastDateISO: null,
                        };
                        const lastDayStr = noteStats.lastDateISO
                          ? noteStats.lastDateISO.split('-').reverse().slice(0, 2).join('/')
                          : null;
                        const isSelected = selectedNoteIds.includes(note.id);
                        const handleNoteActivate = () => {
                          if (longPressHandledRef.current) {
                            longPressHandledRef.current = false;
                            return;
                          }
                          if (multiSelectMode) {
                            toggleSelectNote(note.id);
                            return;
                          }
                          onOpenNoteInTab(note.id);
                        };
                        const noteThreeDotBtn = (extraCls = '') => (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              openContextMenuAt('note', note.id, rect.right - 220, rect.bottom + 4);
                            }}
                            title="Mais opções do arquivo (Mover, Selecionar vários, Editar nome, Excluir)"
                            aria-label="Mais opções do arquivo"
                            className={`${sizeStyles.actionBtn} flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] ${extraCls}`}
                          >
                            <MoreVertical className={sizeStyles.actionIcon} />
                          </button>
                        );

                        if (itemMode === 'icon') {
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
                                  setDragOverId(`note:${note.id}`);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverId === `note:${note.id}`) setDragOverId(null);
                              }}
                              onDrop={(e) => handleDropOnFileCard(note, e)}
                              {...makeItemPointerHandlers('note', note.id)}
                              onClick={handleNoteActivate}
                              role="button"
                              tabIndex={0}
                              title={`${note.title} · ${paperLabel} · ${note.pageCount} pág.${noteStats.totalSec > 0 ? ` · Total estudo: ${formatDurationHuman(noteStats.totalSec)}` : ''} · Segure para opções ou arraste`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') handleNoteActivate();
                              }}
                              className={`group relative flex flex-col items-center justify-center border bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer select-none ${sizeStyles.iconCard} ${
                                isSelected
                                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]/50 ring-2 ring-[var(--accent-primary)]/50'
                                  : dragOverId === `note:${note.id}`
                                    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/50'
                                    : 'border-[var(--border-hairline)]'
                              }`}
                            >
                              {multiSelectMode && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSelectNote(note.id);
                                  }}
                                  aria-label={isSelected ? 'Desmarcar arquivo' : 'Selecionar arquivo'}
                                  className="absolute left-1.5 top-1.5 flex items-center justify-center rounded-md p-0.5 text-[var(--accent-primary)]"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[var(--text-secondary)]" />
                                  )}
                                </button>
                              )}

                              {noteThreeDotBtn('absolute right-1.5 top-1.5 opacity-85 sm:opacity-0 group-hover:opacity-100 transition-opacity')}

                              <div className="relative">
                                <AndroidFileGraphic
                                  docType={note.docType}
                                  accentColor={ov?.accentColor}
                                  formatStyle={ov?.formatStyle || 'android'}
                                  size="lg"
                                  scale={iconScale}
                                />
                                <span className="absolute -bottom-0.5 -right-1 rounded-full bg-[var(--bg-surface)] p-0.5 shadow-xs">
                                  <SyncStatusBadge
                                    status={status}
                                    onRetrySync={() => onSyncNote(note.id)}
                                  />
                                </span>
                              </div>

                              <span className={`w-full text-center ${sizeStyles.iconCardText} font-medium text-[var(--text-primary)] truncate`}>
                                {note.title}
                              </span>
                            </div>
                          );
                        }

                        if (itemMode === 'text') {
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
                                  setDragOverId(`note:${note.id}`);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverId === `note:${note.id}`) setDragOverId(null);
                              }}
                              onDrop={(e) => handleDropOnFileCard(note, e)}
                              {...makeItemPointerHandlers('note', note.id)}
                              onClick={handleNoteActivate}
                              role="button"
                              tabIndex={0}
                              title={`${note.title} · Segure para opções ou arraste`}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') handleNoteActivate();
                              }}
                              className={`group flex items-center justify-between hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer select-none ${sizeStyles.textRow} ${
                                isSelected
                                  ? 'bg-[var(--accent-soft)]/70'
                                  : dragOverId === `note:${note.id}`
                                    ? 'bg-[var(--accent-soft)]'
                                    : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {multiSelectMode && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleSelectNote(note.id);
                                    }}
                                    className="shrink-0 text-[var(--accent-primary)]"
                                  >
                                    {isSelected ? (
                                      <CheckSquare className="w-4 h-4" />
                                    ) : (
                                      <Square className="w-4 h-4 text-[var(--text-secondary)]" />
                                    )}
                                  </button>
                                )}
                                <span className={`${sizeStyles.itemTitle} font-semibold text-[var(--text-primary)] truncate`}>
                                  {note.title}
                                </span>
                                <SyncStatusBadge
                                  status={status}
                                  onRetrySync={() => onSyncNote(note.id)}
                                />
                              </div>

                              <div className={`flex items-center gap-2.5 shrink-0 ${sizeStyles.itemMeta} text-[var(--text-secondary)]`}>
                                {(showStudyDetails || sortMode === 'study-time') && noteStats.totalSec > 0 && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-mono-nums font-semibold text-[var(--accent-primary)]">
                                    <Clock className="h-2.5 w-2.5" />
                                    {lastDayStr ? `Últ. (${lastDayStr}): ${formatDurationHuman(noteStats.lastDaySec)} · ` : ''}
                                    Total: {formatDurationHuman(noteStats.totalSec)}
                                  </span>
                                )}
                                <span className="hidden md:inline">{paperLabel}</span>
                                <span className="font-mono-nums">{note.pageCount}p</span>
                                <span className="hidden sm:inline font-mono-nums">
                                  {formatModifiedDate(note.localUpdatedMs)}
                                </span>
                                {noteThreeDotBtn()}
                              </div>
                            </div>
                          );
                        }

                        // Default 'icon-text' row inside Arquivos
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
                                setDragOverId(`note:${note.id}`);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverId === `note:${note.id}`) setDragOverId(null);
                            }}
                            onDrop={(e) => handleDropOnFileCard(note, e)}
                            {...makeItemPointerHandlers('note', note.id)}
                            onClick={handleNoteActivate}
                            role="button"
                            tabIndex={0}
                            title={`${note.title} · Segure para opções ou arraste para mover`}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') handleNoteActivate();
                            }}
                            className={`group flex items-center justify-between hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer select-none ${sizeStyles.fileRow} ${
                              isSelected
                                ? 'bg-[var(--accent-soft)]/70'
                                : dragOverId === `note:${note.id}`
                                  ? 'bg-[var(--accent-soft)]'
                                  : ''
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {multiSelectMode && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleSelectNote(note.id);
                                  }}
                                  className="shrink-0 text-[var(--accent-primary)]"
                                >
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4" />
                                  ) : (
                                    <Square className="w-4 h-4 text-[var(--text-secondary)]" />
                                  )}
                                </button>
                              )}
                              <AndroidFileGraphic
                                docType={note.docType}
                                accentColor={ov?.accentColor}
                                formatStyle={ov?.formatStyle || 'android'}
                                size="sm"
                                scale={iconScale}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`${sizeStyles.itemTitle} font-semibold text-[var(--text-primary)] truncate`}>
                                    {note.title}
                                  </span>
                                  {note.isPinned && (
                                    <Pin className="w-3 h-3 text-[var(--accent-primary)] shrink-0" />
                                  )}
                                  {note.isFavorite && (
                                    <Star className="w-3 h-3 text-amber-500 shrink-0" />
                                  )}
                                  <SyncStatusBadge
                                    status={status}
                                    onRetrySync={() => onSyncNote(note.id)}
                                  />
                                </div>
                                <div className={`${sizeStyles.itemMeta} text-[var(--text-secondary)] truncate`}>
                                  {trimmedQuery && note.folderId
                                    ? `${folderNameMap[note.folderId] || 'Pasta'} · `
                                    : ''}
                                  {note.docType.toUpperCase()} · {paperLabel}
                                  {(showStudyDetails || sortMode === 'study-time') && noteStats.totalSec > 0 && (
                                    <span className="ml-2 inline-flex items-center gap-1 font-mono-nums font-semibold text-[var(--accent-primary)]">
                                      · <Clock className="h-2.5 w-2.5" />
                                      {lastDayStr
                                        ? `Últ. dia (${lastDayStr}): ${formatDurationHuman(noteStats.lastDaySec)} · `
                                        : ''}
                                      Total: {formatDurationHuman(noteStats.totalSec)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className={`flex items-center gap-2 shrink-0 ${sizeStyles.itemMeta} text-[var(--text-secondary)]`}>
                              <span className="font-mono-nums">{note.pageCount} pág.</span>
                              <span className="hidden sm:inline font-mono-nums">
                                {formatModifiedDate(note.localUpdatedMs)}
                              </span>
                              {noteThreeDotBtn()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
        {/* Bottom-Right Subtle Footer Actions: Manual PDF + Abrir Manual no App + Sobre o Aplicativo */}
        <div className={`flex flex-wrap items-center justify-end ${sizeStyles.heroActionsGap} pt-2`}>
          {onOpenUserGuideInApp && (
            <button
              type="button"
              onClick={onOpenUserGuideInApp}
              title="Abrir o Manual Ilustrado das ferramentas diretamente em uma aba dentro do aplicativo"
              className={`${sizeStyles.footerBtn} inline-flex items-center border border-[var(--accent-primary)] bg-[var(--accent-primary)] font-semibold text-white shadow-xs hover:opacity-95 transition-opacity`}
            >
              <BookOpen className={sizeStyles.heroIcon} />
              <span>Abrir Manual no App</span>
            </button>
          )}
          {onDownloadUserGuide && (
            <button
              type="button"
              onClick={onDownloadUserGuide}
              title="Baixar documento PDF ilustrado com passo a passo e imagens de cada ferramenta do aplicativo"
              className={`${sizeStyles.footerBtn} inline-flex items-center border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)]/70 font-semibold text-[var(--accent-primary)] shadow-xs hover:bg-[var(--accent-soft)] transition-colors`}
            >
              <FileDown className={sizeStyles.heroIcon} />
              <span>Manual Ilustrado (PDF)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAboutModal}
            title="Ver informações de autoria, direitos e detalhes sobre o aplicativo"
            className={`${sizeStyles.footerBtn} inline-flex items-center border border-[var(--border-hairline)] bg-[var(--bg-surface)] font-medium text-[var(--text-secondary)] shadow-xs hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-colors`}
          >
            <Info className={sizeStyles.heroIcon} />
            <span>Sobre o Aplicativo</span>
          </button>
        </div>
      </div>

      {/* Minimalist Edit Modal for Pasta, Subpasta ou Arquivo */}
      {editTarget && editModalMinimized && (
        <div className="fixed bottom-3 right-3 z-50 flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs shadow-lg">
          <button
            type="button"
            onClick={() => setEditModalMinimized(false)}
            title="Restaurar edição de pasta/arquivo"
            className="font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Restaurar edição: {editName || 'Item'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditTarget(null);
              setEditModalMinimized(false);
            }}
            title="Fechar edição"
            className="rounded p-1 text-[var(--text-secondary)] hover:text-red-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {editTarget && (
        <div className={editModalMinimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'}>
          <div className="w-full max-w-md max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-2.5">
                {editTarget.kind === 'folder' ? (
                  <AndroidFolderGraphic
                    color={editFolderColor}
                    styleVariant={editFolderIconStyle}
                    size="sm"
                  />
                ) : (
                  <AndroidFileGraphic
                    docType={notes.find((n) => n.id === editTarget.noteId)?.docType || 'note'}
                    accentColor={editNoteAccent || undefined}
                    formatStyle={editNoteFormatStyle}
                    size="sm"
                  />
                )}
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {editTarget.kind === 'folder'
                    ? 'Editar Pasta / Subpasta'
                    : 'Editar Arquivo'}
                </h3>
              </div>
              <WindowHeaderActions
                onMinimize={() => setEditModalMinimized(true)}
                onClose={() => {
                  setEditTarget(null);
                  setEditModalMinimized(false);
                }}
                minimizeLabel="Ocultar edição mantendo alterações"
                closeLabel="Fechar edição"
              />
            </div>

            {/* Nome */}
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--text-secondary)]">Nome</span>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit();
                }}
                className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
              />
            </label>

            {/* Formato Visual & Cor */}
            {editTarget.kind === 'folder' ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <span className="block font-semibold text-[var(--text-secondary)]">
                    Formato da Pasta Android
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'android', label: 'Android' },
                        { id: 'filled', label: 'Sólida' },
                        { id: 'minimal', label: 'Contorno' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setEditFolderIconStyle(st.id)}
                        className={`min-h-[36px] rounded-xl border px-2 py-1.5 font-medium transition-colors ${
                          editFolderIconStyle === st.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block font-semibold text-[var(--text-secondary)]">
                    Cor da Pasta
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ANDROID_FOLDER_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditFolderColor(c)}
                        style={{ backgroundColor: c }}
                        className={`h-7 w-7 rounded-full border-2 transition-transform ${
                          editFolderColor === c
                            ? 'scale-110 border-[var(--text-primary)]'
                            : 'border-transparent'
                        }`}
                        aria-label={`Cor ${c}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    Formato do Documento (Papel)
                  </span>
                  <select
                    value={editNotePaper}
                    onChange={(e) => setEditNotePaper(e.target.value as PaperStyle)}
                    className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                  >
                    {PAPER_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-1.5">
                  <span className="block font-semibold text-[var(--text-secondary)]">
                    Estilo do Ícone do Arquivo
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'android', label: 'Android' },
                        { id: 'card', label: 'Preenchido' },
                        { id: 'minimal', label: 'Minimalista' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setEditNoteFormatStyle(st.id)}
                        className={`min-h-[36px] rounded-xl border px-2 py-1.5 font-medium transition-colors ${
                          editNoteFormatStyle === st.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block font-semibold text-[var(--text-secondary)]">
                    Cor de Destaque do Ícone
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditNoteAccent('')}
                      className={`h-7 px-2.5 rounded-full border text-[11px] font-medium ${
                        !editNoteAccent
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Padrão
                    </button>
                    {ANDROID_FOLDER_COLORS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setEditNoteAccent(c)}
                        style={{ backgroundColor: c }}
                        className={`h-6 w-6 rounded-full border-2 ${
                          editNoteAccent === c
                            ? 'scale-110 border-[var(--text-primary)]'
                            : 'border-transparent'
                        }`}
                        aria-label={`Cor ${c}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Modo de Exibição Individual */}
            <div className="space-y-1.5">
              <span className="block font-semibold text-[var(--text-secondary)]">
                Modo de Exibição deste Item
              </span>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'default', label: 'Padrão' },
                    { id: 'icon', label: 'Ícone' },
                    { id: 'text', label: 'Texto' },
                    { id: 'icon-text', label: 'Ícone+Txt' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setEditItemViewMode(m.id)}
                    className={`min-h-[34px] rounded-xl border px-1.5 py-1 text-[11px] font-medium transition-colors ${
                      editItemViewMode === m.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Pasta Pai / Mover */}
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--text-secondary)]">
                Localização em Arquivos
              </span>
              <select
                value={editParentFolderId}
                onChange={(e) => setEditParentFolderId(e.target.value)}
                className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                <option value="">Arquivos (Raiz)</option>
                {validFolderMoveTargets.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
              {confirmingDelete ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDeleteEditTarget}
                    className="min-h-[36px] rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirmar Exclusão
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="min-h-[36px] rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir
                </button>
              )}

              <div className="flex items-center gap-2 ml-auto">
                {editTarget.kind === 'folder' && onExportFolderBackup && (
                  <button
                    type="button"
                    onClick={() => {
                      const fid = editTarget.folderId;
                      setEditTarget(null);
                      onExportFolderBackup(fid);
                    }}
                    title="Exportar esta pasta, subpastas e arquivos em um arquivo .zip de backup"
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    Backup (.zip)
                  </button>
                )}
                {editTarget.kind === 'note' && (
                  <button
                    type="button"
                    onClick={() => {
                      const nid = editTarget.noteId;
                      setEditTarget(null);
                      onOpenNoteInTab(nid);
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Abrir
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="min-h-[36px] rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating 3-Dot / Long-Press Context Action Menu */}
      {contextMenu && (() => {
        const ctxFolder =
          contextMenu.kind === 'folder'
            ? folders.find((f) => f.id === contextMenu.id)
            : undefined;
        const ctxNote =
          contextMenu.kind === 'note'
            ? notes.find((n) => n.id === contextMenu.id)
            : undefined;
        if (!ctxFolder && !ctxNote) return null;

        const menuRowCls =
          'flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors';

        return (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setContextMenu(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu(null);
              }}
            />
            <div
              style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
              className="fixed z-50 w-60 max-h-[82vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-2xl text-xs"
            >
              <div className="mb-1 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-2 py-1">
                <span className="truncate font-semibold text-[var(--text-primary)]">
                  {ctxFolder ? ctxFolder.name : ctxNote?.title}
                </span>
                <button
                  type="button"
                  onClick={() => setContextMenu(null)}
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {ctxFolder ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setSearchQuery('');
                      setCurrentFolderId(ctxFolder.id);
                    }}
                    className={menuRowCls}
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Abrir Pasta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setMoveModalState({
                        folderIds: [ctxFolder.id],
                        noteIds: [],
                        targetFolderId: ctxFolder.parentId || '',
                        label: ctxFolder.name,
                      });
                    }}
                    className={menuRowCls}
                  >
                    <FolderInput className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Mover</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setMultiSelectMode(true);
                      setSelectedFolderIds((prev) =>
                        prev.includes(ctxFolder.id) ? prev : [...prev, ctxFolder.id]
                      );
                    }}
                    className={menuRowCls}
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Selecionar vários</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setRenameTarget({
                        kind: 'folder',
                        id: ctxFolder.id,
                        name: ctxFolder.name,
                      });
                    }}
                    className={menuRowCls}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar nome</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setNewSubfolderParentId(ctxFolder.id);
                      setNewFolderName('');
                      setCreatingFolder(true);
                    }}
                    className={menuRowCls}
                  >
                    <FolderPlus className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Criar Subpasta Aqui</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      onSyncFolder(ctxFolder.id);
                    }}
                    className={menuRowCls}
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                    <span>Sincronizar Pasta</span>
                  </button>
                  {onExportFolderBackup && (
                    <button
                      type="button"
                      onClick={() => {
                        setContextMenu(null);
                        onExportFolderBackup(ctxFolder.id);
                      }}
                      className={menuRowCls}
                    >
                      <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      <span>Exportar Backup (.zip)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      openEditFolder(ctxFolder);
                    }}
                    className={menuRowCls}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Propriedades &amp; Estilo</span>
                  </button>
                  <div className="my-1 border-t border-[var(--border-hairline)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setDeleteModalState({
                        folderIds: [ctxFolder.id],
                        noteIds: [],
                        label: `a pasta "${ctxFolder.name}"`,
                      });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Excluir</span>
                  </button>
                </>
              ) : ctxNote ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      onOpenNoteInTab(ctxNote.id);
                    }}
                    className={menuRowCls}
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Abrir em Nova Aba</span>
                  </button>
                  {onOpenInSecondaryWindow && (
                    <button
                      type="button"
                      onClick={() => {
                        setContextMenu(null);
                        onOpenInSecondaryWindow(ctxNote.id);
                      }}
                      className={menuRowCls}
                    >
                      <Columns2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      <span>Abrir Lado a Lado</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setMoveModalState({
                        folderIds: [],
                        noteIds: [ctxNote.id],
                        targetFolderId: ctxNote.folderId || '',
                        label: ctxNote.title,
                      });
                    }}
                    className={menuRowCls}
                  >
                    <FolderInput className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Mover</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setMultiSelectMode(true);
                      setSelectedNoteIds((prev) =>
                        prev.includes(ctxNote.id) ? prev : [...prev, ctxNote.id]
                      );
                    }}
                    className={menuRowCls}
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    <span>Selecionar vários</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setRenameTarget({
                        kind: 'note',
                        id: ctxNote.id,
                        name: ctxNote.title,
                      });
                    }}
                    className={menuRowCls}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Editar nome</span>
                  </button>
                  {onDuplicateNote && (
                    <button
                      type="button"
                      onClick={() => {
                        setContextMenu(null);
                        onDuplicateNote(ctxNote);
                      }}
                      className={menuRowCls}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Duplicar</span>
                    </button>
                  )}
                  {onTogglePin && (
                    <button
                      type="button"
                      onClick={() => {
                        setContextMenu(null);
                        onTogglePin(ctxNote);
                      }}
                      className={menuRowCls}
                    >
                      <Pin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      <span>{ctxNote.isPinned ? 'Desafixar' : 'Fixar no Topo'}</span>
                    </button>
                  )}
                  {onToggleFavorite && (
                    <button
                      type="button"
                      onClick={() => {
                        setContextMenu(null);
                        onToggleFavorite(ctxNote);
                      }}
                      className={menuRowCls}
                    >
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      <span>{ctxNote.isFavorite ? 'Remover Favorito' : 'Favoritar'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      onSyncNote(ctxNote.id);
                    }}
                    className={menuRowCls}
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
                    <span>Sincronizar na Nuvem</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      openEditNote(ctxNote);
                    }}
                    className={menuRowCls}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span>Propriedades &amp; Estilo</span>
                  </button>
                  <div className="my-1 border-t border-[var(--border-hairline)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setContextMenu(null);
                      setDeleteModalState({
                        folderIds: [],
                        noteIds: [ctxNote.id],
                        label: `o arquivo "${ctxNote.title}"`,
                      });
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Excluir</span>
                  </button>
                </>
              ) : null}
            </div>
          </>
        );
      })()}

      {/* Quick Rename Modal */}
      {renameTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
              <div className="flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[var(--accent-primary)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  {renameTarget.kind === 'folder' ? 'Editar Nome da Pasta' : 'Editar Nome do Arquivo'}
                </h3>
              </div>
              <WindowHeaderActions
                onClose={() => setRenameTarget(null)}
                closeLabel="Cancelar renomeação"
              />
            </div>

            <input
              type="text"
              autoFocus
              value={renameTarget.name}
              onChange={(e) =>
                setRenameTarget((prev) => (prev ? { ...prev, name: e.target.value } : null))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmRenameTarget();
                if (e.key === 'Escape') setRenameTarget(null);
              }}
              className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
            />

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="min-h-[34px] rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!renameTarget.name.trim()}
                onClick={handleConfirmRenameTarget}
                className="min-h-[34px] rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 font-semibold text-white hover:opacity-95 disabled:opacity-40"
              >
                Salvar Nome
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move Destination Modal (Single or Multi-Select) */}
      {moveModalState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md max-h-[88vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-2">
                <FolderInput className="w-4 h-4 text-[var(--accent-primary)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Mover {moveModalState.label}
                </h3>
              </div>
              <WindowHeaderActions
                onClose={() => setMoveModalState(null)}
                closeLabel="Cancelar movimentação"
              />
            </div>

            <div className="space-y-2">
              <span className="block font-semibold text-[var(--text-secondary)]">
                Escolha a pasta de destino em Arquivos:
              </span>
              <div className="max-h-60 overflow-auto space-y-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2">
                <button
                  type="button"
                  onClick={() =>
                    setMoveModalState((prev) => (prev ? { ...prev, targetFolderId: '' } : null))
                  }
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors ${
                    moveModalState.targetFolderId === ''
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <AndroidFolderGraphic color="#2563eb" size="sm" scale={0.75} />
                    <span>Arquivos (Raiz)</span>
                  </span>
                  {moveModalState.targetFolderId === '' && <Check className="w-4 h-4" />}
                </button>

                {validBatchMoveTargets.map((f) => {
                  const selectedDest = moveModalState.targetFolderId === f.id;
                  const parentLabel = f.parentId ? folderNameMap[f.parentId] : '';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        setMoveModalState((prev) => (prev ? { ...prev, targetFolderId: f.id } : null))
                      }
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors ${
                        selectedDest
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <AndroidFolderGraphic
                          color={f.color || '#1d4ed8'}
                          size="sm"
                          scale={0.75}
                        />
                        <span className="truncate">
                          {parentLabel ? `${parentLabel} › ` : ''}
                          {f.name}
                        </span>
                      </span>
                      {selectedDest && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => setMoveModalState(null)}
                className="min-h-[36px] rounded-xl border border-[var(--border-hairline)] px-3.5 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmMoveModal}
                className="min-h-[36px] rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 font-semibold text-white hover:opacity-95"
              >
                Mover para Destino
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (Single or Batch) */}
      {deleteModalState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
              <div className="flex items-center gap-2 text-red-600">
                <Trash2 className="w-4 h-4" />
                <h3 className="font-display text-sm font-semibold">Confirmar Exclusão</h3>
              </div>
              <WindowHeaderActions
                onClose={() => setDeleteModalState(null)}
                closeLabel="Cancelar exclusão"
              />
            </div>

            <p className="text-[var(--text-secondary)] leading-relaxed">
              Deseja realmente excluir{' '}
              <strong className="text-[var(--text-primary)]">{deleteModalState.label}</strong>?
              {deleteModalState.folderIds.length > 0 &&
                ' Os arquivos ou subpastas dentro de pastas excluídas serão movidos ou removidos conforme a biblioteca.'}
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModalState(null)}
                className="min-h-[36px] rounded-xl border border-[var(--border-hairline)] px-3.5 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteModal}
                className="min-h-[36px] rounded-xl bg-red-600 px-4 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Home Page Configuration Modal */}
      {showHomeSettingsModal && homeSettingsMinimized && (
        <div className="fixed bottom-3 right-3 z-50 flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs shadow-lg">
          <button
            type="button"
            onClick={() => setHomeSettingsMinimized(false)}
            className="font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Restaurar Config. Página Principal
          </button>
          <button
            type="button"
            onClick={() => {
              setShowHomeSettingsModal(false);
              setHomeSettingsMinimized(false);
            }}
            className="rounded p-1 text-[var(--text-secondary)] hover:text-red-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showHomeSettingsModal && (
        <div
          className={
            homeSettingsMinimized
              ? 'hidden'
              : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
          }
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Configurações da Página Principal
                </h3>
              </div>
              <WindowHeaderActions
                onMinimize={() => setHomeSettingsMinimized(true)}
                onClose={() => {
                  setShowHomeSettingsModal(false);
                  setHomeSettingsMinimized(false);
                }}
                minimizeLabel="Ocultar janela"
                closeLabel="Fechar janela"
              />
            </div>

            {/* Tamanho dos Ícones */}
            <div className="space-y-1.5">
              <span className="block font-semibold text-[var(--text-secondary)]">
                Tamanho dos Ícones e Proporção do Layout
              </span>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Ajusta o tamanho de ícones, botões e espaçamentos em toda a interface.
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'small', label: 'Pequenos', sub: '70% do médio' },
                    { id: 'medium', label: 'Médios', sub: '100% (padrão)' },
                    { id: 'large', label: 'Grandes', sub: '120% do médio' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSetIconSize(opt.id)}
                    className={`rounded-xl border px-2.5 py-2 text-center transition-colors ${
                      effectiveIconSize === opt.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <div className="font-semibold">{opt.label}</div>
                    <div className="text-[10px] opacity-80">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Modo de Exibição Padrão */}
            <div className="space-y-1.5">
              <span className="block font-semibold text-[var(--text-secondary)]">
                Modo de Exibição Padrão em Arquivos
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'icon', label: 'Ícone' },
                    { id: 'text', label: 'Texto' },
                    { id: 'icon-text', label: 'Ícone + Texto' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      updateDisplayPrefs((prev) => ({ ...prev, globalViewMode: opt.id }))
                    }
                    className={`min-h-[36px] rounded-xl border px-2.5 py-1.5 font-semibold transition-colors ${
                      displayPrefs.globalViewMode === opt.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Ordenação Padrão */}
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--text-secondary)]">
                Ordenação Padrão da Página Principal
              </span>
              <select
                value={displayPrefs.defaultSortMode || sortMode}
                onChange={(e) => {
                  const val = e.target.value as ArquivosSortMode;
                  setSortMode(val);
                  updateDisplayPrefs((prev) => ({ ...prev, defaultSortMode: val }));
                }}
                className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                <option value="order">Ordem Manual (Arrastar)</option>
                <option value="recent">Mais Recentes</option>
                <option value="name">Nome (A–Z)</option>
                <option value="study-time">Maior Tempo de Estudo</option>
              </select>
            </label>

            {/* Visibilidade de Seções */}
            <div className="space-y-2">
              <span className="block font-semibold text-[var(--text-secondary)]">
                Seções e Exibição da Página Principal
              </span>
              {(
                [
                  {
                    key: 'showRecentPdfs',
                    label: 'Exibir "Últimos 10 PDFs Modificados"',
                    checked: displayPrefs.showRecentPdfs !== false,
                    toggle: () =>
                      updateDisplayPrefs((prev) => ({
                        ...prev,
                        showRecentPdfs: !(prev.showRecentPdfs !== false),
                      })),
                  },
                  {
                    key: 'showSyncLegend',
                    label: 'Exibir legenda de sincronização (Nuvem Azul/Amarela)',
                    checked: displayPrefs.showSyncLegend !== false,
                    toggle: () =>
                      updateDisplayPrefs((prev) => ({
                        ...prev,
                        showSyncLegend: !(prev.showSyncLegend !== false),
                      })),
                  },
                  {
                    key: 'showStudyDetails',
                    label: 'Exibir tempos de estudo acumulados em pastas e PDFs',
                    checked: showStudyDetails,
                    toggle: () => {
                      const next = !showStudyDetails;
                      setShowStudyDetails(next);
                      updateDisplayPrefs((prev) => ({ ...prev, showStudyDetails: next }));
                    },
                  },
                  {
                    key: 'compactQuickActions',
                    label: 'Botões de ação rápida compactos (somente ícones no topo)',
                    checked: Boolean(displayPrefs.compactQuickActions),
                    toggle: () =>
                      updateDisplayPrefs((prev) => ({
                        ...prev,
                        compactQuickActions: !prev.compactQuickActions,
                      })),
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 hover:border-[var(--accent-primary)]/50"
                >
                  <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={item.toggle}
                    className="h-4 w-4 accent-[var(--accent-primary)] shrink-0"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  const defaults = getDefaultArquivosDisplayPrefs();
                  updateDisplayPrefs((prev) => ({
                    ...defaults,
                    folderOverrides: prev.folderOverrides,
                    noteOverrides: prev.noteOverrides,
                  }));
                  setSortMode(defaults.defaultSortMode || 'order');
                  setShowStudyDetails(true);
                  onChangeIconSize?.('medium');
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restaurar Padrões</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowHomeSettingsModal(false);
                  setHomeSettingsMinimized(false);
                }}
                className="min-h-[36px] rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
