import React, { useRef, useState } from 'react';
import { Check, FileUp, Globe, Plus, Trash2, Type, X } from 'lucide-react';
import { createGoogleFontItem, importFontFile } from '../lib/fontManager';
import type { CustomFontItem } from '../types/study';
import { WindowHeaderActions } from './WindowControlsHeader';

interface FontManagerModalProps {
  open: boolean;
  minimized?: boolean;
  fonts: CustomFontItem[];
  selectedFontFamily: string;
  onSelectFont: (cssFamily: string) => void;
  onAddFont: (font: CustomFontItem) => void;
  onDeleteFont: (fontId: string) => void;
  onApplyToEditorSelection?: (cssFamily: string) => void;
  onMinimize?: () => void;
  onClose: () => void;
}

const SUGGESTED_HANDWRITING_FONTS = [
  'Dancing Script',
  'Indie Flower',
  'Shadows Into Light',
  'Architects Daughter',
  'Pacifico',
  'Nothing You Could Do',
];

export const FontManagerModal: React.FC<FontManagerModalProps> = ({
  open,
  minimized = false,
  fonts,
  selectedFontFamily,
  onSelectFont,
  onAddFont,
  onDeleteFont,
  onApplyToEditorSelection,
  onMinimize,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [googleInput, setGoogleInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setImporting(true);

    try {
      for (const file of files) {
        const item = await importFontFile(file);
        onAddFont(item);
        onSelectFont(item.cssFamily);
      }
      setSuccessMsg(`${files.length} fonte(s) importada(s) e pronta(s) para uso.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao importar fonte.');
    } finally {
      setImporting(false);
    }
  };

  const handleAddGoogleFont = (nameToAdd: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const item = createGoogleFontItem(nameToAdd);
      onAddFont(item);
      onSelectFont(item.cssFamily);
      setGoogleInput('');
      setSuccessMsg(`Fonte "${item.name}" importada.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Nome de fonte inválido.');
    }
  };

  return (
    <div className={minimized ? 'hidden' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]'}>
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Type className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
                Fontes de Escrita &amp; Importação
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Importe arquivos (.ttf, .otf, .woff) ou fontes de caligrafia para usar na conversão S-Pen e textos
              </p>
            </div>
          </div>
          <WindowHeaderActions
            onMinimize={onMinimize}
            onClose={onClose}
            minimizeLabel="Ocultar gerenciador de fontes"
            closeLabel="Fechar gerenciador de fontes"
          />
        </div>

        <div className="study-scroll flex-1 space-y-4 overflow-auto p-5 text-xs">
          <input
            ref={fileRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            multiple
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Import Controls */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={importing}
              onClick={() => fileRef.current?.click()}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--accent-primary)] bg-[var(--accent-soft)] px-4 py-3 text-center text-[var(--accent-primary)] hover:opacity-90 disabled:opacity-50"
            >
              <FileUp className="h-5 w-5" />
              <span className="font-semibold">
                {importing ? 'Importando...' : 'Importar Arquivo de Fonte'}
              </span>
              <span className="text-[11px] opacity-80">.ttf, .otf, .woff, .woff2</span>
            </button>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
              <label className="mb-1.5 flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Globe className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Importar do Google Fonts
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={googleInput}
                  onChange={(e) => setGoogleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddGoogleFont(googleInput);
                    }
                  }}
                  placeholder="Ex: Dancing Script"
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="button"
                  onClick={() => handleAddGoogleFont(googleInput)}
                  className="flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-white shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {SUGGESTED_HANDWRITING_FONTS.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => handleAddGoogleFont(sug)}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                  >
                    + {sug}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              {successMsg}
            </div>
          )}

          {/* Font Catalog */}
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Fontes Disponíveis ({fonts.length})
            </h3>
            <div className="grid gap-2">
              {fonts.map((font) => {
                const isSelected = selectedFontFamily === font.cssFamily;
                const isRemovable = font.sourceType === 'uploaded' || font.createdAtMs > 0;
                return (
                  <div
                    key={font.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-muted)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectFont(font.cssFamily)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">{font.name}</span>
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          · {font.sourceType === 'uploaded' ? `Importada (${font.format || 'fonte'})` : font.sourceType === 'google' ? 'Caligrafia Web' : 'Sistema'}
                        </span>
                      </div>
                      <p
                        style={{ fontFamily: font.cssFamily }}
                        className="mt-1 truncate text-base text-[var(--text-primary)]"
                      >
                        Anotação de estudo com S-Pen · 12345
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onApplyToEditorSelection && (
                        <button
                          type="button"
                          onClick={() => onApplyToEditorSelection(font.cssFamily)}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                          title="Aplicar ao texto selecionado no editor"
                        >
                          Aplicar ao texto
                        </button>
                      )}
                      {isSelected && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                      {isRemovable && (
                        <button
                          type="button"
                          onClick={() => onDeleteFont(font.id)}
                          title="Remover fonte importada"
                          className="rounded p-1.5 text-[var(--text-secondary)] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[var(--border-hairline)] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
