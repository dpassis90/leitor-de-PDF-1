import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  FileCode2,
  FileUp,
  History,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  applyAppUpdatePreservingPrefs,
  inspectUpdatePackage,
  loadInstalledAppUpdate,
  loadUpdateHistory,
  type AppUpdateRecord,
  type ParsedUpdatePackage,
  type PreservedPrefsSummary,
} from '../lib/appUpdater';
import { WindowHeaderActions } from './WindowControlsHeader';

interface AppUpdateModalProps {
  open: boolean;
  minimized?: boolean;
  onMinimize?: () => void;
  onClose: () => void;
  preservedSummary: PreservedPrefsSummary;
  onUpdateApplied?: (record: AppUpdateRecord) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(ms: number): string {
  if (!ms) return 'Base instalada';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Recente';
  }
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  open,
  minimized = false,
  onMinimize,
  onClose,
  preservedSummary,
  onUpdateApplied,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [installed, setInstalled] = useState<AppUpdateRecord>(() => loadInstalledAppUpdate());
  const [history, setHistory] = useState<AppUpdateRecord[]>(() => loadUpdateHistory());
  const [inspecting, setInspecting] = useState(false);
  const [applying, setApplying] = useState(false);
  const [parsedPkg, setParsedPkg] = useState<ParsedUpdatePackage | null>(null);
  const [versionInput, setVersionInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState<AppUpdateRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const kindLabel = useMemo(() => {
    if (!parsedPkg) return '';
    if (parsedPkg.kind === 'apk') return 'Android Package (.APK)';
    if (parsedPkg.kind === 'exe') return 'Executável Windows (.EXE)';
    if (parsedPkg.kind === 'zip') return 'Pacote Compactado (.ZIP)';
    if (parsedPkg.kind === 'json') return 'Manifesto (.JSON)';
    return 'Arquivo Desconhecido';
  }, [parsedPkg]);

  if (!open) return null;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setAppliedSuccess(null);
    setInspecting(true);
    try {
      const result = await inspectUpdatePackage(file);
      setParsedPkg(result);
      setVersionInput(result.detectedVersion);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível ler os dados do executável.'
      );
    } finally {
      setInspecting(false);
    }
  };

  const handleApplyUpdate = async () => {
    if (!parsedPkg) return;
    setApplying(true);
    setErrorMsg(null);
    try {
      const record = await applyAppUpdatePreservingPrefs(parsedPkg, versionInput);
      setInstalled(record);
      setHistory(loadUpdateHistory());
      setAppliedSuccess(record);
      onUpdateApplied?.(record);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao aplicar atualização mantendo predefinições.'
      );
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'}>
      <div className="w-full max-w-xl rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl max-h-[90vh] overflow-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2.5">
            <ArrowUpCircle className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Atualizar Aplicativo (.APK / .EXE)
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] font-mono-nums">
                Versão instalada: v{installed.version} · Build {installed.buildCode}
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar atualização"
            closeLabel="Fechar atualização"
          />
        </div>

        <div className="space-y-4 text-xs">
          {/* File Drop / Select Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void handleFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-xl border border-dashed p-5 text-center transition-colors ${
              dragOver
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".apk,.exe,.zip,.json"
              className="hidden"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <FileUp className="h-5 w-5" />
            </div>
            <p className="font-semibold text-[var(--text-primary)]">
              {inspecting
                ? 'Lendo cabeçalhos e metadados do executável...'
                : 'Selecione ou arraste o arquivo de atualização (.APK ou .EXE)'}
            </p>
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              O leitor verifica a assinatura binária (APK ZIP / Windows PE), lê versão/pacote e aplica a atualização preservando todas as suas predefinições.
            </p>
            <button
              type="button"
              disabled={inspecting}
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-50"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              Escolher Arquivo (.APK / .EXE)
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50/70 dark:bg-red-950/30 p-3 text-red-700 dark:text-red-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Executable Report */}
          {parsedPkg && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Smartphone className="h-4 w-4 text-[var(--accent-primary)] shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--text-primary)]">
                      {parsedPkg.fileName}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {kindLabel} · <span className="font-mono-nums">{formatBytes(parsedPkg.fileSize)}</span>
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-semibold shrink-0 ${
                    parsedPkg.validSignature
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {parsedPkg.validSignature ? 'Assinatura verificada' : 'Leitura parcial'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                <label className="block">
                  <span className="text-[var(--text-secondary)]">Versão detectada</span>
                  <input
                    type="text"
                    value={versionInput}
                    onChange={(e) => setVersionInput(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono-nums text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
                  />
                </label>

                <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5">
                  <span className="block text-[var(--text-secondary)]">Pacote / Arquitetura</span>
                  <span className="block truncate font-semibold text-[var(--text-primary)] mt-0.5">
                    {parsedPkg.packageName || 'Caderno Studio'} {parsedPkg.architecture ? `(${parsedPkg.architecture})` : ''}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5 text-[11px]">
                <p className="text-[var(--text-primary)]">{parsedPkg.description}</p>
                <p className="mt-1 truncate font-mono-nums text-[10px] text-[var(--text-secondary)]">
                  SHA-256: {parsedPkg.sha256}
                </p>
                {parsedPkg.sampleEntries && parsedPkg.sampleEntries.length > 0 && (
                  <p className="mt-1 truncate font-mono-nums text-[10px] text-[var(--text-secondary)]">
                    Conteúdo: {parsedPkg.sampleEntries.join(', ')}
                  </p>
                )}
              </div>

              {appliedSuccess ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 text-emerald-700 dark:text-emerald-300">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span className="font-semibold">
                      Atualizado para v{appliedSuccess.version} com todas as predefinições mantidas.
                    </span>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={applying || parsedPkg.kind === 'unknown'}
                  onClick={() => void handleApplyUpdate()}
                  className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-45"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  {applying
                    ? 'Aplicando atualização...'
                    : 'Aplicar Atualização e Manter Predefinições'}
                </button>
              )}
            </div>
          )}

          {/* Preserved Preferences Summary */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span>Predefinições Anteriores Protegidas na Atualização</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1.5 text-[11px] text-[var(--text-secondary)]">
              <span>
                Tema: <strong className="text-[var(--text-primary)]">{preservedSummary.theme}</strong>
              </span>
              <span>
                Papel padrão:{' '}
                <strong className="text-[var(--text-primary)]">
                  {preservedSummary.defaultPaper} ({preservedSummary.defaultPaperSpacing}px)
                </strong>
              </span>
              <span>
                Atalhos barra:{' '}
                <strong className="font-mono-nums text-[var(--text-primary)]">
                  {preservedSummary.shortcutsCount} itens
                </strong>
              </span>
              <span>
                Fonte ativa:{' '}
                <strong className="text-[var(--text-primary)]">{preservedSummary.selectedFont}</strong>
              </span>
              <span>
                Biblioteca:{' '}
                <strong className="font-mono-nums text-[var(--text-primary)]">
                  {preservedSummary.foldersCount} pastas · {preservedSummary.notesCount} arq.
                </strong>
              </span>
              <span>
                Editais:{' '}
                <strong className="font-mono-nums text-[var(--text-primary)]">
                  {preservedSummary.editaisCount} plano(s)
                </strong>
              </span>
            </div>
          </div>

          {/* Update History */}
          {history.length > 0 && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-primary)]">
                <History className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>Histórico de Atualizações Aplicadas</span>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {history.slice(0, 4).map((item) => (
                  <div
                    key={`${item.sha256}_${item.appliedAtMs}`}
                    className="flex items-center justify-between py-1.5 text-[11px]"
                  >
                    <div className="min-w-0 pr-2">
                      <span className="font-semibold text-[var(--text-primary)] font-mono-nums">
                        v{item.version}
                      </span>
                      <span className="text-[var(--text-secondary)]"> · {item.sourceFileName}</span>
                    </div>
                    <span className="font-mono-nums text-[10px] text-[var(--text-secondary)] shrink-0">
                      {formatDateTime(item.appliedAtMs)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
