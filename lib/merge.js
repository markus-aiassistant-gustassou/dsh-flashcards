import { mergeExplicacoes, mergeSemanas, normalizeExplicacoes, normalizeSemanas } from './anotacoes.js';
import { CAUSAS, causeTotal, normalizeCause, toCausas } from './causas.js';
import { dailyFromProgress, mergeDaily, normalizeDaily } from './daily.js';
import { allCards, normalizeRecord } from './logic.js';
import { mergeEdits, mergeHidden, normalizeEdits, normalizeHidden, normalizeImage } from './overrides.js';
import {
  applyThemeTombstones,
  defaultTag,
  mergeTagOverrides,
  mergeThemeDeleted,
  mergeThemes,
  normalizeTag,
  normalizeTagOverrides,
  normalizeThemeDeleted,
  normalizeThemes,
  seedThemes,
  withTagOverrides,
} from './themes.js';

/** Versao do estado que esta metade entende. */
export const STATE_VERSION = 4;

export function emptyState() {
  return {
    version: STATE_VERSION,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: {},
    themeDeleted: [],
    edits: {},
    ocultos: {},
    daily: {},
    explicacoes: {},
    semanas: {},
    last: null,
  };
}

/**
 * @param {unknown} value
 */
function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

/**
 * @param {unknown} raw
 */
export function normalizeProgress(raw) {
  const out = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const key of Object.keys(source)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const value = asObject(source[key]);
    if (!value) continue;
    out[key] = normalizeRecord(value);
  }
  return out;
}

/**
 * @param {unknown} raw
 */
export function normalizeCards(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const card of raw) {
    const value = asObject(card);
    if (!value) continue;
    if (typeof value.id !== 'string' || value.id === '') continue;
    if (typeof value.pergunta !== 'string' || value.pergunta.trim() === '') continue;
    if (typeof value.resposta !== 'string' || value.resposta.trim() === '') continue;
    const materia = typeof value.materia === 'string' && value.materia.trim() ? value.materia.trim() : 'Geral';
    const tema = typeof value.tema === 'string' && value.tema.trim() ? value.tema.trim() : 'Sem tema';
    out.push({
      id: value.id,
      numero: typeof value.numero === 'string' && value.numero ? value.numero : 'Extra',
      materia,
      tema,
      tag: normalizeTag(value.tag) || defaultTag(materia, tema),
      pergunta: value.pergunta.trim(),
      resposta: value.resposta.trim(),
      dica: typeof value.dica === 'string' ? value.dica.trim() : '',
      dica2: typeof value.dica2 === 'string' ? value.dica2.trim() : '',
      tipo: typeof value.tipo === 'string' && value.tipo ? value.tipo : 'outro',
      referencia: typeof value.referencia === 'string' ? value.referencia : '',
      origem: value.origem === 'chat' ? 'chat' : 'manual',
      at: typeof value.at === 'string' ? value.at : '',
      causaOriginal: normalizeCause(value.causaOriginal),
      variacaoDe: typeof value.variacaoDe === 'string' ? value.variacaoDe : '',
      imagem: normalizeImage(value.imagem),
    });
  }
  return out;
}

/**
 * @param {unknown} raw
 */
export function normalizeDeleted(raw) {
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  for (const item of raw) {
    const value = asObject(item);
    if (!value || typeof value.id !== 'string' || value.id === '') continue;
    const at = typeof value.at === 'string' ? value.at : '';
    const previous = map.get(value.id);
    if (previous === undefined || at > previous) map.set(value.id, at);
  }
  return Array.from(map.entries()).map(([id, at]) => ({ id, at }));
}

/**
 * Le qualquer formato conhecido sem descartar o que ja existe.
 * Versao maior que 2 e tratada como 2: um arquivo mais novo nunca
 * vira estado vazio por causa de um painel com codigo antigo.
 *
 * @param {unknown} raw
 */
export function normalizeState(raw) {
  const value = asObject(raw);
  if (!value) return emptyState();
  const version = Number(value.version);
  const isVersion2 = Number.isFinite(version) && version >= 2;
  const progress = normalizeProgress(isVersion2 ? value.progress : value);
  const cards = isVersion2 ? normalizeCards(value.cards) : [];
  const tags = isVersion2 ? normalizeTagOverrides(value.tags) : {};
  const themeDeleted = isVersion2 ? normalizeThemeDeleted(value.themeDeleted) : [];
  // Um arquivo da versao anterior nao tem o mapa de temas. A semente so vale
  // nesse primeiro retrato; depois dela o nivel gravado manda, inclusive para
  // descer de 5 para 4.
  const temMapa = Object.prototype.hasOwnProperty.call(value, 'themes');
  const temasGravados = temMapa ? normalizeThemes(value.themes) : {};
  // Mapa vazio com progresso já gravado também é semeado: é o caso do arquivo
  // que passou por uma versão que não olhava os cartões de base.
  const deveSemear = !temMapa || (Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0);
  const base = deveSemear
    ? seedThemes(withTagOverrides(allCards({ cards }), tags), progress)
    : temasGravados;
  // O mapa de constancia e aditivo. Quem veio da versao 2 so tem o ultimo dia
  // respondido em cada registro, e esse dia vira a primeira marca. A uniao com
  // o mapa gravado e idempotente, entao reler o arquivo nao duplica nada.
  const daily = mergeDaily(normalizeDaily(value.daily), dailyFromProgress(progress));
  return {
    version: STATE_VERSION,
    progress,
    cards,
    deleted: isVersion2 ? normalizeDeleted(value.deleted) : [],
    themes: applyThemeTombstones(base, themeDeleted),
    tags,
    themeDeleted,
    edits: isVersion2 ? normalizeEdits(value.edits) : {},
    ocultos: isVersion2 ? normalizeHidden(value.ocultos) : {},
    daily,
    explicacoes: isVersion2 ? normalizeExplicacoes(value.explicacoes) : {},
    semanas: isVersion2 ? normalizeSemanas(value.semanas) : {},
    last: null,
  };
}

function compareRecords(a, b) {
  for (const key of ['at', 'nextDue']) {
    const left = typeof a[key] === 'string' ? a[key] : '';
    const right = typeof b[key] === 'string' ? b[key] : '';
    if (left !== right) return left < right ? -1 : 1;
  }
  for (const key of ['stage', 'hits', 'misses', 'streak']) {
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
  for (const key of ['ultimaCausa', 'answeredOn']) {
    const left = typeof a[key] === 'string' ? a[key] : '';
    const right = typeof b[key] === 'string' ? b[key] : '';
    if (left !== right) return left < right ? -1 : 1;
  }
  return 0;
}

function cardKey(card) {
  return [card.id, card.numero, card.materia, card.tema, card.tag || '', card.pergunta, card.resposta,
    card.tipo || '', card.referencia || '', card.origem || '', card.at || '', card.dica || '',
    card.causaOriginal || '', card.dica2 || '', card.variacaoDe || '',
    card.imagem && card.imagem.id ? card.imagem.id : ''].join('\u0001');
}

function compareCards(a, b) {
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
export function mergeProgress(local, remote) {
  const out = {};
  const left = local || {};
  const right = remote || {};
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
export function mergeCards(local, remote, deleted) {
  const map = new Map();
  for (const card of [].concat(Array.isArray(local) ? local : [], Array.isArray(remote) ? remote : [])) {
    if (!card || typeof card !== 'object' || typeof card.id !== 'string' || card.id === '') continue;
    const previous = map.get(card.id);
    if (!previous) {
      map.set(card.id, card);
      continue;
    }
    map.set(card.id, compareCards(previous, card) >= 0 ? previous : card);
  }
  const gone = new Map(mergeDeleted([], deleted).map((item) => [item.id, item.at]));
  const out = [];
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
export function mergeDeleted(local, remote) {
  const map = new Map();
  for (const item of [].concat(Array.isArray(local) ? local : [], Array.isArray(remote) ? remote : [])) {
    if (!item || typeof item.id !== 'string' || item.id === '') continue;
    const at = typeof item.at === 'string' ? item.at : '';
    const previous = map.get(item.id);
    if (previous === undefined || at > previous) map.set(item.id, at);
  }
  return Array.from(map.entries()).map(([id, at]) => ({ id, at }));
}

/**
 * Funde dois estados do mesmo jeito, qualquer que seja a ordem.
 *
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeStates(local, remote) {
  const a = normalizeState(local);
  const b = normalizeState(remote);
  const deleted = mergeDeleted(a.deleted, b.deleted);
  const themeDeleted = mergeThemeDeleted(a.themeDeleted, b.themeDeleted);
  const cards = mergeCards(a.cards, b.cards, deleted);
  const progress = mergeProgress(a.progress, b.progress);
  // Lápide só apaga de vez quando o cartão não voltou com carimbo mais novo.
  // Aí some também das camadas, para o estado não crescer com sobras.
  const apagados = deleted
    .filter((item) => !cards.some((card) => card.id === item.id))
    .map((item) => item.id);
  const semRestos = (map) => {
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
    themes: applyThemeTombstones(mergeThemes(a.themes, b.themes), themeDeleted),
    tags: semRestos(mergeTagOverrides(a.tags, b.tags)),
    themeDeleted,
    edits: semRestos(mergeEdits(a.edits, b.edits)),
    ocultos: semRestos(mergeHidden(a.ocultos, b.ocultos)),
    daily: mergeDaily(a.daily, b.daily),
    explicacoes: semRestos(mergeExplicacoes(a.explicacoes, b.explicacoes)),
    semanas: mergeSemanas(a.semanas, b.semanas),
    last: null,
  };
}

/**
 * Compara conteudo sem depender da ordem das chaves.
 *
 * @param {unknown} state
 */
export function contentKey(state) {
  const value = normalizeState(state);
  const progressKey = Object.keys(value.progress)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.progress[id]))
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
    .map((key) => key + '=' + JSON.stringify(value.themes[key]))
    .join(';');
  const tagsKey = Object.keys(value.tags)
    .sort()
    .map((cardId) => cardId + '=' + value.tags[cardId].tag + '@' + value.tags[cardId].at)
    .join(';');
  const themeDeletedKey = value.themeDeleted
    .map((item) => item.key + '@' + item.at)
    .join(';');
  const editsKey = Object.keys(value.edits)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.edits[id]))
    .join(';');
  const ocultosKey = Object.keys(value.ocultos)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.ocultos[id]))
    .join(';');
  const dailyKey = Object.keys(value.daily)
    .sort()
    .map((day) => day + '=' + value.daily[day].join(','))
    .join(';');
  const explicacoesKey = Object.keys(value.explicacoes)
    .sort()
    .map((id) => id + '=' + JSON.stringify(value.explicacoes[id]))
    .join(';');
  const semanasKey = Object.keys(value.semanas)
    .sort()
    .map((chave) => chave + '=' + JSON.stringify(value.semanas[chave]))
    .join(';');
  return progressKey + '|' + cardsKey + '|' + deletedKey + '|' + themesKey + '|' + tagsKey
    + '|' + themeDeletedKey + '|' + editsKey + '|' + ocultosKey + '|' + dailyKey
    + '|' + explicacoesKey + '|' + semanasKey;
}
