import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ScrollJoystickProps {
  scrollContainerRef: React.RefObject<HTMLElement | null>;
  currentPageIdx: number;
  totalPages: number;
  onPrevPage: () => void;
  onNextPage: () => void;
}

const MAX_TRAVEL = 18;
const DEADZONE = 3;

export const ScrollJoystick: React.FC<ScrollJoystickProps> = ({
  scrollContainerRef,
  currentPageIdx,
  totalPages,
  onPrevPage,
  onNextPage,
}) => {
  const [active, setActive] = useState(false);
  const [offsetY, setOffsetY] = useState(0);
  const [side, setSide] = useState<'right' | 'left'>('right');
  const [boundaryHint, setBoundaryHint] = useState<'prev' | 'next' | null>(null);

  const offsetRef = useRef(0);
  const activeRef = useRef(false);
  const startYRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const boundaryTimerRef = useRef<number>(0);
  const lastTapRef = useRef<number>(0);

  const propsRef = useRef({
    currentPageIdx,
    totalPages,
    onPrevPage,
    onNextPage,
  });
  propsRef.current = { currentPageIdx, totalPages, onPrevPage, onNextPage };

  useEffect(() => {
    const step = () => {
      if (!activeRef.current) {
        rafRef.current = null;
        return;
      }

      const el = scrollContainerRef.current;
      const dy = offsetRef.current;
      if (el && Math.abs(dy) > DEADZONE) {
        const normalized = (Math.abs(dy) - DEADZONE) / (MAX_TRAVEL - DEADZONE);
        const speed = Math.sign(dy) * (2.5 + normalized * normalized * 18);
        const prevTop = el.scrollTop;
        el.scrollTop += speed;

        const atTop = el.scrollTop <= 1 && speed < 0 && prevTop <= 1;
        const atBottom =
          el.scrollTop + el.clientHeight >= el.scrollHeight - 2 && speed > 0;

        if (atTop && propsRef.current.currentPageIdx > 0 && Math.abs(dy) > MAX_TRAVEL * 0.7) {
          setBoundaryHint('prev');
          if (!boundaryTimerRef.current) {
            boundaryTimerRef.current = window.setTimeout(() => {
              propsRef.current.onPrevPage();
              if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
              }
              boundaryTimerRef.current = 0;
              setBoundaryHint(null);
            }, 520);
          }
        } else if (
          atBottom &&
          propsRef.current.currentPageIdx < propsRef.current.totalPages - 1 &&
          Math.abs(dy) > MAX_TRAVEL * 0.7
        ) {
          setBoundaryHint('next');
          if (!boundaryTimerRef.current) {
            boundaryTimerRef.current = window.setTimeout(() => {
              propsRef.current.onNextPage();
              if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = 0;
              }
              boundaryTimerRef.current = 0;
              setBoundaryHint(null);
            }, 520);
          }
        } else {
          if (boundaryTimerRef.current) {
            window.clearTimeout(boundaryTimerRef.current);
            boundaryTimerRef.current = 0;
          }
          setBoundaryHint(null);
        }
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    if (active && !rafRef.current) {
      rafRef.current = window.requestAnimationFrame(step);
    }

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [active, scrollContainerRef]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      setSide((s) => (s === 'right' ? 'left' : 'right'));
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    startYRef.current = e.clientY;
    offsetRef.current = 0;
    activeRef.current = true;
    setOffsetY(0);
    setActive(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeRef.current) return;
    e.stopPropagation();
    const rawDy = e.clientY - startYRef.current;
    const clamped = Math.max(-MAX_TRAVEL, Math.min(MAX_TRAVEL, rawDy));
    offsetRef.current = clamped;
    setOffsetY(clamped);
  };

  const endDrag = () => {
    activeRef.current = false;
    offsetRef.current = 0;
    setOffsetY(0);
    setActive(false);
    setBoundaryHint(null);
    if (boundaryTimerRef.current) {
      window.clearTimeout(boundaryTimerRef.current);
      boundaryTimerRef.current = 0;
    }
  };

  return (
    <div
      className={`fixed bottom-24 z-30 select-none ${
        side === 'right' ? 'right-4 sm:right-5' : 'left-4 sm:left-5 lg:left-[296px]'
      }`}
    >
      {boundaryHint && (
        <div className="mb-1.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-center text-[10px] font-medium text-white backdrop-blur-sm whitespace-nowrap">
          {boundaryHint === 'prev' ? '▲ Pág. anterior' : '▼ Próx. página'}
        </div>
      )}

      <div
        role="slider"
        tabIndex={0}
        aria-label="Joystick analógico de rolagem"
        aria-valuetext={offsetY < -4 ? 'Rolando para cima' : offsetY > 4 ? 'Rolando para baixo' : 'Neutro'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(e) => {
          const el = scrollContainerRef.current;
          if (!el) return;
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            el.scrollBy({ top: -140, behavior: 'smooth' });
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            el.scrollBy({ top: 140, behavior: 'smooth' });
          }
        }}
        title="Arraste para cima ou para baixo para rolar sem tocar no PDF (duplo toque muda de lado)"
        style={{ touchAction: 'none' }}
        className={`relative mx-auto flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-[2px] transition-opacity duration-150 cursor-ns-resize ${
          active
            ? 'opacity-90 border-[var(--accent-primary)]/60 bg-slate-900/20 dark:bg-slate-100/15 shadow-sm'
            : 'opacity-[0.18] hover:opacity-75 border-slate-500/30 bg-slate-900/10 dark:bg-white/10'
        }`}
      >
        <ChevronUp className="pointer-events-none absolute top-0.5 h-2.5 w-2.5 text-[var(--text-primary)] opacity-65" />
        <ChevronDown className="pointer-events-none absolute bottom-0.5 h-2.5 w-2.5 text-[var(--text-primary)] opacity-65" />

        {/* Analog Stick Knob */}
        <div
          style={{ transform: `translateY(${offsetY}px)` }}
          className={`pointer-events-none h-5 w-5 rounded-full border transition-transform duration-75 ${
            active
              ? 'border-white/70 bg-[var(--accent-primary)]/85 scale-110'
              : 'border-slate-500/40 bg-slate-700/45 dark:bg-slate-200/50'
          }`}
        />
      </div>
    </div>
  );
};
