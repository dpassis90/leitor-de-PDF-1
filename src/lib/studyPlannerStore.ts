import { getTodayIsoDate } from './linkUtils';

export type ScreenOrientationPref = 'system' | 'portrait' | 'landscape';

export type ScheduleStatus = 'completed' | 'pending' | 'review';

export interface StudyScheduleItem {
  id: string;
  dateISO: string; // YYYY-MM-DD
  weekday: string; // e.g. 'Seg', 'Ter', ...
  subject: string;
  topicTitle: string;
  status: ScheduleStatus;
  whereToFind: string;
  editalId?: string;
  editalTopicId?: string;
  noteId?: string;
  folderId?: string;
  estimatedMin?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StudySessionLog {
  id: string;
  dateISO: string;
  startedAtMs: number;
  endedAtMs: number;
  durationSec: number;
  noteId?: string;
  noteTitle?: string;
  folderId?: string;
  folderName?: string;
  editalId?: string;
  editalTopicId?: string;
  subjectLabel: string;
}

export interface EditalTopicExtra {
  status: ScheduleStatus;
  whereToFind: string;
  linkedNoteId?: string;
  linkedFolderId?: string;
}

export interface EditalExtendedMeta {
  editalId: string;
  banca: string;
  examDate: string;
  notes: string;
  linkedFolderIds: string[];
  linkedNoteIds: string[];
  topicMeta: Record<string, EditalTopicExtra>;
}

const ORIENTATION_KEY = 'caderno_studio_screen_orientation_v1';
const SCHEDULE_KEY = 'caderno_studio_study_schedule_v1';
const SESSIONS_KEY = 'caderno_studio_study_sessions_v1';
const EDITAL_META_KEY = 'caderno_studio_edital_meta_v1';

export function loadScreenOrientationPref(): ScreenOrientationPref {
  try {
    const raw = localStorage.getItem(ORIENTATION_KEY);
    if (raw === 'portrait' || raw === 'landscape' || raw === 'system') {
      return raw;
    }
    return 'system';
  } catch {
    return 'system';
  }
}

export function saveScreenOrientationPref(pref: ScreenOrientationPref): void {
  try {
    localStorage.setItem(ORIENTATION_KEY, pref);
  } catch {
    // ignore storage quota
  }
}

export function loadStudySchedule(): StudyScheduleItem[] {
  try {
    const raw = localStorage.getItem(SCHEDULE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudyScheduleItem[]) : [];
  } catch {
    return [];
  }
}

export function saveStudySchedule(items: StudyScheduleItem[]): void {
  try {
    localStorage.setItem(SCHEDULE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota
  }
}

export function loadStudySessions(): StudySessionLog[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudySessionLog[]) : [];
  } catch {
    return [];
  }
}

export function saveStudySessions(logs: StudySessionLog[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(logs));
  } catch {
    // ignore storage quota
  }
}

export function loadAllEditalMeta(): Record<string, EditalExtendedMeta> {
  try {
    const raw = localStorage.getItem(EDITAL_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, EditalExtendedMeta>) : {};
  } catch {
    return {};
  }
}

export function saveAllEditalMeta(map: Record<string, EditalExtendedMeta>): void {
  try {
    localStorage.setItem(EDITAL_META_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
}

export function getWeekdayShortPt(dateISO: string): string {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'Hoje';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const labels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return labels[d.getDay()] || 'Dia';
}

export function formatDurationClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationHuman(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  if (mins > 0) return `${mins} min`;
  return `${s}s`;
}

export function createScheduleId(): string {
  return `sch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createSessionId(): string {
  return `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function isTodayDate(dateISO: string): boolean {
  return dateISO === getTodayIsoDate();
}

export interface NoteStudyStats {
  totalSec: number;
  lastDaySec: number;
  lastDateISO: string | null;
}

export function getNoteStudyStats(logs: StudySessionLog[], noteId: string): NoteStudyStats {
  let totalSec = 0;
  let lastDateISO: string | null = null;
  let lastEndedMs = -1;
  const perDay: Record<string, number> = {};

  for (const log of logs) {
    if (log.noteId !== noteId) continue;
    const sec = Math.max(0, Math.round(log.durationSec || 0));
    totalSec += sec;
    if (log.dateISO) {
      perDay[log.dateISO] = (perDay[log.dateISO] || 0) + sec;
      const ended = log.endedAtMs || log.startedAtMs || 0;
      if (
        !lastDateISO ||
        log.dateISO > lastDateISO ||
        (log.dateISO === lastDateISO && ended > lastEndedMs)
      ) {
        lastDateISO = log.dateISO;
        lastEndedMs = ended;
      }
    }
  }

  return {
    totalSec,
    lastDaySec: lastDateISO ? perDay[lastDateISO] || 0 : 0,
    lastDateISO,
  };
}

export function getFolderStudyTotalSec(
  logs: StudySessionLog[],
  folders: Array<{ id: string; parentId: string }>,
  notes: Array<{ id: string; folderId: string }>,
  folderId: string
): number {
  const folderIds = new Set<string>([folderId]);
  let added = true;
  while (added) {
    added = false;
    for (const f of folders) {
      if (f.parentId && folderIds.has(f.parentId) && !folderIds.has(f.id)) {
        folderIds.add(f.id);
        added = true;
      }
    }
  }

  const noteIds = new Set<string>();
  for (const n of notes) {
    if (folderIds.has(n.folderId)) {
      noteIds.add(n.id);
    }
  }

  let total = 0;
  for (const log of logs) {
    if ((log.noteId && noteIds.has(log.noteId)) || (log.folderId && folderIds.has(log.folderId))) {
      total += Math.max(0, Math.round(log.durationSec || 0));
    }
  }
  return total;
}

export function playStopwatchAlertChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 739.99, 880, 1174.66]; // D5 - F#5 - A5 - D6
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.48);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // ignore audio autoplay restrictions
  }
}

