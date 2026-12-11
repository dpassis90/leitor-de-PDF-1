import type {
  EditalTrack,
  Folder,
  NotePage,
  PageLayoutMeta,
  StudyNote,
  UserProfile,
} from '../types/study';
import {
  exportAudioRecordingsMap,
  loadArquivosDisplayPrefs,
  loadPageLayoutMeta,
  restoreAudioRecordingsMap,
  saveArquivosDisplayPrefs,
  savePageLayoutMeta,
  type ArquivosDisplayPrefs,
} from './offlineStorage';
import {
  loadAllEditalMeta,
  loadStudySchedule,
  loadStudySessions,
  saveAllEditalMeta,
  saveStudySchedule,
  saveStudySessions,
  type StudyScheduleItem,
  type StudySessionLog,
} from './studyPlannerStore';

export interface CadernoBackupManifest {
  app: 'Caderno Studio';
  formatVersion: 1;
  scope: 'full' | 'folder';
  folderName?: string;
  exportedAtMs: number;
  folders: Folder[];
  notes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
  editais: EditalTrack[];
  audioRecordings: Record<string, { mimeType: string; dataUrl: string }>;
  scheduleItems?: StudyScheduleItem[];
  sessionLogs?: StudySessionLog[];
  editalMetaMap?: Record<string, unknown>;
  pageLayoutMeta?: {
    notes: Record<string, PageLayoutMeta>;
    pages: Record<string, PageLayoutMeta>;
  };
  arquivosPrefs?: ArquivosDisplayPrefs;
  prefs?: Partial<UserProfile>;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16LE(view: DataView, offset: number, val: number) {
  view.setUint16(offset, val & 0xffff, true);
}

function writeU32LE(view: DataView, offset: number, val: number) {
  view.setUint32(offset, val >>> 0, true);
}

export interface ZipInputEntry {
  name: string;
  data: Uint8Array;
}

/**
 * Creates a standard uncompressed (STORE) PKZIP archive in pure TypeScript.
 * Works 100% offline with zero external dependencies and opens in Windows/macOS/Android.
 */
export function buildZipArchive(entries: ZipInputEntry[]): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    // Local file header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    writeU32LE(lv, 0, 0x04034b50);
    writeU16LE(lv, 4, 20); // version needed
    writeU16LE(lv, 6, 0x0800); // UTF-8 filename flag
    writeU16LE(lv, 8, 0); // STORE (uncompressed)
    writeU16LE(lv, 10, 0);
    writeU16LE(lv, 12, 0);
    writeU32LE(lv, 14, crc);
    writeU32LE(lv, 18, data.length);
    writeU32LE(lv, 22, data.length);
    writeU16LE(lv, 26, nameBytes.length);
    writeU16LE(lv, 28, 0);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    // Central directory header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    writeU32LE(cv, 0, 0x02014b50);
    writeU16LE(cv, 4, 20);
    writeU16LE(cv, 6, 20);
    writeU16LE(cv, 8, 0x0800); // UTF-8
    writeU16LE(cv, 10, 0); // STORE
    writeU16LE(cv, 12, 0);
    writeU16LE(cv, 14, 0);
    writeU32LE(cv, 16, crc);
    writeU32LE(cv, 20, data.length);
    writeU32LE(cv, 24, data.length);
    writeU16LE(cv, 28, nameBytes.length);
    writeU16LE(cv, 30, 0);
    writeU16LE(cv, 32, 0);
    writeU16LE(cv, 34, 0);
    writeU16LE(cv, 36, 0);
    writeU32LE(cv, 38, 0);
    writeU32LE(cv, 42, offset);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralParts.reduce((acc, p) => acc + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  writeU32LE(ev, 0, 0x06054b50);
  writeU16LE(ev, 4, 0);
  writeU16LE(ev, 6, 0);
  writeU16LE(ev, 8, entries.length);
  writeU16LE(ev, 10, entries.length);
  writeU32LE(ev, 12, centralSize);
  writeU32LE(ev, 16, offset);
  writeU16LE(ev, 20, 0);

  const blobParts: BlobPart[] = [...localParts, ...centralParts, eocd].map(
    (u8) => u8.slice().buffer
  );
  return new Blob(blobParts, {
    type: 'application/zip',
  });
}

/**
 * Extracts entries from a STORE (.zip) archive created by buildZipArchive or compatible tools.
 */
export async function parseZipArchiveEntries(
  buffer: ArrayBuffer
): Promise<Array<{ name: string; bytes: Uint8Array }>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const dec = new TextDecoder('utf-8');
  const results: Array<{ name: string; bytes: Uint8Array }> = [];

  // Find End of Central Directory (EOCD) scanning backwards
  let eocdOffset = -1;
  for (let i = Math.max(0, bytes.length - 65560); i <= bytes.length - 22; i++) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      eocdOffset = i;
    }
  }

  if (eocdOffset >= 0) {
    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let cdOffset = view.getUint32(eocdOffset + 16, true);
    for (let idx = 0; idx < totalEntries && cdOffset + 46 <= bytes.length; idx++) {
      const sig = view.getUint32(cdOffset, true);
      if (sig !== 0x02014b50) break;
      const compMethod = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);
      const name = dec.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));

      if (localHeaderOffset + 30 <= bytes.length) {
        const lNameLen = view.getUint16(localHeaderOffset + 26, true);
        const lExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lNameLen + lExtraLen;
        const rawSlice = bytes.subarray(dataStart, dataStart + compSize);
        if (compMethod === 0) {
          results.push({ name, bytes: rawSlice });
        } else if (compMethod === 8 && typeof DecompressionStream !== 'undefined') {
          try {
            const ds = new DecompressionStream('deflate-raw');
            const outBuf = await new Response(
              new Blob([rawSlice.slice().buffer]).stream().pipeThrough(ds)
            ).arrayBuffer();
            results.push({ name, bytes: new Uint8Array(outBuf) });
          } catch {
            // Skip unreadable compressed entry
          }
        }
      }
      cdOffset += 46 + nameLen + extraLen + commentLen;
    }
  }
  return results;
}

function collectFolderSubtreeIds(rootId: string, allFolders: Folder[]): Set<string> {
  const result = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of allFolders) {
      if (f.parentId && result.has(f.parentId) && !result.has(f.id)) {
        result.add(f.id);
        changed = true;
      }
    }
  }
  return result;
}

function safeFileNamePart(raw: string): string {
  return (raw || 'Sem_Nome').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').slice(0, 60);
}

export async function createWorkspaceBackupZip(params: {
  folders: Folder[];
  notes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
  editais: EditalTrack[];
  prefs: Partial<UserProfile>;
  scopeFolderId?: string;
}): Promise<{
  blob: Blob;
  fileName: string;
  stats: { folders: number; notes: number; pages: number; audioCount: number };
}> {
  const { folders, notes, pagesByNote, editais, prefs, scopeFolderId } = params;

  let targetFolders = folders;
  let targetNotes = notes;
  let scopeFolderName: string | undefined;

  if (scopeFolderId) {
    const allowedIds = collectFolderSubtreeIds(scopeFolderId, folders);
    const rootFolder = folders.find((f) => f.id === scopeFolderId);
    scopeFolderName = rootFolder?.name || 'Pasta';
    targetFolders = folders
      .filter((f) => allowedIds.has(f.id))
      .map((f) => (f.id === scopeFolderId ? { ...f, parentId: '' } : f));
    targetNotes = notes.filter((n) => allowedIds.has(n.folderId));
  }

  const targetPagesByNote: Record<string, NotePage[]> = {};
  const audioIds: string[] = [];
  let pageCountTotal = 0;

  for (const n of targetNotes) {
    const pgList = pagesByNote[n.id] || [];
    targetPagesByNote[n.id] = pgList;
    pageCountTotal += pgList.length;
    for (const pg of pgList) {
      for (const tb of pg.textBoxes || []) {
        if (tb.kind === 'audio' && tb.audioId) {
          audioIds.push(tb.audioId);
        }
      }
    }
  }

  const audioRecordings = await exportAudioRecordingsMap(Array.from(new Set(audioIds)));

  const manifest: CadernoBackupManifest = {
    app: 'Caderno Studio',
    formatVersion: 1,
    scope: scopeFolderId ? 'folder' : 'full',
    folderName: scopeFolderName,
    exportedAtMs: Date.now(),
    folders: targetFolders,
    notes: targetNotes,
    pagesByNote: targetPagesByNote,
    editais: scopeFolderId ? [] : editais,
    audioRecordings,
    scheduleItems: scopeFolderId ? undefined : loadStudySchedule(),
    sessionLogs: scopeFolderId ? undefined : loadStudySessions(),
    editalMetaMap: scopeFolderId ? undefined : loadAllEditalMeta(),
    pageLayoutMeta: loadPageLayoutMeta(),
    arquivosPrefs: loadArquivosDisplayPrefs(),
    prefs: scopeFolderId ? undefined : prefs,
  };

  const enc = new TextEncoder();
  const entries: ZipInputEntry[] = [
    {
      name: 'backup.json',
      data: enc.encode(JSON.stringify(manifest)),
    },
    {
      name: 'LEIA-ME.txt',
      data: enc.encode(
        [
          'Caderno Studio — Arquivo de Backup',
          `Data: ${new Date().toLocaleString('pt-BR')}`,
          `Escopo: ${scopeFolderId ? `Pasta "${scopeFolderName}"` : 'Backup Completo do Aplicativo'}`,
          `Pastas: ${targetFolders.length}`,
          `Arquivos / PDFs / Cadernos: ${targetNotes.length}`,
          `Paginas totais: ${pageCountTotal}`,
          `Audios: ${Object.keys(audioRecordings).length}`,
          '',
          'Para restaurar, use "Restaurar Backup (.zip / .json)" na Pagina Principal ou Barra Lateral do Caderno Studio.',
        ].join('\n')
      ),
    },
  ];

  // Also include organized readable folder/note text snapshots inside folders/
  const folderMap = new Map(targetFolders.map((f) => [f.id, f.name]));
  for (const n of targetNotes) {
    const dirName = n.folderId ? safeFileNamePart(folderMap.get(n.folderId) || 'Pasta') : 'Arquivos_Soltos';
    const noteSummary = `${n.title}\nTipo: ${n.docType}\nPaginas: ${n.pageCount}\n\n${n.plainText || ''}`;
    entries.push({
      name: `conteudo_legivel/${dirName}/${safeFileNamePart(n.title)}_${n.id.slice(-4)}.txt`,
      data: enc.encode(noteSummary),
    });
  }

  const blob = buildZipArchive(entries);
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = scopeFolderId
    ? `Backup-Pasta-${safeFileNamePart(scopeFolderName || 'Pasta')}-${dateTag}.zip`
    : `Backup-Caderno-Studio-${dateTag}.zip`;

  return {
    blob,
    fileName,
    stats: {
      folders: targetFolders.length,
      notes: targetNotes.length,
      pages: pageCountTotal,
      audioCount: Object.keys(audioRecordings).length,
    },
  };
}

export async function parseBackupFile(file: File): Promise<CadernoBackupManifest> {
  const lower = file.name.toLowerCase();
  let manifestRaw = '';

  if (lower.endsWith('.zip')) {
    const buf = await file.arrayBuffer();
    const entries = await parseZipArchiveEntries(buf);
    const jsonEntry =
      entries.find((e) => e.name === 'backup.json') ||
      entries.find((e) => e.name.toLowerCase().endsWith('.json'));
    if (!jsonEntry) {
      throw new Error('Arquivo .zip inválido: backup.json não encontrado.');
    }
    manifestRaw = new TextDecoder('utf-8').decode(jsonEntry.bytes);
  } else {
    manifestRaw = await file.text();
  }

  const parsed = JSON.parse(manifestRaw) as Partial<CadernoBackupManifest>;
  if (!parsed || !Array.isArray(parsed.notes) || !Array.isArray(parsed.folders)) {
    throw new Error('Estrutura de backup não reconhecida.');
  }

  return {
    app: 'Caderno Studio',
    formatVersion: 1,
    scope: parsed.scope === 'folder' ? 'folder' : 'full',
    folderName: parsed.folderName,
    exportedAtMs: parsed.exportedAtMs || Date.now(),
    folders: parsed.folders,
    notes: parsed.notes,
    pagesByNote: parsed.pagesByNote || {},
    editais: Array.isArray(parsed.editais) ? parsed.editais : [],
    audioRecordings: parsed.audioRecordings || {},
    scheduleItems: Array.isArray(parsed.scheduleItems) ? parsed.scheduleItems : undefined,
    sessionLogs: Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs : undefined,
    editalMetaMap: parsed.editalMetaMap,
    pageLayoutMeta: parsed.pageLayoutMeta,
    arquivosPrefs: parsed.arquivosPrefs,
    prefs: parsed.prefs,
  };
}

export async function applyAuxBackupMetadata(manifest: CadernoBackupManifest): Promise<void> {
  if (manifest.audioRecordings) {
    await restoreAudioRecordingsMap(manifest.audioRecordings);
  }
  if (manifest.scope === 'full') {
    if (manifest.scheduleItems) saveStudySchedule(manifest.scheduleItems);
    if (manifest.sessionLogs) saveStudySessions(manifest.sessionLogs);
    if (manifest.editalMetaMap) {
      saveAllEditalMeta(manifest.editalMetaMap as ReturnType<typeof loadAllEditalMeta>);
    }
  }
  if (manifest.pageLayoutMeta) {
    const cur = loadPageLayoutMeta();
    savePageLayoutMeta({
      notes: { ...cur.notes, ...(manifest.pageLayoutMeta.notes || {}) },
      pages: { ...cur.pages, ...(manifest.pageLayoutMeta.pages || {}) },
    });
  }
  if (manifest.arquivosPrefs) {
    const cur = loadArquivosDisplayPrefs();
    saveArquivosDisplayPrefs({
      globalViewMode: manifest.arquivosPrefs.globalViewMode || cur.globalViewMode,
      folderOverrides: { ...cur.folderOverrides, ...(manifest.arquivosPrefs.folderOverrides || {}) },
      noteOverrides: { ...cur.noteOverrides, ...(manifest.arquivosPrefs.noteOverrides || {}) },
    });
  }
}
