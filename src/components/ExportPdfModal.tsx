import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  FileText,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import { createDriveFile, overwriteDriveFile } from '../lib/googleDrive';
import { exportNoteToPdf, triggerBlobDownload } from '../lib/pdfExporter';
import type { DriveLinkMeta, NotePage, StudyNote } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface ExportPdfModalProps {
  open: boolean;
  minimized?: boolean;
  note: StudyNote | undefined;
  pages: NotePage[];
  driveAccessToken: string | null;
  driveLink?: DriveLinkMeta;
  onConnectDrive: () => Promise<string | null>;
  onDriveSyncSuccess: (noteId: string, modifiedTime?: string) => void;
  onSetDriveLink: (noteId: string, meta: DriveLinkMeta) => void;
  onMinimize?: () => void;
  onClose: () => void;
}

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({
  open,
  minimized = false,
  note,
  pages,
  driveAccessToken,
  driveLink,
  onConnectDrive,
  onDriveSyncSuccess,
  onSetDriveLink,
  onMinimize,
  onClose,
}) => {
  const [generating, setGenerating] = useState(false);
  const [exported, setExported] = useState<{ blob: Blob; file: File; fileName: string } | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingDrive, setUploadingDrive] = useState(false);
  const [confirmOverwriteDrive, setConfirmOverwriteDrive] = useState(false);

  useEffect(() => {
    if (!open || !note) {
      setExported(null);
      setStatusMsg(null);
      setErrorMsg(null);
      setConfirmOverwriteDrive(false);
      return;
    }

    let cancelled = false;
    setGenerating(true);
    setErrorMsg(null);
    exportNoteToPdf(note, pages)
      .then((res) => {
        if (!cancelled) setExported(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Erro ao gerar PDF.');
        }
      })
      .finally(() => {
        if (!cancelled) setGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, note, pages]);

  if (!open || !note) return null;

  const handleSaveToDevice = () => {
    if (!exported) return;
    triggerBlobDownload(exported.blob, exported.fileName);
    setStatusMsg(`PDF "${exported.fileName}" salvo na pasta de downloads do aparelho.`);
  };

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    exported !== null &&
    navigator.canShare({ files: [exported.file] });

  const handleNativeShare = async () => {
    if (!exported) return;
    setErrorMsg(null);
    if (canShareFiles) {
      try {
        await navigator.share({
          files: [exported.file],
          title: note.title,
          text: `Material de estudo: ${note.title}`,
        });
        setStatusMsg('Arquivo compartilhado com o aplicativo selecionado.');
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    // Fallback when desktop browser lacks Web Share File support: download file locally
    triggerBlobDownload(exported.blob, exported.fileName);
    setStatusMsg(
      `PDF "${exported.fileName}" baixado! Agora toque em "Abrir WhatsApp" abaixo para anexá-lo na conversa.`
    );
  };

  const handleOverwriteOriginalDrive = async () => {
    if (!exported || !driveLink) return;
    setUploadingDrive(true);
    setErrorMsg(null);
    try {
      const token = driveAccessToken || (await onConnectDrive());
      if (!token) {
        setErrorMsg('Conecte sua conta Google Drive para salvar na origem.');
        return;
      }
      const res = await overwriteDriveFile({
        accessToken: token,
        fileId: driveLink.fileId,
        body: exported.blob,
        contentType: 'application/pdf',
      });
      onDriveSyncSuccess(note.id, res.modifiedTime);
      setConfirmOverwriteDrive(false);
      setStatusMsg(`Arquivo "${driveLink.fileName}" sobrescrito na origem (Google Drive)!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao sobrescrever no Google Drive.');
    } finally {
      setUploadingDrive(false);
    }
  };

  const handleSaveNewCopyDrive = async () => {
    if (!exported) return;
    setUploadingDrive(true);
    setErrorMsg(null);
    try {
      const token = driveAccessToken || (await onConnectDrive());
      if (!token) {
        setErrorMsg('Conecte sua conta Google Drive para enviar o PDF.');
        return;
      }
      const created = await createDriveFile({
        accessToken: token,
        name: exported.fileName,
        blob: exported.blob,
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
      setStatusMsg(`PDF salvo no seu Google Drive como "${created.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar para o Google Drive.');
    } finally {
      setUploadingDrive(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `Olá! Estou enviando o PDF "${exported?.fileName || note.title}" criado no Caderno Studio.`
  );
  const sizeKb = exported ? Math.max(1, Math.round(exported.blob.size / 1024)) : 0;

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs'}>
      <div className="w-full max-w-lg max-h-[90vh] overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Exportar &amp; Compartilhar PDF
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Salve no aparelho ou envie via WhatsApp e outros aplicativos
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar exportação de PDF"
            closeLabel="Fechar exportação de PDF"
          />
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)] truncate">
                {exported?.fileName || `${note.title}.pdf`}
              </span>
              {generating ? (
                <span className="flex items-center gap-1.5 text-[var(--accent-primary)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Gerando PDF...
                </span>
              ) : exported ? (
                <span className="font-mono-nums text-[var(--text-secondary)]">
                  {pages.length} pág. · {sizeKb} KB
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Inclui anotações de texto, marcações, desenhos da S-Pen e imagens editadas.
            </p>
          </div>

          {statusMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Save & Share Actions */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={generating || !exported}
              onClick={handleSaveToDevice}
              className="flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Salvar PDF no Aparelho
            </button>

            <button
              type="button"
              disabled={generating || !exported}
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-50"
            >
              <Share2 className="h-4 w-4 text-[var(--accent-primary)]" />
              {canShareFiles ? 'Enviar via WhatsApp / Apps' : 'Baixar e Compartilhar'}
            </button>
          </div>

          {/* Direct WhatsApp Link */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
            <span className="text-xs text-[var(--text-secondary)]">
              Enviar mensagem ou anexar PDF no WhatsApp:
            </span>
            <a
              href={`https://wa.me/?text=${whatsappText}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (exported && !canShareFiles) {
                  triggerBlobDownload(exported.blob, exported.fileName);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
            >
              Abrir WhatsApp
            </a>
          </div>

          {/* Google Drive Save / Overwrite Section */}
          <div className="border-t border-[var(--border-hairline)] pt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Sincronização com Google Drive
              </span>
              {driveLink && (
                <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-[220px]">
                  Origem: {driveLink.fileName}
                </span>
              )}
            </div>

            {confirmOverwriteDrive && driveLink ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2 text-xs dark:border-amber-800 dark:bg-amber-950/30">
                <p className="font-medium text-amber-900 dark:text-amber-200">
                  Deseja sobrescrever o arquivo original &ldquo;{driveLink.fileName}&rdquo; no Google Drive com este PDF atualizado?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={uploadingDrive}
                    onClick={handleOverwriteOriginalDrive}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    {uploadingDrive ? 'Salvando...' : 'Confirmar e Sobrescrever'}
                  </button>
                  <button
                    type="button"
                    disabled={uploadingDrive}
                    onClick={() => setConfirmOverwriteDrive(false)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {driveLink && (
                  <button
                    type="button"
                    disabled={generating || !exported || uploadingDrive}
                    onClick={() => setConfirmOverwriteDrive(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Sobrescrever na Origem (Drive)
                  </button>
                )}
                <button
                  type="button"
                  disabled={generating || !exported || uploadingDrive}
                  onClick={handleSaveNewCopyDrive}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-50"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  {driveLink ? 'Salvar Cópia no Meu Drive' : 'Enviar PDF para o Google Drive'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
