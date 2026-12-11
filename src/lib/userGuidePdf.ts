import { jsPDF } from 'jspdf';

type IllustrationKind =
  | 'layout-map'
  | 'home-cloud'
  | 'pen-nibs'
  | 'highlighter'
  | 'eraser'
  | 'spen-live'
  | 'shape-2d'
  | 'audio-pin'
  | 'postit-textbox'
  | 'bookmark'
  | 'hyperlink'
  | 'format-painter'
  | 'snip-ocr'
  | 'stopwatch'
  | 'ai-mascot'
  | 'ai-generator'
  | 'page-view-print'
  | 'spen-tips'
  | 'pdf-search'
  | 'context-2s'
  | 'backup-zip';

interface GuideToolEntry {
  title: string;
  category: string;
  illustration: IllustrationKind;
  summary: string;
  steps: string[];
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawToolIllustration(kind: IllustrationKind): string {
  const w = 360;
  const h = 210;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean subtle card background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  roundRect(ctx, 4, 4, w - 8, h - 8, 12);
  ctx.stroke();

  const drawText = (
    text: string,
    x: number,
    y: number,
    size = 11,
    color = '#0f172a',
    bold = false
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold ' : ''}${size}px sans-serif`;
    ctx.fillText(text, x, y);
  };

  switch (kind) {
    case 'layout-map': {
      // Mini wireframe of Caderno Studio layout
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(14, 14, w - 28, 22);
      drawText('1. Cabecalho (Marca + Ocultar Barra)', 20, 29, 10, '#1e293b', true);

      // Left sidebar
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(14, 40, 74, 154);
      drawText('2. Menu', 22, 62, 10, '#1d4ed8', true);
      drawText('Lateral', 22, 75, 10, '#1d4ed8', true);
      drawText('(Pastas)', 22, 89, 9, '#334155');

      // Tabs
      ctx.fillStyle = '#ede9fe';
      ctx.fillRect(92, 40, w - 106, 20);
      drawText('3. Barra de Abas (PDFs, Marcadores, Gravacoes)', 98, 54, 9.5, '#6d28d9', true);

      // Toolbar
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(92, 64, w - 106, 22);
      drawText('4. Barra de Ferramentas do PDF (Menu de Tarefas)', 98, 79, 9.5, '#92400e', true);

      // Canvas area
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.fillRect(92, 90, 202, 78);
      ctx.strokeRect(92, 90, 202, 78);
      drawText('5. Area do Documento', 102, 108, 10, '#0f172a', true);
      drawText('Editor Texto / Folha Stylus', 102, 123, 9, '#475569');

      // Right dock
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(298, 90, 48, 78);
      drawText('6. Abas', 301, 108, 8.5, '#334155', true);
      drawText('Dir.', 304, 120, 8.5, '#334155');

      // Footer & Mascot
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(92, 172, 180, 22);
      drawText('7. Rodape Zoom/Pagina', 98, 187, 9.5, '#0369a1', true);
      ctx.fillStyle = '#720b98';
      ctx.beginPath();
      ctx.arc(322, 182, 14, 0, Math.PI * 2);
      ctx.fill();
      drawText('IA', 316, 186, 9.5, '#ffffff', true);
      break;
    }

    case 'home-cloud': {
      // Android folder cards + cloud sync badges (blue/yellow/gray)
      const drawFolder = (x: number, y: number, color: string, label: string, syncColor: string, syncTxt: string) => {
        ctx.fillStyle = color;
        roundRect(ctx, x, y, 64, 16, 4);
        ctx.fill();
        roundRect(ctx, x, y + 8, 92, 54, 8);
        ctx.fill();
        drawText(label, x + 8, y + 36, 10, '#ffffff', true);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x + 76, y + 22, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = syncColor;
        ctx.beginPath();
        ctx.arc(x + 76, y + 22, 5.5, 0, Math.PI * 2);
        ctx.fill();
        drawText(syncTxt, x, y + 76, 9, '#334155', true);
      };
      drawFolder(22, 26, '#2563eb', 'Direito', '#2563eb', 'Azul = Nuvem OK');
      drawFolder(134, 26, '#d97706', 'Biologia', '#f59e0b', 'Amarelo = Pendente');
      drawFolder(246, 26, '#475569', 'Rascunho', '#94a3b8', 'Cinza = Local');

      ctx.fillStyle = '#ede9fe';
      roundRect(ctx, 22, 126, 316, 62, 10);
      ctx.fill();
      drawText('Historico: Ultimos 10 PDFs modificados', 34, 148, 11, '#5b21b6', true);
      drawText('Pasta Arquivos + Botao Voltar + Modo de Exibicao', 34, 168, 10, '#475569');
      break;
    }

    case 'pen-nibs': {
      // 3 strokes: Caneta, Lápis, Pincel
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      drawText('Caneta (firme)', 30, 44, 10.5, '#1d4ed8', true);
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(135, 40);
      ctx.bezierCurveTo(185, 22, 235, 58, 315, 36);
      ctx.stroke();

      drawText('Lapis (textura)', 30, 96, 10.5, '#334155', true);
      ctx.strokeStyle = 'rgba(51,65,85,0.75)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([2, 1]);
      ctx.beginPath();
      ctx.moveTo(135, 92);
      ctx.bezierCurveTo(185, 76, 235, 108, 315, 88);
      ctx.stroke();
      ctx.setLineDash([]);

      drawText('Pincel (pressao)', 30, 148, 10.5, '#720b98', true);
      ctx.strokeStyle = 'rgba(114,11,152,0.82)';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(135, 144);
      ctx.bezierCurveTo(185, 125, 235, 162, 315, 140);
      ctx.stroke();
      drawText('2o clique no atalho abre Cor, Espessura e Pressao', 32, 178, 9.5, '#64748b');
      break;
    }

    case 'highlighter': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      drawText('Art. 5o Todos sao iguais perante a lei', 34, 52, 12, '#1e293b', true);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.fillRect(32, 38, 250, 20);
      drawText('Modo Reto / Faixa', 34, 76, 9.5, '#a16207', true);

      drawText('Grifo continuo livre à mao com S-Pen', 34, 114, 12, '#1e293b', true);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(34, 109);
      ctx.quadraticCurveTo(160, 116, 290, 107);
      ctx.stroke();
      drawText('Modo Continuo (S-Pen suave) + Atras do texto', 34, 138, 9.5, '#0369a1', true);

      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.fillRect(32, 152, 220, 22);
      drawText('Bloco Retangular para paragrafos', 38, 167, 10, '#15803d', true);
      break;
    }

    case 'eraser': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(45, 75);
      ctx.quadraticCurveTo(115, 45, 170, 90);
      ctx.stroke();
      ctx.setLineDash([]);

      // Eraser icon
      ctx.save();
      ctx.translate(155, 65);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#fda4af';
      roundRect(ctx, -18, -10, 36, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#be123c';
      ctx.stroke();
      ctx.restore();

      drawText('Modo Traco: apaga a linha inteira ao tocar', 34, 135, 10.5, '#0f172a', true);
      drawText('Modo Area: apaga apenas onde a borracha passa', 34, 156, 10.5, '#475569');
      drawText('Alvo: Caneta, Grifo ou Ambos', 34, 176, 10, '#be123c', true);
      break;
    }

    case 'spen-live': {
      // Left handwriting box -> arrow -> Right converted formatted textbox
      ctx.fillStyle = '#eff6ff';
      ctx.strokeStyle = '#3b82f6';
      roundRect(ctx, 18, 28, 140, 148, 10);
      ctx.fill();
      ctx.stroke();
      drawText('Campo S-Pen (Mao)', 30, 48, 10.5, '#1d4ed8', true);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, 85);
      ctx.bezierCurveTo(44, 65, 58, 105, 76, 78);
      ctx.bezierCurveTo(92, 62, 108, 102, 132, 82);
      ctx.stroke();
      drawText('Scroll lateral/vertical', 28, 158, 9, '#475569');

      // Arrow
      ctx.fillStyle = '#720b98';
      drawText('>>>', 166, 106, 14, '#720b98', true);

      // Right converted textbox
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#720b98';
      roundRect(ctx, 202, 28, 140, 148, 10);
      ctx.fill();
      ctx.stroke();
      drawText('Caixa de Texto', 216, 48, 10.5, '#720b98', true);
      drawText('"Principio da', 216, 78, 11, '#0f172a', true);
      drawText('Legalidade..."', 216, 95, 11, '#0f172a', true);
      drawText('Fonte, cor e tamanho', 216, 142, 9.5, '#475569');
      drawText('editaveis no PDF', 216, 156, 9.5, '#475569');
      break;
    }

    case 'shape-2d': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      // Rough circle -> crisp 2D circle
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(82, 85, 34, 28, 0.15, 0, Math.PI * 2);
      ctx.stroke();
      drawText('Risco S-Pen', 52, 134, 10, '#64748b');

      drawText('->', 150, 90, 16, '#1d4ed8', true);

      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(232, 85, 32, 0, Math.PI * 2);
      ctx.stroke();
      drawText('Forma 2D Limpa', 194, 134, 10, '#1d4ed8', true);
      drawText('+ Figurinhas 2D prontas (setas, icones, carinhas)', 34, 168, 9.5, '#475569');
      break;
    }

    case 'audio-pin': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      // Pin icon on PDF text
      ctx.fillStyle = '#fee2e2';
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(62, 68, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawText('MIC', 50, 72, 10, '#dc2626', true);
      drawText('Trecho do PDF explicado...', 92, 72, 11, '#1e293b', true);

      // Action bar
      ctx.fillStyle = '#f1f5f9';
      roundRect(ctx, 32, 104, 296, 36, 8);
      ctx.fill();
      drawText('Play  |  Pause  |  Mover  |  Excluir', 56, 126, 11, '#0f172a', true);
      drawText('Aba "Gravacoes": lista todos os audios para renomear', 34, 168, 9.5, '#475569');
      break;
    }

    case 'postit-textbox': {
      // Sticky note + rich text box
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#eab308';
      roundRect(ctx, 24, 30, 145, 135, 10);
      ctx.fill();
      ctx.stroke();
      drawText('Post-it Adesivo', 38, 54, 11, '#854d0e', true);
      drawText('Resumo rapido ao', 38, 78, 10, '#713f12');
      drawText('lado do paragrafo.', 38, 94, 10, '#713f12');
      drawText('Minimiza para icone', 38, 138, 9, '#a16207');

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2563eb';
      roundRect(ctx, 190, 30, 146, 135, 10);
      ctx.fill();
      ctx.stroke();
      drawText('Caixa de Texto', 204, 54, 11, '#1d4ed8', true);
      drawText('Cor de fundo, fonte,', 204, 78, 10, '#334155');
      drawText('tamanho e largura', 204, 94, 10, '#334155');
      drawText('totalmente editaveis.', 204, 110, 10, '#334155');
      break;
    }

    case 'bookmark': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, 20, 170, 170);
      // Small bookmark ribbon shape on page
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(155, 28);
      ctx.lineTo(181, 28);
      ctx.lineTo(181, 76);
      ctx.lineTo(168, 63);
      ctx.lineTo(155, 76);
      ctx.closePath();
      ctx.fill();
      drawText('Cap. 3 - Revisao', 36, 54, 10.5, '#0f172a', true);
      drawText('Tamanho, cor e', 36, 80, 9.5, '#475569');
      drawText('transparencia', 36, 94, 9.5, '#475569');
      drawText('ajustaveis!', 36, 108, 9.5, '#475569');

      // Side drawer
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#cbd5e1';
      ctx.fillRect(204, 20, 134, 170);
      ctx.strokeRect(204, 20, 134, 170);
      drawText('Lista Marcadores', 214, 42, 10, '#be123c', true);
      drawText('1. Cap. 3 - Revisao', 214, 68, 9.5, '#0f172a');
      drawText('2. Jurisprudencia', 214, 88, 9.5, '#0f172a');
      drawText('3. Formulas Chave', 214, 108, 9.5, '#0f172a');
      break;
    }

    case 'hyperlink': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      drawText('Leia o ', 36, 56, 12, '#1e293b');
      drawText('Artigo Completo (Abrir Site)', 84, 56, 12, '#2563eb', true);
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(84, 60);
      ctx.lineTo(260, 60);
      ctx.stroke();

      ctx.fillStyle = '#eff6ff';
      roundRect(ctx, 36, 84, 288, 84, 10);
      ctx.fill();
      drawText('Nome do Link: "Resumo em Video"', 50, 108, 10.5, '#1d4ed8', true);
      drawText('Destino: https://... ou link de aplicativo', 50, 128, 9.5, '#475569');
      drawText('Sem precisar exibir URL longa no texto!', 50, 148, 9.5, '#0f172a');
      break;
    }

    case 'format-painter': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      ctx.fillStyle = '#ede9fe';
      roundRect(ctx, 30, 32, 135, 58, 8);
      ctx.fill();
      drawText('Texto Modelo', 46, 58, 12, '#720b98', true);
      drawText('Negrito + Roxo', 46, 75, 9.5, '#5b21b6');

      drawText('Pincel ->', 173, 66, 11, '#0f172a', true);

      ctx.fillStyle = '#ede9fe';
      roundRect(ctx, 224, 32, 106, 58, 8);
      ctx.fill();
      drawText('Novo Trecho', 236, 58, 11.5, '#720b98', true);
      drawText('Copiado!', 236, 75, 9.5, '#5b21b6');

      drawText('Permanece ativo aplicando nos proximos textos', 34, 132, 10, '#0f172a', true);
      drawText('ate clicar no botao novamente para desativar.', 34, 152, 10, '#475569');
      break;
    }

    case 'snip-ocr': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      ctx.strokeStyle = '#2563eb';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, 150, 88);
      ctx.setLineDash([]);
      drawText('Regiao Recortada', 52, 82, 10.5, '#1d4ed8', true);

      drawText('Extrair OCR', 208, 54, 11, '#0f172a', true);
      drawText('Traduzir Texto', 208, 78, 11, '#059669', true);
      drawText('Salvar Imagem', 208, 102, 11, '#720b98', true);
      drawText('Arraste sobre qualquer trecho do PDF para capturar.', 36, 158, 9.5, '#475569');
      break;
    }

    case 'stopwatch': {
      ctx.fillStyle = '#720b98';
      roundRect(ctx, 32, 30, 144, 54, 12);
      ctx.fill();
      drawText('24:35', 68, 64, 20, '#ffffff', true);

      drawText('Progressivo ou Regressivo', 190, 48, 10.5, '#0f172a', true);
      drawText('Nome do registro + Alerta sonoro', 190, 68, 9.5, '#475569');

      ctx.fillStyle = '#f1f5f9';
      roundRect(ctx, 32, 104, 296, 72, 10);
      ctx.fill();
      drawText('Vinculado automaticamente ao PDF aberto:', 46, 128, 10, '#0f172a', true);
      drawText('Ultimo dia estudado + Total do PDF + Soma na Pasta', 46, 150, 10, '#720b98', true);
      break;
    }

    case 'ai-mascot': {
      // Friendly mascot circle + speech bubble
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(82, 95, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(68, 90, 4, 0, Math.PI * 2);
      ctx.arc(96, 90, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(82, 102, 10, 0, Math.PI);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#720b98';
      roundRect(ctx, 142, 32, 194, 134, 12);
      ctx.fill();
      ctx.stroke();
      drawText('Com ou Sem Mascote', 156, 58, 11, '#720b98', true);
      drawText('- Resumos e Mapas Mentais', 156, 82, 9.5, '#334155');
      drawText('- Explicar Exercicios / Tela', 156, 100, 9.5, '#334155');
      drawText('- 15 cabelos, 3 tamanhos,', 156, 118, 9.5, '#334155');
      drawText('  espectro de cor e profissoes', 156, 134, 9.5, '#334155');
      break;
    }

    case 'ai-generator': {
      // Input PDFs -> Prompt -> New PDF Tab to the right
      ctx.fillStyle = '#e0f2fe';
      roundRect(ctx, 22, 34, 92, 62, 8);
      ctx.fill();
      drawText('PDF 1 + PDF 2', 30, 68, 10, '#0369a1', true);

      ctx.fillStyle = '#f3e8ff';
      roundRect(ctx, 22, 106, 92, 60, 8);
      ctx.fill();
      drawText('Seu Prompt', 32, 140, 10, '#6b21a8', true);

      drawText('===>', 124, 106, 13, '#720b98', true);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#16a34a';
      roundRect(ctx, 174, 34, 162, 132, 10);
      ctx.fill();
      ctx.stroke();
      drawText('Nova Aba a Direita', 190, 60, 10.5, '#15803d', true);
      drawText('Apostila / Simulado /', 190, 88, 10, '#0f172a');
      drawText('Resumo Estruturado', 190, 104, 10, '#0f172a');
      drawText('pronto para anotar!', 190, 120, 10, '#0f172a');
      break;
    }

    case 'page-view-print': {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(20, 20, 320, 170);
      drawText('Temas: Claro, Creme, Escuro, Roxo (#720B98)', 32, 48, 10.5, '#720b98', true);
      drawText('Modos: Normal | Leitura | Tela Cheia (5s)', 32, 74, 10.5, '#0f172a', true);
      drawText('Orientacao: Celular | Horizontal | Vertical', 32, 100, 10.5, '#334155');
      drawText('Exportar: PDF completo, WhatsApp, Google Drive', 32, 126, 10.5, '#0369a1', true);
      drawText('Imprimir: Pre-visualizacao + Impressoes do PDF', 32, 152, 10.5, '#0f172a');
      break;
    }

    case 'spen-tips': {
      ctx.fillStyle = '#f5f3ff';
      roundRect(ctx, 20, 20, 320, 170, 10);
      ctx.fill();
      drawText('Dicas da Caneta S-Pen (Botao Lateral)', 32, 46, 11.5, '#6d28d9', true);
      drawText('2 cliques no botao  ->  Marca-texto', 32, 76, 10.5, '#0f172a', true);
      drawText('3 cliques no botao  ->  Borracha', 32, 98, 10.5, '#0f172a', true);
      drawText('1 clique + segurar 2s no 2o  ->  Caneta', 32, 120, 10.5, '#0f172a', true);
      drawText('Com So S-Pen ativo: 2 dedos viram pagina!', 32, 154, 10, '#1d4ed8', true);
      drawText('Sem bloqueio de teclado: setas <- / -> navegam.', 32, 172, 9.5, '#475569');
      break;
    }

    case 'pdf-search': {
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 22, 24, 316, 48, 8);
      ctx.fill();
      ctx.strokeStyle = '#720b98';
      ctx.stroke();
      drawText('Constituicao   |   3 / 12   ^   v   Voltar   X', 34, 52, 10.5, '#0f172a', true);
      drawText('1. Filtros: Maiusculas, Palavra inteira, Escopo', 26, 98, 10, '#334155');
      drawText('2. Ao buscar, vira barra compacta sem tampar o PDF', 26, 118, 10, '#334155');
      drawText('3. Selecione texto do PDF: Grifar, Riscar, Sublinhar', 26, 140, 10, '#1d4ed8', true);
      break;
    }

    case 'context-2s': {
      ctx.fillStyle = '#eff6ff';
      roundRect(ctx, 22, 24, 148, 152, 8);
      ctx.fill();
      drawText('Segurar 2s no Item', 34, 48, 10.5, '#1d4ed8', true);
      drawText('- Editar / Cor / Fonte', 32, 76, 9.5, '#0f172a');
      drawText('- Redimensionar e Mover', 32, 96, 9.5, '#0f172a');
      drawText('- Duplicar / Excluir', 32, 116, 9.5, '#0f172a');

      ctx.fillStyle = '#fef3c7';
      roundRect(ctx, 188, 24, 150, 152, 8);
      ctx.fill();
      drawText('Segurar 2s no Vazio', 198, 48, 10.5, '#92400e', true);
      drawText('- Colar da Area', 198, 76, 9.5, '#0f172a');
      drawText('- Menu Adicionar (5', 198, 96, 9.5, '#0f172a');
      drawText('  atalhos editaveis)', 198, 112, 9.5, '#0f172a');
      break;
    }

    case 'backup-zip': {
      ctx.fillStyle = '#ecfdf5';
      roundRect(ctx, 22, 24, 316, 162, 10);
      ctx.fill();
      drawText('Backup Completo e por Pasta (.ZIP)', 36, 54, 11.5, '#047857', true);
      drawText('- Salva pastas, PDFs, notas, desenhos e audios', 36, 86, 10, '#0f172a');
      drawText('- Restaura tudo com 1 arquivo .zip ou .json', 36, 108, 10, '#0f172a');
      drawText('- Arraste a borda da barra lateral para ajustar largura', 36, 134, 9.5, '#334155');
      drawText('- Reordene pastas e arquivos segurando e arrastando', 36, 154, 9.5, '#334155');
      break;
    }
  }

  return canvas.toDataURL('image/png');
}

const GUIDE_TOOLS: GuideToolEntry[] = [
  {
    title: '1. Mapa das Areas do Aplicativo',
    category: 'Visao Geral do Layout',
    illustration: 'layout-map',
    summary:
      'O Caderno Studio organiza o trabalho em zonas bem definidas para navegar, ler e anotar sem poluicao visual.',
    steps: [
      'Cabecalho: topo com botao de ocultar barra de ferramentas do PDF, marca e atalhos principais.',
      'Menu Lateral e Barra de Abas: pastas/arquivos na esquerda e abas dos PDFs abertos acima da folha.',
      'Barra de Ferramentas do PDF e Area do Documento: canetas, marcadores, texto, IA e folhas de estudo.',
    ],
  },
  {
    title: '2. Pagina Principal, Arquivos e Nuvem',
    category: 'Biblioteca & Organizacao',
    illustration: 'home-cloud',
    summary:
      'Centraliza a pasta Arquivos, subpastas estilo Android, sincronizacao em nuvem e historico dos 10 PDFs recentes.',
    steps: [
      'Clique em Pagina Principal no cabecalho para ver pastas e manter PDFs abertos na lateral direita.',
      'Observe o icone ao lado do item: Azul (sincronizado), Amarelo (pendente) e Cinza (apenas offline).',
      'Use os 3 tracinhos do item para renomear, mudar cor/estilo do icone, mover ou usar o botao Voltar.',
    ],
  },
  {
    title: '3. Caneta, Lapis, Pincel e S-Pen',
    category: 'Escrita Manual',
    illustration: 'pen-nibs',
    summary:
      'Oferece pontas distintas de Caneta, Lapis texturizado e Pincel artistico com resposta a pressao da S-Pen.',
    steps: [
      'Clique no atalho Caneta para escrever livremente na folha ou sobre paginas do PDF.',
      'Clique uma segunda vez no botao Caneta para abrir cor, espessura, ponteira e sensibilidade.',
      'Ative "Modo So S-Pen" em Configuracoes para apoiar a palma da mao sem rabiscos acidentais.',
    ],
  },
  {
    title: '4. Marca-Texto Continuo, Reto e Bloco',
    category: 'Destaque de Leitura',
    illustration: 'highlighter',
    summary:
      'Destaca palavras e paragrafos sem cobrir o texto original, com modos fluido livre, faixa reta ou bloco.',
    steps: [
      'Selecione o atalho Marca-texto e arraste sobre o trecho que deseja grifar no PDF.',
      'Clique novamente no botao para escolher entre Continuo (livre), Vetor Reto ou Bloco Retangular.',
      'Ajuste cor, transparencia e a opcao "Atras do texto" para manter as letras sempre nitidas.',
    ],
  },
  {
    title: '5. Borracha Inteligente',
    category: 'Correcao',
    illustration: 'eraser',
    summary:
      'Permite apagar riscos inteiros com um toque ou apenas partes especificas da tinta e do marca-texto.',
    steps: [
      'Ative a Borracha na barra de acesso rapido e clique uma segunda vez para ajustar suas opcoes.',
      'Escolha "Por Traco" (apaga toda a linha tocada) ou "Por Area" (apaga apenas onde passar).',
      'Defina o alvo entre apagar Caneta, Grifos ou Ambos.',
    ],
  },
  {
    title: '6. Escrita S-Pen Simultanea -> Caixa de Texto',
    category: 'Conversao em Tempo Real',
    illustration: 'spen-live',
    summary:
      'Converte a caligrafia da S-Pen em tempo real para texto digitado alinhado automaticamente no ponto clicado.',
    steps: [
      'Ative "Escrita S-Pen Simultanea" no menu Ferramentas ou Adicionar e toque no local da pagina.',
      'Escreva no painel aberto com a S-Pen e use o dedo para rolar lateral ou verticalmente ao continuar.',
      'O texto aparece formatado na caixa de texto sobre o PDF, podendo editar cor, fundo e fonte.',
    ],
  },
  {
    title: '7. Interpretacao de Tracos e Figurinhas 2D',
    category: 'Formas & Elementos',
    illustration: 'shape-2d',
    summary:
      'Transforma desenhos feitos a mao (circulos, setas, quadrados) em tracos geometricos limpos e insere adesivos 2D.',
    steps: [
      'Escolha "Interpretacao de Traco (S-Pen -> 2D)" e desenhe um circulo, retangulo, triangulo ou seta.',
      'Ao soltar a caneta, o app converte automaticamente o esboco em forma vetorial precisa.',
      'Para icones prontos, abra "Figurinhas" em Adicionar e arraste, redimensione ou copie para outras folhas.',
    ],
  },
  {
    title: '8. Gravacao de Audio na Pagina',
    category: 'Explicacoes em Voz',
    illustration: 'audio-pin',
    summary:
      'Fixa um icone discreto de audio ao lado do paragrafo do PDF para gravar e ouvir sua propria explicacao.',
    steps: [
      'Clique em "Gravar Audio" em Ferramentas/Adicionar e toque no ponto do PDF onde deseja fixar o pino.',
      'Grave sua explicacao; ao tocar no icone minimalista surgem opcoes de Play, Pause, Mover e Excluir.',
      'Acesse a aba "Gravacoes" na barra superior do documento para listar e renomear todos os audios.',
    ],
  },
  {
    title: '9. Post-it Adesivo e Caixa de Texto',
    category: 'Anotacoes Digitais',
    illustration: 'postit-textbox',
    summary:
      'Adiciona notas adesivas coloridas retrateis ou caixas de texto com bordas e fontes personalizadas.',
    steps: [
      'Escolha "Post-it" ou "Caixa de Texto" e clique na pagina para posicionar sua anotacao.',
      'Edite o conteudo, altere cor de fundo, cor da letra, fonte e tamanho diretamente na folha.',
      'Nos Post-its, minimize para um pequeno icone que nao atrapalha a leitura do PDF.',
    ],
  },
  {
    title: '10. Marcadores de Pagina Ajustaveis',
    category: 'Navegacao Rapida',
    illustration: 'bookmark',
    summary:
      'Marca trechos importantes do PDF com pequenas fitas personalizaveis listadas na aba lateral direita.',
    steps: [
      'Selecione a ferramenta "Marcador" e toque no ponto do PDF que deseja salvar para acesso rapido.',
      'De um nome ao marcador e ajuste formato, tamanho, cor e transparencia da fita.',
      'Abra a lista de Marcadores na barra de abas para saltar direto para qualquer trecho salvo.',
    ],
  },
  {
    title: '11. Hiperlinks com Nome Personalizado',
    category: 'Conexoes Externas',
    illustration: 'hyperlink',
    summary:
      'Vincula palavras ou trechos a sites, videos ou aplicativos exibindo um titulo curto e limpo no lugar da URL.',
    steps: [
      'Selecione uma palavra no editor ou abra "Inserir Hiperlink com Nome" em Formatacao.',
      'Informe o titulo amigavel que ficara visivel (ex: "Aula de Direito") e cole o endereco do site/app.',
      'Clique sobre o link azul criado para abrir imediatamente o destino configurado.',
    ],
  },
  {
    title: '12. Pincel de Formatacao (Copiar e Colar Estilo)',
    category: 'Formatacao Rapida',
    illustration: 'format-painter',
    summary:
      'Copia fonte, cor, tamanho e negrito de um trecho e aplica continuamente nos proximos textos selecionados.',
    steps: [
      'Selecione o texto com a formatacao modelo e ative "Pincel de Formatacao" em Formatacao.',
      'Selecione qualquer outro texto ou caixa para colar automaticamente o mesmo estilo visual.',
      'O pincel permanece ativo nos textos seguintes ate voce clicar nele novamente para desativar.',
    ],
  },
  {
    title: '13. Captura, Recorte e Leitura OCR',
    category: 'Extracao de Conteudo',
    illustration: 'snip-ocr',
    summary:
      'Recorta qualquer area visual da pagina para copiar como imagem, extrair texto (OCR) ou traduzir.',
    steps: [
      'Selecione "Captura/OCR" e desenhe um retangulo sobre o trecho ou figura da pagina.',
      'Escolha entre extrair o texto editavel por OCR, traduzir ou salvar o recorte como imagem.',
      'Insira o resultado na sua nota ou na folha do PDF com um clique.',
    ],
  },
  {
    title: '14. Cronometrar Estudo e Tempo por Pasta/PDF',
    category: 'Produtividade',
    illustration: 'stopwatch',
    summary:
      'Registra sessoes progressivas ou regressivas com alerta sonoro diretamente vinculadas ao PDF aberto.',
    steps: [
      'Clique em "Cronometrar Estudo" na barra, nomeie o registro e escolha Progressivo ou Regressivo.',
      'Ao iniciar, o botao vira um relogio compacto na barra com Pause e Salvar.',
      'Veja o tempo do ultimo dia e o total acumulado em cada PDF e somado nas pastas da Tela Inicial.',
    ],
  },
  {
    title: '15. Assistencia I.A., Mascote e Gerador de PDF',
    category: 'Inteligencia Artificial',
    illustration: 'ai-mascot',
    summary:
      'Ajuda com resumos, mapas mentais, explicacao de exercicios da tela e personalizacao completa do mascote.',
    steps: [
      'Abra "Assistencia I.A." ou toque no mascote (ou no botao flutuante quando estiver Sem Mascote).',
      'Personalize em "Mascote & Nome": escolha humano/animal, 15 estilos x 3 tamanhos e espectro de cores.',
      'Use "Gerador de Conteudo (PDF)" para enviar PDFs + instrucao e criar novo PDF em aba a direita.',
    ],
  },
  {
    title: '16. Gerador de Conteudo em PDF (Aba Direita)',
    category: 'Criacao de Materiais I.A.',
    illustration: 'ai-generator',
    summary:
      'Recebe um ou mais arquivos PDF junto com seu comando para gerar apostilas, simulados ou resumos em PDF.',
    steps: [
      'Acesse "Gerador de Conteudo (PDF)" na Pagina Principal ou no menu Assistencia I.A.',
      'Anexe seus arquivos PDF base e escreva o prompt detalhando como o novo material deve ser estruturado.',
      'Clique em gerar: o documento criado abre pronto em uma nova aba logo a direita da aba atual.',
    ],
  },
  {
    title: '17. Temas, Visualizacao, Exportacao e Impressao',
    category: 'Aparencia & Saida',
    illustration: 'page-view-print',
    summary:
      'Inclui tema Roxo (#720B98), orientacao horizontal/vertical, Modos Leitura/Tela Cheia, Impressao e ajuste automatico de PDFs.',
    steps: [
      'PDFs importados ajustam a folha automaticamente ao tamanho original do arquivo sem distorcoes.',
      'Em Config. Paginas ajuste tema, papel, e escolha ocultar o editor de texto superior automaticamente em PDFs.',
      'No menu Visualizacao alterne Normal, Leitura e Tela Cheia, e use Imprimir ou Exportar PDF.',
    ],
  },
  {
    title: '18. Dicas da Caneta S-Pen, Gestos e Atalhos',
    category: 'Botao S-Pen & Gestos',
    illustration: 'spen-tips',
    summary:
      'Use o botao lateral da S-Pen para alternar ferramentas e dois dedos para virar paginas mesmo com Modo So S-Pen ativo.',
    steps: [
      'Botao da S-Pen: 2 cliques rapidos ativa Marca-texto; 3 cliques ativa Borracha; 1 clique + segurar 2o por 2s volta para Caneta.',
      'Com "So S-Pen" ativado, toque/deslize com 2 dedos na folha para ir para a pagina anterior ou proxima.',
      'No teclado fisico, use Setas Esquerda/Direita ou PageUp/PageDown para mudar de pagina e Ctrl+F para buscar.',
    ],
  },
  {
    title: '19. Busca no PDF e Selecao Direta no PDF',
    category: 'Leitura & Grifo Rapido',
    illustration: 'pdf-search',
    summary:
      'Permite selecionar texto direto sobre PDFs para grifar/riscar/sublinhar e localizar palavras em todo o documento.',
    steps: [
      'No modo Selecionar ou Texto, selecione qualquer frase do PDF para abrir Grifar, Riscar, Sublinhar, Traduzir e IA.',
      'Clique em Buscar (ou Ctrl+F), aplique filtros e confirme: a janela vira uma barra compacta com setas Anterior/Proxima.',
      'Ao importar um novo PDF com um arquivo aberto, escolha abrir em Nova Aba ou inserir Antes/Depois das paginas atuais.',
    ],
  },
  {
    title: '20. Selecao Completa e Menu de 2 Segundos',
    category: 'Edicao em Folha',
    illustration: 'context-2s',
    summary:
      'Em Selecionar/Rolar, mova e redimensione caixas, figurinhas e riscos desenhados, ou segure 2s para editar ou adicionar.',
    steps: [
      'No modo Selecionar, toque em qualquer caixa, figurinha, marcador, audio ou risco de caneta para mover ou redimensionar.',
      'Segure 2 segundos sobre um item para abrir opcoes rapidas de edicao, cores, tamanho, duplicar ou excluir.',
      'Segure 2 segundos em um espaco vazio para Colar ou abrir o menu Adicionar com 5 atalhos configuraveis.',
    ],
  },
  {
    title: '21. Backup Completo (.ZIP) e Barra Redimensionavel',
    category: 'Seguranca & Workspace',
    illustration: 'backup-zip',
    summary:
      'Exporte todas as pastas, PDFs, anotacoes e audios em um arquivo .zip e restaure quando precisar, alem de ajustar o menu lateral.',
    steps: [
      'Arraste a borda direita da barra lateral de pastas para ampliar ou reduzir sua largura como preferir.',
      'Segure e arraste pastas e arquivos para reordenar ou mover entre pastas no painel lateral e na Tela Principal.',
      'Na Pagina Principal ou barra lateral, exporte o Backup Completo (.zip) ou de uma pasta e restaure em 1 clique.',
    ],
  },
];

export async function generateUserGuidePdfBlob(): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 595.28
  const pageH = doc.internal.pageSize.getHeight(); // 841.89
  const margin = 34;
  const contentW = pageW - margin * 2;

  // Cover Header on Page 1
  doc.setFillColor(114, 11, 152); // Roxo #720B98
  doc.roundedRect(margin, 28, contentW, 74, 10, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('Caderno Studio — Manual Ilustrado das Ferramentas', margin + 18, 58);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    'Guia completo com passo a passo e ilustracoes praticas de todas as areas e recursos do aplicativo',
    margin + 18,
    78
  );
  doc.setFontSize(9);
  doc.text(`Total de topicos: ${GUIDE_TOOLS.length} ferramentas explicadas`, margin + 18, 93);

  let y = 118;
  const cardHeight = 216;
  const gap = 14;

  GUIDE_TOOLS.forEach((tool, idx) => {
    if (y + cardHeight > pageH - 36) {
      doc.addPage();
      y = 32;
    }

    // Card frame
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(215, 222, 232);
    doc.setLineWidth(1);
    doc.roundedRect(margin, y, contentW, cardHeight, 8, 8, 'FD');

    // Category pill strip
    doc.setFillColor(245, 240, 252);
    doc.roundedRect(margin + 10, y + 10, contentW - 20, 24, 5, 5, 'F');
    doc.setTextColor(114, 11, 152);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(tool.title, margin + 18, y + 26);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(90, 60, 120);
    doc.text(tool.category.toUpperCase(), margin + contentW - 18, y + 25, { align: 'right' });

    // Illustration on the left
    const imgData = drawToolIllustration(tool.illustration);
    const imgW = 205;
    const imgH = 120;
    if (imgData) {
      doc.addImage(imgData, 'PNG', margin + 12, y + 44, imgW, imgH);
    }

    // Textual explanation + steps on the right
    const textX = margin + imgW + 24;
    const textW = contentW - imgW - 36;

    doc.setTextColor(25, 32, 48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('O que faz:', textX, y + 54);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(65, 75, 92);
    const sumLines = doc.splitTextToSize(tool.summary, textW);
    doc.text(sumLines, textX, y + 66);

    let stepY = y + 66 + sumLines.length * 11 + 8;
    doc.setTextColor(25, 32, 48);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Passo a passo:', textX, stepY);
    stepY += 12;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(50, 58, 72);
    tool.steps.forEach((step, sIdx) => {
      const lines = doc.splitTextToSize(`${sIdx + 1}. ${step}`, textW);
      doc.text(lines, textX, stepY);
      stepY += lines.length * 10.2 + 3;
    });

    // Subtle page footer when last card on page or last item
    if (idx === GUIDE_TOOLS.length - 1) {
      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p += 1) {
        doc.setPage(p);
        doc.setFontSize(8.5);
        doc.setTextColor(130, 140, 155);
        doc.text(
          `Caderno Studio — Manual de Ferramentas · Pagina ${p} de ${totalPages}`,
          pageW / 2,
          pageH - 16,
          { align: 'center' }
        );
      }
    }

    y += cardHeight + gap;
  });

  return doc.output('blob');
}

export async function downloadUserGuidePdf(): Promise<void> {
  const blob = await generateUserGuidePdfBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Manual-Ferramentas-Caderno-Studio.pdf';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
