import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  Check,
  Copy,
  EyeOff,
  FilePlus2,
  GitFork,
  Image as ImageIcon,
  Languages,
  Lightbulb,
  ListTree,
  MessageSquare,
  Minus,
  MonitorSmartphone,
  Pause,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import {
  AI_AVATAR_PRESETS,
  ANIMAL_COLOR_OPTIONS,
  applyColorIntensity,
  getDefaultNameForSpecies,
  GLASSES_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HAIR_LENGTH_OPTIONS,
  HAIR_STYLE_OPTIONS,
  PROFESSION_OPTIONS,
  SKIN_TONE_OPTIONS,
  type AiCompanionConfig,
} from '../lib/aiCompanion';
import {
  captureStudyScreenSnapshot,
  type ScreenSnapshotResult,
} from '../lib/screenCapture';
import type { DiagramData, NotePage, StudyNote } from '../types/study';
import { AiCompanionAvatar } from './AiCompanionAvatar';
import { DiagramRenderer } from './DiagramRenderer';

interface AiMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  diagram?: DiagramData;
  visualTitle?: string;
  visualSvgDataUrl?: string;
}

interface FloatingAiAssistantProps {
  visible: boolean;
  paused: boolean;
  companionConfig: AiCompanionConfig;
  onChangeCompanionConfig: (cfg: AiCompanionConfig) => void;
  openCustomizerSeq?: number;
  note: StudyNote | undefined;
  pages: NotePage[];
  currentPageNumber: number;
  selectedText: string;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  externalTrigger?: {
    seq: number;
    action?: 'open' | 'suggestions' | 'solve-activity' | 'visual-scheme' | 'summary';
  };
  onHideFloating: () => void;
  onTogglePaused: () => void;
  onInsertTextIntoNote: (text: string) => void;
  onInsertDiagramIntoNote: (diagram: DiagramData) => void;
  onInsertImageIntoPage?: (dataUrl: string, label: string) => void;
  onSaveInsight: (payload: {
    noteId: string;
    kind: 'summary' | 'explanation' | 'outline' | 'diagram' | 'translation' | 'chat';
    scope: 'full' | 'pages' | 'selection';
    prompt: string;
    response: string;
  }) => void;
}

const LANGUAGES = ['Português', 'Inglês', 'Espanhol', 'Francês', 'Alemão', 'Italiano'];

function svgToDataUrl(svg: string): string {
  try {
    const encoded = window.btoa(unescape(encodeURIComponent(svg)));
    return `data:image/svg+xml;base64,${encoded}`;
  } catch {
    return '';
  }
}

async function svgDataUrlToPngDataUrl(svgDataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 420;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 720, 420);
        ctx.drawImage(img, 0, 0, 720, 420);
        resolve(canvas.toDataURL('image/png'));
      } else {
        resolve(svgDataUrl);
      }
    };
    img.onerror = () => resolve(svgDataUrl);
    img.src = svgDataUrl;
  });
}

export const FloatingAiAssistant: React.FC<FloatingAiAssistantProps> = ({
  visible,
  paused,
  companionConfig,
  onChangeCompanionConfig,
  openCustomizerSeq = 0,
  note,
  pages,
  currentPageNumber,
  selectedText,
  scrollContainerRef,
  externalTrigger,
  onHideFloating,
  onTogglePaused,
  onInsertTextIntoNote,
  onInsertDiagramIntoNote,
  onInsertImageIntoPage,
  onSaveInsight,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'study' | 'customizer'>('study');
  const [greetingVisible, setGreetingVisible] = useState(false);
  const [clickTick, setClickTick] = useState(0);
  const [scope, setScope] = useState<'full' | 'pages' | 'selection'>('full');
  const [selectedPageNums, setSelectedPageNums] = useState<number[]>([1]);
  const [targetLang, setTargetLang] = useState('Inglês');
  const [showTranslateMenu, setShowTranslateMenu] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [capturingScreen, setCapturingScreen] = useState(false);
  const [screenSnap, setScreenSnap] = useState<ScreenSnapshotResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([]);

  // Draggable floating button position (right/bottom offsets)
  const [pos, setPos] = useState<{ right: number; bottom: number }>({ right: 20, bottom: 20 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origRight: number;
    origBottom: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, origRight: 20, origBottom: 20 });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastTriggerSeqRef = useRef<number>(0);
  const lastCustomizerSeqRef = useRef<number>(0);
  const greetingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedPageNums([currentPageNumber || 1]);
  }, [currentPageNumber, note?.id]);

  useEffect(() => {
    if (selectedText && selectedText.trim().length > 8) {
      setScope('selection');
    }
  }, [selectedText]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (openCustomizerSeq > 0 && openCustomizerSeq !== lastCustomizerSeqRef.current) {
      lastCustomizerSeqRef.current = openCustomizerSeq;
      setIsOpen(true);
      setActiveTab('customizer');
    }
  }, [openCustomizerSeq]);

  useEffect(() => {
    if (!externalTrigger || externalTrigger.seq === lastTriggerSeqRef.current) return;
    lastTriggerSeqRef.current = externalTrigger.seq;
    setIsOpen(true);
    setActiveTab('study');
    if (
      externalTrigger.action === 'suggestions' ||
      externalTrigger.action === 'solve-activity' ||
      externalTrigger.action === 'visual-scheme' ||
      externalTrigger.action === 'summary'
    ) {
      const targetAct = externalTrigger.action;
      window.setTimeout(() => {
        void runAiAction(targetAct);
      }, 60);
    }
  });

  useEffect(() => {
    return () => {
      if (greetingTimerRef.current) window.clearTimeout(greetingTimerRef.current);
    };
  }, []);

  if (!visible && !isOpen) return null;

  const togglePageSelection = (num: number) => {
    setSelectedPageNums((prev) =>
      prev.includes(num)
        ? prev.length > 1
          ? prev.filter((p) => p !== num)
          : prev
        : [...prev, num].sort((a, b) => a - b)
    );
  };

  const buildScopedContent = (): { content: string; pageLabel: string } => {
    if (!note) return { content: '', pageLabel: '' };
    if (scope === 'selection') {
      return {
        content: selectedText.trim() || note.plainText.slice(0, 2500),
        pageLabel: 'Trecho selecionado',
      };
    }
    if (scope === 'pages') {
      const picked = pages.filter((p) => selectedPageNums.includes(p.pageNumber));
      const text = picked
        .map((p) => `[Página ${p.pageNumber}]\n${p.extractedText || ''}`)
        .join('\n\n');
      return {
        content: text.trim() || note.plainText,
        pageLabel: `Páginas ${selectedPageNums.join(', ')}`,
      };
    }
    const pagesText = pages
      .map((p) => (p.extractedText ? `[Página ${p.pageNumber}]\n${p.extractedText}` : ''))
      .filter(Boolean)
      .join('\n\n');
    const combined = [note.plainText, pagesText].filter(Boolean).join('\n\n');
    return { content: combined, pageLabel: `1-${pages.length || 1}` };
  };

  const handleCaptureScreen = async (): Promise<ScreenSnapshotResult | null> => {
    if (!note) return null;
    setCapturingScreen(true);
    setErrorMsg(null);
    try {
      const snap = await captureStudyScreenSnapshot({
        scrollContainer: scrollContainerRef?.current || null,
        note,
        pages,
        currentPageNumber,
      });
      setScreenSnap(snap);
      return snap;
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Falha ao capturar tela.');
      return null;
    } finally {
      setCapturingScreen(false);
    }
  };

  const runAiAction = async (
    action:
      | 'chat'
      | 'summary'
      | 'explain'
      | 'outline'
      | 'diagram'
      | 'translate'
      | 'suggestions'
      | 'solve-activity'
      | 'visual-scheme',
    customPrompt?: string
  ) => {
    if (paused) {
      setErrorMsg('A IA está pausada no momento. Clique em "Ligar IA" para continuar.');
      return;
    }
    if (!note) return;

    let activeScreen = screenSnap;
    const mentionsScreen =
      action === 'solve-activity' ||
      (typeof customPrompt === 'string' && /tela|imagem|questão|atividade/i.test(customPrompt)) ||
      (action === 'chat' && /tela|atividade|exercício|cálculo|passo a passo/i.test(input));

    if (!activeScreen && mentionsScreen) {
      activeScreen = await handleCaptureScreen();
    }

    const { content, pageLabel } = buildScopedContent();
    const mergedContent = activeScreen?.visibleText
      ? [content, activeScreen.visibleText].filter(Boolean).join('\n\n')
      : content;

    const userLabel =
      customPrompt ||
      (action === 'summary'
        ? `Gerar resumo (${scope === 'selection' ? 'trecho selecionado' : scope === 'pages' ? pageLabel : 'documento completo'})`
        : action === 'explain'
          ? `Explicar conceitos (${scope === 'selection' ? 'trecho selecionado' : scope === 'pages' ? pageLabel : 'documento completo'})`
          : action === 'suggestions'
            ? `Sugestões de estudo e questões do PDF (${pageLabel})`
            : action === 'solve-activity'
              ? `Explicar atividade com raciocínio e cálculos passo a passo (${activeScreen ? 'tela + texto' : pageLabel})`
              : action === 'visual-scheme'
                ? `Criar imagem/esquema explicativo (${scope === 'selection' ? 'seleção' : pageLabel})`
                : action === 'outline'
                  ? `Elaborar esquema de estudo (${pageLabel})`
                  : action === 'diagram'
                    ? `Gerar diagrama estruturado (${pageLabel})`
                    : action === 'translate'
                      ? `Traduzir para ${targetLang} (${pageLabel})`
                      : input.trim());

    if (!userLabel) return;

    setErrorMsg(null);
    setShowTranslateMenu(false);
    const userMsg: AiMessage = {
      id: `u_${Date.now().toString(36)}`,
      role: 'user',
      text: activeScreen ? `${userLabel}\n[Com leitura da tela]` : userLabel,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (action === 'chat') setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          scope,
          targetLanguage: targetLang,
          question: customPrompt || (action === 'chat' ? userLabel : ''),
          documentTitle: note.title,
          content: mergedContent,
          pageLabel,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          ...(activeScreen
            ? {
                screenImageBase64: activeScreen.imageBase64,
                screenMimeType: activeScreen.mimeType,
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao processar solicitação com a IA.');
      }

      const visualSvgDataUrl =
        typeof data.visualSvg === 'string' && data.visualSvg.trim()
          ? svgToDataUrl(data.visualSvg)
          : undefined;

      const modelMsg: AiMessage = {
        id: `m_${Date.now().toString(36)}`,
        role: 'model',
        text: data.text || '',
        diagram: data.diagram,
        visualTitle: data.title,
        visualSvgDataUrl,
      };
      setMessages((prev) => [...prev, modelMsg]);

      const insightKind: 'summary' | 'explanation' | 'outline' | 'diagram' | 'translation' | 'chat' =
        action === 'explain' || action === 'solve-activity' || action === 'suggestions'
          ? 'explanation'
          : action === 'visual-scheme'
            ? 'diagram'
            : action === 'translate'
              ? 'translation'
              : action;

      onSaveInsight({
        noteId: note.id,
        kind: insightKind,
        scope,
        prompt: userLabel,
        response: data.text || '',
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha na comunicação com a IA.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleLauncherPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origRight: pos.right,
      origBottom: pos.bottom,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLauncherPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) {
      dragRef.current.moved = true;
    }
    const maxRight = Math.max(16, window.innerWidth - 180);
    const maxBottom = Math.max(16, window.innerHeight - 72);
    setPos({
      right: Math.min(maxRight, Math.max(12, dragRef.current.origRight - dx)),
      bottom: Math.min(maxBottom, Math.max(12, dragRef.current.origBottom - dy)),
    });
  };

  const handleLauncherPointerUp = () => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      setClickTick((t) => t + 1);
      setGreetingVisible(true);
      if (greetingTimerRef.current) window.clearTimeout(greetingTimerRef.current);
      greetingTimerRef.current = window.setTimeout(() => {
        setGreetingVisible(false);
      }, 4200);
      setActiveTab('study');
      setIsOpen((v) => !v);
    }
  };

  const activeSpeciesMeta =
    AI_AVATAR_PRESETS.find((p) => p.species === companionConfig.species) || AI_AVATAR_PRESETS[0];

  return (
    <>
      {/* Persistent Floating Launcher: Animated Mascot OR Classic Floating Button */}
      {!isOpen && (
        <div
          style={{ right: `${pos.right}px`, bottom: `${pos.bottom}px` }}
          className="fixed z-40 flex flex-col items-end gap-1.5"
        >
          {greetingVisible && (
            <div className="max-w-[230px] rounded-2xl rounded-br-sm border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] shadow-xl">
              {paused
                ? `${companionConfig.name} está tirando um cochilo (IA pausada).`
                : `Oi, eu sou ${companionConfig.name}, vamos estudar!`}
            </div>
          )}

          {companionConfig.displayMode === 'classic-button' ? (
            <div className="flex items-center gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 p-1 shadow-xl backdrop-blur-xs">
              <button
                type="button"
                onPointerDown={handleLauncherPointerDown}
                onPointerMove={handleLauncherPointerMove}
                onPointerUp={handleLauncherPointerUp}
                className="flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-transform hover:opacity-95 select-none cursor-grab active:cursor-grabbing whitespace-nowrap"
                title="Sem Mascote (Botão Flutuante): clique para abrir todas as funções de I.A. ou arraste para mover"
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>Assistente I.A.</span>
              </button>
              <button
                type="button"
                onClick={onTogglePaused}
                title={paused ? 'Ativar I.A.' : 'Pausar I.A.'}
                className={`min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg transition-colors ${
                  paused
                    ? 'bg-amber-500 text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(true);
                  setActiveTab('customizer');
                }}
                title="Alternar para Com Mascote ou personalizar Assistente I.A."
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--accent-primary)]"
              >
                <UserCog className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onHideFloating}
                title="Ocultar botão flutuante (reative em Configurações > Configurações de I.A.)"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-end gap-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-2 py-1.5 shadow-xl backdrop-blur-xs">
              <button
                type="button"
                onPointerDown={handleLauncherPointerDown}
                onPointerMove={handleLauncherPointerMove}
                onPointerUp={handleLauncherPointerUp}
                className="flex flex-col items-center gap-0.5 rounded-xl px-1.5 py-0.5 transition-transform hover:scale-105 select-none cursor-grab active:cursor-grabbing"
                title={`Arraste para mover ou clique para conversar com ${companionConfig.name}`}
              >
                <AiCompanionAvatar
                  config={companionConfig}
                  paused={paused}
                  size={62}
                  reactTick={clickTick}
                />
                <span className="max-w-[78px] truncate rounded-md bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text-primary)]">
                  {companionConfig.name}
                </span>
              </button>

              <div className="flex flex-col gap-1 pb-1">
                <button
                  type="button"
                  onClick={onTogglePaused}
                  title={
                    paused
                      ? `Acordar ${companionConfig.name} e ativar I.A.`
                      : `Colocar ${companionConfig.name} para cochilar e pausar I.A.`
                  }
                  className={`min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg transition-colors ${
                    paused
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(true);
                    setActiveTab('customizer');
                  }}
                  title="Personalizar mascote, acessórios ou voltar ao botão clássico"
                  className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--accent-primary)]"
                >
                  <UserCog className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onHideFloating}
                  title="Ocultar mascote flutuante da tela (reative em Configurações > I.A.)"
                  className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-red-600"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Expanded AI Chat & Companion Panel */}
      {isOpen && (
        <div
          className="fixed bottom-3 right-3 z-50 flex h-[620px] max-h-[85vh] w-[430px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
          role="dialog"
          aria-label={`Assistente de Estudos ${companionConfig.name}`}
        >
          {/* Header with Avatar/Classic Icon, Greeting, Minimize (_) & Close (X) */}
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {companionConfig.displayMode === 'classic-button' ? (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Sparkles className="h-5 w-5" />
                </div>
              ) : (
                <div className="shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
                  <AiCompanionAvatar
                    config={companionConfig}
                    paused={paused}
                    size={44}
                    reactTick={clickTick}
                  />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-display truncate text-sm font-semibold text-[var(--text-primary)]">
                    {companionConfig.displayMode === 'classic-button'
                      ? 'Assistente de I.A.'
                      : companionConfig.name}
                  </h3>
                  <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                    {paused ? 'Cochilando' : 'Online'}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {paused
                    ? 'I.A. pausada — clique em Ligar para retomar'
                    : `Oi, eu sou ${companionConfig.name}, vamos estudar!`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onTogglePaused}
                title={paused ? 'Ligar I.A. e acordar mascote' : 'Pausar I.A. (mascote cochila)'}
                className={`min-h-[32px] flex items-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors ${
                  paused
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>{paused ? 'Ligar' : 'Pausar'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Ocultar janela mantendo conversa no mascote"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onHideFloating();
                }}
                title="Fechar e ocultar assistente flutuante"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sub-tabs: Study Chat vs Mascot Customization */}
          <div className="flex items-center gap-1 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('study')}
              title="Conversar com a I.A., explicar atividades e gerar resumos"
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'study'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Estudar com {companionConfig.name}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('customizer')}
              title="Trocar mascote animado, nome, cabelo e tom de pele"
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'customizer'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserCog className="h-3.5 w-3.5" />
              Mascote &amp; Nome
            </button>
          </div>

          {activeTab === 'customizer' ? (
            <div className="study-scroll flex-1 overflow-auto p-4 space-y-4 text-xs">
              {/* Display Mode Switch: Com Mascote vs Sem Mascote (Botão Flutuante) */}
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 space-y-2">
                <p className="font-semibold text-[var(--text-primary)]">
                  Uso do Assistente de I.A.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeCompanionConfig({ ...companionConfig, displayMode: 'animated' })
                    }
                    className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                      companionConfig.displayMode !== 'classic-button'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="font-semibold">Com Mascote</div>
                    <div className="text-[10px] opacity-85">Personagem animado com gestos</div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeCompanionConfig({ ...companionConfig, displayMode: 'classic-button' })
                    }
                    className={`rounded-lg border px-2.5 py-2 text-left transition-colors ${
                      companionConfig.displayMode === 'classic-button'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="font-semibold">Sem Mascote (Botão)</div>
                    <div className="text-[10px] opacity-85">Botão flutuante com todas as funções</div>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shrink-0">
                  <AiCompanionAvatar config={companionConfig} paused={paused} size={74} />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    Nome do seu Assistente I.A.
                  </label>
                  <input
                    type="text"
                    value={companionConfig.name}
                    onChange={(e) =>
                      onChangeCompanionConfig({
                        ...companionConfig,
                        name: e.target.value,
                      })
                    }
                    placeholder="Nome do mascote..."
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <p className="text-[10px] text-[var(--text-secondary)]">
                    Pisca a cada 5s, alterna interações (lupa, profissão, cauda/roupa) e cochila em pausa.
                  </p>
                </div>
              </div>

              <div>
                <p className="mb-2 font-semibold text-[var(--text-primary)]">
                  Escolha o Personagem / Animal
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {AI_AVATAR_PRESETS.map((preset) => {
                    const selected = companionConfig.species === preset.species;
                    return (
                      <button
                        key={preset.species}
                        type="button"
                        onClick={() => {
                          const prevDefault = getDefaultNameForSpecies(companionConfig.species);
                          const shouldReplaceName =
                            !companionConfig.name.trim() || companionConfig.name === prevDefault;
                          onChangeCompanionConfig({
                            ...companionConfig,
                            species: preset.species,
                            name: shouldReplaceName ? preset.defaultName : companionConfig.name,
                            hairStyle:
                              preset.species === 'boy'
                                ? 'short'
                                : preset.species === 'girl'
                                  ? 'wavy'
                                  : companionConfig.hairStyle,
                            hairLength:
                              preset.species === 'boy'
                                ? 'short'
                                : preset.species === 'girl'
                                  ? 'medium'
                                  : companionConfig.hairLength,
                          });
                        }}
                        title={`Selecionar ${preset.label} (${preset.defaultName})`}
                        className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]'
                        }`}
                      >
                        <AiCompanionAvatar
                          config={{
                            ...companionConfig,
                            species: preset.species,
                            name: preset.defaultName,
                            hairStyle: preset.species === 'boy' ? 'short' : 'wavy',
                            hairLength: preset.species === 'boy' ? 'short' : 'medium',
                          }}
                          paused={false}
                          size={42}
                          disableAutonomousLoop
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[var(--text-primary)]">
                            {preset.label}
                          </div>
                          <div className="truncate text-[10px] text-[var(--text-secondary)]">
                            Padrão: {preset.defaultName}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Universal Accessories: Professions, Glasses, Graduation Cap & Magnifier */}
              <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  Roupas de Profissão &amp; Acessórios
                </p>

                <div>
                  <span className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Profissão (Roupa e Objeto)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PROFESSION_OPTIONS.map((prof) => (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() =>
                          onChangeCompanionConfig({ ...companionConfig, profession: prof.id })
                        }
                        title={`Vestir traje e acessório de ${prof.label}`}
                        className={`rounded-lg border px-2 py-1 text-[11px] ${
                          companionConfig.profession === prof.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {prof.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    Óculos
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {GLASSES_OPTIONS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          onChangeCompanionConfig({ ...companionConfig, glasses: g.id })
                        }
                        className={`rounded-lg border px-2 py-1 text-[11px] ${
                          companionConfig.glasses === g.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeCompanionConfig({
                        ...companionConfig,
                        hat: companionConfig.hat === 'graduation' ? 'none' : 'graduation',
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                      companionConfig.hat === 'graduation'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {companionConfig.hat === 'graduation' ? '✓ ' : ''}Chapéu de Formatura
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeCompanionConfig({
                        ...companionConfig,
                        hasMagnifier: !companionConfig.hasMagnifier,
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                      companionConfig.hasMagnifier
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    }`}
                  >
                    {companionConfig.hasMagnifier ? '✓ ' : ''}Segurar Lupa
                  </button>
                </div>
              </div>

              {activeSpeciesMeta.supportsAnimalColor && (
                <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Cor do Animal ({activeSpeciesMeta.label})
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ANIMAL_COLOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeCompanionConfig({ ...companionConfig, animalColor: opt.color })
                        }
                        title={`Cor: ${opt.label}`}
                        className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                          companionConfig.animalColor === opt.color
                            ? 'border-[var(--accent-primary)] bg-[var(--bg-surface)] font-semibold'
                            : 'border-[var(--border-hairline)]'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20"
                          style={{
                            background:
                              opt.color === 'natural'
                                ? 'linear-gradient(135deg, #f8fafc 0%, #fde68a 55%, #64748b 100%)'
                                : opt.color,
                          }}
                        />
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeSpeciesMeta.supportsHumanCustomization && (
                <div className="space-y-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Personalizar Cabelo &amp; Pele ({activeSpeciesMeta.label})
                  </p>

                  {/* Skin Tone: Spectrum Picker + Intensity + Quick Presets */}
                  <div className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                        Tom de Pele (Espectro &amp; Intensidade)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-4 w-4 rounded-full border border-black/25"
                          style={{
                            backgroundColor: applyColorIntensity(
                              companionConfig.skinTone,
                              companionConfig.skinIntensity
                            ),
                          }}
                          title="Cor final aplicada à pele"
                        />
                        <label
                          className="flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                          title="Abrir espectro completo de cor de pele"
                        >
                          <input
                            type="color"
                            value={companionConfig.skinTone}
                            onChange={(e) =>
                              onChangeCompanionConfig({ ...companionConfig, skinTone: e.target.value })
                            }
                            className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                          />
                          <span>Espectro</span>
                        </label>
                      </div>
                    </div>

                    {/* Quick Skin Swatches */}
                    <div className="flex flex-wrap gap-1.5">
                      {SKIN_TONE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onChangeCompanionConfig({ ...companionConfig, skinTone: opt.color })
                          }
                          title={`Tom de pele: ${opt.label}`}
                          className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                            companionConfig.skinTone.toLowerCase() === opt.color.toLowerCase()
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: opt.color }}
                          />
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                        <span>Intensidade do Tom de Pele</span>
                        <span className="font-mono-nums font-semibold text-[var(--text-primary)]">
                          {companionConfig.skinIntensity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={1}
                        value={companionConfig.skinIntensity}
                        onChange={(e) =>
                          onChangeCompanionConfig({
                            ...companionConfig,
                            skinIntensity: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  {/* Hair Color: Spectrum Picker + Intensity + Quick Presets */}
                  <div className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                        Cor do Cabelo (Espectro &amp; Intensidade)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-4 w-4 rounded-full border border-black/25"
                          style={{
                            backgroundColor: applyColorIntensity(
                              companionConfig.hairColor,
                              companionConfig.hairIntensity
                            ),
                          }}
                          title="Cor final aplicada ao cabelo"
                        />
                        <label
                          className="flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                          title="Abrir espectro completo de cor de cabelo"
                        >
                          <input
                            type="color"
                            value={companionConfig.hairColor}
                            onChange={(e) =>
                              onChangeCompanionConfig({ ...companionConfig, hairColor: e.target.value })
                            }
                            className="h-3.5 w-3.5 cursor-pointer border-0 bg-transparent p-0"
                          />
                          <span>Espectro</span>
                        </label>
                      </div>
                    </div>

                    {/* Visual Rainbow + Natural Hair Spectrum Strip */}
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_COLOR_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onChangeCompanionConfig({ ...companionConfig, hairColor: opt.color })
                          }
                          title={`Cor do cabelo: ${opt.label}`}
                          className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] ${
                            companionConfig.hairColor.toLowerCase() === opt.color.toLowerCase()
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)]'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/20"
                            style={{ backgroundColor: opt.color }}
                          />
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                        <span>Intensidade da Cor do Cabelo</span>
                        <span className="font-mono-nums font-semibold text-[var(--text-primary)]">
                          {companionConfig.hairIntensity}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={100}
                        step={1}
                        value={companionConfig.hairIntensity}
                        onChange={(e) =>
                          onChangeCompanionConfig({
                            ...companionConfig,
                            hairIntensity: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  {/* Length Switcher (Curto / Médio / Longo) + All 15 Styles without Groups */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                        Tamanho do Cabelo
                      </span>
                      {companionConfig.species === 'girl' && (
                        <button
                          type="button"
                          onClick={() =>
                            onChangeCompanionConfig({
                              ...companionConfig,
                              hairStyle: 'wavy',
                              hairLength: 'medium',
                              hairColor: '#c84b22',
                              hairIntensity: 90,
                            })
                          }
                          className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)] hover:opacity-90"
                        >
                          Ruiva Ondulada
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {HAIR_LENGTH_OPTIONS.map((len) => (
                        <button
                          key={len.id}
                          type="button"
                          onClick={() =>
                            onChangeCompanionConfig({ ...companionConfig, hairLength: len.id })
                          }
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                            companionConfig.hairLength === len.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                          }`}
                        >
                          {len.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold text-[var(--text-primary)]">
                      Estilos de Cabelo (15 opções)
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_STYLE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onChangeCompanionConfig({ ...companionConfig, hairStyle: opt.id })
                          }
                          title={`Estilo: ${opt.label}`}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                            companionConfig.hairStyle === opt.id
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--accent-primary)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('study')}
                className="w-full rounded-xl bg-[var(--accent-primary)] py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                Voltar aos Estudos com{' '}
                {companionConfig.displayMode === 'classic-button'
                  ? 'Assistente I.A.'
                  : companionConfig.name}
              </button>
            </div>
          ) : (
            <>

          {/* Reading Scope Selector */}
          <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 space-y-2">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--bg-surface-muted)] p-1">
              {(
                [
                  { id: 'full', label: 'Doc. Completo' },
                  { id: 'pages', label: 'Páginas' },
                  { id: 'selection', label: 'Trecho' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScope(item.id)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    scope === item.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {scope === 'pages' && pages.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] text-[var(--text-secondary)] mr-1">Páginas:</span>
                {pages.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePageSelection(p.pageNumber)}
                    className={`min-w-[26px] rounded px-1.5 py-0.5 text-[11px] font-mono-nums font-medium ${
                      selectedPageNums.includes(p.pageNumber)
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)]'
                    }`}
                  >
                    {p.pageNumber}
                  </button>
                ))}
              </div>
            )}

            {scope === 'selection' && (
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)]">
                {selectedText ? (
                  <span className="line-clamp-2 text-[var(--text-primary)]">
                    “{selectedText}”
                  </span>
                ) : (
                  <span>
                    Selecione qualquer trecho no texto ou no PDF para focar a IA apenas nele.
                  </span>
                )}
              </div>
            )}

            {/* Screen Reading Control (Leitura da Tela) */}
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5">
              {screenSnap ? (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <img
                    src={screenSnap.previewDataUrl}
                    alt="Prévia da tela capturada"
                    className="h-9 w-7 shrink-0 rounded border border-[var(--border-hairline)] object-cover bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-semibold text-[var(--accent-primary)]">
                      {screenSnap.summaryLabel}
                    </p>
                    <p className="truncate text-[10px] text-[var(--text-secondary)]">
                      IA lerá esta tela na próxima resposta
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={capturingScreen}
                    onClick={handleCaptureScreen}
                    className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]"
                    title="Atualizar captura da tela"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${capturingScreen ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreenSnap(null)}
                    className="rounded p-1 text-[var(--text-secondary)] hover:text-red-600"
                    title="Remover leitura da tela"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-secondary)] truncate">
                    Deseja que a IA leia o que está visível na tela?
                  </span>
                  <button
                    type="button"
                    disabled={capturingScreen || !note}
                    onClick={handleCaptureScreen}
                    className="flex items-center gap-1 rounded-md border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap shrink-0"
                    title="Capturar imagem da tela atual para a IA interpretar"
                  >
                    <MonitorSmartphone className="h-3.5 w-3.5" />
                    {capturingScreen ? 'Lendo...' : 'Ler Tela'}
                  </button>
                </div>
              )}
            </div>

            {/* Quick Study Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('suggestions')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                title="Ler o PDF e gerar sugestões de revisão, questões e dicas"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                Sugestões PDF
              </button>
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('solve-activity')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                title="Interpretar atividade e demonstrar raciocínio e cálculos passo a passo"
              >
                <Calculator className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Explicar Atividade
              </button>
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('visual-scheme')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                title="Gerar imagem / esquema visual explicativo do assunto"
              >
                <ImageIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Imagem / Esquema
              </button>
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('summary')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Resumir
              </button>
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('explain')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
              >
                <MessageSquare className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Explicar
              </button>
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('outline')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
              >
                <ListTree className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Esquema
              </button>
              <button
                type="button"
                disabled={loading || paused}
                onClick={() => runAiAction('diagram')}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
              >
                <GitFork className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Diagrama
              </button>
              <div className="relative">
                <button
                  type="button"
                  disabled={loading || paused}
                  onClick={() => setShowTranslateMenu((v) => !v)}
                  className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                >
                  <Languages className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  Traduzir
                </button>
                {showTranslateMenu && (
                  <div className="absolute left-0 top-full z-20 mt-1 w-40 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 shadow-lg">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => {
                          setTargetLang(lang);
                          runAiAction('translate');
                        }}
                        className="w-full rounded px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                      >
                        Para {lang}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Conversation History */}
          <div className="flex-1 overflow-auto p-3.5 space-y-3">
            {messages.length === 0 && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                Escolha o escopo acima (documento completo, páginas específicas ou trecho selecionado) e clique em uma ação rápida ou faça sua pergunta abaixo.
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[94%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.text}</div>

                  {m.visualSvgDataUrl && (
                    <div className="mt-2.5 space-y-2">
                      {m.visualTitle && (
                        <p className="font-display text-[11px] font-semibold text-[var(--text-primary)]">
                          {m.visualTitle}
                        </p>
                      )}
                      <img
                        src={m.visualSvgDataUrl}
                        alt={m.visualTitle || 'Esquema explicativo gerado pela IA'}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-white object-contain"
                      />
                      {onInsertImageIntoPage && (
                        <button
                          type="button"
                          onClick={async () => {
                            const pngUrl = await svgDataUrlToPngDataUrl(m.visualSvgDataUrl!);
                            onInsertImageIntoPage(pngUrl, m.visualTitle || 'Esquema Explicativo');
                          }}
                          className="flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-95"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />
                          Inserir imagem na página
                        </button>
                      )}
                    </div>
                  )}

                  {m.diagram && (
                    <div className="mt-2.5">
                      <DiagramRenderer diagram={m.diagram} compact />
                      <button
                        type="button"
                        onClick={() => onInsertDiagramIntoNote(m.diagram!)}
                        className="mt-2 flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-95"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        Inserir diagrama no caderno
                      </button>
                    </div>
                  )}

                  {m.role === 'model' && (
                    <div className="mt-2 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(m.text);
                          setCopiedId(m.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {copiedId === m.id ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedId === m.id ? 'Copiado' : 'Copiar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onInsertTextIntoNote(m.text)}
                        className="flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                      >
                        <FilePlus2 className="h-3 w-3" />
                        Inserir na nota
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                Analisando conteúdo...
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {errorMsg}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Prompt Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAiAction('chat');
            }}
            className="border-t border-[var(--border-hairline)] p-2.5 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={paused || loading}
              placeholder={
                paused
                  ? 'IA pausada — clique em Ligar para perguntar...'
                  : 'Tire dúvidas ou peça sugestões de estudo...'
              }
              className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={paused || loading || !input.trim()}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white hover:opacity-95 disabled:opacity-40"
              title="Enviar pergunta para a I.A."
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
            </>
          )}
        </div>
      )}
    </>
  );
};
