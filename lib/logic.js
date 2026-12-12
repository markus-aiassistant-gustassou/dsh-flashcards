import { BASE_CARDS } from './base-cards.js';
import { CAUSAS, emptyCausas, normalizeCause, toCausas } from './causas.js';
import { normalizeDaily } from './daily.js';
import { applyEdits, hiddenCount, isHidden } from './overrides.js';
import { defaultTag, normalizeTag, normalizeThemes, themeKey, withTagOverrides } from './themes.js';

export { CAUSAS, normalizeCause };

/**
 * Escada do acerto. Quem acerta sobe um degrau e volta no intervalo daquele
 * degrau, com um desvio pequeno e deterministico.
 *
 * O primeiro acerto cai no degrau de 3 a 4 dias, que e o que diferencia o
 * acerto do erro. Antes, acerto e erro caiam no mesmo dia seguinte, e a fila
 * inteira voltava junta.
 */
export const INTERVALS = [3, 6, 12, 24, 45];
export const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

/** Rotulo curto de cada motivo, para mensagem e documentacao. */
export const CAUSA_LABELS = Object.freeze({
  conceito: 'lacuna teorica',
  conta: 'conta ou distracao',
  leitura: 'leitura do enunciado',
});

/** Cartao empacado: erros seguidos a partir deste numero. */
export const LEECH_AT = 3;

/** Revisoes por dia quando a preferencia nao existe. */
export const DAILY_LIMIT_DEFAULT = 8;
export const DAILY_LIMIT_MAX = 50;

const MAX_STAGE = INTERVALS.length - 1;

/** Dias ate voltar, por motivo de erro. Sem motivo, o comportamento antigo. */
const ERRO_DIAS = Object.freeze({ conceito: 1, conta: 2, leitura: 2 });

/**
 * @param {unknown} zone
 * @returns {boolean}
 */
export function isValidTimeZone(zone) {
  if (typeof zone !== 'string' || zone.trim() === '') return false;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zone });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Data de hoje no fuso escolhido, nunca no fuso do processo. O servidor roda
 * em UTC e o navegador em Sao Paulo, entao os dois precisam da mesma regra.
 *
 * @param {string} [timeZone]
 * @param {Date} [now]
 * @returns {string}
 */
export function todayISO(timeZone = DEFAULT_TIME_ZONE, now = new Date()) {
  const zone = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const instant = now && typeof now.getTime === 'function' && Number.isFinite(now.getTime()) ? now : new Date();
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
export function addDays(iso, days) {
  const parts = String(iso).split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + days);
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return dt.getFullYear() + '-' + mm + '-' + dd;
}

/** Numero de dias entre duas datas ISO, sem depender do fuso do processo. */
function dayNumber(iso) {
  const parts = String(iso).split('-').map(Number);
  return Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000;
}

function toCount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function toStage(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(MAX_STAGE, Math.max(0, Math.floor(n)));
}

function toISODate(value) {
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
export function normalizeRecord(rec) {
  const empty = {
    stage: 0,
    hits: 0,
    misses: 0,
    nextDue: null,
    at: '',
    streak: 0,
    causas: emptyCausas(),
    ultimaCausa: '',
    answeredOn: null,
  };
  if (!rec || typeof rec !== 'object') return empty;
  const hits = toCount(rec.hits);
  const misses = toCount(rec.misses);
  const hasStreak = Object.prototype.hasOwnProperty.call(rec, 'streak') && Number.isFinite(Number(rec.streak));
  return {
    stage: toStage(rec.stage),
    hits,
    misses,
    nextDue: toISODate(rec.nextDue),
    at: typeof rec.at === 'string' ? rec.at : '',
    streak: hasStreak ? toCount(rec.streak) : (hits === 0 ? misses : 0),
    causas: toCausas(rec.causas),
    ultimaCausa: normalizeCause(rec.ultimaCausa),
    answeredOn: toISODate(rec.answeredOn),
  };
}

/** @param {string} iso @returns {number} */
function answerDay(iso) {
  return toISODate(iso) || null;
}

export function isDue(rec, today) {
  const r = normalizeRecord(rec);
  return !r.nextDue || r.nextDue <= today;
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
export function allCards(state, options = {}) {
  const custom = Array.isArray(state?.cards) ? state.cards.filter((c) => c && typeof c.id === 'string') : [];
  const customIds = new Set(custom.map((c) => c.id));
  let list = BASE_CARDS.filter((c) => !customIds.has(c.id)).concat(custom);
  if (options.includeHidden !== true) {
    list = list.filter((card) => !isHidden(state?.ocultos, card.id));
  }
  return applyEdits(withTagOverrides(list, state?.tags), state?.edits);
}

export function dueIds(state, today) {
  const progress = state?.progress || {};
  return allCards(state).filter((c) => isDue(progress[c.id], today));
}

export function upcoming(state, today) {
  const progress = state?.progress || {};
  const out = [];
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

export function totals(state) {
  const progress = state?.progress || {};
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

function hashSeed(text) {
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
export function fuzzDays(seed, base) {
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
export function intervalFor(stage, cardId, today) {
  const s = toStage(stage);
  const base = INTERVALS[s];
  return base + fuzzDays(cardId + '|' + s + '|' + today, base);
}

/** Etapa depois do erro: a lacuna conceitual e a que mais pesa. */
export function causeStageLoss(stage, cause) {
  const s = toStage(stage);
  if (cause === 'conta') return Math.max(0, s - 1);
  if (cause === 'leitura') return Math.max(0, s - 2);
  return 0;
}

/** Dias ate voltar depois do erro. */
export function errorDays(cause) {
  return ERRO_DIAS[normalizeCause(cause)] || 1;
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
export function nextDueFor(prev, ok, cause, cardId, today) {
  if (ok) return addDays(today, intervalFor(normalizeRecord(prev).stage, cardId, today));
  return addDays(today, errorDays(cause));
}

/**
 * Registro novo depois de acertar ou errar. O motivo so entra no erro, e o
 * campo `answeredOn` marca o dia da resposta para o teto diario. Adiar nao
 * passa por aqui.
 *
 * @param {unknown} prev
 * @param {{ ok: boolean, causa?: unknown, cardId?: string, today: string, at?: string }} input
 */
export function nextRecord(prev, input) {
  const r = normalizeRecord(prev);
  const today = input.today;
  const stamp = typeof input.at === 'string' ? input.at : '';
  const causa = normalizeCause(input.causa);
  const causas = { ...r.causas };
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
export function snoozeRecord(prev, today, at) {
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
export function adiantarRecord(prev, today, at) {
  const r = normalizeRecord(prev);
  return {
    ...r,
    nextDue: toISODate(today) || r.nextDue,
    at: typeof at === 'string' ? at : '',
  };
}

// ---------------- cartao empacado ----------------

export function isLeech(rec) {
  return normalizeRecord(rec).streak >= LEECH_AT;
}

/** O motivo que mais aparece no cartao, ou vazio. */
export function dominantCause(rec) {
  const { causas } = normalizeRecord(rec);
  let best = '';
  let bestCount = 0;
  for (const key of CAUSAS) {
    if (causas[key] > bestCount) {
      best = key;
      bestCount = causas[key];
    }
  }
  return best;
}

// ---------------- fila do dia ----------------

function toLimit(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return DAILY_LIMIT_DEFAULT;
  return n;
}

/**
 * Quantos cartoes ja foram respondidos no dia. Sai do proprio estado: cada
 * registro guarda `answeredOn`. Nao existe contador separado, entao dois
 * aparelhos, o desfazer e a fusao continuam coerentes.
 *
 * @param {unknown} progress
 * @param {string} today
 */
export function reviewsToday(progress, today) {
  const source = progress && typeof progress === 'object' ? progress : {};
  let count = 0;
  for (const id of Object.keys(source)) {
    if (normalizeRecord(source[id]).answeredOn === today) count += 1;
  }
  return count;
}

/** Janelas oferecidas pela faixa de constancia. */
export const CONSTANCIA_DIAS = 30;
export const CONSTANCIA_OPCOES = Object.freeze([30, 60]);

/**
 * Le a faixa de constancia: volume de cartoes revisados por dia e a sequencia
 * ativa. O mapa `daily` e aditivo, entao esta leitura nao muda nada.
 *
 * A sequencia termina hoje; se hoje ainda estiver zerado, termina ontem, para
 * o numero nao parecer quebrado antes da primeira revisao do dia.
 *
 * @param {unknown} daily
 * @param {string} today
 * @param {{ janela?: unknown }} [options]
 */
export function constancia(daily, today, options = {}) {
  const pedida = Number(options.janela);
  const janela = Number.isInteger(pedida) && pedida >= 1 && pedida <= 90 ? pedida : CONSTANCIA_DIAS;
  const mapa = normalizeDaily(daily);
  const fim = toISODate(today) || todayISO(DEFAULT_TIME_ZONE);
  const dias = [];
  for (let atras = janela - 1; atras >= 0; atras -= 1) {
    const date = addDays(fim, -atras);
    dias.push({ date, count: (mapa[date] || []).length });
  }
  let total = 0;
  for (const dia of dias) total += dia.count;
  const ativaHoje = (mapa[fim] || []).length > 0;
  let cursor = ativaHoje ? fim : addDays(fim, -1);
  let sequencia = 0;
  while ((mapa[cursor] || []).length > 0 && sequencia < 400) {
    sequencia += 1;
    cursor = addDays(cursor, -1);
  }
  return {
    janela,
    dias,
    total,
    sequencia,
    ativaHoje,
    semHistorico: Object.keys(mapa).length === 0,
  };
}

function themeLevel(themes, card) {
  const label = typeof card.tag === 'string' && card.tag ? card.tag : defaultTag(card.materia, card.tema);
  const rec = themes[themeKey(label)];
  return rec ? Number(rec.level) || 0 : 0;
}

/**
 * Os cartoes que cabem hoje, na ordem em que devem aparecer: mais atrasado
 * primeiro, depois maior sequencia de erros, depois tema mais fraco, depois a
 * ordem estavel da lista.
 *
 * @param {unknown} progress
 * @param {unknown} cards
 * @param {unknown} themes
 * @param {string} today
 * @param {unknown} [limit]
 */
export function queueForToday(progress, cards, themes, today, limit) {
  const saved = progress && typeof progress === 'object' ? progress : {};
  const map = normalizeThemes(themes);
  const list = Array.isArray(cards) ? cards : [];
  const due = [];
  list.forEach((card, index) => {
    if (!card || typeof card.id !== 'string') return;
    const rec = normalizeRecord(saved[card.id]);
    if (rec.nextDue && rec.nextDue > today) return;
    const late = rec.nextDue ? dayNumber(today) - dayNumber(rec.nextDue) : 0;
    // Variacao ainda nao respondida valida o conceito agora: vai na frente dos
    // outros cartoes com o mesmo atraso.
    const variacao = card.variacaoDe && rec.answeredOn === null ? 1 : 0;
    due.push({ card, index, late, variacao, streak: rec.streak, level: themeLevel(map, card) });
  });
  due.sort((a, b) => {
    if (a.late !== b.late) return b.late - a.late;
    if (a.variacao !== b.variacao) return b.variacao - a.variacao;
    if (a.streak !== b.streak) return b.streak - a.streak;
    if (a.level !== b.level) return a.level - b.level;
    return a.index - b.index;
  });
  const allowed = Math.max(0, toLimit(limit) - reviewsToday(saved, today));
  return due.slice(0, allowed).map((item) => item.card);
}

// ---------------- temas ----------------

/**
 * Os temas do mais fraco para o mais forte. O nível manda, depois a quantidade
 * de erros, depois o que vence hoje e, no fim, o rótulo.
 *
 * @param {unknown} themes
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {string} today
 */
export function themeRanking(themes, cards, progress, today) {
  const saved = progress && typeof progress === 'object' ? progress : {};
  const counts = new Map();
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card !== 'object') continue;
    const tag = typeof card.tag === 'string' ? normalizeTag(card.tag) : '';
    const label = tag || defaultTag(card.materia, card.tema);
    const key = themeKey(label);
    if (!key) continue;
    const row = counts.get(key) || { label, cards: 0, due: 0, materias: new Set() };
    row.cards += 1;
    if (isDue(saved[card.id], today)) row.due += 1;
    if (typeof card.materia === 'string' && card.materia !== '') row.materias.add(card.materia);
    counts.set(key, row);
  }

  const rows = [];
  const seen = new Set();
  for (const [key, rec] of Object.entries(normalizeThemes(themes))) {
    const extra = counts.get(key) || { cards: 0, due: 0, materias: new Set() };
    rows.push({
      key,
      label: rec.label,
      level: rec.level,
      hits: rec.hits,
      misses: rec.misses,
      causas: rec.causas,
      cards: extra.cards,
      due: extra.due,
      materias: [...extra.materias].sort(),
    });
    seen.add(key);
  }
  for (const [key, extra] of counts) {
    if (seen.has(key)) continue;
    rows.push({
      key,
      label: extra.label,
      level: 0,
      hits: 0,
      misses: 0,
      causas: emptyCausas(),
      cards: extra.cards,
      due: extra.due,
      materias: [...extra.materias].sort(),
    });
  }

  rows.sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    if (a.misses !== b.misses) return b.misses - a.misses;
    if (a.due !== b.due) return b.due - a.due;
    if (a.label === b.label) return 0;
    return a.label < b.label ? -1 : 1;
  });
  return rows;
}

/** Soma as causas de todos os temas. */
export function totalCausas(themes) {
  const out = emptyCausas();
  for (const rec of Object.values(normalizeThemes(themes))) {
    for (const key of CAUSAS) out[key] += rec.causas[key];
  }
  return out;
}

export function summarize(state, today, options = {}) {
  const cards = allCards(state);
  const due = dueIds(state, today);
  const progress = state?.progress || {};
  const limit = toLimit(options.limit);
  const queue = queueForToday(progress, cards, state?.themes, today, limit);
  const { hits, misses } = totals(state);
  return {
    today,
    limit,
    reviewsToday: reviewsToday(progress, today),
    savedAt: typeof state?.savedAt === 'string' ? state.savedAt : null,
    total: cards.length,
    dueCount: due.length,
    backlog: Math.max(0, due.length - queue.length),
    dueToday: due.map((card) => ({ id: card.id, numero: card.numero, materia: card.materia, tema: card.tema })),
    queueToday: queue.map((card) => card.id),
    upcoming: upcoming(state, today)
      .slice(0, 12)
      .map((item) => ({ id: item.card.id, numero: item.card.numero, materia: item.card.materia, tema: item.card.tema, nextDue: item.nextDue })),
    hits,
    misses,
    causas: totalCausas(state?.themes),
    arquivados: hiddenCount(state?.ocultos),
    porMateria: diagnosticoCompleto(state, today),
    variacoesPendentes: cards
      .filter((card) => card.variacaoDe && normalizeRecord(progress[card.id]).answeredOn === null)
      .map((card) => {
        const parent = cards.find((candidate) => candidate.id === card.variacaoDe);
        return {
          id: card.id,
          numero: card.numero,
          variacaoDe: card.variacaoDe,
          paiNumero: parent ? parent.numero : '',
          tag: card.tag || defaultTag(card.materia, card.tema),
        };
      }),
    leeches: cards
      .map((card) => ({ card, rec: normalizeRecord(progress[card.id]) }))
      .filter((item) => item.rec.streak >= LEECH_AT)
      .map((item) => ({
        id: item.card.id,
        numero: item.card.numero,
        materia: item.card.materia,
        tema: item.card.tema,
        tag: item.card.tag || defaultTag(item.card.materia, item.card.tema),
        streak: item.rec.streak,
        ultimaCausa: item.rec.ultimaCausa,
        causas: item.rec.causas,
      })),
    themes: themeRanking(state?.themes, cards, progress, today),
    customCards: (Array.isArray(state?.cards) ? state.cards : []).map((card) => ({
      id: card.id,
      numero: card.numero,
      materia: card.materia,
      tema: card.tema,
    })),
  };
}

// ---------------- reescrita dos vencimentos antigos ----------------
//
// Versao 0.7.0 mudou a escada. Os registros gravados antes disso nao sabem o
// dia exato da ultima resposta nem o motivo, mas sabem o carimbo e a etapa.
// A reescrita recalcula a data pela regra nova e nunca antecipa uma revisao:
// vale sempre a data mais tarde entre a gravada e a calculada.

/** Dia local de um carimbo ISO. */
function localDayOf(iso, zone, fallback) {
  if (typeof iso !== 'string' || iso === '') return fallback;
  const instant = new Date(iso);
  if (!Number.isFinite(instant.getTime())) return fallback;
  return todayISO(zone, instant);
}

/**
 * Recalcula `nextDue`, `streak`, `causas` e `answeredOn` dos registros
 * anteriores a 0.7.0. A marca de registro antigo e `answeredOn` vazio, entao
 * rodar de novo nao muda nada.
 *
 * @param {object} state
 * @param {{ zone?: string, today?: string }} [options]
 */
export function respread(state, options = {}) {
  const zone = isValidTimeZone(options.zone) ? options.zone : DEFAULT_TIME_ZONE;
  const today = toISODate(options.today) || todayISO(zone);
  const source = state && typeof state === 'object' ? state : {};
  const progress = source.progress && typeof source.progress === 'object' ? source.progress : {};
  const out = {};
  const changes = [];

  for (const id of Object.keys(progress)) {
    const rec = normalizeRecord(progress[id]);
    const answered = rec.answeredOn !== null
      || rec.nextDue !== null
      || rec.stage > 0
      || rec.hits > 0
      || rec.misses > 0
      || rec.at !== '';
    if (rec.answeredOn !== null || !answered) {
      out[id] = rec;
      continue;
    }
    const anchor = localDayOf(rec.at, zone, today);
    const computed = rec.stage === 0
      ? addDays(anchor, 1)
      : addDays(anchor, intervalFor(rec.stage - 1, id, anchor));
    const nextDue = rec.nextDue && rec.nextDue > computed ? rec.nextDue : computed;
    const next = {
      stage: rec.stage,
      hits: rec.hits,
      misses: rec.misses,
      nextDue,
      at: rec.at,
      streak: rec.streak,
      causas: rec.causas,
      ultimaCausa: rec.ultimaCausa,
      answeredOn: answerDay(anchor),
    };
    out[id] = next;
    if (next.nextDue !== rec.nextDue) changes.push({ id, before: rec.nextDue, after: next.nextDue });
  }

  return {
    state: { ...source, progress: out },
    changes,
  };
}

// ---------------- diagnostico por materia ----------------

/**
 * Agrupa acertos e erros por materia. A taxa sai dos contadores dos cartoes,
 * entao inclui revisao, simulado e resultado relatado ao agente.
 *
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {string} today
 */
export function diagnosticoPorMateria(cards, progress, today) {
  const saved = progress && typeof progress === 'object' ? progress : {};
  const map = new Map();
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card.id !== 'string') continue;
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    const rec = normalizeRecord(saved[card.id]);
    const row = map.get(materia) || { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.cartoes += 1;
    row.acertos += rec.hits;
    row.erros += rec.misses;
    if (isDue(rec, today)) row.pendentes += 1;
    map.set(materia, row);
  }
  const rows = [...map.values()].map((row) => ({
    ...row,
    taxa: row.acertos + row.erros > 0 ? row.acertos / (row.acertos + row.erros) : null,
  }));
  rows.sort((a, b) => {
    const ta = a.taxa === null ? 2 : a.taxa;
    const tb = b.taxa === null ? 2 : b.taxa;
    if (ta !== tb) return ta - tb;
    if (a.erros !== b.erros) return b.erros - a.erros;
    return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
  });
  return rows;
}

/**
 * Diagnostico por materia que inclui os resultados relatados ao agente.
 * A conta de acertos e erros sai dos temas, que ja somam revisao, simulado e
 * relato; cartoes e pendencias continuam saindo dos cartoes. Fazer assim evita
 * contar a mesma resposta duas vezes.
 *
 * @param {object} state
 * @param {string} today
 */
export function diagnosticoCompleto(state, today) {
  const cards = allCards(state);
  const progress = state && typeof state.progress === 'object' ? state.progress : {};
  const themes = normalizeThemes(state && state.themes);
  const materiaPorTag = new Map();
  const rows = new Map();
  for (const card of cards) {
    if (!card || typeof card.id !== 'string') continue;
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    const tag = card.tag || defaultTag(card.materia, card.tema);
    const key = themeKey(tag);
    if (key && !materiaPorTag.has(key)) materiaPorTag.set(key, materia);
    const row = rows.get(materia) || { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.cartoes += 1;
    if (isDue(progress[card.id], today)) row.pendentes += 1;
    rows.set(materia, row);
  }
  for (const [key, rec] of Object.entries(themes)) {
    const prefixo = typeof rec.label === 'string' ? rec.label.split(' - ')[0].trim() : '';
    const materia = materiaPorTag.get(key) || prefixo || 'Geral';
    const row = rows.get(materia) || { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.acertos += rec.hits;
    row.erros += rec.misses;
    rows.set(materia, row);
  }
  const lista = [...rows.values()].map((row) => ({
    ...row,
    taxa: row.acertos + row.erros > 0 ? row.acertos / (row.acertos + row.erros) : null,
  }));
  lista.sort((a, b) => {
    const ta = a.taxa === null ? 2 : a.taxa;
    const tb = b.taxa === null ? 2 : b.taxa;
    if (ta !== tb) return ta - tb;
    if (a.erros !== b.erros) return b.erros - a.erros;
    return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
  });
  return lista;
}

// ---------------- mini-simulado ----------------

/**
 * Agrupamento por area das materias do vestibular. A prova do vestibular nao usa
 * esse nome, mas ele ajuda a filtrar a bateria sem escolher materia por
 * materia. Materia fora da lista cai em "Outras".
 */
export const AREAS = Object.freeze({
  Exatas: Object.freeze(['Matemática', 'Física', 'Química']),
  Humanas: Object.freeze(['História', 'Geografia', 'Filosofia', 'Sociologia']),
  Linguagens: Object.freeze(['Português', 'Inglês', 'Literatura', 'Redação']),
  Biológicas: Object.freeze(['Biologia']),
});

/** Compara materia sem acento e sem caixa: "matematica" casa "Matemática". */
function semAcento(texto) {
  return String(texto === undefined || texto === null ? '' : texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Area da materia. Devolve vazio para materia ausente e "Outras" para o que
 * nao esta no mapa.
 *
 * @param {unknown} materia
 */
export function areaDaMateria(materia) {
  const chave = semAcento(materia);
  if (chave === '') return '';
  for (const area of Object.keys(AREAS)) {
    if (AREAS[area].some((nome) => semAcento(nome) === chave)) return area;
  }
  return 'Outras';
}

/**
 * Materias de uma area, na ordem do mapa. Serve para os chips da tela.
 *
 * @param {unknown} area
 * @returns {readonly string[]}
 */
export function materiasDaArea(area) {
  return typeof area === 'string' && Object.prototype.hasOwnProperty.call(AREAS, area) ? AREAS[area] : [];
}

/** Gerador deterministico pequeno; a semente fixa permite testar a bateria. */
export function mulberry32(semente) {
  let a = Number(semente) >>> 0;
  return function sorteio() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Copia embaralhada com Fisher-Yates, usando o sorteio injetado. */
export function embaralhar(lista, sorteio) {
  const out = Array.isArray(lista) ? lista.slice() : [];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sorteio() * (i + 1));
    const temp = out[i];
    out[i] = out[j];
    out[j] = temp;
  }
  return out;
}

function toQuantidade(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 50) return 10;
  return n;
}

/**
 * Monta a bateria com os erros acumulados, alternando materias: ordena as
 * materias da pior taxa para a melhor e tira um cartao de cada por rodada.
 *
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {{ quantidade?: unknown, semente?: unknown }} [options]
 */
/**
 * Monta a bateria com os erros acumulados, alternando materias: ordena as
 * materias da pior taxa para a melhor e tira um cartao de cada por rodada.
 *
 * Os filtros opcionais recortam a lista antes da mistura: materia exata, area
 * (Exatas, Humanas e companhia) e foco. "atencao" usa a mesma regra da lista
 * principal (nivel do tema menor ou igual a 1) e "empacotados" usa `isLeech`,
 * entao a regra nao existe duas vezes.
 *
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {{ quantidade?: unknown, semente?: unknown, materia?: unknown, area?: unknown, status?: unknown, themes?: unknown }} [options]
 */
export function montarSimulado(cards, progress, options = {}) {
  const quantidade = toQuantidade(options.quantidade);
  const semente = Number.isFinite(Number(options.semente)) ? Number(options.semente) : Date.now();
  const sorteio = mulberry32(semente);
  const saved = progress && typeof progress === 'object' ? progress : {};
  const materiaFiltro = typeof options.materia === 'string' ? options.materia : '';
  const areaFiltro = typeof options.area === 'string' ? options.area : '';
  const statusFiltro = options.status === 'atencao' || options.status === 'empacotados' ? options.status : 'todos';
  const temas = normalizeThemes(options.themes);
  const grupos = new Map();
  let disponiveis = 0;
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card.id !== 'string') continue;
    const rec = normalizeRecord(saved[card.id]);
    if (rec.misses <= 0) continue;
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    if (materiaFiltro !== '' && materia !== materiaFiltro) continue;
    if (areaFiltro !== '' && areaDaMateria(materia) !== areaFiltro) continue;
    if (statusFiltro === 'empacotados' && !isLeech(rec)) continue;
    if (statusFiltro === 'atencao' && themeLevel(temas, card) > 1) continue;
    if (!grupos.has(materia)) grupos.set(materia, []);
    grupos.get(materia).push({ card, rec });
    disponiveis += 1;
  }

  const ordens = [];
  for (const [materia, lista] of grupos) {
    let acertos = 0;
    let erros = 0;
    for (const item of lista) {
      acertos += item.rec.hits;
      erros += item.rec.misses;
    }
    const taxa = acertos + erros > 0 ? acertos / (acertos + erros) : 1;
    // O sorteio entra antes da ordenacao estavel; o empate mantem a variacao.
    const misturada = embaralhar(lista, sorteio);
    misturada.sort((a, b) => {
      const fa = a.rec.misses * 2 + a.rec.streak;
      const fb = b.rec.misses * 2 + b.rec.streak;
      if (fa !== fb) return fb - fa;
      return 0;
    });
    ordens.push({ materia, lista: misturada, taxa, erros });
  }
  ordens.sort((a, b) => {
    if (a.taxa !== b.taxa) return a.taxa - b.taxa;
    if (a.erros !== b.erros) return b.erros - a.erros;
    return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
  });

  const itens = [];
  let restou = true;
  while (itens.length < quantidade && restou) {
    restou = false;
    for (const ordem of ordens) {
      if (itens.length >= quantidade) break;
      const proximo = ordem.lista.shift();
      if (!proximo) continue;
      itens.push(proximo.card.id);
      restou = true;
    }
  }
  return {
    itens,
    pedido: quantidade,
    disponiveis,
    semente,
    filtros: { materia: materiaFiltro, area: areaFiltro, status: statusFiltro },
  };
}

/**
 * Um segundo do relogio. Devolve null quando o item nao esta correndo; quando
 * chega a zero, revela e marca como esgotado.
 *
 * @param {object | null} simulado
 */
export function ticSimulado(simulado) {
  if (!simulado || typeof simulado !== 'object') return null;
  if (simulado.fase !== 'pergunta') return null;
  const restante = Math.max(0, (Number(simulado.restante) || 0) - 1);
  if (restante === 0) return { ...simulado, restante: 0, fase: 'revelado', esgotado: true };
  return { ...simulado, restante };
}

/** Segundos gastos no item atual ou no ultimo revelado. */
export function segundosUsados(simulado) {
  if (!simulado || typeof simulado !== 'object') return 0;
  const duracao = Math.max(0, Number(simulado.duracao) || 0);
  const restante = Math.max(0, Math.min(duracao, Number(simulado.restante) || 0));
  return Math.max(0, duracao - restante);
}

/**
 * Resumo da bateria: totais, tempo, taxa por materia e a lista de itens.
 *
 * @param {object | null} simulado
 * @param {unknown} cards
 */
export function resumirSimulado(simulado, cards) {
  const byId = new Map();
  for (const card of Array.isArray(cards) ? cards : []) {
    if (card && typeof card.id === 'string') byId.set(card.id, card);
  }
  const respostas = Array.isArray(simulado?.respostas) ? simulado.respostas : [];
  const itens = Array.isArray(simulado?.itens) ? simulado.itens : [];
  const linhas = [];
  for (let i = 0; i < itens.length; i += 1) {
    const card = byId.get(itens[i]) || null;
    const resposta = respostas[i] || null;
    const materia = card && typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    linhas.push({
      cardId: itens[i],
      numero: card ? card.numero : '',
      materia,
      ok: resposta ? resposta.ok : undefined,
      causa: resposta && typeof resposta.causa === 'string' ? resposta.causa : '',
      segundos: resposta ? Math.max(0, Number(resposta.segundos) || 0) : 0,
      esgotado: !!(resposta && resposta.esgotado),
      respondida: !!resposta && (resposta.ok === true || resposta.ok === false),
      pulada: !!resposta && resposta.ok === null,
    });
  }
  const porMateriaMap = new Map();
  let acertos = 0;
  let erros = 0;
  let puladas = 0;
  let totalSegundos = 0;
  for (const linha of linhas) {
    const row = porMateriaMap.get(linha.materia) || { materia: linha.materia, acertos: 0, erros: 0, puladas: 0, segundos: 0 };
    if (linha.ok === true) { acertos += 1; row.acertos += 1; }
    else if (linha.ok === false) { erros += 1; row.erros += 1; }
    else if (linha.pulada) { puladas += 1; row.puladas += 1; }
    if (linha.respondida || linha.pulada) {
      totalSegundos += linha.segundos;
      row.segundos += linha.segundos;
    }
    porMateriaMap.set(linha.materia, row);
  }
  const processados = acertos + erros + puladas;
  return {
    total: itens.length,
    acertos,
    erros,
    puladas,
    naoAlcancadas: Math.max(0, itens.length - processados),
    totalSegundos,
    mediaSegundos: processados > 0 ? Math.round(totalSegundos / processados) : 0,
    porMateria: [...porMateriaMap.values()],
    itens: linhas,
  };
}
