/**
 * Mapa de constancia: quantos cartoes diferentes foram revisados em cada dia.
 *
 * O formato e um conjunto de ids por data, nao um contador. A fusao entre dois
 * aparelhos une os conjuntos, entao o mesmo dia respondido nos dois lados nao
 * conta duas vezes, e a operacao pode rodar quantas vezes for preciso.
 *
 * O mapa e estritamente aditivo. Desfazer uma resposta corrige a agenda e o
 * placar do cartao, mas nao apaga a marca do dia: a revisao aconteceu.
 */
import { config } from './config.ts';

/** Quantos dias o mapa guarda. A faixa mostra ate 60 e a sequencia usa o resto. */
export const DAILY_HISTORY_DAYS = config.history.dailyDays;

/** Teto defensivo de cartoes por dia, para arquivo estranho nao crescer sem fim. */
export const DAILY_MAX_IDS = config.history.dailyMaxIds;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

/** Mapa de dias ISO para os ids de cartoes revisados naquele dia. */
export type DailyMap = Record<string, string[]>;

/**
 * @param value
 * @returns registro indexavel quando o valor e um objeto simples
 */
function asObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/**
 * @param value
 * @returns data ISO valida ou nulo
 */
export function toISODay(value: unknown): string | null {
  return typeof value === 'string' && DIA.test(value) ? value : null;
}

/**
 * Le o mapa de qualquer formato conhecido: chave invalida sai, id repetido
 * vira um so, a ordem e estavel e ficam apenas os dias mais recentes.
 *
 * @param raw
 * @returns mapa normalizado
 */
export function normalizeDaily(raw: unknown): DailyMap {
  const out: DailyMap = {};
  const source = asObject(raw);
  if (!source) return out;
  const keys = Object.keys(source).filter((key) => DIA.test(key)).sort();
  for (const key of keys.slice(-DAILY_HISTORY_DAYS)) {
    const value = source[key];
    if (!Array.isArray(value)) continue;
    const items: readonly unknown[] = value;
    const ids = new Set<string>();
    for (const id of items) {
      if (typeof id !== 'string' || id === '' || PROIBIDAS.has(id)) continue;
      ids.add(id);
    }
    if (ids.size === 0) continue;
    out[key] = Array.from(ids).sort().slice(0, DAILY_MAX_IDS);
  }
  return out;
}

/**
 * Une dois mapas sem duplicar nada. Serve para juntar PC e celular e para
 * migrar o `answeredOn` de quem veio da versao 2.
 *
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeDaily(local: unknown, remote: unknown): DailyMap {
  const a = normalizeDaily(local);
  const b = normalizeDaily(remote);
  const out: DailyMap = {};
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)]))
    .sort()
    .slice(-DAILY_HISTORY_DAYS);
  for (const key of keys) {
    const ids = new Set<string>((a[key] ?? []).concat(b[key] ?? []));
    if (ids.size === 0) continue;
    out[key] = Array.from(ids).sort().slice(0, DAILY_MAX_IDS);
  }
  return out;
}

/**
 * Acrescenta o cartao no dia. Devolve um mapa novo, com os dias antigos
 * podados.
 *
 * @param daily
 * @param today
 * @param cardId
 * @returns mapa atualizado
 */
export function comRevisao(daily: unknown, today: unknown, cardId: unknown): DailyMap {
  const base = normalizeDaily(daily);
  const dia = toISODay(today);
  if (!dia || typeof cardId !== 'string' || cardId === '' || PROIBIDAS.has(cardId)) return base;
  const ids = new Set(base[dia] ?? []);
  ids.add(cardId);
  return normalizeDaily({ ...base, [dia]: Array.from(ids) });
}

/**
 * Primeira carga depois da versao 2: cada registro sabe apenas o ultimo dia em
 * que foi respondido. Esse dia vira a primeira marca do mapa.
 *
 * @param progress
 * @returns mapa normalizado
 */
export function dailyFromProgress(progress: unknown): DailyMap {
  const source: Record<string, unknown> = asObject(progress) ?? {};
  const out: DailyMap = {};
  for (const id of Object.keys(source)) {
    if (PROIBIDAS.has(id)) continue;
    const rec = asObject(source[id]);
    const dia = rec ? toISODay(rec.answeredOn) : null;
    if (!dia) continue;
    const ids = out[dia] ?? [];
    ids.push(id);
    out[dia] = ids;
  }
  return normalizeDaily(out);
}
