import { mergeExplicacoes, mergeSemanas } from './anotacoes.ts';
import { causeTotal, toCausas } from './causas.ts';
import { mergeDaily } from './daily.ts';
import { normalizeRecord } from './logic-agenda.ts';
import { STATE_VERSION, normalizeState } from './merge-normalize.ts';
import { mergeEdits, mergeHidden } from './overrides.ts';
import { applyThemeTombstones, mergeTagOverrides, mergeThemeDeleted, mergeThemes } from './themes.ts';
import {
  CAUSE_NAMES,
  asCausas,
  asDailyMap,
  asEditMap,
  asExplicacoesMap,
  asHiddenMap,
  asObject,
  asSemanasMap,
  asTagOverrides,
  asThemeDeletedList,
  asThemeMap,
  asUnknownArray,
  isCardLike,
  isRecord,
  type Card,
  type DeletedRecord,
  type FlashcardsState,
  type ProgressRecord,
} from './state-types.ts';

function compareText(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function compareRecords(a: ProgressRecord, b: ProgressRecord): number {
  const byAt = compareText(a.at, b.at);
  if (byAt !== 0) return byAt;
  const byNext = compareText(a.nextDue ?? '', b.nextDue ?? '');
  if (byNext !== 0) return byNext;
  const numbers: Array<[number, number]> = [
    [Number(a.stage) || 0, Number(b.stage) || 0],
    [Number(a.hits) || 0, Number(b.hits) || 0],
    [Number(a.misses) || 0, Number(b.misses) || 0],
    [Number(a.streak) || 0, Number(b.streak) || 0],
  ];
  for (const [left, right] of numbers) {
    if (left !== right) return left < right ? -1 : 1;
  }
  const causeLeft = Number(causeTotal(a.causas)) || 0;
  const causeRight = Number(causeTotal(b.causas)) || 0;
  if (causeLeft !== causeRight) return causeLeft < causeRight ? -1 : 1;
  const leftCauses = asCausas(toCausas(a.causas));
  const rightCauses = asCausas(toCausas(b.causas));
  for (const key of CAUSE_NAMES) {
    if (leftCauses[key] !== rightCauses[key]) return leftCauses[key] < rightCauses[key] ? -1 : 1;
  }
  const byCause = compareText(a.ultimaCausa, b.ultimaCausa);
  if (byCause !== 0) return byCause;
  return compareText(a.answeredOn ?? '', b.answeredOn ?? '');
}

function cardKey(card: Card): string {
  return [card.id, card.numero, card.materia, card.tema, card.tag || '', card.pergunta, card.resposta,
    card.tipo || '', card.referencia || '', card.origem || '', card.at || '', card.dica || '',
    card.causaOriginal || '', card.dica2 || '', Array.isArray(card.alternativas) ? card.alternativas.join('\u0002') : '',
    typeof card.correta === 'number' ? String(card.correta) : '', card.variacaoDe || '',
    card.imagem && card.imagem.id ? card.imagem.id : ''].join('\u0001');
}

function compareCards(a: Card, b: Card): number {
  const left = typeof a.at === 'string' ? a.at : '';
  const right = typeof b.at === 'string' ? b.at : '';
  if (left !== right) return left < right ? -1 : 1;
  const aKey = cardKey(a);
  const bKey = cardKey(b);
  if (aKey === bKey) return 0;
  return aKey < bKey ? -1 : 1;
}

/**
 * @param {Record<string, unknown>} [local]
 * @param {Record<string, unknown>} [remote]
 */
export function mergeProgress(local: unknown = {}, remote: unknown = {}): Record<string, ProgressRecord> {
  const out: Record<string, ProgressRecord> = {};
  const left = asObject(local) ?? {};
  const right = asObject(remote) ?? {};
  const ids = new Set(Object.keys(left).concat(Object.keys(right)));
  for (const id of ids) {
    if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
    const a = asObject(left[id]);
    const b = asObject(right[id]);
    if (!a && !b) continue;
    if (!a) {
      out[id] = normalizeRecord(b);
      continue;
    }
    if (!b) {
      out[id] = normalizeRecord(a);
      continue;
    }
    const normalizedA = normalizeRecord(a);
    const normalizedB = normalizeRecord(b);
    out[id] = compareRecords(normalizedA, normalizedB) >= 0 ? normalizedA : normalizedB;
  }
  return out;
}

/**
 * @param {unknown} local
 * @param {unknown} remote
 * @param {unknown} deleted
 */
export function mergeCards(local: unknown, remote: unknown, deleted: unknown): Card[] {
  const map = new Map<string, Card>();
  for (const card of [...asUnknownArray(local), ...asUnknownArray(remote)]) {
    if (!isCardLike(card) || card.id === '') continue;
    const previous = map.get(card.id);
    if (!previous) {
      map.set(card.id, card);
      continue;
    }
    map.set(card.id, compareCards(previous, card) >= 0 ? previous : card);
  }
  const gone = new Map<string, string>(
    mergeDeleted([], deleted).map((item): [string, string] => [item.id, item.at]),
  );
  const out: Card[] = [];
  for (const card of map.values()) {
    const removedAt = gone.get(card.id);
    if (removedAt !== undefined && !((card.at || '') > removedAt)) continue;
    out.push(card);
  }
  return out;
}

/**
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeDeleted(local: unknown, remote: unknown): DeletedRecord[] {
  const map = new Map<string, string>();
  for (const item of [...asUnknownArray(local), ...asUnknownArray(remote)]) {
    if (!isRecord(item) || typeof item.id !== 'string' || item.id === '') continue;
    const id = item.id;
    const at = typeof item.at === 'string' ? item.at : '';
    const previous = map.get(id);
    if (previous === undefined || at > previous) map.set(id, at);
  }
  return Array.from(map.entries()).map(([id, at]) => ({ id, at }));
}

/**
 * Funde dois estados do mesmo jeito, qualquer que seja a ordem.
 *
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeStates(local: unknown, remote: unknown): FlashcardsState {
  const a = normalizeState(local);
  const b = normalizeState(remote);
  const deleted = mergeDeleted(a.deleted, b.deleted);
  const themeDeleted = asThemeDeletedList(mergeThemeDeleted(a.themeDeleted, b.themeDeleted));
  const cards = mergeCards(a.cards, b.cards, deleted);
  const progress = mergeProgress(a.progress, b.progress);
  // Lápide só apaga de vez quando o cartão não voltou com carimbo mais novo.
  // Aí some também das camadas, para o estado não crescer com sobras.
  const apagados = deleted
    .filter((item) => !cards.some((card) => card.id === item.id))
    .map((item) => item.id);
  const semRestos = <T>(map: Record<string, T>): Record<string, T> => {
    const out = { ...map };
    for (const id of apagados) delete out[id];
    return out;
  };
  for (const id of apagados) delete progress[id];
  return {
    version: STATE_VERSION,
    progress,
    cards,
    deleted,
    themes: asThemeMap(applyThemeTombstones(asThemeMap(mergeThemes(a.themes, b.themes)), themeDeleted)),
    tags: semRestos(asTagOverrides(mergeTagOverrides(a.tags, b.tags))),
    themeDeleted,
    edits: semRestos(asEditMap(mergeEdits(a.edits, b.edits))),
    ocultos: semRestos(asHiddenMap(mergeHidden(a.ocultos, b.ocultos))),
    daily: asDailyMap(mergeDaily(a.daily, b.daily)),
    explicacoes: semRestos(asExplicacoesMap(mergeExplicacoes(a.explicacoes, b.explicacoes))),
    semanas: asSemanasMap(mergeSemanas(a.semanas, b.semanas)),
    last: null,
  };
}

/**
 * Compara conteudo sem depender da ordem das chaves.
 *
 * @param {unknown} state
 */
export function contentKey(state: unknown): string {
  const value = normalizeState(state);
  const progressKey = Object.keys(value.progress)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.progress[id]!))
    .join(';');
  const cardsKey = value.cards
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((card) => cardKey(card))
    .join(';');
  const deletedKey = value.deleted
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((item) => item.id + '=' + (item.at || ''))
    .join(';');
  const themesKey = Object.keys(value.themes)
    .sort()
    .map((key) => key + '=' + JSON.stringify(value.themes[key]!))
    .join(';');
  const tagsKey = Object.keys(value.tags)
    .sort()
    .map((cardId) => cardId + '=' + value.tags[cardId]!.tag + '@' + value.tags[cardId]!.at)
    .join(';');
  const themeDeletedKey = value.themeDeleted
    .map((item) => item.key + '@' + item.at)
    .join(';');
  const editsKey = Object.keys(value.edits)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.edits[id]!))
    .join(';');
  const ocultosKey = Object.keys(value.ocultos)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.ocultos[id]!))
    .join(';');
  const dailyKey = Object.keys(value.daily)
    .sort()
    .map((day) => day + '=' + value.daily[day]!.join(','))
    .join(';');
  const explicacoesKey = Object.keys(value.explicacoes)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.explicacoes[id]!))
    .join(';');
  const semanasKey = Object.keys(value.semanas)
    .sort()
    .map((chave) => chave + '=' + JSON.stringify(value.semanas[chave]!))
    .join(';');
  return progressKey + '|' + cardsKey + '|' + deletedKey + '|' + themesKey + '|' + tagsKey
    + '|' + themeDeletedKey + '|' + editsKey + '|' + ocultosKey + '|' + dailyKey
    + '|' + explicacoesKey + '|' + semanasKey;
}
