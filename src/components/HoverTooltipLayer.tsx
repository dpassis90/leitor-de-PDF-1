import React, { useEffect, useRef, useState } from 'react';

interface ActiveTip {
  text: string;
  left: number;
  top: number;
  placement: 'bottom' | 'top';
}

export const HoverTooltipLayer: React.FC = () => {
  const [tip, setTip] = useState<ActiveTip | null>(null);
  const timerRef = useRef<number | null>(null);
  const activeElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const restoreTitle = (el: HTMLElement | null) => {
      if (!el) return;
      const stored = el.getAttribute('data-cached-title');
      if (stored && !el.getAttribute('title')) {
        el.setAttribute('title', stored);
      }
      el.removeAttribute('data-cached-title');
    };

    const clearTip = () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      restoreTitle(activeElRef.current);
      activeElRef.current = null;
      setTip(null);
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = (e.target as HTMLElement | null)?.closest(
        'button, a, select, input, textarea, [role="button"], [data-tip]'
      ) as HTMLElement | null;

      if (!target) {
        clearTip();
        return;
      }

      if (activeElRef.current === target) return;

      clearTip();

      const text =
        target.getAttribute('data-tip') ||
        target.getAttribute('title') ||
        target.getAttribute('data-cached-title') ||
        '';

      if (!text.trim()) return;

      // Temporarily stash native title so browser doesn't double-render a delayed native tooltip
      if (target.hasAttribute('title')) {
        target.setAttribute('data-cached-title', target.getAttribute('title') || '');
        target.removeAttribute('title');
      }

      activeElRef.current = target;
      const rect = target.getBoundingClientRect();

      timerRef.current = window.setTimeout(() => {
        if (activeElRef.current !== target) return;
        const margin = 8;
        const estWidth = Math.min(280, Math.max(120, text.length * 6.5 + 22));
        const rawLeft = rect.left + rect.width / 2 - estWidth / 2;
        const left = Math.max(margin, Math.min(window.innerWidth - estWidth - margin, rawLeft));
        const spaceBelow = window.innerHeight - rect.bottom;
        const placement: 'bottom' | 'top' = spaceBelow < 54 && rect.top > 56 ? 'top' : 'bottom';
        const top = placement === 'bottom' ? rect.bottom + 6 : rect.top - 6;

        setTip({
          text: text.trim(),
          left,
          top,
          placement,
        });
      }, 150);
    };

    const handlePointerOut = (e: PointerEvent) => {
      if (!activeElRef.current) return;
      const related = e.relatedTarget as HTMLElement | null;
      if (related && activeElRef.current.contains(related)) return;
      clearTip();
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('pointerdown', clearTip, true);
    window.addEventListener('scroll', clearTip, true);

    return () => {
      clearTip();
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('pointerdown', clearTip, true);
      window.removeEventListener('scroll', clearTip, true);
    };
  }, []);

  if (!tip) return null;

  return (
    <div
      role="tooltip"
      style={{
        left: `${tip.left}px`,
        top: `${tip.top}px`,
        transform: tip.placement === 'top' ? 'translateY(-100%)' : undefined,
      }}
      className="pointer-events-none fixed z-[140] max-w-[280px] rounded-lg border border-slate-700/70 bg-slate-900/95 px-2.5 py-1.5 text-[11px] font-medium leading-snug text-white shadow-lg backdrop-blur-xs"
    >
      {tip.text}
    </div>
  );
};
