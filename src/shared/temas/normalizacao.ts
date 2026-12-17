/**
 * Normalizacao dos temas: chave, tag, registro do placar e mapa de temas.
 *
 * A chave agrupa grafias diferentes da mesma tag. O nível é gravado, e não
 * recalculado de acertos menos erros, porque depois que o tema bate no teto
 * a diferença não sabe quanto havia sobrado acima dele: um tema com 20
 * acertos e 1 erro precisa poder descer de um degrau.
 *
 * O tema também soma os motivos dos erros, para a dashboard separar falta de
 * conteúdo de conta e de leitura.
 */
import { config } from '../config.ts';
import { CAUSAS, causeTotal, emptyCausas, normalizeCause, toCausas, type Causas } from '../causas.ts';

export const THEME_MAX = config.themes.maxLevel;
export const THEME_MAX_LEN = config.themes.maxLabelLength;
const THEME_KEY_MAX = config.themes.keyLength;
const LEGACY_THEME_KEY_MAX = config.themes.legacyKeyLength;
export const FALLBACK_LABEL = 'Geral - sem tema';
export const FALLBACK_KEY = 'geral-sem-tema';

export const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const DASHES = /\s*[\u2013\u2014\u2212]\s*/g;

/** Registro do placar de um tema. */
export interface ThemeRecord {
  label: string;
  level: number;
  hits: number;
  misses: number;
  at: string;
  causas: Causas;
}

/** Mapa de registros de tema por chave. */
export type ThemeMap = Record<string, ThemeRecord>;

/** Entrada tolerante para comparar registros que podem vir parciais. */
export interface ThemeRecordInput {
  label?: unknown;
  level?: unknown;
  hits?: unknown;
  misses?: unknown;
  at?: unknown;
  causas?: unknown;
}

/** Entrada de um lote de acertos e erros para aplicar ao tema. */
export interface ThemeResultInput {
  tag?: unknown;
  acertos?: unknown;
  erros?: unknown;
  causa?: unknown;
  at?: unknown;
}

/** Troca de tag de um cartao. */
export interface TagOverride {
  tag: string;
  at: string;
}

/** Mapa de trocas de tag por id de cartao. */
export type TagOverrideMap = Record<string, TagOverride>;

/** Lapide de um tema apagado ou renomeado. */
export interface ThemeTombstone {
  key: string;
  at: string;
}

/**
 * @param value
 * @returns objeto simples ou nulo
 */
export function asObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/**
 * @param value
 * @returns texto em uma linha
 */
function oneLine(value: unknown): string {
  return String(value).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * @param value
 * @returns a tag canônica, sem acento, minúscula e com hífens.
 */
export function themeKey(value: unknown): string {
  if (typeof value !== 'string') return '';
  const ascii = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ascii
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, THEME_KEY_MAX)
    .replace(/-+$/, '');
}

/**
 * Chave da versao anterior, que cortava no tamanho legado. Serve para ler lapides antigas.
 *
 * @param key chave atual
 * @returns chave no formato legado
 */
export function legacyKeyOf(key: string): string {
  return String(key).slice(0, LEGACY_THEME_KEY_MAX).replace(/-+$/, '');
}

/**
 * Versão estrita, para o que entra agora. Recusa vazio e acima do limite de caracteres.
 *
 * @param value
 * @returns tag limpa
 */
export function cleanTag(value: unknown): string {
  if (typeof value !== 'string') throw new Error('informe a tag do tema');
  const text = oneLine(value).replace(DASHES, ' - ').replace(/\s+/g, ' ').trim();
  if (text === '') throw new Error('informe a tag do tema');
  if (text.length > THEME_MAX_LEN) throw new Error('a tag do tema passa de ' + THEME_MAX_LEN + ' caracteres');
  return text;
}

/**
 * Versão tolerante, para o que já está gravado: corta no limite em vez de recusar.
 *
 * @param value
 * @returns tag limpa ou vazia quando nao serve
 */
export function normalizeTag(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = oneLine(value).replace(DASHES, ' - ').replace(/\s+/g, ' ').trim();
  if (text.length <= THEME_MAX_LEN) return text;
  const cut = text.slice(0, THEME_MAX_LEN);
  const space = cut.lastIndexOf(' ');
  return (space > 40 ? cut.slice(0, space) : cut).trim();
}

/**
 * Tag padrão de um cartão que chegou sem tag.
 *
 * @param materia
 * @param tema
 * @returns tag padrao
 */
export function defaultTag(materia: unknown, tema: unknown): string {
  const a = normalizeTag(materia);
  const b = normalizeTag(tema);
  if (a && b) return normalizeTag(a + ' - ' + b);
  return a || b || FALLBACK_LABEL;
}

/**
 * @param value
 * @returns nivel limitado entre 0 e THEME_MAX
 */
export function toLevel(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(THEME_MAX, Math.max(0, Math.floor(n)));
}

/**
 * @param value
 * @returns contador nao negativo
 */
function toCount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * @param raw
 * @returns registro do tema normalizado
 */
export function normalizeThemeRecord(raw: unknown): ThemeRecord {
  const value = asObject(raw);
  if (!value) return { label: FALLBACK_LABEL, level: 0, hits: 0, misses: 0, at: '', causas: emptyCausas() };
  return {
    label: normalizeTag(value.label) || FALLBACK_LABEL,
    level: toLevel(value.level),
    hits: toCount(value.hits),
    misses: toCount(value.misses),
    at: typeof value.at === 'string' ? value.at : '',
    causas: toCausas(value.causas),
  };
}

/**
 * Ordem total e determinística entre dois registros do mesmo tema. Usada na
 * fusão para dois aparelhos chegarem ao mesmo vencedor.
 *
 * @param a
 * @param b
 * @returns numero negativo, zero ou positivo na ordem
 */
export function compareThemeRecords(a: ThemeRecordInput, b: ThemeRecordInput): number {
  const atLeft = typeof a.at === 'string' ? a.at : '';
  const atRight = typeof b.at === 'string' ? b.at : '';
  if (atLeft !== atRight) return atLeft < atRight ? -1 : 1;
  for (const key of ['level', 'hits', 'misses'] as const) {
    const left = Number(a[key]) || 0;
    const right = Number(b[key]) || 0;
    if (left !== right) return left < right ? -1 : 1;
  }
  const causeLeft = causeTotal(a.causas);
  const causeRight = causeTotal(b.causas);
  if (causeLeft !== causeRight) return causeLeft < causeRight ? -1 : 1;
  const leftCauses = toCausas(a.causas);
  const rightCauses = toCausas(b.causas);
  for (const key of CAUSAS) {
    if (leftCauses[key] !== rightCauses[key]) return leftCauses[key] < rightCauses[key] ? -1 : 1;
  }
  const labelLeft = typeof a.label === 'string' ? a.label : '';
  const labelRight = typeof b.label === 'string' ? b.label : '';
  if (labelLeft === labelRight) return 0;
  return labelLeft < labelRight ? -1 : 1;
}

/**
 * @param raw
 * @returns mapa de temas normalizado
 */
export function normalizeThemes(raw: unknown): ThemeMap {
  const out: ThemeMap = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const rawKey of Object.keys(source)) {
    if (DANGEROUS.has(rawKey)) continue;
    const value = asObject(source[rawKey]);
    const explicit = value ? normalizeTag(value.label) : '';
    const record = normalizeThemeRecord(value);
    const key = themeKey(explicit) || themeKey(rawKey) || FALLBACK_KEY;
    if (DANGEROUS.has(key) || key === '') continue;
    // Sem rótulo próprio, o nome sai da chave para não perder a identidade.
    const label = explicit
      || (record.label !== FALLBACK_LABEL ? record.label : '')
      || oneLine(rawKey.replace(/-/g, ' '))
      || FALLBACK_LABEL;
    const normalized: ThemeRecord = { ...record, label };
    const previous = out[key];
    out[key] = previous ? (compareThemeRecords(previous, normalized) >= 0 ? previous : normalized) : normalized;
  }
  return out;
}

/**
 * Aplica um lote de acertos e erros ao tema da tag. O nível sobe e desce um a
 * um, preso entre 0 e THEME_MAX; os contadores sempre somam. Com zero e zero, garante
 * que o tema exista e só mexe nos motivos quando um motivo vem junto: é assim
 * que o cartão cadastrado por uma conversa registra o diagnóstico sem custar
 * um degrau do tema.
 *
 * @param themes
 * @param input
 * @returns mapa de temas atualizado
 */
export function applyThemeResult(themes: unknown, input: ThemeResultInput = {}): ThemeMap {
  const base = normalizeThemes(themes);
  const label = normalizeTag(input.tag) || FALLBACK_LABEL;
  const key = themeKey(label) || FALLBACK_KEY;
  const acertos = toCount(input.acertos);
  const erros = toCount(input.erros);
  const causa = normalizeCause(input.causa);
  const stamp = typeof input.at === 'string' ? input.at : '';
  const previous = base[key];

  if (acertos + erros === 0 && causa === '') {
    if (previous) return base;
    return { ...base, [key]: { label, level: 0, hits: 0, misses: 0, at: stamp, causas: emptyCausas() } };
  }

  const rec: ThemeRecord = previous || { label, level: 0, hits: 0, misses: 0, at: '', causas: emptyCausas() };
  const causas: Causas = { ...rec.causas };
  if (causa !== '') causas[causa] += 1;
  return {
    ...base,
    [key]: {
      label,
      level: toLevel(rec.level + acertos - erros),
      hits: rec.hits + acertos,
      misses: rec.misses + erros,
      at: stamp > rec.at ? stamp : rec.at,
      causas,
    },
  };
}

/**
 * Primeiro retrato de um arquivo antigo, sem mapa de temas. A soma do
 * progresso de todos os cartões daquela tag vira o nível inicial.
 *
 * @param cards
 * @param progress
 * @returns mapa de temas semeado
 */
export function seedThemes(cards: unknown, progress: unknown): ThemeMap {
  const list: readonly unknown[] = Array.isArray(cards) ? cards : [];
  const saved: Record<string, unknown> = asObject(progress) ?? {};
  const out: ThemeMap = {};
  for (const card of list) {
    if (!card || typeof card !== 'object') continue;
    const record = card as Record<string, unknown>;
    const label = normalizeTag(record.tag) || defaultTag(record.materia, record.tema);
    const key = themeKey(label) || FALLBACK_KEY;
    if (DANGEROUS.has(key) || key === '') continue;
    const cardId = typeof record.id === 'string' ? record.id : String(record.id);
    const rec: Record<string, unknown> = asObject(saved[cardId]) ?? {};
    const hits = toCount(rec.hits);
    const misses = toCount(rec.misses);
    const causas = toCausas(rec.causas);
    const at = typeof rec.at === 'string' ? rec.at : '';
    const previous = out[key];
    if (!previous) {
      out[key] = { label, level: toLevel(hits - misses), hits, misses, at, causas };
      continue;
    }
    const totalHits = previous.hits + hits;
    const totalMisses = previous.misses + misses;
    const totalCausas: Causas = { ...previous.causas };
    for (const cause of CAUSAS) totalCausas[cause] += causas[cause];
    out[key] = {
      label: previous.label,
      level: toLevel(totalHits - totalMisses),
      hits: totalHits,
      misses: totalMisses,
      at: at > previous.at ? at : previous.at,
      causas: totalCausas,
    };
  }
  return out;
}

/**
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeThemes(local: unknown, remote: unknown): ThemeMap {
  const a = normalizeThemes(local);
  const b = normalizeThemes(remote);
  const out: ThemeMap = { ...a };
  for (const key of Object.keys(b)) {
    if (DANGEROUS.has(key)) continue;
    const left = out[key];
    const right = b[key];
    if (!right) continue;
    out[key] = left ? (compareThemeRecords(left, right) >= 0 ? left : right) : right;
  }
  return out;
}
