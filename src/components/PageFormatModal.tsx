import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Crop,
  FilePlus,
  FileText,
  Layers,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { getPageDimensions } from '../lib/paperTemplates';
import {
  clampPaperSpacing,
  getDefaultPaperSpacing,
  getPaperMeta,
  PAPER_OPTIONS,
  THEME_OPTIONS,
  type AppTheme,
  type PageOrientation,
  type PageSizePreset,
  type PaperCategory,
  type PaperStyle,
} from '../types/study';
import { PaperBackgroundLayer } from './PaperBackgroundLayer';
import { WindowHeaderActions } from './WindowControlsHeader';

export type PageFormatScope = 'page' | 'all';

interface PageFormatModalProps {
  open: boolean;
  initialStyle: PaperStyle;
  initialSpacing?: number;
  initialTheme?: AppTheme;
  initialPageSize?: PageSizePreset;
  initialPageOrientation?: PageOrientation;
  initialPageBgColor?: string;
  currentPageNumber: number;
  totalPages: number;
  hasActiveNote: boolean;
  isPdfDoc?: boolean;
  autoHideEditorOnPdf?: boolean;
  continuousMode?: boolean;
  canCropPageBg?: boolean;
  onChangeTheme?: (theme: AppTheme) => void;
  onToggleContinuousMode?: () => void;
  onToggleAutoHideEditorOnPdf?: (val: boolean) => void;
  onAddBlankPage?: () => void;
  onToggleCropPageBg?: () => void;
  onOpenClearEditsModal?: () => void;
  minimized?: boolean;
  onMinimize?: () => void;
  onClose: () => void;
  onApply: (options: {
    paperStyle: PaperStyle;
    paperSpacing: number;
    pageSize: PageSizePreset;
    pageOrientation: PageOrientation;
    pageBgColor?: string;
    scope: PageFormatScope;
    setAsDefault: boolean;
  }) => void;
}

const CATEGORY_TABS: { id: 'all' | PaperCategory; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'basic', label: 'Básicos & Caderno' },
  { id: 'technical', label: 'Grade & Pontos' },
  { id: 'study', label: 'Métodos de Estudo' },
  { id: 'planner', label: 'Planners & Diários' },
];

const PAGE_SIZE_OPTIONS: { id: PageSizePreset; label: string; desc: string }[] = [
  { id: 'a4', label: 'A4', desc: 'Padrão' },
  { id: 'letter', label: 'Carta', desc: 'US Letter' },
  { id: 'legal', label: 'Ofício', desc: 'Longo' },
  { id: 'a5', label: 'A5', desc: 'Compacto' },
];

const PAGE_BG_PRESETS: { color: string; label: string }[] = [
  { color: '', label: 'Padrão' },
  { color: '#ffffff', label: 'Branco Puro' },
  { color: '#fffef5', label: 'Marfim Suave' },
  { color: '#f3e9d2', label: 'Kraft Creme' },
  { color: '#eff6ff', label: 'Azul Claro' },
  { color: '#f0fdf4', label: 'Verde Menta' },
  { color: '#fdf2f8', label: 'Rosa Suave' },
];

export const PageFormatModal: React.FC<PageFormatModalProps> = ({
  open,
  initialStyle,
  initialSpacing,
  initialTheme = 'light',
  initialPageSize = 'a4',
  initialPageOrientation = 'portrait',
  initialPageBgColor = '',
  currentPageNumber,
  totalPages,
  hasActiveNote,
  isPdfDoc = false,
  autoHideEditorOnPdf = true,
  continuousMode = true,
  canCropPageBg = false,
  onChangeTheme,
  onToggleContinuousMode,
  onToggleAutoHideEditorOnPdf,
  onAddBlankPage,
  onToggleCropPageBg,
  onOpenClearEditsModal,
  minimized = false,
  onMinimize,
  onClose,
  onApply,
}) => {
  const [category, setCategory] = useState<'all' | PaperCategory>('all');
  const [selectedStyle, setSelectedStyle] = useState<PaperStyle>(initialStyle || 'lined');
  const [spacing, setSpacing] = useState<number>(() =>
    clampPaperSpacing(initialSpacing, initialStyle)
  );
  const [pageSize, setPageSize] = useState<PageSizePreset>(initialPageSize);
  const [pageOrientation, setPageOrientation] =
    useState<PageOrientation>(initialPageOrientation);
  const [pageBgColor, setPageBgColor] = useState<string>(initialPageBgColor || '');
  const [scope, setScope] = useState<PageFormatScope>('page');
  const [setAsDefault, setSetAsDefault] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedStyle(initialStyle || 'lined');
    setSpacing(clampPaperSpacing(initialSpacing, initialStyle));
    setPageSize(initialPageSize || 'a4');
    setPageOrientation(initialPageOrientation || 'portrait');
    setPageBgColor(initialPageBgColor || '');
    setScope(totalPages > 1 ? 'page' : 'all');
    setSetAsDefault(false);
  }, [
    open,
    initialStyle,
    initialSpacing,
    initialPageSize,
    initialPageOrientation,
    initialPageBgColor,
    totalPages,
  ]);

  const filteredTemplates = useMemo(() => {
    if (category === 'all') return PAPER_OPTIONS;
    return PAPER_OPTIONS.filter((t) => t.category === category);
  }, [category]);

  const selectedMeta = useMemo(() => getPaperMeta(selectedStyle), [selectedStyle]);
  const previewDims = useMemo(
    () => getPageDimensions(pageSize, pageOrientation),
    [pageSize, pageOrientation]
  );

  if (!open) return null;

  const handleSelectTemplate = (nextStyle: PaperStyle) => {
    setSelectedStyle(nextStyle);
    const meta = getPaperMeta(nextStyle);
    setSpacing(meta.defaultSpacing);
  };

  const spacingPresets = [
    { label: 'Compacto', value: 18 },
    { label: 'Padrão', value: selectedMeta.defaultSpacing },
    { label: 'Confortável', value: 38 },
    { label: 'Amplo', value: 48 },
  ];

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4'}>
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Configuração de Páginas, Temas &amp; Folha Stylus
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Personalize tema visual, tamanho, orientação, cores, pautas e exibição da folha Stylus / PDF.
            </p>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar configuração de páginas"
            closeLabel="Fechar configuração de páginas"
          />
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-auto lg:grid-cols-[1.25fr_1fr]">
          {/* Left: Paper Templates */}
          <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] p-4 lg:border-b-0 lg:border-r">
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-canvas)] p-1">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    category === tab.id
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {filteredTemplates.map((tpl) => {
                const isSelected = selectedStyle === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden border-b border-[var(--border-hairline)] bg-white">
                      <PaperBackgroundLayer
                        paperStyle={tpl.id}
                        paperSpacing={isSelected ? spacing : tpl.defaultSpacing}
                        pageBgColor={isSelected ? pageBgColor || undefined : undefined}
                        className="h-full w-full"
                      />
                      {isSelected && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {tpl.label}
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[var(--text-secondary)]">
                        {tpl.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Themes, Page Size/Orientation/Color, Spacing, Folha Stylus/PDF & Scope */}
          <div className="flex flex-col justify-between gap-3.5 bg-[var(--bg-canvas)]/50 p-4">
            <div className="space-y-3.5">
              {/* Live Preview */}
              <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div
                  className="shrink-0 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-white shadow-sm"
                  style={{
                    width: pageOrientation === 'landscape' ? '120px' : '84px',
                    aspectRatio: `${previewDims.width} / ${previewDims.height}`,
                  }}
                >
                  <PaperBackgroundLayer
                    paperStyle={selectedStyle}
                    paperSpacing={spacing}
                    pageBgColor={pageBgColor || undefined}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                    {selectedMeta.label}
                  </div>
                  <div className="font-mono-nums text-[11px] text-[var(--text-secondary)]">
                    {previewDims.label} · {selectedMeta.hasSpacing ? `${spacing} px` : 'Lisa'}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {hasActiveNote
                      ? `Página atual: ${currentPageNumber} de ${Math.max(1, totalPages)}`
                      : 'Aplicado como modelo padrão'}
                  </div>
                </div>
              </div>

              {/* Theme Visual */}
              {onChangeTheme && (
                <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <Palette className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Tema Visual do Aplicativo
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {THEME_OPTIONS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChangeTheme(t.id)}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          initialTheme === t.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-slate-400 shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span className="truncate">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Page Size, Orientation & Color */}
              <div className="space-y-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Tamanho da Folha
                    </span>
                    <div className="grid grid-cols-2 gap-1">
                      {PAGE_SIZE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPageSize(opt.id)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                            pageSize === opt.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Orientação
                    </span>
                    <div className="grid grid-cols-1 gap-1">
                      {(
                        [
                          { id: 'portrait', label: 'Retrato (Vertical)' },
                          { id: 'landscape', label: 'Paisagem (Horizontal)' },
                        ] as const
                      ).map((ori) => (
                        <button
                          key={ori.id}
                          type="button"
                          onClick={() => setPageOrientation(ori.id)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                            pageOrientation === ori.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {ori.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Cor da Folha
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PAGE_BG_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setPageBgColor(preset.color)}
                        title={preset.label}
                        className={`h-6 px-2 rounded-lg border text-[10px] font-medium flex items-center gap-1 transition-all ${
                          pageBgColor === preset.color
                            ? 'border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)] text-[var(--text-primary)]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {preset.color && (
                          <span
                            className="h-3 w-3 rounded-full border border-slate-300"
                            style={{ backgroundColor: preset.color }}
                          />
                        )}
                        <span>{preset.label}</span>
                      </button>
                    ))}
                    <input
                      type="color"
                      value={pageBgColor || '#ffffff'}
                      onChange={(e) => setPageBgColor(e.target.value)}
                      title="Cor personalizada do papel"
                      className="h-6 w-7 cursor-pointer rounded border border-[var(--border-hairline)] bg-transparent p-0"
                    />
                  </div>
                </div>
              </div>

              {/* Spacing Slider & Presets */}
              <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Espaçamento entre linhas e pontos
                  </span>
                  {selectedMeta.hasSpacing && (
                    <button
                      type="button"
                      onClick={() => setSpacing(getDefaultPaperSpacing(selectedStyle))}
                      className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Padrão
                    </button>
                  )}
                </div>

                {selectedMeta.hasSpacing ? (
                  <>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={14}
                        max={56}
                        step={1}
                        value={spacing}
                        onChange={(e) => setSpacing(Number(e.target.value))}
                        aria-label="Espaçamento entre linhas e pontos"
                        className="h-2 flex-1 cursor-pointer accent-[var(--accent-primary)]"
                      />
                      <span className="font-mono-nums w-12 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-0.5 text-center text-xs font-semibold text-[var(--text-primary)]">
                        {spacing}px
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 pt-0.5">
                      {spacingPresets.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setSpacing(preset.value)}
                          className={`rounded-lg border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                            spacing === preset.value
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    A folha em branco não possui pautas para espaçar.
                  </p>
                )}
              </div>

              {/* Folha Stylus / PDF Options */}
              {(hasActiveNote || onToggleAutoHideEditorOnPdf) && (
                <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Folha Stylus / PDF
                  </div>
                  {hasActiveNote && (
                    <div className="flex flex-wrap gap-1.5">
                      {onToggleContinuousMode && (
                        <button
                          type="button"
                          onClick={onToggleContinuousMode}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                        >
                          Exibição: {continuousMode ? 'Contínua' : 'Página a página'}
                        </button>
                      )}
                      {onAddBlankPage && (
                        <button
                          type="button"
                          onClick={() => {
                            onAddBlankPage();
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                        >
                          <FilePlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          Nova Página
                        </button>
                      )}
                      {onToggleCropPageBg && canCropPageBg && (
                        <button
                          type="button"
                          onClick={() => {
                            onToggleCropPageBg();
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                        >
                          <Crop className="h-3.5 w-3.5" />
                          Recortar Fundo
                        </button>
                      )}
                      {onOpenClearEditsModal && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenClearEditsModal();
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 px-2.5 py-1.5 text-[11px] font-medium text-red-600 dark:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Limpar Edições
                        </button>
                      )}
                    </div>
                  )}
                  {onToggleAutoHideEditorOnPdf && (
                    <label className="flex cursor-pointer items-center gap-2 pt-1 text-[11px] text-[var(--text-primary)]">
                      <input
                        type="checkbox"
                        checked={autoHideEditorOnPdf}
                        onChange={(e) => onToggleAutoHideEditorOnPdf(e.target.checked)}
                        className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                      />
                      <span>Ocultar editor superior automaticamente ao abrir PDFs</span>
                    </label>
                  )}
                  {isPdfDoc && (
                    <p className="text-[10px] text-[var(--text-secondary)]">
                      Este PDF preserva automaticamente o tamanho e proporção originais de cada página.
                    </p>
                  )}
                </div>
              )}

              {/* Scope Selection: Current Page Only OR All Pages in File */}
              <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Aplicar formatação em:
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!hasActiveNote}
                    onClick={() => setScope('page')}
                    className={`flex items-start gap-2 rounded-xl border p-2 text-left transition-colors ${
                      scope === 'page'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <FileText
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        scope === 'page' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        Página atual
                      </div>
                      <div className="font-mono-nums text-[10px] text-[var(--text-secondary)]">
                        Somente Página {currentPageNumber}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!hasActiveNote}
                    onClick={() => setScope('all')}
                    className={`flex items-start gap-2 rounded-xl border p-2 text-left transition-colors ${
                      scope === 'all'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <Layers
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        scope === 'all' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        Todo o documento
                      </div>
                      <div className="font-mono-nums text-[10px] text-[var(--text-secondary)]">
                        Todas as {Math.max(1, totalPages)} páginas
                      </div>
                    </div>
                  </button>
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-1 text-[11px] text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={setAsDefault}
                    onChange={(e) => setSetAsDefault(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                  />
                  <span>Definir papel e espaçamento como padrão para novos arquivos</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({
                paperStyle: selectedStyle,
                paperSpacing: spacing,
                pageSize,
                pageOrientation,
                pageBgColor: pageBgColor || undefined,
                scope,
                setAsDefault,
              });
              onClose();
            }}
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
          >
            {scope === 'page'
              ? `Aplicar na Página ${currentPageNumber}`
              : 'Aplicar em Todo o Documento'}
          </button>
        </div>
      </div>
    </div>
  );
};
