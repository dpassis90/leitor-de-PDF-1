import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Mic,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { loadAudioRecording } from '../lib/offlineStorage';
import type { NotePage, StudyNote, TextBoxAnnotation } from '../types/study';
import { formatAudioDuration } from './AudioRecorderBar';

interface AudioListItem {
  pageId: string;
  pageNumber: number;
  pageIndex: number;
  box: TextBoxAnnotation;
}

interface AudioRecordingsTabProps {
  note: StudyNote | undefined;
  pages: NotePage[];
  onStartNewRecording: () => void;
  onRenameRecording: (pageId: string, boxId: string, newLabel: string) => void;
  onDeleteRecording: (pageId: string, boxId: string, audioId?: string) => void;
  onJumpToPage: (pageIndex: number) => void;
}

export const AudioRecordingsTab: React.FC<AudioRecordingsTabProps> = ({
  note,
  pages,
  onStartNewRecording,
  onRenameRecording,
  onDeleteRecording,
  onJumpToPage,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPlayingId(null);
    setPlaybackProgress({ current: 0, duration: 0 });
  };

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [note?.id]);

  const items: AudioListItem[] = useMemo(() => {
    const out: AudioListItem[] = [];
    pages.forEach((pg, idx) => {
      (pg.textBoxes || []).forEach((tb) => {
        if (tb.kind === 'audio') {
          out.push({
            pageId: pg.id,
            pageNumber: pg.pageNumber,
            pageIndex: idx,
            box: tb,
          });
        }
      });
    });
    return out;
  }, [pages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        (it.box.label || '').toLowerCase().includes(q) ||
        `página ${it.pageNumber}`.includes(q)
    );
  }, [items, search]);

  const handleTogglePlay = async (item: AudioListItem) => {
    if (playingId === item.box.id && audioRef.current) {
      if (audioRef.current.paused) {
        await audioRef.current.play();
      } else {
        audioRef.current.pause();
        setPlayingId(null);
      }
      return;
    }

    stopAudio();
    if (!item.box.audioId) return;
    const blob = await loadAudioRecording(item.box.audioId);
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    objectUrlRef.current = url;
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingId(item.box.id);

    audio.ontimeupdate = () => {
      setPlaybackProgress({
        current: audio.currentTime || 0,
        duration: Number.isFinite(audio.duration) ? audio.duration : item.box.durationSec || 0,
      });
    };
    audio.onended = () => {
      stopAudio();
    };
    await audio.play();
  };

  if (!note) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-xs text-[var(--text-secondary)]">
        Selecione um documento ou PDF para visualizar e gerenciar as gravações de áudio.
      </div>
    );
  }

  return (
    <div className="study-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Gravações do Documento
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {note.title} · <span className="font-mono-nums">{items.length}</span>{' '}
              {items.length === 1 ? 'gravação salva' : 'gravações salvas'}
            </p>
          </div>

          <button
            type="button"
            onClick={onStartNewRecording}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 whitespace-nowrap"
          >
            <Mic className="h-3.5 w-3.5" />
            Nova Gravação na Página
          </button>
        </div>

        {items.length > 0 && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar gravações pelo nome ou página..."
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
            <Volume2 className="mx-auto mb-2.5 h-8 w-8 text-[var(--accent-primary)]" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {items.length === 0
                ? 'Nenhuma gravação adicionada neste PDF ainda'
                : 'Nenhuma gravação corresponde à busca'}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
              Grave explicações em voz ao lado de trechos importantes do PDF. Cada gravação gera um ícone discreto na página que pode ser reproduzido, movido ou renomeado aqui.
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={onStartNewRecording}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar Primeira Gravação
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
            {filtered.map((item) => {
              const isPlaying = playingId === item.box.id;
              const isEditing = editingId === item.box.id;
              const duration = item.box.durationSec || 0;
              const pct =
                isPlaying && playbackProgress.duration > 0
                  ? Math.min(100, Math.round((playbackProgress.current / playbackProgress.duration) * 100))
                  : 0;

              return (
                <div
                  key={item.box.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-canvas)]/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => void handleTogglePlay(item)}
                      aria-label={isPlaying ? 'Pausar gravação' : 'Reproduzir gravação'}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        isPlaying
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            onRenameRecording(
                              item.pageId,
                              item.box.id,
                              draftName.trim() || `Explicação Pág. ${item.pageNumber}`
                            );
                            setEditingId(null);
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            className="min-w-0 flex-1 rounded-lg border border-[var(--accent-primary)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white"
                            title="Salvar nome"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {item.box.label || `Explicação Pág. ${item.pageNumber}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.box.id);
                              setDraftName(item.box.label || `Explicação Pág. ${item.pageNumber}`);
                            }}
                            title="Editar nome da gravação"
                            className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] shrink-0"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                        <span className="font-mono-nums">
                          {isPlaying
                            ? `${formatAudioDuration(playbackProgress.current)} / ${formatAudioDuration(
                                playbackProgress.duration || duration
                              )}`
                            : formatAudioDuration(duration)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Página {item.pageNumber}</span>
                        {isPlaying && (
                          <div className="h-1 flex-1 max-w-[140px] overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                            <div
                              className="h-full bg-[var(--accent-primary)] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onJumpToPage(item.pageIndex)}
                      className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] whitespace-nowrap"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Ir à Pág. {item.pageNumber}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying) stopAudio();
                        onDeleteRecording(item.pageId, item.box.id, item.box.audioId);
                      }}
                      title="Excluir gravação"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-red-300 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
