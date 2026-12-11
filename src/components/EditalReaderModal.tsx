import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { extractFullTextFromPdfFile } from '../lib/pdfProcessor';
import type { EditalCargoOption, EditalTopic, EditalTrack, StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface EditalReaderModalProps {
  open: boolean;
  minimized?: boolean;
  editais: EditalTrack[];
  activeEditalId: string;
  notes: StudyNote[];
  onSelectEdital: (id: string) => void;
  onCreateEdital: (input: {
    title: string;
    fileName: string;
    selectedCargoId: string;
    selectedCargoName: string;
    cargos: EditalCargoOption[];
    topics: EditalTopic[];
  }) => Promise<EditalTrack>;
  onUpdateEdital: (
    editalId: string,
    patch: Partial<Pick<EditalTrack, 'title' | 'selectedCargoId' | 'selectedCargoName' | 'cargos' | 'topics'>>
  ) => Promise<void>;
  onDeleteEdital: (editalId: string) => Promise<void>;
  onOpenLinkedNote: (noteId: string) => void;
  onMinimize?: () => void;
  onClose: () => void;
}

interface ParsedEditalPending {
  title: string;
  fileName: string;
  cargos: EditalCargoOption[];
}

function buildTopicsForCargo(cargo: EditalCargoOption): EditalTopic[] {
  const result: EditalTopic[] = [];
  let idx = 1;
  for (const disc of cargo.disciplines || []) {
    for (const topicTitle of disc.topics || []) {
      result.push({
        id: `top_${idx++}_${Math.random().toString(36).slice(2, 6)}`,
        discipline: disc.name,
        title: topicTitle,
        cargo: cargo.name,
        completed: false,
      });
      if (result.length >= 300) return result;
    }
  }
  return result;
}

export const EditalReaderModal: React.FC<EditalReaderModalProps> = ({
  open,
  minimized = false,
  editais,
  activeEditalId,
  notes,
  onSelectEdital,
  onCreateEdital,
  onUpdateEdital,
  onDeleteEdital,
  onOpenLinkedNote,
  onMinimize,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingParsed, setPendingParsed] = useState<ParsedEditalPending | null>(null);
  const [chosenCargoId, setChosenCargoId] = useState<string>('');
  const [showAddView, setShowAddView] = useState(false);

  const [topicSearch, setTopicSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [newDiscipline, setNewDiscipline] = useState('');
  const [newTopicTitle, setNewTopicTitle] = useState('');

  const activeEdital = useMemo(
    () => editais.find((e) => e.id === activeEditalId) || editais[0],
    [editais, activeEditalId]
  );

  const stats = useMemo(() => {
    const list = activeEdital?.topics || [];
    const total = list.length;
    const completed = list.filter((t) => t.completed).length;
    const pending = Math.max(0, total - completed);
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, pct };
  }, [activeEdital]);

  const groupedTopics = useMemo(() => {
    if (!activeEdital) return [];
    const q = topicSearch.trim().toLowerCase();
    const map = new Map<string, EditalTopic[]>();
    for (const t of activeEdital.topics || []) {
      if (topicFilter === 'pending' && t.completed) continue;
      if (topicFilter === 'completed' && !t.completed) continue;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.discipline.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(t.discipline) || [];
      list.push(t);
      map.set(t.discipline, list);
    }
    return Array.from(map.entries());
  }, [activeEdital, topicFilter, topicSearch]);

  if (!open) return null;

  const parseEditalText = async (fileName: string, text: string) => {
    setParsing(true);
    setErrorMsg(null);
    setParseStatus(`Analisando conteúdo programático e cargos em "${fileName}"...`);
    try {
      const res = await fetch('/api/ai/edital-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, content: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao analisar edital.');
      }
      const cargos = (data.cargos || []) as EditalCargoOption[];
      setPendingParsed({
        title: data.editalTitle || fileName.replace(/\.[^.]+$/, ''),
        fileName,
        cargos,
      });
      setChosenCargoId(cargos[0]?.id || '');
      setShowAddView(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao ler o edital.');
    } finally {
      setParsing(false);
      setParseStatus(null);
    }
  };

  const handleUploadEditalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setParsing(true);
    setParseStatus(`Extraindo texto de "${file.name}"...`);
    try {
      const extracted = await extractFullTextFromPdfFile(file, 120);
      await parseEditalText(extracted.fileName, extracted.text);
    } catch (err) {
      setParsing(false);
      setParseStatus(null);
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível ler o arquivo do edital.');
    }
  };

  const handleConfirmCargoSelection = async () => {
    if (!pendingParsed) return;
    const selectedCargo =
      pendingParsed.cargos.find((c) => c.id === chosenCargoId) || pendingParsed.cargos[0];
    if (!selectedCargo) return;

    const topics = buildTopicsForCargo(selectedCargo);
    await onCreateEdital({
      title: pendingParsed.title,
      fileName: pendingParsed.fileName,
      selectedCargoId: selectedCargo.id,
      selectedCargoName: selectedCargo.name,
      cargos: pendingParsed.cargos,
      topics,
    });
    setPendingParsed(null);
    setChosenCargoId('');
    setShowAddView(false);
  };

  const handleToggleTopic = async (topicId: string) => {
    if (!activeEdital) return;
    const nextTopics = activeEdital.topics.map((t) =>
      t.id === topicId
        ? {
            ...t,
            completed: !t.completed,
            completedAtMs: !t.completed ? Date.now() : 0,
          }
        : t
    );
    await onUpdateEdital(activeEdital.id, { topics: nextTopics });
  };

  const handleAddManualTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEdital || !newTopicTitle.trim()) return;
    const disc = newDiscipline.trim() || 'Conhecimentos Gerais';
    const nextTopic: EditalTopic = {
      id: `top_man_${Date.now().toString(36)}`,
      discipline: disc,
      title: newTopicTitle.trim(),
      cargo: activeEdital.selectedCargoName,
      completed: false,
    };
    await onUpdateEdital(activeEdital.id, {
      topics: [...activeEdital.topics, nextTopic].slice(0, 300),
    });
    setNewTopicTitle('');
  };

  const pdfNotes = notes.filter((n) => n.docType === 'pdf' && n.plainText.trim().length > 40);

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-xs'}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.md,application/pdf,text/plain"
        onChange={handleUploadEditalFile}
        className="hidden"
      />

      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Leitor de Edital &amp; Controle de Estudos
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Extraia o conteúdo programático por cargo e acompanhe o que já foi lido nos PDFs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {editais.length > 0 && !pendingParsed && (
              <button
                type="button"
                onClick={() => setShowAddView((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                {showAddView ? 'Voltar à Lista' : 'Adicionar Edital'}
              </button>
            )}
            <WindowHeaderActions
              onMinimize={onMinimize}
              onClose={onClose}
              minimizeLabel="Ocultar leitor de edital"
              closeLabel="Fechar leitor de edital"
            />
          </div>
        </div>

        {/* Body */}
        <div className="study-scroll flex-1 overflow-auto p-5 space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {parsing ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-14 text-center">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--accent-primary)]" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {parseStatus || 'Processando edital...'}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Identificando cargos, disciplinas e tópicos do conteúdo programático...
                </p>
              </div>
            </div>
          ) : pendingParsed ? (
            /* Step 2: Question user which Cargo they intend to compete for */
            <div className="space-y-4 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-canvas)] p-5">
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                  Edital analisado: {pendingParsed.title}
                </span>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Para qual cargo você pretende concorrer neste concurso?
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Selecione o cargo desejado abaixo para gerarmos e salvarmos a lista completa de assuntos a serem estudados.
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 max-h-[45vh] overflow-y-auto pr-1">
                {pendingParsed.cargos.map((cargo) => {
                  const totalTopics = (cargo.disciplines || []).reduce(
                    (acc, d) => acc + d.topics.length,
                    0
                  );
                  const selected = chosenCargoId === cargo.id;
                  return (
                    <button
                      key={cargo.id}
                      type="button"
                      onClick={() => setChosenCargoId(cargo.id)}
                      className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {cargo.name}
                        </span>
                        <span className="font-mono-nums text-[11px] font-semibold text-[var(--accent-primary)] shrink-0">
                          {totalTopics} assuntos
                        </span>
                      </div>
                      {cargo.summary && (
                        <p className="text-[11px] text-[var(--text-secondary)]">{cargo.summary}</p>
                      )}
                      {cargo.disciplines && cargo.disciplines.length > 0 && (
                        <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                          Matérias: {cargo.disciplines.map((d) => d.name).join(', ')}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingParsed(null)}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCargoSelection}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                >
                  <BookOpenCheck className="h-4 w-4" />
                  Confirmar Cargo e Armazenar Assuntos
                </button>
              </div>
            </div>
          ) : !activeEdital || showAddView ? (
            /* Upload / Add New Edital View */
            <div className="space-y-4">
              <div className="rounded-2xl border border-dashed border-[var(--accent-primary)]/60 bg-[var(--bg-canvas)] p-8 text-center space-y-3">
                <FileUp className="mx-auto h-9 w-9 text-[var(--accent-primary)]" />
                <div className="space-y-1">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Importar Arquivo do Edital (PDF, TXT ou Markdown)
                  </h3>
                  <p className="mx-auto max-w-md text-xs text-[var(--text-secondary)]">
                    O aplicativo lerá automaticamente o conteúdo programático, separará os assuntos por cargo e perguntará qual cargo você vai prestar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95"
                >
                  <FileUp className="h-4 w-4" />
                  Selecionar Arquivo do Edital
                </button>
              </div>

              {pdfNotes.length > 0 && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Ou analisar um PDF já importado no seu Caderno:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pdfNotes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => parseEditalText(n.pdfFileName || n.title, n.plainText)}
                        className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        {n.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Active Edital Syllabus Tracker */
            <div className="space-y-4">
              {/* Edital Selector + Cargo Info + Overall Progress */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {editais.length > 1 ? (
                      <select
                        value={activeEdital.id}
                        onChange={(e) => onSelectEdital(e.target.value)}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)]"
                      >
                        {editais.map((ed) => (
                          <option key={ed.id} value={ed.id}>
                            {ed.title} — {ed.selectedCargoName}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {activeEdital.title}
                      </h3>
                    )}
                    <span className="text-xs font-medium text-[var(--accent-primary)]">
                      Cargo: {activeEdital.selectedCargoName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteEdital(activeEdital.id)}
                    title="Remover este edital"
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Excluir
                  </button>
                </div>

                {/* Progress Bar & Counters */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Progresso do Edital:{' '}
                      <span className="font-mono-nums text-[var(--accent-primary)]">
                        {stats.pct}%
                      </span>
                    </span>
                    <div className="flex items-center gap-3 font-mono-nums text-[11px]">
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {stats.completed} concluídos
                      </span>
                      <span className="text-amber-700 dark:text-amber-400">
                        {stats.pending} restantes
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {stats.total} total
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                    <div
                      className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                      style={{ width: `${stats.pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
                  {(
                    [
                      { id: 'all', label: `Todos (${stats.total})` },
                      { id: 'pending', label: `Restantes (${stats.pending})` },
                      { id: 'completed', label: `Concluídos (${stats.completed})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTopicFilter(f.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        topicFilter === f.id
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative min-w-[200px] flex-1 max-w-xs">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                  <input
                    type="text"
                    value={topicSearch}
                    onChange={(e) => setTopicSearch(e.target.value)}
                    placeholder="Filtrar assunto ou matéria..."
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Grouped Disciplines Checklist */}
              {groupedTopics.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  Nenhum assunto encontrado para este filtro.
                </p>
              ) : (
                <div className="space-y-4">
                  {groupedTopics.map(([discipline, discTopics]) => {
                    const doneCount = discTopics.filter((t) => t.completed).length;
                    return (
                      <div
                        key={discipline}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
                      >
                        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2">
                          <span className="font-display text-xs font-bold text-[var(--text-primary)]">
                            {discipline}
                          </span>
                          <span className="font-mono-nums text-[11px] text-[var(--text-secondary)]">
                            {doneCount}/{discTopics.length}
                          </span>
                        </div>
                        <div className="divide-y divide-[var(--border-hairline)]">
                          {discTopics.map((topic) => (
                            <div
                              key={topic.id}
                              className="flex items-start justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--bg-canvas)]/70"
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleTopic(topic.id)}
                                className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                              >
                                {topic.completed ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                                ) : (
                                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                                )}
                                <span
                                  className={`text-xs leading-relaxed ${
                                    topic.completed
                                      ? 'line-through text-[var(--text-secondary)]'
                                      : 'text-[var(--text-primary)]'
                                  }`}
                                >
                                  {topic.title}
                                </span>
                              </button>

                              {topic.linkedNoteId && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onOpenLinkedNote(topic.linkedNoteId!);
                                    onClose();
                                  }}
                                  title={`Abrir PDF vinculado: ${topic.linkedNoteTitle || 'Documento'}`}
                                  className="shrink-0 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
                                >
                                  PDF: {(topic.linkedNoteTitle || 'Ver').slice(0, 18)}
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Add Custom Topic */}
              <form
                onSubmit={handleAddManualTopic}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
              >
                <input
                  type="text"
                  value={newDiscipline}
                  onChange={(e) => setNewDiscipline(e.target.value)}
                  placeholder="Disciplina (ex: Português)"
                  className="w-40 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <input
                  type="text"
                  value={newTopicTitle}
                  onChange={(e) => setNewTopicTitle(e.target.value)}
                  placeholder="Adicionar assunto extra ao edital..."
                  className="min-w-[180px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Adicionar
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
