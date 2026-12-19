import type { Causa } from '../shared/causas.ts';
import type {
  DailyMap,
  DeletedRecord,
  ProgressRecord,
  TagOverride,
  ThemeDeletedRecord,
  ThemeMap,
} from '../shared/state-types.ts';
import type { EditMap, HiddenMap, ImageMeta } from '../shared/overrides.ts';
import type { Explicacoes, Semanas } from '../shared/anotacoes.ts';

export type { Causa, DailyMap, DeletedRecord, EditMap, HiddenMap, ImageMeta, ProgressRecord, TagOverride, ThemeDeletedRecord, ThemeMap };
export type { Explicacoes, Semanas };

/** Cartao do painel. Os campos basicos sempre existem depois da normalizacao. */
export interface Flashcard {
  id: string;
  numero: string;
  materia: string;
  tema: string;
  tag: string;
  pergunta: string;
  resposta: string;
  dica: string;
  dica2: string;
  alternativas?: string[];
  correta?: number;
  tipo?: string;
  referencia?: string;
  origem?: string;
  at?: string;
  causaOriginal?: Causa | '';
  variacaoDe?: string;
  imagem?: ImageMeta | null;
}

/** Retrato guardado para desfazer a ultima resposta ou adiamento. */
export interface UndoSnapshot {
  cardId: string;
  themeKey?: string;
  previous: ProgressRecord | null;
  themes: ThemeMap;
}

/** Estado completo manipulado pelo painel. */
export interface PanelState {
  version: number;
  progress: Record<string, ProgressRecord>;
  cards: Flashcard[];
  deleted: DeletedRecord[];
  themes: ThemeMap;
  tags: Record<string, TagOverride>;
  themeDeleted: ThemeDeletedRecord[];
  edits: EditMap;
  ocultos: HiddenMap;
  daily: DailyMap;
  explicacoes: Explicacoes;
  semanas: Semanas;
  last: UndoSnapshot | null;
  updatedAt?: string;
}

/** Rascunho do formulario de novo cartao. */
export interface CardDraft {
  materia: string;
  tema: string;
  tag: string;
  pergunta: string;
  resposta: string;
  dica: string;
  dica2: string;
  alternativas: string[];
  correta: number;
  imagem: ImageMeta | null;
}

/** Rascunho da edicao de um cartao existente. */
export interface CardEditDraft {
  pergunta: string;
  resposta: string;
  dica: string;
  dica2: string;
  imagem: ImageMeta | null;
}

export type SavedMode = 'checking' | 'disk' | 'local';

export interface ResultadoRevisao {
  card: Flashcard;
  ok: boolean;
  causa: Causa | '';
  nextDue: string | null;
}

export type ThemeStatusFilter = 'todos' | 'atencao' | 'hoje' | 'dominados' | 'empacotados';

export type SimuladoFiltroStatus = 'todos' | 'atencao' | 'empacotados';

export type SimuladoFase = 'pergunta' | 'revelado' | 'marcado' | 'resumo';

export interface SimuladoResposta {
  cardId: string | undefined;
  ok: boolean | null;
  causa: Causa | '';
  segundos: number;
  esgotado: boolean;
}

export interface SimuladoFiltros {
  materia: string;
  area: string;
  status: string;
  tema: string;
}

export interface SimuladoState {
  itens: string[];
  indice: number;
  fase: SimuladoFase;
  restante: number;
  duracao: number;
  esgotado: boolean;
  respostas: SimuladoResposta[];
  semente: number;
  filtros: SimuladoFiltros;
  livre: boolean;
}

export interface MergeConfirm {
  fromKey: string;
  fromLabel: string;
  intoKey: string;
  intoLabel: string;
}

export interface FonteBloqueada {
  host: string;
  count?: number | string;
  [key: string]: unknown;
}

export interface HostSettings {
  submitFromChats?: boolean;
  timeZone?: string;
  dailyLimit?: number;
  workspaceRoots?: unknown[];
  examName?: string;
  examDate?: string;
  sourcesEnabled?: boolean;
  allowSourceRequests?: boolean;
  allowedDomains?: unknown[];
}

export interface ExamLoad {
  faltam: number | null;
  carga: { dia: string; count: number }[];
  pendentes: number;
  ritmo: number | null;
  hoje: string;
}

export interface ConstanciaDia {
  date: string;
  count: number;
}

export interface ConstanciaView {
  janela: number;
  dias: ConstanciaDia[];
  total: number;
  sequencia: number;
  ativaHoje: boolean;
  semHistorico: boolean;
}

export interface EvolucaoView {
  temAtual: boolean;
  temAnterior: boolean;
  estaSemana: { h: number; m: number };
  semanaAnterior: { h: number; m: number };
  porTemaSemanaPassada: Record<string, { h: number; m: number }>;
}
