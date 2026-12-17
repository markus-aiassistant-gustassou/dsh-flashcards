/**
 * Formas usadas pelos testes do host para ler o estado devolvido pela loja.
 * A loja guarda um registro aberto; os testes sabem quais campos gravaram,
 * entao a conversao de tipo fica isolada aqui, sem `any` explicito.
 */

export interface TestProgressRecord {
  stage?: number;
  hits?: number;
  misses?: number;
  nextDue?: string;
  at?: string;
  answeredOn?: string;
  streak?: number;
  causas?: { conceito?: number; conta?: number; leitura?: number };
}

export interface TestCard {
  id?: string;
  numero?: string;
  materia?: string;
  tema?: string;
  tag?: string;
  pergunta?: string;
  resposta?: string;
  dica?: string;
  dica2?: string;
  tipo?: string;
  referencia?: string;
  at?: string;
  origem?: string;
  causaOriginal?: string;
  variacaoDe?: string;
  imagem?: {
    id?: string;
    mediaType?: string;
    width?: number;
    height?: number;
    alt?: string;
  } | null;
  editadoEm?: string;
  [key: string]: unknown;
}

export interface TestTheme {
  label?: string;
  level?: number;
  hits?: number;
  misses?: number;
  at?: string;
  causas?: { conceito?: number; conta?: number; leitura?: number };
}

export interface TestState {
  app?: string;
  version?: number;
  savedAt?: string;
  progress: {
    q3: TestProgressRecord;
    q27: TestProgressRecord;
    q28: TestProgressRecord;
    [key: string]: TestProgressRecord;
  };
  cards: TestCard[];
  deleted: Array<{ id?: string; at?: string; [key: string]: unknown }>;
  themes: Record<string, TestTheme>;
  daily?: Record<string, string[]>;
  tags?: Record<string, { tag?: string; at?: string }>;
  themeDeleted?: Array<{ key?: string; at?: string }>;
  explicacoes?: Record<string, { texto?: string; at?: string }>;
  semanas?: Record<string, { at?: string; temas?: Record<string, { h?: number; m?: number }> }>;
  last?: null;
  [key: string]: unknown;
}

export function asTestState(value: unknown): TestState {
  return value as TestState;
}
