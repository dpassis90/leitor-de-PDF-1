import React, { useEffect, useRef, useState } from 'react';
import { Check, Mic, Pause, Play, Square, X } from 'lucide-react';

interface AudioRecorderBarProps {
  open: boolean;
  pageNumber: number;
  initialLabel?: string;
  onCancel: () => void;
  onSaveRecording: (payload: {
    blob: Blob;
    mimeType: string;
    durationSec: number;
    label: string;
  }) => void;
}

export function formatAudioDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AudioRecorderBar: React.FC<AudioRecorderBarProps> = ({
  open,
  pageNumber,
  initialLabel,
  onCancel,
  onSaveRecording,
}) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [level, setLevel] = useState(0.15);
  const [label, setLabel] = useState(initialLabel || `Explicação Pág. ${pageNumber}`);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const elapsedRef = useRef(0);
  const shouldSaveOnStopRef = useRef(false);

  const cleanupMedia = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      shouldSaveOnStopRef.current = false;
      cleanupMedia();
      setStatus('idle');
      setElapsedSec(0);
      elapsedRef.current = 0;
      setErrorMsg(null);
      return;
    }
    setLabel(initialLabel || `Explicação Pág. ${pageNumber}`);
    void startRecording();
    return () => {
      shouldSaveOnStopRef.current = false;
      cleanupMedia();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pageNumber]);

  const startRecording = async () => {
    setErrorMsg(null);
    chunksRef.current = [];
    elapsedRef.current = 0;
    setElapsedSec(0);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Gravação de áudio não suportada neste navegador.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidate =
        typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/mp4')
            ? 'audio/mp4'
            : '';

      const recorder = mimeCandidate
        ? new MediaRecorder(stream, { mimeType: mimeCandidate })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || mimeCandidate || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const finalDuration = Math.max(1, elapsedRef.current);
        const finalLabel = label.trim() || `Explicação Pág. ${pageNumber}`;
        const saveNow = shouldSaveOnStopRef.current;
        shouldSaveOnStopRef.current = false;
        cleanupMedia();
        if (saveNow && blob.size > 0) {
          onSaveRecording({
            blob,
            mimeType,
            durationSec: finalDuration,
            label: finalLabel,
          });
        }
      };

      // Live microphone meter using Web Audio AnalyserNode
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);
        const tickMeter = () => {
          analyser.getByteFrequencyData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i];
          const avg = sum / Math.max(1, buf.length) / 255;
          setLevel(Math.max(0.1, Math.min(1, avg * 2.2)));
          rafRef.current = requestAnimationFrame(tickMeter);
        };
        rafRef.current = requestAnimationFrame(tickMeter);
      }

      recorder.start(250);
      setStatus('recording');
      timerRef.current = window.setInterval(() => {
        if (recorderRef.current?.state === 'recording') {
          elapsedRef.current += 1;
          setElapsedSec(elapsedRef.current);
        }
      }, 1000);
    } catch (err: unknown) {
      cleanupMedia();
      setStatus('idle');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Permita o acesso ao microfone para gravar explicações.'
      );
    }
  };

  const handleTogglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setStatus('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      setStatus('recording');
    }
  };

  const handleStopAndSave = () => {
    const rec = recorderRef.current;
    if (!rec || rec.state === 'inactive') {
      onCancel();
      return;
    }
    shouldSaveOnStopRef.current = true;
    rec.stop();
  };

  const handleCancel = () => {
    shouldSaveOnStopRef.current = false;
    cleanupMedia();
    onCancel();
  };

  if (!open) return null;

  return (
    <div className="fixed bottom-14 left-1/2 z-50 w-[min(94vw,520px)] -translate-x-1/2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-2xl">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
            <Mic className="h-4 w-4" />
          </span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={`Explicação Pág. ${pageNumber}`}
            aria-label="Nome da gravação"
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
        <span className="font-mono-nums text-xs font-semibold text-red-600 shrink-0">
          {formatAudioDuration(elapsedSec)}
        </span>
      </div>

      {errorMsg ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={handleCancel}
            className="rounded px-2 py-1 font-semibold hover:bg-red-100"
          >
            Fechar
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          {/* Live Input Level Bar */}
          <div className="flex flex-1 items-center gap-1 h-5 rounded-lg bg-[var(--bg-canvas)] px-2 border border-[var(--border-hairline)]">
            {Array.from({ length: 14 }).map((_, idx) => {
              const barThresh = (idx + 1) / 14;
              const active = status === 'recording' && level >= barThresh * 0.7;
              return (
                <span
                  key={idx}
                  className={`h-2.5 flex-1 rounded-xs transition-colors ${
                    active ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                />
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={status === 'idle'}
              onClick={handleTogglePause}
              title={status === 'paused' ? 'Retomar gravação' : 'Pausar gravação'}
              className="flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-40"
            >
              {status === 'paused' ? (
                <>
                  <Play className="h-3.5 w-3.5" /> Retomar
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pausar
                </>
              )}
            </button>

            <button
              type="button"
              disabled={status === 'idle'}
              onClick={handleStopAndSave}
              className="flex h-8 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-40"
            >
              <Check className="h-3.5 w-3.5" />
              Salvar no PDF
            </button>

            <button
              type="button"
              onClick={handleCancel}
              title="Cancelar gravação"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-red-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
      <p className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
        Ao salvar, um ícone minimalista será posicionado na Página {pageNumber} (arraste para qualquer ponto ou outra página).
      </p>
    </div>
  );
};
