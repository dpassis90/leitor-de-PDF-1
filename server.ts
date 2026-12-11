import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedTtsClient: GoogleGenAI | null = null;
function getTtsGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedTtsClient) {
    cachedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsClient;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

interface StudyRequestBody {
  action?:
    | 'chat'
    | 'summary'
    | 'explain'
    | 'outline'
    | 'diagram'
    | 'translate'
    | 'suggest-tags'
    | 'suggestions'
    | 'solve-activity'
    | 'visual-scheme';
  scope?: 'full' | 'pages' | 'selection';
  targetLanguage?: string;
  question?: string;
  documentTitle?: string;
  content?: string;
  pageLabel?: string;
  history?: ChatMessage[];
  screenImageBase64?: string;
  screenMimeType?: string;
}

function sanitizeSvgMarkup(raw: string): string {
  const match = raw.match(/<svg[\s\S]*<\/svg>/i);
  if (!match) return '';
  return match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '');
}

interface VoicePrepareBody {
  mode?: 'full-main' | 'summary';
  scope?: 'full' | 'pages' | 'selection';
  documentTitle?: string;
  pageLabel?: string;
  topic?: string;
  pages?: Array<{ pageNumber: number; text: string }>;
  content?: string;
}

interface TtsBody {
  text?: string;
  voiceName?: string;
  style?: string;
  toneLevel?: number; // -5 (grave) to +5 (agudo)
  speed?: number; // 0.75 to 1.75
}

function splitIntoSpeechChunks(text: string, maxLen = 780): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const sentences = cleaned.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [cleaned];
  const chunks: string[] = [];
  let current = '';
  for (const s of sentences) {
    const trimmed = s.trim();
    if (!trimmed) continue;
    if ((current + ' ' + trimmed).trim().length <= maxLen) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length > maxLen) {
        for (let i = 0; i < trimmed.length; i += maxLen) {
          chunks.push(trimmed.slice(i, i + maxLen));
        }
        current = '';
      } else {
        current = trimmed;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/ai/study', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as StudyRequestBody;
    const action = body.action || 'chat';
    const scope = body.scope || 'full';
    const documentTitle = String(body.documentTitle || 'Documento sem título').slice(0, 200);
    const content = String(body.content || '').slice(0, 120000);
    const question = String(body.question || '').slice(0, 4000);
    const targetLanguage = String(body.targetLanguage || 'Português').slice(0, 80);
    const pageLabel = String(body.pageLabel || '').slice(0, 120);
    const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const rawScreenBase64 = String(body.screenImageBase64 || '').replace(
      /^data:image\/[a-zA-Z+]+;base64,/,
      ''
    );
    const screenMimeType = body.screenMimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    const hasScreenImage = rawScreenBase64.length > 32;

    if (!content.trim() && !question.trim() && !hasScreenImage) {
      res.status(400).json({ error: 'Forneça o texto do documento, captura da tela ou uma pergunta para a IA.' });
      return;
    }

    const scopeDescription =
      scope === 'selection'
        ? 'Trecho selecionado pelo usuário'
        : scope === 'pages'
          ? `Páginas selecionadas (${pageLabel || 'seleção atual'})`
          : 'Documento completo';

    const wantsVisualFromChat =
      action === 'chat' &&
      /(crie|gera|gerar|faça|fazer|desenhe|monte)\s+(uma?\s+)?(imagem|ilustração|esquema|fluxograma|mapa\s+mental)/i.test(
        question
      );
    const effectiveAction = wantsVisualFromChat ? 'visual-scheme' : action;

    try {
      if (effectiveAction === 'visual-scheme') {
        const promptText = [
          'Você é um ilustrador didático e tutor especialista em resumos visuais.',
          `Crie uma ilustração educativa vetorial (SVG) E uma explicação curta que explique visualmente o assunto/atividade abaixo ("${documentTitle}", ${scopeDescription}).`,
          hasScreenImage
            ? 'Analise também a imagem capturada da tela do usuário para retratar fielmente o problema, figura geométrica, circuito, gráfico ou conceito exibido.'
            : '',
          question ? `Solicitação do estudante: ${question}` : '',
          content ? `Conteúdo base:\n---\n${content.slice(0, 20000)}\n---` : '',
          'REGRAS DO SVG (svgMarkup):',
          '1. Use viewBox="0 0 720 420" com fundo limpo <rect width="720" height="420" rx="16" fill="#f8fafc" />.',
          '2. Desenhe formas geométricas claras, setas, blocos explicativos, fórmulas e rótulos legíveis (font-family="sans-serif", font-size entre 13 e 18, bom contraste escuro em fundo claro, sem sobreposição de textos).',
          '3. Não inclua scripts, eventos inline ou links externos.',
        ]
          .filter(Boolean)
          .join('\n\n');

        const contentsPayload = hasScreenImage
          ? {
              parts: [
                { inlineData: { mimeType: screenMimeType, data: rawScreenBase64 } },
                { text: promptText },
              ],
            }
          : promptText;

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: contentsPayload,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Título do esquema visual ou imagem explicativa' },
                explanation: {
                  type: Type.STRING,
                  description: 'Explicação clara e didática em Português acompanhando a imagem/esquema.',
                },
                svgMarkup: {
                  type: Type.STRING,
                  description: 'Código SVG completo válido (<svg viewBox="0 0 720 420" ...>...</svg>) ilustrando o conceito.',
                },
              },
              required: ['title', 'explanation', 'svgMarkup'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          title?: string;
          explanation?: string;
          svgMarkup?: string;
        };
        const safeSvg = sanitizeSvgMarkup(String(parsed.svgMarkup || ''));
        res.json({
          kind: 'visual-scheme',
          title: String(parsed.title || 'Esquema Explicativo').trim(),
          text: String(parsed.explanation || parsed.title || 'Esquema visual gerado.').trim(),
          visualSvg: safeSvg,
        });
        return;
      }

      if (effectiveAction === 'diagram') {
        const promptText = [
          `Você é um especialista em organização visual de estudos.`,
          `Com base no material abaixo (${scopeDescription} do documento "${documentTitle}"), crie um diagrama estruturado (organograma, mapa mental ou fluxograma hierárquico) claro, didático e bem organizado em Português.`,
          question ? `Foco ou instrução adicional do estudante: ${question}` : '',
          `Conteúdo base:\n---\n${content || question}\n---`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptText,
          config: {
            systemInstruction:
              'Gere uma estrutura hierárquica clara com 1 nó raiz e de 6 a 14 nós filhos/netos concisos para estudo visual. Use rótulos curtos e explicações objetivas.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Título do diagrama ou organograma' },
                diagramType: {
                  type: Type.STRING,
                  description: 'Tipo: organogram, mindmap ou flowchart',
                },
                summary: {
                  type: Type.STRING,
                  description: 'Breve explicação de 1 a 2 frases sobre a estrutura gerada',
                },
                nodes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      parentId: { type: Type.STRING, description: 'Vazio apenas para o nó raiz' },
                      label: { type: Type.STRING, description: 'Título curto do nó (máx 45 caracteres)' },
                      detail: { type: Type.STRING, description: 'Descrição objetiva do conceito (máx 110 caracteres)' },
                      level: { type: Type.INTEGER, description: '0 para raiz, 1 para ramos principais, 2 para sub-itens' },
                    },
                    required: ['id', 'parentId', 'label', 'detail', 'level'],
                  },
                },
              },
              required: ['title', 'diagramType', 'summary', 'nodes'],
            },
          },
        });

        const rawJson = (response.text ?? '{}').trim();
        const diagram = JSON.parse(rawJson);
        res.json({
          kind: 'diagram',
          text: diagram.summary || diagram.title || 'Diagrama estruturado gerado.',
          diagram,
        });
        return;
      }

      if (action === 'suggest-tags') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Sugira de 3 a 5 etiquetas inteligentes (tags curtas de 1 a 2 palavras em Português) para classificar este documento de estudo.\nTítulo: ${documentTitle}\nConteúdo:\n${content.slice(0, 12000)}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                tags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['tags'],
            },
          },
        });
        const parsed = JSON.parse((response.text ?? '{"tags":[]}').trim());
        res.json({ kind: 'tags', tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 6) : [] });
        return;
      }

      let taskDirective = '';
      if (effectiveAction === 'summary') {
        taskDirective =
          'Crie um resumo estruturado e didático em Português com: (1) Ideia central, (2) Pontos-chave em tópicos, e (3) Conclusão prática para revisão.';
      } else if (effectiveAction === 'explain') {
        taskDirective =
          'Explique os conceitos principais do texto de forma clara, com analogias didáticas, definições precisas e exemplos de fixação.';
      } else if (effectiveAction === 'suggestions') {
        taskDirective =
          'Leia o material do PDF/caderno e gere sugestões inteligentes de estudo em Português: (1) Tópicos que mais merecem atenção e revisão, (2) 3 perguntas ou mini-exercícios práticos baseados diretamente neste conteúdo (com respostas curtas ao final), e (3) Dicas de fixação e próximos passos.';
      } else if (effectiveAction === 'solve-activity') {
        taskDirective = [
          'Leia e interprete a atividade/questão selecionada (ou visível na imagem da tela enviada).',
          'Estruture a explicação de forma simples e intuitiva em 4 blocos:',
          '1) O que a atividade está pedindo (interpretação simples).',
          '2) Raciocínio lógico para resolver (como pensar na questão antes de fazer contas).',
          '3) Passo a passo da resolução (SE HOUVER CÁLCULO, demonstre cada conta detalhadamente: dados extraídos, fórmula, substituição dos números, operações intermediárias e resultado final com unidade).',
          '4) Conclusão e conferência rápida.',
        ].join('\n');
      } else if (effectiveAction === 'outline') {
        taskDirective =
          'Elabore um esquema de estudo hierárquico (tópicos e subtópicos numerados) ideal para revisão rápida antes de provas.';
      } else if (effectiveAction === 'translate') {
        taskDirective = `Traduza com precisão acadêmica e naturalidade o conteúdo fornecido para o idioma: ${targetLanguage}. Preserve termos técnicos entre parênteses quando relevante.`;
      } else {
        taskDirective =
          'Responda à dúvida do estudante com base no documento fornecido (e na captura da tela quando enviada), oferecendo explicações simples, raciocínio intuitivo e, quando houver cálculo ou atividade, demonstração detalhada passo a passo.';
      }

      const historyBlock =
        history.length > 0
          ? 'Histórico recente da conversa:\n' +
            history.map((m) => `${m.role === 'user' ? 'Estudante' : 'Assistente'}: ${m.text}`).join('\n') +
            '\n\n'
          : '';

      const userPrompt = [
        `Documento: "${documentTitle}"`,
        `Escopo analisado: ${scopeDescription}`,
        hasScreenImage
          ? 'Uma captura da tela atual do estudante está anexada em imagem: leia atentamente tudo que aparece na tela (enunciados, fórmulas, figuras, anotações manuscritas) para responder.'
          : '',
        `Conteúdo de referência:\n---\n${content || '(Sem texto extraído; analise a imagem da tela ou responda à pergunta diretamente)'}\n---`,
        historyBlock,
        `Solicitação: ${taskDirective}`,
        question ? `Pergunta/Instrução específica: ${question}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const contentsPayload = hasScreenImage
        ? {
            parts: [
              { inlineData: { mimeType: screenMimeType, data: rawScreenBase64 } },
              { text: userPrompt },
            ],
          }
        : userPrompt;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contentsPayload,
        config: {
          systemInstruction:
            'Você é o assistente de estudos integrado do Caderno Studio. Seja preciso, didático, intuitivo e fiel ao conteúdo do documento e à tela capturada. Quando houver exercícios ou cálculos, demonstre sempre o raciocínio e cada passo matemático de forma clara.',
        },
      });

      res.json({
        kind: effectiveAction,
        text: response.text || 'Não foi possível gerar uma resposta.',
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro interno ao consultar a IA.';
      console.error('Gemini API error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/voice-prepare', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as VoicePrepareBody;
    const mode = body.mode === 'summary' ? 'summary' : 'full-main';
    const scope = body.scope || 'full';
    const documentTitle = String(body.documentTitle || 'Documento').slice(0, 200);
    const pageLabel = String(body.pageLabel || '').slice(0, 120);
    const topic = String(body.topic || '').trim().slice(0, 300);
    const pages = Array.isArray(body.pages) ? body.pages.slice(0, 40) : [];
    const rawContent = String(body.content || '').slice(0, 120000);

    const structuredInput =
      pages.length > 0
        ? pages
            .map(
              (p) =>
                `=== PÁGINA ${Number(p.pageNumber) || 1} ===\n${String(p.text || '').slice(0, 15000)}`
            )
            .join('\n\n')
        : rawContent;

    if (!structuredInput.trim()) {
      res.status(400).json({ error: 'Não há texto disponível para leitura em voz alta.' });
      return;
    }

    try {
      const scopeDesc =
        scope === 'selection'
          ? 'Trecho selecionado pelo estudante'
          : scope === 'pages'
            ? `Intervalo / páginas selecionadas (${pageLabel || 'seleção'})`
            : 'Documento completo';

      const taskInstruction =
        mode === 'summary'
          ? [
              'Você é um narrador acadêmico especialista em síntese falada.',
              `Analise o conteúdo abaixo (${scopeDesc}${topic ? `; Foco no tópico: "${topic}"` : ''}) do documento "${documentTitle}".`,
              'Crie uma LEITURA RESUMIDA fluida e natural para ser lida em voz alta, contendo todas as principais informações, definições, argumentos e conclusões essenciais.',
              'REGRAS OBRIGATÓRIAS:',
              '1. IGNORE completamente notas de rodapé (ex: [1], *, referências ao pé da página), números de página isolados, cabeçalhos e rodapés repetitivos entre páginas, URLs soltas e códigos de paginação.',
              '2. Escreva apenas em parágrafos contínuos e naturais para locução humana (sem marcadores como "*", "#", "-", tabelas ou markdown).',
              '3. Se um tópico foi indicado, concentre o resumo principalmente nas informações relacionadas a esse tópico.',
            ].join('\n')
          : [
              'Você é um preparador de texto para locução humana natural.',
              `Extraia EXCLUSIVAMENTE o TEXTO PRINCIPAL do conteúdo abaixo (${scopeDesc}${topic ? `; Filtrar/priorizar tópico: "${topic}"` : ''}) do documento "${documentTitle}".`,
              'REGRAS OBRIGATÓRIAS:',
              '1. REMOVA completamente: notas de rodapé (chamadas numéricas [1], notas explicativas no pé da página), números de página isolados (ex: "Página 3", "3 / 12", "- 4 -"), cabeçalhos e rodapés institucionais/títulos que se repetem em várias páginas, e marcadores === PÁGINA X ===.',
              '2. Mantenha o conteúdo principal integral, sem inventar fatos, ajustando apenas quebras de linha quebradas e convertendo tabelas ou tópicos soltos em frases fluidas e naturais para leitura em voz alta (sem markdown como "#", "*", "_").',
            ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${taskInstruction}\n\nConteúdo do documento:\n---\n${structuredInput.slice(0, 95000)}\n---`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              spokenText: {
                type: Type.STRING,
                description:
                  'Texto limpo (ou resumido) pronto para leitura em voz alta natural, sem notas de rodapé, números de página, cabeçalhos repetidos ou símbolos markdown.',
              },
              ignoredSummary: {
                type: Type.STRING,
                description:
                  'Breve nota em 1 frase descrevendo o que foi filtrado (ex: cabeçalhos repetidos, números de página e notas de rodapé removidos).',
              },
            },
            required: ['spokenText', 'ignoredSummary'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        spokenText?: string;
        ignoredSummary?: string;
      };
      const spokenText = (parsed.spokenText || '').trim();
      if (!spokenText) {
        res.status(500).json({ error: 'Não foi possível preparar o texto para leitura.' });
        return;
      }

      const chunks = splitIntoSpeechChunks(spokenText, 760);
      res.json({
        spokenText,
        ignoredSummary:
          parsed.ignoredSummary ||
          'Notas de rodapé, numeração de páginas e cabeçalhos repetitivos ignorados.',
        chunks,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao preparar leitura por voz.';
      console.error('Voice prepare error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    const ttsAi = getTtsGeminiClient();
    if (!ttsAi) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as TtsBody;
    const text = String(body.text || '').trim().slice(0, 2500);
    if (!text) {
      res.status(400).json({ error: 'Texto vazio para síntese de voz.' });
      return;
    }

    const allowedVoices = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
    const voiceName = allowedVoices.includes(String(body.voiceName))
      ? String(body.voiceName)
      : 'Kore';
    const stylePreset = String(body.style || 'natural').slice(0, 60);
    const toneLevel = Math.max(-5, Math.min(5, Number(body.toneLevel) || 0));
    const speed = Math.max(0.75, Math.min(1.75, Number(body.speed) || 1));

    const pitchDesc =
      toneLevel <= -2
        ? 'slightly deeper, warm resonant vocal pitch'
        : toneLevel >= 2
          ? 'slightly brighter, lighter vocal pitch'
          : 'balanced natural mid-range vocal pitch';

    const paceDesc =
      speed < 0.9
        ? 'calm, unhurried, clear articulation'
        : speed > 1.2
          ? 'crisp, fluid, attentive pacing'
          : 'natural conversational pacing with organic breathing pauses';

    const styleMap: Record<string, string> = {
      natural: 'Warm, human, natural Brazilian Portuguese study narrator',
      didactic: 'Clear, engaging, patient educator explaining concepts aloud',
      calm: 'Soft, soothing, relaxed audiobook narrator',
      expressive: 'Expressive, articulate presenter with natural intonation shifts',
    };

    const styleInstruction = `${styleMap[stylePreset] || styleMap.natural}, ${pitchDesc}, ${paceDesc}`;

    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: styleInstruction,
                },
              } as Record<string, unknown>,
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'O modelo de voz não retornou áudio para este trecho.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao gerar áudio com IA.';
      console.error('Gemini TTS error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/edital-parse', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as { fileName?: string; content?: string };
    const fileName = String(body.fileName || 'edital.pdf').slice(0, 240);
    const content = String(body.content || '').slice(0, 125000);

    if (!content.trim()) {
      res.status(400).json({ error: 'Não foi possível extrair texto do arquivo de edital.' });
      return;
    }

    try {
      const prompt = [
        `Você é um especialista brasileiro em análise de editais de concursos públicos.`,
        `Leia cuidadosamente o texto extraído do edital "${fileName}" e extraia TODO o CONTEÚDO PROGRAMÁTICO organizado por CARGO.`,
        `REGRAS IMPORTANTES:`,
        `1. Identifique o título oficial do concurso/órgão em "editalTitle".`,
        `2. Liste cada CARGO ou especialidade encontrada em "cargos". Se o edital tiver apenas um cargo ou conteúdo programático único, retorne 1 cargo com o nome adequado (ou "Cargo Único / Geral").`,
        `3. Para CADA cargo, inclua tanto as disciplinas de Conhecimentos Básicos/Gerais aplicáveis a ele quanto as de Conhecimentos Específicos do cargo.`,
        `4. Dentro de cada disciplina ("disciplines"), quebre os parágrafos do edital em tópicos/assuntos individuais claros e objetivos ("topics") para que o candidato possa marcar cada assunto como estudado.`,
        `5. Limite a no máximo 25 cargos e tópicos bem estruturados e fiéis ao edital (não invente assuntos fora do documento).`,
        `\nTexto do edital:\n---\n${content}\n---`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              editalTitle: {
                type: Type.STRING,
                description: 'Nome do concurso / órgão extraído do edital',
              },
              cargos: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    name: { type: Type.STRING, description: 'Nome completo do cargo' },
                    summary: {
                      type: Type.STRING,
                      description: 'Escolaridade ou área resumida (ex: Nível Superior · Área Administrativa)',
                    },
                    disciplines: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING, description: 'Nome da disciplina/matéria' },
                          topics: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                            description: 'Lista de assuntos individuais cobrados nessa disciplina',
                          },
                        },
                        required: ['name', 'topics'],
                      },
                    },
                  },
                  required: ['id', 'name', 'summary', 'disciplines'],
                },
              },
            },
            required: ['editalTitle', 'cargos'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        editalTitle?: string;
        cargos?: Array<{
          id?: string;
          name?: string;
          summary?: string;
          disciplines?: Array<{ name?: string; topics?: string[] }>;
        }>;
      };

      const cleanCargos = (Array.isArray(parsed.cargos) ? parsed.cargos : [])
        .slice(0, 30)
        .map((c, idx) => ({
          id: String(c.id || `cargo_${idx + 1}`).replace(/[^a-zA-Z0-9_\-]/g, '_') || `cargo_${idx + 1}`,
          name: String(c.name || `Cargo ${idx + 1}`).trim().slice(0, 180),
          summary: String(c.summary || '').trim().slice(0, 180),
          disciplines: (Array.isArray(c.disciplines) ? c.disciplines : [])
            .slice(0, 25)
            .map((d) => ({
              name: String(d.name || 'Geral').trim().slice(0, 120),
              topics: (Array.isArray(d.topics) ? d.topics : [])
                .map((t) => String(t).trim().slice(0, 240))
                .filter(Boolean)
                .slice(0, 50),
            }))
            .filter((d) => d.topics.length > 0),
        }))
        .filter((c) => c.name);

      if (cleanCargos.length === 0) {
        res.status(422).json({
          error:
            'Não foi possível identificar cargos ou conteúdo programático neste arquivo. Verifique se o documento contém o programa de provas.',
        });
        return;
      }

      res.json({
        editalTitle: String(parsed.editalTitle || fileName.replace(/\.[^.]+$/, '')).slice(0, 200),
        cargos: cleanCargos,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao interpretar edital.';
      console.error('Edital parse error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/edital-match', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      noteTitle?: string;
      pdfText?: string;
      cargoName?: string;
      topics?: Array<{ id: string; discipline: string; title: string; completed: boolean }>;
    };

    const noteTitle = String(body.noteTitle || 'PDF em leitura').slice(0, 200);
    const pdfText = String(body.pdfText || '').slice(0, 45000);
    const cargoName = String(body.cargoName || '').slice(0, 180);
    const topics = Array.isArray(body.topics) ? body.topics.slice(0, 300) : [];

    if (topics.length === 0) {
      res.status(400).json({ error: 'O edital selecionado não possui assuntos cadastrados.' });
      return;
    }

    try {
      const topicCatalog = topics
        .map((t) => `[ID:${t.id}] (${t.discipline}) ${t.title} ${t.completed ? '[JÁ CONCLUÍDO]' : '[PENDENTE]'}`)
        .join('\n');

      const prompt = [
        `Você é um tutor de concursos públicos comparando o conteúdo de um PDF em estudo com a lista de assuntos de um edital (Cargo: "${cargoName}").`,
        `Título do PDF/Nota: "${noteTitle}"`,
        `Trecho / conteúdo do PDF:\n---\n${pdfText || noteTitle}\n---`,
        `Lista de assuntos do edital:\n${topicCatalog}`,
        `Identifique de 1 a 6 assuntos do edital (use EXATAMENTE os valores de ID informados) cujo conteúdo seja tratado ou estudado neste PDF. Priorize correspondências reais e explique brevemente o porquê.`,
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: 'Resumo de 1 frase do conteúdo deste PDF em relação ao edital',
              },
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topicId: { type: Type.STRING },
                    confidence: { type: Type.STRING, description: 'alta, media ou baixa' },
                    reason: { type: Type.STRING, description: 'Motivo curto da relação com o PDF' },
                  },
                  required: ['topicId', 'confidence', 'reason'],
                },
              },
            },
            required: ['summary', 'matches'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        summary?: string;
        matches?: Array<{ topicId: string; confidence: string; reason: string }>;
      };

      const validIds = new Set(topics.map((t) => t.id));
      const cleanMatches = (Array.isArray(parsed.matches) ? parsed.matches : [])
        .filter((m) => validIds.has(m.topicId))
        .slice(0, 6);

      res.json({
        summary: String(parsed.summary || '').trim(),
        matches: cleanMatches,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao vincular PDF ao edital.';
      console.error('Edital match error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/handwriting-ocr', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      imageBase64?: string;
      mimeType?: string;
      contextHint?: string;
    };

    const rawBase64 = String(body.imageBase64 || '').replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const mimeType = body.mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const contextHint = String(body.contextHint || '').slice(0, 200);

    if (!rawBase64 || rawBase64.length < 32) {
      res.status(400).json({ error: 'Imagem da escrita à mão não fornecida.' });
      return;
    }

    try {
      const imagePart = {
        inlineData: {
          mimeType,
          data: rawBase64,
        },
      };
      const textPart = {
        text: [
          'Você é um especialista em reconhecimento de escrita manuscrita (OCR de caneta stylus/S-Pen).',
          'Transcreva com máxima fidelidade e precisão todo o texto escrito à mão na imagem fornecida.',
          contextHint ? `Contexto do documento em estudo: "${contextHint}".` : '',
          'REGRAS:',
          '1. Preserve acentuação correta em Português (ou idioma escrito), pontuação, números, fórmulas simples e quebras de linha naturais.',
          '2. Se houver desenhos ou setas sem texto legível, ignore os rabiscos não textuais e transcreva apenas palavras/frases escritas.',
          '3. Não adicione explicações ou aspas em volta do texto.',
        ]
          .filter(Boolean)
          .join('\n'),
      };

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: [imagePart, textPart] },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recognizedText: {
                type: Type.STRING,
                description: 'Texto manuscrito transcrito fielmente com quebras de linha.',
              },
              confidence: {
                type: Type.STRING,
                description: 'alta, media ou baixa',
              },
            },
            required: ['recognizedText', 'confidence'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        recognizedText?: string;
        confidence?: string;
      };
      const recognizedText = String(parsed.recognizedText || '').trim();
      if (!recognizedText) {
        res.status(422).json({
          error: 'Não foi possível reconhecer palavras legíveis nos traços selecionados.',
        });
        return;
      }

      res.json({
        recognizedText,
        confidence: String(parsed.confidence || 'media'),
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao interpretar escrita à mão.';
      console.error('Handwriting OCR error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/selection-action', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      mode?: 'define' | 'translate' | 'web-search';
      selection?: string;
      documentTitle?: string;
      context?: string;
    };

    const mode = body.mode || 'define';
    const selection = String(body.selection || '').trim().slice(0, 3000);
    const documentTitle = String(body.documentTitle || '').trim().slice(0, 180);
    const context = String(body.context || '').trim().slice(0, 1500);

    if (!selection) {
      res.status(400).json({ error: 'Selecione uma palavra ou trecho primeiro.' });
      return;
    }

    try {
      if (mode === 'translate') {
        const prompt = [
          'Você é um tradutor profissional especialista em Português Brasileiro (pt-BR).',
          '1. Detecte automaticamente o idioma original do texto selecionado abaixo.',
          '2. Traduza o texto com naturalidade, precisão terminológica e clareza para o Português Brasileiro (pt-BR).',
          '3. Se o texto já estiver em Português, informe "Português" como idioma detectado, mantenha o sentido fiel em Português Brasileiro (aprimorando apenas se houver termos arcaicos/ambíguos ou explicando brevemente em nota caso haja expressões estrangeiras).',
          documentTitle ? `Contexto do material em estudo: "${documentTitle}".` : '',
          `Texto selecionado:\n---\n${selection}\n---`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                detectedLanguage: {
                  type: Type.STRING,
                  description: 'Nome em português do idioma detectado, ex: Inglês, Espanhol, Latim, Português.',
                },
                detectedCode: {
                  type: Type.STRING,
                  description: 'Código curto do idioma, ex: en, es, fr, pt-BR.',
                },
                translatedText: {
                  type: Type.STRING,
                  description: 'Tradução natural e completa para o Português Brasileiro.',
                },
                notes: {
                  type: Type.STRING,
                  description: 'Observação opcional breve sobre expressão idiomática ou termo técnico (vazio se desnecessário).',
                },
              },
              required: ['detectedLanguage', 'detectedCode', 'translatedText'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim()) as {
          detectedLanguage?: string;
          detectedCode?: string;
          translatedText?: string;
          notes?: string;
        };

        res.json({
          mode: 'translate',
          detectedLanguage: String(parsed.detectedLanguage || 'Desconhecido'),
          detectedCode: String(parsed.detectedCode || ''),
          translatedText: String(parsed.translatedText || '').trim(),
          notes: String(parsed.notes || '').trim(),
        });
        return;
      }

      if (mode === 'web-search') {
        const prompt = [
          `Pesquise na internet informações atuais, confiáveis e objetivas em Português do Brasil sobre: "${selection}".`,
          documentTitle ? `Contexto de estudo do usuário: "${documentTitle}".` : '',
          'Apresente uma resposta clara, direta e bem estruturada em Português do Brasil, sem introdução longa.',
        ]
          .filter(Boolean)
          .join('\n\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            tools: [{ googleSearch: {} }],
          },
        });

        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const sources = chunks
          .map((c) => c.web)
          .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
          .map((w) => ({
            title: String(w.title || w.uri).trim(),
            url: String(w.uri).trim(),
          }))
          .slice(0, 6);

        res.json({
          mode: 'web-search',
          answer: String(response.text || '').trim(),
          sources,
        });
        return;
      }

      // Default: 'define' (Definição rápida nativa do app)
      const prompt = [
        'Você é o assistente de definição rápida do Caderno Studio.',
        'Explique de forma resumida, didática e objetiva em Português do Brasil o termo, conceito ou trecho selecionado abaixo.',
        documentTitle ? `Material em estudo: "${documentTitle}".` : '',
        context ? `Trecho de apoio do documento: "${context.slice(0, 800)}".` : '',
        `Seleção para explicar:\n---\n${selection}\n---`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Título curto do termo ou assunto explicado.',
              },
              definition: {
                type: Type.STRING,
                description: 'Explicação resumida, clara e direta em 1 a 3 frases.',
              },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Até 3 pontos-chave ou exemplos práticos curtos.',
              },
            },
            required: ['title', 'definition', 'keyPoints'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        title?: string;
        definition?: string;
        keyPoints?: string[];
      };

      res.json({
        mode: 'define',
        title: String(parsed.title || selection.slice(0, 60)),
        definition: String(parsed.definition || '').trim(),
        keyPoints: Array.isArray(parsed.keyPoints)
          ? parsed.keyPoints.map((k) => String(k).trim()).filter(Boolean).slice(0, 4)
          : [],
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Erro ao processar seleção.';
      console.error('Selection action error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/ai/generate-content-doc', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as {
      prompt?: string;
      docTitleHint?: string;
      styleMode?: string;
      sources?: Array<{ title?: string; text?: string }>;
    };

    const userPrompt = String(body.prompt || '').trim().slice(0, 4000);
    const docTitleHint = String(body.docTitleHint || '').trim().slice(0, 180);
    const styleMode = String(body.styleMode || 'apostila').trim().slice(0, 60);
    const rawSources = Array.isArray(body.sources) ? body.sources : [];

    const combinedSources = rawSources
      .map((s, idx) => {
        const title = String(s.title || `Documento ${idx + 1}`).trim().slice(0, 150);
        const text = String(s.text || '').trim().slice(0, 22000);
        return text ? `=== FONTE ${idx + 1}: ${title} ===\n${text}` : '';
      })
      .filter(Boolean)
      .join('\n\n')
      .slice(0, 48000);

    if (!userPrompt && !combinedSources) {
      res.status(400).json({ error: 'Informe um prompt ou adicione ao menos um PDF de origem.' });
      return;
    }

    try {
      const prompt = [
        'Você é um autor didático especialista em elaboração de apostilas, resumos estruturados e materiais de estudo em formato PDF.',
        'Com base nos documentos PDF fornecidos e nas instruções do usuário, crie um documento completo em Português do Brasil, organizado em páginas estruturadas prontas para diagramação A4 estilo PDF.',
        `Formato / Estilo desejado: ${styleMode}.`,
        docTitleHint ? `Sugestão de título: ${docTitleHint}.` : '',
        `Solicitação do usuário:\n${userPrompt || 'Elabore um material didático completo, claro e bem estruturado a partir dos documentos enviados.'}`,
        combinedSources
          ? `Conteúdo extraído dos PDFs de referência:\n${combinedSources}`
          : 'Nenhum PDF anexado — gere um material autoral didático e completo conforme o prompt.',
        'REGRAS:',
        '- Divida o material entre 2 e 6 páginas equilibradas, cada uma com título de página claro, 2 a 4 seções com subtítulos, parágrafos densos e objetivos, tópicos em lista (bullets) quando útil, e um quadro-destaque opcional (callout) com dica de prova, fórmula ou síntese.',
        '- Não invente referências falsas; baseie-se fielmente nos PDFs enviados quando presentes.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Título principal do documento gerado.',
              },
              subtitle: {
                type: Type.STRING,
                description: 'Subtítulo descritivo curto.',
              },
              pages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    pageNumber: { type: Type.INTEGER },
                    heading: { type: Type.STRING },
                    sections: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          subheading: { type: Type.STRING },
                          body: { type: Type.STRING },
                          bullets: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                        },
                        required: ['subheading', 'body', 'bullets'],
                      },
                    },
                    callout: { type: Type.STRING },
                  },
                  required: ['pageNumber', 'heading', 'sections'],
                },
              },
            },
            required: ['title', 'subtitle', 'pages'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        title?: string;
        subtitle?: string;
        pages?: Array<{
          pageNumber?: number;
          heading?: string;
          sections?: Array<{
            subheading?: string;
            body?: string;
            bullets?: string[];
          }>;
          callout?: string;
        }>;
      };

      const pages = Array.isArray(parsed.pages) && parsed.pages.length > 0
        ? parsed.pages.slice(0, 10).map((pg, idx) => ({
            pageNumber: idx + 1,
            heading: String(pg.heading || `Página ${idx + 1}`).trim(),
            sections: Array.isArray(pg.sections)
              ? pg.sections.map((sec) => ({
                  subheading: String(sec.subheading || '').trim(),
                  body: String(sec.body || '').trim(),
                  bullets: Array.isArray(sec.bullets)
                    ? sec.bullets.map((b) => String(b).trim()).filter(Boolean)
                    : [],
                }))
              : [],
            callout: String(pg.callout || '').trim(),
          }))
        : [
            {
              pageNumber: 1,
              heading: String(parsed.title || 'Material Gerado'),
              sections: [
                {
                  subheading: 'Conteúdo',
                  body: userPrompt,
                  bullets: [],
                },
              ],
              callout: '',
            },
          ];

      res.json({
        title: String(parsed.title || docTitleHint || 'Material Gerado por I.A.').trim(),
        subtitle: String(parsed.subtitle || '').trim(),
        pages,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erro ao gerar documento estruturado com I.A.';
      console.error('Content generator error:', message);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: { server: httpServer },
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Caderno Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
