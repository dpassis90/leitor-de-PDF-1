import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Crop, ExternalLink, Link2, Pencil, Sliders, Unlink, X } from 'lucide-react';
import { cropImageDataUrl, type NormalizedCropRect } from '../lib/imageUtils';
import { openExternalOrAppLink, sanitizeHref } from '../lib/linkUtils';
import type { CopiedTextFormat, ImageEditTarget, PaperStyle } from '../types/study';
import { PaperBackgroundLayer } from './PaperBackgroundLayer';

interface RichTextLayerProps {
  noteId: string;
  richHtml: string;
  paperStyle: PaperStyle;
  paperSpacing?: number;
  isDarkTheme?: boolean;
  palmRejection: boolean;
  copiedFormat?: CopiedTextFormat | null;
  onChange: (html: string, plainText: string) => void;
  onSelectionChange: (selectedText: string) => void;
  onOpenImageEditor: (target: ImageEditTarget) => void;
  editorRef: React.MutableRefObject<HTMLDivElement | null>;
}

export function extractRichFormatFromSelection(
  containerEl: HTMLElement | null
): CopiedTextFormat | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const text = sel.toString().trim();
  if (!text) return null;

  const range = sel.getRangeAt(0);
  if (containerEl && !containerEl.contains(range.commonAncestorContainer)) {
    return null;
  }

  let node: Node | null = range.startContainer;
  if (node.nodeType === Node.TEXT_NODE) {
    node = node.parentElement;
  }
  const el = node as HTMLElement | null;
  if (!el) return null;

  const cs = window.getComputedStyle(el);
  const weightNum = parseInt(cs.fontWeight || '400', 10);
  const isBold = cs.fontWeight === 'bold' || (!Number.isNaN(weightNum) && weightNum >= 600);
  const isItalic = cs.fontStyle === 'italic' || cs.fontStyle === 'oblique';
  const textDec = cs.textDecorationLine || cs.textDecoration || '';
  const isUnderline = textDec.includes('underline');
  const bg = cs.backgroundColor;
  const hasBg =
    Boolean(bg) &&
    bg !== 'transparent' &&
    bg !== 'rgba(0, 0, 0, 0)' &&
    bg !== 'rgb(255, 255, 255)';

  return {
    active: true,
    fontFamily: cs.fontFamily || undefined,
    fontSize: cs.fontSize || undefined,
    fontWeight: isBold ? 'bold' : 'normal',
    fontStyle: isItalic ? 'italic' : 'normal',
    underline: isUnderline,
    color: cs.color || undefined,
    backgroundColor: hasBg ? bg : 'transparent',
    sourcePreview: text.slice(0, 28),
  };
}

interface SelectedImageBox {
  idx: number;
  src: string;
  alt: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export const RichTextLayer: React.FC<RichTextLayerProps> = ({
  noteId,
  richHtml,
  paperStyle,
  paperSpacing,
  isDarkTheme = false,
  palmRejection,
  copiedFormat,
  onChange,
  onSelectionChange,
  onOpenImageEditor,
  editorRef,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const lastLoadedIdRef = useRef<string>('');
  const internalHtmlRef = useRef<string>('');
  const lastAppliedRangeKeyRef = useRef<string>('');

  const [selectedImg, setSelectedImg] = useState<SelectedImageBox | null>(null);
  const [cropping, setCropping] = useState(false);
  const [cropRect, setCropRect] = useState<NormalizedCropRect>({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
  const [applyingCrop, setApplyingCrop] = useState(false);
  const [activeLink, setActiveLink] = useState<{
    el: HTMLAnchorElement;
    href: string;
    label: string;
    left: number;
    top: number;
    editing: boolean;
    draftLabel: string;
    draftUrl: string;
  } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const resizeStateRef = useRef<{
    idx: number;
    startX: number;
    origWidth: number;
  } | null>(null);

  const cropDragRef = useRef<{
    handle: 'tl' | 'tr' | 'bl' | 'br' | 'move';
    startX: number;
    startY: number;
    orig: NormalizedCropRect;
  } | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (
      lastLoadedIdRef.current !== noteId ||
      (el.innerHTML !== richHtml && richHtml !== internalHtmlRef.current)
    ) {
      el.innerHTML = richHtml || '<p></p>';
      lastLoadedIdRef.current = noteId;
      internalHtmlRef.current = richHtml;
      setSelectedImg(null);
      setCropping(false);
    }
  }, [noteId, richHtml, editorRef]);

  useEffect(() => {
    if (!copiedFormat?.active) {
      lastAppliedRangeKeyRef.current = '';
    }
  }, [copiedFormat?.active]);

  const commitEditorHtml = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    const plain = el.innerText || '';
    internalHtmlRef.current = html;
    onChange(html, plain);
  };

  const handleInput = () => {
    commitEditorHtml();
  };

  const applyCopiedFormatToCurrentSelection = () => {
    if (!copiedFormat?.active || !editorRef.current) return false;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
    const rawText = sel.toString();
    if (!rawText.trim()) return false;

    const range = sel.getRangeAt(0);
    if (!editorRef.current.contains(range.commonAncestorContainer)) return false;

    const rangeKey = `${rawText}|${range.startOffset}|${range.endOffset}`;
    if (lastAppliedRangeKeyRef.current === rangeKey) return false;
    lastAppliedRangeKeyRef.current = rangeKey;

    try {
      const span = document.createElement('span');
      if (copiedFormat.fontFamily) span.style.fontFamily = copiedFormat.fontFamily;
      if (copiedFormat.fontSize) span.style.fontSize = copiedFormat.fontSize;
      if (copiedFormat.fontWeight) span.style.fontWeight = copiedFormat.fontWeight;
      if (copiedFormat.fontStyle) span.style.fontStyle = copiedFormat.fontStyle;
      span.style.textDecoration = copiedFormat.underline ? 'underline' : 'none';
      if (copiedFormat.color) span.style.color = copiedFormat.color;
      span.style.backgroundColor = copiedFormat.backgroundColor || 'transparent';

      const fragment = range.extractContents();
      span.appendChild(fragment);
      range.insertNode(span);

      const nextRange = document.createRange();
      nextRange.selectNodeContents(span);
      sel.removeAllRanges();
      sel.addRange(nextRange);

      commitEditorHtml();
      return true;
    } catch {
      return false;
    }
  };

  const captureSelection = () => {
    const sel = window.getSelection()?.toString().trim() || '';
    if (sel.length > 0) {
      if (copiedFormat?.active) {
        applyCopiedFormatToCurrentSelection();
      }
      onSelectionChange(sel);
    }
  };

  const refreshImgBox = (idx: number) => {
    const el = editorRef.current;
    const wrap = wrapperRef.current;
    if (!el || !wrap) return;
    const imgs = el.querySelectorAll('img');
    const targetImg = imgs[idx];
    if (!targetImg) {
      setSelectedImg(null);
      return;
    }
    const wrapRect = wrap.getBoundingClientRect();
    const imgRect = targetImg.getBoundingClientRect();
    setSelectedImg({
      idx,
      src: targetImg.getAttribute('src') || '',
      alt: targetImg.getAttribute('alt') || `Imagem ${idx + 1}`,
      left: imgRect.left - wrapRect.left,
      top: imgRect.top - wrapRect.top,
      width: imgRect.width,
      height: imgRect.height,
    });
  };

  const handleEditorPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (palmRejection && e.pointerType === 'touch') {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const target = e.target as HTMLElement;
    const linkEl = target?.closest?.('a') as HTMLAnchorElement | null;
    if (linkEl && editorRef.current && wrapperRef.current && editorRef.current.contains(linkEl)) {
      e.preventDefault();
      const wrapRect = wrapperRef.current.getBoundingClientRect();
      const lRect = linkEl.getBoundingClientRect();
      const rawHref = linkEl.getAttribute('href') || '';
      const label = (linkEl.textContent || rawHref).trim();
      setActiveLink({
        el: linkEl,
        href: rawHref,
        label,
        left: Math.max(8, Math.min(Math.max(8, wrapRect.width - 280), lRect.left - wrapRect.left)),
        top: Math.max(8, lRect.bottom - wrapRect.top + 6),
        editing: false,
        draftLabel: label,
        draftUrl: rawHref,
      });
      setSelectedImg(null);
      return;
    }
    if (activeLink) {
      setActiveLink(null);
    }

    if (target && target.tagName === 'IMG' && editorRef.current) {
      const imgs = Array.from(editorRef.current.querySelectorAll('img'));
      const idx = imgs.indexOf(target as HTMLImageElement);
      if (idx >= 0) {
        setCropping(false);
        refreshImgBox(idx);
      }
    } else if (selectedImg) {
      setSelectedImg(null);
      setCropping(false);
    }
  };

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!selectedImg || (palmRejection && e.pointerType === 'touch')) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeStateRef.current = {
      idx: selectedImg.idx,
      startX: e.clientX,
      origWidth: selectedImg.width,
    };
  };

  const moveResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeStateRef.current || !editorRef.current) return;
    e.stopPropagation();
    const { idx, startX, origWidth } = resizeStateRef.current;
    const imgs = editorRef.current.querySelectorAll('img');
    const imgEl = imgs[idx] as HTMLImageElement | undefined;
    if (!imgEl) return;

    const maxW = Math.max(180, editorRef.current.clientWidth - 40);
    const nextW = Math.max(80, Math.min(maxW, Math.round(origWidth + (e.clientX - startX))));
    imgEl.style.width = `${nextW}px`;
    imgEl.style.height = 'auto';
    refreshImgBox(idx);
  };

  const endResize = () => {
    if (!resizeStateRef.current) return;
    resizeStateRef.current = null;
    commitEditorHtml();
  };

  const startCropDrag = (
    handle: 'tl' | 'tr' | 'bl' | 'br' | 'move',
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (palmRejection && e.pointerType === 'touch') return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    cropDragRef.current = {
      handle,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...cropRect },
    };
  };

  const moveCropDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropDragRef.current || !selectedImg) return;
    e.stopPropagation();
    const dx = (e.clientX - cropDragRef.current.startX) / Math.max(1, selectedImg.width);
    const dy = (e.clientY - cropDragRef.current.startY) / Math.max(1, selectedImg.height);
    const o = cropDragRef.current.orig;
    const minSize = 0.08;

    let next = { ...o };
    if (cropDragRef.current.handle === 'move') {
      next.x = Math.max(0, Math.min(1 - o.w, o.x + dx));
      next.y = Math.max(0, Math.min(1 - o.h, o.y + dy));
    } else if (cropDragRef.current.handle === 'tl') {
      const nx = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
      const ny = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
      next = { x: nx, y: ny, w: o.x + o.w - nx, h: o.y + o.h - ny };
    } else if (cropDragRef.current.handle === 'tr') {
      const nw = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
      const ny = Math.max(0, Math.min(o.y + o.h - minSize, o.y + dy));
      next = { x: o.x, y: ny, w: nw, h: o.y + o.h - ny };
    } else if (cropDragRef.current.handle === 'bl') {
      const nx = Math.max(0, Math.min(o.x + o.w - minSize, o.x + dx));
      const nh = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
      next = { x: nx, y: o.y, w: o.x + o.w - nx, h: nh };
    } else if (cropDragRef.current.handle === 'br') {
      const nw = Math.max(minSize, Math.min(1 - o.x, o.w + dx));
      const nh = Math.max(minSize, Math.min(1 - o.y, o.h + dy));
      next = { x: o.x, y: o.y, w: nw, h: nh };
    }
    setCropRect(next);
  };

  const applyInlineCrop = async () => {
    if (!selectedImg || !editorRef.current) return;
    setApplyingCrop(true);
    try {
      const result = await cropImageDataUrl(selectedImg.src, cropRect);
      const imgs = editorRef.current.querySelectorAll('img');
      const imgEl = imgs[selectedImg.idx] as HTMLImageElement | undefined;
      if (imgEl) {
        imgEl.src = result.dataUrl;
        imgEl.style.width = `${Math.max(80, Math.round(selectedImg.width * cropRect.w))}px`;
        imgEl.style.height = 'auto';
        commitEditorHtml();
        setTimeout(() => refreshImgBox(selectedImg.idx), 40);
      }
      setCropping(false);
    } finally {
      setApplyingCrop(false);
    }
  };

  return (
    <div
      ref={wrapperRef}
      style={{ touchAction: palmRejection ? 'none' : 'auto' }}
      onTouchStart={(e) => {
        if (palmRejection) e.preventDefault();
      }}
      className={`relative w-full max-w-[860px] mx-auto rounded-xl border border-[var(--border-hairline)] shadow-sm overflow-hidden ${
        palmRejection ? 'spen-lock-surface' : ''
      }`}
    >
      <PaperBackgroundLayer
        paperStyle={paperStyle}
        paperSpacing={paperSpacing}
        dark={isDarkTheme}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        onPointerDown={handleEditorPointerDown}
        onMouseUp={captureSelection}
        onKeyUp={captureSelection}
        onTouchEnd={(e) => {
          if (palmRejection) {
            e.preventDefault();
            return;
          }
          captureSelection();
        }}
        data-placeholder="Comece a digitar suas anotações, insira tabelas, imagens ou gráficos..."
        className="study-prose relative z-10 min-h-[420px] w-full bg-transparent px-6 py-6 sm:px-10 sm:py-8 text-[15px] leading-[1.7] text-[var(--text-primary)] focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-[var(--text-secondary)]/60"
      />

      {/* Selected Inline Image Overlay (Direct Resize + Crop + Advanced Editor Tab) */}
      {selectedImg && (
        <div
          style={{
            left: `${selectedImg.left}px`,
            top: `${selectedImg.top}px`,
            width: `${selectedImg.width}px`,
            height: `${selectedImg.height}px`,
          }}
          className="pointer-events-none absolute z-20 ring-2 ring-[var(--accent-primary)] rounded-lg"
        >
          {/* Action Toolbar */}
          <div className="pointer-events-auto absolute -top-9 left-0 flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-1 shadow-md whitespace-nowrap">
            {!cropping ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCropRect({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
                    setCropping(true);
                  }}
                  className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                >
                  <Crop className="h-3 w-3 text-[var(--accent-primary)]" />
                  Recortar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenImageEditor({
                      source: 'rich-html',
                      noteId,
                      richImageIdx: selectedImg.idx,
                      src: selectedImg.src,
                      label: selectedImg.alt,
                    })
                  }
                  className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-soft)]"
                >
                  <Sliders className="h-3 w-3" />
                  Edição Avançada
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedImg(null)}
                  className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={applyingCrop}
                  onClick={applyInlineCrop}
                  className="flex items-center gap-1 rounded bg-[var(--accent-primary)] px-2 py-0.5 text-[11px] font-semibold text-white"
                >
                  <Check className="h-3 w-3" />
                  Aplicar
                </button>
                <button
                  type="button"
                  onClick={() => setCropping(false)}
                  className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                >
                  <X className="h-3 w-3" />
                  Cancelar
                </button>
              </>
            )}
          </div>

          {/* Direct Resize Handle */}
          {!cropping && (
            <div
              onPointerDown={startResize}
              onPointerMove={moveResize}
              onPointerUp={endResize}
              title="Arraste para redimensionar diretamente"
              style={{ touchAction: 'none' }}
              className="pointer-events-auto absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border-2 border-white bg-[var(--accent-primary)] shadow"
            />
          )}

          {/* Direct Inline Crop Overlay */}
          {cropping && (
            <div className="pointer-events-auto absolute inset-0 bg-black/45 rounded-lg overflow-hidden">
              <div
                onPointerDown={(e) => startCropDrag('move', e)}
                onPointerMove={moveCropDrag}
                onPointerUp={() => {
                  cropDragRef.current = null;
                }}
                style={{
                  left: `${cropRect.x * 100}%`,
                  top: `${cropRect.y * 100}%`,
                  width: `${cropRect.w * 100}%`,
                  height: `${cropRect.h * 100}%`,
                  touchAction: 'none',
                }}
                className="absolute border-2 border-white cursor-move"
              >
                {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
                  <div
                    key={corner}
                    onPointerDown={(e) => startCropDrag(corner, e)}
                    onPointerMove={moveCropDrag}
                    onPointerUp={() => {
                      cropDragRef.current = null;
                    }}
                    style={{ touchAction: 'none' }}
                    className={`absolute h-3.5 w-3.5 rounded-sm border border-slate-800 bg-white ${
                      corner === 'tl'
                        ? '-left-1.5 -top-1.5 cursor-nwse-resize'
                        : corner === 'tr'
                          ? '-right-1.5 -top-1.5 cursor-nesw-resize'
                          : corner === 'bl'
                            ? '-left-1.5 -bottom-1.5 cursor-nesw-resize'
                            : '-right-1.5 -bottom-1.5 cursor-nwse-resize'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Hyperlink Bubble (Click / Open / Rename / Remove) */}
      {activeLink && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          style={{ left: `${activeLink.left}px`, top: `${activeLink.top}px` }}
          className="absolute z-30 w-[275px] max-w-[calc(100%-16px)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 shadow-xl text-xs"
        >
          {!activeLink.editing ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1 font-semibold text-[var(--text-primary)] truncate">
                    <Link2 className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                    <span className="truncate">{activeLink.label}</span>
                  </div>
                  <p className="truncate text-[10px] text-[var(--text-secondary)]">
                    {activeLink.href}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveLink(null)}
                  className="rounded p-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    openExternalOrAppLink(activeLink.href);
                  }}
                  className="flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-95"
                >
                  <ExternalLink className="h-3 w-3" />
                  Abrir Link
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveLink((prev) => (prev ? { ...prev, editing: true } : prev))
                  }
                  className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  title="Editar título ou endereço do link"
                >
                  <Pencil className="h-3 w-3" />
                  Editar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(activeLink.href);
                      setLinkCopied(true);
                      window.setTimeout(() => setLinkCopied(false), 1500);
                    } catch {
                      // ignore clipboard restrictions
                    }
                  }}
                  className="rounded-lg border border-[var(--border-hairline)] p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  title="Copiar endereço do link"
                >
                  {linkCopied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const anchor = activeLink.el;
                    const textNode = document.createTextNode(anchor.textContent || activeLink.label);
                    anchor.replaceWith(textNode);
                    setActiveLink(null);
                    commitEditorHtml();
                  }}
                  className="rounded-lg border border-[var(--border-hairline)] p-1 text-red-600 hover:bg-red-50"
                  title="Remover vínculo mantendo o texto"
                >
                  <Unlink className="h-3 w-3" />
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const safe = sanitizeHref(activeLink.draftUrl);
                if (!safe) return;
                const cleanTitle = activeLink.draftLabel.trim() || safe;
                activeLink.el.setAttribute('href', safe);
                activeLink.el.setAttribute('title', `${cleanTitle} (${safe})`);
                activeLink.el.textContent = cleanTitle;
                setActiveLink(null);
                commitEditorHtml();
              }}
              className="space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                  Editar Hiperlink
                </span>
                <button
                  type="button"
                  onClick={() => setActiveLink(null)}
                  className="rounded p-0.5 text-[var(--text-secondary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={activeLink.draftLabel}
                onChange={(e) =>
                  setActiveLink((prev) => (prev ? { ...prev, draftLabel: e.target.value } : prev))
                }
                placeholder="Nome/título visível no texto"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <input
                type="text"
                value={activeLink.draftUrl}
                onChange={(e) =>
                  setActiveLink((prev) => (prev ? { ...prev, draftUrl: e.target.value } : prev))
                }
                placeholder="https://... ou anki://..."
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setActiveLink((prev) => (prev ? { ...prev, editing: false } : prev))
                  }
                  className="rounded-lg px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  Salvar
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
