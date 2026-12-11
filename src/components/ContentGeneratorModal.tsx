import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  FilePlus2,
  FileText,
  FileUp,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { processPdfFile } from '../lib/pdfProcessor';
import type { NotePage, StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

export interface GeneratedDocResult {
  title: string;
  subtitle: string;
  richHtml: string;
  plainText: string;
  pages: Array<{
    pageNumber: number;
    extractedText: string;
    backgroundImage: string;
  }>;
}

interface AttachedSource {
  id: string;
  title: string;
  text: string;
  kind: 'upload' | 'library';
  pageCount: number;
}

interface ContentGeneratorModalProps {
  open: boolean;
  minimized?: boolean;
  existingNotes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
  onMinimize?: () => void;
  onClose: () => void;
  onDocumentGenerated: (doc: GeneratedDocResult) => Promise<void> | void;
}

interface GeneratedPageDto {
  pageNumber: number;
  heading: string;
  sections: Array<{
    subheading: string;
    body: string;
    bullets: string[];
  }>;
  callout?: string;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  if (line) lines.push(line);
  return lines;
}

function renderGeneratedPdfPageImage(
  docTitle: string,
  subtitle: string,
  page: GeneratedPageDto,
  totalPages: number
): string {
  const W = 794;
  const H = 1123;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean A4 PDF White Page
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Subtle top bar accent
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(48, 44, W - 96, 4);

  // Header metadata
  ctx.fillStyle = '#64748b';
  ctx.font = '600 12px "DM Sans", sans-serif';
  ctx.fillText(docTitle.slice(0, 72), 48, 70);
  const pgLabel = `Página ${page.pageNumber} de ${totalPages}`;
  const pgW = ctx.measureText(pgLabel).width;
  ctx.fillText(pgLabel, W - 48 - pgW, 70);

  let y = 104;

  if (page.pageNumber === 1) {
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 24px "Plus Jakarta Sans", "DM Sans", sans-serif';
    const titleLines = wrapLines(ctx, docTitle, W - 96).slice(0, 2);
    for (const ln of titleLines) {
      ctx.fillText(ln, 48, y);
      y += 30;
    }
    if (subtitle) {
      ctx.fillStyle = '#475569';
      ctx.font = '400 14px "DM Sans", sans-serif';
      const subLines = wrapLines(ctx, subtitle, W - 96).slice(0, 2);
      for (const ln of subLines) {
        ctx.fillText(ln, 48, y);
        y += 20;
      }
    }
    y += 10;
  }

  // Page Heading
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '700 18px "Plus Jakarta Sans", "DM Sans", sans-serif';
  const headingLines = wrapLines(ctx, page.heading || `Seção ${page.pageNumber}`, W - 96).slice(0, 2);
  for (const ln of headingLines) {
    ctx.fillText(ln, 48, y);
    y += 24;
  }

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, y);
  ctx.lineTo(W - 48, y);
  ctx.stroke();
  y += 22;

  const maxY = H - 86;

  for (const sec of page.sections || []) {
    if (y > maxY - 40) break;

    if (sec.subheading) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 14.5px "DM Sans", sans-serif';
      const subH = wrapLines(ctx, sec.subheading, W - 96).slice(0, 2);
      for (const ln of subH) {
        if (y > maxY) break;
        ctx.fillText(ln, 48, y);
        y += 20;
      }
      y += 2;
    }

    if (sec.body) {
      ctx.fillStyle = '#1e293b';
      ctx.font = '400 13.5px "DM Sans", sans-serif';
      const bodyLines = wrapLines(ctx, sec.body, W - 96);
      for (const ln of bodyLines) {
        if (y > maxY) break;
        ctx.fillText(ln, 48, y);
        y += 20;
      }
      y += 6;
    }

    if (Array.isArray(sec.bullets) && sec.bullets.length > 0) {
      ctx.fillStyle = '#334155';
      ctx.font = '400 13px "DM Sans", sans-serif';
      for (const b of sec.bullets) {
        if (y > maxY) break;
        const bLines = wrapLines(ctx, b, W - 122);
        bLines.forEach((ln, idx) => {
          if (y > maxY) return;
          if (idx === 0) {
            ctx.fillStyle = '#1d4ed8';
            ctx.fillText('•', 58, y);
            ctx.fillStyle = '#334155';
          }
          ctx.fillText(ln, 74, y);
          y += 19;
        });
      }
      y += 8;
    }
    y += 6;
  }

  // Callout box at bottom if room permits
  if (page.callout && y < maxY - 54) {
    const callLines = wrapLines(ctx, page.callout, W - 128).slice(0, 4);
    const boxH = Math.max(44, callLines.length * 19 + 22);
    if (y + boxH <= H - 54) {
      ctx.fillStyle = '#eff6ff';
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(48, y, W - 96, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1e40af';
      ctx.font = '600 12.5px "DM Sans", sans-serif';
      let cy = y + 22;
      for (const ln of callLines) {
        ctx.fillText(ln, 64, cy);
        cy += 19;
      }
    }
  }

  // Footer
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 11px "DM Sans", sans-serif';
  ctx.fillText('Material gerado por Assistência I.A. · Caderno Studio', 48, H - 30);

  return canvas.toDataURL('image/jpeg', 0.85);
}

const STYLE_MODES = [
  { id: 'apostila', label: 'Apostila Completa' },
  { id: 'resumo', label: 'Resumo Estruturado' },
  { id: 'questoes', label: 'Questões Comentadas' },
  { id: 'esquema', label: 'Guia de Revisão' },
];

export const ContentGeneratorModal: React.FC<ContentGeneratorModalProps> = ({
  open,
  minimized = false,
  existingNotes,
  pagesByNote,
  onMinimize,
  onClose,
  onDocumentGenerated,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sources, setSources] = useState<AttachedSource[]>([]);
  const [titleHint, setTitleHint] = useState('');
  const [styleMode, setStyleMode] = useState('apostila');
  const [prompt, setPrompt] = useState('');
  const [readingFiles, setReadingFiles] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const libraryPdfs = existingNotes.filter((n) => n.docType === 'pdf' || n.plainText.trim().length > 40);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setErrorMsg(null);
    setReadingFiles(true);

    try {
      const added: AttachedSource[] = [];
      for (const file of files) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.txt') || lower.endsWith('.md')) {
          const text = await file.text();
          added.push({
            id: `src_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            title: file.name,
            text,
            kind: 'upload',
            pageCount: 1,
          });
        } else {
          const parsed = await processPdfFile(file, 25);
          added.push({
            id: `src_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            title: parsed.title || file.name,
            text: parsed.combinedText,
            kind: 'upload',
            pageCount: parsed.pages.length,
          });
        }
      }
      setSources((prev) => [...prev, ...added]);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao ler o arquivo PDF selecionado.');
    } finally {
      setReadingFiles(false);
    }
  };

  const toggleLibrarySource = (note: StudyNote) => {
    const already = sources.some((s) => s.id === `lib_${note.id}`);
    if (already) {
      setSources((prev) => prev.filter((s) => s.id !== `lib_${note.id}`));
      return;
    }
    const pages = pagesByNote[note.id] || [];
    const combined = [
      note.plainText,
      ...pages.map((p) => (p.extractedText ? `[Pág. ${p.pageNumber}] ${p.extractedText}` : '')),
    ]
      .filter(Boolean)
      .join('\n\n');

    setSources((prev) => [
      ...prev,
      {
        id: `lib_${note.id}`,
        title: note.title,
        text: combined || note.title,
        kind: 'library',
        pageCount: note.pageCount || pages.length || 1,
      },
    ]);
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && sources.length === 0) {
      setErrorMsg('Adicione ao menos um PDF ou escreva as instruções no campo de prompt.');
      return;
    }

    setErrorMsg(null);
    setGenerating(true);

    try {
      const res = await fetch('/api/ai/generate-content-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          docTitleHint: titleHint.trim(),
          styleMode,
          sources: sources.map((s) => ({ title: s.title, text: s.text })),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        title?: string;
        subtitle?: string;
        pages?: GeneratedPageDto[];
      };

      if (!res.ok) {
        throw new Error(data.error || 'Falha ao gerar o material.');
      }

      const finalTitle = (data.title || titleHint || 'Material Gerado por I.A.').trim();
      const finalSubtitle = (data.subtitle || '').trim();
      const rawPages = Array.isArray(data.pages) && data.pages.length > 0 ? data.pages : [];

      const builtPages = rawPages.map((pg, idx) => {
        const pageNum = idx + 1;
        const backgroundImage = renderGeneratedPdfPageImage(
          finalTitle,
          finalSubtitle,
          { ...pg, pageNumber: pageNum },
          rawPages.length
        );
        const extractedText = [
          pg.heading,
          ...(pg.sections || []).flatMap((sec) => [
            sec.subheading,
            sec.body,
            ...(sec.bullets || []).map((b) => `• ${b}`),
          ]),
          pg.callout ? `Destaque: ${pg.callout}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        return {
          pageNumber: pageNum,
          extractedText,
          backgroundImage,
        };
      });

      const richHtmlParts = [
        `<h1>${finalTitle}</h1>`,
        finalSubtitle ? `<p><em>${finalSubtitle}</em></p>` : '',
        ...rawPages.map((pg) => {
          const secs = (pg.sections || [])
            .map((sec) => {
              const bulletsHtml =
                sec.bullets && sec.bullets.length > 0
                  ? `<ul>${sec.bullets.map((b) => `<li>${b}</li>`).join('')}</ul>`
                  : '';
              return `<h3>${sec.subheading}</h3><p>${sec.body}</p>${bulletsHtml}`;
            })
            .join('');
          const calloutHtml = pg.callout
            ? `<blockquote><strong>Destaque:</strong> ${pg.callout}</blockquote>`
            : '';
          return `<h2>Página ${pg.pageNumber} — ${pg.heading}</h2>${secs}${calloutHtml}`;
        }),
      ];

      const plainText = builtPages
        .map((p) => `[Página ${p.pageNumber}]\n${p.extractedText}`)
        .join('\n\n');

      await onDocumentGenerated({
        title: finalTitle,
        subtitle: finalSubtitle,
        richHtml: richHtmlParts.filter(Boolean).join('\n'),
        plainText,
        pages: builtPages,
      });

      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao gerar conteúdo em PDF.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className={
        minimized
          ? 'hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4'
      }
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-5 w-5 text-[var(--accent-primary)] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                Gerador de Conteúdo I.A. (Novo PDF no App)
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                Adicione PDFs de referência, escreva o prompt e gere um documento estruturado em nova aba.
              </p>
            </div>
          </div>
          <WindowHeaderActions onMinimize={onMinimize} onClose={onClose} />
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* 1. Attach PDFs */}
          <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                1. PDFs e Documentos de Base ({sources.length})
              </span>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,application/pdf"
                  multiple
                  className="hidden"
                  onChange={handleUploadFiles}
                />
                <button
                  type="button"
                  disabled={readingFiles}
                  onClick={() => fileInputRef.current?.click()}
                  title="Enviar um ou mais arquivos PDF do computador ou celular"
                  className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  {readingFiles ? 'Lendo PDFs...' : 'Adicionar PDFs'}
                </button>
              </div>
            </div>

            {sources.length > 0 ? (
              <div className="space-y-1.5 pt-1">
                {sources.map((src) => (
                  <div
                    key={src.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-3.5 w-3.5 text-red-600 shrink-0" />
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {src.title}
                      </span>
                      <span className="font-mono-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                        {src.pageCount}p
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSources((prev) => prev.filter((s) => s.id !== src.id))}
                      title="Remover documento da lista"
                      className="rounded p-1 text-[var(--text-secondary)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[var(--text-secondary)]">
                Envie um ou mais PDFs acima ou selecione arquivos já salvos abaixo (opcional).
              </p>
            )}

            {libraryPdfs.length > 0 && (
              <div className="pt-2 border-t border-[var(--border-hairline)] space-y-1.5">
                <span className="block text-[11px] font-medium text-[var(--text-secondary)]">
                  Ou reutilizar da sua biblioteca:
                </span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                  {libraryPdfs.slice(0, 12).map((n) => {
                    const selected = sources.some((s) => s.id === `lib_${n.id}`);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => toggleLibrarySource(n)}
                        title={`Usar "${n.title}" como referência`}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] transition-colors ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <BookOpen className="h-3 w-3 shrink-0" />
                        <span className="max-w-[160px] truncate">{n.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 2. Title & Style */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--text-secondary)]">
                Título do Documento (Opcional)
              </span>
              <input
                type="text"
                value={titleHint}
                onChange={(e) => setTitleHint(e.target.value)}
                placeholder="Ex: Apostila Completa de Direito Administrativo"
                className="w-full min-h-[38px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
              />
            </label>

            <div className="space-y-1">
              <span className="block font-semibold text-[var(--text-secondary)]">
                Estrutura do Material
              </span>
              <div className="grid grid-cols-2 gap-1">
                {STYLE_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setStyleMode(m.id)}
                    title={`Gerar material no formato ${m.label}`}
                    className={`min-h-[34px] rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      styleMode === m.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Prompt & Instructions */}
          <label className="block space-y-1.5">
            <span className="font-semibold text-[var(--text-primary)]">
              2. Prompt e Informações do Material a Ser Gerado
            </span>
            <textarea
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Descreva exatamente o que a I.A. deve gerar com base nos PDFs (ex: crie uma apostila objetiva com resumo por tópicos, quadros comparativos em destaque, fórmulas importantes e 5 questões comentadas passo a passo)..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
            />
          </label>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50/70 dark:bg-red-950/30 p-3 text-red-700 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              title="Cancelar e fechar gerador"
              className="min-h-[38px] rounded-xl border border-[var(--border-hairline)] px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={generating || readingFiles}
              onClick={() => void handleGenerate()}
              title="Gerar documento estruturado em formato PDF e abrir em nova aba"
              className="min-h-[38px] inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Gerando Documento PDF...
                </>
              ) : (
                <>
                  <FilePlus2 className="h-4 w-4" />
                  Gerar Conteúdo em Nova Aba
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
