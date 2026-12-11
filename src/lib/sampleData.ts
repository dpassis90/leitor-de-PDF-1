import type { Folder, NotePage, StudyNote } from '../types/study';

export const SAMPLE_BIOLOGY_IMAGE = '/src/assets/images/sample_biology_cell_1796315155355.jpg';

export function createStarterFolders(ownerId: string): Folder[] {
  return [
    {
      id: 'folder_biologia',
      ownerId,
      name: 'Biologia Celular',
      parentId: '',
      color: '#1d4ed8',
    },
    {
      id: 'folder_biologia_resumos',
      ownerId,
      name: 'Resumos & Mapas',
      parentId: 'folder_biologia',
      color: '#0f766e',
    },
    {
      id: 'folder_historia',
      ownerId,
      name: 'História & Humanidades',
      parentId: '',
      color: '#b45309',
    },
  ];
}

export function createStarterNotes(ownerId: string): {
  notes: StudyNote[];
  pagesByNote: Record<string, NotePage[]>;
} {
  const note1Id = 'note_celula_eucariotica';
  const note2Id = 'note_metodo_cornell';

  const note1RichHtml = `
    <h1>Estrutura da Célula Eucariótica Vegetal</h1>
    <p>As células eucarióticas vegetais possuem núcleo delimitado por envoltório nuclear, além de organelas exclusivas como <strong>parede celular de celulose</strong>, <strong>cloroplastos</strong> e um grande <strong>vacúolo central</strong> responsável pela regulação osmótica.</p>
    <h2>Comparativo de Organelas Principais</h2>
    <table>
      <thead>
        <tr>
          <th>Organela</th>
          <th>Função Principal</th>
          <th>Exclusiva de Vegetais?</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Cloroplasto</td>
          <td>Fotossíntese e síntese de glicose a partir de energia luminosa</td>
          <td>Sim (plantas e algas)</td>
        </tr>
        <tr>
          <td>Mitocôndria</td>
          <td>Respiração celular e produção de ATP</td>
          <td>Não (presente em eucariotos)</td>
        </tr>
        <tr>
          <td>Vacúolo Central</td>
          <td>Armazenamento de água, íons e manutenção do turgor celular</td>
          <td>Sim (em grande volume)</td>
        </tr>
        <tr>
          <td>Complexo de Golgi</td>
          <td>Modificação, empacotamento e secreção de proteínas e polissacarídeos</td>
          <td>Não</td>
        </tr>
      </tbody>
    </table>
    <p><em>Dica de revisão:</em> Utilize a caneta stylus na aba de anotação visual abaixo ou selecione um trecho e abra o Assistente de IA flutuante para gerar esquemas e diagramas.</p>
  `.trim();

  const note1PlainText =
    'Estrutura da Célula Eucariótica Vegetal. As células eucarióticas vegetais possuem núcleo delimitado por envoltório nuclear, além de organelas exclusivas como parede celular de celulose, cloroplastos e um grande vacúolo central responsável pela regulação osmótica. Comparativo de Organelas Principais: Cloroplasto realiza fotossíntese e síntese de glicose; Mitocôndria realiza respiração celular e produção de ATP; Vacúolo Central armazena água e mantém o turgor; Complexo de Golgi modifica e secreta proteínas e polissacarídeos.';

  const note2RichHtml = `
    <h1>Guia Rápido: Revisão Ativa e Método Cornell</h1>
    <p>Combine leitura de PDFs com marcações estratégicas e síntese em três camadas:</p>
    <ul>
      <li><strong>Coluna de Tópicos:</strong> Palavras-chave e perguntas centrais para autoavaliação.</li>
      <li><strong>Área de Notas:</strong> Anotações manuscritas com caneta stylus, tabelas comparativas e gráficos de progresso.</li>
      <li><strong>Síntese Final:</strong> Resumo de 3 a 5 linhas ao pé da página ou gerado com a IA flutuante.</li>
    </ul>
  `.trim();

  const note2PlainText =
    'Guia Rápido: Revisão Ativa e Método Cornell. Combine leitura de PDFs com marcações estratégicas e síntese em três camadas: Coluna de Tópicos (palavras-chave e perguntas centrais), Área de Notas (anotações manuscritas, tabelas e gráficos), e Síntese Final (resumo ao pé da página).';

  const notes: StudyNote[] = [
    {
      id: note1Id,
      ownerId,
      folderId: 'folder_biologia',
      title: 'Biologia Celular — Célula Vegetal',
      docType: 'note',
      paperStyle: 'lined',
      tags: ['Biologia', 'Citologia', 'Prova'],
      isPinned: true,
      isFavorite: true,
      richHtml: note1RichHtml,
      plainText: note1PlainText,
      pageCount: 1,
      pdfFileName: '',
      localUpdatedMs: Date.now(),
    },
    {
      id: note2Id,
      ownerId,
      folderId: 'folder_biologia_resumos',
      title: 'Técnicas de Estudo — Método Cornell',
      docType: 'note',
      paperStyle: 'cornell',
      tags: ['Metodologia', 'Revisão'],
      isPinned: false,
      isFavorite: false,
      richHtml: note2RichHtml,
      plainText: note2PlainText,
      pageCount: 1,
      pdfFileName: '',
      localUpdatedMs: Date.now() - 60000,
    },
  ];

  const pagesByNote: Record<string, NotePage[]> = {
    [note1Id]: [
      {
        id: 'page_1',
        ownerId,
        noteId: note1Id,
        pageNumber: 1,
        extractedText: note1PlainText,
        strokes: [
          {
            id: 'stroke_sample_1',
            tool: 'highlighter',
            color: '#facc15',
            width: 18,
            opacity: 0.38,
            points: [
              { x: 185, y: 196, p: 0.6 },
              { x: 350, y: 196, p: 0.65 },
              { x: 465, y: 198, p: 0.6 },
            ],
          },
        ],
        highlights: [],
        textBoxes: [
          {
            id: 'tb_sample_1',
            x: 52,
            y: 410,
            text: 'Lembrar: Cloroplastos possuem DNA próprio (teoria endossimbiótica).',
            color: '#1e3a8a',
            bgColor: '#dbeafe',
          },
        ],
        embeddedCharts: [
          {
            id: 'chart_sample_1',
            title: 'Composição Biomolecular Média (%)',
            chartType: 'bar',
            data: [
              { label: 'Água', value: 70 },
              { label: 'Proteínas', value: 15 },
              { label: 'Ác. Nucleicos', value: 7 },
              { label: 'Polissacarídeos', value: 5 },
              { label: 'Lipídios', value: 3 },
            ],
          },
        ],
        backgroundImage: SAMPLE_BIOLOGY_IMAGE,
      },
    ],
    [note2Id]: [
      {
        id: 'page_1',
        ownerId,
        noteId: note2Id,
        pageNumber: 1,
        extractedText: note2PlainText,
        strokes: [],
        highlights: [],
        textBoxes: [],
        embeddedCharts: [],
        backgroundImage: '',
      },
    ],
  };

  return { notes, pagesByNote };
}
