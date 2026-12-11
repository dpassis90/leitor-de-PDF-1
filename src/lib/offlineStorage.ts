import type {
  CustomFontItem,
  DriveLinkMeta,
  EditalTrack,
  Folder,
  NotePage,
  PageLayoutMeta,
  StudyNote,
  UserProfile,
} from '../types/study';

const DB_NAME = 'caderno_studio_offline_v1';
const DB_VERSION = 2;
const STORE_STATE = 'workspace_state';
const STORE_AUDIO = 'audio_recordings';
const LOCAL_KEY = 'caderno_studio_prefs_v1';
const SELECTED_FONT_KEY = 'caderno_studio_selected_font_v1';
const OPEN_TABS_KEY = 'caderno_studio_open_tabs_v1';
const RECENT_PDFS_KEY = 'caderno_studio_recent_pdfs_v1';
const PAGE_LAYOUT_KEY = 'caderno_studio_page_layout_v1';
const ARQUIVOS_PREFS_KEY = 'caderno_studio_arquivos_prefs_v1';
const APP_ICON_SIZE_KEY = 'caderno_studio_icon_size_v1';

export type ArquivosViewMode = 'icon' | 'text' | 'icon-text';
export type FolderIconStyle = 'android' | 'minimal' | 'filled';
export type FileFormatStyle = 'android' | 'card' | 'minimal';
export type AppIconSize = 'small' | 'medium' | 'large';
export type ArquivosSortMode = 'order' | 'recent' | 'name' | 'study-time';

export const ICON_SCALE_MAP: Record<AppIconSize, number> = {
  small: 0.7,
  medium: 1.0,
  large: 1.2,
};

export interface ArquivosDisplayPrefs {
  globalViewMode: ArquivosViewMode;
  iconSize?: AppIconSize;
  defaultSortMode?: ArquivosSortMode;
  showRecentPdfs?: boolean;
  showSyncLegend?: boolean;
  showStudyDetails?: boolean;
  compactQuickActions?: boolean;
  folderOverrides: Record<
    string,
    {
      displayMode?: ArquivosViewMode;
      iconStyle?: FolderIconStyle;
    }
  >;
  noteOverrides: Record<
    string,
    {
      displayMode?: ArquivosViewMode;
      formatStyle?: FileFormatStyle;
      accentColor?: string;
    }
  >;
}

export interface TempNoteDraft {
  noteId: string;
  note: StudyNote;
  pages: NotePage[];
  savedAtMs: number;
}

export interface PendingSyncRecord {
  noteIds: string[];
  folderIds: string[];
}

export interface PageLayoutStoreMap {
  notes: Record<string, PageLayoutMeta>;
  pages: Record<string, PageLayoutMeta>;
}

interface WorkspaceSnapshot {
  folders: Folder[];
  notes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
  profile?: Partial<UserProfile>;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_AUDIO)) {
        db.createObjectStore(STORE_AUDIO);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineWorkspace(snapshot: WorkspaceSnapshot): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(snapshot, 'local_workspace');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB quota errors gracefully
  }
}

export async function loadOfflineWorkspace(): Promise<WorkspaceSnapshot | null> {
  try {
    const db = await openDatabase();
    return await new Promise<WorkspaceSnapshot | null>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('local_workspace');
      req.onsuccess = () => resolve((req.result as WorkspaceSnapshot) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveDriveLinks(links: Record<string, DriveLinkMeta>): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(links, 'drive_links');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB errors
  }
}

export async function loadDriveLinks(): Promise<Record<string, DriveLinkMeta>> {
  try {
    const db = await openDatabase();
    return await new Promise<Record<string, DriveLinkMeta>>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('drive_links');
      req.onsuccess = () => resolve((req.result as Record<string, DriveLinkMeta>) || {});
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export async function saveOfflineEditais(editais: EditalTrack[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(editais, 'editais_list');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB errors
  }
}

export async function loadOfflineEditais(): Promise<EditalTrack[]> {
  try {
    const db = await openDatabase();
    return await new Promise<EditalTrack[]>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('editais_list');
      req.onsuccess = () => resolve((req.result as EditalTrack[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveOfflineFonts(fonts: CustomFontItem[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(fonts, 'custom_fonts_v1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB errors
  }
}

export async function loadOfflineFonts(): Promise<CustomFontItem[]> {
  try {
    const db = await openDatabase();
    return await new Promise<CustomFontItem[]>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('custom_fonts_v1');
      req.onsuccess = () => resolve((req.result as CustomFontItem[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export function saveSelectedFont(cssFamily: string): void {
  try {
    localStorage.setItem(SELECTED_FONT_KEY, cssFamily);
  } catch {
    // ignore
  }
}

export function loadSelectedFont(): string {
  try {
    return localStorage.getItem(SELECTED_FONT_KEY) || "'DM Sans', sans-serif";
  } catch {
    return "'DM Sans', sans-serif";
  }
}

export function saveLocalPrefs(prefs: Partial<UserProfile>): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

export function loadLocalPrefs(): Partial<UserProfile> | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as Partial<UserProfile>) : null;
  } catch {
    return null;
  }
}

export async function saveAudioRecording(audioId: string, blob: Blob): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).put(blob, audioId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB quota errors gracefully
  }
}

export async function loadAudioRecording(audioId: string): Promise<Blob | null> {
  try {
    const db = await openDatabase();
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readonly');
      const req = tx.objectStore(STORE_AUDIO).get(audioId);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteAudioRecording(audioId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_AUDIO, 'readwrite');
      tx.objectStore(STORE_AUDIO).delete(audioId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore IndexedDB delete errors
  }
}

export function saveOpenTabIds(tabIds: string[]): void {
  try {
    localStorage.setItem(OPEN_TABS_KEY, JSON.stringify(tabIds.slice(0, 20)));
  } catch {
    // ignore
  }
}

export function loadOpenTabIds(): string[] {
  try {
    const raw = localStorage.getItem(OPEN_TABS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export async function saveTempNoteDrafts(drafts: Record<string, TempNoteDraft>): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(drafts, 'temp_note_drafts_v1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore IndexedDB errors
  }
}

export async function loadTempNoteDrafts(): Promise<Record<string, TempNoteDraft>> {
  try {
    const db = await openDatabase();
    return await new Promise<Record<string, TempNoteDraft>>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('temp_note_drafts_v1');
      req.onsuccess = () => resolve((req.result as Record<string, TempNoteDraft>) || {});
      req.onerror = () => reject(req.error);
    });
  } catch {
    return {};
  }
}

export async function savePendingSyncState(record: PendingSyncRecord): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(record, 'pending_sync_v1');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function loadPendingSyncState(): Promise<PendingSyncRecord> {
  try {
    const db = await openDatabase();
    return await new Promise<PendingSyncRecord>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get('pending_sync_v1');
      req.onsuccess = () =>
        resolve((req.result as PendingSyncRecord) || { noteIds: [], folderIds: [] });
      req.onerror = () => reject(req.error);
    });
  } catch {
    return { noteIds: [], folderIds: [] };
  }
}

export function loadRecentPdfIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PDFS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function recordRecentPdfModified(noteId: string): string[] {
  const existing = loadRecentPdfIds().filter((id) => id !== noteId);
  const next = [noteId, ...existing].slice(0, 10);
  try {
    localStorage.setItem(RECENT_PDFS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeRecentPdfId(noteId: string): string[] {
  const next = loadRecentPdfIds().filter((id) => id !== noteId);
  try {
    localStorage.setItem(RECENT_PDFS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadPageLayoutMeta(): PageLayoutStoreMap {
  try {
    const raw = localStorage.getItem(PAGE_LAYOUT_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<PageLayoutStoreMap>) : {};
    return {
      notes: parsed.notes || {},
      pages: parsed.pages || {},
    };
  } catch {
    return { notes: {}, pages: {} };
  }
}

export function savePageLayoutMeta(map: PageLayoutStoreMap): void {
  try {
    localStorage.setItem(PAGE_LAYOUT_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function loadAppIconSize(): AppIconSize {
  try {
    const direct = localStorage.getItem(APP_ICON_SIZE_KEY);
    if (direct === 'small' || direct === 'medium' || direct === 'large') return direct;
    const rawPrefs = localStorage.getItem(ARQUIVOS_PREFS_KEY);
    if (rawPrefs) {
      const parsed = JSON.parse(rawPrefs) as Partial<ArquivosDisplayPrefs>;
      if (
        parsed.iconSize === 'small' ||
        parsed.iconSize === 'medium' ||
        parsed.iconSize === 'large'
      ) {
        return parsed.iconSize;
      }
    }
  } catch {
    // ignore
  }
  return 'medium';
}

export function saveAppIconSize(size: AppIconSize): void {
  try {
    localStorage.setItem(APP_ICON_SIZE_KEY, size);
    const current = loadArquivosDisplayPrefs();
    localStorage.setItem(
      ARQUIVOS_PREFS_KEY,
      JSON.stringify({ ...current, iconSize: size })
    );
  } catch {
    // ignore
  }
}

export function getDefaultArquivosDisplayPrefs(): ArquivosDisplayPrefs {
  return {
    globalViewMode: 'icon-text',
    iconSize: 'medium',
    defaultSortMode: 'order',
    showRecentPdfs: true,
    showSyncLegend: true,
    showStudyDetails: true,
    compactQuickActions: false,
    folderOverrides: {},
    noteOverrides: {},
  };
}

export function loadArquivosDisplayPrefs(): ArquivosDisplayPrefs {
  const defaults = getDefaultArquivosDisplayPrefs();
  try {
    const raw = localStorage.getItem(ARQUIVOS_PREFS_KEY);
    const directSize = localStorage.getItem(APP_ICON_SIZE_KEY);
    const validDirectSize =
      directSize === 'small' || directSize === 'medium' || directSize === 'large'
        ? directSize
        : undefined;
    if (!raw) {
      return {
        ...defaults,
        iconSize: validDirectSize || defaults.iconSize,
      };
    }
    const parsed = JSON.parse(raw) as Partial<ArquivosDisplayPrefs>;
    const mode = parsed.globalViewMode;
    const parsedSize =
      parsed.iconSize === 'small' || parsed.iconSize === 'medium' || parsed.iconSize === 'large'
        ? parsed.iconSize
        : undefined;
    const sort = parsed.defaultSortMode;
    return {
      globalViewMode: mode === 'icon' || mode === 'text' || mode === 'icon-text' ? mode : 'icon-text',
      iconSize: validDirectSize || parsedSize || 'medium',
      defaultSortMode:
        sort === 'order' || sort === 'recent' || sort === 'name' || sort === 'study-time'
          ? sort
          : 'order',
      showRecentPdfs: parsed.showRecentPdfs !== false,
      showSyncLegend: parsed.showSyncLegend !== false,
      showStudyDetails: parsed.showStudyDetails !== false,
      compactQuickActions: Boolean(parsed.compactQuickActions),
      folderOverrides:
        parsed.folderOverrides && typeof parsed.folderOverrides === 'object'
          ? parsed.folderOverrides
          : {},
      noteOverrides:
        parsed.noteOverrides && typeof parsed.noteOverrides === 'object'
          ? parsed.noteOverrides
          : {},
    };
  } catch {
    return defaults;
  }
}

export function saveArquivosDisplayPrefs(prefs: ArquivosDisplayPrefs): void {
  try {
    localStorage.setItem(ARQUIVOS_PREFS_KEY, JSON.stringify(prefs));
    if (
      prefs.iconSize === 'small' ||
      prefs.iconSize === 'medium' ||
      prefs.iconSize === 'large'
    ) {
      localStorage.setItem(APP_ICON_SIZE_KEY, prefs.iconSize);
    }
  } catch {
    // ignore
  }
}

const SIDEBAR_WIDTH_KEY = 'caderno_studio_sidebar_width_v1';
const AUTO_HIDE_PDF_EDITOR_KEY = 'caderno_studio_autohide_pdf_editor_v1';
const QUICK_ADD_TOOLS_KEY = 'caderno_studio_quick_add_tools_v1';

export const DEFAULT_QUICK_ADD_TOOLS: import('../types/study').QuickAddToolId[] = [
  'postit',
  'text-box',
  'free-text',
  'sticker',
  'bookmark',
];

export function loadSidebarWidth(): number {
  try {
    const raw = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (Number.isFinite(raw) && raw >= 220 && raw <= 520) return Math.round(raw);
  } catch {
    // ignore
  }
  return 300;
}

export function saveSidebarWidth(width: number): void {
  try {
    const clamped = Math.max(220, Math.min(520, Math.round(width)));
    localStorage.setItem(SIDEBAR_WIDTH_KEY, String(clamped));
  } catch {
    // ignore
  }
}

export function loadAutoHideEditorOnPdf(): boolean {
  try {
    const raw = localStorage.getItem(AUTO_HIDE_PDF_EDITOR_KEY);
    if (raw === '0' || raw === 'false') return false;
  } catch {
    // ignore
  }
  return true;
}

export function saveAutoHideEditorOnPdf(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_HIDE_PDF_EDITOR_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function loadQuickAddTools(): import('../types/study').QuickAddToolId[] {
  try {
    const raw = localStorage.getItem(QUICK_ADD_TOOLS_KEY);
    if (!raw) return [...DEFAULT_QUICK_ADD_TOOLS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 5) as import('../types/study').QuickAddToolId[];
    }
  } catch {
    // ignore
  }
  return [...DEFAULT_QUICK_ADD_TOOLS];
}

export function saveQuickAddTools(tools: import('../types/study').QuickAddToolId[]): void {
  try {
    localStorage.setItem(QUICK_ADD_TOOLS_KEY, JSON.stringify(tools.slice(0, 5)));
  } catch {
    // ignore
  }
}

export async function exportAudioRecordingsMap(
  audioIds: string[]
): Promise<Record<string, { mimeType: string; dataUrl: string }>> {
  const result: Record<string, { mimeType: string; dataUrl: string }> = {};
  for (const audioId of audioIds) {
    if (!audioId) continue;
    const blob = await loadAudioRecording(audioId);
    if (!blob) continue;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      if (dataUrl) {
        result[audioId] = { mimeType: blob.type || 'audio/webm', dataUrl };
      }
    } catch {
      // skip failing blob
    }
  }
  return result;
}

export async function restoreAudioRecordingsMap(
  map: Record<string, { mimeType: string; dataUrl: string }> | undefined
): Promise<void> {
  if (!map || typeof map !== 'object') return;
  for (const [audioId, entry] of Object.entries(map)) {
    if (!entry?.dataUrl) continue;
    try {
      const res = await fetch(entry.dataUrl);
      const blob = await res.blob();
      await saveAudioRecording(audioId, blob);
    } catch {
      // skip failing blob
    }
  }
}

