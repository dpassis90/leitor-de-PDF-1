import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Link2,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { EditalTopic, EditalTrack, NotePage, StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface LinkPdfToEditalModalProps {
  open: boolean;
  minimized?: boolean;
  note: StudyNote | undefined;
  pages: NotePage[];
  editais: EditalTrack[];
  activeEditalId: string;
  onSelectEdital: (id: string) => void;
  onUpdateEdital: (
    editalId: string,
    patch: Partial<Pick<EditalTrack, 'topics'>>
  ) => Promise<void>;
  onOpenEditalReader: () => void;
  onMinimize?: () => void;
  onClose: () => void;
}

interface SuggestedMatch {
  topicId: string;
  confidence: string;
  reason: string;
}

export const LinkPdfToEditalModal: React.FC<LinkPdfToEditalModalProps> = ({
  open,
  minimized = false,
  note,
  pages,
  editais,
  activeEditalId,
  onSelectEdital,
  onUpdateEdital,
  onOpenEditalReader,
  onMinimize,
  onClose,
}) => {
  const [matching, setMatching] = useState(false);
  const [summary, setSummary] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestedMatch[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [manualSearch, setManualSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const activeEdital = useMemo(
    () => editais.find((e) => e.id === activeEditalId) || editais[0],
    [editais, activeEditalId]
  );

  useEffect(() => {
    if (!open || !note || !activeEdital || activeEdital.topics.length === 0) {
      setSuggestions([]);
      setSelectedIds([]);
      setSummary('');
      setErrorMsg(null);
      setSavedFeedback(null);
      return;
    }

    let cancelled = false;
    const pdfText =
      pages
        .map((p) => p.extractedText)
        .filter(Boolean)
        .join('\n') || note.plainText;

    setMatching(true);
    setErrorMsg(null);
    setSavedFeedback(null);

    fetch('/api/ai/edital-match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        noteTitle: note.title,
        pdfText: pdfText.slice(0, 42000),
        cargoName: activeEdital.selectedCargoName,
        topics: activeEdital.topics.map((t) => ({
          id: t.id,
          discipline: t.discipline,
          title: t.title,
          completed: t.completed,
        })),
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Falha ao identificar assunto.');
        if (cancelled) return;
        const list = (data.matches || []) as SuggestedMatch[];
        setSummary(data.summary || '');
        setSuggestions(list);
        if (list.length > 0) {
          setSelectedIds([list[0].topicId]);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Erro ao comparar PDF com o edital.');
        }
      })
      .finally(() => {
        if (!cancelled) setMatching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, note?.id, activeEdital?.id]);

  if (!open || !note) return null;

  const toggleSelectTopic = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyLink = async (markAsCompleted: boolean) => {
    if (!activeEdital || selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const nextTopics: EditalTopic[] = activeEdital.topics.map((t) => {
      if (!idSet.has(t.id)) return t;
      return {
        ...t,
        completed: markAsCompleted ? true : t.completed,
        linkedNoteId: note.id,
        linkedNoteTitle: note.title,
        completedAtMs: markAsCompleted ? Date.now() : t.completedAtMs || 0,
      };
    });

    await onUpdateEdital(activeEdital.id, { topics: nextTopics });
    const doneTotal = nextTopics.filter((t) => t.completed).length;
    const remainingTotal = nextTopics.length - doneTotal;
    setSavedFeedback(
      markAsCompleted
        ? `Assunto(s) marcado(s) como concluído(s)! Controle do edital: ${doneTotal} concluídos e ${remainingTotal} restantes.`
        : `PDF vinculado ao(s) assunto(s) selecionado(s)! Restam ${remainingTotal} assuntos para completar o edital.`
    );
  };

  const suggestionMap = new Map<string, SuggestedMatch>(
    suggestions.map((s) => [s.topicId, s])
  );

  const visibleTopics = (activeEdital?.topics || []).filter((t) => {
    const q = manualSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.discipline.toLowerCase().includes(q)
    );
  });

  // Sort suggested topics first
  const sortedTopics = [...visibleTopics].sort((a, b) => {
    const aSug = suggestionMap.has(a.id) ? 1 : 0;
    const bSug = suggestionMap.has(b.id) ? 1 : 0;
    return bSug - aSug;
  });

  const stats = activeEdital
    ? {
        total: activeEdital.topics.length,
        done: activeEdital.topics.filter((t) => t.completed).length,
      }
    : { total: 0, done: 0 };

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs'}>
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Vincular PDF Lido ao Edital
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate max-w-md">
                Documento: {note.title}
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar vínculo ao edital"
            closeLabel="Fechar vínculo ao edital"
          />
        </div>

        {/* Body */}
        <div className="study-scroll flex-1 overflow-auto p-5 space-y-4">
          {!activeEdital ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-8 text-center space-y-3">
              <Award className="mx-auto h-9 w-9 text-[var(--accent-primary)]" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Nenhum edital cadastrado ainda
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Adicione primeiro o arquivo do seu edital no Leitor de Edital para vincular este PDF aos assuntos cobrados.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEditalReader();
                }}
                className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Abrir Leitor de Edital
              </button>
            </div>
          ) : (
            <>
              {/* Active Edital Info */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  {editais.length > 1 ? (
                    <select
                      value={activeEdital.id}
                      onChange={(e) => onSelectEdital(e.target.value)}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      {editais.map((ed) => (
                        <option key={ed.id} value={ed.id}>
                          {ed.title} ({ed.selectedCargoName})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="font-semibold text-[var(--text-primary)]">
                      {activeEdital.title} · {activeEdital.selectedCargoName}
                    </span>
                  )}
                </div>
                <span className="font-mono-nums text-[11px] font-medium text-[var(--accent-primary)]">
                  {stats.done}/{stats.total} concluídos ({stats.total - stats.done} restantes)
                </span>
              </div>

              {savedFeedback && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{savedFeedback}</span>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {errorMsg}
                </div>
              )}

              {matching ? (
                <div className="flex items-center justify-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-8 text-xs text-[var(--text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
                  Identificando assuntos do edital relacionados a este PDF...
                </div>
              ) : (
                <>
                  {summary && (
                    <div className="flex items-start gap-2 rounded-xl border border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] p-3 text-xs text-[var(--text-primary)]">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      <div>
                        <p className="font-semibold">Correspondência encontrada com o edital:</p>
                        <p className="mt-0.5 text-[var(--text-secondary)]">{summary}</p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        Selecione os assuntos abordados neste PDF ({selectedIds.length} selecionado(s)):
                      </span>
                      <div className="relative w-48">
                        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                        <input
                          type="text"
                          value={manualSearch}
                          onChange={(e) => setManualSearch(e.target.value)}
                          placeholder="Buscar assunto..."
                          className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1 pl-7 pr-2 text-xs text-[var(--text-primary)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)]">
                      {sortedTopics.map((topic) => {
                        const sug = suggestionMap.get(topic.id);
                        const checked = selectedIds.includes(topic.id);
                        return (
                          <label
                            key={topic.id}
                            className={`flex cursor-pointer items-start gap-2.5 px-3 py-2.5 text-xs transition-colors ${
                              checked
                                ? 'bg-[var(--accent-soft)]'
                                : 'hover:bg-[var(--bg-canvas)]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectTopic(topic.id)}
                              className="mt-0.5 h-4 w-4 accent-[var(--accent-primary)]"
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-[var(--accent-primary)]">
                                  {topic.discipline}
                                </span>
                                {sug && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                    Sugerido ({sug.confidence})
                                  </span>
                                )}
                                {topic.completed && (
                                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                    · Já concluído
                                  </span>
                                )}
                              </div>
                              <p className="text-[var(--text-primary)]">{topic.title}</p>
                              {sug?.reason && (
                                <p className="text-[11px] text-[var(--text-secondary)]">
                                  {sug.reason}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {/* Question Footer */}
        {activeEdital && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Deseja marcar o(s) assunto(s) deste PDF lido como concluído(s) na lista do edital?
            </p>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => applyLink(false)}
                className="rounded-lg border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] disabled:opacity-45"
              >
                Apenas Vincular
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => applyLink(true)}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
              >
                <CheckCircle2 className="h-4 w-4" />
                Sim, Marcar como Concluído
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
