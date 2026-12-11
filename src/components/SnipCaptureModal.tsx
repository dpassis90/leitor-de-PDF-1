import React, { useEffect, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Download,
  Globe,
  ImagePlus,
  Languages,
  Loader2,
  ScanText,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { WindowHeaderActions } from './WindowControlsHeader';

export interface SnipCapturePayload {
  imageDataUrl: string;
  pageTextExcerpt: string;
  pageNumber: number;
  noteTitle: string;
}

interface SnipCaptureModalProps {
  capture: SnipCapturePayload | null;
  minimized?: boolean;
  onMinimize?: () => void;
  onClose: () => void;
  onInsertImageIntoPage: (dataUrl: string, label: string) => void;
  onOpenInImageEditor: (dataUrl: string, label: string) => void;
  onSendTextToAi: (text: string) => void;
  onInsertTextIntoNote: (text: string) => void;
}

export const SnipCaptureModal: React.FC<SnipCaptureModalProps> = ({
  capture,
  minimized = false,
  onMinimize,
  onClose,
  onInsertImageIntoPage,
  onOpenInImageEditor,
  onSendTextToAi,
  onInsertTextIntoNote,
}) => {
  const [extractedText, setExtractedText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const [copiedTxt, setCopiedTxt] = useState(false);
  const [aiResult, setAiResult] = useState<{ title: string; text: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!capture) {
      setExtractedText('');
      setExtracting(false);
      setCopiedImg(false);
      setCopiedTxt(false);
      setAiResult(null);
      setAiLoading(false);
      setErrorMsg(null);
      return;
    }
    setExtractedText(capture.pageTextExcerpt || '');
  }, [capture]);

  if (!capture) return null;

  const handleCopyImage = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch(capture.imageDataUrl);
      const blob = await res.blob();
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
        setCopiedImg(true);
        setTimeout(() => setCopiedImg(false), 1800);
      } else {
        throw new Error('Cópia direta de imagem não suportada; use Baixar PNG.');
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível copiar a imagem.'
      );
    }
  };

  const handleExtractTextOcr = async () => {
    setExtracting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/handwriting-ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: capture.imageDataUrl,
          mimeType: 'image/png',
          contextHint: `${capture.noteTitle} Pág. ${capture.pageNumber} — transcreva todo o texto visível exatamente como aparece`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Falha ao ler texto da captura.');
      const text = String(data.recognizedText || '').trim();
      setExtractedText(text || capture.pageTextExcerpt || '');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao extrair texto da captura.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleCopyText = async () => {
    if (!extractedText.trim()) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopiedTxt(true);
      setTimeout(() => setCopiedTxt(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleQuickAi = async (mode: 'define' | 'translate') => {
    const text = extractedText.trim();
    if (!text) return;
    setAiLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode,
          documentTitle: capture.noteTitle,
          selection: text,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro na consulta.');
      setAiResult({
        title: mode === 'translate' ? 'Tradução (PT-BR)' : 'Definição Rápida',
        text: data.answer || '',
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha na consulta IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleDownloadPng = () => {
    const a = document.createElement('a');
    a.href = capture.imageDataUrl;
    a.download = `recorte-pag-${capture.pageNumber}.png`;
    a.click();
  };

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4'}>
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
          <div>
            <h3 className="font-display text-sm font-semibold text-[var(--text-primary)]">
              Captura &amp; Recorte · Pág. {capture.pageNumber}
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-[380px]">
              {capture.noteTitle}
            </p>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar captura mantendo recorte"
            closeLabel="Fechar captura"
          />
        </div>

        {/* Body */}
        <div className="study-scroll flex-1 space-y-4 overflow-auto p-4 text-xs">
          {/* Cropped Image Preview */}
          <div className="flex max-h-64 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-slate-100 dark:bg-slate-900 p-2">
            <img
              src={capture.imageDataUrl}
              alt="Recorte capturado"
              className="max-h-56 max-w-full rounded object-contain shadow-xs"
            />
          </div>

          {/* Image Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyImage}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-white hover:opacity-95"
            >
              {copiedImg ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
              {copiedImg ? 'Imagem Copiada!' : 'Copiar Imagem'}
            </button>
            <button
              type="button"
              onClick={() => {
                onInsertImageIntoPage(capture.imageDataUrl, `Recorte Pág. ${capture.pageNumber}`);
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Inserir na Folha
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenInImageEditor(capture.imageDataUrl, `Recorte Pág. ${capture.pageNumber}`);
                onClose();
              }}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <Sliders className="h-3.5 w-3.5" />
              Editor Avançado
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
            >
              <Download className="h-3.5 w-3.5" />
              Baixar PNG
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Text Extraction & OCR Selection */}
          <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                Texto do Recorte (OCR &amp; Seleção)
              </span>
              <button
                type="button"
                disabled={extracting}
                onClick={handleExtractTextOcr}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50"
              >
                {extracting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanText className="h-3.5 w-3.5" />}
                {extracting ? 'Lendo texto...' : 'Extrair Texto da Imagem (IA)'}
              </button>
            </div>

            <textarea
              value={extractedText}
              onChange={(e) => setExtractedText(e.target.value)}
              rows={4}
              placeholder="Clique em 'Extrair Texto da Imagem (IA)' para reconhecer o texto recortado ou edite aqui..."
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-xs leading-relaxed text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />

            {extractedText.trim() && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:bg-[var(--bg-surface-muted)]"
                >
                  {copiedTxt ? <Check className="h-3 w-3 text-emerald-600" /> : <ClipboardCopy className="h-3 w-3" />}
                  {copiedTxt ? 'Texto Copiado!' : 'Copiar Texto'}
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleQuickAi('define')}
                  className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent-primary)]"
                >
                  <Sparkles className="h-3 w-3 text-[var(--accent-primary)]" />
                  Explicar / Definir
                </button>
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void handleQuickAi('translate')}
                  className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent-primary)]"
                >
                  <Languages className="h-3 w-3 text-[var(--accent-primary)]" />
                  Traduzir (PT-BR)
                </button>
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(extractedText.trim().slice(0, 140))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--accent-primary)]"
                >
                  <Globe className="h-3 w-3" />
                  Buscar Web
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onSendTextToAi(extractedText.trim());
                    onClose();
                  }}
                  className="flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)]"
                >
                  Enviar ao Assistente IA
                </button>
              </div>
            )}

            {aiLoading && (
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--accent-primary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analisando trecho recortado...
              </div>
            )}

            {aiResult && (
              <div className="rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--bg-surface)] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--accent-primary)]">{aiResult.title}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onInsertTextIntoNote(aiResult.text);
                      onClose();
                    }}
                    className="font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    Inserir no Caderno
                  </button>
                </div>
                <p className="whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">
                  {aiResult.text}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
