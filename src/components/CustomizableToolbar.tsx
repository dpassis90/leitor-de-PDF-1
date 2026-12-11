import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  Award,
  BarChart3,
  Bold,
  BookOpen,
  Bookmark,
  Brush,
  Calculator,
  CalendarDays,
  Check,
  ChevronDown,
  Circle,
  Crop,
  Eraser,
  Eye,
  EyeOff,
  FileDown,
  FilePlus,
  FilePlus2,
  FileUp,
  Hand,
  Highlighter,
  ImagePlus,
  Italic,
  LayoutTemplate,
  Lightbulb,
  Link2,
  List,
  Maximize,
  MessageSquare,
  Mic,
  Minus,
  Monitor,
  MousePointer,
  Paintbrush,
  Palette,
  Pause,
  Pen,
  Pencil,
  PenTool,
  Play,
  Plus,
  PlusCircle,
  Printer,
  Quote,
  Redo2,
  Save,
  Scissors,
  Search,
  Settings,
  Shapes,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkles,
  Square,
  StickyNote,
  Table2,
  Timer,
  Trash2,
  Type,
  Underline,
  Undo2,
  Volume2,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import type { AiDisplayMode } from '../lib/aiCompanion';
import { ICON_SCALE_MAP, type AppIconSize } from '../lib/offlineStorage';
import { formatDurationClock, type ScreenOrientationPref } from '../lib/studyPlannerStore';
import {
  ALL_SHORTCUT_DEFINITIONS,
  PAPER_OPTIONS,
  type ActiveTool,
  type EraserMode,
  type EraserTarget,
  type HighlighterStyle,
  type PaperStyle,
  type PenNibStyle,
  type ToolbarShortcutId,
} from '../types/study';

export type WorkspaceViewMode =
  | 'normal'
  | 'reading'
  | 'fullscreen-visible'
  | 'fullscreen-autohide';

type MenuKey =
  | 'style'
  | 'eraser'
  | 'tools'
  | 'edit'
  | 'format'
  | 'add'
  | 'ai'
  | 'edital'
  | 'viewmode'
  | 'settings'
  | null;

interface CustomizableToolbarProps {
  shortcuts: ToolbarShortcutId[];
  activeTool: ActiveTool;
  penColor: string;
  penWidth: number;
  penNib?: PenNibStyle;
  pressureSensitivity?: number;
  highlightOpacity: number;
  highlightStyle: HighlighterStyle;
  highlightBehindText: boolean;
  highlightAutoFit: boolean;
  eraserMode: EraserMode;
  eraserSize: number;
  eraserTarget: EraserTarget;
  palmRejection: boolean;
  paperStyle: PaperStyle;
  canEditPageImage: boolean;
  croppingPageBg: boolean;
  hasActiveNote: boolean;
  aiFloatingVisible: boolean;
  aiPaused?: boolean;
  canUndo: boolean;
  canRedo: boolean;
  activeFontName: string;
  onSelectTool: (tool: ActiveTool) => void;
  onChangePenColor: (c: string) => void;
  onChangePenWidth: (w: number) => void;
  onChangePenNib?: (nib: PenNibStyle) => void;
  onChangePressureSensitivity?: (val: number) => void;
  onChangeHighlightOpacity: (v: number) => void;
  onChangeHighlightStyle: (s: HighlighterStyle) => void;
  onToggleHighlightBehindText: () => void;
  onToggleHighlightAutoFit: () => void;
  onChangeEraserMode: (mode: EraserMode) => void;
  onChangeEraserSize: (size: number) => void;
  onChangeEraserTarget: (target: EraserTarget) => void;
  onTogglePalmRejection: () => void;
  onOpenVoiceReader: () => void;
  onExecRichCommand: (cmd: string, value?: string) => void;
  onInsertTable: () => void;
  onOpenChartModal: () => void;
  onUploadImageInline: () => void;
  onUploadImageNewNote: () => void;
  onUploadPdf: () => void;
  onCyclePaper: () => void;
  onChangePaperStyle: (paper: PaperStyle) => void;
  onOpenPageFormatModal: () => void;
  onUndoStroke: () => void;
  onRedoStroke: () => void;
  onToggleCropPageBg: () => void;
  onOpenPageImageEditor: () => void;
  onAddBlankPage: () => void;
  onOpenStudyHub?: (tab: 'today' | 'edital') => void;
  onOpenFontManager: () => void;
  onOpenHandwritingConvert: () => void;
  onStartLiveHandwriting: () => void;
  onStartAudioRecording: () => void;
  onStartSnip: () => void;
  onOpenClearEditsModal: () => void;
  onAddPageTextAnnotation: (variant: 'postit' | 'free-text' | 'text-box') => void;
  onOpenExportModal: () => void;
  onOpenPrintPreview?: () => void;
  onOpenCustomModal: () => void;
  onOpenMobileModal: () => void;
  onOpenUpdateModal?: () => void;
  onToggleAiFloating: () => void;
  onToggleAiPaused?: () => void;
  aiDisplayMode?: AiDisplayMode;
  onToggleAiDisplayMode?: () => void;
  screenOrientation?: ScreenOrientationPref;
  onChangeScreenOrientation?: (pref: ScreenOrientationPref) => void;
  onOpenHyperlinkPrompt?: () => void;
  onTriggerAiAction?: (action: 'open' | 'suggestions' | 'solve-activity' | 'visual-scheme' | 'summary') => void;
  onUpdateShortcuts: (next: ToolbarShortcutId[]) => void;
  formatPainterActive?: boolean;
  onToggleFormatPainter?: () => void;
  onOpenContentGenerator?: () => void;
  onOpenStickerPicker?: () => void;
  onOpenAiCompanionSettings?: () => void;
  viewMode?: WorkspaceViewMode;
  onChangeViewMode?: (mode: WorkspaceViewMode) => void;
  stopwatchRunning?: boolean;
  stopwatchHasStarted?: boolean;
  stopwatchDisplaySec?: number;
  onOpenStopwatchModal?: () => void;
  onToggleStopwatchRun?: () => void;
  onSaveStopwatch?: () => void;
  onToolbarActivity?: () => void;
  onDownloadUserGuide?: () => void;
  onOpenUserGuideInApp?: () => void;
  onOpenPdfSearch?: () => void;
  iconSize?: AppIconSize;
  onChangeIconSize?: (size: AppIconSize) => void;
}

const PEN_COLORS = ['#0f172a', '#1d4ed8', '#dc2626', '#15803d', '#9333ea', '#d97706', '#facc15'];
const HIGHLIGHT_COLORS = [
  '#facc15',
  '#fde047',
  '#4ade80',
  '#38bdf8',
  '#60a5fa',
  '#f472b6',
  '#fb923c',
  '#c084fc',
  '#2dd4bf',
  '#f87171',
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(250, 204, 21, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const CustomizableToolbar: React.FC<CustomizableToolbarProps> = ({
  shortcuts,
  activeTool,
  penColor,
  penWidth,
  penNib = 'pen',
  pressureSensitivity = 70,
  highlightOpacity,
  highlightStyle,
  highlightBehindText,
  highlightAutoFit,
  eraserMode,
  eraserSize,
  eraserTarget,
  palmRejection,
  paperStyle,
  canEditPageImage,
  croppingPageBg,
  hasActiveNote,
  aiFloatingVisible,
  aiPaused = false,
  canUndo,
  canRedo,
  activeFontName,
  onSelectTool,
  onChangePenColor,
  onChangePenWidth,
  onChangePenNib,
  onChangePressureSensitivity,
  onChangeHighlightOpacity,
  onChangeHighlightStyle,
  onToggleHighlightBehindText,
  onToggleHighlightAutoFit,
  onChangeEraserMode,
  onChangeEraserSize,
  onChangeEraserTarget,
  onTogglePalmRejection,
  onOpenVoiceReader,
  onExecRichCommand,
  onInsertTable,
  onOpenChartModal,
  onUploadImageInline,
  onUploadImageNewNote,
  onUploadPdf,
  onCyclePaper,
  onChangePaperStyle,
  onOpenPageFormatModal,
  onUndoStroke,
  onRedoStroke,
  onToggleCropPageBg,
  onOpenPageImageEditor,
  onAddBlankPage,
  onOpenStudyHub,
  onOpenFontManager,
  onOpenHandwritingConvert,
  onStartLiveHandwriting,
  onStartAudioRecording,
  onStartSnip,
  onOpenClearEditsModal,
  onAddPageTextAnnotation,
  onOpenExportModal,
  onOpenPrintPreview,
  onOpenCustomModal,
  onOpenMobileModal,
  onOpenUpdateModal,
  onToggleAiFloating,
  onToggleAiPaused,
  aiDisplayMode = 'animated',
  onToggleAiDisplayMode,
  screenOrientation = 'system',
  onChangeScreenOrientation,
  onOpenHyperlinkPrompt,
  onTriggerAiAction,
  onUpdateShortcuts,
  formatPainterActive = false,
  onToggleFormatPainter,
  onOpenContentGenerator,
  onOpenStickerPicker,
  onOpenAiCompanionSettings,
  viewMode = 'normal',
  onChangeViewMode,
  stopwatchRunning = false,
  stopwatchHasStarted = false,
  stopwatchDisplaySec = 0,
  onOpenStopwatchModal,
  onToggleStopwatchRun,
  onSaveStopwatch,
  onToolbarActivity,
  onDownloadUserGuide,
  onOpenUserGuideInApp,
  onOpenPdfSearch,
  iconSize = 'medium',
  onChangeIconSize,
}) => {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [editingShortcuts, setEditingShortcuts] = useState(false);
  const [menuBounds, setMenuBounds] = useState<{ left: number; top: number; maxHeight: number }>({
    left: 12,
    top: 96,
    maxHeight: 420,
  });
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const triggerRefs = useRef<Partial<Record<Exclude<MenuKey, null>, HTMLButtonElement | null>>>({});
  const shortcutRefs = useRef<{
    pen: HTMLButtonElement | null;
    highlighter: HTMLButtonElement | null;
    eraser: HTMLButtonElement | null;
  }>({
    pen: null,
    highlighter: null,
    eraser: null,
  });
  const styleAnchorRef = useRef<'default' | 'pen' | 'highlighter'>('default');

  const computeMenuBounds = (key: Exclude<MenuKey, null>) => {
    const anchorEl =
      key === 'style' && styleAnchorRef.current === 'pen'
        ? shortcutRefs.current.pen || triggerRefs.current.style
        : key === 'style' && styleAnchorRef.current === 'highlighter'
          ? shortcutRefs.current.highlighter || triggerRefs.current.style
          : key === 'eraser'
            ? shortcutRefs.current.eraser || triggerRefs.current.eraser || triggerRefs.current.tools
            : triggerRefs.current[key] ||
              (key === 'style' ? triggerRefs.current.tools : null) ||
              toolbarRef.current;
    const widthPx =
      key === 'style' || key === 'eraser' ? Math.min(320, window.innerWidth - 16) : 264;
    if (!anchorEl) {
      setMenuBounds({
        left: 12,
        top: 96,
        maxHeight: Math.max(220, window.innerHeight - 112),
      });
      return;
    }
    const r = anchorEl.getBoundingClientRect();
    const rawLeft = r.left;
    const clampedLeft = Math.max(8, Math.min(window.innerWidth - widthPx - 8, rawLeft));
    const top = Math.max(8, Math.min(window.innerHeight - 180, r.bottom + 6));
    const maxHeight = Math.max(200, window.innerHeight - top - 12);
    setMenuBounds({ left: clampedLeft, top, maxHeight });
  };

  useEffect(() => {
    if (!openMenu) return;
    computeMenuBounds(openMenu);
    const onResize = () => computeMenuBounds(openMenu);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [openMenu]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setEditingShortcuts(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setEditingShortcuts(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const toggleMenu = (key: MenuKey) => {
    setEditingShortcuts(false);
    setOpenMenu((prev) => {
      const next = prev === key ? null : key;
      if (next) computeMenuBounds(next);
      return next;
    });
  };

  const toggleShortcut = (id: ToolbarShortcutId) => {
    if (shortcuts.includes(id)) {
      if (shortcuts.length <= 3) return;
      onUpdateShortcuts(shortcuts.filter((s) => s !== id));
    } else if (shortcuts.length < 10) {
      onUpdateShortcuts([...shortcuts, id]);
    }
  };

  // Proportional icon & spacing scaling (Pequeno 70%, Médio 100%, Grande 120%)
  const iconScale = ICON_SCALE_MAP[iconSize];
  const svgIconPx = Math.round(16 * iconScale);
  const tbScale =
    iconSize === 'small'
      ? {
          btn: 'min-h-[28px] min-w-[28px] gap-1 rounded-md px-1.5 text-[11px]',
          trigger: 'min-h-[28px] gap-1 rounded-md px-2 text-[11px]',
          iconCls: 'h-3 w-3 shrink-0',
          smallIconCls: 'h-2.5 w-2.5 shrink-0',
          chevronCls: 'h-2.5 w-2.5 opacity-70 shrink-0',
          barPad: 'px-2 py-1.5',
          barGap: 'gap-1',
          groupGap: 'gap-0.5',
          rightGap: 'gap-1',
          miniBtn: 'h-5 w-5',
        }
      : iconSize === 'large'
        ? {
            btn: 'min-h-[44px] min-w-[44px] gap-2 rounded-xl px-2.5 text-[13px]',
            trigger: 'min-h-[44px] gap-2 rounded-xl px-3 text-[13px]',
            iconCls: 'h-5 w-5 shrink-0',
            smallIconCls: 'h-[17px] w-[17px] shrink-0',
            chevronCls: 'h-3.5 w-3.5 opacity-70 shrink-0',
            barPad: 'px-4 py-2.5',
            barGap: 'gap-2.5',
            groupGap: 'gap-1.5',
            rightGap: 'gap-2',
            miniBtn: 'h-7 w-7',
          }
        : {
            btn: 'min-h-[36px] min-w-[36px] gap-1.5 rounded-lg px-2 text-xs',
            trigger: 'min-h-[36px] gap-1.5 rounded-lg px-2.5 text-xs',
            iconCls: 'h-4 w-4 shrink-0',
            smallIconCls: 'h-3.5 w-3.5 shrink-0',
            chevronCls: 'h-3 w-3 opacity-70 shrink-0',
            barPad: 'px-3 py-2',
            barGap: 'gap-2',
            groupGap: 'gap-1',
            rightGap: 'gap-1.5',
            miniBtn: 'h-6 w-6',
          };

  const renderShortcutButton = (id: ToolbarShortcutId) => {
    const isActiveTool = activeTool === id;
    const baseBtn = `${tbScale.btn} flex items-center justify-center font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActiveTool
        ? 'bg-[var(--accent-primary)] text-white shadow-sm'
        : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
    }`;

    switch (id) {
      case 'cursor':
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTool('cursor')}
            className={baseBtn}
            title="Selecionar / Rolar (selecione, mova e redimensione itens; segure 2s para editar ou colar/adicionar)"
          >
            <MousePointer className={tbScale.iconCls} />
          </button>
        );
      case 'text':
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTool('text')}
            className={baseBtn}
            title="Modo Texto Rico (digitar no editor ou selecionar texto do PDF)"
          >
            <svg
              width={svgIconPx}
              height={svgIconPx}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={tbScale.iconCls}
              aria-hidden="true"
            >
              <path d="M4 6h10" />
              <path d="M9 6v12" />
              <path d="M6.5 18h5" />
              <path d="M18 5v14" />
              <path d="M16 5h4" />
              <path d="M16 19h4" />
            </svg>
            <span className="hidden md:inline">Texto</span>
          </button>
        );
      case 'pen':
        return (
          <button
            key={id}
            ref={(el) => {
              shortcutRefs.current.pen = el;
            }}
            type="button"
            onClick={() => {
              if (activeTool === 'pen') {
                styleAnchorRef.current = 'pen';
                toggleMenu('style');
              } else {
                onSelectTool('pen');
                setOpenMenu(null);
              }
            }}
            className={baseBtn}
            title="Caneta S-Pen (1º clique ativa; 2º clique abre estilo, lápis, pincel, espessura e cor)"
          >
            <Pen className={tbScale.iconCls} />
            <span className="hidden md:inline">Caneta</span>
          </button>
        );
      case 'highlighter':
        return (
          <button
            key={id}
            ref={(el) => {
              shortcutRefs.current.highlighter = el;
            }}
            type="button"
            onClick={() => {
              if (activeTool === 'highlighter') {
                styleAnchorRef.current = 'highlighter';
                toggleMenu('style');
              } else {
                onSelectTool('highlighter');
                setOpenMenu(null);
              }
            }}
            className={baseBtn}
            title="Marca-texto Stylus (1º clique ativa; 2º clique abre cores, transparência e estilo)"
          >
            <svg
              width={svgIconPx}
              height={svgIconPx}
              viewBox="0 0 24 24"
              fill="none"
              className={tbScale.iconCls}
              aria-hidden="true"
            >
              <rect
                x="3"
                y="18.5"
                width="18"
                height="3.5"
                rx="1.2"
                fill={
                  isActiveTool
                    ? '#fde047'
                    : penColor === '#0f172a'
                      ? '#facc15'
                      : penColor
                }
                fillOpacity="0.92"
              />
              <path
                d="M14.5 3.5l5 5-8.6 8.6-5-5 8.6-8.6z"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d="M5.9 12.1L4 16.5l3.2 1.2 3.7-.6"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hidden lg:inline">Marca-texto</span>
          </button>
        );
      case 'eraser':
        return (
          <button
            key={id}
            ref={(el) => {
              shortcutRefs.current.eraser = el;
            }}
            type="button"
            onClick={() => {
              if (activeTool === 'eraser') {
                toggleMenu('eraser');
              } else {
                onSelectTool('eraser');
                setOpenMenu(null);
              }
            }}
            className={baseBtn}
            title="Borracha (1º clique ativa; 2º clique abre modo Área/Traço, tamanho e filtro Caneta/Marca-texto)"
          >
            <Eraser className={tbScale.iconCls} />
            <span className="hidden lg:inline">Borracha</span>
          </button>
        );
      case 'undo':
        return (
          <div key={id} className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndoStroke}
              className={`${baseBtn} disabled:opacity-35 disabled:pointer-events-none`}
              title="Desfazer último movimento (Ctrl+Z)"
            >
              <Undo2 className={tbScale.iconCls} />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedoStroke}
              className={`${baseBtn} disabled:opacity-35 disabled:pointer-events-none`}
              title="Refazer movimento (Ctrl+Y)"
            >
              <Redo2 className={tbScale.iconCls} />
            </button>
          </div>
        );
      case 'shape-rect':
        return (
          <button key={id} type="button" onClick={() => onSelectTool('shape-rect')} className={baseBtn} title="Retângulo">
            <Square className={tbScale.iconCls} />
          </button>
        );
      case 'shape-arrow':
        return (
          <button key={id} type="button" onClick={() => onSelectTool('shape-arrow')} className={baseBtn} title="Seta">
            <ArrowRight className={tbScale.iconCls} />
          </button>
        );
      case 'textbox':
        return (
          <button key={id} type="button" onClick={() => onSelectTool('textbox')} className={baseBtn} title="Nota flutuante no PDF">
            <StickyNote className={tbScale.iconCls} />
          </button>
        );
      case 'bold':
        return (
          <button
            key={id}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onExecRichCommand('bold')}
            className={baseBtn}
            title="Negrito"
          >
            <Bold className={tbScale.iconCls} />
          </button>
        );
      case 'highlight-text':
        return (
          <button
            key={id}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onExecRichCommand('hiliteColor', hexToRgba(penColor, highlightOpacity))}
            className={baseBtn}
            title="Grifar texto selecionado"
          >
            <span
              className="font-bold underline decoration-4 px-0.5 rounded-xs"
              style={{ textDecorationColor: penColor }}
            >
              A
            </span>
          </button>
        );
      case 'table':
        return (
          <button key={id} type="button" onClick={onInsertTable} className={baseBtn} title="Inserir tabela">
            <Table2 className={tbScale.iconCls} />
          </button>
        );
      case 'chart':
        return (
          <button key={id} type="button" onClick={onOpenChartModal} className={baseBtn} title="Inserir gráfico">
            <BarChart3 className={tbScale.iconCls} />
          </button>
        );
      case 'image':
        return (
          <button key={id} type="button" onClick={onUploadImageInline} className={baseBtn} title="Inserir imagem">
            <ImagePlus className={tbScale.iconCls} />
          </button>
        );
      case 'pdf':
        return (
          <button key={id} type="button" onClick={onUploadPdf} className={baseBtn} title="Importar PDF">
            <FileUp className={tbScale.iconCls} />
          </button>
        );
      case 'paper':
        return (
          <button
            key={id}
            type="button"
            onClick={onOpenPageFormatModal}
            className={baseBtn}
            title={`Formatação de página (${paperStyle})`}
          >
            <LayoutTemplate className={tbScale.iconCls} />
          </button>
        );
      case 'audio':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={() => onSelectTool('audio')}
            className={baseBtn}
            title="Adicionar gravação de áudio no PDF (toque na página)"
          >
            <Mic className={tbScale.iconCls} />
          </button>
        );
      case 'snip':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={onStartSnip}
            className={baseBtn}
            title="Ferramenta de Captura / Recorte de texto e imagem"
          >
            <Scissors className={tbScale.iconCls} />
          </button>
        );
      case 'handwriting-live':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={onStartLiveHandwriting}
            className={baseBtn}
            title="Escrita à mão simultânea com S-Pen (clique na folha para iniciar)"
          >
            <PenTool className={tbScale.iconCls} />
          </button>
        );
      case 'new-page':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={onAddBlankPage}
            className={baseBtn}
            title="Nova Página em Branco"
          >
            <FilePlus2 className={tbScale.iconCls} />
            <span className="hidden xl:inline">Nova Pág.</span>
          </button>
        );
      case 'bookmark':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={() => onSelectTool('bookmark')}
            className={baseBtn}
            title="Inserir Marcador no PDF ou texto para acesso rápido"
          >
            <Bookmark className={tbScale.iconCls} />
          </button>
        );
      case 'format-painter':
        return (
          <button
            key={id}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onToggleFormatPainter?.()}
            className={`${tbScale.btn} flex items-center justify-center font-medium transition-colors whitespace-nowrap shrink-0 ${
              formatPainterActive
                ? 'bg-[var(--accent-primary)] text-white shadow-sm ring-2 ring-[var(--accent-primary)]/40'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
            }`}
            title={
              formatPainterActive
                ? 'Pincel de Formatação ativo: selecione textos para aplicar continuamente. Clique para desativar e resetar.'
                : 'Copiar e colar formatação (Pincel): selecione um texto e clique para copiar o estilo'
            }
          >
            <Paintbrush className={tbScale.iconCls} />
            <span className="hidden lg:inline">
              {formatPainterActive ? 'Pincel Ativo' : 'Pincel'}
            </span>
          </button>
        );
      case 'sticker':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={() => onOpenStickerPicker?.()}
            className={baseBtn}
            title="Adicionar figurinhas 2D simples (ícones, setas, formas e carinhas)"
          >
            <Smile className={tbScale.iconCls} />
          </button>
        );
      case 'shape-interpret':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={() => onSelectTool('shape-interpret')}
            className={baseBtn}
            title="Interpretação de Traço: desenhe com a S-Pen e converta em figura 2D de linhas"
          >
            <Shapes className={tbScale.iconCls} />
          </button>
        );
      case 'pdf-search':
        return (
          <button
            key={id}
            type="button"
            disabled={!hasActiveNote}
            onClick={() => onOpenPdfSearch?.()}
            className={`${baseBtn} disabled:opacity-35 disabled:pointer-events-none`}
            title="Buscar palavra ou frase dentro do PDF (Ctrl+F)"
          >
            <Search className={tbScale.iconCls} />
            <span className="hidden xl:inline">Buscar</span>
          </button>
        );
      default:
        return null;
    }
  };

  const menuTriggerCls = (active: boolean) =>
    `${tbScale.trigger} flex items-center border font-medium transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
        : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
    }`;

  const menuItemCls =
    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-40 disabled:pointer-events-none transition-colors';

  const renderPopoverHeader = (label: string, onHideOrClose: () => void) => (
    <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-1 pb-1.5">
      <span className="truncate font-display text-[11px] font-semibold text-[var(--text-primary)]">
        {label}
      </span>
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onHideOrClose}
          title="Ocultar janela do menu"
          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onHideOrClose}
          title="Fechar janela do menu"
          className="flex h-6 w-6 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div
      ref={toolbarRef}
      onPointerMove={() => onToolbarActivity?.()}
      onPointerDown={() => onToolbarActivity?.()}
      onTouchStart={() => onToolbarActivity?.()}
      className={`relative border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] ${tbScale.barPad}`}
    >
      <div className={`flex flex-wrap items-center justify-between ${tbScale.barGap}`}>
        {/* Left: Essential Fast-Access Tools + Format Painter + Compact Pen/Highlighter Style Trigger */}
        <div className={`flex flex-wrap items-center ${tbScale.groupGap}`}>
          {shortcuts.map((id) => renderShortcutButton(id))}

          {!shortcuts.includes('format-painter') && onToggleFormatPainter && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onToggleFormatPainter}
              title={
                formatPainterActive
                  ? 'Pincel de Formatação ativo: selecione textos para aplicar estilo continuamente. Clique para desativar e resetar.'
                  : 'Pincel de Formatação (Copiar e Colar Formatação): selecione um texto e clique para copiar o estilo'
              }
              className={`${tbScale.trigger} flex items-center border font-medium transition-colors whitespace-nowrap shrink-0 ${
                formatPainterActive
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
              }`}
            >
              <Paintbrush className={tbScale.smallIconCls} />
              <span className="hidden xl:inline">
                {formatPainterActive ? 'Pincel Ativo' : 'Pincel'}
              </span>
            </button>
          )}

          {/* Subtle active status indicator only when Só S-Pen mode is turned ON */}
          {palmRejection && (
            <button
              type="button"
              onClick={onTogglePalmRejection}
              title="Modo Só S-Pen ativo (toque humano ignorado). Clique para voltar ao toque livre."
              className={`ml-1 ${tbScale.trigger} flex items-center border border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)] whitespace-nowrap shrink-0`}
            >
              <PenTool className={tbScale.smallIconCls} />
              <span>Só S-Pen</span>
            </button>
          )}
        </div>

        {/* Right: Clean Functional Category Menus */}
        <div className={`flex flex-wrap items-center ${tbScale.rightGap}`}>
          {/* 1. Ferramentas (S-Pen, Formas, Marca-texto, Palm Rejection) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.tools = el;
              }}
              type="button"
              onClick={() => toggleMenu('tools')}
              className={menuTriggerCls(openMenu === 'tools')}
              title="Caneta S-Pen, formas, marca-texto e bloqueio de toque humano"
            >
              <Wrench className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
              <span>Ferramentas</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'tools' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[274px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Ferramentas S-Pen & PDF', () => setOpenMenu(null))}
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Caneta S-Pen &amp; PDF
                </p>
                <button
                  type="button"
                  title="Escrever e desenhar livremente com a caneta S-Pen"
                  onClick={() => {
                    onSelectTool('pen');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Pen className="h-3.5 w-3.5" /> Caneta Stylus</span>
                  {activeTool === 'pen' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  title="Destacar trechos com cores, transparência e ajuste ao texto"
                  onClick={() => {
                    styleAnchorRef.current = 'default';
                    onSelectTool('highlighter');
                    setOpenMenu('style');
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Highlighter className="h-3.5 w-3.5" /> Marca-texto (cores e opacidade)</span>
                  {activeTool === 'highlighter' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  title="Apagar por traço inteiro ou por área filtrando caneta e marca-texto"
                  onClick={() => {
                    onSelectTool('eraser');
                    setOpenMenu('eraser');
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Eraser className="h-3.5 w-3.5" /> Borracha (Área / Traço / Filtros)</span>
                  {activeTool === 'eraser' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  title="Inserir nota adesiva minimizada com cor e texto editáveis"
                  onClick={() => {
                    onSelectTool('textbox');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><StickyNote className="h-3.5 w-3.5" /> Nota Adesiva (Post-it)</span>
                  {activeTool === 'textbox' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Escrever à mão com S-Pen e converter em caixa de texto digital ao vivo"
                  onClick={() => {
                    onStartLiveHandwriting();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><PenTool className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Escrita S-Pen Simultânea</span>
                  {activeTool === 'handwriting-live' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Desenhar um esboço com a S-Pen e converter em figura 2D somente de linhas"
                  onClick={() => {
                    onSelectTool('shape-interpret');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Shapes className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Interpretação de Traço (2D)</span>
                  {activeTool === 'shape-interpret' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Converter riscos de caligrafia já desenhados na folha em texto digital"
                  onClick={() => {
                    onOpenHandwritingConvert();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Converter Traços Existentes</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Recortar região da página para extrair texto OCR, traduzir ou copiar imagem"
                  onClick={() => {
                    onStartSnip();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Scissors className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Captura OCR / Recorte (Snip)</span>
                  {activeTool === 'snip' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                {onOpenPdfSearch && (
                  <button
                    type="button"
                    disabled={!hasActiveNote}
                    title="Localizar palavras ou trechos dentro do PDF e anotações (Ctrl+F)"
                    onClick={() => {
                      onOpenPdfSearch();
                      setOpenMenu(null);
                    }}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2"><Search className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Buscar Palavra no PDF</span>
                    <span className="font-mono-nums text-[10px] text-[var(--text-secondary)]">Ctrl+F</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Gravar explicação em áudio e posicionar ícone reproduzível sobre a página"
                  onClick={() => {
                    onSelectTool('audio');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Mic className="h-3.5 w-3.5 text-red-500" /> Pin de Áudio Explicativo</span>
                  {activeTool === 'audio' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Adicionar marcador colorido em um ponto da página para acesso rápido"
                  onClick={() => {
                    onSelectTool('bookmark');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Bookmark className="h-3.5 w-3.5 text-rose-500" /> Marcador no Texto / PDF</span>
                  {activeTool === 'bookmark' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Formas &amp; Traço
                </p>
                <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                  <button
                    type="button"
                    title="Desenhar retângulo preciso na folha"
                    onClick={() => {
                      onSelectTool('shape-rect');
                      setOpenMenu(null);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] ${
                      activeTool === 'shape-rect'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <Square className="h-3.5 w-3.5" />
                    Retângulo
                  </button>
                  <button
                    type="button"
                    title="Desenhar círculo ou elipse na folha"
                    onClick={() => {
                      onSelectTool('shape-circle');
                      setOpenMenu(null);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] ${
                      activeTool === 'shape-circle'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <Circle className="h-3.5 w-3.5" />
                    Círculo
                  </button>
                  <button
                    type="button"
                    title="Desenhar seta reta direcional"
                    onClick={() => {
                      onSelectTool('shape-arrow');
                      setOpenMenu(null);
                    }}
                    className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] ${
                      activeTool === 'shape-arrow'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                    Seta
                  </button>
                </div>

                <button
                  type="button"
                  title="Ajustar cor, espessura e transparência do traço"
                  onClick={() => {
                    styleAnchorRef.current = 'default';
                    setOpenMenu('style');
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: penColor }}
                    />
                    Cor, Espessura &amp; Transparência
                  </span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <button
                  type="button"
                  title="Ativa ou desativa rejeição de palma para escrever apenas com a S-Pen"
                  onClick={() => {
                    onTogglePalmRejection();
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2">
                    {palmRejection ? <PenTool className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> : <Hand className="h-3.5 w-3.5" />}
                    Modo Só S-Pen (ignorar toque)
                  </span>
                  <span className={`text-[11px] font-semibold ${palmRejection ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}`}>
                    {palmRejection ? 'Ativo' : 'Off'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* 2. Edição (Página, Imagem, PDF, Voz IA, Edital) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.edit = el;
              }}
              type="button"
              onClick={() => toggleMenu('edit')}
              className={menuTriggerCls(openMenu === 'edit')}
              title="Edições de página, imagem, leitura por voz e edital"
            >
              <Sliders className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
              <span>Edição</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'edit' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[274px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Edição & Documento', () => setOpenMenu(null))}
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Histórico de Movimentos
                </p>
                <button
                  type="button"
                  disabled={!canUndo}
                  title="Desfaz o último traço ou edição realizada na página"
                  onClick={() => {
                    onUndoStroke();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Undo2 className="h-3.5 w-3.5" /> Desfazer Último Movimento</span>
                  <span className="font-mono-nums text-[10px] text-[var(--text-secondary)]">Ctrl+Z</span>
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  title="Refaz o último movimento desfeito"
                  onClick={() => {
                    onRedoStroke();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Redo2 className="h-3.5 w-3.5" /> Refazer Movimento</span>
                  <span className="font-mono-nums text-[10px] text-[var(--text-secondary)]">Ctrl+Y</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Adiciona uma nova página em branco ao final do documento"
                  onClick={() => {
                    onAddBlankPage();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Plus className="h-3.5 w-3.5" /> Nova Página em Branco</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Imagem do PDF / Página
                </p>
                <button
                  type="button"
                  disabled={!canEditPageImage}
                  title="Recortar a imagem de fundo da página selecionada"
                  onClick={() => {
                    onToggleCropPageBg();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Crop className="h-3.5 w-3.5" /> Recortar Imagem na Página</span>
                  {croppingPageBg && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  disabled={!canEditPageImage}
                  title="Abrir imagem da página em nova aba para brilho, contraste e ajustes"
                  onClick={() => {
                    onOpenPageImageEditor();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><SlidersHorizontal className="h-3.5 w-3.5" /> Editor Avançado (Nova Aba)</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Estudo, Escrita &amp; Áudio
                </p>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Converter riscos de escrita S-Pen em texto digital formatado"
                  onClick={() => {
                    onOpenHandwritingConvert();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Converter Escrita S-Pen</span>
                </button>
                <button
                  type="button"
                  title="Abrir planejamento de hoje, cronômetro e vínculo com edital"
                  onClick={() => {
                    onOpenStudyHub?.('edital');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Link2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Planejamento &amp; Edital</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Ouvir o conteúdo principal do PDF narrado em voz natural pela I.A."
                  onClick={() => {
                    onOpenVoiceReader();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Volume2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Leitor por Voz IA (Ouvir)</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Remover riscos, textos, imagens ou áudios da página atual ou de todo o PDF"
                  onClick={() => {
                    onOpenClearEditsModal();
                    setOpenMenu(null);
                  }}
                  className={`${menuItemCls} text-red-600`}
                >
                  <span className="flex items-center gap-2"><Trash2 className="h-3.5 w-3.5" /> Limpar Edições (Pág. ou PDF)...</span>
                </button>
              </div>
            )}
          </div>

          {/* 3. Formatação (Texto Rico + Fundo do Papel) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.format = el;
              }}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => toggleMenu('format')}
              className={menuTriggerCls(openMenu === 'format')}
              title="Formatação de texto e estilo da folha"
            >
              <Type className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
              <span>Formatação</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'format' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[274px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Formatação & Página', () => setOpenMenu(null))}

                {onToggleFormatPainter && (
                  <>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onToggleFormatPainter();
                        setOpenMenu(null);
                      }}
                      title={
                        formatPainterActive
                          ? 'Desativar e resetar Pincel de Formatação'
                          : 'Copiar formatação do texto selecionado e aplicar continuamente nas próximas seleções'
                      }
                      className={`${menuItemCls} ${
                        formatPainterActive
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                          : ''
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Paintbrush className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        Pincel de Formatação (Copiar/Colar)
                      </span>
                      <span className="text-[10px] font-semibold text-[var(--accent-primary)]">
                        {formatPainterActive ? 'Ativo' : 'Usar'}
                      </span>
                    </button>
                    <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                  </>
                )}

                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Texto Rico
                </p>
                <div className="grid grid-cols-4 gap-1 px-1 pb-1.5">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onExecRichCommand('bold')}
                    className="flex h-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-xs font-bold hover:bg-[var(--bg-surface-muted)]"
                    title="Aplicar ou remover negrito no texto selecionado"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onExecRichCommand('italic')}
                    className="flex h-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-surface-muted)]"
                    title="Aplicar ou remover itálico no texto selecionado"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onExecRichCommand('underline')}
                    className="flex h-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-xs hover:bg-[var(--bg-surface-muted)]"
                    title="Sublinhar o texto selecionado"
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onExecRichCommand('hiliteColor', hexToRgba(penColor, highlightOpacity))}
                    className="flex h-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-xs font-bold hover:bg-[var(--bg-surface-muted)]"
                    title="Grifar o texto selecionado com a cor atual"
                  >
                    <span className="underline decoration-4" style={{ textDecorationColor: penColor }}>
                      A
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  title="Transformar parágrafo em título de seção (H2)"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onExecRichCommand('formatBlock', 'H2');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><span className="w-4 text-center font-bold">H2</span> Título de Seção</span>
                </button>
                <button
                  type="button"
                  title="Criar lista com marcadores"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onExecRichCommand('insertUnorderedList');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><List className="h-3.5 w-3.5" /> Lista com Marcadores</span>
                </button>
                <button
                  type="button"
                  title="Formatar texto como bloco de citação destacada"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onExecRichCommand('formatBlock', 'BLOCKQUOTE');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Quote className="h-3.5 w-3.5" /> Bloco de Citação</span>
                </button>
                {onOpenHyperlinkPrompt && (
                  <button
                    type="button"
                    disabled={!hasActiveNote}
                    title="Vincular palavra ou trecho a um site ou aplicativo com título personalizado"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onOpenHyperlinkPrompt();
                      setOpenMenu(null);
                    }}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2"><Link2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Inserir Hiperlink com Nome</span>
                  </button>
                )}

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Fontes de Escrita
                </p>
                <button
                  type="button"
                  title="Importar fontes externas (.ttf/.otf/.woff) e escolher fonte padrão"
                  onClick={() => {
                    onOpenFontManager();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Type className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span className="truncate">{activeFontName}</span>
                  </span>
                  <span className="text-[10px] font-semibold text-[var(--accent-primary)] shrink-0">Importar</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Formatação da Página
                </p>
                <button
                  type="button"
                  title="Personalizar folha, linhas, espaçamento, tamanho e orientação"
                  onClick={() => {
                    onOpenPageFormatModal();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2 font-medium text-[var(--accent-primary)]">
                    <LayoutTemplate className="h-3.5 w-3.5" />
                    Modelos, Linhas &amp; Espaçamento...
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-1 px-1 pt-1">
                  {PAPER_OPTIONS.slice(0, 8).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      title={`Aplicar modelo de folha ${opt.label}`}
                      onClick={() => {
                        onChangePaperStyle(opt.id);
                        setOpenMenu(null);
                      }}
                      className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        paperStyle === opt.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  title="Abrir catálogo completo com todos os modelos de papel"
                  onClick={() => {
                    onOpenPageFormatModal();
                    setOpenMenu(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-dashed border-[var(--border-hairline)] px-2 py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                >
                  Ver todos os {PAPER_OPTIONS.length} modelos (Oxford, Planners, Diários...)
                </button>
              </div>
            )}
          </div>

          {/* 4. Adicionar (Tabela, Gráfico, Imagem, PDF, Edital) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.add = el;
              }}
              type="button"
              onClick={() => toggleMenu('add')}
              className={menuTriggerCls(openMenu === 'add')}
              title="Inserir tabelas, gráficos, imagens, PDFs ou edital"
            >
              <PlusCircle className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
              <span>Adicionar</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'add' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[278px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Adicionar Elementos & Arquivos', () => setOpenMenu(null))}
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Inserir na Página / PDF
                </p>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Inserir figurinhas 2D (ícones, setas, formas geométricas e carinhas)"
                  onClick={() => {
                    onOpenStickerPicker?.();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Smile className="h-3.5 w-3.5 text-amber-500" /> Figurinha (Ícones, Formas, Carinhas)</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Desenhar um traço simples com a S-Pen e transformar automaticamente em desenho 2D de linhas"
                  onClick={() => {
                    onSelectTool('shape-interpret');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Shapes className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Interpretação de Traço (S-Pen → 2D)</span>
                  {activeTool === 'shape-interpret' && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Gravar áudio explicativo e posicionar ícone tocável na página"
                  onClick={() => {
                    onStartAudioRecording();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Mic className="h-3.5 w-3.5 text-red-500" /> Gravar Áudio na Página</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Escrever à mão com S-Pen e converter em texto digital em tempo real"
                  onClick={() => {
                    onStartLiveHandwriting();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><PenTool className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Escrita S-Pen Simultânea</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Adicionar nota adesiva minimizada com cor e conteúdo editáveis"
                  onClick={() => {
                    onAddPageTextAnnotation('postit');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><StickyNote className="h-3.5 w-3.5 text-amber-500" /> Nota Adesiva (Post-it)</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Adicionar texto livre digitado sobre a página"
                  onClick={() => {
                    onAddPageTextAnnotation('free-text');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Type className="h-3.5 w-3.5" /> Texto Livre no Arquivo</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Inserir caixa de texto com borda, fundo e tamanho editáveis"
                  onClick={() => {
                    onAddPageTextAnnotation('text-box');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Square className="h-3.5 w-3.5" /> Caixa de Texto</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Inserir tabela editável no editor de notas"
                  onClick={() => {
                    onInsertTable();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Table2 className="h-3.5 w-3.5" /> Inserir Tabela</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Criar e inserir gráfico visual de barras, linhas ou pizza"
                  onClick={() => {
                    onOpenChartModal();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><BarChart3 className="h-3.5 w-3.5" /> Inserir Gráfico</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Inserir imagem da galeria diretamente sobre a página"
                  onClick={() => {
                    onUploadImageInline();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><ImagePlus className="h-3.5 w-3.5" /> Inserir Imagem na Folha</span>
                </button>
                <button
                  type="button"
                  title="Importar fontes personalizadas de caligrafia ou leitura"
                  onClick={() => {
                    onOpenFontManager();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><FileUp className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Importar Fonte de Escrita</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Importar Arquivos
                </p>
                <button
                  type="button"
                  title="Importar arquivo PDF ou texto para estudar e anotar"
                  onClick={() => {
                    onUploadPdf();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><FileUp className="h-3.5 w-3.5" /> Importar PDF ou Texto</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Adicionar marcador colorido em uma região do PDF"
                  onClick={() => {
                    onSelectTool('bookmark');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Bookmark className="h-3.5 w-3.5 text-rose-500" /> Marcador no PDF</span>
                </button>
                <button
                  type="button"
                  title="Criar novo documento a partir de uma imagem"
                  onClick={() => {
                    onUploadImageNewNote();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><FilePlus className="h-3.5 w-3.5" /> Importar Imagem (Caderno)</span>
                </button>
              </div>
            )}
          </div>

          {/* 5. Estudos & Edital (O que tem pra hoje?, Cronômetro, Edital Unificado) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.edital = el;
              }}
              type="button"
              onClick={() => toggleMenu('edital')}
              className={menuTriggerCls(openMenu === 'edital')}
              title="Planejamento de hoje, cronômetro de estudo e Edital de Concurso em um único lugar"
            >
              <CalendarDays className={`${tbScale.smallIconCls} text-violet-600 dark:text-violet-400`} />
              <span>Estudos &amp; Edital</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'edital' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[280px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Central de Estudos & Edital', () => setOpenMenu(null))}
                <button
                  type="button"
                  title="Ver matérias e assuntos de hoje (Concluído, Pendente, Revisar e Onde achar)"
                  onClick={() => {
                    onOpenStudyHub?.('today');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><CalendarDays className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> O que tem pra hoje?</span>
                </button>
                <button
                  type="button"
                  title="Ler edital PDF, cadastrar edital manual, vincular pastas/PDFs e acompanhar desempenho"
                  onClick={() => {
                    onOpenStudyHub?.('edital');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Award className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" /> Edital, Arquivos &amp; Desempenho</span>
                </button>
              </div>
            )}
          </div>

          {/* 5B. Cronometrar Estudo (Acesso Rápido na Barra; transforma-se em relógio minimalista ao iniciar) */}
          {onOpenStopwatchModal && (
            stopwatchHasStarted ? (
              <div className={`${tbScale.trigger} flex items-center border border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)] shrink-0`}>
                <button
                  type="button"
                  onClick={onOpenStopwatchModal}
                  title="Abrir configurações e detalhes do cronômetro"
                  className="flex items-center gap-1.5 whitespace-nowrap hover:underline"
                >
                  <Timer className={tbScale.smallIconCls} />
                  <span className="font-mono-nums">{formatDurationClock(stopwatchDisplaySec)}</span>
                </button>
                {onToggleStopwatchRun && (
                  <button
                    type="button"
                    onClick={onToggleStopwatchRun}
                    title={stopwatchRunning ? 'Pausar cronômetro' : 'Retomar cronômetro'}
                    className={`flex ${tbScale.miniBtn} items-center justify-center rounded-md hover:bg-black/10 dark:hover:bg-white/10`}
                  >
                    {stopwatchRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </button>
                )}
                {onSaveStopwatch && (
                  <button
                    type="button"
                    onClick={onSaveStopwatch}
                    title="Registrar e salvar tempo estudado neste documento"
                    className={`flex ${tbScale.miniBtn} items-center justify-center rounded-md text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300`}
                  >
                    <Save className="h-3 w-3" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenStopwatchModal}
                className={menuTriggerCls(false)}
                title="Cronometrar Estudo neste documento (progressivo ou regressivo com alerta)"
              >
                <Timer className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
                <span className="hidden lg:inline">Cronometrar Estudo</span>
              </button>
            )
          )}

          {/* 5C. Modos de Visualização (Normal, Leitura, Tela Cheia) */}
          {onChangeViewMode && (
            <div className="relative">
              <button
                ref={(el) => {
                  triggerRefs.current.viewmode = el;
                }}
                type="button"
                onClick={() => toggleMenu('viewmode')}
                className={menuTriggerCls(openMenu === 'viewmode' || viewMode !== 'normal')}
                title="Modos de Visualização: Normal, Modo Leitura e Tela Cheia"
              >
                {viewMode === 'reading' ? (
                  <BookOpen className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
                ) : viewMode === 'normal' ? (
                  <Monitor className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
                ) : (
                  <Maximize className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
                )}
                <span className="hidden xl:inline">
                  {viewMode === 'reading'
                    ? 'Leitura'
                    : viewMode === 'fullscreen-visible'
                      ? 'Tela Cheia'
                      : viewMode === 'fullscreen-autohide'
                        ? 'Tela Cheia (5s)'
                        : 'Visualização'}
                </span>
                <ChevronDown className={tbScale.chevronCls} />
              </button>

              {openMenu === 'viewmode' && (
                <div
                  style={{
                    left: `${menuBounds.left}px`,
                    top: `${menuBounds.top}px`,
                    maxHeight: `${menuBounds.maxHeight}px`,
                  }}
                  className="fixed z-50 w-[280px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
                >
                  {renderPopoverHeader('Modo de Visualização', () => setOpenMenu(null))}
                  {(
                    [
                      {
                        id: 'normal',
                        label: 'Normal',
                        desc: 'Interface completa de edição e estudo',
                        icon: <Monitor className="h-3.5 w-3.5 text-[var(--accent-primary)]" />,
                      },
                      {
                        id: 'reading',
                        label: 'Modo Leitura',
                        desc: 'Tela focada apenas com zoom, páginas e fechar',
                        icon: <BookOpen className="h-3.5 w-3.5 text-emerald-600" />,
                      },
                      {
                        id: 'fullscreen-visible',
                        label: 'Tela Cheia (Barra Visível)',
                        desc: 'Mantém barra de ferramentas sempre no topo',
                        icon: <Maximize className="h-3.5 w-3.5 text-blue-600" />,
                      },
                      {
                        id: 'fullscreen-autohide',
                        label: 'Tela Cheia (Auto-ocultar 5s)',
                        desc: 'Oculta a barra após 5s sem uso na barra',
                        icon: <Maximize className="h-3.5 w-3.5 text-violet-600" />,
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChangeViewMode(opt.id);
                        setOpenMenu(null);
                      }}
                      className={menuItemCls}
                    >
                      <span className="flex items-start gap-2 min-w-0">
                        <span className="mt-0.5 shrink-0">{opt.icon}</span>
                        <span className="min-w-0">
                          <span className="block font-semibold">{opt.label}</span>
                          <span className="block text-[10px] text-[var(--text-secondary)]">
                            {opt.desc}
                          </span>
                        </span>
                      </span>
                      {viewMode === opt.id && (
                        <Check className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5D. Impressão & Visualização de Impressão */}
          {onOpenPrintPreview && (
            <button
              type="button"
              disabled={!hasActiveNote}
              onClick={onOpenPrintPreview}
              title="Visualizar impressão e imprimir documento"
              className={`${menuTriggerCls(false)} disabled:opacity-40 disabled:pointer-events-none`}
            >
              <Printer className={`${tbScale.smallIconCls} text-[var(--accent-primary)]`} />
              <span className="hidden lg:inline">Imprimir</span>
            </button>
          )}

          {/* 6. Assistência I.A. (Opção Permanente reunindo todas as ferramentas de IA + Gerador de Conteúdo) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.ai = el;
              }}
              type="button"
              onClick={() => toggleMenu('ai')}
              className={menuTriggerCls(openMenu === 'ai')}
              title="Assistência I.A. — Todas as ferramentas inteligentes para o seu estudo"
            >
              <Sparkles className={`${tbScale.smallIconCls} text-blue-600 dark:text-blue-400`} />
              <span>Assistência I.A.</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'ai' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[286px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Assistência I.A.', () => setOpenMenu(null))}
                <button
                  type="button"
                  title="Enviar 1 ou mais PDFs e instruir a I.A. a criar um novo documento PDF estruturado em aba à direita"
                  onClick={() => {
                    onOpenContentGenerator?.();
                    setOpenMenu(null);
                  }}
                  className={`${menuItemCls} bg-[var(--accent-soft)]/50 font-semibold text-[var(--accent-primary)]`}
                >
                  <span className="flex items-center gap-2"><Wand2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Gerador de Conteúdo (PDF)</span>
                </button>
                <div className="my-1.5 border-t border-[var(--border-hairline)]" />

                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Ferramentas de Inteligência Artificial
                </p>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Abrir janela de conversa com seu mascote de estudos"
                  onClick={() => {
                    onTriggerAiAction?.('open');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><MessageSquare className="h-3.5 w-3.5 text-blue-600" /> Abrir Assistente I.A. do PDF</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Ler o material do PDF e sugerir questões, revisões e tópicos"
                  onClick={() => {
                    onTriggerAiAction?.('suggestions');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Sugestões de Estudo (PDF)</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Ler a tela atual e explicar a atividade com cálculos passo a passo"
                  onClick={() => {
                    onTriggerAiAction?.('solve-activity');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Calculator className="h-3.5 w-3.5 text-emerald-600" /> Explicar Atividade &amp; Ler Tela</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Criar esquema visual / imagem explicativa do assunto selecionado"
                  onClick={() => {
                    onTriggerAiAction?.('visual-scheme');
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-violet-600" /> Criar Esquema / Imagem Explicativa</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Narrar texto principal do documento por voz inteligente"
                  onClick={() => {
                    onOpenVoiceReader();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Volume2 className="h-3.5 w-3.5 text-blue-500" /> Leitor por Voz I.A.</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Escrever à mão com S-Pen e converter simultaneamente em caixa de texto"
                  onClick={() => {
                    onStartLiveHandwriting();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><PenTool className="h-3.5 w-3.5 text-indigo-600" /> Escrita S-Pen Simultânea</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Reconhecer escrita à mão existente na folha e transformar em texto"
                  onClick={() => {
                    onOpenHandwritingConvert();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-cyan-600" /> Converter Traços em Texto</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Recortar região da página para ler texto OCR ou traduzir"
                  onClick={() => {
                    onStartSnip();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Scissors className="h-3.5 w-3.5 text-slate-600" /> Captura &amp; Recorte (OCR)</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <button
                  type="button"
                  title="Mostrar ou ocultar o mascote flutuante da I.A. sobre o documento"
                  onClick={() => {
                    onToggleAiFloating();
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2">
                    {aiFloatingVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {aiFloatingVisible ? 'Ocultar Mascote Flutuante no PDF' : 'Exibir Mascote Flutuante no PDF'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* 7. Configurações (Acesso Rápido, Configuração de Páginas, Configurações de I.A., Exportar, Mobile) */}
          <div className="relative">
            <button
              ref={(el) => {
                triggerRefs.current.settings = el;
              }}
              type="button"
              onClick={() => toggleMenu('settings')}
              className={menuTriggerCls(openMenu === 'settings' || editingShortcuts)}
              title="Configurações, páginas, I.A., exportação e atalhos rápidos"
            >
              <Settings className={tbScale.smallIconCls} />
              <span className="hidden sm:inline">Configurações</span>
              <ChevronDown className={tbScale.chevronCls} />
            </button>

            {openMenu === 'settings' && (
              <div
                style={{
                  left: `${menuBounds.left}px`,
                  top: `${menuBounds.top}px`,
                  maxHeight: `${menuBounds.maxHeight}px`,
                }}
                className="fixed z-50 w-[284px] max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 shadow-xl"
              >
                {renderPopoverHeader('Configurações do Aplicativo', () => setOpenMenu(null))}
                <button
                  type="button"
                  title="Escolher quais ferramentas ficam visíveis na barra superior"
                  onClick={() => {
                    setOpenMenu(null);
                    setEditingShortcuts(true);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><SlidersHorizontal className="h-3.5 w-3.5" /> Personalizar Acesso Rápido</span>
                </button>
                <button
                  type="button"
                  title="Alterar tema, tamanho de folha, pautas, cores e exibição contínua"
                  onClick={() => {
                    onOpenPageFormatModal();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Palette className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Configuração de Páginas</span>
                </button>
                <button
                  type="button"
                  disabled={!hasActiveNote}
                  title="Exportar documento anotado em PDF ou compartilhar via WhatsApp"
                  onClick={() => {
                    onOpenExportModal();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><FileDown className="h-3.5 w-3.5" /> Exportar PDF / WhatsApp</span>
                </button>

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Configurações de I.A.
                </p>
                {onOpenAiCompanionSettings && (
                  <button
                    type="button"
                    title="Personalizar avatar animado (Menina, Menino, Beagle, Calopsita, Gato, Coruja, Hamster, Clipe), nome e aparência"
                    onClick={() => {
                      onOpenAiCompanionSettings();
                      setOpenMenu(null);
                    }}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2"><Smile className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Escolher Mascote &amp; Nome da I.A.</span>
                  </button>
                )}
                {onToggleAiDisplayMode && (
                  <button
                    type="button"
                    title="Alternar entre uso Com Mascote animado e Sem Mascote (Botão Flutuante)"
                    onClick={onToggleAiDisplayMode}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                      Uso da I.A.
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                      {aiDisplayMode === 'classic-button' ? 'Sem Mascote' : 'Com Mascote'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  title="Exibir ou ocultar o assistente flutuante da I.A. na área de estudo"
                  onClick={() => {
                    onToggleAiFloating();
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><MessageSquare className="h-3.5 w-3.5" /> Assistente Flutuante de I.A.</span>
                  <span className={`text-[11px] font-semibold ${aiFloatingVisible ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}`}>
                    {aiFloatingVisible ? 'Visível' : 'Oculto'}
                  </span>
                </button>
                {onToggleAiPaused && (
                  <button
                    type="button"
                    title="Ativar ou colocar o mascote da I.A. para cochilar (pausar)"
                    onClick={onToggleAiPaused}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2">
                      {aiPaused ? <Play className="h-3.5 w-3.5 text-emerald-600" /> : <Pause className="h-3.5 w-3.5 text-amber-500" />}
                      Status da I.A. no Aplicativo
                    </span>
                    <span className={`text-[11px] font-semibold ${aiPaused ? 'text-amber-500' : 'text-emerald-600'}`}>
                      {aiPaused ? 'Pausada' : 'Ativa'}
                    </span>
                  </button>
                )}

                {onChangeScreenOrientation && (
                  <>
                    <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                    <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Orientação da Tela
                    </p>
                    <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                      {(
                        [
                          { id: 'system', label: 'Celular', tip: 'Seguir orientação padrão do aparelho' },
                          { id: 'landscape', label: 'Horizontal', tip: 'Otimizar leitura e tela em modo horizontal' },
                          { id: 'portrait', label: 'Vertical', tip: 'Otimizar leitura e tela em modo vertical' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.tip}
                          onClick={() => onChangeScreenOrientation(opt.id)}
                          className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            screenOrientation === opt.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {onChangeIconSize && (
                  <>
                    <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                    <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Tamanho dos Ícones
                    </p>
                    <div className="grid grid-cols-3 gap-1 px-1 pb-1">
                      {(
                        [
                          {
                            id: 'small',
                            label: 'Pequenos',
                            sub: '70%',
                            tip: 'Ícones pequenos (70% do médio) com espaçamento compacto',
                          },
                          {
                            id: 'medium',
                            label: 'Médios',
                            sub: '100%',
                            tip: 'Ícones médios (tamanho padrão equilibrado)',
                          },
                          {
                            id: 'large',
                            label: 'Grandes',
                            sub: '120%',
                            tip: 'Ícones grandes (120% do médio) com espaçamento amplo',
                          },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.tip}
                          onClick={() => onChangeIconSize(opt.id)}
                          className={`rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                            iconSize === opt.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                          }`}
                        >
                          <span className="block text-[11px] font-semibold">{opt.label}</span>
                          <span className="block text-[9px] opacity-75">{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div className="my-1.5 border-t border-[var(--border-hairline)]" />
                <button
                  type="button"
                  title="Ignorar toque com dedo e aceitar escrita apenas da caneta S-Pen"
                  onClick={onTogglePalmRejection}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><PenTool className="h-3.5 w-3.5" /> Modo Só S-Pen</span>
                  <span className={`text-[11px] font-semibold ${palmRejection ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'}`}>
                    {palmRejection ? 'Ativo' : 'Off'}
                  </span>
                </button>
                <button
                  type="button"
                  title="Instalar no Android ou desktop e verificar armazenamento offline"
                  onClick={() => {
                    onOpenMobileModal();
                    setOpenMenu(null);
                  }}
                  className={menuItemCls}
                >
                  <span className="flex items-center gap-2"><Smartphone className="h-3.5 w-3.5" /> App Mobile &amp; Offline</span>
                </button>
                {onOpenUpdateModal && (
                  <button
                    type="button"
                    title="Ler novo arquivo .APK ou .EXE para atualizar o app mantendo dados"
                    onClick={() => {
                      onOpenUpdateModal();
                      setOpenMenu(null);
                    }}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2"><ArrowUpCircle className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Atualizar App (.APK / .EXE)</span>
                  </button>
                )}
                {onOpenUserGuideInApp && (
                  <button
                    type="button"
                    title="Abrir o Manual Ilustrado das ferramentas em uma aba dentro do aplicativo"
                    onClick={() => {
                      onOpenUserGuideInApp();
                      setOpenMenu(null);
                    }}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Abrir Manual Ilustrado em Aba</span>
                  </button>
                )}
                {onDownloadUserGuide && (
                  <button
                    type="button"
                    title="Baixar manual em PDF com passo a passo e imagens explicativas de cada ferramenta"
                    onClick={() => {
                      onDownloadUserGuide();
                      setOpenMenu(null);
                    }}
                    className={menuItemCls}
                  >
                    <span className="flex items-center gap-2"><FileDown className="h-3.5 w-3.5 text-[var(--accent-primary)]" /> Baixar Manual Ilustrado (PDF)</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pen / Highlighter Detailed Style Popover (only appears on demand) */}
      {openMenu === 'style' && (
        <div
          style={{
            left: `${menuBounds.left}px`,
            top: `${menuBounds.top}px`,
            maxHeight: `${menuBounds.maxHeight}px`,
          }}
          className="fixed z-50 w-80 max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-xl text-xs"
        >
          {renderPopoverHeader(
            activeTool === 'highlighter' ? 'Estilo do Marca-texto' : 'Estilo da Caneta S-Pen',
            () => setOpenMenu(null)
          )}

          {/* Colors */}
          <div className="mb-3">
            <span className="mb-1.5 block text-[11px] font-semibold text-[var(--text-secondary)]">
              Cor
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(activeTool === 'highlighter' ? HIGHLIGHT_COLORS : PEN_COLORS).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangePenColor(c)}
                  aria-label={`Cor ${c}`}
                  className={`h-6 w-6 rounded-full border transition-transform ${
                    penColor === c
                      ? 'scale-110 ring-2 ring-[var(--accent-primary)] ring-offset-1'
                      : 'border-slate-300'
                  }`}
                  style={{
                    backgroundColor: c,
                    opacity: activeTool === 'highlighter' ? Math.max(0.45, highlightOpacity) : 1,
                  }}
                />
              ))}
              <input
                type="color"
                value={penColor}
                onChange={(e) => onChangePenColor(e.target.value)}
                title="Cor personalizada"
                className="h-6 w-6 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
              />
            </div>
          </div>

          {/* Width */}
          <div className="mb-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Espessura</span>
              <span className="font-mono-nums text-[11px] font-semibold text-[var(--text-primary)]">{penWidth}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              value={penWidth}
              onChange={(e) => onChangePenWidth(Number(e.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>

          {/* Pen Nib Style (Caneta / Lápis / Pincel) & Pressure Sensitivity */}
          {activeTool !== 'highlighter' && (
            <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-2.5">
              {onChangePenNib && (
                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Estilo da Ponteira
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                    {(
                      [
                        { id: 'pen', label: 'Caneta', icon: <Pen className="h-3 w-3" /> },
                        { id: 'pencil', label: 'Lápis', icon: <Pencil className="h-3 w-3" /> },
                        { id: 'brush', label: 'Pincel', icon: <Brush className="h-3 w-3" /> },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangePenNib(opt.id)}
                        className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          penNib === opt.id
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {opt.icon}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {onChangePressureSensitivity && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Sensibilidade à Pressão
                    </span>
                    <span className="font-mono-nums text-[11px] font-semibold text-[var(--text-primary)]">
                      {pressureSensitivity}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={pressureSensitivity}
                    onChange={(e) => onChangePressureSensitivity(Number(e.target.value))}
                    className="w-full accent-[var(--accent-primary)]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Highlighter-specific controls */}
          {activeTool === 'highlighter' && (
            <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">Transparência</span>
                  <span className="font-mono-nums text-[11px] font-semibold text-[var(--text-primary)]">
                    {Math.round(highlightOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={85}
                  step={5}
                  value={Math.round(highlightOpacity * 100)}
                  onChange={(e) => onChangeHighlightOpacity(Number(e.target.value) / 100)}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              <div>
                <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">Tipo de Traço</span>
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                  {(
                    [
                      { id: 'freehand', label: 'Contínuo' },
                      { id: 'vector', label: 'Vetor Reta' },
                      { id: 'block', label: 'Cobrir Texto' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeHighlightStyle(opt.id)}
                      className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        highlightStyle === opt.id
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleHighlightBehindText}
                aria-pressed={highlightBehindText}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  highlightBehindText
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {highlightBehindText ? 'Plano de Fundo: Ativo (evidencia o texto)' : 'Modo: Sobrepor Texto'}
              </button>

              <button
                type="button"
                onClick={onToggleHighlightAutoFit}
                aria-pressed={highlightAutoFit}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  highlightAutoFit
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {highlightAutoFit
                  ? 'Ajustar ao Texto: Ativo (espessura automática)'
                  : 'Ajustar ao Texto: Desativado'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Advanced Eraser Popover (Area vs Stroke, Target Filter, Clear Page/PDF) */}
      {openMenu === 'eraser' && (
        <div
          style={{
            left: `${menuBounds.left}px`,
            top: `${menuBounds.top}px`,
            maxHeight: `${menuBounds.maxHeight}px`,
          }}
          className="fixed z-50 w-80 max-w-[calc(100vw-16px)] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-xl text-xs"
        >
          {renderPopoverHeader('Configuração da Borracha', () => setOpenMenu(null))}

          <div className="space-y-3">
            <div>
              <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                Modo de Apagamento
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                <button
                  type="button"
                  title="Apaga o traço inteiro tocado pela borracha"
                  onClick={() => onChangeEraserMode('stroke')}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    eraserMode === 'stroke'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Por Traço Inteiro
                </button>
                <button
                  type="button"
                  title="Apaga apenas a área circular sob a borracha"
                  onClick={() => onChangeEraserMode('area')}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    eraserMode === 'area'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Por Área (Parcial)
                </button>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {eraserMode === 'area' ? 'Tamanho da Área' : 'Alcance da Borracha'}
                </span>
                <span className="font-mono-nums text-[11px] font-semibold text-[var(--text-primary)]">
                  {eraserSize}px
                </span>
              </div>
              <input
                type="range"
                min={12}
                max={64}
                step={2}
                value={eraserSize}
                onChange={(e) => onChangeEraserSize(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                O que Apagar
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                {(
                  [
                    { id: 'both', label: 'Ambos', tip: 'Apagar riscos de caneta e marca-texto' },
                    { id: 'pen', label: 'Só Caneta', tip: 'Apagar apenas riscos de caneta preservando marca-texto' },
                    { id: 'highlighter', label: 'Só Marca-texto', tip: 'Apagar apenas marcações de marca-texto' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    title={opt.tip}
                    onClick={() => onChangeEraserTarget(opt.id)}
                    className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      eraserTarget === opt.id
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-[var(--border-hairline)] pt-2.5">
              <button
                type="button"
                disabled={!hasActiveNote}
                title="Abrir assistente para limpar marcações da página ou de todo o documento"
                onClick={() => {
                  setOpenMenu(null);
                  onOpenClearEditsModal();
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-red-50/70 dark:bg-red-950/30 px-3 py-1.5 text-[11px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar Página Atual ou Todo PDF...
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customize Quick-Access Shortcuts Popover */}
      {editingShortcuts && (
        <div className="absolute right-3 top-full z-40 mt-1.5 w-80 max-w-[92vw] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-lg">
          {renderPopoverHeader('Personalizar Acesso Rápido', () => setEditingShortcuts(false))}
          <p className="mb-3 text-xs text-[var(--text-secondary)]">
            Escolha apenas os ícones de acesso imediato ({shortcuts.length}/10). Os demais seguem agrupados nos menus.
          </p>
          <div className="max-h-64 space-y-1.5 overflow-auto pr-1">
            {ALL_SHORTCUT_DEFINITIONS.map((def) => {
              const active = shortcuts.includes(def.id);
              return (
                <label
                  key={def.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs hover:bg-[var(--bg-canvas)]"
                >
                  <span className="font-medium text-[var(--text-primary)]">{def.label}</span>
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleShortcut(def.id)}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
