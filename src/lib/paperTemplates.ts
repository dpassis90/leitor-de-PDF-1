import {
  clampPaperSpacing,
  type PageOrientation,
  type PageSizePreset,
  type PaperStyle,
} from '../types/study';

export const PAPER_LOGICAL_WIDTH = 860;
export const PAPER_LOGICAL_HEIGHT = 1120;

export function getPageDimensions(
  size: PageSizePreset = 'a4',
  orientation: PageOrientation = 'portrait',
  customWidth?: number,
  customHeight?: number
): { width: number; height: number; label: string } {
  if (
    typeof customWidth === 'number' &&
    typeof customHeight === 'number' &&
    customWidth > 120 &&
    customHeight > 120
  ) {
    return {
      width: Math.round(customWidth),
      height: Math.round(customHeight),
      label: 'PDF Original',
    };
  }
  let baseW = 860;
  let baseH = 1120;
  let label = 'A4';
  if (size === 'letter') {
    baseW = 860;
    baseH = 1113;
    label = 'Carta';
  } else if (size === 'legal') {
    baseW = 860;
    baseH = 1400;
    label = 'Ofício';
  } else if (size === 'a5') {
    baseW = 610;
    baseH = 860;
    label = 'A5';
  }
  if (orientation === 'landscape') {
    return { width: baseH, height: baseW, label: `${label} Paisagem` };
  }
  return { width: baseW, height: baseH, label: `${label} Retrato` };
}

export interface PaperPalette {
  bg: string;
  line: string;
  lineMuted: string;
  accent: string;
  marginRed: string;
  dot: string;
  headerBg: string;
  text: string;
  border: string;
}

export function getPaperPalette(
  style: PaperStyle,
  dark = false,
  overlayMode = false,
  customBgColor?: string
): PaperPalette {
  const overrideBg = customBgColor && customBgColor.trim() ? customBgColor.trim() : undefined;
  if (overlayMode) {
    return {
      bg: 'transparent',
      line: 'rgba(100, 116, 139, 0.34)',
      lineMuted: 'rgba(100, 116, 139, 0.2)',
      accent: 'rgba(37, 99, 235, 0.45)',
      marginRed: 'rgba(220, 38, 38, 0.38)',
      dot: 'rgba(71, 85, 105, 0.42)',
      headerBg: 'rgba(241, 245, 249, 0.35)',
      text: 'rgba(51, 65, 85, 0.65)',
      border: 'rgba(100, 116, 139, 0.38)',
    };
  }

  if (dark) {
    if (style === 'kraft') {
      return {
        bg: overrideBg || '#262017',
        line: 'rgba(217, 179, 130, 0.17)',
        lineMuted: 'rgba(217, 179, 130, 0.1)',
        accent: 'rgba(217, 179, 130, 0.45)',
        marginRed: 'rgba(248, 113, 113, 0.3)',
        dot: 'rgba(217, 179, 130, 0.32)',
        headerBg: 'rgba(217, 179, 130, 0.08)',
        text: 'rgba(243, 233, 210, 0.62)',
        border: 'rgba(217, 179, 130, 0.24)',
      };
    }
    return {
      bg: overrideBg || '#161f33',
      line: 'rgba(148, 163, 184, 0.18)',
      lineMuted: 'rgba(148, 163, 184, 0.1)',
      accent: 'rgba(96, 165, 250, 0.55)',
      marginRed: 'rgba(248, 113, 113, 0.35)',
      dot: 'rgba(148, 163, 184, 0.34)',
      headerBg: 'rgba(30, 41, 59, 0.72)',
      text: 'rgba(203, 213, 225, 0.65)',
      border: 'rgba(148, 163, 184, 0.24)',
    };
  }

  if (style === 'kraft') {
    return {
      bg: overrideBg || '#f3e9d2',
      line: 'rgba(120, 90, 50, 0.22)',
      lineMuted: 'rgba(120, 90, 50, 0.12)',
      accent: 'rgba(146, 64, 14, 0.45)',
      marginRed: 'rgba(185, 28, 28, 0.34)',
      dot: 'rgba(120, 90, 50, 0.38)',
      headerBg: 'rgba(214, 195, 160, 0.36)',
      text: 'rgba(92, 69, 42, 0.72)',
      border: 'rgba(120, 90, 50, 0.28)',
    };
  }

  return {
    bg: overrideBg || (style === 'cornell' || style === 'diary' ? '#fffef9' : '#ffffff'),
    line: 'rgba(148, 163, 184, 0.34)',
    lineMuted: 'rgba(148, 163, 184, 0.18)',
    accent: 'rgba(29, 78, 216, 0.55)',
    marginRed: 'rgba(220, 38, 38, 0.38)',
    dot: 'rgba(100, 116, 139, 0.42)',
    headerBg: 'rgba(241, 245, 249, 0.85)',
    text: 'rgba(71, 85, 105, 0.76)',
    border: 'rgba(148, 163, 184, 0.44)',
  };
}

function drawRuledSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  yStart: number,
  yEnd: number,
  step: number,
  color: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  for (let y = yStart; y <= yEnd; y += step) {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Renders any of the 17 student paper templates onto a Canvas 2D context,
 * honoring exact line/dot spacing for PDF export & screen capture.
 */
export function drawPaperTemplateOnCanvas(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  style: PaperStyle,
  spacingInput?: number,
  dark = false,
  customBgColor?: string
) {
  const sx = canvasWidth / PAPER_LOGICAL_WIDTH;
  const sy = canvasHeight / PAPER_LOGICAL_HEIGHT;
  const pal = getPaperPalette(style, dark, false, customBgColor);
  const spacing = clampPaperSpacing(spacingInput, style);

  ctx.save();
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.scale(sx, sy);

  const W = PAPER_LOGICAL_WIDTH;
  const H = PAPER_LOGICAL_HEIGHT;

  switch (style) {
    case 'blank':
      break;

    case 'lined':
    case 'kraft': {
      drawRuledSegment(ctx, 0, W, spacing, H - 10, spacing, pal.line, 1.1);
      break;
    }

    case 'notebook': {
      ctx.fillStyle = pal.headerBg;
      ctx.fillRect(0, 0, W, 76);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 76);
      ctx.lineTo(W, 76);
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.font = '600 12px sans-serif';
      ctx.fillText('TÍTULO / DISCIPLINA:', 112, 34);
      ctx.fillText('DATA: ____/____/______', W - 210, 34);
      ctx.strokeStyle = pal.line;
      ctx.beginPath();
      ctx.moveTo(112, 56);
      ctx.lineTo(W - 230, 56);
      ctx.stroke();

      drawRuledSegment(ctx, 0, W, 76 + spacing, H - 12, spacing, pal.line, 1.05);

      ctx.strokeStyle = pal.marginRed;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(88, 0);
      ctx.lineTo(88, H);
      ctx.moveTo(94, 0);
      ctx.lineTo(94, H);
      ctx.stroke();
      break;
    }

    case 'oxford': {
      const mx = 34;
      const my = 34;
      const fw = W - mx * 2;
      const fh = H - my * 2;
      const headerH = 62;

      // Grid inside frame
      ctx.save();
      drawRoundedRect(ctx, mx, my + headerH, fw, fh - headerH, 6);
      ctx.clip();
      ctx.strokeStyle = pal.lineMuted;
      ctx.lineWidth = 0.9;
      for (let x = mx + spacing; x < mx + fw; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, my + headerH);
        ctx.lineTo(x, my + fh);
        ctx.stroke();
      }
      for (let y = my + headerH + spacing; y < my + fh; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(mx, y);
        ctx.lineTo(mx + fw, y);
        ctx.stroke();
      }
      ctx.restore();

      // Header band
      ctx.fillStyle = pal.headerBg;
      drawRoundedRect(ctx, mx, my, fw, headerH, 8);
      ctx.fill();

      // Frame border
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, mx, my, fw, fh, 10);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(mx, my + headerH);
      ctx.lineTo(mx + fw, my + headerH);
      ctx.moveTo(mx + fw - 175, my);
      ctx.lineTo(mx + fw - 175, my + headerH);
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.font = '600 11px sans-serif';
      ctx.fillText('TEMA / ASSUNTO', mx + 14, my + 22);
      ctx.fillText('DATA', mx + fw - 160, my + 22);
      ctx.fillText('PÁG.', mx + fw - 56, my + 22);
      break;
    }

    case 'notepad': {
      ctx.fillStyle = pal.accent;
      ctx.fillRect(0, 0, W, 10);
      ctx.fillStyle = pal.headerBg;
      ctx.fillRect(0, 10, W, 68);

      ctx.fillStyle = pal.text;
      ctx.font = '600 12px sans-serif';
      ctx.fillText('BLOCO DE NOTAS', 40, 42);
      ctx.fillText('DATA: ____/____/____', W - 190, 42);

      // Perforation dots
      ctx.fillStyle = pal.border;
      for (let x = 28; x < W - 20; x += 22) {
        ctx.beginPath();
        ctx.arc(x, 78, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      drawRuledSegment(ctx, 32, W - 32, 78 + spacing, H - 16, spacing, pal.line, 1.05);
      break;
    }

    case 'grid': {
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1;
      for (let x = spacing; x < W; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = spacing; y < H; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      break;
    }

    case 'dotted': {
      ctx.fillStyle = pal.dot;
      for (let x = spacing; x < W; x += spacing) {
        for (let y = spacing; y < H; y += spacing) {
          ctx.beginPath();
          ctx.arc(x, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'isometric': {
      const sub = spacing / 2;
      ctx.strokeStyle = pal.lineMuted;
      ctx.lineWidth = 0.65;
      for (let x = 32; x < W - 32; x += sub) {
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x, H - 32);
        ctx.stroke();
      }
      for (let y = 32; y < H - 32; y += sub) {
        ctx.beginPath();
        ctx.moveTo(32, y);
        ctx.lineTo(W - 32, y);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1.25;
      for (let x = 32; x < W - 32; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 32);
        ctx.lineTo(x, H - 32);
        ctx.stroke();
      }
      for (let y = 32; y < H - 32; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(32, y);
        ctx.lineTo(W - 32, y);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(32, 32, W - 64, H - 64);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(W - 262, H - 84, 230, 52);
      ctx.strokeRect(W - 262, H - 84, 230, 52);
      ctx.fillStyle = pal.text;
      ctx.font = '600 10px sans-serif';
      ctx.fillText('ESCALA / PROJETO / DATA', W - 248, H - 64);
      break;
    }

    case 'cornell': {
      ctx.fillStyle = pal.headerBg;
      ctx.fillRect(0, 0, W, 82);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 82);
      ctx.lineTo(W, 82);
      ctx.moveTo(0, H - 170);
      ctx.lineTo(W, H - 170);
      ctx.stroke();

      drawRuledSegment(ctx, 28, W - 28, 82 + spacing, H - 175, spacing, pal.line, 1);
      drawRuledSegment(ctx, 28, W - 28, H - 170 + spacing, H - 18, spacing, pal.line, 1);

      ctx.strokeStyle = pal.marginRed;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(215, 82);
      ctx.lineTo(215, H - 170);
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.font = '600 11px sans-serif';
      ctx.fillText('TÓPICO / DISCIPLINA', 28, 34);
      ctx.fillText('DATA: ___/___/___', W - 175, 34);
      ctx.fillText('PALAVRAS-CHAVE', 28, 102);
      ctx.fillText('ANOTAÇÕES PRINCIPAIS', 234, 102);
      ctx.fillText('SÍNTESE / RESUMO', 28, H - 150);
      break;
    }

    case 'two-column': {
      ctx.fillStyle = pal.headerBg;
      ctx.fillRect(28, 28, W - 56, 48);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(28, 28, W - 56, H - 56);
      drawRuledSegment(ctx, 28, W - 28, 76 + spacing, H - 32, spacing, pal.line, 1);
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(W / 2, 28);
      ctx.lineTo(W / 2, H - 28);
      ctx.stroke();

      ctx.fillStyle = pal.text;
      ctx.font = '600 11px sans-serif';
      ctx.fillText('COLUNA A · CONCEITO / PERGUNTA', 44, 56);
      ctx.fillText('COLUNA B · DEFINIÇÃO / RESPOSTA', W / 2 + 18, 56);
      break;
    }

    case 'flashcards': {
      const pad = 34;
      const gap = 22;
      const cw = (W - pad * 2 - gap) / 2;
      const ch = (H - pad * 2 - gap) / 2;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 2; col++) {
          const x = pad + col * (cw + gap);
          const y = pad + row * (ch + gap);
          ctx.fillStyle = pal.headerBg;
          ctx.fillRect(x, y, cw, 44);
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, x, y, cw, ch, 10);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x, y + 44);
          ctx.lineTo(x + cw, y + 44);
          ctx.stroke();
          drawRuledSegment(ctx, x + 12, x + cw - 12, y + 44 + spacing, y + ch - 12, spacing, pal.line, 1);
          ctx.fillStyle = pal.text;
          ctx.font = '600 11px sans-serif';
          ctx.fillText(`FICHA ${row * 2 + col + 1} · TÓPICO`, x + 14, y + 27);
        }
      }
      break;
    }

    case 'school-agenda': {
      ctx.fillStyle = pal.headerBg;
      drawRoundedRect(ctx, 32, 30, W - 64, 68, 8);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.6;
      drawRoundedRect(ctx, 32, 30, W - 64, 68, 8);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '700 14px sans-serif';
      ctx.fillText('AGENDA ESCOLAR', 48, 60);
      ctx.font = '600 11px sans-serif';
      ctx.fillText('DATA: ____/____/______     SEG  TER  QUA  QUI  SEX  SÁB', 48, 82);

      // Left column: Aulas & Horários
      const leftW = 480;
      ctx.strokeStyle = pal.border;
      drawRoundedRect(ctx, 32, 114, leftW, H - 146, 8);
      ctx.stroke();
      ctx.fillText('AULAS / DISCIPLINAS DO DIA', 48, 138);
      drawRuledSegment(ctx, 44, 32 + leftW - 12, 150 + spacing, H - 42, spacing, pal.line, 1);

      // Right column: Tarefas + Provas + Lembretes
      const rx = 32 + leftW + 18;
      const rw = W - rx - 32;
      const sections = [
        { title: 'TAREFAS & LIÇÕES', y: 114, h: 360 },
        { title: 'PROVAS & TRABALHOS', y: 490, h: 280 },
        { title: 'LEMBRETES', y: 786, h: H - 818 },
      ];
      for (const sec of sections) {
        ctx.strokeStyle = pal.border;
        drawRoundedRect(ctx, rx, sec.y, rw, sec.h, 8);
        ctx.stroke();
        ctx.fillText(sec.title, rx + 14, sec.y + 24);
        drawRuledSegment(ctx, rx + 12, rx + rw - 12, sec.y + 34 + spacing, sec.y + sec.h - 10, spacing, pal.line, 1);
      }
      break;
    }

    case 'daily-planner': {
      ctx.fillStyle = pal.headerBg;
      drawRoundedRect(ctx, 32, 30, W - 64, 64, 8);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 32, 30, W - 64, 64, 8);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '700 14px sans-serif';
      ctx.fillText('PLANEJADOR DIÁRIO', 48, 58);
      ctx.font = '600 11px sans-serif';
      ctx.fillText('DATA: ____/____/______     OBJETIVO PRINCIPAL:', 48, 78);

      // Schedule left
      const lx = 32;
      const lw = 450;
      ctx.strokeStyle = pal.border;
      drawRoundedRect(ctx, lx, 110, lw, H - 142, 8);
      ctx.stroke();
      ctx.fillText('CRONOGRAMA POR HORA', lx + 14, 134);
      let hour = 7;
      for (let y = 148 + spacing; y < H - 40 && hour <= 22; y += Math.max(spacing, 28)) {
        ctx.strokeStyle = pal.line;
        ctx.beginPath();
        ctx.moveTo(lx + 12, y);
        ctx.lineTo(lx + lw - 12, y);
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.font = '600 10px monospace';
        ctx.fillText(`${String(hour).padStart(2, '0')}:00`, lx + 14, y - 5);
        hour++;
      }

      // Right column: Top 3 + Checklist + Notes
      const rx = lx + lw + 18;
      const rw = W - rx - 32;
      const blocks = [
        { title: 'TOP 3 PRIORIDADES', y: 110, h: 190 },
        { title: 'CHECKLIST DE TAREFAS', y: 316, h: 360 },
        { title: 'ANOTAÇÕES RÁPIDAS', y: 692, h: H - 724 },
      ];
      for (const b of blocks) {
        ctx.strokeStyle = pal.border;
        drawRoundedRect(ctx, rx, b.y, rw, b.h, 8);
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.font = '600 11px sans-serif';
        ctx.fillText(b.title, rx + 14, b.y + 24);
        drawRuledSegment(ctx, rx + 14, rx + rw - 14, b.y + 34 + spacing, b.y + b.h - 10, spacing, pal.line, 1);
      }
      break;
    }

    case 'weekly-planner': {
      ctx.fillStyle = pal.headerBg;
      drawRoundedRect(ctx, 32, 28, W - 64, 56, 8);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 32, 28, W - 64, 56, 8);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '700 14px sans-serif';
      ctx.fillText('PLANEJADOR SEMANAL', 48, 54);
      ctx.font = '600 11px sans-serif';
      ctx.fillText('SEMANA DE ____/____ A ____/____', W - 265, 54);

      const days = [
        'SEGUNDA-FEIRA',
        'TERÇA-FEIRA',
        'QUARTA-FEIRA',
        'QUINTA-FEIRA',
        'SEXTA-FEIRA',
        'SÁBADO',
        'DOMINGO',
        'METAS & REVISÕES',
      ];
      const padX = 32;
      const gap = 14;
      const cw = (W - padX * 2 - gap) / 2;
      const ch = (H - 100 - 28 - gap * 3) / 4;
      days.forEach((label, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = padX + col * (cw + gap);
        const y = 100 + row * (ch + gap);
        ctx.fillStyle = pal.headerBg;
        ctx.fillRect(x, y, cw, 32);
        ctx.strokeStyle = idx === 7 ? pal.accent : pal.border;
        drawRoundedRect(ctx, x, y, cw, ch, 8);
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.font = '600 11px sans-serif';
        ctx.fillText(label, x + 12, y + 21);
        drawRuledSegment(ctx, x + 10, x + cw - 10, y + 32 + spacing, y + ch - 8, spacing, pal.line, 1);
      });
      break;
    }

    case 'study-tracker': {
      ctx.fillStyle = pal.headerBg;
      drawRoundedRect(ctx, 32, 28, W - 64, 64, 8);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, 32, 28, W - 64, 64, 8);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '700 14px sans-serif';
      ctx.fillText('PLANNER DE ESTUDOS & METAS', 48, 56);
      ctx.font = '600 11px sans-serif';
      ctx.fillText('EDITAL / CONCURSO: ______________________    HORAS LÍQUIDAS: ____h____', 48, 78);

      // Top 3 cards
      const tw = (W - 64 - 24) / 3;
      ['FOCO DA SESSÃO', 'BLOCOS POMODORO', 'REVISÃO 24H · 7D · 30D'].forEach((title, i) => {
        const x = 32 + i * (tw + 12);
        ctx.strokeStyle = pal.border;
        drawRoundedRect(ctx, x, 108, tw, 128, 8);
        ctx.stroke();
        ctx.fillStyle = pal.text;
        ctx.font = '600 10px sans-serif';
        ctx.fillText(title, x + 12, 128);
        drawRuledSegment(ctx, x + 10, x + tw - 10, 140 + spacing, 228, spacing, pal.line, 1);
      });

      // Main study table
      ctx.strokeStyle = pal.border;
      drawRoundedRect(ctx, 32, 252, W - 64, 540, 8);
      ctx.stroke();
      ctx.fillStyle = pal.headerBg;
      ctx.fillRect(32, 252, W - 64, 34);
      ctx.fillStyle = pal.text;
      ctx.font = '600 11px sans-serif';
      ctx.fillText('MATÉRIA / ASSUNTO DO EDITAL', 46, 273);
      ctx.fillText('QUESTÕES', W - 290, 273);
      ctx.fillText('ACERTOS', W - 190, 273);
      ctx.fillText('STATUS', W - 100, 273);
      drawRuledSegment(ctx, 32, W - 32, 286 + spacing, 784, spacing, pal.line, 1);

      // Bottom error log
      ctx.strokeStyle = pal.border;
      drawRoundedRect(ctx, 32, 808, W - 64, H - 838, 8);
      ctx.stroke();
      ctx.fillText('CADERNO DE ERROS & PONTOS DE REVISÃO', 46, 830);
      drawRuledSegment(ctx, 44, W - 44, 842 + spacing, H - 38, spacing, pal.line, 1);
      break;
    }

    case 'diary': {
      ctx.fillStyle = pal.headerBg;
      drawRoundedRect(ctx, 32, 30, W - 64, 72, 8);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      drawRoundedRect(ctx, 32, 30, W - 64, 72, 8);
      ctx.stroke();
      ctx.fillStyle = pal.text;
      ctx.font = '700 14px sans-serif';
      ctx.fillText('DIÁRIO DE ESTUDOS & REFLEXÃO', 48, 60);
      ctx.font = '600 11px sans-serif';
      ctx.fillText('DATA: ____/____/______     NÍVEL DE FOCO:  ○  ○  ○  ○  ○', 48, 84);

      drawRuledSegment(ctx, 40, W - 40, 118 + spacing, H - 195, spacing, pal.line, 1.05);

      ctx.strokeStyle = pal.accent;
      drawRoundedRect(ctx, 32, H - 175, W - 64, 145, 8);
      ctx.stroke();
      ctx.fillText('CONQUISTAS DO DIA & PRÓXIMO PASSO', 48, H - 152);
      drawRuledSegment(ctx, 44, W - 44, H - 140 + spacing, H - 38, spacing, pal.line, 1);
      break;
    }
  }

  ctx.restore();
}
