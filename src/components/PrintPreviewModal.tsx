import React, { useEffect, useState } from 'react';
import { Loader2, Printer, RefreshCw } from 'lucide-react';
import { renderPageToCanvas } from '../lib/pdfExporter';
import type { NotePage, PageOrientation, PageSizePreset, StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface PrintPreviewModalProps {
  open: boolean;
  note: StudyNote | undefined;
  pages: NotePage[];
  currentPageNumber: number;
  onMinimize: () => void;
  onClose: () => void;
}

type PrintMarginPreset = 'normal' | 'narrow' | 'none';
type PrintColorMode = 'color' | 'grayscale' | 'economy';
type PrintScope = 'all' | 'current';

const PAPER_LABELS: Record<PageSizePreset, { label: string; cssSize: string; aspectPortrait: number }> = {
  a4: { label: 'A4 (210 × 297 mm)', cssSize: 'A4', aspectPortrait: 210 / 297 },
  letter: { label: 'Carta (216 × 279 mm)', cssSize: 'letter', aspectPortrait: 216 / 279 },
  legal: { label: 'Ofício (216 × 356 mm)', cssSize: 'legal', aspectPortrait: 216 / 356 },
  a5: { label: 'A5 (148 × 210 mm)', cssSize: 'A5', aspectPortrait: 148 / 210 },
};

const MARGIN_MM: Record<PrintMarginPreset, number> = {
  normal: 12,
  narrow: 6,
  none: 0,
};

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  open,
  note,
  pages,
  currentPageNumber,
  onMinimize,
  onClose,
}) => {
  const [paperSize, setPaperSize] = useState<PageSizePreset>(note?.pageSize || 'a4');
  const [orientation, setOrientation] = useState<PageOrientation>(note?.pageOrientation || 'portrait');
  const [margins, setMargins] = useState<PrintMarginPreset>('normal');
  const [colorMode, setColorMode] = useState<PrintColorMode>('color');
  const [includePaperLines, setIncludePaperLines] = useState(true);
  const [scope, setScope] = useState<PrintScope>('all');

  const [rendering, setRendering] = useState(false);
  const [previewSheets, setPreviewSheets] = useState<Array<{ pageNumber: number; dataUrl: string }>>([]);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!open || !note) return;
    setPaperSize(note.pageSize || 'a4');
    setOrientation(note.pageOrientation || 'portrait');
  }, [open, note?.id]);

  const buildSheets = async () => {
    if (!note) return;
    setRendering(true);
    try {
      const targetPages =
        scope === 'current'
          ? pages.filter((p) => p.pageNumber === currentPageNumber)
          : pages;
      const list = targetPages.length > 0 ? targetPages : pages.slice(0, 1);

      const sheets: Array<{ pageNumber: number; dataUrl: string }> = [];
      for (const p of list) {
        const effectivePage: NotePage = {
          ...p,
          paperStyle: includePaperLines ? p.paperStyle || note.paperStyle : 'blank',
          pageSize: paperSize,
          pageOrientation: orientation,
        };
        const canvas = await renderPageToCanvas(
          effectivePage,
          includePaperLines ? note.paperStyle : 'blank',
          note.paperSpacing,
          {
            pageSize: paperSize,
            pageOrientation: orientation,
            pageBgColor: includePaperLines ? note.pageBgColor : '#ffffff',
          }
        );

        if (colorMode !== 'color') {
          const filtered = document.createElement('canvas');
          filtered.width = canvas.width;
          filtered.height = canvas.height;
          const fctx = filtered.getContext('2d');
          if (fctx) {
            fctx.fillStyle = '#ffffff';
            fctx.fillRect(0, 0, filtered.width, filtered.height);
            fctx.filter =
              colorMode === 'grayscale'
                ? 'grayscale(100%) contrast(1.06)'
                : 'grayscale(100%) brightness(1.12) contrast(0.9)';
            fctx.drawImage(canvas, 0, 0);
            sheets.push({
              pageNumber: p.pageNumber,
              dataUrl: filtered.toDataURL('image/png'),
            });
            continue;
          }
        }

        sheets.push({
          pageNumber: p.pageNumber,
          dataUrl: canvas.toDataURL('image/png'),
        });
      }
      setPreviewSheets(sheets);
    } finally {
      setRendering(false);
    }
  };

  useEffect(() => {
    if (!open || !note) return;
    void buildSheets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, note?.id, paperSize, orientation, colorMode, includePaperLines, scope, currentPageNumber]);

  if (!open || !note) return null;

  const trimmedPlain = (note.plainText || '').trim();
  const hasRichNoteText =
    trimmedPlain.length > 0 &&
    !trimmedPlain.startsWith('PDF importado:') &&
    !trimmedPlain.startsWith('Imagem importada para anotações');

  const marginMm = MARGIN_MM[margins];
  const cssPageSize = `${PAPER_LABELS[paperSize].cssSize} ${orientation}`;

  const handlePrintNow = () => {
    if (previewSheets.length === 0 && !hasRichNoteText) return;
    setPrinting(true);

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      setPrinting(false);
      return;
    }

    const richSection = hasRichNoteText
      ? `<section class="sheet text-sheet" style="padding:${Math.max(10, marginMm)}mm;">
           <h1>${note.title.replace(/</g, '&lt;')}</h1>
           <div class="prose-body">${note.richHtml || `<pre>${trimmedPlain.replace(/</g, '&lt;')}</pre>`}</div>
         </section>`
      : '';

    const pageSections = previewSheets
      .map(
        (s) =>
          `<section class="sheet" style="padding:${marginMm}mm;">
             <img src="${s.dataUrl}" alt="Página ${s.pageNumber}" />
           </section>`
      )
      .join('\n');

    doc.open();
    doc.write(`<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${note.title.replace(/</g, '&lt;')}</title>
          <style>
            @page { size: ${cssPageSize}; margin: 0; }
            * { box-sizing: border-box; }
            body { margin: 0; padding: 0; background: #fff; font-family: sans-serif; color: #0f172a; }
            .sheet { width: 100vw; height: 100vh; page-break-after: always; display: flex; align-items: center; justify-content: center; overflow: hidden; }
            .sheet:last-child { page-break-after: auto; }
            .sheet img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
            .text-sheet { display: block; overflow: visible; height: auto; min-height: 100vh; }
            .text-sheet h1 { font-size: 18pt; margin: 0 0 10pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 6pt; }
            .prose-body { font-size: 11pt; line-height: 1.5; }
            ${colorMode !== 'color' ? 'body { filter: grayscale(100%); }' : ''}
          </style>
        </head>
        <body>
          ${richSection}
          ${pageSections}
        </body>
      </html>`);
    doc.close();

    window.setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        window.setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          setPrinting(false);
        }, 1200);
      }
    }, 280);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={onMinimize}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
        role="dialog"
        aria-label="Visualizar Impressão e Configurar Página"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Printer className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                Impressão &amp; Visualização Prévia
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {note.title} • {previewSheets.length} folha(s) pronta(s)
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar visualização de impressão"
            closeLabel="Fechar impressão"
          />
        </div>

        {/* Body: Settings Sidebar + Live Sheet Preview */}
        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          {/* Print Options Panel */}
          <div className="study-scroll w-full md:w-72 shrink-0 overflow-auto border-b md:border-b-0 md:border-r border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-4 text-xs">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Intervalo de Páginas
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                    scope === 'all'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  Todas ({pages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setScope('current')}
                  className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                    scope === 'current'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  Atual (Pág. {currentPageNumber})
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Tamanho do Papel
              </label>
              <select
                value={paperSize}
                onChange={(e) => setPaperSize(e.target.value as PageSizePreset)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              >
                {(Object.keys(PAPER_LABELS) as PageSizePreset[]).map((k) => (
                  <option key={k} value={k}>
                    {PAPER_LABELS[k].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Orientação
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'portrait', label: 'Retrato' },
                    { id: 'landscape', label: 'Paisagem' },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setOrientation(o.id)}
                    className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                      orientation === o.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Margens da Folha
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'normal', label: 'Padrão' },
                    { id: 'narrow', label: 'Estreita' },
                    { id: 'none', label: 'Sem' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMargins(m.id)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
                      margins === m.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Cor da Impressão
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'color', label: 'Colorido' },
                    { id: 'grayscale', label: 'P&B' },
                    { id: 'economy', label: 'Econômico' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColorMode(c.id)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium ${
                      colorMode === c.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 cursor-pointer">
              <span className="font-medium text-[var(--text-primary)]">Incluir pauta / fundo</span>
              <input
                type="checkbox"
                checked={includePaperLines}
                onChange={(e) => setIncludePaperLines(e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
            </label>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                disabled={rendering || printing}
                onClick={handlePrintNow}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
              >
                {printing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Printer className="h-4 w-4" />
                )}
                {printing ? 'Preparando impressora...' : 'Imprimir Agora'}
              </button>

              <button
                type="button"
                disabled={rendering}
                onClick={() => void buildSheets()}
                className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${rendering ? 'animate-spin' : ''}`} />
                Atualizar Pré-visualização
              </button>
            </div>
          </div>

          {/* Live Sheet-by-Sheet Preview Area */}
          <div className="study-scroll flex-1 overflow-auto bg-[var(--bg-surface-muted)] p-5">
            {rendering && previewSheets.length === 0 ? (
              <div className="flex h-full items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
                Renderizando folhas para visualização de impressão...
              </div>
            ) : (
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-6">
                {hasRichNoteText && (
                  <div
                    className="w-full rounded-md border border-slate-300 bg-white text-slate-900 shadow-lg"
                    style={{ padding: `${Math.max(14, marginMm * 2)}px` }}
                  >
                    <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
                      <h3 className="font-display text-base font-bold">{note.title}</h3>
                      <span className="text-[10px] font-semibold uppercase text-slate-400">
                        Texto do Caderno
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                      {trimmedPlain}
                    </p>
                  </div>
                )}

                {previewSheets.map((sheet) => (
                  <div key={sheet.pageNumber} className="w-full space-y-1.5">
                    <div className="flex items-center justify-between px-1 text-[11px] font-medium text-[var(--text-secondary)]">
                      <span>Página {sheet.pageNumber}</span>
                      <span>
                        {PAPER_LABELS[paperSize].cssSize} •{' '}
                        {orientation === 'portrait' ? 'Retrato' : 'Paisagem'}
                      </span>
                    </div>
                    <div
                      className="w-full overflow-hidden rounded-md border border-slate-300 bg-white shadow-lg"
                      style={{ padding: `${marginMm * 1.6}px` }}
                    >
                      <img
                        src={sheet.dataUrl}
                        alt={`Prévia de impressão página ${sheet.pageNumber}`}
                        className="w-full h-auto block object-contain"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
