import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudUpload,
  ExternalLink,
  FileImage,
  FilePlus,
  FileText,
  HardDrive,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import {
  createDriveFile,
  downloadDriveFile,
  listDriveFiles,
  overwriteDriveFile,
} from '../lib/googleDrive';
import { exportNoteToPdf, exportSinglePageImageAsBlob } from '../lib/pdfExporter';
import { processImageFile, processPdfFile } from '../lib/pdfProcessor';
import type {
  DocType,
  DriveFileItem,
  DriveLinkMeta,
  NotePage,
  PaperStyle,
  StudyNote,
} from '../types/study';

interface SharedNotesTabProps {
  user: User | null;
  authError: string | null;
  driveAccessToken: string | null;
  notes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
  driveLinks: Record<string, DriveLinkMeta>;
  onConnectDrive: () => Promise<string | null>;
  onLogout: () => Promise<void>;
  onCreateNoteFromImport: (options: {
    title: string;
    folderId?: string;
    docType?: DocType;
    paperStyle?: PaperStyle;
    richHtml?: string;
    plainText?: string;
    pdfFileName?: string;
    pages?: Array<{ pageNumber: number; extractedText: string; backgroundImage: string }>;
    tags?: string[];
  }) => Promise<StudyNote>;
  onSetDriveLink: (noteId: string, meta: DriveLinkMeta) => void;
  onUpdateDriveSyncTime: (noteId: string, modifiedTime?: string) => void;
  onOpenNoteInEditor: (noteId: string) => void;
  onTriggerLocalUpload: () => void;
}

type DriveFilterTab = 'shared' | 'mine' | 'offline';

function formatBytes(raw?: string): string {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const SharedNotesTab: React.FC<SharedNotesTabProps> = ({
  user,
  authError,
  driveAccessToken,
  notes,
  pagesByNote,
  driveLinks,
  onConnectDrive,
  onLogout,
  onCreateNoteFromImport,
  onSetDriveLink,
  onUpdateDriveSyncTime,
  onOpenNoteInEditor,
  onTriggerLocalUpload,
}) => {
  const [filterTab, setFilterTab] = useState<DriveFilterTab>('shared');
  const [searchQuery, setSearchQuery] = useState('');
  const [files, setFiles] = useState<DriveFileItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const [syncingNoteId, setSyncingNoteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Explicit overwrite confirmation modal state
  const [confirmOverwriteNote, setConfirmOverwriteNote] = useState<{
    note: StudyNote;
    link: DriveLinkMeta;
  } | null>(null);
  const [readonlyFallbackNote, setReadonlyFallbackNote] = useState<{
    note: StudyNote;
    link: DriveLinkMeta;
  } | null>(null);

  const loadFiles = useCallback(async () => {
    if (!driveAccessToken || filterTab === 'offline') return;
    setLoadingList(true);
    setErrorMsg(null);
    try {
      const list = await listDriveFiles({
        accessToken: driveAccessToken,
        filter: filterTab,
        searchQuery,
      });
      setFiles(list);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar arquivos do Google Drive.');
    } finally {
      setLoadingList(false);
    }
  }, [driveAccessToken, filterTab, searchQuery]);

  useEffect(() => {
    if (driveAccessToken && filterTab !== 'offline') {
      loadFiles();
    }
  }, [driveAccessToken, filterTab, loadFiles]);

  const linkedNotes = useMemo(
    () =>
      notes
        .filter((n) => Boolean(driveLinks[n.id]))
        .map((n) => ({ note: n, link: driveLinks[n.id] })),
    [notes, driveLinks]
  );

  const offlineNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (!q) return true;
      return n.title.toLowerCase().includes(q) || n.plainText.toLowerCase().includes(q);
    });
  }, [notes, searchQuery]);

  const noteByDriveFileId = useMemo(() => {
    const map = new Map<string, StudyNote>();
    for (const n of notes) {
      const link = driveLinks[n.id];
      if (link) map.set(link.fileId, n);
    }
    return map;
  }, [notes, driveLinks]);

  const handleOpenDriveFile = async (file: DriveFileItem) => {
    const existing = noteByDriveFileId.get(file.id);
    if (existing) {
      onOpenNoteInEditor(existing.id);
      return;
    }

    if (!driveAccessToken) {
      setErrorMsg('Conecte sua conta Google Drive primeiro.');
      return;
    }

    setOpeningFileId(file.id);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const downloaded = await downloadDriveFile(driveAccessToken, file);
      let created: StudyNote;

      if (downloaded.kind === 'pdf' && downloaded.blob) {
        const pdfFile = new File([downloaded.blob], downloaded.fileName, {
          type: 'application/pdf',
        });
        const result = await processPdfFile(pdfFile, 25);
        created = await onCreateNoteFromImport({
          title: file.name.replace(/\.pdf$/i, ''),
          docType: 'pdf',
          paperStyle: 'blank',
          richHtml: `<p><strong>Google Drive:</strong> ${file.name} (${result.pages.length} páginas). Edite e clique em &ldquo;Salvar na Origem&rdquo; na aba Notas Compartilhadas para sincronizar.</p>`,
          plainText: result.combinedText,
          pdfFileName: file.name,
          pages: result.pages,
          tags: [file.shared ? 'Compartilhado' : 'GoogleDrive', 'PDF'],
        });
      } else if (downloaded.kind === 'image' && downloaded.blob) {
        const imgFile = new File([downloaded.blob], downloaded.fileName, {
          type: downloaded.mimeType,
        });
        const processed = await processImageFile(imgFile);
        created = await onCreateNoteFromImport({
          title: file.name.replace(/\.[^.]+$/, ''),
          docType: 'image',
          paperStyle: 'blank',
          richHtml: `<p>Imagem sincronizada do Google Drive: <strong>${file.name}</strong>.</p>`,
          plainText: file.name,
          pages: [
            {
              pageNumber: 1,
              extractedText: file.name,
              backgroundImage: processed.dataUrl,
            },
          ],
          tags: [file.shared ? 'Compartilhado' : 'GoogleDrive', 'Imagem'],
        });
      } else {
        const rawText = downloaded.textContent || '';
        const isHtml = downloaded.kind === 'html';
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = isHtml ? rawText : `<p>${rawText.replace(/\n/g, '</p><p>')}</p>`;
        const cleanPlain = tempDiv.innerText || rawText;
        created = await onCreateNoteFromImport({
          title: file.name.replace(/\.[^.]+$/, ''),
          docType: 'note',
          paperStyle: 'lined',
          richHtml: tempDiv.innerHTML,
          plainText: cleanPlain,
          pages: [{ pageNumber: 1, extractedText: cleanPlain, backgroundImage: '' }],
          tags: [file.shared ? 'Compartilhado' : 'GoogleDrive'],
        });
      }

      onSetDriveLink(created.id, {
        fileId: file.id,
        fileName: file.name,
        mimeType: file.mimeType,
        shared: file.shared,
        webViewLink: file.webViewLink,
        modifiedTime: file.modifiedTime,
        lastSyncedMs: Date.now(),
      });

      onOpenNoteInEditor(created.id);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Falha ao abrir "${file.name}" do Google Drive.`
      );
    } finally {
      setOpeningFileId(null);
    }
  };

  const buildUploadPayload = async (
    note: StudyNote,
    link: DriveLinkMeta
  ): Promise<{ body: Blob | string; contentType: string; fallbackName: string }> => {
    const pages = pagesByNote[note.id] || [];
    const mime = link.mimeType || '';

    if (note.docType === 'image' && mime.startsWith('image/') && pages[0]) {
      const imgBlob = await exportSinglePageImageAsBlob(pages[0], note.paperStyle);
      return {
        body: imgBlob,
        contentType: 'image/jpeg',
        fallbackName: link.fileName,
      };
    }

    if (
      note.docType === 'pdf' ||
      mime === 'application/pdf' ||
      mime === 'application/vnd.google-apps.presentation' ||
      mime === 'application/vnd.google-apps.spreadsheet'
    ) {
      const pdfRes = await exportNoteToPdf(note, pages);
      return {
        body: pdfRes.blob,
        contentType: 'application/pdf',
        fallbackName: pdfRes.fileName,
      };
    }

    if (mime === 'application/vnd.google-apps.document' || mime === 'text/html') {
      return {
        body: `<!doctype html><html><meta charset="utf-8"><body>${note.richHtml || ''}</body></html>`,
        contentType: 'text/html',
        fallbackName: link.fileName,
      };
    }

    return {
      body: note.plainText || '',
      contentType: 'text/plain; charset=utf-8',
      fallbackName: link.fileName,
    };
  };

  const handleExecuteOverwrite = async () => {
    if (!confirmOverwriteNote) return;
    const { note, link } = confirmOverwriteNote;
    setSyncingNoteId(note.id);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const token = driveAccessToken || (await onConnectDrive());
      if (!token) {
        setErrorMsg('Conecte sua conta Google Drive para salvar as alterações.');
        return;
      }
      const payload = await buildUploadPayload(note, link);
      const updated = await overwriteDriveFile({
        accessToken: token,
        fileId: link.fileId,
        body: payload.body,
        contentType: payload.contentType,
      });
      onUpdateDriveSyncTime(note.id, updated.modifiedTime);
      setConfirmOverwriteNote(null);
      setStatusMsg(`Arquivo "${link.fileName}" atualizado diretamente na origem (Google Drive).`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar no Google Drive.';
      setConfirmOverwriteNote(null);
      if (msg.includes('Sem permissão de escrita')) {
        setReadonlyFallbackNote({ note, link });
      }
      setErrorMsg(msg);
    } finally {
      setSyncingNoteId(null);
    }
  };

  const handleSaveCopyToDrive = async (note: StudyNote, link: DriveLinkMeta) => {
    setSyncingNoteId(note.id);
    setErrorMsg(null);
    try {
      const token = driveAccessToken || (await onConnectDrive());
      if (!token) return;
      const pages = pagesByNote[note.id] || [];
      const pdfRes = await exportNoteToPdf(note, pages);
      const created = await createDriveFile({
        accessToken: token,
        name: pdfRes.fileName,
        blob: pdfRes.blob,
        mimeType: 'application/pdf',
      });
      onSetDriveLink(note.id, {
        fileId: created.id,
        fileName: created.name,
        mimeType: 'application/pdf',
        shared: false,
        webViewLink: created.webViewLink,
        lastSyncedMs: Date.now(),
      });
      setReadonlyFallbackNote(null);
      setStatusMsg(`Cópia salva no seu Google Drive: "${created.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao criar cópia no Drive.');
    } finally {
      setSyncingNoteId(null);
    }
  };

  return (
    <div className="study-scroll flex-1 overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Account & Google Drive Profile Header */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-[var(--accent-primary)]" />
                <h1 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Notas Compartilhadas &amp; Google Drive
                </h1>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Acesse arquivos compartilhados e da sua conta Google Drive, edite com caneta S-Pen e salve sobrescrevendo na origem ou trabalhe com arquivos offline do aparelho.
              </p>
            </div>

            {user && driveAccessToken ? (
              <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
                {user.photoURL && (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Perfil Google'}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {user.displayName || 'Conta Google'}
                  </p>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">{user.email}</p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sair da conta Google"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              /* Official Google Sign-In button pattern */
              <button
                type="button"
                onClick={onConnectDrive}
                className="gsi-material-button inline-flex items-center gap-3 rounded-lg border border-[#747775] bg-white px-4 py-2 text-sm font-medium text-[#1f1f1f] shadow-xs hover:bg-[#f8f9fa] transition-colors whitespace-nowrap"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>
                  {user
                    ? 'Conectar Sessão Google Drive'
                    : 'Entrar com Google Drive'}
                </span>
              </button>
            )}
          </div>

          {authError && (
            <p className="mt-3 text-xs font-medium text-red-600">{authError}</p>
          )}
        </section>

        {/* Feedback Banners */}
        {statusMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            <span>{errorMsg}</span>
            {readonlyFallbackNote && (
              <button
                type="button"
                onClick={() =>
                  handleSaveCopyToDrive(readonlyFallbackNote.note, readonlyFallbackNote.link)
                }
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              >
                Salvar Cópia no Meu Drive
              </button>
            )}
          </div>
        )}

        {/* Linked Drive Documents Ready to Sync Back to Origin */}
        {linkedNotes.length > 0 && (
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Arquivos Vinculados ao Google Drive ({linkedNotes.length})
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)]">
                Clique em salvar na origem após editar no caderno
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {linkedNotes.map(({ note, link }) => (
                <div
                  key={note.id}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {note.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">
                        Origem: {link.fileName} {link.shared ? '· Compartilhado' : '· Meu Drive'}
                      </p>
                      {link.lastSyncedMs && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          Última sincronização:{' '}
                          {new Date(link.lastSyncedMs).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                    {link.webViewLink && (
                      <a
                        href={link.webViewLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Abrir no Google Drive"
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--accent-primary)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenNoteInEditor(note.id)}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                    >
                      Editar no Caderno
                    </button>
                    <button
                      type="button"
                      disabled={syncingNoteId === note.id}
                      onClick={() => setConfirmOverwriteNote({ note, link })}
                      className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
                    >
                      {syncingNoteId === note.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CloudUpload className="h-3.5 w-3.5" />
                      )}
                      Salvar na Origem (Drive)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filter Tabs + Search Bar */}
        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
              <button
                type="button"
                onClick={() => setFilterTab('shared')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterTab === 'shared'
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Compartilhados comigo
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('mine')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterTab === 'mine'
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Cloud className="h-3.5 w-3.5" />
                Meus Arquivos (Drive)
              </button>
              <button
                type="button"
                onClick={() => setFilterTab('offline')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filterTab === 'offline'
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <HardDrive className="h-3.5 w-3.5" />
                Offline / Aparelho
              </button>
            </div>

            <div className="flex flex-1 min-w-[200px] max-w-sm items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && filterTab !== 'offline') loadFiles();
                  }}
                  placeholder="Buscar arquivo..."
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {filterTab !== 'offline' ? (
                <button
                  type="button"
                  disabled={!driveAccessToken || loadingList}
                  onClick={loadFiles}
                  title="Atualizar lista do Google Drive"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onTriggerLocalUpload}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <FilePlus className="h-3.5 w-3.5" />
                  Adicionar do Aparelho
                </button>
              )}
            </div>
          </div>

          {/* Content Area */}
          {filterTab === 'offline' ? (
            <div className="space-y-2">
              {offlineNotes.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  Nenhum arquivo offline encontrado. Clique em &ldquo;Adicionar do Aparelho&rdquo; para importar um PDF ou nota.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)]">
                  {offlineNotes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--bg-canvas)]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {n.docType.toUpperCase()} · {n.pageCount} pág.
                            {driveLinks[n.id] ? ' · Vinculado ao Drive' : ' · Salvo localmente'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenNoteInEditor(n.id)}
                        className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap"
                      >
                        Abrir
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : !driveAccessToken ? (
            <div className="rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-8 text-center space-y-3">
              <Cloud className="mx-auto h-8 w-8 text-[var(--accent-primary)] opacity-80" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Conecte seu Google Drive para listar arquivos compartilhados
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Você também pode alternar para a aba &ldquo;Offline / Aparelho&rdquo; acima para usar arquivos locais sem internet.
                </p>
              </div>
              <button
                type="button"
                onClick={onConnectDrive}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                Entrar com Google Drive
              </button>
            </div>
          ) : loadingList ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
              Carregando arquivos do Google Drive...
            </div>
          ) : files.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              Nenhum arquivo encontrado nesta visualização do Google Drive.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)]">
              {files.map((file) => {
                const alreadyLinked = noteByDriveFileId.get(file.id);
                const isImg = file.mimeType.startsWith('image/');
                const ownerLabel =
                  file.owners?.[0]?.displayName || file.owners?.[0]?.emailAddress || '';

                return (
                  <div
                    key={file.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-3 hover:bg-[var(--bg-canvas)]"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {isImg ? (
                        <FileImage className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {file.name}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {ownerLabel ? `${ownerLabel} · ` : ''}
                          {formatDate(file.modifiedTime)}
                          {file.size ? ` · ${formatBytes(file.size)}` : ''}
                          {alreadyLinked ? ' · Já aberto no aplicativo' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={openingFileId === file.id}
                        onClick={() => handleOpenDriveFile(file)}
                        className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
                      >
                        {openingFileId === file.id ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Abrindo...
                          </>
                        ) : alreadyLinked ? (
                          'Abrir no Caderno'
                        ) : (
                          'Importar e Editar'
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Explicit Confirmation Dialog before overwriting origin Google Drive file */}
      {confirmOverwriteNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Sobrescrever arquivo no Google Drive?
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Esta ação substituirá o conteúdo de{' '}
                  <strong className="text-[var(--text-primary)]">
                    {confirmOverwriteNote.link.fileName}
                  </strong>{' '}
                  na origem no Google Drive com as edições feitas no Caderno Studio.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={syncingNoteId === confirmOverwriteNote.note.id}
                onClick={() => setConfirmOverwriteNote(null)}
                className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={syncingNoteId === confirmOverwriteNote.note.id}
                onClick={handleExecuteOverwrite}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
              >
                {syncingNoteId === confirmOverwriteNote.note.id ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  'Confirmar e Sobrescrever'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
