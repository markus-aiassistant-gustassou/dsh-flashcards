import { emptyCausas } from './causas.ts';
import { config } from './config.ts';
import { normalizeDaily } from './daily.ts';
import { hiddenCount } from './overrides.ts';
import { defaultTag, normalizeTag, normalizeThemes, themeKey } from './themes.ts';
import { addDays, dayNumber, todayISO, DEFAULT_TIME_ZONE, DAILY_LIMIT_DEFAULT, DAILY_LIMIT_MAX, LEECH_AT, allCards, dueIds, isDue, normalizeRecord, toISODate, totals, upcoming } from './logic-agenda.ts';
import { CAUSE_NAMES, asCardList, asCausas, asDailyMap, asObject, asThemeMap, isRecord, type Card, type Causas, type DailyMap, type ThemeMap } from './state-types.ts';

/**
 * Quantos cartoes ja foram respondidos no dia. Sai do proprio estado: cada
 * registro guarda `answeredOn`. Nao existe contador separado, entao dois
 * aparelhos, o desfazer e a fusao continuam coerentes.
 *
 * @param {unknown} progress
 * @param {string} today
 */
export function reviewsToday(progress: unknown, today: string): number {
  const source = asObject(progress) ?? {};
  let count = 0;
  for (const id of Object.keys(source)) {
    if (normalizeRecord(source[id]).answeredOn === today) count += 1;
  }
  return count;
}

function toLimit(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return DAILY_LIMIT_DEFAULT;
  return n;
}

/** Janelas oferecidas pela faixa de constancia. */
export const CONSTANCIA_DIAS = config.history.constanciaDays;
export const CONSTANCIA_OPCOES: readonly number[] = Object.freeze([...config.history.constanciaOptions]);

export interface ConstanciaOptions {
  janela?: unknown;
}

export interface ConstanciaDia {
  date: string;
  count: number;
}

export interface ConstanciaResult {
  janela: number;
  dias: ConstanciaDia[];
  total: number;
  sequencia: number;
  ativaHoje: boolean;
  semHistorico: boolean;
}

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
export function constancia(daily: unknown, today: string, options: ConstanciaOptions = {}): ConstanciaResult {
  const pedida = Number(options.janela);
  const janela = Number.isInteger(pedida) && pedida >= 1 && pedida <= config.history.dailyDays ? pedida : CONSTANCIA_DIAS;
  const mapa: DailyMap = asDailyMap(normalizeDaily(daily));
  const fim = toISODate(today) || todayISO(DEFAULT_TIME_ZONE);
  const dias: ConstanciaDia[] = [];
  for (let atras = janela - 1; atras >= 0; atras -= 1) {
    const date = addDays(fim, -atras);
    dias.push({ date, count: (mapa[date] ?? []).length });
  }
  let total = 0;
  for (const dia of dias) total += dia.count;
  const ativaHoje = (mapa[fim] ?? []).length > 0;
  let cursor = ativaHoje ? fim : addDays(fim, -1);
  let sequencia = 0;
  while ((mapa[cursor] ?? []).length > 0 && sequencia < 400) {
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

export function themeLevel(themes: ThemeMap, card: Card): number {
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
export function queueForToday(progress: unknown, cards: unknown, themes: unknown, today: string, limit?: unknown): Card[] {
  const saved = asObject(progress) ?? {};
  const map = asThemeMap(normalizeThemes(themes));
  const due: Array<{ card: Card; index: number; late: number; variacao: number; streak: number; level: number }> = [];
  asCardList(cards).forEach((card, index) => {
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

export interface ThemeRankingRow {
  key: string;
  label: string;
  level: number;
  hits: number;
  misses: number;
  causas: Causas;
  cards: number;
  due: number;
  materias: string[];
}

interface ThemeCount {
  label: string;
  cards: number;
  due: number;
  materias: Set<string>;
}

/**
 * Os temas do mais fraco para o mais forte. O nível manda, depois a quantidade
 * de erros, depois o que vence hoje e, no fim, o rótulo.
 *
 * @param {unknown} themes
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {string} today
 */
export function themeRanking(themes: unknown, cards: unknown, progress: unknown, today: string): ThemeRankingRow[] {
  const saved = asObject(progress) ?? {};
  const counts = new Map<string, ThemeCount>();
  const list = Array.isArray(cards) ? cards : [];
  for (const card of list) {
    if (!isRecord(card)) continue;
    const tag = typeof card.tag === 'string' ? normalizeTag(card.tag) : '';
    const label = tag || defaultTag(card.materia, card.tema);
    const key = themeKey(label);
    if (!key) continue;
    const cardId = typeof card.id === 'string' ? card.id : '';
    const extra = counts.get(key) ?? { label, cards: 0, due: 0, materias: new Set<string>() };
    extra.cards += 1;
    if (isDue(saved[cardId], today)) extra.due += 1;
    if (typeof card.materia === 'string' && card.materia !== '') extra.materias.add(card.materia);
    counts.set(key, extra);
  }

  const rows: ThemeRankingRow[] = [];
  const seen = new Set<string>();
  const normalized = asThemeMap(normalizeThemes(themes));
  for (const [key, rec] of Object.entries(normalized)) {
    const extra = counts.get(key) ?? { cards: 0, due: 0, materias: new Set<string>() };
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
      causas: asCausas(emptyCausas()),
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
export function totalCausas(themes: unknown): Causas {
  const out = asCausas(emptyCausas());
  for (const rec of Object.values(asThemeMap(normalizeThemes(themes)))) {
    for (const key of CAUSE_NAMES) out[key] += rec.causas[key];
  }
  return out;
}

export function summarize(state: unknown, today: string, options: { limit?: unknown } = {}) {
  const source = asObject(state) ?? {};
  const cards = allCards(state);
  const due = dueIds(state, today);
  const progress = asObject(source.progress) ?? {};
  const limit = toLimit(options.limit);
  const queue = queueForToday(progress, cards, source.themes, today, limit);
  const { hits, misses } = totals(state);
  return {
    today,
    limit,
    reviewsToday: reviewsToday(progress, today),
    savedAt: typeof source.savedAt === 'string' ? source.savedAt : null,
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
    causas: totalCausas(source.themes),
    arquivados: hiddenCount(source.ocultos),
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
    themes: themeRanking(source.themes, cards, progress, today),
    customCards: asCardList(source.cards).map((card) => ({
      id: card.id,
      numero: card.numero,
      materia: card.materia,
      tema: card.tema,
    })),
  };
}

// ---------------- diagnostico por materia ----------------

export interface DiagnosticoRow {
  materia: string;
  cartoes: number;
  acertos: number;
  erros: number;
  pendentes: number;
  taxa: number | null;
}

/**
 * Agrupa acertos e erros por materia. A taxa sai dos contadores dos cartoes,
 * entao inclui revisao, simulado e resultado relatado ao agente.
 *
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {string} today
 */
export function diagnosticoPorMateria(cards: unknown, progress: unknown, today: string): DiagnosticoRow[] {
  const saved = asObject(progress) ?? {};
  const map = new Map<string, Omit<DiagnosticoRow, 'taxa'>>();
  for (const card of asCardList(cards)) {
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    const rec = normalizeRecord(saved[card.id]);
    const row = map.get(materia) ?? { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.cartoes += 1;
    row.acertos += rec.hits;
    row.erros += rec.misses;
    if (isDue(rec, today)) row.pendentes += 1;
    map.set(materia, row);
  }
  const rows: DiagnosticoRow[] = [...map.values()].map((row) => ({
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
export function diagnosticoCompleto(state: unknown, today: string): DiagnosticoRow[] {
  const source = asObject(state);
  const cards = allCards(state);
  const progress = asObject(source?.progress) ?? {};
  const themes = asThemeMap(normalizeThemes(source?.themes));
  const materiaPorTag = new Map<string, string>();
  const rows = new Map<string, Omit<DiagnosticoRow, 'taxa'>>();
  for (const card of cards) {
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    const tag = card.tag || defaultTag(card.materia, card.tema);
    const key = themeKey(tag);
    if (key && !materiaPorTag.has(key)) materiaPorTag.set(key, materia);
    const row = rows.get(materia) ?? { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.cartoes += 1;
    if (isDue(progress[card.id], today)) row.pendentes += 1;
    rows.set(materia, row);
  }
  for (const [key, rec] of Object.entries(themes)) {
    const prefixo = typeof rec.label === 'string' ? (rec.label.split(' - ')[0] ?? '').trim() : '';
    const materia = materiaPorTag.get(key) || prefixo || 'Geral';
    const row = rows.get(materia) ?? { materia, cartoes: 0, acertos: 0, erros: 0, pendentes: 0 };
    row.acertos += rec.hits;
    row.erros += rec.misses;
    rows.set(materia, row);
  }
  const lista: DiagnosticoRow[] = [...rows.values()].map((row) => ({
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
