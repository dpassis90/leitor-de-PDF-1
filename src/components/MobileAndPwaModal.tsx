import React from 'react';
import { ArrowUpCircle, Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { WindowHeaderActions } from './WindowControlsHeader';

interface MobileAndPwaModalProps {
  open: boolean;
  minimized?: boolean;
  onMinimize?: () => void;
  onClose: () => void;
  onOpenUpdateModal?: () => void;
}

export const MobileAndPwaModal: React.FC<MobileAndPwaModalProps> = ({
  open,
  minimized = false,
  onMinimize,
  onClose,
  onOpenUpdateModal,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'}>
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xl max-h-[88vh] overflow-auto">
        <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[var(--accent-primary)]" />
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              App Móvel, Offline &amp; Android 10+
            </h3>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar opções Android / PWA"
            closeLabel="Fechar opções Android / PWA"
          />
        </div>

        <div className="space-y-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-semibold text-[var(--text-primary)] mb-1 flex items-center gap-1.5">
              <Download className="h-4 w-4 text-[var(--accent-primary)]" />
              Instalação direta no Android 10+ e Desktop (PWA)
            </div>
            <p>
              Este aplicativo está configurado como Progressive Web App (PWA) com cache offline e suporte a caneta S Pen / Stylus via Pointer Events.
            </p>
            {isInstalled ? (
              <p className="mt-2 font-medium text-emerald-600">
                O aplicativo já está instalado neste dispositivo.
              </p>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="mt-3 flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                <Download className="h-4 w-4" />
                Instalar Caderno Studio Agora
              </button>
            ) : isIOS ? (
              <p className="mt-2 text-[var(--text-primary)]">
                No Safari (iPhone/iPad): toque em <strong>Compartilhar</strong> e selecione <strong>Adicionar à Tela de Início</strong>.
              </p>
            ) : (
              <p className="mt-2 text-[var(--text-primary)]">
                No Android (Chrome 80+ / Android 10+): abra o menu <strong>⋮</strong> do navegador e toque em <strong>Instalar aplicativo</strong> para gerar o ícone nativo na tela inicial (WebAPK).
              </p>
            )}
          </div>

          {onOpenUpdateModal && (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-semibold text-[var(--text-primary)] mb-1 flex items-center gap-1.5">
                <ArrowUpCircle className="h-4 w-4 text-[var(--accent-primary)]" />
                Atualizar por Executável (.APK / .EXE)
              </div>
              <p>
                Leia um novo arquivo .APK ou .EXE para atualizar as informações e versão do aplicativo preservando todas as suas predefinições, pastas e arquivos.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenUpdateModal();
                }}
                className="mt-2.5 flex items-center gap-2 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90"
              >
                <ArrowUpCircle className="h-4 w-4" />
                Selecionar .APK / .EXE de Atualização
              </button>
            </div>
          )}

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-semibold text-[var(--text-primary)] mb-1 flex items-center gap-1.5">
              <WifiOff className="h-4 w-4 text-[var(--accent-primary)]" />
              Edição Offline em Tempo Real
            </div>
            <p>
              Todas as pastas, notas, PDFs processados e traços da caneta ficam armazenados localmente no IndexedDB do dispositivo e sincronizam automaticamente com o Firebase Firestore assim que a conexão retorna.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-semibold text-[var(--text-primary)] mb-1">
              Empacotamento em formato .APK (Android 10.0 / API 29+)
            </div>
            <p className="mb-2">
              O ambiente web não compila binários Android diretamente no navegador, mas o projeto já é compatível com empacotamento via Capacitor ou Trusted Web Activity (Bubblewrap) mirando <code>minSdkVersion 29</code> (Android 10.0):
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-900 p-2.5 text-[11px] font-mono-nums text-slate-100">
{`npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Caderno Studio" "com.cadernostudio.app" --web-dir=dist
npx cap add android && npx cap sync android`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
