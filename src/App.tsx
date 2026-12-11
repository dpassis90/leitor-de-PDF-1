import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchiveRestore,
  Bookmark,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  Download,
  FileDown,
  FileText,
  FileUp,
  FolderOpen,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Link2,
  Menu,
  Mic,
  Minimize2,
  PanelTopClose,
  PanelTopOpen,
  Plus,
  Search,
  Star,
  Users,
  WifiOff,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AboutAppModal } from './components/AboutAppModal';
import { AiVoiceReaderModal } from './components/AiVoiceReaderModal';
import { AppUpdateModal } from './components/AppUpdateModal';
import { AudioRecorderBar } from './components/AudioRecorderBar';
import { AudioRecordingsTab } from './components/AudioRecordingsTab';
import { BookmarksDrawer } from './components/BookmarksDrawer';
import { ChartBuilderModal } from './components/ChartBuilderModal';
import { ClearEditsModal } from './components/ClearEditsModal';
import { CloseDocumentPromptModal } from './components/CloseDocumentPromptModal';
import { ContentGeneratorModal, type GeneratedDocResult } from './components/ContentGeneratorModal';
import { CustomizableToolbar, type WorkspaceViewMode } from './components/CustomizableToolbar';
import { EmbeddedChartCard } from './components/DiagramRenderer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExportPdfModal } from './components/ExportPdfModal';
import { FloatingAiAssistant } from './components/FloatingAiAssistant';
import { FloatingStudyTimerPill } from './components/FloatingStudyTimerPill';
import { FontManagerModal } from './components/FontManagerModal';
import { HandwritingConvertModal } from './components/HandwritingConvertModal';
import { HomeDashboard } from './components/HomeDashboard';
import { HoverTooltipLayer } from './components/HoverTooltipLayer';
import { HyperlinkPromptModal } from './components/HyperlinkPromptModal';
import { ImageEditorTab } from './components/ImageEditorTab';
import { ImportPdfPlacementModal } from './components/ImportPdfPlacementModal';
import { MobileAndPwaModal } from './components/MobileAndPwaModal';
import { PageFormatModal } from './components/PageFormatModal';
import { PdfSearchBar, type PdfSearchOptions } from './components/PdfSearchBar';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { QuickStopwatchModal, type StopwatchMode } from './components/QuickStopwatchModal';
import { RichTextLayer, extractRichFormatFromSelection } from './components/RichTextLayer';
import { RightMinimizedTabsDock } from './components/RightMinimizedTabsDock';
import { ScrollJoystick } from './components/ScrollJoystick';
import { SecondaryWindowPane } from './components/SecondaryWindowPane';
import {
  SelectionLookupPopover,
  type AttachHyperlinkPayload,
  type PdfSelectionHighlightPayload,
} from './components/SelectionLookupPopover';
import { SharedNotesTab } from './components/SharedNotesTab';
import { SidebarTree } from './components/SidebarTree';
import { SimultaneousHandwritingPad } from './components/SimultaneousHandwritingPad';
import { SnipCaptureModal, type SnipCapturePayload } from './components/SnipCaptureModal';
import { StickerPickerModal } from './components/StickerPickerModal';
import {
  StudyHubModal,
  type ActiveTimerConfig,
  type StudyHubTab,
} from './components/StudyHubModal';
import { StylusCanvas } from './components/StylusCanvas';
import {
  MinimizedWindowsDock,
  WindowHeaderActions,
  type MinimizedWindowEntry,
} from './components/WindowControlsHeader';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { useStudyStore } from './hooks/useStudyStore';
import {
  loadAiCompanionConfig,
  saveAiCompanionConfig,
  type AiCompanionConfig,
  type AiDisplayMode,
} from './lib/aiCompanion';
import { loadInstalledAppUpdate } from './lib/appUpdater';
import {
  createWorkspaceBackupZip,
  parseBackupFile,
  type CadernoBackupManifest,
} from './lib/backupManager';
import { registerCustomFont } from './lib/fontManager';
import { loadImageElement } from './lib/imageUtils';
import { getTodayIsoDate } from './lib/linkUtils';
import {
  deleteAudioRecording,
  loadAppIconSize,
  loadAutoHideEditorOnPdf,
  loadOfflineFonts,
  loadOpenTabIds,
  loadQuickAddTools,
  loadSelectedFont,
  loadSidebarWidth,
  saveAppIconSize,
  saveAudioRecording,
  saveAutoHideEditorOnPdf,
  saveOfflineFonts,
  saveOpenTabIds,
  saveQuickAddTools,
  saveSelectedFont,
  saveSidebarWidth,
  type AppIconSize,
} from './lib/offlineStorage';
import { getPageDimensions } from './lib/paperTemplates';
import { processImageFile, processPdfFile } from './lib/pdfProcessor';
import {
  createSessionId,
  loadAllEditalMeta,
  loadScreenOrientationPref,
  loadStudySchedule,
  loadStudySessions,
  playStopwatchAlertChime,
  saveAllEditalMeta,
  saveScreenOrientationPref,
  saveStudySchedule,
  saveStudySessions,
  type EditalExtendedMeta,
  type ScreenOrientationPref,
  type StudyScheduleItem,
  type StudySessionLog,
} from './lib/studyPlannerStore';
import { downloadUserGuidePdf, generateUserGuidePdfBlob } from './lib/userGuidePdf';
import {
  BUILTIN_WRITING_FONTS,
  clampPaperSpacing,
  getPaperMeta,
  PAPER_OPTIONS,
  type ActiveTool,
  type CopiedStickerPayload,
  type CopiedTextFormat,
  type CustomFontItem,
  type DiagramData,
  type EmbeddedChart,
  type EraserMode,
  type EraserTarget,
  type HighlighterStyle,
  type HighlightBox,
  type ImageEditTarget,
  type NotePage,
  type PenNibStyle,
  type QuickAddToolId,
  type Stroke,
  type StudyNote,
  type TextBoxAnnotation,
} from './types/study';

interface PageSnapshot {
  strokes: Stroke[];
  highlights: HighlightBox[];
  textBoxes: TextBoxAnnotation[];
  embeddedCharts: EmbeddedChart[];
  backgroundImage: string;
}

type HistoryEntry =
  | {
      kind: 'page';
      pageId: string;
      before: PageSnapshot;
      after: PageSnapshot;
      ts: number;
      patchKeys: string[];
    }
  | {
      kind: 'rich';
      beforeHtml: string;
      beforePlain: string;
      afterHtml: string;
      afterPlain: string;
      ts: number;
    }
  | {
      kind: 'cross-page';
      fromPageId: string;
      toPageId: string;
      fromBefore: PageSnapshot;
      fromAfter: PageSnapshot;
      toBefore: PageSnapshot;
      toAfter: PageSnapshot;
      ts: number;
    };

function AppContent() {
  const store = useStudyStore();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarVisible, setDesktopSidebarVisible] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => loadSidebarWidth());
  const [pdfToolbarVisible, setPdfToolbarVisible] = useState(true);
  const [autoHideEditorOnPdf, setAutoHideEditorOnPdf] = useState<boolean>(() =>
    loadAutoHideEditorOnPdf()
  );
  const [pdfRichEditorExpanded, setPdfRichEditorExpanded] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'pinned' | 'pdf'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeWorkspaceView, setActiveWorkspaceView] = useState<'home' | 'document'>('home');
  const [activeTool, setActiveTool] = useState<ActiveTool>('text');
  const [penColor, setPenColor] = useState('#1d4ed8');
  const [penWidth, setPenWidth] = useState(3);
  const [penNib, setPenNib] = useState<PenNibStyle>('pen');
  const [pressureSensitivity, setPressureSensitivity] = useState(70);
  const [highlightOpacity, setHighlightOpacity] = useState(0.38);
  const [highlightStyle, setHighlightStyle] = useState<HighlighterStyle>('freehand');
  const [highlightBehindText, setHighlightBehindText] = useState(true);
  const [highlightAutoFit, setHighlightAutoFit] = useState(false);
  const [eraserMode, setEraserMode] = useState<EraserMode>('stroke');
  const [eraserSize, setEraserSize] = useState(24);
  const [eraserTarget, setEraserTarget] = useState<EraserTarget>('both');
  const [palmRejection, setPalmRejection] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('normal');
  const [fullscreenBarHidden, setFullscreenBarHidden] = useState(false);
  const fullscreenHideTimerRef = useRef<number | null>(null);
  const [pageViewMode, setPageViewMode] = useState<'continuous' | 'single'>('continuous');
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [selectedText, setSelectedText] = useState('');

  const [openNoteIds, setOpenNoteIds] = useState<string[]>(() => loadOpenTabIds());
  const [secondaryNoteId, setSecondaryNoteId] = useState<string | null>(null);
  const [secondaryWindowMode, setSecondaryWindowMode] = useState<'split' | 'floating' | null>(null);

  const [showChartModal, setShowChartModal] = useState(false);
  const [showMobileModal, setShowMobileModal] = useState(false);
  const [showAppUpdateModal, setShowAppUpdateModal] = useState(false);
  const [appVersion, setAppVersion] = useState(() => loadInstalledAppUpdate().version);
  const [showVoiceReader, setShowVoiceReader] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [showStudyHub, setShowStudyHub] = useState(false);
  const [studyHubTab, setStudyHubTab] = useState<StudyHubTab>('today');
  const [showHyperlinkPrompt, setShowHyperlinkPrompt] = useState(false);
  const [hyperlinkExcerpt, setHyperlinkExcerpt] = useState('');
  const hyperlinkRangeRef = useRef<Range | null>(null);
  const [screenOrientation, setScreenOrientation] = useState<ScreenOrientationPref>(() =>
    loadScreenOrientationPref()
  );
  const [iconSize, setIconSize] = useState<AppIconSize>(() => loadAppIconSize());
  const [systemIsLandscape, setSystemIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= window.innerHeight : true
  );
  const [scheduleItems, setScheduleItems] = useState<StudyScheduleItem[]>(() => loadStudySchedule());
  const [sessionLogs, setSessionLogs] = useState<StudySessionLog[]>(() => loadStudySessions());
  const [editalMetaMap, setEditalMetaMap] = useState<Record<string, EditalExtendedMeta>>(() =>
    loadAllEditalMeta()
  );
  const [showQuickStopwatch, setShowQuickStopwatch] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerElapsedSec, setTimerElapsedSec] = useState(0);
  const [timerStartedAtMs, setTimerStartedAtMs] = useState<number | null>(null);
  const [stopwatchHasStarted, setStopwatchHasStarted] = useState(false);
  const [stopwatchMode, setStopwatchMode] = useState<StopwatchMode>('countup');
  const [stopwatchTargetMin, setStopwatchTargetMin] = useState(25);
  const [stopwatchSoundEnabled, setStopwatchSoundEnabled] = useState(true);
  const stopwatchAlertedRef = useRef(false);
  const [timerConfig, setTimerConfig] = useState<ActiveTimerConfig>({
    targetType: 'free',
    label: 'Estudo Livre',
  });
  const [showFontModal, setShowFontModal] = useState(false);
  const [showHandwritingModal, setShowHandwritingModal] = useState(false);
  const [showPageFormatModal, setShowPageFormatModal] = useState(false);
  const [showClearEditsModal, setShowClearEditsModal] = useState(false);
  const [showContentGenerator, setShowContentGenerator] = useState(false);
  const [contentGenOriginNoteId, setContentGenOriginNoteId] = useState<string | null>(null);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [minimizedWinIds, setMinimizedWinIds] = useState<string[]>([]);
  const [copiedFormat, setCopiedFormat] = useState<CopiedTextFormat | null>(null);
  const [copiedSticker, setCopiedSticker] = useState<CopiedStickerPayload | null>(null);
  const [copiedStroke, setCopiedStroke] = useState<Stroke | null>(null);
  const [copiedTextBox, setCopiedTextBox] = useState<TextBoxAnnotation | null>(null);
  const [quickAddTools, setQuickAddTools] = useState<QuickAddToolId[]>(() => loadQuickAddTools());
  const [showPdfSearch, setShowPdfSearch] = useState(false);
  const [pdfSearchMinimized, setPdfSearchMinimized] = useState(false);
  const [pdfSearchOptions, setPdfSearchOptions] = useState<PdfSearchOptions>({
    query: '',
    caseSensitive: false,
    wholeWord: false,
    scope: 'all',
    includeAnnotations: true,
  });
  const [pdfMatchIdx, setPdfMatchIdx] = useState(0);
  const [pendingPdfImport, setPendingPdfImport] = useState<{
    fileNames: string[];
    parsedNotes: Array<{
      title: string;
      fileName: string;
      pages: Awaited<ReturnType<typeof processPdfFile>>['pages'];
      combinedText: string;
    }>;
    folderId: string;
  } | null>(null);
  const [pendingBackupRestore, setPendingBackupRestore] = useState<{
    manifest: CadernoBackupManifest;
    fileName: string;
  } | null>(null);
  const [restoringBackup, setRestoringBackup] = useState(false);
  const [companionConfig, setCompanionConfig] = useState<AiCompanionConfig>(() =>
    loadAiCompanionConfig()
  );
  const [openAiCustomizerSeq, setOpenAiCustomizerSeq] = useState(0);
  const [showBookmarksDrawer, setShowBookmarksDrawer] = useState(false);
  const [highlightedBookmarkId, setHighlightedBookmarkId] = useState<string | null>(null);
  const [pendingCloseNoteId, setPendingCloseNoteId] = useState<string | null>(null);
  const [savingBeforeClose, setSavingBeforeClose] = useState(false);
  const [aiTrigger, setAiTrigger] = useState<
    | {
        seq: number;
        action?: 'open' | 'suggestions' | 'solve-activity' | 'visual-scheme' | 'summary';
      }
    | undefined
  >(undefined);

  const [customFonts, setCustomFonts] = useState<CustomFontItem[]>([]);
  const [selectedFontFamily, setSelectedFontFamily] = useState<string>(() => loadSelectedFont());
  const [croppingPageBg, setCroppingPageBg] = useState(false);
  const [imageEditorTarget, setImageEditorTarget] = useState<ImageEditTarget | null>(null);
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<
    'document' | 'recordings' | 'shared' | 'image-editor'
  >('document');
  const [importingMsg, setImportingMsg] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const [recordingTarget, setRecordingTarget] = useState<{ pageId: string; x: number; y: number } | null>(
    null
  );
  const [livePadState, setLivePadState] = useState<{
    noteId: string;
    pageId: string;
    boxId: string;
  } | null>(null);
  const [snipCapture, setSnipCapture] = useState<SnipCapturePayload | null>(null);
  const [editingPageFooter, setEditingPageFooter] = useState(false);
  const [pageJumpDraft, setPageJumpDraft] = useState('');
  const [gestureToast, setGestureToast] = useState<string | null>(null);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const imgDestRef = useRef<'inline-page' | 'new-note'>('inline-page');
  const undoMapRef = useRef<Record<string, HistoryEntry[]>>({});
  const redoMapRef = useRef<Record<string, HistoryEntry[]>>({});
  const gestureTimerRef = useRef<number | null>(null);
  const [historyTick, setHistoryTick] = useState(0);

  const activeNote = useMemo(
    () => store.notes.find((n) => n.id === store.activeNoteId) || store.notes[0],
    [store.notes, store.activeNoteId]
  );

  const activePages = useMemo(() => {
    if (!activeNote) return [];
    return store.pagesByNote[activeNote.id] || [];
  }, [activeNote, store.pagesByNote]);

  const currentPage: NotePage | undefined =
    activePages[Math.min(currentPageIdx, Math.max(0, activePages.length - 1))];

  const openNotes = useMemo(() => {
    const map = new Map(store.notes.map((n) => [n.id, n]));
    const resolved = openNoteIds.map((id) => map.get(id)).filter((n): n is StudyNote => Boolean(n));
    return resolved;
  }, [openNoteIds, store.notes]);

  const totalRecordingsCount = useMemo(
    () =>
      activePages.reduce(
        (acc, pg) => acc + (pg.textBoxes || []).filter((tb) => tb.kind === 'audio').length,
        0
      ),
    [activePages]
  );

  const totalBookmarksCount = useMemo(
    () =>
      activePages.reduce(
        (acc, pg) => acc + (pg.textBoxes || []).filter((tb) => tb.kind === 'bookmark').length,
        0
      ),
    [activePages]
  );

  const secondaryNote = useMemo(
    () => (secondaryNoteId ? store.notes.find((n) => n.id === secondaryNoteId) : undefined),
    [store.notes, secondaryNoteId]
  );

  const livePadTargetBox = useMemo(() => {
    if (!livePadState) return undefined;
    const pages = store.pagesByNote[livePadState.noteId] || [];
    const pg = pages.find((p) => p.id === livePadState.pageId);
    const box = (pg?.textBoxes || []).find((tb) => tb.id === livePadState.boxId);
    return pg && box ? { pageNumber: pg.pageNumber, box } : undefined;
  }, [livePadState, store.pagesByNote]);

  const isDarkTheme = store.prefs.theme === 'dark' || store.prefs.theme === 'midnight';
  const currentEffectivePaper =
    currentPage?.paperStyle || activeNote?.paperStyle || store.prefs.defaultPaper;
  const currentEffectiveSpacing = clampPaperSpacing(
    currentPage?.paperSpacing ?? activeNote?.paperSpacing ?? store.prefs.defaultPaperSpacing,
    currentEffectivePaper
  );

  const activeEdital = useMemo(
    () => store.editais.find((e) => e.id === store.activeEditalId) || store.editais[0],
    [store.editais, store.activeEditalId]
  );

  const editalProgress = useMemo(() => {
    const topics = activeEdital?.topics || [];
    const done = topics.filter((t) => t.completed).length;
    return { done, total: topics.length };
  }, [activeEdital]);

  const noteLinkedTopicsCount = useMemo(() => {
    if (!activeNote || !activeEdital) return 0;
    return activeEdital.topics.filter((t) => t.linkedNoteId === activeNote.id).length;
  }, [activeNote, activeEdital]);

  useEffect(() => {
    let active = true;
    void loadOfflineFonts().then((loaded) => {
      if (!active) return;
      setCustomFonts(loaded);
      [...BUILTIN_WRITING_FONTS, ...loaded].forEach((font) => {
        void registerCustomFont(font);
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const allFonts = useMemo(
    () => [...BUILTIN_WRITING_FONTS, ...customFonts],
    [customFonts]
  );

  const activeFontName = useMemo(
    () => allFonts.find((f) => f.cssFamily === selectedFontFamily)?.name || 'DM Sans',
    [allFonts, selectedFontFamily]
  );

  const handleSelectFont = (cssFamily: string) => {
    setSelectedFontFamily(cssFamily);
    saveSelectedFont(cssFamily);
  };

  const handleAddFont = (font: CustomFontItem) => {
    setCustomFonts((prev) => {
      const next = [font, ...prev.filter((f) => f.id !== font.id)];
      void saveOfflineFonts(next);
      return next;
    });
    void registerCustomFont(font);
  };

  const handleDeleteFont = (fontId: string) => {
    setCustomFonts((prev) => {
      const removed = prev.find((f) => f.id === fontId);
      const next = prev.filter((f) => f.id !== fontId);
      void saveOfflineFonts(next);
      if (removed && removed.cssFamily === selectedFontFamily) {
        handleSelectFont(BUILTIN_WRITING_FONTS[0].cssFamily);
      }
      return next;
    });
  };

  useEffect(() => {
    const validIds = new Set(store.notes.map((n) => n.id));
    setOpenNoteIds((prev) => {
      const filtered = prev.filter((id) => validIds.has(id));
      if (filtered.length !== prev.length) {
        saveOpenTabIds(filtered);
        return filtered;
      }
      return prev;
    });
  }, [store.notes]);

  useEffect(() => {
    if (secondaryNoteId) {
      void store.loadNotePagesIfNeeded(secondaryNoteId);
    }
  }, [secondaryNoteId, store]);

  useEffect(() => {
    return () => {
      if (gestureTimerRef.current) window.clearTimeout(gestureTimerRef.current);
    };
  }, []);

  const handleSelectNote = (noteId: string) => {
    setOpenNoteIds((prev) => {
      const next = prev.includes(noteId) ? prev : [...prev, noteId];
      saveOpenTabIds(next);
      return next;
    });
    store.setActiveNoteId(noteId);
    store.recordPdfAccess(noteId);
    setCurrentPageIdx(0);
    setSelectedText('');
    setCroppingPageBg(false);
    setLivePadState(null);
    setRecordingTarget(null);
    setActiveWorkspaceView('document');
    setActiveWorkspaceTab('document');
  };

  const closeTabNow = (noteId: string) => {
    setOpenNoteIds((prev) => {
      const remaining = prev.filter((id) => id !== noteId);
      saveOpenTabIds(remaining);
      if (activeNote?.id === noteId) {
        const idx = prev.indexOf(noteId);
        const fallback = remaining[Math.max(0, idx - 1)] || remaining[0];
        if (fallback) {
          store.setActiveNoteId(fallback);
          setCurrentPageIdx(0);
        } else {
          setActiveWorkspaceView('home');
        }
      }
      if (remaining.length === 0) {
        setActiveWorkspaceView('home');
      }
      return remaining;
    });
    if (secondaryNoteId === noteId) {
      setSecondaryNoteId(null);
      setSecondaryWindowMode(null);
    }
  };

  const handleCloseTab = (noteId: string) => {
    const target = store.notes.find((n) => n.id === noteId);
    if (target?.docType === 'pdf' || store.isNoteDirty(noteId)) {
      setPendingCloseNoteId(noteId);
      return;
    }
    closeTabNow(noteId);
  };

  const handleSaveAndClosePrompt = async () => {
    if (!pendingCloseNoteId) return;
    const id = pendingCloseNoteId;
    setSavingBeforeClose(true);
    try {
      await store.flushNoteSync(id);
      setPendingCloseNoteId(null);
      closeTabNow(id);
    } finally {
      setSavingBeforeClose(false);
    }
  };

  const handleDiscardAndClosePrompt = async () => {
    if (!pendingCloseNoteId) return;
    const id = pendingCloseNoteId;
    setSavingBeforeClose(true);
    try {
      await store.discardNoteChanges(id);
      setPendingCloseNoteId(null);
      closeTabNow(id);
    } finally {
      setSavingBeforeClose(false);
    }
  };

  const handleOpenInSecondaryWindow = (noteId: string) => {
    void store.loadNotePagesIfNeeded(noteId);
    setSecondaryNoteId(noteId);
    setSecondaryWindowMode((m) => m || 'split');
  };

  const showToast = useCallback((msg: string, durationMs = 2400) => {
    setGestureToast(msg);
    if (gestureTimerRef.current) window.clearTimeout(gestureTimerRef.current);
    gestureTimerRef.current = window.setTimeout(() => {
      setGestureToast(null);
    }, durationMs);
  }, []);

  const handleDownloadUserGuide = useCallback(async () => {
    try {
      await downloadUserGuidePdf();
      showToast('Manual ilustrado das ferramentas baixado em PDF!');
    } catch {
      showToast('Não foi possível gerar o PDF do manual.');
    }
  }, [showToast]);

  const handleOpenUserGuideInApp = useCallback(async () => {
    setImportingMsg('Gerando manual ilustrado para abrir em aba do aplicativo...');
    try {
      const blob = await generateUserGuidePdfBlob();
      const guideFile = new File([blob], 'Manual_Caderno_Studio.pdf', {
        type: 'application/pdf',
      });
      const result = await processPdfFile(guideFile, 80);
      const createdNote = await store.createNote({
        title: 'Manual Ilustrado — Caderno Studio',
        folderId: selectedFolderId,
        docType: 'pdf',
        paperStyle: 'blank',
        richHtml:
          '<p><strong>Manual Completo das Ferramentas:</strong> navegue pelas páginas abaixo e use a busca (Ctrl+F) para localizar qualquer ferramenta.</p>',
        plainText: result.combinedText,
        pdfFileName: result.fileName,
        pages: result.pages,
      });
      setOpenNoteIds((prev) => {
        const next = prev.includes(createdNote.id) ? prev : [...prev, createdNote.id];
        saveOpenTabIds(next);
        return next;
      });
      store.setActiveNoteId(createdNote.id);
      store.recordPdfAccess(createdNote.id);
      setCurrentPageIdx(0);
      setActiveWorkspaceView('document');
      setActiveWorkspaceTab('document');
      setActiveTool('cursor');
      showToast('Manual ilustrado aberto diretamente no aplicativo!');
    } catch {
      showToast('Não foi possível abrir o manual ilustrado na aba.');
    } finally {
      setImportingMsg(null);
    }
  }, [selectedFolderId, store, showToast]);

  // Auto-collapse upper Rich Text Editor when opening imported PDFs (configurable in Config. Páginas)
  useEffect(() => {
    if (activeNote?.docType === 'pdf' && autoHideEditorOnPdf) {
      setPdfRichEditorExpanded(false);
    } else {
      setPdfRichEditorExpanded(true);
    }
  }, [activeNote?.id, activeNote?.docType, autoHideEditorOnPdf]);

  const handleExportFullBackup = useCallback(async () => {
    showToast('Gerando backup completo (.zip) com pastas, cadernos, PDFs e áudios...');
    try {
      const { blob, fileName, stats } = await createWorkspaceBackupZip({
        folders: store.folders,
        notes: store.notes,
        pagesByNote: store.pagesByNote,
        editais: store.editais,
        prefs: store.prefs,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(
        `Backup salvo (${stats.folders} pastas, ${stats.notes} arquivos, ${stats.audioCount} áudios).`,
        3200
      );
    } catch {
      showToast('Falha ao gerar arquivo de backup.');
    }
  }, [store.folders, store.notes, store.pagesByNote, store.editais, store.prefs, showToast]);

  const handleExportFolderBackup = useCallback(
    async (folderId: string) => {
      showToast('Exportando backup da pasta selecionada (.zip)...');
      try {
        const { blob, fileName, stats } = await createWorkspaceBackupZip({
          folders: store.folders,
          notes: store.notes,
          pagesByNote: store.pagesByNote,
          editais: store.editais,
          prefs: store.prefs,
          scopeFolderId: folderId,
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast(
          `Backup da pasta salvo (${stats.folders} pasta(s), ${stats.notes} arquivo(s)).`,
          3000
        );
      } catch {
        showToast('Falha ao exportar backup da pasta.');
      }
    },
    [store.folders, store.notes, store.pagesByNote, store.editais, store.prefs, showToast]
  );

  const handleRestoreBackupFile = useCallback(
    async (file: File) => {
      try {
        const manifest = await parseBackupFile(file);
        setPendingBackupRestore({ manifest, fileName: file.name });
      } catch (err: unknown) {
        showToast(
          err instanceof Error
            ? err.message
            : 'Arquivo de backup inválido. Use um .zip ou .json exportado do Caderno Studio.',
          3600
        );
      }
    },
    [showToast]
  );

  const handleConfirmBackupRestore = useCallback(
    async (mode: 'merge' | 'replace') => {
      if (!pendingBackupRestore) return;
      setRestoringBackup(true);
      try {
        const result = await store.restoreBackupBundle(pendingBackupRestore.manifest, mode);
        if (pendingBackupRestore.manifest.scope === 'full') {
          setScheduleItems(loadStudySchedule());
          setSessionLogs(loadStudySessions());
          setEditalMetaMap(loadAllEditalMeta());
        }
        if (mode === 'replace') {
          setOpenNoteIds([]);
          saveOpenTabIds([]);
        }
        setPendingBackupRestore(null);
        showToast(
          `Backup restaurado: ${result.foldersRestored} pasta(s) e ${result.notesRestored} documento(s)!`,
          3400
        );
      } catch {
        showToast('Erro ao restaurar o arquivo de backup.');
      } finally {
        setRestoringBackup(false);
      }
    },
    [pendingBackupRestore, store, showToast]
  );

  const minimizeWindow = useCallback((id: string) => {
    setMinimizedWinIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const unminimizeWindow = useCallback((id: string) => {
    setMinimizedWinIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const openStudyHub = useCallback(
    (tab: StudyHubTab = 'today') => {
      setStudyHubTab(tab);
      unminimizeWindow('studyHub');
      setShowStudyHub(true);
    },
    [unminimizeWindow]
  );

  // Screen orientation listener & explicit override
  useEffect(() => {
    const updateMedia = () => {
      setSystemIsLandscape(window.innerWidth >= window.innerHeight);
    };
    window.addEventListener('resize', updateMedia);
    window.addEventListener('orientationchange', updateMedia);
    return () => {
      window.removeEventListener('resize', updateMedia);
      window.removeEventListener('orientationchange', updateMedia);
    };
  }, []);

  const effectiveOrientation: 'portrait' | 'landscape' =
    screenOrientation === 'system'
      ? systemIsLandscape
        ? 'landscape'
        : 'portrait'
      : screenOrientation;

  useEffect(() => {
    document.documentElement.dataset.appOrientation = effectiveOrientation;
    document.documentElement.dataset.orientationPref = screenOrientation;
  }, [effectiveOrientation, screenOrientation]);

  useEffect(() => {
    document.documentElement.dataset.iconSize = iconSize;
  }, [iconSize]);

  const handleChangeIconSize = useCallback((next: AppIconSize) => {
    setIconSize(next);
    saveAppIconSize(next);
  }, []);

  const appUiScale =
    iconSize === 'small'
      ? {
          headerPad: 'gap-2.5 px-2.5 py-1.5 sm:px-4',
          headerNavGap: 'gap-2.5 text-[11px]',
          headerBtn: 'min-h-[30px] min-w-[30px]',
          headerAction: 'min-h-[30px] px-2.5 py-1 text-[11px]',
          headerIcon: 'h-3 w-3',
          headerBrand: 'text-sm',
          tabBar: 'gap-0.5 px-2 pt-1',
          tabItem: 'gap-1 px-2 py-1 text-[11px]',
          tabIcon: 'h-3 w-3',
          tabPlusBtn: 'h-6 w-6',
        }
      : iconSize === 'large'
        ? {
            headerPad: 'gap-5 px-4 py-3 sm:px-6',
            headerNavGap: 'gap-5 text-[13px]',
            headerBtn: 'min-h-[44px] min-w-[44px]',
            headerAction: 'min-h-[44px] px-4 py-2 text-[13px]',
            headerIcon: 'h-[19px] w-[19px]',
            headerBrand: 'text-[17px]',
            tabBar: 'gap-1.5 px-4 pt-2',
            tabItem: 'gap-1.5 px-3 py-2 text-[13px]',
            tabIcon: 'h-4 w-4',
            tabPlusBtn: 'h-8 w-8',
          }
        : {
            headerPad: 'gap-4 px-3 py-2.5 sm:px-5',
            headerNavGap: 'gap-4 text-xs',
            headerBtn: 'min-h-[38px] min-w-[38px]',
            headerAction: 'min-h-[38px] px-3.5 py-1.5 text-xs',
            headerIcon: 'h-4 w-4',
            headerBrand: 'text-base',
            tabBar: 'gap-1 px-3 pt-1.5',
            tabItem: 'gap-1.5 px-2.5 py-1.5 text-xs',
            tabIcon: 'h-3.5 w-3.5',
            tabPlusBtn: 'h-7 w-7',
          };

  const handleChangeScreenOrientation = useCallback((pref: ScreenOrientationPref) => {
    setScreenOrientation(pref);
    saveScreenOrientationPref(pref);
    try {
      const ori = window.screen?.orientation as
        | (ScreenOrientation & { lock?: (mode: string) => Promise<void>; unlock?: () => void })
        | undefined;
      if (ori) {
        if (pref === 'system') {
          ori.unlock?.();
        } else if (ori.lock) {
          void ori.lock(pref).catch(() => {
            // Browser/desktop environments may restrict programmatic lock; CSS layout still adapts
          });
        }
      }
    } catch {
      // ignore unsupported orientation lock
    }
  }, []);

  // Stopwatch tick & countdown auditory alert
  const stopwatchTargetSec = Math.max(60, Math.round(stopwatchTargetMin * 60));
  const stopwatchDisplaySec =
    stopwatchMode === 'countdown'
      ? Math.max(0, stopwatchTargetSec - timerElapsedSec)
      : timerElapsedSec;

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (
      stopwatchMode === 'countdown' &&
      timerRunning &&
      timerElapsedSec >= stopwatchTargetSec &&
      !stopwatchAlertedRef.current
    ) {
      stopwatchAlertedRef.current = true;
      setTimerRunning(false);
      if (stopwatchSoundEnabled) {
        playStopwatchAlertChime();
      }
      showToast('Tempo estabelecido concluído! Salve ou ajuste o cronômetro.', 4200);
    }
  }, [
    stopwatchMode,
    timerRunning,
    timerElapsedSec,
    stopwatchTargetSec,
    stopwatchSoundEnabled,
    showToast,
  ]);

  // Auto-bind stopwatch label to active note while idle
  useEffect(() => {
    if (timerRunning || stopwatchHasStarted || timerElapsedSec > 0) return;
    if (activeNote) {
      setTimerConfig({
        targetType: 'note',
        noteId: activeNote.id,
        folderId: activeNote.folderId || undefined,
        label: activeNote.title,
      });
    } else {
      setTimerConfig({
        targetType: 'free',
        label: 'Estudo Livre',
      });
    }
  }, [activeNote, timerRunning, stopwatchHasStarted, timerElapsedSec]);

  // Fullscreen auto-hide toolbar after 5s of no toolbar interaction
  const isReadingMode = activeWorkspaceView === 'document' && viewMode === 'reading';
  const isFullscreenMode =
    activeWorkspaceView === 'document' &&
    (viewMode === 'fullscreen-visible' || viewMode === 'fullscreen-autohide');

  const bumpToolbarActivity = useCallback(() => {
    if (fullscreenHideTimerRef.current) {
      window.clearTimeout(fullscreenHideTimerRef.current);
      fullscreenHideTimerRef.current = null;
    }
    setFullscreenBarHidden(false);
    if (activeWorkspaceView === 'document' && viewMode === 'fullscreen-autohide') {
      fullscreenHideTimerRef.current = window.setTimeout(() => {
        setFullscreenBarHidden(true);
      }, 5000);
    }
  }, [activeWorkspaceView, viewMode]);

  useEffect(() => {
    if (activeWorkspaceView !== 'document' || viewMode !== 'fullscreen-autohide') {
      if (fullscreenHideTimerRef.current) {
        window.clearTimeout(fullscreenHideTimerRef.current);
        fullscreenHideTimerRef.current = null;
      }
      setFullscreenBarHidden(false);
      return;
    }
    bumpToolbarActivity();
    return () => {
      if (fullscreenHideTimerRef.current) {
        window.clearTimeout(fullscreenHideTimerRef.current);
        fullscreenHideTimerRef.current = null;
      }
    };
  }, [activeWorkspaceView, viewMode, bumpToolbarActivity]);

  const handleChangeScheduleItems = useCallback((next: StudyScheduleItem[]) => {
    setScheduleItems(next);
    saveStudySchedule(next);
  }, []);

  const handleUpdateEditalMeta = useCallback(
    (editalId: string, patch: Partial<EditalExtendedMeta>) => {
      setEditalMetaMap((prev) => {
        const current: EditalExtendedMeta = prev[editalId] || {
          editalId,
          banca: '',
          examDate: '',
          notes: '',
          linkedFolderIds: [],
          linkedNoteIds: [],
          topicMeta: {},
        };
        const nextMap = {
          ...prev,
          [editalId]: {
            ...current,
            ...patch,
          },
        };
        saveAllEditalMeta(nextMap);
        return nextMap;
      });
    },
    []
  );

  const handleOpenStopwatchModal = useCallback(() => {
    if (!timerRunning && !stopwatchHasStarted && timerElapsedSec === 0 && activeNote) {
      setTimerConfig({
        targetType: 'note',
        noteId: activeNote.id,
        folderId: activeNote.folderId || undefined,
        label: activeNote.title,
      });
    }
    unminimizeWindow('quickStopwatch');
    setShowQuickStopwatch(true);
  }, [timerRunning, stopwatchHasStarted, timerElapsedSec, activeNote, unminimizeWindow]);

  const handleStartStopwatch = useCallback(() => {
    stopwatchAlertedRef.current = false;
    setStopwatchHasStarted(true);
    setTimerStartedAtMs((prev) => prev ?? Date.now());
    setTimerRunning(true);
  }, []);

  const handleToggleTimerRun = useCallback(() => {
    setTimerRunning((wasRunning) => {
      if (!wasRunning) {
        setStopwatchHasStarted(true);
        setTimerStartedAtMs((prev) => prev ?? Date.now());
        return true;
      }
      return false;
    });
  }, []);

  const handleResetTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerElapsedSec(0);
    setTimerStartedAtMs(null);
    setStopwatchHasStarted(false);
    stopwatchAlertedRef.current = false;
  }, []);

  const handleStartTimerForTarget = useCallback(
    (cfg: ActiveTimerConfig) => {
      stopwatchAlertedRef.current = false;
      setStopwatchMode('countup');
      setTimerConfig(cfg);
      setTimerElapsedSec(0);
      setTimerStartedAtMs(Date.now());
      setStopwatchHasStarted(true);
      setTimerRunning(true);
      showToast(`Cronômetro iniciado: ${cfg.label}`);
    },
    [showToast]
  );

  const handleSaveTimerSession = useCallback(() => {
    if (timerElapsedSec <= 0) return;
    const now = Date.now();
    const effectiveNoteId = timerConfig.noteId || activeNote?.id;
    const matchedNote = effectiveNoteId
      ? store.notes.find((n) => n.id === effectiveNoteId)
      : undefined;
    const folderId = timerConfig.folderId || matchedNote?.folderId;
    const matchedFolder = folderId
      ? store.folders.find((f) => f.id === folderId)
      : undefined;
    const entry: StudySessionLog = {
      id: createSessionId(),
      dateISO: getTodayIsoDate(),
      startedAtMs: timerStartedAtMs ?? now - timerElapsedSec * 1000,
      endedAtMs: now,
      durationSec: timerElapsedSec,
      noteId: effectiveNoteId,
      noteTitle: matchedNote?.title,
      folderId,
      folderName: matchedFolder?.name,
      editalId: timerConfig.editalId,
      editalTopicId: timerConfig.editalTopicId,
      subjectLabel: timerConfig.label || matchedNote?.title || matchedFolder?.name || 'Estudo Livre',
    };
    setSessionLogs((prev) => {
      const next = [entry, ...prev].slice(0, 400);
      saveStudySessions(next);
      return next;
    });
    setTimerRunning(false);
    setTimerElapsedSec(0);
    setTimerStartedAtMs(null);
    setStopwatchHasStarted(false);
    stopwatchAlertedRef.current = false;
    showToast(`Tempo salvo: "${entry.subjectLabel}"!`);
  }, [timerElapsedSec, timerConfig, timerStartedAtMs, activeNote, store.notes, store.folders, showToast]);

  const handleToggleFormatPainter = useCallback(() => {
    if (copiedFormat?.active) {
      setCopiedFormat(null);
      showToast('Pincel de Formatação desativado e resetado.');
      return;
    }

    const richFmt = extractRichFormatFromSelection(editorRef.current);
    if (richFmt) {
      setCopiedFormat(richFmt);
      showToast('Formatação copiada! Selecione novos textos para aplicar continuamente.');
      return;
    }

    const activeEl = document.activeElement;
    if (activeEl instanceof HTMLTextAreaElement) {
      const hasSel = activeEl.selectionStart !== activeEl.selectionEnd;
      if (hasSel) {
        const cs = window.getComputedStyle(activeEl);
        const bg = cs.backgroundColor;
        const hasBg =
          Boolean(bg) &&
          bg !== 'transparent' &&
          bg !== 'rgba(0, 0, 0, 0)' &&
          bg !== 'rgb(255, 255, 255)';
        setCopiedFormat({
          active: true,
          fontFamily: cs.fontFamily || undefined,
          fontSize: cs.fontSize || undefined,
          fontWeight: parseInt(cs.fontWeight || '400', 10) >= 600 ? 'bold' : 'normal',
          fontStyle: cs.fontStyle === 'italic' ? 'italic' : 'normal',
          color: cs.color || undefined,
          backgroundColor: hasBg ? bg : undefined,
        });
        showToast('Formatação da caixa copiada! Selecione novos textos para colar continuamente.');
        return;
      }
    }

    showToast('Selecione um texto primeiro e clique no Pincel para copiar sua formatação.');
  }, [copiedFormat, showToast]);

  const handleSelectTool = useCallback(
    (tool: ActiveTool, reason?: string) => {
      setActiveTool(tool);
      if (tool === 'highlighter' && penColor === '#0f172a') {
        setPenColor('#facc15');
      }
      if (reason) {
        showToast(reason, 2200);
      }
    },
    [penColor, showToast]
  );

  const handleDuplicateNote = async (note: StudyNote) => {
    const srcPages = store.pagesByNote[note.id] || [];
    const created = await store.createNote({
      title: `${note.title} (Cópia)`,
      folderId: note.folderId,
      docType: note.docType,
      paperStyle: note.paperStyle,
      paperSpacing: note.paperSpacing,
      richHtml: note.richHtml,
      plainText: note.plainText,
      pdfFileName: note.pdfFileName,
      tags: note.tags,
      pages: srcPages.map((p) => ({
        pageNumber: p.pageNumber,
        extractedText: p.extractedText,
        backgroundImage: p.backgroundImage,
      })),
    });
    setOpenNoteIds((prev) => {
      const next = prev.includes(created.id) ? prev : [...prev, created.id];
      saveOpenTabIds(next);
      return next;
    });
    setActiveWorkspaceView('document');
    setActiveWorkspaceTab('document');
  };

  const handleOpenImageEditor = (target: ImageEditTarget) => {
    setImageEditorTarget(target);
    setActiveWorkspaceTab('image-editor');
  };

  const takePageSnapshot = (p: NotePage): PageSnapshot => ({
    strokes: p.strokes || [],
    highlights: p.highlights || [],
    textBoxes: p.textBoxes || [],
    embeddedCharts: p.embeddedCharts || [],
    backgroundImage: p.backgroundImage || '',
  });

  const updatePageWithHistory = useCallback(
    (noteId: string, pageId: string, patch: Partial<NotePage>) => {
      const target = (store.pagesByNote[noteId] || []).find((p) => p.id === pageId);
      if (target) {
        const before = takePageSnapshot(target);
        const after: PageSnapshot = {
          strokes: patch.strokes !== undefined ? patch.strokes : before.strokes,
          highlights: patch.highlights !== undefined ? patch.highlights : before.highlights,
          textBoxes: patch.textBoxes !== undefined ? patch.textBoxes : before.textBoxes,
          embeddedCharts:
            patch.embeddedCharts !== undefined ? patch.embeddedCharts : before.embeddedCharts,
          backgroundImage:
            patch.backgroundImage !== undefined ? patch.backgroundImage : before.backgroundImage,
        };
        const patchKeys = Object.keys(patch);
        const now = Date.now();
        const stack = undoMapRef.current[noteId] || [];
        const top = stack[stack.length - 1];
        const isCoalesceTextBoxes =
          patchKeys.length === 1 &&
          patchKeys[0] === 'textBoxes' &&
          before.textBoxes.length === after.textBoxes.length &&
          top?.kind === 'page' &&
          top.pageId === pageId &&
          top.patchKeys.length === 1 &&
          top.patchKeys[0] === 'textBoxes' &&
          now - top.ts < 800;

        if (isCoalesceTextBoxes && top.kind === 'page') {
          top.after = after;
          top.ts = now;
        } else {
          const entry: HistoryEntry = {
            kind: 'page',
            pageId,
            before,
            after,
            ts: now,
            patchKeys,
          };
          undoMapRef.current[noteId] = [...stack, entry].slice(-50);
        }
        redoMapRef.current[noteId] = [];
        setHistoryTick((t) => t + 1);
      }
      store.updatePage(noteId, pageId, patch);
    },
    [store]
  );

  const updateRichWithHistory = useCallback(
    (noteId: string, richHtml: string, plainText: string, coalesce = false) => {
      const target = store.notes.find((n) => n.id === noteId);
      if (target && target.richHtml !== richHtml) {
        const now = Date.now();
        const stack = undoMapRef.current[noteId] || [];
        const top = stack[stack.length - 1];
        if (coalesce && top?.kind === 'rich' && now - top.ts < 900) {
          top.afterHtml = richHtml;
          top.afterPlain = plainText;
          top.ts = now;
        } else {
          const entry: HistoryEntry = {
            kind: 'rich',
            beforeHtml: target.richHtml || '',
            beforePlain: target.plainText || '',
            afterHtml: richHtml,
            afterPlain: plainText,
            ts: now,
          };
          undoMapRef.current[noteId] = [...stack, entry].slice(-50);
        }
        redoMapRef.current[noteId] = [];
        setHistoryTick((t) => t + 1);
      }
      store.updateNote(noteId, { richHtml, plainText });
    },
    [store]
  );

  const handleSaveEditedImage = (target: ImageEditTarget, updatedDataUrl: string) => {
    if (target.source === 'page-background' && target.pageId) {
      updatePageWithHistory(target.noteId, target.pageId, { backgroundImage: updatedDataUrl });
    } else if (target.source === 'page-overlay' && target.pageId && target.overlayId) {
      const pages = store.pagesByNote[target.noteId] || [];
      const targetPage = pages.find((p) => p.id === target.pageId);
      if (targetPage) {
        updatePageWithHistory(target.noteId, target.pageId, {
          textBoxes: (targetPage.textBoxes || []).map((tb) =>
            tb.id === target.overlayId ? { ...tb, imageData: updatedDataUrl } : tb
          ),
        });
      }
    } else if (target.source === 'rich-html' && typeof target.richImageIdx === 'number') {
      const targetNote = store.notes.find((n) => n.id === target.noteId);
      if (targetNote) {
        const temp = document.createElement('div');
        temp.innerHTML = targetNote.richHtml || '';
        const imgs = temp.querySelectorAll('img');
        const img = imgs[target.richImageIdx];
        if (img) {
          img.setAttribute('src', updatedDataUrl);
          const nextHtml = temp.innerHTML;
          const nextPlain = temp.innerText || targetNote.plainText || '';
          if (editorRef.current && activeNote?.id === targetNote.id) {
            editorRef.current.innerHTML = nextHtml;
          }
          updateRichWithHistory(targetNote.id, nextHtml, nextPlain);
        }
      }
    }
    setImageEditorTarget(null);
    setActiveWorkspaceTab('document');
  };

  const handleExecRichCommand = (cmd: string, value?: string) => {
    setActiveTool('text');
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    if (editorRef.current && activeNote) {
      updateRichWithHistory(
        activeNote.id,
        editorRef.current.innerHTML,
        editorRef.current.innerText || ''
      );
    }
  };

  const handleInsertTable = () => {
    setActiveTool('text');
    editorRef.current?.focus();
    const tableHtml = `
      <table>
        <thead>
          <tr><th>Conceito</th><th>Definição</th><th>Exemplo</th></tr>
        </thead>
        <tbody>
          <tr><td>Item 1</td><td>Descrição...</td><td>Aplicação...</td></tr>
          <tr><td>Item 2</td><td>Descrição...</td><td>Aplicação...</td></tr>
        </tbody>
      </table><p></p>
    `;
    document.execCommand('insertHTML', false, tableHtml);
    if (editorRef.current && activeNote) {
      updateRichWithHistory(
        activeNote.id,
        editorRef.current.innerHTML,
        editorRef.current.innerText || ''
      );
    }
  };

  const handleConfirmPdfPlacement = useCallback(
    async (mode: 'new-tab' | 'before' | 'after') => {
      if (!pendingPdfImport) return;
      const { parsedNotes, folderId } = pendingPdfImport;
      setPendingPdfImport(null);

      try {
        if (mode === 'new-tab' || !activeNote) {
          let lastCreatedId: string | null = null;
          for (const item of parsedNotes) {
            const createdNote = await store.createNote({
              title: item.title,
              folderId,
              docType: 'pdf',
              paperStyle: 'blank',
              richHtml: `<p><strong>PDF importado:</strong> ${item.fileName} (${item.pages.length} páginas). Anote com a caneta stylus diretamente sobre cada página abaixo ou use o Assistente de IA flutuante.</p>`,
              plainText: item.combinedText,
              pdfFileName: item.fileName,
              pages: item.pages,
            });
            lastCreatedId = createdNote.id;
            setOpenNoteIds((prev) => {
              const next = prev.includes(createdNote.id) ? prev : [...prev, createdNote.id];
              saveOpenTabIds(next);
              return next;
            });
            store.recordPdfAccess(createdNote.id);
          }
          if (lastCreatedId) {
            store.setActiveNoteId(lastCreatedId);
          }
          setCurrentPageIdx(0);
          setActiveTool('pen');
          setActiveWorkspaceView('document');
          setActiveWorkspaceTab('document');
          showToast('PDF aberto em nova aba!');
          return;
        }

        const existingCount = activePages.length;
        const combinedPages = parsedNotes.flatMap((n) => n.pages);
        await store.insertPdfPagesIntoNote(activeNote.id, combinedPages, mode);
        store.recordPdfAccess(activeNote.id);
        setCurrentPageIdx(mode === 'before' ? 0 : existingCount);
        setActiveWorkspaceView('document');
        setActiveWorkspaceTab('document');
        showToast(
          mode === 'before'
            ? `${combinedPages.length} página(s) inserida(s) no início de "${activeNote.title}".`
            : `${combinedPages.length} página(s) anexada(s) após "${activeNote.title}".`
        );
      } catch (err: unknown) {
        setImportError(
          err instanceof Error ? err.message : 'Não foi possível inserir o PDF selecionado.'
        );
      }
    },
    [pendingPdfImport, activeNote, activePages.length, store, showToast]
  );

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setImportError(null);
    setImportingMsg(
      files.length > 1
        ? `Processando ${files.length} arquivos para abrir...`
        : `Processando PDF "${files[0].name}"...`
    );

    try {
      const parsedPdfs: Array<{
        title: string;
        fileName: string;
        pages: Awaited<ReturnType<typeof processPdfFile>>['pages'];
        combinedText: string;
      }> = [];
      let openedTextCount = 0;

      for (const file of files) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.txt') || lower.endsWith('.md')) {
          const text = await file.text();
          const createdNote = await store.createNote({
            title: file.name.replace(/\.[^.]+$/, ''),
            folderId: selectedFolderId,
            docType: 'note',
            richHtml: `<p>${text.replace(/\n/g, '</p><p>')}</p>`,
            plainText: text,
            pages: [{ pageNumber: 1, extractedText: text, backgroundImage: '' }],
          });
          setOpenNoteIds((prev) => {
            const next = prev.includes(createdNote.id) ? prev : [...prev, createdNote.id];
            saveOpenTabIds(next);
            return next;
          });
          setCurrentPageIdx(0);
          openedTextCount += 1;
        } else {
          const result = await processPdfFile(file, 80);
          parsedPdfs.push({
            title: result.title,
            fileName: result.fileName,
            pages: result.pages,
            combinedText: result.combinedText,
          });
        }
      }

      if (parsedPdfs.length > 0) {
        if (activeWorkspaceView === 'document' && activeNote) {
          setPendingPdfImport({
            fileNames: parsedPdfs.map((p) => p.fileName),
            parsedNotes: parsedPdfs,
            folderId: selectedFolderId,
          });
          return;
        }

        for (const item of parsedPdfs) {
          const createdNote = await store.createNote({
            title: item.title,
            folderId: selectedFolderId,
            docType: 'pdf',
            paperStyle: 'blank',
            richHtml: `<p><strong>PDF importado:</strong> ${item.fileName} (${item.pages.length} páginas). Anote com a caneta stylus diretamente sobre cada página abaixo ou use o Assistente de IA flutuante.</p>`,
            plainText: item.combinedText,
            pdfFileName: item.fileName,
            pages: item.pages,
          });
          setOpenNoteIds((prev) => {
            const next = prev.includes(createdNote.id) ? prev : [...prev, createdNote.id];
            saveOpenTabIds(next);
            return next;
          });
          store.recordPdfAccess(createdNote.id);
          setCurrentPageIdx(0);
          setActiveTool('pen');
        }
      }

      if (parsedPdfs.length > 0 || openedTextCount > 0) {
        setActiveWorkspaceView('document');
        setActiveWorkspaceTab('document');
      }
    } catch (err: unknown) {
      setImportError(
        err instanceof Error ? err.message : 'Não foi possível ler o arquivo selecionado.'
      );
    } finally {
      setImportingMsg(null);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    setImportingMsg(`Importando imagem "${file.name}"...`);

    try {
      const processed = await processImageFile(file);
      if (imgDestRef.current === 'inline-page' && activeNote) {
        if (activeTool === 'text' && editorRef.current) {
          editorRef.current.focus();
          document.execCommand(
            'insertHTML',
            false,
            `<img src="${processed.dataUrl}" alt="${processed.title}" /><p></p>`
          );
          updateRichWithHistory(
            activeNote.id,
            editorRef.current.innerHTML,
            editorRef.current.innerText || ''
          );
        } else if (currentPage) {
          const imgDims = await loadImageElement(processed.dataUrl);
          const initW = Math.min(340, Math.max(180, Math.round(imgDims.naturalWidth * 0.45)));
          const initH = Math.max(90, Math.round((initW * imgDims.naturalHeight) / Math.max(1, imgDims.naturalWidth)));
          const overlayImg: TextBoxAnnotation = {
            id: `img_${Date.now().toString(36)}`,
            kind: 'image',
            x: 64,
            y: 84,
            width: initW,
            height: initH,
            imageData: processed.dataUrl,
            label: processed.title,
            text: '',
            color: '#0f172a',
            bgColor: 'transparent',
          };
          updatePageWithHistory(activeNote.id, currentPage.id, {
            textBoxes: [...(currentPage.textBoxes || []), overlayImg],
          });
          setActiveTool('cursor');
        }
      } else {
        const createdImgNote = await store.createNote({
          title: processed.title,
          folderId: selectedFolderId,
          docType: 'image',
          paperStyle: 'blank',
          richHtml: `<p>Imagem importada para anotações com caneta stylus: <strong>${processed.title}</strong>.</p>`,
          plainText: processed.title,
          pages: [{ pageNumber: 1, extractedText: processed.title, backgroundImage: processed.dataUrl }],
          tags: ['Imagem'],
        });
        setOpenNoteIds((prev) => {
          const next = prev.includes(createdImgNote.id) ? prev : [...prev, createdImgNote.id];
          saveOpenTabIds(next);
          return next;
        });
        setActiveWorkspaceView('document');
        setActiveWorkspaceTab('document');
        setCurrentPageIdx(0);
        setActiveTool('pen');
      }
    } catch (err: unknown) {
      setImportError(
        err instanceof Error ? err.message : 'Falha ao importar a imagem.'
      );
    } finally {
      setImportingMsg(null);
    }
  };

  const handleCyclePaper = () => {
    if (!activeNote) return;
    const idx = PAPER_OPTIONS.findIndex((p) => p.id === currentEffectivePaper);
    const next = PAPER_OPTIONS[(idx + 1) % PAPER_OPTIONS.length];
    void store.applyPageFormat({
      noteId: activeNote.id,
      pageId: currentPage?.id,
      scope: 'all',
      paperStyle: next.id,
      paperSpacing: next.defaultSpacing,
    });
  };

  const handleUndo = useCallback(() => {
    if (!activeNote) return;
    const stack = undoMapRef.current[activeNote.id] || [];
    if (stack.length === 0) return;
    const entry = stack[stack.length - 1];
    undoMapRef.current[activeNote.id] = stack.slice(0, -1);
    redoMapRef.current[activeNote.id] = [
      ...(redoMapRef.current[activeNote.id] || []),
      entry,
    ].slice(-50);

    if (entry.kind === 'page') {
      store.updatePage(activeNote.id, entry.pageId, entry.before);
      const targetIdx = activePages.findIndex((p) => p.id === entry.pageId);
      if (targetIdx >= 0 && targetIdx !== currentPageIdx) {
        setCurrentPageIdx(targetIdx);
      }
    } else if (entry.kind === 'cross-page') {
      store.updatePage(activeNote.id, entry.fromPageId, entry.fromBefore);
      store.updatePage(activeNote.id, entry.toPageId, entry.toBefore);
    } else {
      store.updateNote(activeNote.id, {
        richHtml: entry.beforeHtml,
        plainText: entry.beforePlain,
      });
    }
    setHistoryTick((t) => t + 1);
  }, [activeNote, activePages, currentPageIdx, store]);

  const handleRedo = useCallback(() => {
    if (!activeNote) return;
    const redoStack = redoMapRef.current[activeNote.id] || [];
    if (redoStack.length === 0) return;
    const entry = redoStack[redoStack.length - 1];
    redoMapRef.current[activeNote.id] = redoStack.slice(0, -1);
    undoMapRef.current[activeNote.id] = [
      ...(undoMapRef.current[activeNote.id] || []),
      entry,
    ].slice(-50);

    if (entry.kind === 'page') {
      store.updatePage(activeNote.id, entry.pageId, entry.after);
      const targetIdx = activePages.findIndex((p) => p.id === entry.pageId);
      if (targetIdx >= 0 && targetIdx !== currentPageIdx) {
        setCurrentPageIdx(targetIdx);
      }
    } else if (entry.kind === 'cross-page') {
      store.updatePage(activeNote.id, entry.fromPageId, entry.fromAfter);
      store.updatePage(activeNote.id, entry.toPageId, entry.toAfter);
    } else {
      store.updateNote(activeNote.id, {
        richHtml: entry.afterHtml,
        plainText: entry.afterPlain,
      });
    }
    setHistoryTick((t) => t + 1);
  }, [activeNote, activePages, currentPageIdx, store]);

  const jumpToPage = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(Math.max(0, activePages.length - 1), idx));
      setCurrentPageIdx(clamped);
      if (pageViewMode === 'continuous' && activePages[clamped]) {
        const el = document.querySelector<HTMLElement>(
          `[data-stylus-page-id="${activePages[clamped].id}"]`
        );
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [activePages, pageViewMode]
  );

  const handleNavigatePage = useCallback(
    (direction: 'prev' | 'next') => {
      jumpToPage(direction === 'prev' ? currentPageIdx - 1 : currentPageIdx + 1);
    },
    [currentPageIdx, jumpToPage]
  );

  const pdfSearchMatches = useMemo(() => {
    const q = pdfSearchOptions.query.trim();
    if (!showPdfSearch || !q || activePages.length === 0) return [];
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = pdfSearchOptions.wholeWord
      ? new RegExp(`\\b${escaped}\\b`, pdfSearchOptions.caseSensitive ? '' : 'i')
      : null;
    const cmpQ = pdfSearchOptions.caseSensitive ? q : q.toLowerCase();
    const matchesText = (txt: string) => {
      if (!txt) return false;
      if (regex) return regex.test(txt);
      return (pdfSearchOptions.caseSensitive ? txt : txt.toLowerCase()).includes(cmpQ);
    };

    const pagesToScan =
      pdfSearchOptions.scope === 'current-page' && currentPage ? [currentPage] : activePages;
    const out: Array<{ pageId: string; pageNumber: number; spanIdx: number | null }> = [];
    for (const pg of pagesToScan) {
      let pageHadSpan = false;
      if (pg.pdfTextItems && pg.pdfTextItems.length > 0) {
        pg.pdfTextItems.forEach((span, spanIdx) => {
          if (matchesText(span.s)) {
            out.push({ pageId: pg.id, pageNumber: pg.pageNumber, spanIdx });
            pageHadSpan = true;
          }
        });
      } else if (matchesText(pg.extractedText || '')) {
        out.push({ pageId: pg.id, pageNumber: pg.pageNumber, spanIdx: null });
        pageHadSpan = true;
      }
      if (
        pdfSearchOptions.includeAnnotations &&
        !pageHadSpan &&
        (pg.textBoxes || []).some(
          (tb) => matchesText(tb.text || '') || matchesText(tb.label || '')
        )
      ) {
        out.push({ pageId: pg.id, pageNumber: pg.pageNumber, spanIdx: null });
      }
    }
    return out;
  }, [showPdfSearch, pdfSearchOptions, activePages, currentPage]);

  const activePdfMatch = pdfSearchMatches[pdfMatchIdx] || null;

  const focusPdfMatchAt = useCallback(
    (idx: number, matchesList = pdfSearchMatches) => {
      if (matchesList.length === 0) return;
      const wrapped = ((idx % matchesList.length) + matchesList.length) % matchesList.length;
      setPdfMatchIdx(wrapped);
      const target = matchesList[wrapped];
      const pIdx = activePages.findIndex((p) => p.id === target.pageId);
      if (pIdx >= 0) {
        jumpToPage(pIdx);
      }
    },
    [pdfSearchMatches, activePages, jumpToPage]
  );

  useEffect(() => {
    const container = mainScrollRef.current;
    if (!container || pageViewMode !== 'continuous' || activePages.length <= 1) return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const cRect = container.getBoundingClientRect();
        const midY = cRect.top + cRect.height * 0.42;
        let bestIdx = 0;
        let bestDist = Infinity;
        activePages.forEach((p, idx) => {
          const el = container.querySelector<HTMLElement>(`[data-stylus-page-id="${p.id}"]`);
          if (!el) return;
          const r = el.getBoundingClientRect();
          const dist = Math.abs((r.top + r.bottom) / 2 - midY);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = idx;
          }
        });
        setCurrentPageIdx((prev) => (prev !== bestIdx ? bestIdx : prev));
      });
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pageViewMode, activePages]);

  const handleMoveAnnotationToPage = useCallback(
    (fromPageId: string, toPageId: string, itemId: string, newX: number, newY: number) => {
      if (!activeNote || fromPageId === toPageId) return;
      const fromPage = activePages.find((p) => p.id === fromPageId);
      const toPage = activePages.find((p) => p.id === toPageId);
      if (!fromPage || !toPage) return;
      const item = (fromPage.textBoxes || []).find((tb) => tb.id === itemId);
      if (!item) return;

      const fromBefore = takePageSnapshot(fromPage);
      const toBefore = takePageSnapshot(toPage);
      const nextFromBoxes = (fromPage.textBoxes || []).filter((tb) => tb.id !== itemId);
      const movedItem: TextBoxAnnotation = {
        ...item,
        x: Math.round(newX * 10) / 10,
        y: Math.round(newY * 10) / 10,
      };
      const nextToBoxes = [...(toPage.textBoxes || []).filter((tb) => tb.id !== itemId), movedItem];

      const fromAfter: PageSnapshot = { ...fromBefore, textBoxes: nextFromBoxes };
      const toAfter: PageSnapshot = { ...toBefore, textBoxes: nextToBoxes };

      const entry: HistoryEntry = {
        kind: 'cross-page',
        fromPageId,
        toPageId,
        fromBefore,
        fromAfter,
        toBefore,
        toAfter,
        ts: Date.now(),
      };
      undoMapRef.current[activeNote.id] = [
        ...(undoMapRef.current[activeNote.id] || []),
        entry,
      ].slice(-50);
      redoMapRef.current[activeNote.id] = [];
      setHistoryTick((t) => t + 1);

      store.updatePage(activeNote.id, fromPageId, { textBoxes: nextFromBoxes });
      store.updatePage(activeNote.id, toPageId, { textBoxes: nextToBoxes });
    },
    [activeNote, activePages, store]
  );

  const handleMoveAnnotationStep = useCallback(
    (fromPageId: string, direction: 'prev' | 'next', itemId: string) => {
      const fromIdx = activePages.findIndex((p) => p.id === fromPageId);
      if (fromIdx < 0) return;
      const toIdx = direction === 'prev' ? fromIdx - 1 : fromIdx + 1;
      const fromPage = activePages[fromIdx];
      const toPage = activePages[toIdx];
      if (!fromPage || !toPage) return;
      const item = (fromPage.textBoxes || []).find((tb) => tb.id === itemId);
      if (!item) return;

      const destY = direction === 'next' ? 42 : 840;
      handleMoveAnnotationToPage(fromPageId, toPage.id, itemId, item.x, destY);
      jumpToPage(toIdx);
    },
    [activePages, handleMoveAnnotationToPage, jumpToPage]
  );

  const canUndo = useMemo(() => {
    void historyTick;
    return activeNote ? (undoMapRef.current[activeNote.id]?.length || 0) > 0 : false;
  }, [activeNote, historyTick]);

  const canRedo = useMemo(() => {
    void historyTick;
    return activeNote ? (redoMapRef.current[activeNote.id]?.length || 0) > 0 : false;
  }, [activeNote, historyTick]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeWorkspaceView !== 'document' || activeWorkspaceTab !== 'document') return;
      if (
        showChartModal ||
        showMobileModal ||
        showAppUpdateModal ||
        showVoiceReader ||
        showExportModal ||
        showPrintPreview ||
        showQuickStopwatch ||
        showStudyHub ||
        showHyperlinkPrompt ||
        showFontModal ||
        showHandwritingModal ||
        showPageFormatModal ||
        showContentGenerator ||
        showStickerPicker ||
        showAboutModal ||
        Boolean(pendingCloseNoteId) ||
        Boolean(pendingPdfImport) ||
        Boolean(pendingBackupRestore)
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTextTarget =
        Boolean(target) &&
        (target!.tagName === 'INPUT' ||
          target!.tagName === 'TEXTAREA' ||
          target!.tagName === 'SELECT' ||
          target!.isContentEditable);

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'f') {
        e.preventDefault();
        setShowPdfSearch(true);
        setPdfSearchMinimized(false);
        return;
      }

      if (isTextTarget) return;

      if (mod) {
        if (key === 'z' && !e.shiftKey) {
          if (canUndo) {
            e.preventDefault();
            handleUndo();
          }
        } else if ((key === 'z' && e.shiftKey) || key === 'y') {
          if (canRedo) {
            e.preventDefault();
            handleRedo();
          }
        }
        return;
      }

      if (showPdfSearch && !pdfSearchMinimized) return;

      if (key === 'arrowleft' || key === 'pageup') {
        e.preventDefault();
        handleNavigatePage('prev');
      } else if (key === 'arrowright' || key === 'pagedown') {
        e.preventDefault();
        handleNavigatePage('next');
      } else if (key === 'p' || key === 'c') {
        handleSelectTool('pen', 'Caneta ativada (atalho)');
      } else if (key === 'm') {
        handleSelectTool('highlighter', 'Marca-texto ativado (atalho)');
      } else if (key === 'b') {
        handleSelectTool('eraser', 'Borracha ativada (atalho)');
      } else if (key === 'v' || key === 's') {
        handleSelectTool('cursor', 'Selecionar / Rolar ativado (atalho)');
      } else if (key === 't') {
        handleSelectTool('text', 'Modo Texto ativado (atalho)');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeWorkspaceView,
    activeWorkspaceTab,
    showChartModal,
    showMobileModal,
    showAppUpdateModal,
    showVoiceReader,
    showExportModal,
    showPrintPreview,
    showQuickStopwatch,
    showStudyHub,
    showHyperlinkPrompt,
    showFontModal,
    showHandwritingModal,
    showPageFormatModal,
    showContentGenerator,
    showStickerPicker,
    showAboutModal,
    pendingCloseNoteId,
    pendingPdfImport,
    pendingBackupRestore,
    showPdfSearch,
    pdfSearchMinimized,
    canUndo,
    canRedo,
    handleUndo,
    handleRedo,
    handleNavigatePage,
    handleSelectTool,
  ]);

  const handleAddPageTextAnnotation = (variant: 'postit' | 'free-text' | 'text-box') => {
    if (!activeNote || !currentPage) return;
    const count = (currentPage.textBoxes || []).length;
    const offset = (count % 5) * 26;
    const item: TextBoxAnnotation = {
      id: `tb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'text',
      variant,
      minimized: false,
      iconSize: 30,
      fontFamily: selectedFontFamily,
      fontSize: variant === 'free-text' ? 18 : 14,
      x: 84 + offset,
      y: 110 + offset,
      width: variant === 'free-text' ? 300 : 250,
      text: variant === 'postit' ? '' : 'Digite ou edite seu texto...',
      color: '#0f172a',
      bgColor:
        variant === 'postit'
          ? '#fef08a'
          : variant === 'free-text'
            ? 'transparent'
            : 'rgba(255, 255, 255, 0.94)',
    };
    updatePageWithHistory(activeNote.id, currentPage.id, {
      textBoxes: [...(currentPage.textBoxes || []), item],
    });
    setActiveTool('cursor');
  };

  const handleStartLiveHandwriting = (pageId?: string, x = 76, y = 118) => {
    if (!activeNote) return;
    const targetPage =
      (pageId ? activePages.find((p) => p.id === pageId) : currentPage) || activePages[0];
    if (!targetPage) return;
    const boxId = `hw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const box: TextBoxAnnotation = {
      id: boxId,
      kind: 'text',
      variant: 'text-box',
      fontFamily: selectedFontFamily,
      fontSize: 15,
      textAlign: 'left',
      x,
      y,
      width: 310,
      height: 68,
      text: '',
      color: '#0f172a',
      bgColor: 'rgba(255, 255, 255, 0.95)',
    };
    updatePageWithHistory(activeNote.id, targetPage.id, {
      textBoxes: [...(targetPage.textBoxes || []), box],
    });
    setLivePadState({ noteId: activeNote.id, pageId: targetPage.id, boxId });
    setActiveTool('cursor');
  };

  const handleRequestPlaceAudio = (pageId?: string, x = 64, y = 104) => {
    if (!activeNote) return;
    const targetPage =
      (pageId ? activePages.find((p) => p.id === pageId) : currentPage) || activePages[0];
    if (!targetPage) return;
    setRecordingTarget({ pageId: targetPage.id, x, y });
  };

  const handleRunQuickAdd = useCallback(
    (tool: QuickAddToolId, pageId: string, x: number, y: number) => {
      if (!activeNote) return;
      const targetPage = activePages.find((p) => p.id === pageId) || currentPage;
      if (!targetPage) return;

      if (tool === 'postit' || tool === 'text-box' || tool === 'free-text') {
        const item: TextBoxAnnotation = {
          id: `tb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          kind: 'text',
          variant: tool,
          minimized: false,
          iconSize: 30,
          fontFamily: selectedFontFamily,
          fontSize: tool === 'free-text' ? 18 : 14,
          x: Math.max(12, Math.round(x)),
          y: Math.max(12, Math.round(y)),
          width: tool === 'free-text' ? 300 : 240,
          text: tool === 'postit' ? '' : 'Digite ou edite seu texto...',
          color: '#0f172a',
          bgColor:
            tool === 'postit'
              ? '#fef08a'
              : tool === 'free-text'
                ? 'transparent'
                : 'rgba(255, 255, 255, 0.94)',
        };
        updatePageWithHistory(activeNote.id, targetPage.id, {
          textBoxes: [...(targetPage.textBoxes || []), item],
        });
        setActiveTool('cursor');
        return;
      }

      if (tool === 'bookmark') {
        const count =
          activePages.reduce(
            (sum, pg) => sum + (pg.textBoxes || []).filter((tb) => tb.kind === 'bookmark').length,
            0
          ) + 1;
        const bm: TextBoxAnnotation = {
          id: `bm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          kind: 'bookmark',
          x: Math.max(8, Math.round(x)),
          y: Math.max(8, Math.round(y)),
          iconSize: 24,
          bookmarkShape: 'ribbon',
          opacity: 0.9,
          text: '',
          label: `Marcador ${count} (Pág. ${targetPage.pageNumber})`,
          color: '#dc2626',
          bgColor: 'transparent',
          createdAtMs: Date.now(),
        };
        updatePageWithHistory(activeNote.id, targetPage.id, {
          textBoxes: [...(targetPage.textBoxes || []), bm],
        });
        setActiveTool('cursor');
        showToast('Marcador adicionado no ponto clicado!');
        return;
      }

      if (tool === 'audio') {
        handleRequestPlaceAudio(targetPage.id, x, y);
        return;
      }
      if (tool === 'handwriting-live') {
        handleStartLiveHandwriting(targetPage.id, x, y);
        return;
      }
      if (tool === 'sticker') {
        unminimizeWindow('stickerPicker');
        setShowStickerPicker(true);
        return;
      }
      if (tool === 'image') {
        imgDestRef.current = 'inline-page';
        imgInputRef.current?.click();
        return;
      }
      if (tool === 'shape-rect' || tool === 'shape-arrow' || tool === 'snip') {
        handleSelectTool(tool);
      }
    },
    [
      activeNote,
      activePages,
      currentPage,
      selectedFontFamily,
      updatePageWithHistory,
      showToast,
      unminimizeWindow,
      handleSelectTool,
    ]
  );

  const handleHighlightPdfSelection = useCallback(
    (payload: PdfSelectionHighlightPayload) => {
      if (!activeNote) return;
      const targetPage = activePages.find((p) => p.id === payload.pageId);
      if (!targetPage || payload.rects.length === 0) return;

      const dims = getPageDimensions(
        targetPage.pageSize || activeNote.pageSize,
        targetPage.pageOrientation || activeNote.pageOrientation,
        targetPage.customWidth,
        targetPage.customHeight
      );

      const createdStrokes: Stroke[] = payload.rects.map((rect, idx) => {
        const x1 = Math.max(0, rect.left * dims.width);
        const x2 = Math.min(dims.width, (rect.left + rect.width) * dims.width);
        const midY = Math.max(4, Math.min(dims.height - 4, (rect.top + rect.height * 0.5) * dims.height));
        const bottomY = Math.max(4, Math.min(dims.height - 2, (rect.top + rect.height * 0.92) * dims.height));

        if (payload.action === 'highlight') {
          const hlColor = penColor === '#0f172a' ? '#facc15' : penColor;
          return {
            id: `pdf_hl_${Date.now().toString(36)}_${idx}`,
            tool: 'highlighter',
            highlightStyle: 'vector',
            behindText: true,
            color: hlColor,
            width: Math.max(10, Math.round(rect.height * dims.height * 0.92)),
            opacity: highlightOpacity,
            points: [
              { x: x1, y: midY, p: 0.7 },
              { x: x2, y: midY, p: 0.7 },
            ],
          };
        }

        const yCoord = payload.action === 'underline' ? bottomY : midY;
        const lineColor =
          payload.action === 'strike' && penColor === '#facc15' ? '#dc2626' : penColor;
        return {
          id: `pdf_ln_${Date.now().toString(36)}_${idx}`,
          tool: 'pen',
          penNib: 'pen',
          color: lineColor,
          width: 2,
          opacity: 0.95,
          points: [
            { x: x1, y: yCoord, p: 0.75 },
            { x: x2, y: yCoord, p: 0.75 },
          ],
        };
      });

      updatePageWithHistory(activeNote.id, targetPage.id, {
        strokes: [...(targetPage.strokes || []), ...createdStrokes],
      });
      window.getSelection()?.removeAllRanges();
    },
    [activeNote, activePages, penColor, highlightOpacity, updatePageWithHistory]
  );

  const handleSaveAudioPin = async (payload: {
    blob: Blob;
    mimeType: string;
    durationSec: number;
    label: string;
  }) => {
    if (!activeNote || !recordingTarget) return;
    const targetPage = activePages.find((p) => p.id === recordingTarget.pageId);
    if (!targetPage) return;

    const audioId = `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    await saveAudioRecording(audioId, payload.blob);

    const pinBox: TextBoxAnnotation = {
      id: `audbox_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`,
      kind: 'audio',
      x: recordingTarget.x,
      y: recordingTarget.y,
      iconSize: 32,
      text: '',
      color: '#1d4ed8',
      bgColor: 'transparent',
      audioId,
      durationSec: payload.durationSec,
      audioMimeType: payload.mimeType,
      label: payload.label,
      createdAtMs: Date.now(),
    };

    updatePageWithHistory(activeNote.id, targetPage.id, {
      textBoxes: [...(targetPage.textBoxes || []), pinBox],
    });
    setRecordingTarget(null);
    setActiveTool('cursor');
  };

  const handleDeleteAudioBox = (pageId: string, boxId: string, audioId?: string) => {
    if (!activeNote) return;
    const targetPage = activePages.find((p) => p.id === pageId);
    if (!targetPage) return;
    updatePageWithHistory(activeNote.id, pageId, {
      textBoxes: (targetPage.textBoxes || []).filter((tb) => tb.id !== boxId),
    });
    if (audioId) {
      void deleteAudioRecording(audioId);
    }
  };

  const handleInsertChart = (chart: EmbeddedChart) => {
    if (!activeNote || !currentPage) return;
    updatePageWithHistory(activeNote.id, currentPage.id, {
      embeddedCharts: [...(currentPage.embeddedCharts || []), chart].slice(0, 30),
    });
  };

  const handleInsertTextFromAi = (text: string) => {
    if (!activeNote) return;
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    const addition = `<blockquote>${escaped}</blockquote><p></p>`;
    const nextHtml = `${activeNote.richHtml || ''}${addition}`;
    const nextPlain = `${activeNote.plainText || ''}\n\n${text}`.trim();
    updateRichWithHistory(activeNote.id, nextHtml, nextPlain);
  };

  const handleInsertDiagramFromAi = (diagram: DiagramData) => {
    if (!activeNote) return;
    const lines = diagram.nodes
      .map((n) => `${'  '.repeat(Math.min(3, n.level || 0))}• ${n.label}${n.detail ? `: ${n.detail}` : ''}`)
      .join('<br/>');
    const block = `<h2>${diagram.title}</h2><p>${diagram.summary}</p><p>${lines}</p><p></p>`;
    updateRichWithHistory(
      activeNote.id,
      `${activeNote.richHtml || ''}${block}`,
      `${activeNote.plainText || ''}\n\n${diagram.title}\n${diagram.summary}`.trim()
    );
  };

  const handleAttachHyperlink = useCallback(
    (payload: AttachHyperlinkPayload) => {
      if (!activeNote) return;
      const escapeHtmlAttr = (val: string) =>
        val
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

      // Case A: Inside RichTextLayer contentEditable
      const editorEl = editorRef.current;
      if (
        payload.range &&
        editorEl &&
        editorEl.contains(payload.range.commonAncestorContainer)
      ) {
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(payload.range);
        }
        const a = document.createElement('a');
        a.href = payload.url;
        a.setAttribute('data-study-link', 'true');
        a.title = `${payload.label} (${payload.url})`;
        a.textContent = payload.label;
        payload.range.deleteContents();
        payload.range.insertNode(a);
        const space = document.createTextNode('\u00A0');
        a.parentNode?.insertBefore(space, a.nextSibling);
        updateRichWithHistory(
          activeNote.id,
          editorEl.innerHTML,
          editorEl.innerText || ''
        );
        showToast(`Link "${payload.label}" adicionado ao texto.`);
        return;
      }

      // Case B: Inside a StylusCanvas TextBox / Post-it
      if (payload.boxId && payload.pageId) {
        const targetPage = activePages.find((p) => p.id === payload.pageId);
        if (targetPage) {
          updatePageWithHistory(activeNote.id, targetPage.id, {
            textBoxes: (targetPage.textBoxes || []).map((tb) =>
              tb.id === payload.boxId
                ? {
                    ...tb,
                    links: [
                      ...(tb.links || []),
                      {
                        id: `lnk_${Date.now().toString(36)}`,
                        label: payload.label,
                        url: payload.url,
                      },
                    ],
                  }
                : tb
            ),
          });
          showToast(`Link "${payload.label}" vinculado à anotação!`);
          return;
        }
      }

      // Case C: Extracted PDF text or free page position -> create clickable named link chip on page
      const destPage =
        (payload.pageId ? activePages.find((p) => p.id === payload.pageId) : undefined) ||
        currentPage ||
        activePages[0];
      if (destPage) {
        const linkChip: TextBoxAnnotation = {
          id: `tb_lnk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          kind: 'text',
          variant: 'free-text',
          fontFamily: selectedFontFamily,
          fontSize: 13,
          x: 78,
          y: 120 + (((destPage.textBoxes || []).length % 6) * 32),
          width: 240,
          text: payload.label,
          color: '#1d4ed8',
          bgColor: 'rgba(239, 246, 255, 0.92)',
          links: [
            {
              id: `lnk_${Date.now().toString(36)}`,
              label: payload.label,
              url: payload.url,
            },
          ],
        };
        updatePageWithHistory(activeNote.id, destPage.id, {
          textBoxes: [...(destPage.textBoxes || []), linkChip],
        });
        setActiveTool('cursor');
        showToast(`Link "${payload.label}" adicionado na folha!`);
        return;
      }

      // Fallback append to rich text
      const fallbackLink = `<p><a href="${escapeHtmlAttr(payload.url)}" data-study-link="true" title="${escapeHtmlAttr(payload.url)}">${escapeHtmlAttr(payload.label)}</a></p>`;
      updateRichWithHistory(
        activeNote.id,
        `${activeNote.richHtml || ''}${fallbackLink}`,
        `${activeNote.plainText || ''}\n${payload.label}`.trim()
      );
      showToast(`Link "${payload.label}" adicionado!`);
    },
    [
      activeNote,
      activePages,
      currentPage,
      selectedFontFamily,
      updateRichWithHistory,
      updatePageWithHistory,
      showToast,
    ]
  );

  const handleOpenHyperlinkPromptFromToolbar = useCallback(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      hyperlinkRangeRef.current = sel.getRangeAt(0).cloneRange();
      setHyperlinkExcerpt(sel.toString().trim());
    } else {
      hyperlinkRangeRef.current = null;
      setHyperlinkExcerpt(selectedText.trim());
    }
    unminimizeWindow('hyperlink');
    setShowHyperlinkPrompt(true);
  }, [selectedText, unminimizeWindow]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Hidden File Inputs */}
      <input
        ref={pdfInputRef}
        type="file"
        multiple
        accept=".pdf,.txt,.md,application/pdf,text/plain"
        onChange={handlePdfUpload}
        className="hidden"
      />
      <input
        ref={imgInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Folder & Document Explorer Sidebar (hidden in Reading & Fullscreen view modes) */}
      {!isReadingMode && !isFullscreenMode && (
        <SidebarTree
          user={store.user}
          authError={store.authError}
          isOnline={isOnline}
          syncing={store.syncing}
          folders={store.folders}
          notes={store.notes}
          pagesByNote={store.pagesByNote}
          activeNoteId={activeWorkspaceView === 'document' ? activeNote?.id || '' : ''}
          selectedFolderId={selectedFolderId}
          filterMode={filterMode}
          searchQuery={searchQuery}
          desktopVisible={desktopSidebarVisible}
          mobileOpen={sidebarOpen}
          iconSize={iconSize}
          sidebarWidth={sidebarWidth}
          onChangeSidebarWidth={(nextW) => {
            setSidebarWidth(nextW);
            saveSidebarWidth(nextW);
          }}
          getNoteSyncStatus={store.getNoteSyncStatus}
          getFolderSyncStatus={store.getFolderSyncStatus}
          onSyncNote={(nid) => void store.flushNoteSync(nid)}
          onSyncFolder={(fid) => void store.syncFolderToCloud(fid)}
          onCloseMobile={() => setSidebarOpen(false)}
          onToggleDesktopSidebar={() => setDesktopSidebarVisible((v) => !v)}
          onSelectNote={handleSelectNote}
          onSelectFolder={setSelectedFolderId}
          onChangeFilterMode={setFilterMode}
          onChangeSearch={setSearchQuery}
          onCreateNote={async () => {
            const created = await store.createNote({
              title: 'Novo Caderno de Estudo',
              folderId: selectedFolderId,
            });
            setOpenNoteIds((prev) => {
              const next = prev.includes(created.id) ? prev : [...prev, created.id];
              saveOpenTabIds(next);
              return next;
            });
            setActiveWorkspaceView('document');
            setActiveWorkspaceTab('document');
          }}
          onDuplicateNote={handleDuplicateNote}
          onRenameNote={(noteId, title) => store.updateNote(noteId, { title })}
          onMoveNote={(noteId, folderId) => store.updateNote(noteId, { folderId })}
          onCreateFolder={(name, parentId) => store.createFolder(name, parentId)}
          onRenameFolder={(folderId, name, color) => store.renameFolder(folderId, name, color)}
          onMoveFolder={(folderId, newParentId) => store.moveFolder(folderId, newParentId)}
          onReorderFolder={store.reorderFolder}
          onReorderNote={store.reorderNote}
          onDeleteFolder={store.deleteFolder}
          onDeleteNote={store.deleteNote}
          onTogglePin={(n) => store.updateNote(n.id, { isPinned: !n.isPinned })}
          onToggleFavorite={(n) => store.updateNote(n.id, { isFavorite: !n.isFavorite })}
          onLoginGoogle={store.loginWithGoogle}
          onLogout={store.logout}
          onOpenMobileModal={() => setShowMobileModal(true)}
          onExportFullBackup={() => void handleExportFullBackup()}
          onRestoreBackupFile={(f) => void handleRestoreBackupFile(f)}
        />
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col h-full">
        {/* Clean Top App Bar (hidden in Reading & Fullscreen view modes) */}
        {!isReadingMode && !isFullscreenMode && (
        <header className={`flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] ${appUiScale.headerPad}`}>
          {/* Zone 1: Brand + Easy Sidebar Hide/Show Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu lateral de pastas"
              className={`lg:hidden ${appUiScale.headerBtn} flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]`}
              title="Mostrar menu lateral"
            >
              <Menu className={appUiScale.headerIcon} />
            </button>
            <button
              type="button"
              onClick={() => setPdfToolbarVisible((v) => !v)}
              aria-label={
                pdfToolbarVisible
                  ? 'Ocultar barra de ferramentas do PDF'
                  : 'Mostrar barra de ferramentas do PDF'
              }
              title={
                pdfToolbarVisible
                  ? 'Ocultar barra de tarefas com ferramentas do PDF'
                  : 'Mostrar barra de tarefas com ferramentas do PDF'
              }
              className={`${appUiScale.headerBtn} flex items-center justify-center rounded-lg border transition-colors ${
                pdfToolbarVisible
                  ? 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)]'
                  : 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
              }`}
            >
              {pdfToolbarVisible ? (
                <PanelTopClose className={appUiScale.headerIcon} />
              ) : (
                <PanelTopOpen className={appUiScale.headerIcon} />
              )}
            </button>
            <span className={`font-display ${appUiScale.headerBrand} font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0`}>
              Caderno Studio
            </span>
          </div>

          {/* Zone 2: Concise Top Navigation Actions */}
          <nav className={`hidden md:flex items-center ${appUiScale.headerNavGap} font-medium text-[var(--text-secondary)]`}>
            <button
              type="button"
              onClick={() => setActiveWorkspaceView('home')}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeWorkspaceView === 'home'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                  : 'text-[var(--text-primary)] hover:text-[var(--accent-primary)]'
              }`}
              title="Abrir Página Principal com pastas, nuvem e últimos PDFs (recolhe abas abertas à direita)"
            >
              <Home className={`${appUiScale.tabIcon} text-[var(--accent-primary)]`} />
              <span>Página Principal</span>
            </button>
            <button
              type="button"
              onClick={() => openStudyHub('today')}
              className="flex items-center gap-1.5 text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
              title="Abrir Planejamento de Hoje, Cronômetro de Estudos e Edital"
            >
              <CalendarDays className={`${appUiScale.tabIcon} text-[var(--accent-primary)]`} />
              <span>Estudos &amp; Edital</span>
              {editalProgress.total > 0 && (
                <span className="font-mono-nums text-[var(--accent-primary)]">
                  · {editalProgress.done}/{editalProgress.total}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              title="Importar um ou vários arquivos PDF ou texto para novas abas"
              className="flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              <FileUp className={appUiScale.tabIcon} />
              Importar PDF
            </button>
            <button
              type="button"
              disabled={!activeNote}
              onClick={() => {
                unminimizeWindow('export');
                setShowExportModal(true);
              }}
              title="Exportar documento em PDF ou compartilhar no WhatsApp e Google Drive"
              className="flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 disabled:opacity-40"
            >
              <FileDown className={appUiScale.tabIcon} />
              Exportar PDF
            </button>
            <button
              type="button"
              onClick={() => {
                unminimizeWindow('pageFormat');
                setShowPageFormatModal(true);
              }}
              className="flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
              title="Temas, tamanho, orientação, cor e formato padrão das páginas"
            >
              <LayoutTemplate className={appUiScale.tabIcon} />
              Config. Páginas
            </button>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="flex items-center gap-1 text-xs font-medium text-amber-600 whitespace-nowrap">
                <WifiOff className={appUiScale.tabIcon} />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}
            {isInstallable && !isInstalled && (
              <button
                type="button"
                onClick={install}
                className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap"
              >
                <Download className={appUiScale.tabIcon} />
                Instalar App
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveWorkspaceView('home')}
              className={`md:hidden ${appUiScale.headerBtn} flex items-center justify-center rounded-lg border ${
                activeWorkspaceView === 'home'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-hairline)] text-[var(--text-primary)]'
              }`}
              title="Página Principal"
            >
              <Home className={appUiScale.headerIcon} />
            </button>
            <button
              type="button"
              onClick={() => openStudyHub('today')}
              className={`md:hidden ${appUiScale.headerBtn} flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)]`}
              title="Estudos, Hoje, Cronômetro & Edital"
            >
              <CalendarDays className={`${appUiScale.headerIcon} text-[var(--accent-primary)]`} />
            </button>
            <button
              type="button"
              disabled={!activeNote}
              onClick={() => setShowExportModal(true)}
              className={`md:hidden ${appUiScale.headerBtn} flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)]`}
              title="Exportar PDF / WhatsApp"
            >
              <FileDown className={appUiScale.headerIcon} />
            </button>
            <button
              type="button"
              onClick={async () => {
                const created = await store.createNote({
                  title: 'Nova Nota Rápida',
                  folderId: selectedFolderId,
                });
                setOpenNoteIds((prev) => {
                  const next = prev.includes(created.id) ? prev : [...prev, created.id];
                  saveOpenTabIds(next);
                  return next;
                });
                setActiveWorkspaceView('document');
                setActiveWorkspaceTab('document');
              }}
              className={`${appUiScale.headerAction} flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] font-semibold text-white hover:opacity-95 whitespace-nowrap shrink-0`}
            >
              <Plus className={appUiScale.headerIcon} />
              Nova Nota
            </button>
          </div>
        </header>
        )}

        {/* Main View Switch: Página Principal (with Right Minimized Tabs) OR Open Document Workspace */}
        {activeWorkspaceView === 'home' ? (
          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            <HomeDashboard
              folders={store.folders}
              notes={store.notes}
              sessionLogs={sessionLogs}
              recentModifiedPdfIds={store.recentModifiedPdfIds}
              appVersion={appVersion}
              iconSize={iconSize}
              onChangeIconSize={handleChangeIconSize}
              getNoteSyncStatus={store.getNoteSyncStatus}
              getFolderSyncStatus={store.getFolderSyncStatus}
              onSyncNote={(nid) => void store.flushNoteSync(nid)}
              onSyncFolder={(fid) => void store.syncFolderToCloud(fid)}
              onOpenNoteInTab={handleSelectNote}
              onOpenInSecondaryWindow={handleOpenInSecondaryWindow}
              onDuplicateNote={handleDuplicateNote}
              onTogglePin={(n) => void store.updateNote(n.id, { isPinned: !n.isPinned })}
              onToggleFavorite={(n) => void store.updateNote(n.id, { isFavorite: !n.isFavorite })}
              onCreateNote={async (folderId) => {
                const created = await store.createNote({
                  title: 'Novo Caderno de Estudo',
                  folderId: folderId ?? selectedFolderId,
                });
                setOpenNoteIds((prev) => {
                  const next = prev.includes(created.id) ? prev : [...prev, created.id];
                  saveOpenTabIds(next);
                  return next;
                });
                setActiveWorkspaceView('document');
                setActiveWorkspaceTab('document');
              }}
              onImportPdf={(folderId) => {
                if (folderId !== undefined) setSelectedFolderId(folderId);
                pdfInputRef.current?.click();
              }}
              onCreateFolder={(name, parentId) => void store.createFolder(name, parentId)}
              onRenameFolder={(folderId, name, color) =>
                void store.renameFolder(folderId, name, color)
              }
              onMoveFolder={(folderId, newParentId) => void store.moveFolder(folderId, newParentId)}
              onReorderFolder={store.reorderFolder}
              onReorderNote={store.reorderNote}
              onDeleteFolder={(folderId) => void store.deleteFolder(folderId)}
              onRenameNote={(noteId, title) => store.updateNote(noteId, { title })}
              onMoveNote={(noteId, folderId) => store.updateNote(noteId, { folderId })}
              onChangeNotePaper={(noteId, paperStyle) =>
                void store.applyPageFormat({
                  noteId,
                  scope: 'all',
                  paperStyle,
                  paperSpacing: getPaperMeta(paperStyle).defaultSpacing,
                })
              }
              onDeleteNote={(nid) => void store.deleteNote(nid)}
              onOpenEditalModal={() => openStudyHub('today')}
              onOpenUpdateModal={() => {
                unminimizeWindow('appUpdate');
                setShowAppUpdateModal(true);
              }}
              onOpenContentGenerator={() => {
                setContentGenOriginNoteId(null);
                unminimizeWindow('contentGen');
                setShowContentGenerator(true);
              }}
              onOpenAboutModal={() => {
                unminimizeWindow('aboutApp');
                setShowAboutModal(true);
              }}
              onDownloadUserGuide={handleDownloadUserGuide}
              onOpenUserGuideInApp={() => void handleOpenUserGuideInApp()}
              onExportFullBackup={() => void handleExportFullBackup()}
              onExportFolderBackup={(fid) => void handleExportFolderBackup(fid)}
              onRestoreBackupFile={(f) => void handleRestoreBackupFile(f)}
              isAuthenticated={Boolean(store.user)}
            />

            <RightMinimizedTabsDock
              openNotes={openNotes}
              activeNoteId={activeNote?.id || ''}
              getNoteSyncStatus={store.getNoteSyncStatus}
              isNoteDirty={store.isNoteDirty}
              onRestoreTab={handleSelectNote}
              onRequestCloseTab={handleCloseTab}
            />
          </div>
        ) : (
        <>
        {/* Browser-Style Open Document Tabs (hidden in Reading & Fullscreen view modes) */}
        {!isReadingMode && !isFullscreenMode && (
        <div className={`flex items-center border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] overflow-x-auto ${appUiScale.tabBar}`}>
          {openNotes.map((tabNote) => {
            const isTabActive =
              activeWorkspaceTab === 'document' && activeNote?.id === tabNote.id;
            return (
              <div
                key={tabNote.id}
                className={`group flex items-center rounded-t-lg border border-b-0 ${appUiScale.tabItem} font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isTabActive
                    ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]/60 hover:text-[var(--text-primary)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectNote(tabNote.id)}
                  className="flex items-center gap-1.5 min-w-0"
                >
                  <FileText className={`${appUiScale.tabIcon} text-[var(--accent-primary)] shrink-0`} />
                  <span className="max-w-[140px] truncate">{tabNote.title}</span>
                  {store.isNoteDirty(tabNote.id) && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
                      title="Alterações pendentes"
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenInSecondaryWindow(tabNote.id)}
                  title="Abrir em janela separada / lado a lado"
                  className="rounded p-0.5 text-[var(--text-secondary)] opacity-70 hover:bg-[var(--bg-surface-muted)] hover:text-[var(--accent-primary)] hover:opacity-100"
                >
                  <Columns2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCloseTab(tabNote.id)}
                  title="Fechar aba"
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            title="Abrir / importar mais PDFs em novas abas"
            className={`flex ${appUiScale.tabPlusBtn} items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] shrink-0`}
          >
            <Plus className={appUiScale.tabIcon} />
          </button>

          <div className="mx-1 h-4 w-px bg-[var(--border-hairline)] shrink-0" />

          <button
            type="button"
            onClick={() => setShowBookmarksDrawer((v) => !v)}
            className={`flex items-center rounded-t-lg border border-b-0 ${appUiScale.tabItem} font-medium transition-colors whitespace-nowrap shrink-0 ${
              showBookmarksDrawer
                ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            title="Listar marcadores do PDF / documento"
          >
            <Bookmark className={`${appUiScale.tabIcon} text-red-600`} />
            <span>
              Marcadores
              {totalBookmarksCount > 0 ? ` (${totalBookmarksCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveWorkspaceTab('recordings')}
            className={`flex items-center rounded-t-lg border border-b-0 ${appUiScale.tabItem} font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeWorkspaceTab === 'recordings'
                ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Mic className={`${appUiScale.tabIcon} text-red-500`} />
            <span>
              Gravações
              {totalRecordingsCount > 0 ? ` (${totalRecordingsCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveWorkspaceTab('shared')}
            className={`flex items-center rounded-t-lg border border-b-0 ${appUiScale.tabItem} font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeWorkspaceTab === 'shared'
                ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users className={`${appUiScale.tabIcon} text-[var(--accent-primary)]`} />
            <span>Notas Compartilhadas (Drive)</span>
          </button>

          {imageEditorTarget && (
            <div
              className={`flex items-center rounded-t-lg border border-b-0 ${appUiScale.tabItem} font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeWorkspaceTab === 'image-editor'
                  ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveWorkspaceTab('image-editor')}
                className="flex items-center gap-1.5"
              >
                <ImageIcon className={`${appUiScale.tabIcon} text-[var(--accent-primary)]`} />
                <span className="max-w-[180px] truncate">Editor: {imageEditorTarget.label}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setImageEditorTarget(null);
                  setActiveWorkspaceTab('document');
                }}
                title="Fechar aba do editor"
                className="ml-1 rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
        )}

        {/* Subtle Restore Trigger when Fullscreen Auto-Hide retracted the toolbar after 5s */}
        {isFullscreenMode &&
          viewMode === 'fullscreen-autohide' &&
          fullscreenBarHidden &&
          activeWorkspaceTab === 'document' && (
            <div className="fixed top-1.5 left-1/2 z-40 -translate-x-1/2 flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3 py-1 text-xs shadow-lg backdrop-blur-sm">
              <button
                type="button"
                onClick={bumpToolbarActivity}
                onPointerEnter={bumpToolbarActivity}
                onTouchStart={bumpToolbarActivity}
                title="Exibir barra de ferramentas"
                className="flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                Mostrar Barra
              </button>
              <span className="h-3 w-px bg-[var(--border-hairline)]" />
              <button
                type="button"
                onClick={() => setViewMode('normal')}
                title="Sair da tela cheia e voltar ao modo normal"
                className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <Minimize2 className="h-3 w-3" />
                Normal
              </button>
            </div>
          )}

        {/* Grouped & Decluttered Study Toolbar */}
        {activeWorkspaceTab === 'document' &&
          pdfToolbarVisible &&
          !isReadingMode &&
          !(viewMode === 'fullscreen-autohide' && fullscreenBarHidden) && (
          <CustomizableToolbar
            shortcuts={store.prefs.toolbarShortcuts}
            activeTool={activeTool}
            penColor={penColor}
            penWidth={penWidth}
            penNib={penNib}
            pressureSensitivity={pressureSensitivity}
            highlightOpacity={highlightOpacity}
            highlightStyle={highlightStyle}
            highlightBehindText={highlightBehindText}
            highlightAutoFit={highlightAutoFit}
            eraserMode={eraserMode}
            eraserSize={eraserSize}
            eraserTarget={eraserTarget}
            palmRejection={palmRejection}
            paperStyle={currentEffectivePaper}
            canEditPageImage={Boolean(currentPage?.backgroundImage)}
            croppingPageBg={croppingPageBg}
            hasActiveNote={Boolean(activeNote)}
            aiFloatingVisible={store.prefs.aiFloatingVisible}
            aiPaused={store.prefs.aiPaused}
            canUndo={canUndo}
            canRedo={canRedo}
            activeFontName={activeFontName}
            formatPainterActive={Boolean(copiedFormat?.active)}
            onToggleFormatPainter={handleToggleFormatPainter}
            onSelectTool={handleSelectTool}
            onChangePenColor={setPenColor}
            onChangePenWidth={setPenWidth}
            onChangePenNib={setPenNib}
            onChangePressureSensitivity={setPressureSensitivity}
            onChangeHighlightOpacity={setHighlightOpacity}
            onChangeHighlightStyle={setHighlightStyle}
            onToggleHighlightBehindText={() => setHighlightBehindText((v) => !v)}
            onToggleHighlightAutoFit={() => setHighlightAutoFit((v) => !v)}
            onChangeEraserMode={setEraserMode}
            onChangeEraserSize={setEraserSize}
            onChangeEraserTarget={setEraserTarget}
            onTogglePalmRejection={() => setPalmRejection((v) => !v)}
            onOpenVoiceReader={() => {
              unminimizeWindow('voiceReader');
              setShowVoiceReader(true);
            }}
            onExecRichCommand={handleExecRichCommand}
            onInsertTable={handleInsertTable}
            onOpenChartModal={() => {
              unminimizeWindow('chart');
              setShowChartModal(true);
            }}
            onUploadImageInline={() => {
              imgDestRef.current = 'inline-page';
              imgInputRef.current?.click();
            }}
            onUploadImageNewNote={() => {
              imgDestRef.current = 'new-note';
              imgInputRef.current?.click();
            }}
            onUploadPdf={() => pdfInputRef.current?.click()}
            onCyclePaper={handleCyclePaper}
            onChangePaperStyle={(paperStyle) => {
              if (!activeNote) return;
              void store.applyPageFormat({
                noteId: activeNote.id,
                pageId: currentPage?.id,
                scope: 'all',
                paperStyle,
                paperSpacing: getPaperMeta(paperStyle).defaultSpacing,
              });
            }}
            onOpenPageFormatModal={() => {
              unminimizeWindow('pageFormat');
              setShowPageFormatModal(true);
            }}
            onUndoStroke={handleUndo}
            onRedoStroke={handleRedo}
            onToggleCropPageBg={() => setCroppingPageBg((v) => !v)}
            onOpenPageImageEditor={() => {
              if (!activeNote || !currentPage?.backgroundImage) return;
              handleOpenImageEditor({
                source: 'page-background',
                noteId: activeNote.id,
                pageId: currentPage.id,
                src: currentPage.backgroundImage,
                label: `Página ${currentPage.pageNumber}`,
              });
            }}
            onAddBlankPage={async () => {
              if (!activeNote) return;
              await store.addBlankPage(activeNote.id);
              setCurrentPageIdx(activePages.length);
            }}
            onOpenStudyHub={(tab) => openStudyHub(tab)}
            onOpenFontManager={() => {
              unminimizeWindow('fontManager');
              setShowFontModal(true);
            }}
            onOpenHandwritingConvert={() => {
              unminimizeWindow('handwriting');
              setShowHandwritingModal(true);
            }}
            onStartLiveHandwriting={() => handleSelectTool('handwriting-live', 'Clique na página onde deseja inserir o texto S-Pen')}
            onStartAudioRecording={() => handleRequestPlaceAudio()}
            onStartSnip={() => handleSelectTool('snip', 'Arraste na folha para capturar texto ou imagem')}
            onOpenClearEditsModal={() => {
              unminimizeWindow('clearEdits');
              setShowClearEditsModal(true);
            }}
            onAddPageTextAnnotation={handleAddPageTextAnnotation}
            onOpenExportModal={() => {
              unminimizeWindow('export');
              setShowExportModal(true);
            }}
            onOpenPrintPreview={() => {
              unminimizeWindow('printPreview');
              setShowPrintPreview(true);
            }}
            onOpenCustomModal={() => {
              unminimizeWindow('pageFormat');
              setShowPageFormatModal(true);
            }}
            onOpenMobileModal={() => {
              unminimizeWindow('mobile');
              setShowMobileModal(true);
            }}
            onOpenUpdateModal={() => {
              unminimizeWindow('appUpdate');
              setShowAppUpdateModal(true);
            }}
            onOpenContentGenerator={() => {
              setContentGenOriginNoteId(activeNote?.id || null);
              unminimizeWindow('contentGen');
              setShowContentGenerator(true);
            }}
            onOpenStickerPicker={() => {
              unminimizeWindow('stickerPicker');
              setShowStickerPicker(true);
            }}
            onOpenAiCompanionSettings={() => {
              store.updatePreferences({ aiFloatingVisible: true });
              setOpenAiCustomizerSeq((n) => n + 1);
            }}
            onToggleAiFloating={() =>
              store.updatePreferences({ aiFloatingVisible: !store.prefs.aiFloatingVisible })
            }
            onToggleAiPaused={() =>
              store.updatePreferences({ aiPaused: !store.prefs.aiPaused })
            }
            aiDisplayMode={companionConfig.displayMode || 'animated'}
            onToggleAiDisplayMode={() => {
              const nextMode: AiDisplayMode =
                companionConfig.displayMode === 'classic-button' ? 'animated' : 'classic-button';
              const nextCfg: AiCompanionConfig = { ...companionConfig, displayMode: nextMode };
              setCompanionConfig(nextCfg);
              saveAiCompanionConfig(nextCfg);
              showToast(
                nextMode === 'classic-button'
                  ? 'Assistente I.A. alterado para Sem Mascote (Botão Flutuante).'
                  : 'Assistente I.A. alterado para Com Mascote Animado.'
              );
            }}
            screenOrientation={screenOrientation}
            onChangeScreenOrientation={handleChangeScreenOrientation}
            onOpenHyperlinkPrompt={handleOpenHyperlinkPromptFromToolbar}
            onTriggerAiAction={(action) => setAiTrigger({ seq: Date.now(), action })}
            onUpdateShortcuts={(next) => store.updatePreferences({ toolbarShortcuts: next })}
            onDownloadUserGuide={handleDownloadUserGuide}
            onOpenUserGuideInApp={() => void handleOpenUserGuideInApp()}
            onOpenPdfSearch={() => {
              setShowPdfSearch(true);
              setPdfSearchMinimized(false);
            }}
            viewMode={viewMode}
            onChangeViewMode={(nextMode) => {
              setViewMode(nextMode);
              if (nextMode === 'reading') {
                showToast('Modo Leitura ativado. Use a barra inferior para zoom, páginas ou fechar.');
              } else if (nextMode === 'fullscreen-autohide') {
                showToast('Tela Cheia ativa: a barra oculta após 5s sem interação.');
              } else if (nextMode === 'fullscreen-visible') {
                showToast('Tela Cheia com barra fixa ativada.');
              }
            }}
            stopwatchRunning={timerRunning}
            stopwatchHasStarted={stopwatchHasStarted}
            stopwatchDisplaySec={stopwatchDisplaySec}
            onOpenStopwatchModal={handleOpenStopwatchModal}
            onToggleStopwatchRun={handleToggleTimerRun}
            onSaveStopwatch={handleSaveTimerSession}
            onToolbarActivity={bumpToolbarActivity}
            iconSize={iconSize}
            onChangeIconSize={handleChangeIconSize}
          />
        )}

        {/* Restore Floating AI banner when hidden on mobile */}
        {!store.prefs.aiFloatingVisible && (
          <div className="md:hidden flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">Botão flutuante de IA oculto</span>
            <button
              type="button"
              onClick={() => store.updatePreferences({ aiFloatingVisible: true })}
              className="font-semibold text-[var(--accent-primary)]"
            >
              Restaurar IA
            </button>
          </div>
        )}

        {/* Import Progress / Error Notice */}
        {(importingMsg || importError) && (
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs">
            {importingMsg && (
              <span className="font-medium text-[var(--accent-primary)]">{importingMsg}</span>
            )}
            {importError && <span className="font-medium text-red-600">{importError}</span>}
          </div>
        )}

        {/* Audio Recordings Workspace Tab */}
        {activeWorkspaceTab === 'recordings' ? (
          <AudioRecordingsTab
            note={activeNote}
            pages={activePages}
            onStartNewRecording={() => {
              setActiveWorkspaceTab('document');
              handleRequestPlaceAudio();
            }}
            onRenameRecording={(pageId, boxId, newLabel) => {
              if (!activeNote) return;
              const targetPage = activePages.find((p) => p.id === pageId);
              if (!targetPage) return;
              updatePageWithHistory(activeNote.id, pageId, {
                textBoxes: (targetPage.textBoxes || []).map((tb) =>
                  tb.id === boxId ? { ...tb, label: newLabel } : tb
                ),
              });
            }}
            onDeleteRecording={handleDeleteAudioBox}
            onJumpToPage={(pageIdx) => {
              setActiveWorkspaceTab('document');
              setTimeout(() => jumpToPage(pageIdx), 60);
            }}
          />
        ) : activeWorkspaceTab === 'shared' ? (
          <SharedNotesTab
            user={store.user}
            authError={store.authError}
            driveAccessToken={store.driveAccessToken}
            notes={store.notes}
            pagesByNote={store.pagesByNote}
            driveLinks={store.driveLinks}
            onConnectDrive={store.connectGoogleDrive}
            onLogout={store.logout}
            onCreateNoteFromImport={store.createNote}
            onSetDriveLink={store.setDriveLink}
            onUpdateDriveSyncTime={store.updateDriveLinkSyncTime}
            onOpenNoteInEditor={handleSelectNote}
            onTriggerLocalUpload={() => pdfInputRef.current?.click()}
          />
        ) : activeWorkspaceTab === 'image-editor' && imageEditorTarget ? (
          <ImageEditorTab
            target={imageEditorTarget}
            onSave={handleSaveEditedImage}
            onCloseTab={() => {
              setImageEditorTarget(null);
              setActiveWorkspaceTab('document');
            }}
          />
        ) : (
          /* Document Reading & Editing Canvas (plus Bookmarks Side Drawer & Optional Secondary Split Window) */
          <div className="flex min-h-0 flex-1 overflow-hidden">
          {showBookmarksDrawer && activeNote && !isReadingMode && (
            <BookmarksDrawer
              isOpen={showBookmarksDrawer}
              pages={activePages}
              onNavigateToBookmark={(pageNumber, bookmarkId) => {
                const idx = activePages.findIndex((p) => p.pageNumber === pageNumber);
                jumpToPage(idx >= 0 ? idx : Math.max(0, pageNumber - 1));
                setHighlightedBookmarkId(bookmarkId);
                window.setTimeout(() => {
                  setHighlightedBookmarkId((curr) => (curr === bookmarkId ? null : curr));
                }, 2600);
              }}
              onRenameBookmark={(pageId, bookmarkId, newLabel) => {
                const targetPage = activePages.find((p) => p.id === pageId);
                if (!targetPage) return;
                updatePageWithHistory(activeNote.id, pageId, {
                  textBoxes: (targetPage.textBoxes || []).map((tb) =>
                    tb.id === bookmarkId ? { ...tb, label: newLabel } : tb
                  ),
                });
              }}
              onDeleteBookmark={(pageId, bookmarkId) => {
                const targetPage = activePages.find((p) => p.id === pageId);
                if (!targetPage) return;
                updatePageWithHistory(activeNote.id, pageId, {
                  textBoxes: (targetPage.textBoxes || []).filter((tb) => tb.id !== bookmarkId),
                });
              }}
              onActivateBookmarkTool={() =>
                handleSelectTool('bookmark', 'Toque no documento para adicionar um marcador')
              }
              onClose={() => setShowBookmarksDrawer(false)}
            />
          )}
          <main
            ref={mainScrollRef}
            style={{ touchAction: palmRejection ? 'none' : 'pan-y' }}
            onTouchMove={(e) => {
              if (palmRejection) e.preventDefault();
            }}
            className="study-scroll flex-1 overflow-y-auto px-3 py-5 sm:px-8 sm:py-6 pb-24"
          >
          {!activeNote ? (
            <div className="mx-auto mt-16 max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
              <h2 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                Nenhum caderno selecionado
              </h2>
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                Crie um novo caderno ou importe um PDF para começar a estudar com anotações e IA.
              </p>
              <button
                type="button"
                onClick={() => store.createNote({ title: 'Meu Primeiro Caderno' })}
                className="mt-4 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Criar Caderno
              </button>
            </div>
          ) : (
            <div
              className={`mx-auto space-y-5 transition-[max-width] duration-200 ${
                screenOrientation === 'portrait'
                  ? 'max-w-[580px]'
                  : screenOrientation === 'landscape'
                    ? 'max-w-[1240px]'
                    : 'max-w-[920px]'
              }`}
            >
              {/* Document Header Metadata (hidden in Reading Mode for focused reading) */}
              {!isReadingMode && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={activeNote.title}
                    onChange={(e) => store.updateNote(activeNote.id, { title: e.target.value })}
                    className="font-display min-w-[220px] flex-1 bg-transparent text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] focus:outline-none"
                  />

                  <div className="flex items-center gap-2 shrink-0">
                    {store.driveLinks[activeNote.id] && (
                      <button
                        type="button"
                        onClick={() => setShowExportModal(true)}
                        title={`Vinculado ao Google Drive: ${store.driveLinks[activeNote.id].fileName}`}
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Salvar no Drive</span>
                      </button>
                    )}
                    <select
                      value={activeNote.folderId}
                      onChange={(e) =>
                        store.updateNote(activeNote.id, { folderId: e.target.value })
                      }
                      aria-label="Pasta do documento"
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                    >
                      <option value="">Sem pasta</option>
                      {store.folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        store.updateNote(activeNote.id, { isFavorite: !activeNote.isFavorite })
                      }
                      title="Favorito"
                      className={`min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] ${
                        activeNote.isFavorite
                          ? 'text-amber-500 border-amber-300 bg-amber-50 dark:bg-amber-950/30'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <Star className="h-4 w-4" fill={activeNote.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>

                {/* Unboxed metadata without tags/etiquetas */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="flex items-center gap-1">
                    <FolderOpen className="h-3.5 w-3.5" />
                    {store.folders.find((f) => f.id === activeNote.folderId)?.name || 'Geral'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setShowPageFormatModal(true)}
                    title="Configuração de páginas, tema, tamanho e espaçamento"
                    className="hover:text-[var(--accent-primary)] hover:underline"
                  >
                    {getPaperMeta(currentEffectivePaper).label}
                    {getPaperMeta(currentEffectivePaper).hasSpacing
                      ? ` (${currentEffectiveSpacing}px)`
                      : ''}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-nums">{activePages.length} pág.</span>
                </div>
              </div>
              )}

              {/* Rich Text Document Section (auto-collapsible on imported PDFs) */}
              {activeNote.docType === 'pdf' && !isReadingMode && (
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px]">
                  <span className="text-[var(--text-secondary)]">
                    Editor de Texto Superior {pdfRichEditorExpanded ? 'visível' : 'oculto (foco no PDF)'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowPdfSearch(true);
                        setPdfSearchMinimized(false);
                      }}
                      title="Buscar palavra ou frase neste PDF (Ctrl+F)"
                      className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1 font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <Search className="h-3 w-3" />
                      Buscar no PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfRichEditorExpanded((v) => !v)}
                      className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1 font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                    >
                      {pdfRichEditorExpanded ? (
                        <>
                          <ChevronUp className="h-3 w-3" />
                          Ocultar Editor Superior
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          Mostrar Editor de Texto Superior
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {(activeNote.docType !== 'pdf' || pdfRichEditorExpanded) && (
                <RichTextLayer
                  noteId={activeNote.id}
                  richHtml={activeNote.richHtml}
                  paperStyle={currentEffectivePaper}
                  paperSpacing={currentEffectiveSpacing}
                  isDarkTheme={isDarkTheme}
                  palmRejection={palmRejection}
                  copiedFormat={copiedFormat}
                  editorRef={editorRef}
                  onChange={(richHtml, plainText) =>
                    updateRichWithHistory(activeNote.id, richHtml, plainText, true)
                  }
                  onSelectionChange={setSelectedText}
                  onOpenImageEditor={handleOpenImageEditor}
                />
              )}

              {/* Page Navigation & Stylus Annotation Layer */}
              {currentPage && (
                <section className="space-y-3 pt-2">
                  {!isReadingMode && (
                  <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3.5 py-2 backdrop-blur-sm shadow-xs">
                    <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                      <span>Folha Stylus / PDF</span>
                      <span aria-hidden="true" className="text-[var(--text-secondary)]">·</span>
                      <span className="font-mono-nums text-[var(--text-secondary)]">
                        Página {currentPage.pageNumber} de {activePages.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* Page Display Mode: Continuous vs Page-by-Page */}
                      <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setPageViewMode('continuous')}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors whitespace-nowrap ${
                            pageViewMode === 'continuous'
                              ? 'bg-[var(--accent-primary)] text-white'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                          title="Exibição contínua com rolagem fluida entre páginas"
                        >
                          <Layers className="h-3 w-3" />
                          Contínua
                        </button>
                        <button
                          type="button"
                          onClick={() => setPageViewMode('single')}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 font-medium transition-colors whitespace-nowrap ${
                            pageViewMode === 'single'
                              ? 'bg-[var(--accent-primary)] text-white'
                              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                          title="Exibição página a página"
                        >
                          <FileText className="h-3 w-3" />
                          Página a página
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowPageFormatModal(true)}
                        title="Configuração completa de páginas (tema, tamanho, orientação, cor e espaçamento)"
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap"
                      >
                        <LayoutTemplate className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        <span>Config. Página</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openStudyHub('edital')}
                        title="Vincular este arquivo ou pasta aos assuntos do edital e registrar tempo de estudo"
                        className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                          noteLinkedTopicsCount > 0
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)]'
                        }`}
                      >
                        <Link2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        <span>
                          {noteLinkedTopicsCount > 0
                            ? `Estudos & Edital (${noteLinkedTopicsCount})`
                            : 'Estudos & Edital'}
                        </span>
                      </button>

                      <div className="h-4 w-px bg-[var(--border-hairline)] mx-1" />

                      <button
                        type="button"
                        disabled={currentPageIdx === 0}
                        onClick={() => jumpToPage(currentPageIdx - 1)}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
                        title="Página anterior"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={currentPageIdx >= activePages.length - 1}
                        onClick={() => jumpToPage(currentPageIdx + 1)}
                        className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
                        title="Próxima página"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await store.addBlankPage(activeNote.id);
                          const nextIdx = activePages.length;
                          setTimeout(() => jumpToPage(nextIdx), 60);
                        }}
                        className="ml-1 flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Página
                      </button>
                    </div>
                  </div>
                  )}

                  {pageViewMode === 'continuous' ? (
                    <div className="space-y-3">
                      {activePages.map((pg, idx) => (
                        <div key={pg.id} className="space-y-2">
                          {idx > 0 && (
                            <div className="mx-auto flex max-w-[860px] items-center gap-3 px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                              <div className="h-px flex-1 border-t border-dashed border-[var(--border-hairline)]" />
                              <span className="font-mono-nums whitespace-nowrap">
                                Página {pg.pageNumber} de {activePages.length}
                              </span>
                              <div className="h-px flex-1 border-t border-dashed border-[var(--border-hairline)]" />
                            </div>
                          )}

                          <StylusCanvas
                            noteId={activeNote.id}
                            page={pg}
                            pageIndex={idx}
                            totalPages={activePages.length}
                            continuousMode
                            paperStyle={activeNote.paperStyle}
                            paperSpacing={activeNote.paperSpacing ?? store.prefs.defaultPaperSpacing}
                            notePageSize={activeNote.pageSize}
                            notePageOrientation={activeNote.pageOrientation}
                            notePageBgColor={activeNote.pageBgColor}
                            highlightedBookmarkId={highlightedBookmarkId}
                            isDarkTheme={isDarkTheme}
                            activeTool={activeTool}
                            penColor={penColor}
                            penWidth={penWidth}
                            penNib={penNib}
                            pressureSensitivity={pressureSensitivity}
                            highlightOpacity={highlightOpacity}
                            highlightStyle={highlightStyle}
                            highlightBehindText={highlightBehindText}
                            highlightAutoFit={highlightAutoFit}
                            eraserMode={eraserMode}
                            eraserSize={eraserSize}
                            eraserTarget={eraserTarget}
                            palmRejection={palmRejection}
                            zoom={zoom}
                            allFonts={allFonts}
                            activeFontFamily={selectedFontFamily}
                            activeHandwritingBoxId={
                              livePadState?.pageId === pg.id ? livePadState.boxId : null
                            }
                            croppingBackground={croppingPageBg && pg.id === currentPage.id}
                            copiedFormat={copiedFormat}
                            copiedSticker={copiedSticker}
                            onCopySticker={(payload) => {
                              setCopiedSticker(payload);
                              showToast('Figurinha copiada! Segure 2s sobre figurinhas ou abra Adicionar > Figurinha para colar.');
                            }}
                            copiedStroke={copiedStroke}
                            onCopyStroke={(st) => {
                              setCopiedStroke(st);
                              showToast('Traço copiado! Segure 2s em qualquer área livre para colar.');
                            }}
                            copiedTextBox={copiedTextBox}
                            onCopyTextBox={(tb) => {
                              setCopiedTextBox(tb);
                              showToast('Item copiado! Segure 2s em qualquer área livre para colar.');
                            }}
                            quickAddTools={quickAddTools}
                            onUpdateQuickAddTools={(next) => {
                              setQuickAddTools(next);
                              saveQuickAddTools(next);
                            }}
                            onRunQuickAdd={handleRunQuickAdd}
                            onNavigatePage={handleNavigatePage}
                            pdfSearchQuery={showPdfSearch ? pdfSearchOptions.query : ''}
                            pdfActiveMatchPageId={activePdfMatch?.pageId || null}
                            pdfActiveMatchSpanIdx={activePdfMatch?.spanIdx ?? null}
                            onShowToast={showToast}
                            onCancelBackgroundCrop={() => setCroppingPageBg(false)}
                            onSwitchTool={handleSelectTool}
                            onRequestPlaceAudio={(pid, x, y) => handleRequestPlaceAudio(pid, x, y)}
                            onRequestStartLiveHandwriting={(pid, x, y) =>
                              handleStartLiveHandwriting(pid, x, y)
                            }
                            onSnipCaptured={(payload) => {
                              unminimizeWindow('snip');
                              setSnipCapture({
                                ...payload,
                                noteTitle: activeNote.title,
                              });
                              setActiveTool('cursor');
                            }}
                            onDeleteAudioBox={handleDeleteAudioBox}
                            onUpdatePage={(patch) =>
                              updatePageWithHistory(activeNote.id, pg.id, patch)
                            }
                            onMoveAnnotationToPage={handleMoveAnnotationToPage}
                            onMoveAnnotationStep={handleMoveAnnotationStep}
                            onTextSelectionChange={setSelectedText}
                            onOpenImageEditor={handleOpenImageEditor}
                          />

                          {(pg.embeddedCharts || []).length > 0 && (
                            <div className="mx-auto grid max-w-[860px] gap-4 sm:grid-cols-2">
                              {pg.embeddedCharts.map((chart) => (
                                <EmbeddedChartCard
                                  key={chart.id}
                                  chart={chart}
                                  onRemove={(cid) =>
                                    updatePageWithHistory(activeNote.id, pg.id, {
                                      embeddedCharts: pg.embeddedCharts.filter(
                                        (c) => c.id !== cid
                                      ),
                                    })
                                  }
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <StylusCanvas
                        noteId={activeNote.id}
                        page={currentPage}
                        pageIndex={currentPageIdx}
                        totalPages={activePages.length}
                        continuousMode={false}
                        paperStyle={activeNote.paperStyle}
                        paperSpacing={activeNote.paperSpacing ?? store.prefs.defaultPaperSpacing}
                        notePageSize={activeNote.pageSize}
                        notePageOrientation={activeNote.pageOrientation}
                        notePageBgColor={activeNote.pageBgColor}
                        highlightedBookmarkId={highlightedBookmarkId}
                        isDarkTheme={isDarkTheme}
                        activeTool={activeTool}
                        penColor={penColor}
                        penWidth={penWidth}
                        penNib={penNib}
                        pressureSensitivity={pressureSensitivity}
                        highlightOpacity={highlightOpacity}
                        highlightStyle={highlightStyle}
                        highlightBehindText={highlightBehindText}
                        highlightAutoFit={highlightAutoFit}
                        eraserMode={eraserMode}
                        eraserSize={eraserSize}
                        eraserTarget={eraserTarget}
                        palmRejection={palmRejection}
                        zoom={zoom}
                        allFonts={allFonts}
                        activeFontFamily={selectedFontFamily}
                        activeHandwritingBoxId={
                          livePadState?.pageId === currentPage.id ? livePadState.boxId : null
                        }
                        croppingBackground={croppingPageBg}
                        copiedFormat={copiedFormat}
                        copiedSticker={copiedSticker}
                        onCopySticker={(payload) => {
                          setCopiedSticker(payload);
                          showToast('Figurinha copiada! Segure 2s sobre figurinhas ou abra Adicionar > Figurinha para colar.');
                        }}
                        copiedStroke={copiedStroke}
                        onCopyStroke={(st) => {
                          setCopiedStroke(st);
                          showToast('Traço copiado! Segure 2s em qualquer área livre para colar.');
                        }}
                        copiedTextBox={copiedTextBox}
                        onCopyTextBox={(tb) => {
                          setCopiedTextBox(tb);
                          showToast('Item copiado! Segure 2s em qualquer área livre para colar.');
                        }}
                        quickAddTools={quickAddTools}
                        onUpdateQuickAddTools={(next) => {
                          setQuickAddTools(next);
                          saveQuickAddTools(next);
                        }}
                        onRunQuickAdd={handleRunQuickAdd}
                        onNavigatePage={handleNavigatePage}
                        pdfSearchQuery={showPdfSearch ? pdfSearchOptions.query : ''}
                        pdfActiveMatchPageId={activePdfMatch?.pageId || null}
                        pdfActiveMatchSpanIdx={activePdfMatch?.spanIdx ?? null}
                        onShowToast={showToast}
                        onCancelBackgroundCrop={() => setCroppingPageBg(false)}
                        onSwitchTool={handleSelectTool}
                        onRequestPlaceAudio={(pid, x, y) => handleRequestPlaceAudio(pid, x, y)}
                        onRequestStartLiveHandwriting={(pid, x, y) =>
                          handleStartLiveHandwriting(pid, x, y)
                        }
                        onSnipCaptured={(payload) => {
                          unminimizeWindow('snip');
                          setSnipCapture({
                            ...payload,
                            noteTitle: activeNote.title,
                          });
                          setActiveTool('cursor');
                        }}
                        onDeleteAudioBox={handleDeleteAudioBox}
                        onUpdatePage={(patch) =>
                          updatePageWithHistory(activeNote.id, currentPage.id, patch)
                        }
                        onMoveAnnotationToPage={handleMoveAnnotationToPage}
                        onMoveAnnotationStep={handleMoveAnnotationStep}
                        onTextSelectionChange={setSelectedText}
                        onOpenImageEditor={handleOpenImageEditor}
                      />

                      {(currentPage.embeddedCharts || []).length > 0 && (
                        <div className="grid gap-4 sm:grid-cols-2">
                          {currentPage.embeddedCharts.map((chart) => (
                            <EmbeddedChartCard
                              key={chart.id}
                              chart={chart}
                              onRemove={(cid) =>
                                updatePageWithHistory(activeNote.id, currentPage.id, {
                                  embeddedCharts: currentPage.embeddedCharts.filter(
                                    (c) => c.id !== cid
                                  ),
                                })
                              }
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}
            </div>
          )}
          </main>

          {secondaryWindowMode && secondaryNote && !isReadingMode && (
            <SecondaryWindowPane
              mode={secondaryWindowMode}
              note={secondaryNote}
              allNotes={store.notes}
              pages={store.pagesByNote[secondaryNote.id] || []}
              defaultPaper={store.prefs.defaultPaper}
              defaultSpacing={store.prefs.defaultPaperSpacing ?? 24}
              isDarkTheme={isDarkTheme}
              allFonts={allFonts}
              activeFontFamily={selectedFontFamily}
              activeTool={activeTool}
              penColor={penColor}
              penWidth={penWidth}
              highlightOpacity={highlightOpacity}
              palmRejection={palmRejection}
              onSelectSecondaryNote={(nid) => handleOpenInSecondaryWindow(nid)}
              onPromoteToMain={(nid) => {
                handleSelectNote(nid);
                setSecondaryWindowMode(null);
                setSecondaryNoteId(null);
              }}
              onToggleMode={() =>
                setSecondaryWindowMode((m) => (m === 'split' ? 'floating' : 'split'))
              }
              onUpdatePage={(nid, pid, patch) => updatePageWithHistory(nid, pid, patch)}
              onClose={() => {
                setSecondaryWindowMode(null);
                setSecondaryNoteId(null);
              }}
            />
          )}
          </div>
        )}
        </>
        )}
      </div>

      {/* Minimalist Document Page Counter + Inline Zoom Footer (or Reading Mode Control Bar) */}
      {activeWorkspaceView === 'document' &&
        activeWorkspaceTab === 'document' &&
        activeNote &&
        activePages.length > 0 &&
        !livePadState &&
        !recordingTarget && (
          isReadingMode ? (
            <div className="fixed bottom-3 left-1/2 z-40 -translate-x-1/2 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-xs text-[var(--text-primary)] backdrop-blur-md shadow-xl">
              <button
                type="button"
                onClick={() => jumpToPage(currentPageIdx - 1)}
                disabled={currentPageIdx === 0}
                title="Página anterior"
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="font-mono-nums px-1.5 text-[11px] font-semibold">
                Pág. {currentPageIdx + 1} / {activePages.length}
              </span>
              <button
                type="button"
                onClick={() => jumpToPage(currentPageIdx + 1)}
                disabled={currentPageIdx >= activePages.length - 1}
                title="Próxima página"
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--bg-surface-muted)] disabled:opacity-35"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <span className="h-4 w-px bg-[var(--border-hairline)] mx-0.5" />

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Math.round((z - 0.1) * 10) / 10))}
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--bg-surface-muted)]"
                title="Diminuir zoom"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Restaurar zoom 100%"
                className="font-mono-nums w-10 text-center text-[11px] font-semibold hover:text-[var(--accent-primary)]"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 10) / 10))}
                className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-[var(--bg-surface-muted)]"
                title="Aumentar zoom"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>

              <span className="h-4 w-px bg-[var(--border-hairline)] mx-0.5" />

              <button
                type="button"
                onClick={() => setViewMode('normal')}
                title="Fechar Modo Leitura e restaurar ferramentas"
                className="flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-95"
              >
                <X className="h-3.5 w-3.5" />
                Fechar Leitura
              </button>
            </div>
          ) : (
            <div className="fixed bottom-2.5 left-1/2 z-20 -translate-x-1/2 flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 px-2 py-0.5 text-[11px] text-[var(--text-secondary)] backdrop-blur-sm shadow-xs">
              {isFullscreenMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setViewMode('normal')}
                    title="Sair da tela cheia e voltar ao modo normal"
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)]"
                  >
                    <Minimize2 className="h-3 w-3" />
                    <span>Sair</span>
                  </button>
                  <span className="h-3 w-px bg-[var(--border-hairline)]" />
                </>
              )}
              {editingPageFooter ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = parseInt(pageJumpDraft, 10);
                    if (!Number.isNaN(parsed) && parsed >= 1) {
                      jumpToPage(Math.min(activePages.length - 1, parsed - 1));
                    }
                    setEditingPageFooter(false);
                  }}
                  className="flex items-center gap-1 px-1"
                >
                  <span>Ir à</span>
                  <input
                    type="number"
                    min={1}
                    max={activePages.length}
                    autoFocus
                    value={pageJumpDraft}
                    onChange={(e) => setPageJumpDraft(e.target.value)}
                    onBlur={() => setEditingPageFooter(false)}
                    className="font-mono-nums w-10 bg-transparent text-center font-semibold text-[var(--text-primary)] focus:outline-none"
                  />
                  <span className="font-mono-nums">/ {activePages.length}</span>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPageJumpDraft(String(currentPageIdx + 1));
                    setEditingPageFooter(true);
                  }}
                  title="Clique para ir diretamente para outra página"
                  className="font-mono-nums rounded px-1.5 py-0.5 font-medium hover:text-[var(--text-primary)]"
                >
                  {currentPageIdx + 1} / {activePages.length}
                </button>
              )}

              <span className="h-3 w-px bg-[var(--border-hairline)]" />

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Math.round((z - 0.1) * 10) / 10))}
                className="rounded p-1 hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                title="Diminuir zoom"
              >
                <ZoomOut className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                title="Restaurar zoom 100%"
                className="font-mono-nums w-9 text-center hover:text-[var(--text-primary)]"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 10) / 10))}
                className="rounded p-1 hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                title="Aumentar zoom"
              >
                <ZoomIn className="h-3 w-3" />
              </button>
            </div>
          )
        )}

      {/* Brief S-Pen Gesture Feedback Toast */}
      {gestureToast && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-lg">
          {gestureToast}
        </div>
      )}

      {/* Floating Audio Recorder Bar */}
      <AudioRecorderBar
        open={Boolean(recordingTarget)}
        pageNumber={
          activePages.find((p) => p.id === recordingTarget?.pageId)?.pageNumber ||
          currentPage?.pageNumber ||
          1
        }
        onCancel={() => setRecordingTarget(null)}
        onSaveRecording={(payload) => void handleSaveAudioPin(payload)}
      />

      {/* Simultaneous S-Pen Handwriting Pad */}
      <SimultaneousHandwritingPad
        open={Boolean(livePadState && livePadTargetBox)}
        pageNumber={livePadTargetBox?.pageNumber || currentPage?.pageNumber || 1}
        noteTitle={activeNote?.title || 'Caderno'}
        fonts={allFonts}
        fontFamily={livePadTargetBox?.box.fontFamily || selectedFontFamily}
        fontSize={livePadTargetBox?.box.fontSize || 15}
        textColor={livePadTargetBox?.box.color || '#0f172a'}
        bgColor={livePadTargetBox?.box.bgColor || 'rgba(255, 255, 255, 0.95)'}
        textAlign={livePadTargetBox?.box.textAlign || 'left'}
        currentText={livePadTargetBox?.box.text || ''}
        onChangeFontFamily={handleSelectFont}
        onOpenFontManager={() => setShowFontModal(true)}
        onLiveUpdateBox={(patch) => {
          if (!livePadState) return;
          const pages = store.pagesByNote[livePadState.noteId] || [];
          const pg = pages.find((p) => p.id === livePadState.pageId);
          if (!pg) return;
          updatePageWithHistory(livePadState.noteId, livePadState.pageId, {
            textBoxes: (pg.textBoxes || []).map((tb) =>
              tb.id === livePadState.boxId ? { ...tb, ...patch } : tb
            ),
          });
        }}
        onFinish={() => setLivePadState(null)}
        onCancelAndRemove={() => {
          if (livePadState) {
            const pages = store.pagesByNote[livePadState.noteId] || [];
            const pg = pages.find((p) => p.id === livePadState.pageId);
            if (pg) {
              updatePageWithHistory(livePadState.noteId, livePadState.pageId, {
                textBoxes: (pg.textBoxes || []).filter((tb) => tb.id !== livePadState.boxId),
              });
            }
          }
          setLivePadState(null);
        }}
      />

      {/* Floating Nearly-Invisible Analog Scroll Joystick */}
      {activeWorkspaceView === 'document' &&
        activeWorkspaceTab === 'document' &&
        !isReadingMode && (
          <ScrollJoystick
            scrollContainerRef={mainScrollRef}
            currentPageIdx={currentPageIdx}
            totalPages={activePages.length}
            onPrevPage={() => jumpToPage(currentPageIdx - 1)}
            onNextPage={() => jumpToPage(currentPageIdx + 1)}
          />
        )}

      {/* Persistent Floating AI Assistant (also responds to toolbar Assistência I.A. actions even when floating button is hidden) */}
      <FloatingAiAssistant
        visible={activeWorkspaceView === 'document' && !isReadingMode && store.prefs.aiFloatingVisible}
        paused={store.prefs.aiPaused}
        companionConfig={companionConfig}
        onChangeCompanionConfig={(cfg) => {
          setCompanionConfig(cfg);
          saveAiCompanionConfig(cfg);
        }}
        openCustomizerSeq={openAiCustomizerSeq}
        note={activeNote}
        pages={activePages}
        currentPageNumber={currentPage?.pageNumber || 1}
        selectedText={selectedText}
        scrollContainerRef={mainScrollRef}
        externalTrigger={aiTrigger}
        onHideFloating={() => store.updatePreferences({ aiFloatingVisible: false })}
        onTogglePaused={() => store.updatePreferences({ aiPaused: !store.prefs.aiPaused })}
        onInsertTextIntoNote={handleInsertTextFromAi}
        onInsertDiagramIntoNote={handleInsertDiagramFromAi}
        onInsertImageIntoPage={(dataUrl, label) => {
          if (!activeNote || !currentPage) return;
          const imgBox: TextBoxAnnotation = {
            id: `ai_img_${Date.now().toString(36)}`,
            kind: 'image',
            x: 72,
            y: 96,
            width: 360,
            height: 210,
            imageData: dataUrl,
            label,
            text: '',
            color: '#0f172a',
            bgColor: 'transparent',
          };
          updatePageWithHistory(activeNote.id, currentPage.id, {
            textBoxes: [...(currentPage.textBoxes || []), imgBox],
          });
          setActiveTool('cursor');
        }}
        onSaveInsight={store.saveAiInsight}
      />

      {/* Modals */}
      <CloseDocumentPromptModal
        isOpen={Boolean(pendingCloseNoteId)}
        documentTitle={store.notes.find((n) => n.id === pendingCloseNoteId)?.title || 'Documento'}
        hasUnsavedEdits={pendingCloseNoteId ? store.isNoteDirty(pendingCloseNoteId) : false}
        isSaving={savingBeforeClose}
        onSaveAndClose={() => void handleSaveAndClosePrompt()}
        onCloseWithoutSaving={() => void handleDiscardAndClosePrompt()}
        onCancel={() => setPendingCloseNoteId(null)}
      />

      <PageFormatModal
        open={showPageFormatModal}
        minimized={minimizedWinIds.includes('pageFormat')}
        onMinimize={() => minimizeWindow('pageFormat')}
        initialStyle={currentEffectivePaper}
        initialSpacing={currentEffectiveSpacing}
        initialTheme={store.prefs.theme}
        initialPageSize={currentPage?.pageSize || activeNote?.pageSize || 'a4'}
        initialPageOrientation={
          currentPage?.pageOrientation || activeNote?.pageOrientation || 'portrait'
        }
        initialPageBgColor={currentPage?.pageBgColor || activeNote?.pageBgColor || ''}
        currentPageNumber={currentPage?.pageNumber || 1}
        totalPages={activePages.length}
        hasActiveNote={Boolean(activeNote)}
        isPdfDoc={activeNote?.docType === 'pdf'}
        autoHideEditorOnPdf={autoHideEditorOnPdf}
        continuousMode={pageViewMode === 'continuous'}
        canCropPageBg={Boolean(currentPage?.backgroundImage)}
        onClose={() => {
          unminimizeWindow('pageFormat');
          setShowPageFormatModal(false);
        }}
        onChangeTheme={(theme) => store.updatePreferences({ theme })}
        onToggleContinuousMode={() =>
          setPageViewMode((m) => (m === 'continuous' ? 'single' : 'continuous'))
        }
        onToggleAutoHideEditorOnPdf={(val) => {
          setAutoHideEditorOnPdf(val);
          saveAutoHideEditorOnPdf(val);
          if (activeNote?.docType === 'pdf') {
            setPdfRichEditorExpanded(!val);
          }
        }}
        onAddBlankPage={async () => {
          if (!activeNote) return;
          await store.addBlankPage(activeNote.id);
          setCurrentPageIdx(activePages.length);
        }}
        onToggleCropPageBg={() => setCroppingPageBg((v) => !v)}
        onOpenClearEditsModal={() => {
          unminimizeWindow('clearEdits');
          setShowClearEditsModal(true);
        }}
        onApply={({
          paperStyle,
          paperSpacing,
          pageSize,
          pageOrientation,
          pageBgColor,
          scope,
          setAsDefault,
        }) => {
          if (!activeNote) {
            if (setAsDefault) {
              void store.updatePreferences({
                defaultPaper: paperStyle,
                defaultPaperSpacing: paperSpacing,
              });
            }
            return;
          }
          void store.applyPageFormat({
            noteId: activeNote.id,
            pageId: currentPage?.id,
            scope,
            paperStyle,
            paperSpacing,
            pageSize,
            pageOrientation,
            pageBgColor,
            setAsDefault,
          });
        }}
      />

      <ChartBuilderModal
        open={showChartModal}
        minimized={minimizedWinIds.includes('chart')}
        onMinimize={() => minimizeWindow('chart')}
        onClose={() => {
          unminimizeWindow('chart');
          setShowChartModal(false);
        }}
        onInsertChart={handleInsertChart}
      />

      <MobileAndPwaModal
        open={showMobileModal}
        minimized={minimizedWinIds.includes('mobile')}
        onMinimize={() => minimizeWindow('mobile')}
        onClose={() => {
          unminimizeWindow('mobile');
          setShowMobileModal(false);
        }}
        onOpenUpdateModal={() => {
          unminimizeWindow('appUpdate');
          setShowAppUpdateModal(true);
        }}
      />

      <AppUpdateModal
        open={showAppUpdateModal}
        minimized={minimizedWinIds.includes('appUpdate')}
        onMinimize={() => minimizeWindow('appUpdate')}
        onClose={() => {
          unminimizeWindow('appUpdate');
          setShowAppUpdateModal(false);
        }}
        preservedSummary={{
          theme: store.prefs.theme,
          defaultPaper: getPaperMeta(store.prefs.defaultPaper).label,
          defaultPaperSpacing:
            store.prefs.defaultPaperSpacing ?? getPaperMeta(store.prefs.defaultPaper).defaultSpacing,
          shortcutsCount: store.prefs.toolbarShortcuts.length,
          selectedFont: activeFontName,
          foldersCount: store.folders.length,
          notesCount: store.notes.length,
          pdfsCount: store.notes.filter((n) => n.docType === 'pdf').length,
          editaisCount: store.editais.length,
        }}
        onUpdateApplied={(record) => setAppVersion(record.version)}
      />

      <AiVoiceReaderModal
        open={showVoiceReader}
        minimized={minimizedWinIds.includes('voiceReader')}
        onMinimize={() => minimizeWindow('voiceReader')}
        note={activeNote}
        pages={activePages}
        currentPageNumber={currentPage?.pageNumber || 1}
        selectedText={selectedText}
        onClose={() => {
          unminimizeWindow('voiceReader');
          setShowVoiceReader(false);
        }}
      />

      <ExportPdfModal
        open={showExportModal}
        minimized={minimizedWinIds.includes('export')}
        onMinimize={() => minimizeWindow('export')}
        note={activeNote}
        pages={activePages}
        driveAccessToken={store.driveAccessToken}
        driveLink={activeNote ? store.driveLinks[activeNote.id] : undefined}
        onConnectDrive={store.connectGoogleDrive}
        onDriveSyncSuccess={store.updateDriveLinkSyncTime}
        onSetDriveLink={store.setDriveLink}
        onClose={() => {
          unminimizeWindow('export');
          setShowExportModal(false);
        }}
      />

      <FloatingStudyTimerPill
        visible={
          stopwatchHasStarted &&
          !showQuickStopwatch &&
          (activeWorkspaceView === 'home' ||
            isReadingMode ||
            (viewMode === 'fullscreen-autohide' && fullscreenBarHidden))
        }
        running={timerRunning}
        elapsedSec={stopwatchDisplaySec}
        targetLabel={timerConfig.label}
        onToggleRun={handleToggleTimerRun}
        onSaveSession={() => handleSaveTimerSession()}
        onReset={handleResetTimer}
        onOpenHubTimer={handleOpenStopwatchModal}
      />

      <QuickStopwatchModal
        open={showQuickStopwatch && !minimizedWinIds.includes('quickStopwatch')}
        activeNote={activeNote}
        sessionLogs={sessionLogs}
        recordLabel={timerConfig.label}
        onChangeRecordLabel={(label) =>
          setTimerConfig((prev) => ({ ...prev, label }))
        }
        mode={stopwatchMode}
        onChangeMode={(m) => {
          stopwatchAlertedRef.current = false;
          setStopwatchMode(m);
        }}
        targetMinutes={stopwatchTargetMin}
        onChangeTargetMinutes={setStopwatchTargetMin}
        soundEnabled={stopwatchSoundEnabled}
        onToggleSound={() => setStopwatchSoundEnabled((v) => !v)}
        elapsedSec={timerElapsedSec}
        running={timerRunning}
        hasStarted={stopwatchHasStarted}
        onStart={handleStartStopwatch}
        onPauseResume={handleToggleTimerRun}
        onSaveAndStop={() => {
          handleSaveTimerSession();
          unminimizeWindow('quickStopwatch');
          setShowQuickStopwatch(false);
        }}
        onReset={handleResetTimer}
        onMinimize={() => minimizeWindow('quickStopwatch')}
        onClose={() => {
          unminimizeWindow('quickStopwatch');
          setShowQuickStopwatch(false);
        }}
      />

      <PrintPreviewModal
        open={showPrintPreview && !minimizedWinIds.includes('printPreview')}
        note={activeNote}
        pages={activePages}
        currentPageNumber={currentPage?.pageNumber || 1}
        onMinimize={() => minimizeWindow('printPreview')}
        onClose={() => {
          unminimizeWindow('printPreview');
          setShowPrintPreview(false);
        }}
      />

      <StudyHubModal
        open={showStudyHub}
        minimized={minimizedWinIds.includes('studyHub')}
        activeTab={studyHubTab}
        onChangeTab={setStudyHubTab}
        onMinimize={() => minimizeWindow('studyHub')}
        onClose={() => {
          unminimizeWindow('studyHub');
          setShowStudyHub(false);
        }}
        folders={store.folders}
        notes={store.notes}
        activeNote={activeNote}
        activeNotePages={activePages}
        onOpenNoteInTab={(noteId) => {
          handleSelectNote(noteId);
          unminimizeWindow('studyHub');
          setShowStudyHub(false);
        }}
        scheduleItems={scheduleItems}
        onChangeScheduleItems={handleChangeScheduleItems}
        sessionLogs={sessionLogs}
        onStartTimerForTarget={handleStartTimerForTarget}
        editais={store.editais}
        activeEditalId={store.activeEditalId}
        editalMetaMap={editalMetaMap}
        onSelectEdital={store.setActiveEditalId}
        onCreateEdital={store.saveNewEdital}
        onUpdateEdital={store.updateEdital}
        onDeleteEdital={store.deleteEdital}
        onUpdateEditalMeta={handleUpdateEditalMeta}
      />

      <HyperlinkPromptModal
        open={showHyperlinkPrompt}
        minimized={minimizedWinIds.includes('hyperlink')}
        initialExcerpt={hyperlinkExcerpt}
        onMinimize={() => minimizeWindow('hyperlink')}
        onClose={() => {
          unminimizeWindow('hyperlink');
          setShowHyperlinkPrompt(false);
          hyperlinkRangeRef.current = null;
        }}
        onConfirm={({ label, url }) => {
          handleAttachHyperlink({
            label,
            url,
            excerpt: hyperlinkExcerpt || label,
            range: hyperlinkRangeRef.current,
            pageId: currentPage?.id,
          });
        }}
      />

      <FontManagerModal
        open={showFontModal}
        minimized={minimizedWinIds.includes('fontManager')}
        onMinimize={() => minimizeWindow('fontManager')}
        fonts={allFonts}
        selectedFontFamily={selectedFontFamily}
        onSelectFont={handleSelectFont}
        onAddFont={handleAddFont}
        onDeleteFont={handleDeleteFont}
        onApplyToEditorSelection={(css) => handleExecRichCommand('fontName', css)}
        onClose={() => {
          unminimizeWindow('fontManager');
          setShowFontModal(false);
        }}
      />

      <HandwritingConvertModal
        open={showHandwritingModal}
        minimized={minimizedWinIds.includes('handwriting')}
        onMinimize={() => minimizeWindow('handwriting')}
        noteTitle={activeNote?.title || 'Caderno'}
        strokes={currentPage?.strokes || []}
        fonts={allFonts}
        selectedFontFamily={selectedFontFamily}
        onSelectFont={handleSelectFont}
        onOpenFontManager={() => {
          unminimizeWindow('handwriting');
          setShowHandwritingModal(false);
          unminimizeWindow('fontManager');
          setShowFontModal(true);
        }}
        onInsertDigitalText={(payload) => {
          if (!activeNote || !currentPage) return;
          const newBox: TextBoxAnnotation = {
            id: `ocr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            kind: 'text',
            variant: payload.variant,
            fontFamily: payload.fontFamily,
            fontSize: payload.fontSize,
            x: payload.x,
            y: payload.y,
            width: payload.width,
            text: payload.text,
            color: payload.color,
            bgColor:
              payload.variant === 'free-text'
                ? 'transparent'
                : 'rgba(255, 255, 255, 0.94)',
          };
          const removeSet = new Set(payload.replaceStrokeIds);
          const remainingStrokes =
            removeSet.size > 0
              ? (currentPage.strokes || []).filter((s) => !removeSet.has(s.id))
              : currentPage.strokes || [];
          updatePageWithHistory(activeNote.id, currentPage.id, {
            strokes: remainingStrokes,
            textBoxes: [...(currentPage.textBoxes || []), newBox],
          });
          setActiveTool('cursor');
        }}
        onClose={() => {
          unminimizeWindow('handwriting');
          setShowHandwritingModal(false);
        }}
      />

      <ClearEditsModal
        open={showClearEditsModal}
        minimized={minimizedWinIds.includes('clearEdits')}
        onMinimize={() => minimizeWindow('clearEdits')}
        pageNumber={currentPage?.pageNumber || 1}
        totalPages={activePages.length}
        noteTitle={activeNote?.title || 'Documento'}
        onClose={() => {
          unminimizeWindow('clearEdits');
          setShowClearEditsModal(false);
        }}
        onConfirmClear={(opts) => {
          if (!activeNote) return;
          void store.clearPagesEdits({
            noteId: activeNote.id,
            pageId: currentPage?.id,
            ...opts,
          });
        }}
      />

      <SnipCaptureModal
        capture={snipCapture}
        minimized={minimizedWinIds.includes('snip')}
        onMinimize={() => minimizeWindow('snip')}
        onClose={() => {
          unminimizeWindow('snip');
          setSnipCapture(null);
        }}
        onInsertImageIntoPage={(dataUrl, label) => {
          if (!activeNote || !currentPage) return;
          const imgBox: TextBoxAnnotation = {
            id: `snip_img_${Date.now().toString(36)}`,
            kind: 'image',
            x: 64,
            y: 88,
            width: 320,
            height: 200,
            imageData: dataUrl,
            label,
            text: '',
            color: '#0f172a',
            bgColor: 'transparent',
          };
          updatePageWithHistory(activeNote.id, currentPage.id, {
            textBoxes: [...(currentPage.textBoxes || []), imgBox],
          });
          setActiveTool('cursor');
        }}
        onOpenInImageEditor={(dataUrl, label) => {
          if (!activeNote) return;
          handleOpenImageEditor({
            source: 'rich-html',
            noteId: activeNote.id,
            src: dataUrl,
            label,
          });
        }}
        onSendTextToAi={(txt) => {
          setSelectedText(txt);
          if (!store.prefs.aiFloatingVisible) {
            store.updatePreferences({ aiFloatingVisible: true });
          }
        }}
        onInsertTextIntoNote={handleInsertTextFromAi}
      />

      <ContentGeneratorModal
        open={showContentGenerator}
        minimized={minimizedWinIds.includes('contentGen')}
        existingNotes={store.notes}
        pagesByNote={store.pagesByNote}
        onMinimize={() => minimizeWindow('contentGen')}
        onClose={() => {
          unminimizeWindow('contentGen');
          setShowContentGenerator(false);
        }}
        onDocumentGenerated={async (doc: GeneratedDocResult) => {
          const created = await store.createNote({
            title: doc.title,
            folderId: selectedFolderId,
            docType: 'pdf',
            paperStyle: 'blank',
            richHtml: doc.richHtml,
            plainText: doc.plainText,
            pdfFileName: `${doc.title}.pdf`,
            pages: doc.pages,
            tags: [],
          });
          setOpenNoteIds((prev) => {
            const clean = prev.filter((id) => id !== created.id);
            const originId = contentGenOriginNoteId;
            if (originId) {
              const originIdx = clean.indexOf(originId);
              if (originIdx >= 0) {
                const inserted = [
                  ...clean.slice(0, originIdx + 1),
                  created.id,
                  ...clean.slice(originIdx + 1),
                ];
                saveOpenTabIds(inserted);
                return inserted;
              }
            }
            const next = [...clean, created.id];
            saveOpenTabIds(next);
            return next;
          });
          store.setActiveNoteId(created.id);
          store.recordPdfAccess(created.id);
          setCurrentPageIdx(0);
          setActiveWorkspaceView('document');
          setActiveWorkspaceTab('document');
          unminimizeWindow('contentGen');
          setShowContentGenerator(false);
          showToast(`Material "${doc.title}" gerado em nova aba!`);
        }}
      />

      <StickerPickerModal
        open={showStickerPicker}
        minimized={minimizedWinIds.includes('stickerPicker')}
        copiedSticker={copiedSticker}
        onMinimize={() => minimizeWindow('stickerPicker')}
        onClose={() => {
          unminimizeWindow('stickerPicker');
          setShowStickerPicker(false);
        }}
        onInsertSticker={({ imageData, label, width, height }) => {
          if (!activeNote || !currentPage) {
            showToast('Abra um documento para inserir figurinhas.');
            return;
          }
          const stickerBox: TextBoxAnnotation = {
            id: `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            kind: 'image',
            x: 96,
            y: 120,
            width,
            height,
            imageData,
            label,
            text: '',
            color: '#0f172a',
            bgColor: 'transparent',
          };
          updatePageWithHistory(activeNote.id, currentPage.id, {
            textBoxes: [...(currentPage.textBoxes || []), stickerBox],
          });
          setActiveTool('cursor');
          showToast(`Figurinha "${label}" adicionada! Segure 2s sobre ela para copiar, colar ou redimensionar.`);
        }}
        onActivateStrokeInterpret={() => {
          unminimizeWindow('stickerPicker');
          setShowStickerPicker(false);
          handleSelectTool(
            'shape-interpret',
            'Desenhe um traço simples com a S-Pen para converter automaticamente em figura 2D'
          );
        }}
      />

      <AboutAppModal
        open={showAboutModal}
        minimized={minimizedWinIds.includes('aboutApp')}
        onMinimize={() => minimizeWindow('aboutApp')}
        onClose={() => {
          unminimizeWindow('aboutApp');
          setShowAboutModal(false);
        }}
      />

      <MinimizedWindowsDock
        items={(
          [
            showPageFormatModal && minimizedWinIds.includes('pageFormat')
              ? {
                  id: 'pageFormat',
                  title: 'Config. Páginas',
                  onRestore: () => unminimizeWindow('pageFormat'),
                  onClose: () => {
                    unminimizeWindow('pageFormat');
                    setShowPageFormatModal(false);
                  },
                }
              : null,
            showChartModal && minimizedWinIds.includes('chart')
              ? {
                  id: 'chart',
                  title: 'Gráficos e Diagramas',
                  onRestore: () => unminimizeWindow('chart'),
                  onClose: () => {
                    unminimizeWindow('chart');
                    setShowChartModal(false);
                  },
                }
              : null,
            showMobileModal && minimizedWinIds.includes('mobile')
              ? {
                  id: 'mobile',
                  title: 'App & Celular',
                  onRestore: () => unminimizeWindow('mobile'),
                  onClose: () => {
                    unminimizeWindow('mobile');
                    setShowMobileModal(false);
                  },
                }
              : null,
            showAppUpdateModal && minimizedWinIds.includes('appUpdate')
              ? {
                  id: 'appUpdate',
                  title: 'Atualizar App',
                  onRestore: () => unminimizeWindow('appUpdate'),
                  onClose: () => {
                    unminimizeWindow('appUpdate');
                    setShowAppUpdateModal(false);
                  },
                }
              : null,
            showVoiceReader && minimizedWinIds.includes('voiceReader')
              ? {
                  id: 'voiceReader',
                  title: 'Leitura em Voz',
                  onRestore: () => unminimizeWindow('voiceReader'),
                  onClose: () => {
                    unminimizeWindow('voiceReader');
                    setShowVoiceReader(false);
                  },
                }
              : null,
            showExportModal && minimizedWinIds.includes('export')
              ? {
                  id: 'export',
                  title: 'Exportar PDF',
                  onRestore: () => unminimizeWindow('export'),
                  onClose: () => {
                    unminimizeWindow('export');
                    setShowExportModal(false);
                  },
                }
              : null,
            showStudyHub && minimizedWinIds.includes('studyHub')
              ? {
                  id: 'studyHub',
                  title: 'Estudos & Edital',
                  onRestore: () => unminimizeWindow('studyHub'),
                  onClose: () => {
                    unminimizeWindow('studyHub');
                    setShowStudyHub(false);
                  },
                }
              : null,
            showHyperlinkPrompt && minimizedWinIds.includes('hyperlink')
              ? {
                  id: 'hyperlink',
                  title: 'Inserir Hiperlink',
                  onRestore: () => unminimizeWindow('hyperlink'),
                  onClose: () => {
                    unminimizeWindow('hyperlink');
                    setShowHyperlinkPrompt(false);
                  },
                }
              : null,
            showFontModal && minimizedWinIds.includes('fontManager')
              ? {
                  id: 'fontManager',
                  title: 'Fontes de Escrita',
                  onRestore: () => unminimizeWindow('fontManager'),
                  onClose: () => {
                    unminimizeWindow('fontManager');
                    setShowFontModal(false);
                  },
                }
              : null,
            showHandwritingModal && minimizedWinIds.includes('handwriting')
              ? {
                  id: 'handwriting',
                  title: 'Converter Escrita',
                  onRestore: () => unminimizeWindow('handwriting'),
                  onClose: () => {
                    unminimizeWindow('handwriting');
                    setShowHandwritingModal(false);
                  },
                }
              : null,
            showClearEditsModal && minimizedWinIds.includes('clearEdits')
              ? {
                  id: 'clearEdits',
                  title: 'Limpar Edições',
                  onRestore: () => unminimizeWindow('clearEdits'),
                  onClose: () => {
                    unminimizeWindow('clearEdits');
                    setShowClearEditsModal(false);
                  },
                }
              : null,
            Boolean(snipCapture) && minimizedWinIds.includes('snip')
              ? {
                  id: 'snip',
                  title: 'Captura S-Pen',
                  onRestore: () => unminimizeWindow('snip'),
                  onClose: () => {
                    unminimizeWindow('snip');
                    setSnipCapture(null);
                  },
                }
              : null,
            showContentGenerator && minimizedWinIds.includes('contentGen')
              ? {
                  id: 'contentGen',
                  title: 'Gerador de Conteúdo',
                  onRestore: () => unminimizeWindow('contentGen'),
                  onClose: () => {
                    unminimizeWindow('contentGen');
                    setShowContentGenerator(false);
                  },
                }
              : null,
            showStickerPicker && minimizedWinIds.includes('stickerPicker')
              ? {
                  id: 'stickerPicker',
                  title: 'Figurinhas 2D',
                  onRestore: () => unminimizeWindow('stickerPicker'),
                  onClose: () => {
                    unminimizeWindow('stickerPicker');
                    setShowStickerPicker(false);
                  },
                }
              : null,
            showAboutModal && minimizedWinIds.includes('aboutApp')
              ? {
                  id: 'aboutApp',
                  title: 'Sobre o Aplicativo',
                  onRestore: () => unminimizeWindow('aboutApp'),
                  onClose: () => {
                    unminimizeWindow('aboutApp');
                    setShowAboutModal(false);
                  },
                }
              : null,
            showQuickStopwatch && minimizedWinIds.includes('quickStopwatch')
              ? {
                  id: 'quickStopwatch',
                  title: 'Cronometrar Estudo',
                  onRestore: () => unminimizeWindow('quickStopwatch'),
                  onClose: () => {
                    unminimizeWindow('quickStopwatch');
                    setShowQuickStopwatch(false);
                  },
                }
              : null,
            showPrintPreview && minimizedWinIds.includes('printPreview')
              ? {
                  id: 'printPreview',
                  title: 'Visualizar Impressão',
                  onRestore: () => unminimizeWindow('printPreview'),
                  onClose: () => {
                    unminimizeWindow('printPreview');
                    setShowPrintPreview(false);
                  },
                }
              : null,
          ] as Array<MinimizedWindowEntry | null>
        ).filter((item): item is MinimizedWindowEntry => Boolean(item))}
      />

      <HoverTooltipLayer />

      <SelectionLookupPopover
        workspaceRef={mainScrollRef}
        documentTitle={activeNote?.title || ''}
        disabled={
          activeWorkspaceView !== 'document' ||
          activeWorkspaceTab !== 'document' ||
          (showChartModal && !minimizedWinIds.includes('chart')) ||
          (showMobileModal && !minimizedWinIds.includes('mobile')) ||
          (showAppUpdateModal && !minimizedWinIds.includes('appUpdate')) ||
          (showVoiceReader && !minimizedWinIds.includes('voiceReader')) ||
          (showExportModal && !minimizedWinIds.includes('export')) ||
          (showPrintPreview && !minimizedWinIds.includes('printPreview')) ||
          (showQuickStopwatch && !minimizedWinIds.includes('quickStopwatch')) ||
          (showStudyHub && !minimizedWinIds.includes('studyHub')) ||
          (showHyperlinkPrompt && !minimizedWinIds.includes('hyperlink')) ||
          (showFontModal && !minimizedWinIds.includes('fontManager')) ||
          (showHandwritingModal && !minimizedWinIds.includes('handwriting')) ||
          (showPageFormatModal && !minimizedWinIds.includes('pageFormat')) ||
          (showClearEditsModal && !minimizedWinIds.includes('clearEdits')) ||
          (showContentGenerator && !minimizedWinIds.includes('contentGen')) ||
          (showStickerPicker && !minimizedWinIds.includes('stickerPicker')) ||
          (showAboutModal && !minimizedWinIds.includes('aboutApp')) ||
          Boolean(pendingCloseNoteId) ||
          Boolean(pendingPdfImport) ||
          Boolean(pendingBackupRestore) ||
          (Boolean(snipCapture) && !minimizedWinIds.includes('snip'))
        }
        onInsertIntoNote={handleInsertTextFromAi}
        onAttachHyperlink={handleAttachHyperlink}
        onHighlightPdfSelection={handleHighlightPdfSelection}
        onShowToast={showToast}
      />

      <PdfSearchBar
        open={showPdfSearch}
        minimizedToBar={pdfSearchMinimized}
        initialOptions={pdfSearchOptions}
        currentMatchIdx={pdfMatchIdx}
        totalMatches={pdfSearchMatches.length}
        currentPageNumber={currentPage?.pageNumber || 1}
        onSubmitSearch={(opts) => {
          setPdfSearchOptions(opts);
          setPdfSearchMinimized(true);
          setPdfMatchIdx(0);
          window.setTimeout(() => {
            const firstMatches = activePages.find((pg) => {
              const q = opts.query.trim();
              if (!q) return false;
              const txt = opts.caseSensitive ? q : q.toLowerCase();
              const check = (s: string) =>
                (opts.caseSensitive ? s : s.toLowerCase()).includes(txt);
              return (
                (pg.pdfTextItems || []).some((sp) => check(sp.s)) ||
                check(pg.extractedText || '') ||
                (opts.includeAnnotations &&
                  (pg.textBoxes || []).some((tb) => check(tb.text || '') || check(tb.label || '')))
              );
            });
            if (firstMatches) {
              const idx = activePages.findIndex((p) => p.id === firstMatches.id);
              if (idx >= 0) jumpToPage(idx);
            }
          }, 20);
        }}
        onNextMatch={() => focusPdfMatchAt(pdfMatchIdx + 1)}
        onPrevMatch={() => focusPdfMatchAt(pdfMatchIdx - 1)}
        onReopenFilterModal={() => setPdfSearchMinimized(false)}
        onClose={() => {
          setShowPdfSearch(false);
          setPdfSearchMinimized(false);
          setPdfMatchIdx(0);
        }}
      />

      <ImportPdfPlacementModal
        open={Boolean(pendingPdfImport)}
        fileNames={pendingPdfImport?.fileNames || []}
        activeDocTitle={activeNote?.title || 'Documento'}
        currentPageCount={activePages.length}
        onChooseNewTab={() => void handleConfirmPdfPlacement('new-tab')}
        onChooseInsertBefore={() => void handleConfirmPdfPlacement('before')}
        onChooseInsertAfter={() => void handleConfirmPdfPlacement('after')}
        onCancel={() => setPendingPdfImport(null)}
      />

      {pendingBackupRestore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-2">
                <ArchiveRestore className="h-4 w-4 text-[var(--accent-primary)]" />
                <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
                  Restaurar Arquivo de Backup
                </h3>
              </div>
              <WindowHeaderActions
                onClose={() => setPendingBackupRestore(null)}
                closeLabel="Cancelar restauração"
              />
            </div>

            <div className="space-y-1 text-[var(--text-secondary)]">
              <p>
                Arquivo:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {pendingBackupRestore.fileName}
                </span>
              </p>
              <p>
                Conteúdo:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {pendingBackupRestore.manifest.folders.length} pasta(s)
                </span>{' '}
                e{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {pendingBackupRestore.manifest.notes.length} documento(s)
                </span>
                .
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={restoringBackup}
                onClick={() => void handleConfirmBackupRestore('merge')}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-left hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/45 transition-colors disabled:opacity-50"
              >
                <div className="font-semibold text-[var(--text-primary)]">
                  Mesclar ao workspace atual
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Mantém suas pastas e notas atuais e importa/atualiza os itens do backup.
                </div>
              </button>

              <button
                type="button"
                disabled={restoringBackup}
                onClick={() => void handleConfirmBackupRestore('replace')}
                className="w-full rounded-xl border border-amber-400/50 bg-amber-50/60 dark:bg-amber-950/20 p-3 text-left hover:border-amber-500 transition-colors disabled:opacity-50"
              >
                <div className="font-semibold text-amber-800 dark:text-amber-300">
                  Substituir workspace atual pelo backup
                </div>
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Restaura exatamente a estrutura salva no arquivo de backup.
                </div>
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={restoringBackup}
                onClick={() => setPendingBackupRestore(null)}
                className="min-h-[34px] rounded-xl border border-[var(--border-hairline)] px-4 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
