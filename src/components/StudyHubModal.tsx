import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  FileText,
  FileUp,
  FolderOpen,
  Link2,
  Loader2,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getTodayIsoDate } from '../lib/linkUtils';
import { extractFullTextFromPdfFile } from '../lib/pdfProcessor';
import {
  createScheduleId,
  formatDurationHuman,
  getWeekdayShortPt,
  type EditalExtendedMeta,
  type ScheduleStatus,
  type StudyScheduleItem,
  type StudySessionLog,
} from '../lib/studyPlannerStore';
import type {
  EditalCargoOption,
  EditalTopic,
  EditalTrack,
  Folder,
  NotePage,
  StudyNote,
} from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

export type StudyHubTab = 'today' | 'edital';

export interface ActiveTimerConfig {
  targetType: 'note' | 'folder' | 'edital-topic' | 'free';
  noteId?: string;
  folderId?: string;
  editalId?: string;
  editalTopicId?: string;
  label: string;
}

interface StudyHubModalProps {
  open: boolean;
  minimized?: boolean;
  activeTab: StudyHubTab;
  onChangeTab: (tab: StudyHubTab) => void;
  onMinimize?: () => void;
  onClose: () => void;

  // Library Data
  folders: Folder[];
  notes: StudyNote[];
  activeNote?: StudyNote;
  activeNotePages?: NotePage[];
  onOpenNoteInTab: (noteId: string) => void;

  // Schedule ("O que tem pra hoje?")
  scheduleItems: StudyScheduleItem[];
  onChangeScheduleItems: (next: StudyScheduleItem[]) => void;

  // Study Session Logs (for Edital & Folder study-time totals)
  sessionLogs: StudySessionLog[];
  onStartTimerForTarget: (cfg: ActiveTimerConfig) => void;

  // Editais
  editais: EditalTrack[];
  activeEditalId: string;
  editalMetaMap: Record<string, EditalExtendedMeta>;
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
  onUpdateEditalMeta: (editalId: string, patch: Partial<EditalExtendedMeta>) => void;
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

const STATUS_META: Record<
  ScheduleStatus,
  { label: string; badgeCls: string; btnActiveCls: string; icon: React.ReactNode }
> = {
  completed: {
    label: 'Concluído',
    badgeCls:
      'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
    btnActiveCls: 'bg-emerald-600 text-white border-emerald-600',
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
  },
  review: {
    label: 'Revisar',
    badgeCls:
      'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    btnActiveCls: 'bg-amber-500 text-white border-amber-500',
    icon: <RotateCcw className="h-3.5 w-3.5 shrink-0" />,
  },
  pending: {
    label: 'Pendente',
    badgeCls:
      'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/40 dark:text-red-300',
    btnActiveCls: 'bg-red-600 text-white border-red-600',
    icon: <AlertCircle className="h-3.5 w-3.5 shrink-0" />,
  },
};

export const StudyHubModal: React.FC<StudyHubModalProps> = ({
  open,
  minimized = false,
  activeTab,
  onChangeTab,
  onMinimize,
  onClose,
  folders,
  notes,
  activeNote,
  activeNotePages = [],
  onOpenNoteInTab,
  scheduleItems,
  onChangeScheduleItems,
  sessionLogs,
  onStartTimerForTarget,
  editais,
  activeEditalId,
  editalMetaMap,
  onSelectEdital,
  onCreateEdital,
  onUpdateEdital,
  onDeleteEdital,
  onUpdateEditalMeta,
}) => {
  const todayISO = getTodayIsoDate();
  const editalFileInputRef = useRef<HTMLInputElement | null>(null);

  // --- TAB 1 ("O que tem pra hoje?") State ---
  const [todayModeOnly, setTodayModeOnly] = useState(true);
  const [scheduleStatusFilter, setScheduleStatusFilter] = useState<'all' | ScheduleStatus>('all');
  const [showAddScheduleForm, setShowAddScheduleForm] = useState(false);
  const [newSchSubject, setNewSchSubject] = useState('');
  const [newSchTopic, setNewSchTopic] = useState('');
  const [newSchDate, setNewSchDate] = useState(todayISO);
  const [newSchWhere, setNewSchWhere] = useState('');
  const [newSchNoteId, setNewSchNoteId] = useState('');
  const [newSchFolderId, setNewSchFolderId] = useState('');

  // --- TAB 3 ("Edital & Desempenho") State ---
  const [editalSubView, setEditalSubView] = useState<'overview' | 'create-manual' | 'link-files'>('overview');
  const [parsingEdital, setParsingEdital] = useState(false);
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const [editalError, setEditalError] = useState<string | null>(null);
  const [pendingParsed, setPendingParsed] = useState<ParsedEditalPending | null>(null);
  const [chosenCargoId, setChosenCargoId] = useState('');
  const [topicSearch, setTopicSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState<'all' | ScheduleStatus>('all');

  // Manual Edital creation fields
  const [manualTitle, setManualTitle] = useState('');
  const [manualCargo, setManualCargo] = useState('');
  const [manualBanca, setManualBanca] = useState('');
  const [manualExamDate, setManualExamDate] = useState('');
  const [manualNotes, setManualNotes] = useState('');
  const [manualDisc, setManualDisc] = useState('');
  const [manualTopic, setManualTopic] = useState('');

  // AI Match active PDF to Edital
  const [aiMatching, setAiMatching] = useState(false);
  const [aiMatchedIds, setAiMatchedIds] = useState<string[]>([]);

  const activeEdital = useMemo(
    () => editais.find((e) => e.id === activeEditalId) || editais[0],
    [editais, activeEditalId]
  );

  const activeEditalMeta: EditalExtendedMeta = useMemo(() => {
    const id = activeEdital?.id || '';
    const existing = editalMetaMap[id];
    return (
      existing || {
        editalId: id,
        banca: '',
        examDate: '',
        notes: '',
        linkedFolderIds: [],
        linkedNoteIds: [],
        topicMeta: {},
      }
    );
  }, [activeEdital?.id, editalMetaMap]);

  const folderMap = useMemo(() => new Map(folders.map((f) => [f.id, f])), [folders]);
  const noteMap = useMemo(() => new Map(notes.map((n) => [n.id, n])), [notes]);

  // Expand all subfolders inside a parent folder for aggregation
  const getDescendantFolderIds = (rootFolderId: string): Set<string> => {
    const set = new Set<string>([rootFolderId]);
    let added = true;
    while (added) {
      added = false;
      for (const f of folders) {
        if (f.parentId && set.has(f.parentId) && !set.has(f.id)) {
          set.add(f.id);
          added = true;
        }
      }
    }
    return set;
  };

  // Helper to resolve topic status ('completed' | 'review' | 'pending')
  const getTopicStatus = (t: EditalTopic): ScheduleStatus => {
    const meta = activeEditalMeta.topicMeta[t.id];
    if (meta?.status) return meta.status;
    return t.completed ? 'completed' : 'pending';
  };

  const getTopicWhereToFind = (t: EditalTopic): string => {
    return activeEditalMeta.topicMeta[t.id]?.whereToFind || '';
  };

  // Sync status change across BOTH Schedule and Edital seamlessly
  const updateScheduleStatus = async (item: StudyScheduleItem, nextStatus: ScheduleStatus) => {
    const nextList = scheduleItems.map((s) =>
      s.id === item.id ? { ...s, status: nextStatus, updatedAtMs: Date.now() } : s
    );
    onChangeScheduleItems(nextList);

    if (item.editalId && item.editalTopicId) {
      const targetEdital = editais.find((e) => e.id === item.editalId);
      if (targetEdital) {
        const currentMeta = editalMetaMap[targetEdital.id]?.topicMeta || {};
        onUpdateEditalMeta(targetEdital.id, {
          topicMeta: {
            ...currentMeta,
            [item.editalTopicId]: {
              status: nextStatus,
              whereToFind: item.whereToFind || currentMeta[item.editalTopicId]?.whereToFind || '',
              linkedNoteId: item.noteId || currentMeta[item.editalTopicId]?.linkedNoteId,
              linkedFolderId: item.folderId || currentMeta[item.editalTopicId]?.linkedFolderId,
            },
          },
        });
        await onUpdateEdital(targetEdital.id, {
          topics: targetEdital.topics.map((t) =>
            t.id === item.editalTopicId
              ? {
                  ...t,
                  completed: nextStatus === 'completed',
                  completedAtMs: nextStatus === 'completed' ? Date.now() : 0,
                }
              : t
          ),
        });
      }
    }
  };

  const updateEditalTopicStatus = async (topic: EditalTopic, nextStatus: ScheduleStatus) => {
    if (!activeEdital) return;
    const prevMeta = activeEditalMeta.topicMeta[topic.id];
    onUpdateEditalMeta(activeEdital.id, {
      topicMeta: {
        ...activeEditalMeta.topicMeta,
        [topic.id]: {
          status: nextStatus,
          whereToFind: prevMeta?.whereToFind || '',
          linkedNoteId: prevMeta?.linkedNoteId || topic.linkedNoteId,
          linkedFolderId: prevMeta?.linkedFolderId,
        },
      },
    });
    await onUpdateEdital(activeEdital.id, {
      topics: activeEdital.topics.map((t) =>
        t.id === topic.id
          ? {
              ...t,
              completed: nextStatus === 'completed',
              completedAtMs: nextStatus === 'completed' ? Date.now() : 0,
            }
          : t
      ),
    });
    // Also mirror into any linked schedule item!
    const hasLinkedSchedule = scheduleItems.some((s) => s.editalTopicId === topic.id);
    if (hasLinkedSchedule) {
      onChangeScheduleItems(
        scheduleItems.map((s) =>
          s.editalTopicId === topic.id ? { ...s, status: nextStatus, updatedAtMs: Date.now() } : s
        )
      );
    }
  };

  // Filtered schedule items for Tab 1
  const visibleScheduleItems = useMemo(() => {
    return scheduleItems
      .filter((item) => {
        if (todayModeOnly && item.dateISO !== todayISO) return false;
        if (scheduleStatusFilter !== 'all' && item.status !== scheduleStatusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.dateISO !== b.dateISO) return a.dateISO.localeCompare(b.dateISO);
        const order: Record<ScheduleStatus, number> = { pending: 0, review: 1, completed: 2 };
        return order[a.status] - order[b.status];
      });
  }, [scheduleItems, todayModeOnly, todayISO, scheduleStatusFilter]);

  const todayStats = useMemo(() => {
    const todayList = scheduleItems.filter((s) => s.dateISO === todayISO);
    return {
      total: todayList.length,
      completed: todayList.filter((s) => s.status === 'completed').length,
      review: todayList.filter((s) => s.status === 'review').length,
      pending: todayList.filter((s) => s.status === 'pending').length,
    };
  }, [scheduleItems, todayISO]);

  // Edital performance stats (Tab 2)
  const editalStats = useMemo(() => {
    const list = activeEdital?.topics || [];
    let completed = 0;
    let review = 0;
    let pending = 0;
    for (const t of list) {
      const st = getTopicStatus(t);
      if (st === 'completed') completed++;
      else if (st === 'review') review++;
      else pending++;
    }
    const total = list.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    // Study time spent on this Edital (direct sessions OR linked folders/files!)
    const linkedNoteSet = new Set(activeEditalMeta.linkedNoteIds);
    for (const t of list) {
      if (t.linkedNoteId) linkedNoteSet.add(t.linkedNoteId);
      const tm = activeEditalMeta.topicMeta[t.id];
      if (tm?.linkedNoteId) linkedNoteSet.add(tm.linkedNoteId);
    }
    const linkedFolderAll = new Set<string>();
    for (const fid of activeEditalMeta.linkedFolderIds) {
      getDescendantFolderIds(fid).forEach((id) => linkedFolderAll.add(id));
    }

    let editalStudySec = 0;
    let todayEditalSec = 0;
    for (const log of sessionLogs) {
      const matchesEdital = log.editalId === activeEdital?.id;
      const matchesNote = Boolean(log.noteId && linkedNoteSet.has(log.noteId));
      const noteObj = log.noteId ? noteMap.get(log.noteId) : undefined;
      const matchesFolder = Boolean(
        (log.folderId && linkedFolderAll.has(log.folderId)) ||
          (noteObj?.folderId && linkedFolderAll.has(noteObj.folderId))
      );
      if (matchesEdital || matchesNote || matchesFolder) {
        editalStudySec += log.durationSec;
        if (log.dateISO === todayISO) todayEditalSec += log.durationSec;
      }
    }

    return {
      total,
      completed,
      review,
      pending,
      pct,
      editalStudySec,
      todayEditalSec,
      linkedNoteCount: linkedNoteSet.size,
      linkedFolderCount: activeEditalMeta.linkedFolderIds.length,
    };
  }, [activeEdital, activeEditalMeta, sessionLogs, noteMap, folders, todayISO]);

  const groupedEditalTopics = useMemo(() => {
    if (!activeEdital) return [];
    const q = topicSearch.trim().toLowerCase();
    const map = new Map<string, EditalTopic[]>();
    for (const t of activeEdital.topics || []) {
      const st = getTopicStatus(t);
      if (topicFilter !== 'all' && st !== topicFilter) continue;
      if (q && !t.title.toLowerCase().includes(q) && !t.discipline.toLowerCase().includes(q)) {
        continue;
      }
      const list = map.get(t.discipline) || [];
      list.push(t);
      map.set(t.discipline, list);
    }
    return Array.from(map.entries());
  }, [activeEdital, activeEditalMeta, topicFilter, topicSearch]);

  if (!open) return null;

  const handleCreateScheduleItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSchSubject.trim() || !newSchTopic.trim()) return;
    const item: StudyScheduleItem = {
      id: createScheduleId(),
      dateISO: newSchDate || todayISO,
      weekday: getWeekdayShortPt(newSchDate || todayISO),
      subject: newSchSubject.trim(),
      topicTitle: newSchTopic.trim(),
      status: 'pending',
      whereToFind: newSchWhere.trim(),
      noteId: newSchNoteId || undefined,
      folderId: newSchFolderId || undefined,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    onChangeScheduleItems([item, ...scheduleItems]);
    setNewSchTopic('');
    setNewSchWhere('');
    setShowAddScheduleForm(false);
  };

  const handleSendTopicToToday = (topic: EditalTopic) => {
    if (!activeEdital) return;
    const alreadyToday = scheduleItems.some(
      (s) => s.dateISO === todayISO && s.editalTopicId === topic.id
    );
    if (alreadyToday) {
      onChangeTab('today');
      setTodayModeOnly(true);
      return;
    }
    const where = getTopicWhereToFind(topic);
    const linkedNoteId = activeEditalMeta.topicMeta[topic.id]?.linkedNoteId || topic.linkedNoteId;
    const linkedNote = linkedNoteId ? noteMap.get(linkedNoteId) : undefined;
    const item: StudyScheduleItem = {
      id: createScheduleId(),
      dateISO: todayISO,
      weekday: getWeekdayShortPt(todayISO),
      subject: topic.discipline,
      topicTitle: topic.title,
      status: getTopicStatus(topic),
      whereToFind: where || (linkedNote ? `Arquivo: ${linkedNote.title}` : ''),
      editalId: activeEdital.id,
      editalTopicId: topic.id,
      noteId: linkedNoteId,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    onChangeScheduleItems([item, ...scheduleItems]);
    onChangeTab('today');
    setTodayModeOnly(true);
  };

  const handleUploadEditalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEditalError(null);
    setParsingEdital(true);
    setParseStatus(`Extraindo texto de "${file.name}"...`);
    try {
      const extracted = await extractFullTextFromPdfFile(file, 120);
      setParseStatus(`Analisando conteúdo programático e cargos em "${extracted.fileName}"...`);
      const res = await fetch('/api/ai/edital-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: extracted.fileName, content: extracted.text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao analisar edital.');
      const cargos = (data.cargos || []) as EditalCargoOption[];
      setPendingParsed({
        title: data.editalTitle || extracted.fileName.replace(/\.[^.]+$/, ''),
        fileName: extracted.fileName,
        cargos,
      });
      setChosenCargoId(cargos[0]?.id || '');
      setEditalSubView('overview');
    } catch (err) {
      setEditalError(err instanceof Error ? err.message : 'Falha ao ler o edital.');
    } finally {
      setParsingEdital(false);
      setParseStatus(null);
    }
  };

  const handleConfirmCargoSelection = async () => {
    if (!pendingParsed) return;
    const selectedCargo =
      pendingParsed.cargos.find((c) => c.id === chosenCargoId) || pendingParsed.cargos[0];
    if (!selectedCargo) return;
    const topics = buildTopicsForCargo(selectedCargo);
    const created = await onCreateEdital({
      title: pendingParsed.title,
      fileName: pendingParsed.fileName,
      selectedCargoId: selectedCargo.id,
      selectedCargoName: selectedCargo.name,
      cargos: pendingParsed.cargos,
      topics,
    });
    onSelectEdital(created.id);
    setPendingParsed(null);
    setChosenCargoId('');
  };

  const handleCreateManualEdital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const cargoName = manualCargo.trim() || 'Cargo / Curso Geral';
    const created = await onCreateEdital({
      title: manualTitle.trim(),
      fileName: 'edital-manual.txt',
      selectedCargoId: 'cargo_manual',
      selectedCargoName: cargoName,
      cargos: [{ id: 'cargo_manual', name: cargoName }],
      topics: [],
    });
    onUpdateEditalMeta(created.id, {
      banca: manualBanca.trim(),
      examDate: manualExamDate.trim(),
      notes: manualNotes.trim(),
      linkedFolderIds: [],
      linkedNoteIds: [],
      topicMeta: {},
    });
    onSelectEdital(created.id);
    setManualTitle('');
    setManualCargo('');
    setManualBanca('');
    setManualExamDate('');
    setManualNotes('');
    setEditalSubView('overview');
  };

  const handleAddManualTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEdital || !manualTopic.trim()) return;
    const disc = manualDisc.trim() || 'Conhecimentos Gerais';
    const nextTopic: EditalTopic = {
      id: `top_man_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      discipline: disc,
      title: manualTopic.trim(),
      cargo: activeEdital.selectedCargoName,
      completed: false,
    };
    await onUpdateEdital(activeEdital.id, {
      topics: [...activeEdital.topics, nextTopic].slice(0, 300),
    });
    setManualTopic('');
  };

  const handleAiMatchActiveNote = async () => {
    if (!activeEdital || !activeNote) return;
    setAiMatching(true);
    setEditalError(null);
    try {
      const content = [
        activeNote.plainText,
        ...activeNotePages.map((p) => p.extractedText || ''),
      ]
        .filter(Boolean)
        .join('\n')
        .slice(0, 8000);
      const res = await fetch('/api/ai/edital-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteTitle: activeNote.title,
          noteContent: content,
          topics: activeEdital.topics.map((t) => ({
            id: t.id,
            discipline: t.discipline,
            title: t.title,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao identificar assuntos.');
      const matched = (data.matchedTopicIds || []) as string[];
      setAiMatchedIds(matched);
      if (matched.length > 0 && !activeEditalMeta.linkedNoteIds.includes(activeNote.id)) {
        onUpdateEditalMeta(activeEdital.id, {
          linkedNoteIds: [...activeEditalMeta.linkedNoteIds, activeNote.id],
        });
      }
    } catch (err) {
      setEditalError(err instanceof Error ? err.message : 'Falha na correspondência I.A.');
    } finally {
      setAiMatching(false);
    }
  };

  const toggleLinkedFolder = (folderId: string) => {
    if (!activeEdital) return;
    const exists = activeEditalMeta.linkedFolderIds.includes(folderId);
    const next = exists
      ? activeEditalMeta.linkedFolderIds.filter((id) => id !== folderId)
      : [...activeEditalMeta.linkedFolderIds, folderId];
    onUpdateEditalMeta(activeEdital.id, { linkedFolderIds: next });
  };

  const toggleLinkedNote = (noteId: string) => {
    if (!activeEdital) return;
    const exists = activeEditalMeta.linkedNoteIds.includes(noteId);
    const next = exists
      ? activeEditalMeta.linkedNoteIds.filter((id) => id !== noteId)
      : [...activeEditalMeta.linkedNoteIds, noteId];
    onUpdateEditalMeta(activeEdital.id, { linkedNoteIds: next });
  };

  return (
    <div
      className={
        minimized
          ? 'hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5 backdrop-blur-xs'
      }
    >
      <input
        ref={editalFileInputRef}
        type="file"
        accept=".pdf,.txt,.md,application/pdf,text/plain"
        onChange={handleUploadEditalFile}
        className="hidden"
      />

      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        {/* Unified Hub Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display truncate text-base font-bold text-[var(--text-primary)]">
                Central de Estudos &amp; Edital
              </h2>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                Planejamento diário, cronograma &ldquo;O que tem pra hoje?&rdquo; e desempenho frente ao edital
              </p>
            </div>
          </div>

          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar central de estudos"
            closeLabel="Fechar central de estudos"
          />
        </div>

        {/* Subdivided Hub Navigation Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => onChangeTab('today')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'today'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs border border-[var(--border-hairline)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>O que tem pra hoje?</span>
            {todayStats.total > 0 && (
              <span className="font-mono-nums rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] text-[var(--accent-primary)]">
                {todayStats.completed}/{todayStats.total}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('edital')}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'edital'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs border border-[var(--border-hairline)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Edital &amp; Desempenho</span>
            {editalStats.total > 0 && (
              <span className="font-mono-nums rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] text-[var(--accent-primary)]">
                {editalStats.pct}%
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="study-scroll flex-1 overflow-auto p-5 space-y-5">
          {/* ================================================================= */}
          {/* SUB-TAB 1: O QUE TEM PRA HOJE? (CRONOGRAMA & ONDE ACHAR)          */}
          {/* ================================================================= */}
          {activeTab === 'today' && (
            <div className="space-y-4">
              {/* Today Summary & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {todayModeOnly ? 'O que tem pra hoje?' : 'Cronograma Completo de Estudos'}
                    </h3>
                    <span className="font-mono-nums text-[11px] text-[var(--text-secondary)]">
                      ({todayISO})
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium">
                    <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-mono-nums">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Concluído: {todayStats.completed}
                    </span>
                    <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300 font-mono-nums">
                      <RotateCcw className="h-3.5 w-3.5" /> Revisar: {todayStats.review}
                    </span>
                    <span className="flex items-center gap-1 text-red-700 dark:text-red-300 font-mono-nums">
                      <AlertCircle className="h-3.5 w-3.5" /> Pendente: {todayStats.pending}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setTodayModeOnly(true)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                        todayModeOnly
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      O que tem pra hoje?
                    </button>
                    <button
                      type="button"
                      onClick={() => setTodayModeOnly(false)}
                      className={`rounded-lg px-2.5 py-1 font-semibold transition-colors ${
                        !todayModeOnly
                          ? 'bg-[var(--accent-primary)] text-white'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      Todo o Cronograma ({scheduleItems.length})
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddScheduleForm((v) => !v)}
                    className="flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar Assunto
                  </button>
                </div>
              </div>

              {/* Status Filter Row */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'Todos' },
                    { id: 'pending', label: 'Pendente (Vermelho)' },
                    { id: 'review', label: 'Revisar (Amarelo)' },
                    { id: 'completed', label: 'Concluído (Verde)' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setScheduleStatusFilter(f.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      scheduleStatusFilter === f.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Add Schedule Item Form */}
              {showAddScheduleForm && (
                <form
                  onSubmit={handleCreateScheduleItem}
                  className="rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-canvas)] p-4 space-y-3 text-xs"
                >
                  <p className="font-display text-xs font-bold text-[var(--text-primary)]">
                    Novo Item no Cronograma
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Matéria / Disciplina
                      </label>
                      <input
                        type="text"
                        required
                        value={newSchSubject}
                        onChange={(e) => setNewSchSubject(e.target.value)}
                        placeholder="Ex: Direito Constitucional"
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Assunto a Estudar
                      </label>
                      <input
                        type="text"
                        required
                        value={newSchTopic}
                        onChange={(e) => setNewSchTopic(e.target.value)}
                        placeholder="Ex: Direitos e Garantias Fundamentais"
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Data Programada
                      </label>
                      <input
                        type="date"
                        value={newSchDate}
                        onChange={(e) => setNewSchDate(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono-nums focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Onde achar (Material / Página / Pasta)
                      </label>
                      <input
                        type="text"
                        value={newSchWhere}
                        onChange={(e) => setNewSchWhere(e.target.value)}
                        placeholder="Ex: Apostila Aula 03 pág. 14 / Pasta Direito"
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:border-[var(--accent-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Vincular Arquivo (opcional)
                      </label>
                      <select
                        value={newSchNoteId}
                        onChange={(e) => setNewSchNoteId(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:outline-none"
                      >
                        <option value="">Nenhum arquivo específico</option>
                        {notes.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Vincular Pasta (opcional)
                      </label>
                      <select
                        value={newSchFolderId}
                        onChange={(e) => setNewSchFolderId(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:outline-none"
                      >
                        <option value="">Nenhuma pasta</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddScheduleForm(false)}
                      className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Salvar no Cronograma
                    </button>
                  </div>
                </form>
              )}

              {/* Schedule Items List */}
              {visibleScheduleItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-10 text-center space-y-2">
                  <CalendarDays className="mx-auto h-7 w-7 text-[var(--text-secondary)] opacity-70" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {todayModeOnly
                      ? 'Nenhum assunto agendado para hoje ainda'
                      : 'Seu cronograma está vazio'}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                    Clique em &ldquo;Adicionar Assunto&rdquo; acima ou envie tópicos diretamente da aba &ldquo;Edital &amp; Desempenho&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {visibleScheduleItems.map((item) => {
                    const meta = STATUS_META[item.status];
                    const linkedNote = item.noteId ? noteMap.get(item.noteId) : undefined;
                    const linkedFolder = item.folderId ? folderMap.get(item.folderId) : undefined;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeCls}`}
                              >
                                {meta.icon}
                                {meta.label}
                              </span>
                              <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                                {item.subject}
                              </span>
                              <span className="font-mono-nums text-[10px] text-[var(--text-secondary)]">
                                · {item.weekday} ({item.dateISO})
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-[var(--text-primary)]">
                              {item.topicTitle}
                            </p>
                          </div>

                          {/* Status Selector: Concluído (Verde) | Revisar (Amarelo) | Pendente (Vermelho) */}
                          <div className="flex flex-wrap items-center gap-1 shrink-0">
                            {(['completed', 'review', 'pending'] as ScheduleStatus[]).map((st) => {
                              const stMeta = STATUS_META[st];
                              const isCurr = item.status === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => void updateScheduleStatus(item, st)}
                                  className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                                    isCurr
                                      ? stMeta.btnActiveCls
                                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                  }`}
                                >
                                  {stMeta.icon}
                                  <span>{stMeta.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Onde Achar + Material Shortcuts + Cronômetro */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2">
                          <div className="flex min-w-[220px] flex-1 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs">
                            <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)] shrink-0">
                              Onde achar:
                            </span>
                            <input
                              type="text"
                              value={item.whereToFind}
                              onChange={(e) => {
                                const val = e.target.value;
                                onChangeScheduleItems(
                                  scheduleItems.map((s) =>
                                    s.id === item.id ? { ...s, whereToFind: val, updatedAtMs: Date.now() } : s
                                  )
                                );
                              }}
                              placeholder="Adicione livro, PDF, pasta ou página para estudar..."
                              className="min-w-0 flex-1 bg-transparent text-xs text-[var(--text-primary)] focus:outline-none"
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {linkedNote && (
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenNoteInTab(linkedNote.id);
                                  onClose();
                                }}
                                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:border-[var(--accent-primary)]"
                                title={`Abrir ${linkedNote.title}`}
                              >
                                <FileText className="h-3 w-3" />
                                <span className="max-w-[110px] truncate">{linkedNote.title}</span>
                              </button>
                            )}
                            {linkedFolder && (
                              <span className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] text-[var(--text-secondary)]">
                                <FolderOpen className="h-3 w-3 text-[var(--accent-primary)]" />
                                {linkedFolder.name}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                onStartTimerForTarget({
                                  targetType: linkedNote
                                    ? 'note'
                                    : linkedFolder
                                      ? 'folder'
                                      : item.editalTopicId
                                        ? 'edital-topic'
                                        : 'free',
                                  noteId: linkedNote?.id,
                                  folderId: linkedFolder?.id,
                                  editalId: item.editalId,
                                  editalTopicId: item.editalTopicId,
                                  label: `${item.subject}: ${item.topicTitle}`,
                                });
                                onClose();
                              }}
                              className="flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-90"
                              title="Iniciar cronômetro vinculado a este assunto"
                            >
                              <Play className="h-3 w-3" />
                              Cronômetro
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onChangeScheduleItems(scheduleItems.filter((s) => s.id !== item.id))
                              }
                              className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:text-red-600"
                              title="Remover do cronograma"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* SUB-TAB 2: EDITAL, VÍNCULO COM ARQUIVOS/PASTAS & DESEMPENHO       */}
          {/* ================================================================= */}
          {activeTab === 'edital' && (
            <div className="space-y-4">
              {editalError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {editalError}
                </div>
              )}

              {parsingEdital && (
                <div className="flex items-center gap-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-4 py-3 text-xs font-medium text-[var(--accent-primary)]">
                  <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                  <span>{parseStatus || 'Processando edital...'}</span>
                </div>
              )}

              {/* Edital Top Bar: Select Edital + Import PDF + Create Manual */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  {editais.length > 0 && (
                    <select
                      value={activeEdital?.id || ''}
                      onChange={(e) => {
                        onSelectEdital(e.target.value);
                        setEditalSubView('overview');
                      }}
                      className="max-w-[260px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
                    >
                      {editais.map((ed) => (
                        <option key={ed.id} value={ed.id}>
                          {ed.title} ({ed.selectedCargoName})
                        </option>
                      ))}
                    </select>
                  )}

                  {activeEdital && editalSubView !== 'create-manual' && (
                    <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setEditalSubView('overview')}
                        className={`rounded-lg px-2.5 py-1 font-semibold ${
                          editalSubView === 'overview'
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        Desempenho &amp; Tópicos
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditalSubView('link-files')}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                          editalSubView === 'link-files'
                            ? 'bg-[var(--accent-primary)] text-white'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        <Link2 className="h-3 w-3" />
                        Vincular Pastas/Arquivos
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => editalFileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <FileUp className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    Ler Edital (PDF)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditalSubView((v) => (v === 'create-manual' ? 'overview' : 'create-manual'))
                    }
                    className="flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {editalSubView === 'create-manual' ? 'Voltar' : 'Novo Edital Manual'}
                  </button>
                </div>
              </div>

              {/* Cargo Picker after PDF Upload */}
              {pendingParsed && (
                <div className="rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-canvas)] p-4 space-y-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                      Selecione o Cargo: {pendingParsed.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Extraímos {pendingParsed.cargos.length} cargo(s) do edital.
                    </p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {pendingParsed.cargos.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setChosenCargoId(c.id)}
                        className={`rounded-xl border p-3 text-left text-xs ${
                          chosenCargoId === c.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        <p className="font-semibold text-[var(--text-primary)]">{c.name}</p>
                        {c.summary && (
                          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                            {c.summary}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingParsed(null)}
                      className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleConfirmCargoSelection()}
                      className="rounded-lg bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirmar Edital
                    </button>
                  </div>
                </div>
              )}

              {/* Create Manual Edital Form */}
              {editalSubView === 'create-manual' && (
                <form
                  onSubmit={handleCreateManualEdital}
                  className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 space-y-3 text-xs"
                >
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Cadastrar Novo Edital &amp; Informações Básicas
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Nome do Edital / Concurso / Curso
                      </label>
                      <input
                        type="text"
                        required
                        value={manualTitle}
                        onChange={(e) => setManualTitle(e.target.value)}
                        placeholder="Ex: Concurso TRF / Residência / ENEM 2026"
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Cargo / Área
                      </label>
                      <input
                        type="text"
                        value={manualCargo}
                        onChange={(e) => setManualCargo(e.target.value)}
                        placeholder="Ex: Analista Judiciário / Medicina"
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Banca / Instituição
                      </label>
                      <input
                        type="text"
                        value={manualBanca}
                        onChange={(e) => setManualBanca(e.target.value)}
                        placeholder="Ex: Cebraspe, FGV, FCC..."
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                        Data Prevista da Prova
                      </label>
                      <input
                        type="date"
                        value={manualExamDate}
                        onChange={(e) => setManualExamDate(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-mono-nums focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Observações Básicas / Pesos
                    </label>
                    <textarea
                      rows={2}
                      value={manualNotes}
                      onChange={(e) => setManualNotes(e.target.value)}
                      placeholder="Ex: Nota mínima 60%, discursiva vale 30 pts..."
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Criar Edital
                    </button>
                  </div>
                </form>
              )}

              {/* Empty state when no editais yet */}
              {!activeEdital && editalSubView !== 'create-manual' && !pendingParsed && (
                <div className="rounded-2xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-10 text-center space-y-3">
                  <Award className="mx-auto h-8 w-8 text-[var(--accent-primary)]" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Nenhum edital cadastrado ainda
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
                    Importe o PDF do seu edital para extrair os assuntos automaticamente ou crie um edital manual para vincular suas pastas e arquivos de estudo.
                  </p>
                </div>
              )}

              {/* Active Edital Performance & Linking View */}
              {activeEdital && editalSubView !== 'create-manual' && (
                <div className="space-y-4">
                  {/* Edital Basic Info + Performance KPIs */}
                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                            {activeEdital.title}
                          </h3>
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                            {activeEdital.selectedCargoName}
                          </span>
                          {activeEditalMeta.banca && (
                            <span className="text-[11px] text-[var(--text-secondary)]">
                              · Banca: {activeEditalMeta.banca}
                            </span>
                          )}
                          {activeEditalMeta.examDate && (
                            <span className="font-mono-nums text-[11px] text-[var(--text-secondary)]">
                              · Prova: {activeEditalMeta.examDate}
                            </span>
                          )}
                        </div>
                        {activeEditalMeta.notes && (
                          <p className="text-xs text-[var(--text-secondary)]">
                            {activeEditalMeta.notes}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void onDeleteEdital(activeEdital.id)}
                        title="Excluir este edital"
                        className="rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* KPIs: Desempenho Frente ao Edital */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                        <span className="text-[10px] text-[var(--text-secondary)]">Cobertura</span>
                        <div className="font-mono-nums text-lg font-bold text-[var(--accent-primary)]">
                          {editalStats.pct}%
                        </div>
                      </div>
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30 p-2.5">
                        <span className="text-[10px] text-emerald-700 dark:text-emerald-300">Concluídos</span>
                        <div className="font-mono-nums text-lg font-bold text-emerald-700 dark:text-emerald-300">
                          {editalStats.completed}
                        </div>
                      </div>
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30 p-2.5">
                        <span className="text-[10px] text-amber-700 dark:text-amber-300">Revisar</span>
                        <div className="font-mono-nums text-lg font-bold text-amber-700 dark:text-amber-300">
                          {editalStats.review}
                        </div>
                      </div>
                      <div className="rounded-xl border border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30 p-2.5">
                        <span className="text-[10px] text-red-700 dark:text-red-300">Pendentes</span>
                        <div className="font-mono-nums text-lg font-bold text-red-700 dark:text-red-300">
                          {editalStats.pending}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                        <span className="text-[10px] text-[var(--text-secondary)]">Tempo no Edital</span>
                        <div className="font-mono-nums text-lg font-bold text-[var(--text-primary)]">
                          {formatDurationHuman(editalStats.editalStudySec)}
                        </div>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                      <div
                        className="h-full bg-emerald-600 transition-all"
                        style={{ width: `${editalStats.pct}%` }}
                      />
                    </div>
                  </div>

                  {/* SUB-VIEW A: Link Pastas & Arquivos to Edital + Edit Basic Details */}
                  {editalSubView === 'link-files' ? (
                    <div className="space-y-4">
                      {/* Edit Edital Basic Info */}
                      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3 text-xs">
                        <h4 className="font-display text-xs font-bold text-[var(--text-primary)]">
                          Informações Básicas do Edital
                        </h4>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <input
                            type="text"
                            value={activeEdital.title}
                            onChange={(e) =>
                              void onUpdateEdital(activeEdital.id, { title: e.target.value })
                            }
                            placeholder="Nome do Edital"
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:outline-none"
                          />
                          <input
                            type="text"
                            value={activeEditalMeta.banca}
                            onChange={(e) =>
                              onUpdateEditalMeta(activeEdital.id, { banca: e.target.value })
                            }
                            placeholder="Banca / Instituição"
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs focus:outline-none"
                          />
                          <input
                            type="date"
                            value={activeEditalMeta.examDate}
                            onChange={(e) =>
                              onUpdateEditalMeta(activeEdital.id, { examDate: e.target.value })
                            }
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono-nums focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Link Folders & Files Grid */}
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="flex items-center gap-1.5 font-display text-xs font-bold text-[var(--text-primary)]">
                              <FolderOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                              Vincular Pastas Inteiras ({activeEditalMeta.linkedFolderIds.length})
                            </h4>
                          </div>
                          {folders.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">
                              Nenhuma pasta criada ainda.
                            </p>
                          ) : (
                            <div className="max-h-60 overflow-auto space-y-1.5 pr-1">
                              {folders.map((f) => {
                                const checked = activeEditalMeta.linkedFolderIds.includes(f.id);
                                return (
                                  <label
                                    key={f.id}
                                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                                      checked
                                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                                    }`}
                                  >
                                    <span className="truncate font-medium text-[var(--text-primary)]">
                                      {f.name}
                                    </span>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleLinkedFolder(f.id)}
                                      className="h-4 w-4 accent-[var(--accent-primary)]"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="flex items-center gap-1.5 font-display text-xs font-bold text-[var(--text-primary)]">
                              <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
                              Vincular Arquivos / PDFs ({activeEditalMeta.linkedNoteIds.length})
                            </h4>
                            {activeNote && (
                              <button
                                type="button"
                                disabled={aiMatching}
                                onClick={() => void handleAiMatchActiveNote()}
                                className="flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[10px] font-semibold text-[var(--accent-primary)] hover:opacity-90"
                                title="Identificar assuntos do edital no PDF aberto usando IA"
                              >
                                {aiMatching ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3" />
                                )}
                                Analisar PDF Atual
                              </button>
                            )}
                          </div>
                          {notes.length === 0 ? (
                            <p className="text-xs text-[var(--text-secondary)]">
                              Nenhum arquivo cadastrado ainda.
                            </p>
                          ) : (
                            <div className="max-h-60 overflow-auto space-y-1.5 pr-1">
                              {notes.map((n) => {
                                const checked = activeEditalMeta.linkedNoteIds.includes(n.id);
                                return (
                                  <label
                                    key={n.id}
                                    className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                                      checked
                                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                                    }`}
                                  >
                                    <span className="truncate font-medium text-[var(--text-primary)]">
                                      {n.title}
                                    </span>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleLinkedNote(n.id)}
                                      className="h-4 w-4 accent-[var(--accent-primary)]"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {aiMatchedIds.length > 0 && (
                        <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                          A I.A. identificou {aiMatchedIds.length} tópico(s) compatível(is) com &ldquo;
                          {activeNote?.title}&rdquo; e vinculou o arquivo ao edital!
                        </div>
                      )}
                    </div>
                  ) : (
                    /* SUB-VIEW B: Topics Checklist, Onde Achar, Add to Today & Add Topic */
                    <div className="space-y-3">
                      {/* Search + Filter */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative min-w-[200px] flex-1">
                          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                          <input
                            type="text"
                            value={topicSearch}
                            onChange={(e) => setTopicSearch(e.target.value)}
                            placeholder="Filtrar assunto ou disciplina do edital..."
                            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs focus:outline-none"
                          />
                        </div>
                        {(['all', 'pending', 'review', 'completed'] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setTopicFilter(f)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                              topicFilter === f
                                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                                : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {f === 'all' ? 'Todos' : STATUS_META[f].label}
                          </button>
                        ))}
                      </div>

                      {/* Quick Manual Topic Add */}
                      <form onSubmit={handleAddManualTopic} className="flex flex-wrap gap-2 text-xs">
                        <input
                          type="text"
                          value={manualDisc}
                          onChange={(e) => setManualDisc(e.target.value)}
                          placeholder="Disciplina (ex: Português)"
                          className="w-40 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                        <input
                          type="text"
                          value={manualTopic}
                          onChange={(e) => setManualTopic(e.target.value)}
                          placeholder="Adicionar novo assunto ao edital..."
                          className="min-w-[180px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!manualTopic.trim()}
                          className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                        >
                          + Incluir Tópico
                        </button>
                      </form>

                      {/* Grouped Disciplines */}
                      {groupedEditalTopics.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                          Nenhum assunto encontrado para o filtro atual.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {groupedEditalTopics.map(([discName, topicsList]) => {
                            const doneCount = topicsList.filter(
                              (t) => getTopicStatus(t) === 'completed'
                            ).length;
                            return (
                              <div
                                key={discName}
                                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2"
                              >
                                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
                                  <h4 className="flex items-center gap-1.5 font-display text-xs font-bold text-[var(--text-primary)]">
                                    <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                                    {discName}
                                  </h4>
                                  <span className="font-mono-nums text-[11px] font-semibold text-[var(--text-secondary)]">
                                    {doneCount}/{topicsList.length} concluídos
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {topicsList.map((topic) => {
                                    const st = getTopicStatus(topic);
                                    const where = getTopicWhereToFind(topic);
                                    return (
                                      <div
                                        key={topic.id}
                                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 space-y-1.5 text-xs"
                                      >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                          <p className="font-medium text-[var(--text-primary)] flex-1 min-w-[200px]">
                                            {topic.title}
                                          </p>
                                          <div className="flex flex-wrap items-center gap-1">
                                            {(['completed', 'review', 'pending'] as ScheduleStatus[]).map(
                                              (opt) => {
                                                const m = STATUS_META[opt];
                                                return (
                                                  <button
                                                    key={opt}
                                                    type="button"
                                                    onClick={() => void updateEditalTopicStatus(topic, opt)}
                                                    className={`flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                                      st === opt
                                                        ? m.btnActiveCls
                                                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                                                    }`}
                                                  >
                                                    {m.icon}
                                                    {m.label}
                                                  </button>
                                                );
                                              }
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => handleSendTopicToToday(topic)}
                                              title="Enviar este assunto para 'O que tem pra hoje?'"
                                              className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)] hover:opacity-90"
                                            >
                                              + Hoje
                                            </button>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                                          <MapPin className="h-3 w-3 text-[var(--accent-primary)] shrink-0" />
                                          <input
                                            type="text"
                                            value={where}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              onUpdateEditalMeta(activeEdital.id, {
                                                topicMeta: {
                                                  ...activeEditalMeta.topicMeta,
                                                  [topic.id]: {
                                                    status: st,
                                                    whereToFind: val,
                                                    linkedNoteId:
                                                      activeEditalMeta.topicMeta[topic.id]
                                                        ?.linkedNoteId || topic.linkedNoteId,
                                                    linkedFolderId:
                                                      activeEditalMeta.topicMeta[topic.id]
                                                        ?.linkedFolderId,
                                                  },
                                                },
                                              });
                                            }}
                                            placeholder="Onde achar o material deste tópico..."
                                            className="min-w-0 flex-1 bg-transparent text-[11px] text-[var(--text-primary)] focus:outline-none"
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
