export type AppTheme = 'light' | 'dark' | 'sepia' | 'midnight' | 'roxo';
export type PaperStyle =
  | 'blank'
  | 'lined'
  | 'notebook'
  | 'oxford'
  | 'cornell'
  | 'notepad'
  | 'kraft'
  | 'grid'
  | 'dotted'
  | 'isometric'
  | 'two-column'
  | 'flashcards'
  | 'school-agenda'
  | 'daily-planner'
  | 'weekly-planner'
  | 'study-tracker'
  | 'diary';

export type PaperCategory = 'basic' | 'technical' | 'study' | 'planner';

export interface PaperTemplateMeta {
  id: PaperStyle;
  label: string;
  category: PaperCategory;
  description: string;
  defaultSpacing: number;
  hasSpacing: boolean;
}

export type DocType = 'note' | 'pdf' | 'image';

export type ActiveTool =
  | 'cursor'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'shape-rect'
  | 'shape-circle'
  | 'shape-arrow'
  | 'shape-interpret'
  | 'textbox'
  | 'text'
  | 'audio'
  | 'handwriting-live'
  | 'snip'
  | 'bookmark';

export type ToolbarShortcutId =
  | 'cursor'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'shape-rect'
  | 'shape-arrow'
  | 'shape-interpret'
  | 'textbox'
  | 'text'
  | 'bold'
  | 'highlight-text'
  | 'format-painter'
  | 'sticker'
  | 'table'
  | 'chart'
  | 'image'
  | 'pdf'
  | 'paper'
  | 'undo'
  | 'audio'
  | 'snip'
  | 'handwriting-live'
  | 'new-page'
  | 'bookmark'
  | 'pdf-search';

export type QuickAddToolId =
  | 'postit'
  | 'text-box'
  | 'free-text'
  | 'sticker'
  | 'bookmark'
  | 'audio'
  | 'handwriting-live'
  | 'image'
  | 'shape-rect'
  | 'shape-arrow'
  | 'snip';

export interface PdfTextSpan {
  s: string;
  x: number;
  y: number;
  w: number;
  h: number;
  f: number;
}

export interface CopiedTextFormat {
  active: boolean;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  underline?: boolean;
  color?: string;
  backgroundColor?: string;
  sourcePreview?: string;
}

export interface CopiedStickerPayload {
  imageData: string;
  label: string;
  width: number;
  height: number;
}

export type BookmarkShape = 'ribbon' | 'flag' | 'tag' | 'star';
export type SyncStatus = 'synced' | 'pending' | 'offline';
export type PageSizePreset = 'a4' | 'letter' | 'legal' | 'a5';
export type PageOrientation = 'portrait' | 'landscape';

export interface PageLayoutMeta {
  pageSize?: PageSizePreset;
  pageOrientation?: PageOrientation;
  pageBgColor?: string;
  customWidth?: number;
  customHeight?: number;
}

export type HighlighterStyle = 'freehand' | 'vector' | 'block';
export type PenNibStyle = 'pen' | 'pencil' | 'brush';
export type EraserMode = 'stroke' | 'area';
export type EraserTarget = 'both' | 'pen' | 'highlighter';

export interface StrokePoint {
  x: number;
  y: number;
  p: number; // pressure 0..1
}

export interface Stroke {
  id: string;
  tool: 'pen' | 'highlighter' | 'shape-rect' | 'shape-circle' | 'shape-arrow';
  color: string;
  width: number;
  opacity: number;
  points: StrokePoint[];
  highlightStyle?: HighlighterStyle;
  penNib?: PenNibStyle;
  behindText?: boolean;
}

export interface DriveLinkMeta {
  fileId: string;
  fileName: string;
  mimeType: string;
  shared: boolean;
  webViewLink?: string;
  modifiedTime?: string;
  lastSyncedMs?: number;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  shared: boolean;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  owners?: Array<{ displayName?: string; emailAddress?: string }>;
}

export interface EditalTopic {
  id: string;
  discipline: string;
  title: string;
  cargo: string;
  completed: boolean;
  linkedNoteId?: string;
  linkedNoteTitle?: string;
  completedAtMs?: number;
}

export interface EditalCargoDiscipline {
  name: string;
  topics: string[];
}

export interface EditalCargoOption {
  id: string;
  name: string;
  summary?: string;
  disciplines?: EditalCargoDiscipline[];
}

export interface EditalTrack {
  id: string;
  ownerId: string;
  title: string;
  fileName: string;
  selectedCargoId: string;
  selectedCargoName: string;
  cargos: EditalCargoOption[];
  topics: EditalTopic[];
  createdAt?: unknown;
  updatedAt?: unknown;
  localUpdatedMs?: number;
}

export interface HighlightBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export type TextBoxVariant = 'postit' | 'free-text' | 'text-box';

export interface TextBoxHyperlink {
  id: string;
  label: string;
  url: string;
}

export interface TextBoxAnnotation {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  bgColor: string;
  kind?: 'text' | 'image' | 'audio' | 'bookmark';
  variant?: TextBoxVariant;
  minimized?: boolean;
  iconSize?: number;
  bookmarkShape?: BookmarkShape;
  opacity?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  imageData?: string;
  width?: number;
  height?: number;
  label?: string;
  audioId?: string;
  durationSec?: number;
  audioMimeType?: string;
  links?: TextBoxHyperlink[];
  createdAtMs?: number;
}

export interface CustomFontItem {
  id: string;
  name: string;
  cssFamily: string;
  sourceType: 'builtin' | 'uploaded' | 'google';
  format?: string;
  dataUrl?: string;
  googleUrl?: string;
  createdAtMs: number;
}

export const BUILTIN_WRITING_FONTS: CustomFontItem[] = [
  {
    id: 'font_dm_sans',
    name: 'DM Sans (Padrão)',
    cssFamily: "'DM Sans', sans-serif",
    sourceType: 'builtin',
    createdAtMs: 0,
  },
  {
    id: 'font_plus_jakarta',
    name: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', sans-serif",
    sourceType: 'builtin',
    createdAtMs: 0,
  },
  {
    id: 'font_jetbrains',
    name: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', monospace",
    sourceType: 'builtin',
    createdAtMs: 0,
  },
  {
    id: 'font_caveat',
    name: 'Caveat (Manuscrita)',
    cssFamily: "'Caveat', cursive",
    sourceType: 'google',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap',
    createdAtMs: 0,
  },
  {
    id: 'font_kalam',
    name: 'Kalam (Caneta)',
    cssFamily: "'Kalam', cursive",
    sourceType: 'google',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&display=swap',
    createdAtMs: 0,
  },
  {
    id: 'font_patrick',
    name: 'Patrick Hand (Caderno)',
    cssFamily: "'Patrick Hand', cursive",
    sourceType: 'google',
    googleUrl: 'https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap',
    createdAtMs: 0,
  },
];

export interface ImageEditTarget {
  source: 'page-background' | 'page-overlay' | 'rich-html';
  noteId: string;
  pageId?: string;
  overlayId?: string;
  richImageIdx?: number;
  src: string;
  label: string;
}

export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface EmbeddedChart {
  id: string;
  title: string;
  chartType: 'bar' | 'line' | 'pie';
  data: ChartDataPoint[];
}

export interface DiagramNode {
  id: string;
  parentId: string;
  label: string;
  detail: string;
  level: number;
}

export interface DiagramData {
  title: string;
  diagramType: 'organogram' | 'mindmap' | 'flowchart' | string;
  summary: string;
  nodes: DiagramNode[];
}

export interface NotePage {
  id: string;
  ownerId: string;
  noteId: string;
  pageNumber: number;
  extractedText: string;
  strokes: Stroke[];
  highlights: HighlightBox[];
  textBoxes: TextBoxAnnotation[];
  embeddedCharts: EmbeddedChart[];
  backgroundImage: string;
  paperStyle?: PaperStyle;
  paperSpacing?: number;
  pageSize?: PageSizePreset;
  pageOrientation?: PageOrientation;
  pageBgColor?: string;
  customWidth?: number;
  customHeight?: number;
  pdfTextItems?: PdfTextSpan[];
  updatedAt?: unknown;
}

export interface StudyNote {
  id: string;
  ownerId: string;
  folderId: string;
  title: string;
  docType: DocType;
  paperStyle: PaperStyle;
  paperSpacing?: number;
  pageSize?: PageSizePreset;
  pageOrientation?: PageOrientation;
  pageBgColor?: string;
  tags: string[];
  isPinned: boolean;
  isFavorite: boolean;
  sortOrder?: number;
  richHtml: string;
  plainText: string;
  pageCount: number;
  pdfFileName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  localUpdatedMs?: number;
}

export interface Folder {
  id: string;
  ownerId: string;
  name: string;
  parentId: string;
  color: string;
  sortOrder?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  theme: AppTheme;
  defaultPaper: PaperStyle;
  defaultPaperSpacing?: number;
  toolbarShortcuts: ToolbarShortcutId[];
  aiFloatingVisible: boolean;
  aiPaused: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiInsight {
  id: string;
  ownerId: string;
  noteId: string;
  kind: 'summary' | 'explanation' | 'outline' | 'diagram' | 'translation' | 'chat';
  scope: 'full' | 'pages' | 'selection';
  prompt: string;
  response: string;
  diagramData?: DiagramData;
  createdAt?: unknown;
}

export const DEFAULT_SHORTCUTS: ToolbarShortcutId[] = [
  'cursor',
  'text',
  'pen',
  'highlighter',
  'eraser',
  'undo',
];

export const ALL_SHORTCUT_DEFINITIONS: { id: ToolbarShortcutId; label: string; group: string }[] = [
  { id: 'cursor', label: 'Selecionar / Rolar', group: 'Caneta & PDF' },
  { id: 'pen', label: 'Caneta Stylus', group: 'Caneta & PDF' },
  { id: 'highlighter', label: 'Marca-texto Stylus', group: 'Caneta & PDF' },
  { id: 'eraser', label: 'Borracha de Traço', group: 'Caneta & PDF' },
  { id: 'shape-rect', label: 'Retângulo', group: 'Formas' },
  { id: 'shape-arrow', label: 'Seta / Conector', group: 'Formas' },
  { id: 'shape-interpret', label: 'Interpretação de Traço 2D', group: 'Formas' },
  { id: 'sticker', label: 'Figurinha 2D', group: 'Anotações' },
  { id: 'textbox', label: 'Nota Flutuante no PDF', group: 'Anotações' },
  { id: 'bookmark', label: 'Marcador de Página / Trecho', group: 'Anotações' },
  { id: 'audio', label: 'Gravar Áudio no PDF', group: 'Anotações' },
  { id: 'handwriting-live', label: 'Escrita à Mão Simultânea', group: 'Caneta & PDF' },
  { id: 'snip', label: 'Captura OCR / Recorte', group: 'Caneta & PDF' },
  { id: 'pdf-search', label: 'Buscar no PDF', group: 'Caneta & PDF' },
  { id: 'text', label: 'Texto / Editor', group: 'Texto Rico' },
  { id: 'format-painter', label: 'Pincel de Formatação', group: 'Texto Rico' },
  { id: 'bold', label: 'Negrito', group: 'Texto Rico' },
  { id: 'highlight-text', label: 'Grifar Texto', group: 'Texto Rico' },
  { id: 'table', label: 'Inserir Tabela', group: 'Inserção' },
  { id: 'chart', label: 'Inserir Gráfico', group: 'Inserção' },
  { id: 'image', label: 'Inserir Imagem', group: 'Arquivos' },
  { id: 'pdf', label: 'Importar PDF', group: 'Arquivos' },
  { id: 'new-page', label: 'Nova Página', group: 'Arquivos' },
  { id: 'paper', label: 'Configuração de Páginas', group: 'Visual' },
  { id: 'undo', label: 'Desfazer Traço', group: 'Ações' },
];

export const THEME_OPTIONS: { id: AppTheme; label: string; swatch: string }[] = [
  { id: 'light', label: 'Claro Studio', swatch: '#f8fafc' },
  { id: 'dark', label: 'Noturno', swatch: '#0f172a' },
  { id: 'sepia', label: 'Sépia Papel', swatch: '#f2eadc' },
  { id: 'midnight', label: 'Meia-Noite', swatch: '#090d16' },
  { id: 'roxo', label: 'Roxo', swatch: '#720B98' },
];

export const PAPER_OPTIONS: PaperTemplateMeta[] = [
  {
    id: 'blank',
    label: 'Folha em Branco',
    category: 'basic',
    description: 'Página lisa sem pautas ou guias visuais.',
    defaultSpacing: 32,
    hasSpacing: false,
  },
  {
    id: 'lined',
    label: 'Pautada',
    category: 'basic',
    description: 'Linhas horizontais clássicas para escrita contínua.',
    defaultSpacing: 32,
    hasSpacing: true,
  },
  {
    id: 'notebook',
    label: 'Estilo Caderno',
    category: 'basic',
    description: 'Margem esquerda dupla e cabeçalho de data e título.',
    defaultSpacing: 32,
    hasSpacing: true,
  },
  {
    id: 'oxford',
    label: 'Estilo Oxford',
    category: 'basic',
    description: 'Moldura elegante nas 4 bordas com área de tema e data.',
    defaultSpacing: 28,
    hasSpacing: true,
  },
  {
    id: 'notepad',
    label: 'Bloco de Notas',
    category: 'basic',
    description: 'Cabeçalho destacado no topo e pauta limpa.',
    defaultSpacing: 30,
    hasSpacing: true,
  },
  {
    id: 'kraft',
    label: 'Kraft Creme',
    category: 'basic',
    description: 'Papel creme suave e pautado para leitura confortável.',
    defaultSpacing: 32,
    hasSpacing: true,
  },
  {
    id: 'grid',
    label: 'Em Grade (Quadriculado)',
    category: 'technical',
    description: 'Grade ortogonal ideal para gráficos, álgebra e tabelas.',
    defaultSpacing: 24,
    hasSpacing: true,
  },
  {
    id: 'dotted',
    label: 'Com Pontos (Pontilhado)',
    category: 'technical',
    description: 'Matriz de pontos discreta para bullet journal e esquemas.',
    defaultSpacing: 22,
    hasSpacing: true,
  },
  {
    id: 'isometric',
    label: 'Grade Técnica / Engenharia',
    category: 'technical',
    description: 'Malha milimetrada com subdivisões e margem técnica.',
    defaultSpacing: 28,
    hasSpacing: true,
  },
  {
    id: 'cornell',
    label: 'Método Cornell',
    category: 'study',
    description: 'Coluna de tópicos, área de notas e caixa de síntese.',
    defaultSpacing: 32,
    hasSpacing: true,
  },
  {
    id: 'two-column',
    label: 'Duas Colunas (Estudo)',
    category: 'study',
    description: 'Divisão central para termos, traduções ou fórmulas.',
    defaultSpacing: 30,
    hasSpacing: true,
  },
  {
    id: 'flashcards',
    label: 'Fichas de Revisão',
    category: 'study',
    description: 'Cartões 2×2 pautados para perguntas e respostas.',
    defaultSpacing: 26,
    hasSpacing: true,
  },
  {
    id: 'school-agenda',
    label: 'Agenda Escolar',
    category: 'planner',
    description: 'Aulas do dia, disciplinas, tarefas e lembretes de prova.',
    defaultSpacing: 28,
    hasSpacing: true,
  },
  {
    id: 'daily-planner',
    label: 'Planejador Diário',
    category: 'planner',
    description: 'Prioridades do dia, blocos de hora e checklist.',
    defaultSpacing: 28,
    hasSpacing: true,
  },
  {
    id: 'weekly-planner',
    label: 'Planejador Semanal',
    category: 'planner',
    description: 'Visão de segunda a domingo com metas da semana.',
    defaultSpacing: 26,
    hasSpacing: true,
  },
  {
    id: 'study-tracker',
    label: 'Planner de Estudos & Metas',
    category: 'planner',
    description: 'Matérias, ciclos Pomodoro, revisões e simulados.',
    defaultSpacing: 28,
    hasSpacing: true,
  },
  {
    id: 'diary',
    label: 'Diário de Estudos',
    category: 'planner',
    description: 'Registro diário com foco, humor, pauta e conquistas.',
    defaultSpacing: 32,
    hasSpacing: true,
  },
];

export function getPaperMeta(style?: PaperStyle | ''): PaperTemplateMeta {
  return (
    PAPER_OPTIONS.find((p) => p.id === style) ||
    PAPER_OPTIONS.find((p) => p.id === 'lined')!
  );
}

export function getDefaultPaperSpacing(style?: PaperStyle | ''): number {
  return getPaperMeta(style).defaultSpacing;
}

export function clampPaperSpacing(value: number | undefined, style?: PaperStyle | ''): number {
  const fallback = getDefaultPaperSpacing(style);
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(14, Math.min(60, Math.round(value)));
}
