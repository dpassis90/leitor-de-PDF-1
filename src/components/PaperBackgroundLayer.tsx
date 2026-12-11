import React, { useMemo } from 'react';
import {
  getPaperPalette,
  PAPER_LOGICAL_HEIGHT,
  PAPER_LOGICAL_WIDTH,
} from '../lib/paperTemplates';
import { clampPaperSpacing, type PaperStyle } from '../types/study';

interface PaperBackgroundLayerProps {
  paperStyle: PaperStyle;
  paperSpacing?: number;
  pageBgColor?: string;
  dark?: boolean;
  overlayMode?: boolean;
  className?: string;
}

function ruledLinesY(yStart: number, yEnd: number, step: number): number[] {
  const ys: number[] = [];
  for (let y = yStart; y <= yEnd; y += step) {
    ys.push(y);
  }
  return ys;
}

export const PaperBackgroundLayer: React.FC<PaperBackgroundLayerProps> = ({
  paperStyle,
  paperSpacing,
  pageBgColor,
  dark = false,
  overlayMode = false,
  className = '',
}) => {
  const spacing = clampPaperSpacing(paperSpacing, paperStyle);
  const pal = getPaperPalette(paperStyle, dark, overlayMode, pageBgColor);

  const W = PAPER_LOGICAL_WIDTH;
  const H = PAPER_LOGICAL_HEIGHT;

  const gridCols = useMemo(() => {
    const xs: number[] = [];
    for (let x = spacing; x < W; x += spacing) xs.push(x);
    return xs;
  }, [spacing]);

  const gridRows = useMemo(() => {
    const ys: number[] = [];
    for (let y = spacing; y < H; y += spacing) ys.push(y);
    return ys;
  }, [spacing]);

  if (overlayMode && paperStyle === 'blank') {
    return null;
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ backgroundColor: overlayMode ? 'transparent' : pal.bg }}
    >
      {/* 1. Folha em Branco */}
      {paperStyle === 'blank' && <rect x={0} y={0} width={W} height={H} fill={pal.bg} />}

      {/* 2 & 3. Pautada / Kraft Creme */}
      {(paperStyle === 'lined' || paperStyle === 'kraft') &&
        ruledLinesY(spacing, H - 10, spacing).map((y) => (
          <line key={y} x1={0} y1={y} x2={W} y2={y} stroke={pal.line} strokeWidth={1.1} />
        ))}

      {/* 4. Estilo Caderno */}
      {paperStyle === 'notebook' && (
        <>
          <rect x={0} y={0} width={W} height={76} fill={pal.headerBg} />
          <line x1={0} y1={76} x2={W} y2={76} stroke={pal.border} strokeWidth={1.2} />
          <text x={112} y={34} fill={pal.text} fontSize={12} fontWeight={600}>
            TÍTULO / DISCIPLINA:
          </text>
          <text x={W - 210} y={34} fill={pal.text} fontSize={12} fontWeight={600}>
            DATA: ____/____/______
          </text>
          <line x1={112} y1={56} x2={W - 230} y2={56} stroke={pal.line} strokeWidth={1} />
          {ruledLinesY(76 + spacing, H - 12, spacing).map((y) => (
            <line key={y} x1={0} y1={y} x2={W} y2={y} stroke={pal.line} strokeWidth={1.05} />
          ))}
          <line x1={88} y1={0} x2={88} y2={H} stroke={pal.marginRed} strokeWidth={1.3} />
          <line x1={94} y1={0} x2={94} y2={H} stroke={pal.marginRed} strokeWidth={1.3} />
        </>
      )}

      {/* 5. Estilo Oxford */}
      {paperStyle === 'oxford' && (
        <>
          <rect x={34} y={34} width={W - 68} height={62} rx={8} fill={pal.headerBg} />
          {(() => {
            const mx = 34;
            const my = 34;
            const fw = W - 68;
            const fh = H - 68;
            const headerH = 62;
            const xs: number[] = [];
            for (let x = mx + spacing; x < mx + fw; x += spacing) xs.push(x);
            const ys: number[] = [];
            for (let y = my + headerH + spacing; y < my + fh; y += spacing) ys.push(y);
            return (
              <>
                {xs.map((x) => (
                  <line
                    key={`ox-${x}`}
                    x1={x}
                    y1={my + headerH}
                    x2={x}
                    y2={my + fh}
                    stroke={pal.lineMuted}
                    strokeWidth={0.95}
                  />
                ))}
                {ys.map((y) => (
                  <line
                    key={`oy-${y}`}
                    x1={mx}
                    y1={y}
                    x2={mx + fw}
                    y2={y}
                    stroke={pal.lineMuted}
                    strokeWidth={0.95}
                  />
                ))}
              </>
            );
          })()}
          <rect
            x={34}
            y={34}
            width={W - 68}
            height={H - 68}
            rx={10}
            fill="none"
            stroke={pal.accent}
            strokeWidth={2}
          />
          <line x1={34} y1={96} x2={W - 34} y2={96} stroke={pal.accent} strokeWidth={1.6} />
          <line
            x1={W - 34 - 175}
            y1={34}
            x2={W - 34 - 175}
            y2={96}
            stroke={pal.accent}
            strokeWidth={1.4}
          />
          <text x={48} y={56} fill={pal.text} fontSize={11} fontWeight={600}>
            TEMA / ASSUNTO
          </text>
          <text x={W - 194} y={56} fill={pal.text} fontSize={11} fontWeight={600}>
            DATA
          </text>
          <text x={W - 90} y={56} fill={pal.text} fontSize={11} fontWeight={600}>
            PÁG.
          </text>
        </>
      )}

      {/* 6. Bloco de Notas */}
      {paperStyle === 'notepad' && (
        <>
          <rect x={0} y={0} width={W} height={10} fill={pal.accent} />
          <rect x={0} y={10} width={W} height={68} fill={pal.headerBg} />
          <text x={40} y={44} fill={pal.text} fontSize={12} fontWeight={700}>
            BLOCO DE NOTAS
          </text>
          <text x={W - 190} y={44} fill={pal.text} fontSize={11} fontWeight={600}>
            DATA: ____/____/____
          </text>
          {Array.from({ length: Math.floor((W - 48) / 22) }).map((_, i) => (
            <circle key={i} cx={28 + i * 22} cy={78} r={2.2} fill={pal.border} />
          ))}
          {ruledLinesY(78 + spacing, H - 16, spacing).map((y) => (
            <line key={y} x1={32} y1={y} x2={W - 32} y2={y} stroke={pal.line} strokeWidth={1.05} />
          ))}
        </>
      )}

      {/* 7. Em Grade (Quadriculado) */}
      {paperStyle === 'grid' && (
        <>
          {gridCols.map((x) => (
            <line key={`gx-${x}`} x1={x} y1={0} x2={x} y2={H} stroke={pal.line} strokeWidth={1} />
          ))}
          {gridRows.map((y) => (
            <line key={`gy-${y}`} x1={0} y1={y} x2={W} y2={y} stroke={pal.line} strokeWidth={1} />
          ))}
        </>
      )}

      {/* 8. Com Pontos (Pontilhado via <pattern> para ultra performance) */}
      {paperStyle === 'dotted' && (
        <>
          <defs>
            <pattern
              id={`dots-${spacing}-${dark ? 'd' : 'l'}-${overlayMode ? 'o' : 's'}`}
              width={spacing}
              height={spacing}
              patternUnits="userSpaceOnUse"
            >
              <circle cx={spacing / 2} cy={spacing / 2} r={1.5} fill={pal.dot} />
            </pattern>
          </defs>
          <rect
            x={0}
            y={0}
            width={W}
            height={H}
            fill={`url(#dots-${spacing}-${dark ? 'd' : 'l'}-${overlayMode ? 'o' : 's'})`}
          />
        </>
      )}

      {/* 9. Grade Técnica / Engenharia */}
      {paperStyle === 'isometric' && (
        <>
          <defs>
            <pattern
              id={`tech-${spacing}-${dark ? 'd' : 'l'}-${overlayMode ? 'o' : 's'}`}
              width={spacing}
              height={spacing}
              patternUnits="userSpaceOnUse"
            >
              <line
                x1={spacing / 2}
                y1={0}
                x2={spacing / 2}
                y2={spacing}
                stroke={pal.lineMuted}
                strokeWidth={0.65}
              />
              <line
                x1={0}
                y1={spacing / 2}
                x2={spacing}
                y2={spacing / 2}
                stroke={pal.lineMuted}
                strokeWidth={0.65}
              />
              <path
                d={`M ${spacing} 0 L 0 0 0 ${spacing}`}
                fill="none"
                stroke={pal.line}
                strokeWidth={1.15}
              />
            </pattern>
          </defs>
          <rect
            x={32}
            y={32}
            width={W - 64}
            height={H - 64}
            fill={`url(#tech-${spacing}-${dark ? 'd' : 'l'}-${overlayMode ? 'o' : 's'})`}
            stroke={pal.accent}
            strokeWidth={1.6}
          />
          <rect
            x={W - 262}
            y={H - 84}
            width={230}
            height={52}
            fill={overlayMode ? 'transparent' : pal.bg}
            stroke={pal.accent}
            strokeWidth={1.3}
          />
          <text x={W - 248} y={H - 62} fill={pal.text} fontSize={10} fontWeight={600}>
            ESCALA / PROJETO / DATA
          </text>
        </>
      )}

      {/* 10. Método Cornell */}
      {paperStyle === 'cornell' && (
        <>
          <rect x={0} y={0} width={W} height={82} fill={pal.headerBg} />
          <line x1={0} y1={82} x2={W} y2={82} stroke={pal.border} strokeWidth={1.4} />
          <line
            x1={0}
            y1={H - 170}
            x2={W}
            y2={H - 170}
            stroke={pal.border}
            strokeWidth={1.4}
          />
          {ruledLinesY(82 + spacing, H - 175, spacing).map((y) => (
            <line key={`c1-${y}`} x1={28} y1={y} x2={W - 28} y2={y} stroke={pal.line} strokeWidth={1} />
          ))}
          {ruledLinesY(H - 170 + spacing, H - 18, spacing).map((y) => (
            <line key={`c2-${y}`} x1={28} y1={y} x2={W - 28} y2={y} stroke={pal.line} strokeWidth={1} />
          ))}
          <line x1={215} y1={82} x2={215} y2={H - 170} stroke={pal.marginRed} strokeWidth={1.6} />
          <text x={28} y={34} fill={pal.text} fontSize={11} fontWeight={600}>
            TÓPICO / DISCIPLINA
          </text>
          <text x={W - 175} y={34} fill={pal.text} fontSize={11} fontWeight={600}>
            DATA: ___/___/___
          </text>
          <text x={28} y={102} fill={pal.text} fontSize={11} fontWeight={600}>
            PALAVRAS-CHAVE
          </text>
          <text x={234} y={102} fill={pal.text} fontSize={11} fontWeight={600}>
            ANOTAÇÕES PRINCIPAIS
          </text>
          <text x={28} y={H - 150} fill={pal.text} fontSize={11} fontWeight={600}>
            SÍNTESE / RESUMO
          </text>
        </>
      )}

      {/* 11. Duas Colunas */}
      {paperStyle === 'two-column' && (
        <>
          <rect x={28} y={28} width={W - 56} height={48} fill={pal.headerBg} />
          <rect
            x={28}
            y={28}
            width={W - 56}
            height={H - 56}
            fill="none"
            stroke={pal.border}
            strokeWidth={1.4}
          />
          {ruledLinesY(76 + spacing, H - 32, spacing).map((y) => (
            <line key={y} x1={28} y1={y} x2={W - 28} y2={y} stroke={pal.line} strokeWidth={1} />
          ))}
          <line x1={W / 2} y1={28} x2={W / 2} y2={H - 28} stroke={pal.accent} strokeWidth={1.6} />
          <text x={44} y={56} fill={pal.text} fontSize={11} fontWeight={600}>
            COLUNA A · CONCEITO / PERGUNTA
          </text>
          <text x={W / 2 + 18} y={56} fill={pal.text} fontSize={11} fontWeight={600}>
            COLUNA B · DEFINIÇÃO / RESPOSTA
          </text>
        </>
      )}

      {/* 12. Fichas de Revisão */}
      {paperStyle === 'flashcards' &&
        (() => {
          const pad = 34;
          const gap = 22;
          const cw = (W - pad * 2 - gap) / 2;
          const ch = (H - pad * 2 - gap) / 2;
          const cards: React.ReactNode[] = [];
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 2; col++) {
              const x = pad + col * (cw + gap);
              const y = pad + row * (ch + gap);
              cards.push(
                <g key={`${row}-${col}`}>
                  <rect x={x} y={y} width={cw} height={44} rx={8} fill={pal.headerBg} />
                  <rect
                    x={x}
                    y={y}
                    width={cw}
                    height={ch}
                    rx={10}
                    fill="none"
                    stroke={pal.accent}
                    strokeWidth={1.5}
                  />
                  <line x1={x} y1={y + 44} x2={x + cw} y2={y + 44} stroke={pal.accent} strokeWidth={1.2} />
                  {ruledLinesY(y + 44 + spacing, y + ch - 12, spacing).map((ly) => (
                    <line
                      key={ly}
                      x1={x + 12}
                      y1={ly}
                      x2={x + cw - 12}
                      y2={ly}
                      stroke={pal.line}
                      strokeWidth={1}
                    />
                  ))}
                  <text x={x + 14} y={y + 27} fill={pal.text} fontSize={11} fontWeight={600}>
                    FICHA {row * 2 + col + 1} · TÓPICO
                  </text>
                </g>
              );
            }
          }
          return cards;
        })()}

      {/* 13. Agenda Escolar */}
      {paperStyle === 'school-agenda' &&
        (() => {
          const leftW = 480;
          const rx = 32 + leftW + 18;
          const rw = W - rx - 32;
          const sections = [
            { title: 'TAREFAS & LIÇÕES', y: 114, h: 360 },
            { title: 'PROVAS & TRABALHOS', y: 490, h: 280 },
            { title: 'LEMBRETES', y: 786, h: H - 818 },
          ];
          return (
            <>
              <rect
                x={32}
                y={30}
                width={W - 64}
                height={68}
                rx={8}
                fill={pal.headerBg}
                stroke={pal.accent}
                strokeWidth={1.6}
              />
              <text x={48} y={60} fill={pal.text} fontSize={14} fontWeight={700}>
                AGENDA ESCOLAR
              </text>
              <text x={48} y={82} fill={pal.text} fontSize={11} fontWeight={600}>
                DATA: ____/____/______     SEG   TER   QUA   QUI   SEX   SÁB
              </text>
              <rect
                x={32}
                y={114}
                width={leftW}
                height={H - 146}
                rx={8}
                fill="none"
                stroke={pal.border}
                strokeWidth={1.3}
              />
              <text x={48} y={138} fill={pal.text} fontSize={11} fontWeight={600}>
                AULAS / DISCIPLINAS DO DIA
              </text>
              {ruledLinesY(150 + spacing, H - 42, spacing).map((y) => (
                <line
                  key={`ag-${y}`}
                  x1={44}
                  y1={y}
                  x2={32 + leftW - 12}
                  y2={y}
                  stroke={pal.line}
                  strokeWidth={1}
                />
              ))}
              {sections.map((sec) => (
                <g key={sec.title}>
                  <rect
                    x={rx}
                    y={sec.y}
                    width={rw}
                    height={sec.h}
                    rx={8}
                    fill="none"
                    stroke={pal.border}
                    strokeWidth={1.3}
                  />
                  <text x={rx + 14} y={sec.y + 24} fill={pal.text} fontSize={11} fontWeight={600}>
                    {sec.title}
                  </text>
                  {ruledLinesY(sec.y + 34 + spacing, sec.y + sec.h - 10, spacing).map((y) => (
                    <line
                      key={`${sec.title}-${y}`}
                      x1={rx + 12}
                      y1={y}
                      x2={rx + rw - 12}
                      y2={y}
                      stroke={pal.line}
                      strokeWidth={1}
                    />
                  ))}
                </g>
              ))}
            </>
          );
        })()}

      {/* 14. Planejador Diário */}
      {paperStyle === 'daily-planner' &&
        (() => {
          const lx = 32;
          const lw = 450;
          const rx = lx + lw + 18;
          const rw = W - rx - 32;
          const stepH = Math.max(spacing, 28);
          const hourRows = ruledLinesY(148 + spacing, H - 40, stepH).slice(0, 16);
          const blocks = [
            { title: 'TOP 3 PRIORIDADES', y: 110, h: 190 },
            { title: 'CHECKLIST DE TAREFAS', y: 316, h: 360 },
            { title: 'ANOTAÇÕES RÁPIDAS', y: 692, h: H - 724 },
          ];
          return (
            <>
              <rect
                x={32}
                y={30}
                width={W - 64}
                height={64}
                rx={8}
                fill={pal.headerBg}
                stroke={pal.accent}
                strokeWidth={1.5}
              />
              <text x={48} y={58} fill={pal.text} fontSize={14} fontWeight={700}>
                PLANEJADOR DIÁRIO
              </text>
              <text x={48} y={78} fill={pal.text} fontSize={11} fontWeight={600}>
                DATA: ____/____/______     OBJETIVO PRINCIPAL:
              </text>
              <rect
                x={lx}
                y={110}
                width={lw}
                height={H - 142}
                rx={8}
                fill="none"
                stroke={pal.border}
                strokeWidth={1.3}
              />
              <text x={lx + 14} y={134} fill={pal.text} fontSize={11} fontWeight={600}>
                CRONOGRAMA POR HORA
              </text>
              {hourRows.map((y, idx) => (
                <g key={y}>
                  <line x1={lx + 12} y1={y} x2={lx + lw - 12} y2={y} stroke={pal.line} strokeWidth={1} />
                  <text x={lx + 14} y={y - 5} fill={pal.text} fontSize={10} fontFamily="monospace" fontWeight={600}>
                    {String(7 + idx).padStart(2, '0')}:00
                  </text>
                </g>
              ))}
              {blocks.map((b) => (
                <g key={b.title}>
                  <rect
                    x={rx}
                    y={b.y}
                    width={rw}
                    height={b.h}
                    rx={8}
                    fill="none"
                    stroke={pal.border}
                    strokeWidth={1.3}
                  />
                  <text x={rx + 14} y={b.y + 24} fill={pal.text} fontSize={11} fontWeight={600}>
                    {b.title}
                  </text>
                  {ruledLinesY(b.y + 34 + spacing, b.y + b.h - 10, spacing).map((y) => (
                    <line
                      key={`${b.title}-${y}`}
                      x1={rx + 14}
                      y1={y}
                      x2={rx + rw - 14}
                      y2={y}
                      stroke={pal.line}
                      strokeWidth={1}
                    />
                  ))}
                </g>
              ))}
            </>
          );
        })()}

      {/* 15. Planejador Semanal */}
      {paperStyle === 'weekly-planner' &&
        (() => {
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
          return (
            <>
              <rect
                x={32}
                y={28}
                width={W - 64}
                height={56}
                rx={8}
                fill={pal.headerBg}
                stroke={pal.accent}
                strokeWidth={1.5}
              />
              <text x={48} y={54} fill={pal.text} fontSize={14} fontWeight={700}>
                PLANEJADOR SEMANAL
              </text>
              <text x={W - 265} y={54} fill={pal.text} fontSize={11} fontWeight={600}>
                SEMANA DE ____/____ A ____/____
              </text>
              {days.map((label, idx) => {
                const col = idx % 2;
                const row = Math.floor(idx / 2);
                const x = padX + col * (cw + gap);
                const y = 100 + row * (ch + gap);
                return (
                  <g key={label}>
                    <rect x={x} y={y} width={cw} height={32} rx={6} fill={pal.headerBg} />
                    <rect
                      x={x}
                      y={y}
                      width={cw}
                      height={ch}
                      rx={8}
                      fill="none"
                      stroke={idx === 7 ? pal.accent : pal.border}
                      strokeWidth={1.3}
                    />
                    <text x={x + 12} y={y + 21} fill={pal.text} fontSize={11} fontWeight={600}>
                      {label}
                    </text>
                    {ruledLinesY(y + 32 + spacing, y + ch - 8, spacing).map((ly) => (
                      <line
                        key={`${label}-${ly}`}
                        x1={x + 10}
                        y1={ly}
                        x2={x + cw - 10}
                        y2={ly}
                        stroke={pal.line}
                        strokeWidth={1}
                      />
                    ))}
                  </g>
                );
              })}
            </>
          );
        })()}

      {/* 16. Planner de Estudos & Metas */}
      {paperStyle === 'study-tracker' &&
        (() => {
          const tw = (W - 64 - 24) / 3;
          const cards = ['FOCO DA SESSÃO', 'BLOCOS POMODORO', 'REVISÃO 24H · 7D · 30D'];
          return (
            <>
              <rect
                x={32}
                y={28}
                width={W - 64}
                height={64}
                rx={8}
                fill={pal.headerBg}
                stroke={pal.accent}
                strokeWidth={1.5}
              />
              <text x={48} y={56} fill={pal.text} fontSize={14} fontWeight={700}>
                PLANNER DE ESTUDOS &amp; METAS
              </text>
              <text x={48} y={78} fill={pal.text} fontSize={11} fontWeight={600}>
                EDITAL / CONCURSO: ______________________    HORAS LÍQUIDAS: ____h____
              </text>
              {cards.map((title, i) => {
                const x = 32 + i * (tw + 12);
                return (
                  <g key={title}>
                    <rect
                      x={x}
                      y={108}
                      width={tw}
                      height={128}
                      rx={8}
                      fill="none"
                      stroke={pal.border}
                      strokeWidth={1.3}
                    />
                    <text x={x + 12} y={128} fill={pal.text} fontSize={10} fontWeight={600}>
                      {title}
                    </text>
                    {ruledLinesY(140 + spacing, 228, spacing).map((ly) => (
                      <line
                        key={`${title}-${ly}`}
                        x1={x + 10}
                        y1={ly}
                        x2={x + tw - 10}
                        y2={ly}
                        stroke={pal.line}
                        strokeWidth={1}
                      />
                    ))}
                  </g>
                );
              })}
              <rect x={32} y={252} width={W - 64} height={34} rx={6} fill={pal.headerBg} />
              <rect
                x={32}
                y={252}
                width={W - 64}
                height={540}
                rx={8}
                fill="none"
                stroke={pal.border}
                strokeWidth={1.3}
              />
              <text x={46} y={273} fill={pal.text} fontSize={11} fontWeight={600}>
                MATÉRIA / ASSUNTO DO EDITAL
              </text>
              <text x={W - 290} y={273} fill={pal.text} fontSize={11} fontWeight={600}>
                QUESTÕES
              </text>
              <text x={W - 190} y={273} fill={pal.text} fontSize={11} fontWeight={600}>
                ACERTOS
              </text>
              <text x={W - 100} y={273} fill={pal.text} fontSize={11} fontWeight={600}>
                STATUS
              </text>
              {ruledLinesY(286 + spacing, 784, spacing).map((ly) => (
                <line key={`st-${ly}`} x1={32} y1={ly} x2={W - 32} y2={ly} stroke={pal.line} strokeWidth={1} />
              ))}
              <rect
                x={32}
                y={808}
                width={W - 64}
                height={H - 838}
                rx={8}
                fill="none"
                stroke={pal.border}
                strokeWidth={1.3}
              />
              <text x={46} y={830} fill={pal.text} fontSize={11} fontWeight={600}>
                CADERNO DE ERROS &amp; PONTOS DE REVISÃO
              </text>
              {ruledLinesY(842 + spacing, H - 38, spacing).map((ly) => (
                <line key={`err-${ly}`} x1={44} y1={ly} x2={W - 44} y2={ly} stroke={pal.line} strokeWidth={1} />
              ))}
            </>
          );
        })()}

      {/* 17. Diário de Estudos */}
      {paperStyle === 'diary' && (
        <>
          <rect
            x={32}
            y={30}
            width={W - 64}
            height={72}
            rx={8}
            fill={pal.headerBg}
            stroke={pal.border}
            strokeWidth={1.3}
          />
          <text x={48} y={60} fill={pal.text} fontSize={14} fontWeight={700}>
            DIÁRIO DE ESTUDOS &amp; REFLEXÃO
          </text>
          <text x={48} y={84} fill={pal.text} fontSize={11} fontWeight={600}>
            DATA: ____/____/______     NÍVEL DE FOCO:   ○   ○   ○   ○   ○
          </text>
          {ruledLinesY(118 + spacing, H - 195, spacing).map((y) => (
            <line key={`dy-${y}`} x1={40} y1={y} x2={W - 40} y2={y} stroke={pal.line} strokeWidth={1.05} />
          ))}
          <rect
            x={32}
            y={H - 175}
            width={W - 64}
            height={145}
            rx={8}
            fill="none"
            stroke={pal.accent}
            strokeWidth={1.4}
          />
          <text x={48} y={H - 152} fill={pal.text} fontSize={11} fontWeight={600}>
            CONQUISTAS DO DIA &amp; PRÓXIMO PASSO
          </text>
          {ruledLinesY(H - 140 + spacing, H - 38, spacing).map((y) => (
            <line key={`dr-${y}`} x1={44} y1={y} x2={W - 44} y2={y} stroke={pal.line} strokeWidth={1} />
          ))}
        </>
      )}
    </svg>
  );
};
