/**
 * Tipos do estado compartilhado e validadores das fronteiras `unknown`.
 *
 * As funcoes de normalizacao dos outros modulos ja devolvem estruturas
 * conhecidas; os validadores abaixo aceitam `unknown` e reconstroem a forma
 * esperada sem confiar no tipo declarado pelo chamador.
 */

export type Causa = 'conceito' | 'conta' | 'leitura' | 'chute';

/** Chaves de motivo na ordem canonica. */
export const CAUSE_NAMES: readonly Causa[] = Object.freeze(['conceito', 'conta', 'leitura', 'chute']);

export interface Causas {
  conceito: number;
  conta: number;
  leitura: number;
  chute: number;
}

export interface CardImage {
  id: string;
  mediaType: string;
  width: number;
  height: number;
  alt: string;
}

export interface Card {
  id: string;
  numero?: string;
  materia?: string;
  tema?: string;
  tag?: string;
  pergunta?: string;
  resposta?: string;
  dica?: string;
  dica2?: string;
  alternativas?: string[];
  correta?: number;
  tipo?: string;
  referencia?: string;
  origem?: string;
  at?: string;
  causaOriginal?: string;
  variacaoDe?: string;
  imagem?: CardImage | null;
  editadoEm?: string;
  [key: string]: unknown;
}

export interface ProgressRecord {
  stage: number;
  hits: number;
  misses: number;
  nextDue: string | null;
  at: string;
  streak: number;
  causas: Causas;
  ultimaCausa: Causa | '';
  answeredOn: string | null;
}

export interface ThemeRecord {
  label: string;
  level: number;
  hits: number;
  misses: number;
  at: string;
  causas: Causas;
}

export type ThemeMap = Record<string, ThemeRecord>;
export type DailyMap = Record<string, string[]>;

export interface DeletedRecord {
  id: string;
  at: string;
}

export interface ThemeDeletedRecord {
  key: string;
  at: string;
}

export interface TagOverride {
  tag: string;
  at: string;
}

export interface EditRecord {
  pergunta: string;
  resposta: string;
  dica: string;
  dica2: string;
  imagem: CardImage | null;
  at: string;
}

export interface HiddenRecord {
  at: string;
  oculto: boolean;
}

export interface ExplicacaoRecord {
  texto: string;
  at: string;
}

export interface SemanaRecord {
  at: string;
  temas: Record<string, { h: number; m: number }>;
}

export interface FlashcardsState {
  version: number;
  progress: Record<string, ProgressRecord>;
  cards: Card[];
  deleted: DeletedRecord[];
  themes: ThemeMap;
  tags: Record<string, TagOverride>;
  themeDeleted: ThemeDeletedRecord[];
  edits: Record<string, EditRecord>;
  ocultos: Record<string, HiddenRecord>;
  daily: DailyMap;
  explicacoes: Record<string, ExplicacaoRecord>;
  semanas: Record<string, SemanaRecord>;
  last: null;
}

export type RespreadState = Record<string, unknown> & {
  progress: Record<string, ProgressRecord>;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function asObject(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}

export function asUnknownArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function toCount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function isCausa(value: unknown): value is Causa {
  return value === 'conceito' || value === 'conta' || value === 'leitura' || value === 'chute';
}

export function asCausas(value: unknown): Causas {
  const source = isRecord(value) ? value : {};
  return {
    conceito: toCount(source.conceito),
    conta: toCount(source.conta),
    leitura: toCount(source.leitura),
    chute: toCount(source.chute),
  };
}

export function asCardImage(value: unknown): CardImage | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.mediaType !== 'string') return null;
  return {
    id: value.id,
    mediaType: value.mediaType,
    width: typeof value.width === 'number' ? value.width : 0,
    height: typeof value.height === 'number' ? value.height : 0,
    alt: typeof value.alt === 'string' ? value.alt : '',
  };
}

export function isCardLike(value: unknown): value is Card {
  return isRecord(value) && typeof value.id === 'string';
}

export function asCardList(value: unknown): Card[] {
  const out: Card[] = [];
  for (const item of asUnknownArray(value)) {
    if (isCardLike(item)) out.push(item);
  }
  return out;
}

export function asThemeMap(value: unknown): ThemeMap {
  const out: ThemeMap = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    out[key] = {
      label: typeof raw.label === 'string' ? raw.label : '',
      level: typeof raw.level === 'number' ? raw.level : 0,
      hits: toCount(raw.hits),
      misses: toCount(raw.misses),
      at: typeof raw.at === 'string' ? raw.at : '',
      causas: asCausas(raw.causas),
    };
  }
  return out;
}

export function asDailyMap(value: unknown): DailyMap {
  const out: DailyMap = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    const ids: string[] = [];
    for (const item of asUnknownArray(raw)) {
      if (typeof item === 'string') ids.push(item);
    }
    out[key] = ids;
  }
  return out;
}

export function asDeletedList(value: unknown): DeletedRecord[] {
  const out: DeletedRecord[] = [];
  for (const item of asUnknownArray(value)) {
    if (!isRecord(item) || typeof item.id !== 'string') continue;
    out.push({ id: item.id, at: typeof item.at === 'string' ? item.at : '' });
  }
  return out;
}

export function asThemeDeletedList(value: unknown): ThemeDeletedRecord[] {
  const out: ThemeDeletedRecord[] = [];
  for (const item of asUnknownArray(value)) {
    if (!isRecord(item) || typeof item.key !== 'string') continue;
    out.push({ key: item.key, at: typeof item.at === 'string' ? item.at : '' });
  }
  return out;
}

export function asTagOverrides(value: unknown): Record<string, TagOverride> {
  const out: Record<string, TagOverride> = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw) || typeof raw.tag !== 'string') continue;
    out[key] = { tag: raw.tag, at: typeof raw.at === 'string' ? raw.at : '' };
  }
  return out;
}

export function asEditMap(value: unknown): Record<string, EditRecord> {
  const out: Record<string, EditRecord> = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    if (typeof raw.pergunta !== 'string' || typeof raw.resposta !== 'string') continue;
    out[key] = {
      pergunta: raw.pergunta,
      resposta: raw.resposta,
      dica: typeof raw.dica === 'string' ? raw.dica : '',
      dica2: typeof raw.dica2 === 'string' ? raw.dica2 : '',
      imagem: asCardImage(raw.imagem),
      at: typeof raw.at === 'string' ? raw.at : '',
    };
  }
  return out;
}

export function asHiddenMap(value: unknown): Record<string, HiddenRecord> {
  const out: Record<string, HiddenRecord> = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    out[key] = {
      at: typeof raw.at === 'string' ? raw.at : '',
      oculto: raw.oculto === true,
    };
  }
  return out;
}

export function asExplicacoesMap(value: unknown): Record<string, ExplicacaoRecord> {
  const out: Record<string, ExplicacaoRecord> = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw) || typeof raw.texto !== 'string') continue;
    out[key] = { texto: raw.texto, at: typeof raw.at === 'string' ? raw.at : '' };
  }
  return out;
}

export function asSemanasMap(value: unknown): Record<string, SemanaRecord> {
  const out: Record<string, SemanaRecord> = {};
  if (!isRecord(value)) return out;
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    const temas: Record<string, { h: number; m: number }> = {};
    const origem = isRecord(raw.temas) ? raw.temas : {};
    for (const [tema, contagem] of Object.entries(origem)) {
      if (!isRecord(contagem)) continue;
      temas[tema] = { h: toCount(contagem.h), m: toCount(contagem.m) };
    }
    out[key] = { at: typeof raw.at === 'string' ? raw.at : '', temas };
  }
  return out;
}
