import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  FileText,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import type { NotePage, StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface AiVoiceReaderModalProps {
  open: boolean;
  minimized?: boolean;
  note: StudyNote | undefined;
  pages: NotePage[];
  currentPageNumber: number;
  selectedText: string;
  onMinimize?: () => void;
  onClose: () => void;
}

const VOICES = [
  { id: 'Kore', label: 'Kore · Clara e Natural' },
  { id: 'Zephyr', label: 'Zephyr · Suave e Calma' },
  { id: 'Puck', label: 'Puck · Dinâmica' },
  { id: 'Charon', label: 'Charon · Grave e Serena' },
  { id: 'Fenrir', label: 'Fenrir · Firme e Didática' },
] as const;

const STYLES = [
  { id: 'natural', label: 'Natural' },
  { id: 'didactic', label: 'Didático' },
  { id: 'calm', label: 'Calmo' },
  { id: 'expressive', label: 'Expressivo' },
] as const;

function base64WavToObjectUrl(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export const AiVoiceReaderModal: React.FC<AiVoiceReaderModalProps> = ({
  open,
  minimized = false,
  note,
  pages,
  currentPageNumber,
  selectedText,
  onMinimize,
  onClose,
}) => {
  const [readMode, setReadMode] = useState<'full-main' | 'summary'>('full-main');
  const [scope, setScope] = useState<'current-page' | 'range' | 'selection' | 'full'>('current-page');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(1);
  const [topic, setTopic] = useState('');

  const [voiceName, setVoiceName] = useState<string>('Kore');
  const [stylePreset, setStylePreset] = useState<string>('natural');
  const [toneLevel, setToneLevel] = useState<number>(0); // -5..+5
  const [speed, setSpeed] = useState<number>(1.0); // 0.75..1.75

  const [preparing, setPreparing] = useState(false);
  const [synthesizingIdx, setSynthesizingIdx] = useState<number | null>(null);
  const [chunks, setChunks] = useState<string[]>([]);
  const [ignoredSummary, setIgnoredSummary] = useState<string>('');
  const [activeChunkIdx, setActiveChunkIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lowShelfRef = useRef<BiquadFilterNode | null>(null);
  const highShelfRef = useRef<BiquadFilterNode | null>(null);
  const audioUrlCacheRef = useRef<Map<string, string>>(new Map());
  const sessionTokenRef = useRef<number>(0);

  const totalPages = Math.max(1, pages.length);

  useEffect(() => {
    setRangeStart(currentPageNumber || 1);
    setRangeEnd(currentPageNumber || 1);
  }, [currentPageNumber, note?.id]);

  useEffect(() => {
    if (selectedText.trim().length > 10) {
      setScope('selection');
    }
  }, [selectedText]);

  // Apply real-time speed and tone EQ filter whenever sliders move
  useEffect(() => {
    const audio = audioElRef.current;
    if (audio) {
      audio.playbackRate = speed;
      audio.preservesPitch = true;
    }
  }, [speed]);

  useEffect(() => {
    if (lowShelfRef.current && highShelfRef.current) {
      // Negative toneLevel boosts warmth (low shelf) & softens treble; positive brightens voice
      lowShelfRef.current.gain.value = -toneLevel * 1.4;
      highShelfRef.current.gain.value = toneLevel * 1.3;
    }
  }, [toneLevel]);

  const stopPlayback = useCallback(() => {
    sessionTokenRef.current += 1;
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.src = '';
    }
    setIsPlaying(false);
    setIsPaused(false);
    setSynthesizingIdx(null);
  }, []);

  useEffect(() => {
    return () => {
      stopPlayback();
      for (const url of audioUrlCacheRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      audioUrlCacheRef.current.clear();
      audioCtxRef.current?.close().catch(() => undefined);
    };
  }, [stopPlayback]);

  const ensureAudioPipeline = () => {
    if (!audioElRef.current) {
      const el = new Audio();
      el.preservesPitch = true;
      audioElRef.current = el;

      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx && !audioCtxRef.current) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaElementSource(el);
          const low = ctx.createBiquadFilter();
          low.type = 'lowshelf';
          low.frequency.value = 260;
          low.gain.value = -toneLevel * 1.4;

          const high = ctx.createBiquadFilter();
          high.type = 'highshelf';
          high.frequency.value = 3200;
          high.gain.value = toneLevel * 1.3;

          source.connect(low);
          low.connect(high);
          high.connect(ctx.destination);

          audioCtxRef.current = ctx;
          lowShelfRef.current = low;
          highShelfRef.current = high;
        }
      } catch {
        // Fallback: direct HTMLAudioElement playback without Web Audio EQ
      }
    }
    if (audioCtxRef.current?.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => undefined);
    }
    return audioElRef.current;
  };

  const fetchChunkAudioUrl = useCallback(
    async (chunkText: string, voice: string, style: string, tone: number, rate: number) => {
      const cacheKey = `${voice}|${style}|${tone}|${chunkText}`;
      const existing = audioUrlCacheRef.current.get(cacheKey);
      if (existing) return existing;

      const res = await fetch('/api/ai/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chunkText,
          voiceName: voice,
          style,
          toneLevel: tone,
          speed: rate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao sintetizar áudio com IA.');
      }
      const url = base64WavToObjectUrl(data.audioBase64);
      audioUrlCacheRef.current.set(cacheKey, url);
      return url;
    },
    []
  );

  const playChunkAt = useCallback(
    async (list: string[], idx: number, token: number) => {
      if (sessionTokenRef.current !== token) return;
      if (idx < 0 || idx >= list.length) {
        setIsPlaying(false);
        setIsPaused(false);
        setActiveChunkIdx(0);
        return;
      }

      setActiveChunkIdx(idx);
      setSynthesizingIdx(idx);
      setErrorMsg(null);

      try {
        const audioUrl = await fetchChunkAudioUrl(
          list[idx],
          voiceName,
          stylePreset,
          toneLevel,
          speed
        );
        if (sessionTokenRef.current !== token) return;
        setSynthesizingIdx(null);

        // Prefetch next chunk silently
        if (idx + 1 < list.length) {
          fetchChunkAudioUrl(list[idx + 1], voiceName, stylePreset, toneLevel, speed).catch(
            () => undefined
          );
        }

        const audio = ensureAudioPipeline();
        audio.src = audioUrl;
        audio.playbackRate = speed;
        audio.preservesPitch = true;

        audio.onended = () => {
          if (sessionTokenRef.current === token) {
            playChunkAt(list, idx + 1, token);
          }
        };
        audio.onerror = () => {
          if (sessionTokenRef.current === token) {
            setErrorMsg('Falha ao reproduzir o áudio gerado.');
            setIsPlaying(false);
          }
        };

        setIsPlaying(true);
        setIsPaused(false);
        await audio.play();
      } catch (err: unknown) {
        if (sessionTokenRef.current !== token) return;
        setSynthesizingIdx(null);
        setIsPlaying(false);
        setErrorMsg(err instanceof Error ? err.message : 'Erro na leitura por voz.');
      }
    },
    [fetchChunkAudioUrl, voiceName, stylePreset, toneLevel, speed]
  );

  const handlePrepareAndRead = async () => {
    if (!note) return;
    stopPlayback();
    setErrorMsg(null);
    setPreparing(true);

    let scopedPages: Array<{ pageNumber: number; text: string }> = [];
    let rawContent = '';
    let apiScope: 'full' | 'pages' | 'selection' = 'full';
    let pageLabel = '';

    if (scope === 'selection') {
      apiScope = 'selection';
      rawContent = selectedText.trim() || note.plainText;
      pageLabel = 'Trecho selecionado';
    } else if (scope === 'current-page') {
      apiScope = 'pages';
      const p = pages.find((pg) => pg.pageNumber === currentPageNumber) || pages[0];
      const combinedPageText = [p?.extractedText || '', note.plainText && pages.length <= 1 ? note.plainText : '']
        .filter(Boolean)
        .join('\n\n');
      scopedPages = [{ pageNumber: p?.pageNumber || 1, text: combinedPageText }];
      pageLabel = `Página ${p?.pageNumber || 1}`;
    } else if (scope === 'range') {
      apiScope = 'pages';
      const minP = Math.max(1, Math.min(rangeStart, rangeEnd));
      const maxP = Math.min(totalPages, Math.max(rangeStart, rangeEnd));
      scopedPages = pages
        .filter((pg) => pg.pageNumber >= minP && pg.pageNumber <= maxP)
        .map((pg) => ({ pageNumber: pg.pageNumber, text: pg.extractedText || '' }));
      pageLabel = `Páginas ${minP} a ${maxP}`;
    } else {
      apiScope = 'full';
      scopedPages = pages
        .filter((pg) => pg.extractedText)
        .map((pg) => ({ pageNumber: pg.pageNumber, text: pg.extractedText }));
      rawContent = note.plainText || '';
      pageLabel = `1-${totalPages}`;
    }

    try {
      const res = await fetch('/api/ai/voice-prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: readMode,
          scope: apiScope,
          documentTitle: note.title,
          pageLabel,
          topic: topic.trim(),
          pages: scopedPages,
          content: rawContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao preparar o texto para leitura.');
      }

      const preparedChunks: string[] = Array.isArray(data.chunks) ? data.chunks : [];
      if (preparedChunks.length === 0) {
        throw new Error('Nenhum texto principal encontrado neste escopo.');
      }

      setChunks(preparedChunks);
      setIgnoredSummary(data.ignoredSummary || '');
      setPreparing(false);

      const token = ++sessionTokenRef.current;
      playChunkAt(preparedChunks, 0, token);
    } catch (err: unknown) {
      setPreparing(false);
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao preparar leitura por voz.');
    }
  };

  const togglePlayPause = () => {
    const audio = audioElRef.current;
    if (!audio || chunks.length === 0) return;

    if (isPlaying && !isPaused) {
      audio.pause();
      setIsPaused(true);
    } else if (isPaused) {
      audioCtxRef.current?.resume().catch(() => undefined);
      audio.play().catch(() => undefined);
      setIsPaused(false);
      setIsPlaying(true);
    } else {
      const token = ++sessionTokenRef.current;
      playChunkAt(chunks, activeChunkIdx, token);
    }
  };

  const jumpToChunk = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= chunks.length) return;
    stopPlayback();
    const token = ++sessionTokenRef.current;
    playChunkAt(chunks, nextIdx, token);
  };

  if (!open) return null;

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4'}>
      <div
        role="dialog"
        aria-label="Leitor de Voz com IA"
        className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Volume2 className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
            <div className="min-w-0">
              <h3 className="font-display truncate text-sm font-semibold text-[var(--text-primary)]">
                Leitor de Voz Inteligente
              </h3>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Ignora notas de rodapé, números de página e cabeçalhos repetidos
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar leitor de voz mantendo reprodução"
            closeLabel="Fechar leitor de voz"
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-5 space-y-4">
          {/* Reading Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onClick={() => setReadMode('full-main')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                readMode === 'full-main'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Texto Principal
            </button>
            <button
              type="button"
              onClick={() => setReadMode('summary')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                readMode === 'summary'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Leitura Resumida
            </button>
          </div>

          {/* Scope Selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              O que ler em voz alta
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'current-page', label: `Pág. Atual (${currentPageNumber})` },
                  { id: 'range', label: 'Intervalo' },
                  { id: 'selection', label: 'Seleção' },
                  { id: 'full', label: 'Doc. Completo' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScope(s.id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    scope === s.id
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-canvas)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {scope === 'range' && (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs">
                <span className="text-[var(--text-secondary)]">Da página</span>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(Math.max(1, Math.min(totalPages, Number(e.target.value) || 1)))}
                  className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-center font-mono-nums"
                />
                <span className="text-[var(--text-secondary)]">até</span>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(Math.max(1, Math.min(totalPages, Number(e.target.value) || 1)))}
                  className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-center font-mono-nums"
                />
                <span className="text-[11px] text-[var(--text-secondary)] ml-auto font-mono-nums">
                  de {totalPages}
                </span>
              </div>
            )}

            {scope === 'selection' && (
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                {selectedText ? (
                  <p className="line-clamp-2 text-[var(--text-primary)]">“{selectedText}”</p>
                ) : (
                  <p>Nenhum trecho selecionado no texto; será usado o conteúdo principal da nota.</p>
                )}
              </div>
            )}

            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Indicar tópico específico (opcional, ex: Fotossíntese ou Conclusões)..."
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          {/* Voice, Style, Tone & Speed Controls */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                  Voz Natural (IA)
                </label>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                  Entonação / Estilo
                </label>
                <div className="grid grid-cols-2 gap-1">
                  {STYLES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStylePreset(st.id)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium ${
                        stylePreset === st.id
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tone & Speed Sliders */}
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                  <span>Regulador de Tom</span>
                  <span className="font-mono-nums font-medium text-[var(--text-primary)]">
                    {toneLevel < 0
                      ? `Grave (${toneLevel})`
                      : toneLevel > 0
                        ? `Agudo (+${toneLevel})`
                        : 'Natural (0)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-5}
                  max={5}
                  step={1}
                  value={toneLevel}
                  onChange={(e) => setToneLevel(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mb-1">
                  <span>Velocidade de Leitura</span>
                  <span className="font-mono-nums font-medium text-[var(--text-primary)]">
                    {speed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.75}
                  step={0.05}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Prepared Script & Active Paragraph Preview */}
          {chunks.length > 0 && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
              {ignoredSummary && (
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Filtro aplicado: {ignoredSummary}
                </p>
              )}
              <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                {chunks.map((chunk, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => jumpToChunk(idx)}
                    className={`w-full rounded-lg px-2.5 py-2 text-left text-xs leading-relaxed transition-colors ${
                      idx === activeChunkIdx
                        ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium ring-1 ring-[var(--accent-primary)]/40'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    {chunk}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Playback Footer */}
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={preparing || !note}
            onClick={handlePrepareAndRead}
            className="min-h-[40px] flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
          >
            {preparing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparando leitura...
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                {readMode === 'summary' ? 'Gerar Resumo & Ouvir' : 'Ler Texto Principal'}
              </>
            )}
          </button>

          {chunks.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={activeChunkIdx === 0}
                onClick={() => jumpToChunk(activeChunkIdx - 1)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] disabled:opacity-35"
                title="Bloco anterior"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={togglePlayPause}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[var(--bg-surface-muted)] text-[var(--text-primary)]"
                title={isPlaying && !isPaused ? 'Pausar' : 'Continuar'}
              >
                {synthesizingIdx !== null ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
                ) : isPlaying && !isPaused ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                disabled={activeChunkIdx >= chunks.length - 1}
                onClick={() => jumpToChunk(activeChunkIdx + 1)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] disabled:opacity-35"
                title="Próximo bloco"
              >
                <SkipForward className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={stopPlayback}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                title="Parar leitura"
              >
                <Square className="h-3.5 w-3.5" />
              </button>

              <span className="ml-1 font-mono-nums text-[11px] text-[var(--text-secondary)]">
                {activeChunkIdx + 1}/{chunks.length}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
