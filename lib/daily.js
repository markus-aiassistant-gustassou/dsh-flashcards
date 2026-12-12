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

/** Quantos dias o mapa guarda. A faixa mostra ate 60 e a sequencia usa o resto. */
export const DAILY_HISTORY_DAYS = 90;

/** Teto defensivo de cartoes por dia, para arquivo estranho nao crescer sem fim. */
export const DAILY_MAX_IDS = 200;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function asObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {string | null}
 */
export function toISODay(value) {
  return typeof value === 'string' && DIA.test(value) ? value : null;
}

/**
 * Le o mapa de qualquer formato conhecido: chave invalida sai, id repetido
 * vira um so, a ordem e estavel e ficam apenas os dias mais recentes.
 *
 * @param {unknown} raw
 * @returns {Record<string, string[]>}
 */
export function normalizeDaily(raw) {
  const out = {};
  const source = asObject(raw) ? raw : null;
  if (!source) return out;
  const keys = Object.keys(source).filter((key) => DIA.test(key)).sort();
  for (const key of keys.slice(-DAILY_HISTORY_DAYS)) {
    const value = source[key];
    if (!Array.isArray(value)) continue;
    const ids = new Set();
    for (const id of value) {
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
 * @param {unknown} local
 * @param {unknown} remote
 * @returns {Record<string, string[]>}
 */
export function mergeDaily(local, remote) {
  const a = normalizeDaily(local);
  const b = normalizeDaily(remote);
  const out = {};
  const keys = Array.from(new Set(Object.keys(a).concat(Object.keys(b))))
    .sort()
    .slice(-DAILY_HISTORY_DAYS);
  for (const key of keys) {
    const ids = new Set((a[key] || []).concat(b[key] || []));
    if (ids.size === 0) continue;
    out[key] = Array.from(ids).sort().slice(0, DAILY_MAX_IDS);
  }
  return out;
}

/**
 * Acrescenta o cartao no dia. Devolve um mapa novo, com os dias antigos
 * podados.
 *
 * @param {unknown} daily
 * @param {string} today
 * @param {string} cardId
 * @returns {Record<string, string[]>}
 */
export function comRevisao(daily, today, cardId) {
  const base = normalizeDaily(daily);
  const dia = toISODay(today);
  if (!dia || typeof cardId !== 'string' || cardId === '' || PROIBIDAS.has(cardId)) return base;
  const ids = new Set(base[dia] || []);
  ids.add(cardId);
  return normalizeDaily({ ...base, [dia]: Array.from(ids) });
}

/**
 * Primeira carga depois da versao 2: cada registro sabe apenas o ultimo dia em
 * que foi respondido. Esse dia vira a primeira marca do mapa.
 *
 * @param {unknown} progress
 * @returns {Record<string, string[]>}
 */
export function dailyFromProgress(progress) {
  const source = asObject(progress) ? progress : {};
  const out = {};
  for (const id of Object.keys(source)) {
    if (PROIBIDAS.has(id)) continue;
    const rec = source[id];
    const dia = asObject(rec) ? toISODay(rec.answeredOn) : null;
    if (!dia) continue;
    if (!out[dia]) out[dia] = [];
    out[dia].push(id);
  }
  return normalizeDaily(out);
}
