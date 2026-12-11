import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FilePlus2,
  Globe,
  Highlighter,
  Languages,
  Link2,
  Loader2,
  Strikethrough,
  Underline,
  X,
} from 'lucide-react';
import { sanitizeHref } from '../lib/linkUtils';

export type SelectionActionMode = 'define' | 'translate' | 'web-search' | 'hyperlink';

export interface AttachHyperlinkPayload {
  label: string;
  url: string;
  excerpt: string;
  range: Range | null;
  pageId?: string;
  boxId?: string;
}

interface SelectionSource {
  title: string;
  url: string;
}

interface SelectionActionResult {
  mode: SelectionActionMode;
  // define
  title?: string;
  definition?: string;
  keyPoints?: string[];
  // translate
  detectedLanguage?: string;
  detectedCode?: string;
  translatedText?: string;
  notes?: string;
  // web-search
  answer?: string;
  sources?: SelectionSource[];
}

export interface PdfSelectionHighlightPayload {
  action: 'highlight' | 'strike' | 'underline';
  pageId: string;
  rects: Array<{ left: number; top: number; width: number; height: number }>;
}

interface SelectionLookupPopoverProps {
  workspaceRef: React.RefObject<HTMLElement | null>;
  documentTitle: string;
  disabled?: boolean;
  onInsertIntoNote?: (text: string) => void;
  onAttachHyperlink?: (payload: AttachHyperlinkPayload) => void;
  onHighlightPdfSelection?: (payload: PdfSelectionHighlightPayload) => void;
  onShowToast?: (msg: string) => void;
}

interface AnchorPos {
  x: number;
  yTop: number;
  yBottom: number;
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const SelectionLookupPopover: React.FC<SelectionLookupPopoverProps> = ({
  workspaceRef,
  documentTitle,
  disabled = false,
  onInsertIntoNote,
  onAttachHyperlink,
  onHighlightPdfSelection,
  onShowToast,
}) => {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const resultBoxRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const savedTextBoxRef = useRef<{ pageId?: string; boxId?: string; isRichText?: boolean } | null>(null);

  const [selectedExcerpt, setSelectedExcerpt] = useState('');
  const [anchor, setAnchor] = useState<AnchorPos | null>(null);
  const [activeMode, setActiveMode] = useState<SelectionActionMode | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SelectionActionResult | null>(null);
  const [cacheByMode, setCacheByMode] = useState<Partial<Record<SelectionActionMode, SelectionActionResult>>>({});

  const [linkTitleDraft, setLinkTitleDraft] = useState('');
  const [linkUrlDraft, setLinkUrlDraft] = useState('');
  const [linkFormError, setLinkFormError] = useState<string | null>(null);

  const [partialCopyText, setPartialCopyText] = useState('');
  const [copiedState, setCopiedState] = useState<'none' | 'all' | 'partial'>('none');

  const closeAll = useCallback(() => {
    setSelectedExcerpt('');
    setAnchor(null);
    setActiveMode(null);
    setLoading(false);
    setErrorMsg(null);
    setResult(null);
    setCacheByMode({});
    setLinkTitleDraft('');
    setLinkUrlDraft('');
    setLinkFormError(null);
    setPartialCopyText('');
    setCopiedState('none');
    savedRangeRef.current = null;
    savedTextBoxRef.current = null;
  }, []);

  // Detect text selection inside workspaceRef (RichTextLayer, extracted PDF text, or page textboxes)
  useEffect(() => {
    if (disabled) {
      closeAll();
      return;
    }

    const detectSelection = () => {
      const root = workspaceRef.current;
      if (!root) return;

      // Ignore selection events originating inside the popover itself (used for partial copy)
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && popoverRef.current?.contains(activeEl)) {
        return;
      }

      // Case 1: Selection inside a textarea/input inside the workspace (e.g., free-text, text-box, post-it)
      if (
        activeEl &&
        activeEl.tagName === 'TEXTAREA' &&
        root.contains(activeEl) &&
        !popoverRef.current?.contains(activeEl)
      ) {
        const ta = activeEl as HTMLTextAreaElement;
        const start = ta.selectionStart ?? 0;
        const end = ta.selectionEnd ?? 0;
        const text = ta.value.slice(start, end).trim();
        if (text.length >= 1 && text.length <= 3000) {
          const rect = ta.getBoundingClientRect();
          savedRangeRef.current = null;
          savedTextBoxRef.current = {
            boxId: ta.dataset.textboxId || undefined,
            pageId: ta.dataset.pageId || undefined,
          };
          setSelectedExcerpt((prev) => {
            if (prev !== text) {
              setActiveMode(null);
              setResult(null);
              setErrorMsg(null);
              setCacheByMode({});
              setPartialCopyText('');
            }
            return text;
          });
          setAnchor({
            x: rect.left + rect.width / 2,
            yTop: rect.top,
            yBottom: rect.bottom,
          });
        }
        return;
      }

      // Case 2: Standard DOM selection in RichTextLayer or PDF extracted text
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;

      const anchorNode = sel.anchorNode;
      if (anchorNode && popoverRef.current?.contains(anchorNode)) {
        return;
      }
      if (!anchorNode || !root.contains(anchorNode)) {
        return;
      }

      const text = sel.toString().trim();
      if (!text || text.length > 3000) return;

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      savedRangeRef.current = range.cloneRange();
      const anchorEl = anchorNode instanceof Element ? anchorNode : anchorNode.parentElement;
      const pageEl = anchorEl?.closest?.('[data-stylus-page-id]') as HTMLElement | null;
      const richEl = anchorEl?.closest?.('[contenteditable="true"]') as HTMLElement | null;
      savedTextBoxRef.current = {
        pageId: pageEl?.dataset.stylusPageId || undefined,
        isRichText: Boolean(richEl),
      };

      setSelectedExcerpt((prev) => {
        if (prev !== text) {
          setActiveMode(null);
          setResult(null);
          setErrorMsg(null);
          setCacheByMode({});
          setPartialCopyText('');
        }
        return text;
      });
      setAnchor({
        x: rect.left + rect.width / 2,
        yTop: rect.top,
        yBottom: rect.bottom,
      });
    };

    const onMouseUp = () => {
      window.setTimeout(detectSelection, 20);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.shiftKey || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        window.setTimeout(detectSelection, 20);
      }
    };
    const onTouchEnd = () => {
      window.setTimeout(detectSelection, 60);
    };

    const onMouseDownOutside = (e: MouseEvent) => {
      if (popoverRef.current && popoverRef.current.contains(e.target as Node)) {
        return;
      }
      // If user clicked outside popover without dragging a new selection, clear when selection collapses
      window.setTimeout(() => {
        const sel = window.getSelection();
        const activeEl = document.activeElement as HTMLElement | null;
        const taSelected =
          activeEl &&
          activeEl.tagName === 'TEXTAREA' &&
          workspaceRef.current?.contains(activeEl) &&
          (activeEl as HTMLTextAreaElement).selectionStart !== (activeEl as HTMLTextAreaElement).selectionEnd;
        const domSelected =
          sel &&
          !sel.isCollapsed &&
          sel.toString().trim().length > 0 &&
          sel.anchorNode &&
          workspaceRef.current?.contains(sel.anchorNode);

        if (!taSelected && !domSelected) {
          closeAll();
        }
      }, 40);
    };

    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('pointerup', onMouseUp);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('touchend', onTouchEnd);
    document.addEventListener('mousedown', onMouseDownOutside);
    return () => {
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('pointerup', onMouseUp);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('mousedown', onMouseDownOutside);
    };
  }, [workspaceRef, disabled, closeAll]);

  const openHyperlinkEditor = () => {
    setActiveMode('hyperlink');
    setErrorMsg(null);
    setLinkFormError(null);
    setLinkTitleDraft(selectedExcerpt.slice(0, 80));
    setLinkUrlDraft('');
  };

  const applySelectionMarkup = (action: 'highlight' | 'strike' | 'underline') => {
    const range = savedRangeRef.current;
    const meta = savedTextBoxRef.current;
    if (range && meta?.pageId && onHighlightPdfSelection) {
      const pageEl = document.querySelector<HTMLElement>(`[data-stylus-page-id="${meta.pageId}"]`);
      if (pageEl) {
        const pRect = pageEl.getBoundingClientRect();
        const rawRects = Array.from(range.getClientRects()).filter(
          (r) => r.width >= 2 && r.height >= 2
        );
        const normalized = (rawRects.length > 0 ? rawRects : [range.getBoundingClientRect()])
          .filter((r) => r.width >= 2 && r.height >= 2)
          .map((r) => ({
            left: Math.max(0, Math.min(1, (r.left - pRect.left) / Math.max(1, pRect.width))),
            top: Math.max(0, Math.min(1, (r.top - pRect.top) / Math.max(1, pRect.height))),
            width: Math.max(0.005, Math.min(1, r.width / Math.max(1, pRect.width))),
            height: Math.max(0.005, Math.min(1, r.height / Math.max(1, pRect.height))),
          }));
        if (normalized.length > 0) {
          onHighlightPdfSelection({ action, pageId: meta.pageId, rects: normalized });
          window.getSelection()?.removeAllRanges();
          closeAll();
          return;
        }
      }
    }
    if (range && meta?.isRichText) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (action === 'highlight') document.execCommand('hiliteColor', false, '#fef08a');
      if (action === 'strike') document.execCommand('strikeThrough');
      if (action === 'underline') document.execCommand('underline');
      onShowToast?.('Formatação aplicada ao texto.');
      closeAll();
      return;
    }
    onShowToast?.('Selecione um trecho no PDF ou no editor para aplicar marcação.');
  };

  const handleQuickCopySelection = async () => {
    const ok = await copyToClipboard(selectedExcerpt);
    if (ok) {
      onShowToast?.('Trecho copiado para a área de transferência!');
      closeAll();
    }
  };

  const runAction = async (mode: SelectionActionMode) => {
    if (mode === 'hyperlink') {
      openHyperlinkEditor();
      return;
    }
    if (!selectedExcerpt) return;
    setActiveMode(mode);
    setErrorMsg(null);
    setPartialCopyText('');
    setCopiedState('none');

    const cached = cacheByMode[mode];
    if (cached) {
      setResult(cached);
      return;
    }

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/ai/selection-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          selection: selectedExcerpt,
          documentTitle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao consultar o assistente.');
      }
      const typed = data as SelectionActionResult;
      setResult(typed);
      setCacheByMode((prev) => ({ ...prev, [mode]: typed }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível concluir a consulta.');
    } finally {
      setLoading(false);
    }
  };

  const fullPlainResult = useMemo(() => {
    if (!result) return '';
    if (result.mode === 'translate') {
      const parts = [
        result.detectedLanguage ? `[${result.detectedLanguage} → Português (BR)]` : '',
        result.translatedText || '',
        result.notes ? `Nota: ${result.notes}` : '',
      ].filter(Boolean);
      return parts.join('\n\n');
    }
    if (result.mode === 'web-search') {
      return result.answer || '';
    }
    const lines = [
      result.title || '',
      result.definition || '',
      ...(result.keyPoints || []).map((k) => `• ${k}`),
    ].filter(Boolean);
    return lines.join('\n');
  }, [result]);

  const captureResultSubSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !resultBoxRef.current) {
      return;
    }
    if (sel.anchorNode && resultBoxRef.current.contains(sel.anchorNode)) {
      const snippet = sel.toString().trim();
      if (snippet) {
        setPartialCopyText(snippet);
      }
    }
  };

  const handleCopyAll = async () => {
    const ok = await copyToClipboard(fullPlainResult);
    if (ok) {
      setCopiedState('all');
      window.setTimeout(() => setCopiedState('none'), 1800);
    }
  };

  const handleCopyPartial = async () => {
    const liveSel = window.getSelection();
    let snippet = partialCopyText;
    if (
      liveSel &&
      !liveSel.isCollapsed &&
      resultBoxRef.current &&
      liveSel.anchorNode &&
      resultBoxRef.current.contains(liveSel.anchorNode)
    ) {
      const liveText = liveSel.toString().trim();
      if (liveText) snippet = liveText;
    }
    if (!snippet) return;
    const ok = await copyToClipboard(snippet);
    if (ok) {
      setCopiedState('partial');
      window.setTimeout(() => setCopiedState('none'), 1800);
    }
  };

  if (!selectedExcerpt || !anchor) return null;

  const isExpanded = activeMode !== null;
  const panelWidth = isExpanded ? Math.min(430, window.innerWidth - 24) : Math.min(410, window.innerWidth - 24);
  const clampedLeft = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, anchor.x - panelWidth / 2));

  // Position cleanly above selection if room exists; otherwise below
  const estimatedHeight = isExpanded ? 330 : 48;
  const placeBelow = anchor.yTop < estimatedHeight + 24;
  const topPos = placeBelow
    ? Math.min(window.innerHeight - estimatedHeight - 12, anchor.yBottom + 10)
    : Math.max(12, anchor.yTop - estimatedHeight - 10);

  const googleSearchHref = `https://www.google.com/search?q=${encodeURIComponent(selectedExcerpt.slice(0, 180))}`;

  return (
    <div
      ref={popoverRef}
      style={{
        left: `${clampedLeft}px`,
        top: isExpanded ? `${Math.max(12, Math.min(window.innerHeight - 360, topPos))}px` : `${topPos}px`,
        width: isExpanded ? `${panelWidth}px` : 'auto',
        maxWidth: 'calc(100vw - 24px)',
      }}
      className="fixed z-50 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xl transition-opacity duration-150"
    >
      {!isExpanded ? (
        /* Compact Action Bar directly over selection */
        <div className="flex flex-wrap items-center gap-1 p-1.5">
          {(savedTextBoxRef.current?.pageId || savedTextBoxRef.current?.isRichText) && (
            <>
              <button
                type="button"
                onClick={() => applySelectionMarkup('highlight')}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-amber-500/15 hover:text-amber-600 transition-colors whitespace-nowrap shrink-0"
                title="Grifar / passar marca-texto no trecho selecionado"
              >
                <Highlighter className="h-3.5 w-3.5 text-amber-500" />
                Grifar
              </button>
              <button
                type="button"
                onClick={() => applySelectionMarkup('underline')}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
                title="Sublinhar texto selecionado"
              >
                <Underline className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Sublinhar
              </button>
              <button
                type="button"
                onClick={() => applySelectionMarkup('strike')}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-red-500/10 hover:text-red-600 transition-colors whitespace-nowrap shrink-0"
                title="Riscar (tachado) texto selecionado"
              >
                <Strikethrough className="h-3.5 w-3.5 text-red-500" />
                Riscar
              </button>
              <div className="h-4 w-px bg-[var(--border-hairline)]" />
            </>
          )}

          <button
            type="button"
            onClick={() => void handleQuickCopySelection()}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
            title="Copiar trecho selecionado"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Copiar
          </button>

          <div className="h-4 w-px bg-[var(--border-hairline)]" />

          <button
            type="button"
            onClick={() => runAction('define')}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
            title="Explicação resumida com IA nativa do aplicativo"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Definição
          </button>

          <button
            type="button"
            onClick={() => runAction('translate')}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
            title="Detectar idioma e traduzir para Português Brasileiro"
          >
            <Languages className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Traduzir
          </button>

          <button
            type="button"
            onClick={() => runAction('web-search')}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
            title="Pesquisar seleção na internet"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Web
          </button>

          {onAttachHyperlink && (
            <button
              type="button"
              onClick={openHyperlinkEditor}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0"
              title="Vincular site ou link de aplicativo com nome personalizado"
            >
              <Link2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Link
            </button>
          )}

          <button
            type="button"
            onClick={closeAll}
            aria-label="Fechar ações da seleção"
            className="ml-0.5 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        /* Expanded In-App Quick Result Card */
        <div className="flex flex-col">
          {/* Header with mode switcher tabs */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => runAction('define')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeMode === 'define'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <BookOpen className="h-3 w-3" />
                Definição
              </button>
              <button
                type="button"
                onClick={() => runAction('translate')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeMode === 'translate'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Languages className="h-3 w-3" />
                Traduzir
              </button>
              <button
                type="button"
                onClick={() => runAction('web-search')}
                className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeMode === 'web-search'
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Globe className="h-3 w-3" />
                Internet
              </button>
              {onAttachHyperlink && (
                <button
                  type="button"
                  onClick={openHyperlinkEditor}
                  className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeMode === 'hyperlink'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Link2 className="h-3 w-3" />
                  Link
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={closeAll}
              aria-label="Fechar painel rápido"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Selected excerpt reference */}
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/55 px-3 py-1.5 text-[11px] text-[var(--text-secondary)] truncate">
            Seleção: <span className="font-medium text-[var(--text-primary)]">"{selectedExcerpt}"</span>
          </div>

          {/* Result Body (freely selectable for partial clipboard copy) */}
          <div
            ref={resultBoxRef}
            onMouseUp={captureResultSubSelection}
            onKeyUp={captureResultSubSelection}
            onTouchEnd={captureResultSubSelection}
            className="study-scroll max-h-60 overflow-y-auto px-3.5 py-3 text-xs leading-relaxed select-text"
          >
            {activeMode === 'hyperlink' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const safeUrl = sanitizeHref(linkUrlDraft);
                  if (!safeUrl) {
                    setLinkFormError('Informe um link válido (ex: https://site.com ou anki://abrir).');
                    return;
                  }
                  const label = linkTitleDraft.trim() || selectedExcerpt.slice(0, 60) || 'Abrir Link';
                  onAttachHyperlink?.({
                    label,
                    url: safeUrl,
                    excerpt: selectedExcerpt,
                    range: savedRangeRef.current,
                    pageId: savedTextBoxRef.current?.pageId,
                    boxId: savedTextBoxRef.current?.boxId,
                  });
                  closeAll();
                }}
                className="space-y-2.5"
              >
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-primary)]">
                    Nome ou Título do Link (exibido no lugar da URL)
                  </label>
                  <input
                    type="text"
                    value={linkTitleDraft}
                    onChange={(e) => setLinkTitleDraft(e.target.value)}
                    placeholder="Ex: Videoaula de Direito Constitucional"
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[var(--text-primary)]">
                    Endereço do Site ou Aplicativo
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={linkUrlDraft}
                    onChange={(e) => {
                      setLinkUrlDraft(e.target.value);
                      setLinkFormError(null);
                    }}
                    placeholder="https://... ou whatsapp://, anki://, notion://..."
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {['https://', 'whatsapp://', 'anki://', 'notion://'].map((prefix) => (
                      <button
                        key={prefix}
                        type="button"
                        onClick={() =>
                          setLinkUrlDraft((prev) =>
                            prev.startsWith(prefix) ? prev : `${prefix}${prev.replace(/^[a-zA-Z+.-]+:\/\//, '')}`
                          )
                        }
                        className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px] font-mono-nums text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {prefix}
                      </button>
                    ))}
                  </div>
                </div>

                {linkFormError && (
                  <p className="text-[11px] font-medium text-red-600">{linkFormError}</p>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeAll}
                    className="rounded-lg border border-[var(--border-hairline)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-95"
                  >
                    <Link2 className="h-3 w-3" />
                    Salvar Link
                  </button>
                </div>
              </form>
            )}

            {activeMode !== 'hyperlink' && loading && (
              <div className="flex items-center gap-2 py-6 justify-center text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
                <span>
                  {activeMode === 'translate'
                    ? 'Detectando idioma e traduzindo para PT-BR...'
                    : activeMode === 'web-search'
                      ? 'Buscando informações na internet...'
                      : 'Gerando definição rápida...'}
                </span>
              </div>
            )}

            {activeMode !== 'hyperlink' && !loading && errorMsg && (
              <div className="space-y-2 py-2 text-red-600">
                <p>{errorMsg}</p>
                <button
                  type="button"
                  onClick={() => activeMode && runAction(activeMode)}
                  className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                >
                  Tentar novamente
                </button>
              </div>
            )}

            {activeMode !== 'hyperlink' && !loading && !errorMsg && result?.mode === 'define' && (
              <div className="space-y-2">
                {result.title && (
                  <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {result.title}
                  </p>
                )}
                <p className="whitespace-pre-wrap text-[var(--text-primary)]">{result.definition}</p>
                {result.keyPoints && result.keyPoints.length > 0 && (
                  <ul className="space-y-1 border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--text-secondary)]">
                    {result.keyPoints.map((pt, i) => (
                      <li key={i} className="leading-snug">
                        • {pt}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeMode !== 'hyperlink' && !loading && !errorMsg && result?.mode === 'translate' && (
              <div className="space-y-2">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  Idioma detectado:{' '}
                  <span className="font-semibold text-[var(--accent-primary)]">
                    {result.detectedLanguage}
                  </span>
                  <span aria-hidden="true"> → </span>
                  <span className="font-medium text-[var(--text-primary)]">Português (Brasil)</span>
                </div>
                <p className="whitespace-pre-wrap text-[13px] font-medium leading-relaxed text-[var(--text-primary)]">
                  {result.translatedText}
                </p>
                {result.notes && (
                  <p className="border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--text-secondary)]">
                    Observação: {result.notes}
                  </p>
                )}
              </div>
            )}

            {activeMode !== 'hyperlink' && !loading && !errorMsg && result?.mode === 'web-search' && (
              <div className="space-y-2.5">
                <p className="whitespace-pre-wrap text-[var(--text-primary)]">
                  {result.answer || 'Resumo web indisponível para este trecho.'}
                </p>
                {result.sources && result.sources.length > 0 && (
                  <div className="space-y-1 border-t border-[var(--border-hairline)] pt-2">
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                      Fontes encontradas
                    </p>
                    <ul className="space-y-1">
                      {result.sources.map((src, i) => (
                        <li key={`${src.url}_${i}`}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline truncate"
                          >
                            <ExternalLink className="h-3 w-3 shrink-0" />
                            <span className="truncate">{src.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="pt-1">
                  <a
                    href={googleSearchHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir pesquisa completa no Google
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Footer: Copy Full, Copy Selected Part, Insert into Note */}
          {activeMode !== 'hyperlink' && !loading && !errorMsg && result && (
            <div className="flex flex-col gap-1.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/40 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    className="flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-95 whitespace-nowrap"
                  >
                    {copiedState === 'all' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedState === 'all' ? 'Copiado!' : 'Copiar tudo'}
                  </button>

                  {partialCopyText && (
                    <button
                      type="button"
                      onClick={handleCopyPartial}
                      className="flex items-center gap-1 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
                      title={`Copiar parte selecionada: "${partialCopyText.slice(0, 60)}"`}
                    >
                      {copiedState === 'partial' ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedState === 'partial' ? 'Parte copiada!' : 'Copiar seleção'}
                    </button>
                  )}
                </div>

                {onInsertIntoNote && fullPlainResult && (
                  <button
                    type="button"
                    onClick={() => {
                      onInsertIntoNote(partialCopyText || fullPlainResult);
                      closeAll();
                    }}
                    className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
                    title="Inserir resultado nas anotações do caderno"
                  >
                    <FilePlus2 className="h-3 w-3 text-[var(--accent-primary)]" />
                    Inserir na nota
                  </button>
                )}
              </div>

              {!partialCopyText && (
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Dica: selecione qualquer trecho da resposta acima para copiar somente uma parte.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
