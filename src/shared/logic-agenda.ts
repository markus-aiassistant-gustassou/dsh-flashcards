import { BASE_CARDS } from './base-cards.ts';
import { emptyCausas, normalizeCause, toCausas } from './causas.ts';
import { config } from './config.ts';
import { applyEdits, isHidden } from './overrides.ts';
import { CAUSE_NAMES, asCardList, asCausas, asObject, isCausa, isRecord, toCount, type Card, type Causa, type Causas, type ProgressRecord } from './state-types.ts';
import { withTagOverrides } from './themes.ts';

/**
 * Escada do acerto. Quem acerta sobe um degrau e volta no intervalo daquele
 * degrau, com um desvio pequeno e deterministico.
 *
 * O primeiro acerto cai no degrau de 3 a 4 dias, que e o que diferencia o
 * acerto do erro. Antes, acerto e erro caiam no mesmo dia seguinte, e a fila
 * inteira voltava junta.
 */
export const INTERVALS: number[] = [...config.review.intervals];
export const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

/** Rotulo curto de cada motivo, para mensagem e documentacao. */
export const CAUSA_LABELS: Readonly<Record<Causa, string>> = Object.freeze({
  conceito: 'lacuna teorica',
  conta: 'conta ou distracao',
  leitura: 'leitura do enunciado',
  chute: 'chute',
});

/** Cartao empacado: erros seguidos a partir deste numero. */
export const LEECH_AT = config.review.leechAt;

/** Revisoes por dia quando a preferencia nao existe. */
export const DAILY_LIMIT_DEFAULT = config.daily.defaultLimit;
export const DAILY_LIMIT_MAX = config.daily.maxLimit;

const MAX_STAGE = INTERVALS.length - 1;

/** Dias ate voltar, por motivo de erro. Sem motivo, o comportamento antigo. */
const ERRO_DIAS: Readonly<Record<Causa, number>> = Object.freeze({ conceito: 1, conta: 2, leitura: 2, chute: 1 });

/**
 * @param {unknown} zone
 * @returns {boolean}
 */
export function isValidTimeZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || zone.trim() === '') return false;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zone });
    return true;
  } catch (error) {
    return false;
  }
}

function isDateLike(value: unknown): value is Date {
  if (typeof value !== 'object' || value === null) return false;
  if (!('getTime' in value) || typeof value.getTime !== 'function') return false;
  return Number.isFinite(Number(value.getTime()));
}

/**
 * Data de hoje no fuso escolhido, nunca no fuso do processo. O servidor roda
 * em UTC e o navegador em Sao Paulo, entao os dois precisam da mesma regra.
 *
 * @param {string} [timeZone]
 * @param {Date} [now]
 * @returns {string}
 */
export function todayISO(timeZone: unknown = DEFAULT_TIME_ZONE, now: unknown = new Date()): string {
  const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const instant = isDateLike(now) ? now : new Date();
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(instant);
  } catch (error) {
    const m = String(instant.getMonth() + 1).padStart(2, '0');
    const day = String(instant.getDate()).padStart(2, '0');
    return instant.getFullYear() + '-' + m + '-' + day;
  }
}

/** @param {string} iso @param {number} days */
export function addDays(iso: string, days: number): string {
  const parts = String(iso).split('-').map(Number);
  const dt = new Date(parts[0]!, parts[1]! - 1, parts[2]! + days);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return dt.getFullYear() + '-' + mm + '-' + dd;
}

/** Numero de dias entre duas datas ISO, sem depender do fuso do processo. */
export function dayNumber(iso: string): number {
  const parts = String(iso).split('-').map(Number);
  return Date.UTC(parts[0]!, parts[1]! - 1, parts[2]!) / 86400000;
}

function toStage(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_STAGE, Math.max(0, Math.floor(n)));
}

export function toISODate(value: unknown): string | null {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

/**
 * Um registro de cartao. A ordem das chaves e a mesma nas duas metades, porque
 * a chave de conteudo serializa este objeto e o teste de paridade compara o
 * texto final.
 *
 * Registro antigo, sem `streak`, deduz a sequencia: sem nenhum acerto
 * registrado, todo erro foi seguido.
 *
 * @param {unknown} rec
 */
export function normalizeRecord(rec: unknown): ProgressRecord {
  const empty: ProgressRecord = {
    stage: 0,
    hits: 0,
    misses: 0,
    nextDue: null,
    at: '',
    streak: 0,
    causas: asCausas(emptyCausas()),
    ultimaCausa: '',
    answeredOn: null,
  };
  if (!isRecord(rec)) return empty;
  const hits = toCount(rec.hits);
  const misses = toCount(rec.misses);
  const hasStreak = Object.prototype.hasOwnProperty.call(rec, 'streak') && Number.isFinite(Number(rec.streak));
  const canonical = normalizeCause(rec.ultimaCausa);
  const ultimaCausa: Causa | '' = isCausa(canonical) ? canonical : '';
  return {
    stage: toStage(rec.stage),
    hits,
    misses,
    nextDue: toISODate(rec.nextDue),
    at: typeof rec.at === 'string' ? rec.at : '',
    streak: hasStreak ? toCount(rec.streak) : (hits === 0 ? misses : 0),
    causas: asCausas(toCausas(rec.causas)),
    ultimaCausa,
    answeredOn: toISODate(rec.answeredOn),
  };
}

/** @param {string} iso @returns {number} */
function answerDay(iso: string): string | null {
  return toISODate(iso);
}

export function isDue(rec: unknown, today: string): boolean {
  const r = normalizeRecord(rec);
  return !r.nextDue || r.nextDue <= today;
}

export interface UpcomingItem {
  card: Card;
  nextDue: string;
  index: number;
}

/**
 * Todos os cartoes: base mais os proprios, com as camadas de arquivamento e
 * edicao por cima. Arquivado sai da fila, mas continua no estado; `includeHidden`
 * serve para as telas de administracao e para mover tags na mescla.
 *
 * @param {object} state
 * @param {{ includeHidden?: boolean }} [options]
 * @returns {Array<object>}
 */
export function allCards(state: unknown, options: { includeHidden?: boolean } = {}): Card[] {
  const source = asObject(state);
  const custom = asCardList(source && Array.isArray(source.cards) ? source.cards : []);
  const customIds = new Set(custom.map((c) => c.id));
  let list: Card[] = [...BASE_CARDS.filter((c) => !customIds.has(c.id)), ...custom];
  if (options.includeHidden !== true) {
    list = list.filter((card) => !isHidden(source?.ocultos, card.id));
  }
  const withTags = asCardList(withTagOverrides(list, source?.tags));
  return asCardList(applyEdits(withTags, source?.edits));
}

export function dueIds(state: unknown, today: string): Card[] {
  const progress = asObject(asObject(state)?.progress) ?? {};
  return allCards(state).filter((c) => isDue(progress[c.id], today));
}

export function upcoming(state: unknown, today: string): UpcomingItem[] {
  const progress = asObject(asObject(state)?.progress) ?? {};
  const out: UpcomingItem[] = [];
  allCards(state).forEach((card, index) => {
    const rec = normalizeRecord(progress[card.id]);
    if (rec.nextDue && rec.nextDue > today) out.push({ card, nextDue: rec.nextDue, index });
  });
  out.sort((a, b) => {
    if (a.nextDue < b.nextDue) return -1;
    if (a.nextDue > b.nextDue) return 1;
    return a.index - b.index;
  });
  return out;
}

export function totals(state: unknown): { hits: number; misses: number } {
  const progress = asObject(asObject(state)?.progress) ?? {};
  let hits = 0;
  let misses = 0;
  for (const card of allCards(state)) {
    const rec = normalizeRecord(progress[card.id]);
    hits += rec.hits;
    misses += rec.misses;
  }
  return { hits, misses };
}

// ---------------- sorteio deterministico ----------------
//
// Dois aparelhos e os testes precisam chegar a mesma data. Por isso o desvio
// vem de um hash do cartao, do degrau e do dia, nunca de Math.random.

function hashSeed(text: string): number {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Desvio em dias, de 0 ate um teto que cresce com o intervalo. Curto espalha
 * pouco, longo espalha mais.
 *
 * @param {string} seed
 * @param {number} base
 */
export function fuzzDays(seed: string, base: number): number {
  const spread = base >= 30 ? 4 : base >= 12 ? 2 : 1;
  return hashSeed(seed) % (spread + 1);
}

/**
 * Intervalo ate a proxima revisao, dado o degrau atual do cartao.
 *
 * @param {unknown} stage
 * @param {string} cardId
 * @param {string} today
 */
export function intervalFor(stage: unknown, cardId: string, today: string): number {
  const s = toStage(stage);
  const base = INTERVALS[s]!;
  return base + fuzzDays(cardId + '|' + s + '|' + today, base);
}

/** Etapa depois do erro: a lacuna conceitual e a que mais pesa. */
export function causeStageLoss(stage: unknown, cause: unknown): number {
  const s = toStage(stage);
  if (cause === 'conta') return Math.max(0, s - 1);
  if (cause === 'leitura') return Math.max(0, s - 2);
  return 0;
}

/** Dias ate voltar depois do erro. */
export function errorDays(cause: unknown): number {
  const canonical = normalizeCause(cause);
  return isCausa(canonical) ? ERRO_DIAS[canonical] : 1;
}

/**
 * Data de volta depois de uma resposta.
 *
 * @param {unknown} prev
 * @param {boolean} ok
 * @param {unknown} cause
 * @param {string} cardId
 * @param {string} today
 */
export function nextDueFor(prev: unknown, ok: boolean, cause: unknown, cardId: string, today: string): string {
  if (ok) return addDays(today, intervalFor(normalizeRecord(prev).stage, cardId, today));
  return addDays(today, errorDays(cause));
}

export interface NextRecordInput {
  ok: boolean;
  causa?: unknown;
  cardId?: string;
  today: string;
  at?: unknown;
}

/**
 * Registro novo depois de acertar ou errar. O motivo so entra no erro, e o
 * campo `answeredOn` marca o dia da resposta para o teto diario. Adiar nao
 * passa por aqui.
 *
 * @param {unknown} prev
 * @param {{ ok: boolean, causa?: unknown, cardId?: string, today: string, at?: string }} input
 */
export function nextRecord(prev: unknown, input: NextRecordInput): ProgressRecord {
  const r = normalizeRecord(prev);
  const today = input.today;
  const stamp = typeof input.at === 'string' ? input.at : '';
  const canonical = normalizeCause(input.causa);
  const causa: Causa | '' = isCausa(canonical) ? canonical : '';
  const causas: Causas = { ...r.causas };
  if (!input.ok) {
    if (causa) causas[causa] += 1;
    return {
      stage: causeStageLoss(r.stage, causa),
      hits: r.hits,
      misses: r.misses + 1,
      nextDue: addDays(today, errorDays(causa)),
      at: stamp,
      streak: r.streak + 1,
      causas,
      ultimaCausa: causa || r.ultimaCausa,
      answeredOn: today,
    };
  }
  return {
    stage: Math.min(r.stage + 1, MAX_STAGE),
    hits: r.hits + 1,
    misses: r.misses,
    nextDue: addDays(today, intervalFor(r.stage, input.cardId || '', today)),
    at: stamp,
    streak: 0,
    causas,
    ultimaCausa: r.ultimaCausa,
    answeredOn: today,
  };
}

/**
 * Adiar muda so a data. Nao conta acerto, erro, motivo nem revisao feita.
 *
 * @param {unknown} prev
 * @param {string} today
 * @param {string} [at]
 */
export function snoozeRecord(prev: unknown, today: string, at?: unknown): ProgressRecord {
  const r = normalizeRecord(prev);
  return {
    stage: r.stage,
    hits: r.hits,
    misses: r.misses,
    nextDue: addDays(today, 1),
    at: typeof at === 'string' ? at : '',
    streak: r.streak,
    causas: r.causas,
    ultimaCausa: r.ultimaCausa,
    answeredOn: r.answeredOn,
  };
}

/**
 * Puxa a proxima revisao para hoje sem responder nada. O carimbo `at` muda
 * porque a fusao ordena por ele: sem isso, a copia do disco, com data futura,
 * venceria e o adiantamento sumiria. Acertos, erros, sequencia, motivos e o
 * dia da resposta ficam como estavam, entao estatistica e historico nao mudam.
 *
 * @param {unknown} prev
 * @param {string} today
 * @param {string} [at]
 */
export function adiantarRecord(prev: unknown, today: string, at?: unknown): ProgressRecord {
  const r = normalizeRecord(prev);
  return {
    ...r,
    nextDue: toISODate(today) || r.nextDue,
    at: typeof at === 'string' ? at : '',
  };
}

// ---------------- cartao empacotado ----------------

export function isLeech(rec: unknown): boolean {
  return normalizeRecord(rec).streak >= LEECH_AT;
}

/** O motivo que mais aparece no cartao, ou vazio. */
export function dominantCause(rec: unknown): Causa | '' {
  const { causas } = normalizeRecord(rec);
  let best: Causa | '' = '';
  let bestCount = 0;
  for (const key of CAUSE_NAMES) {
    if (causas[key] > bestCount) {
      best = key;
      bestCount = causas[key];
    }
  }
  return best;
}
