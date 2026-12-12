/**
 * Tema de estudo: a tag de uma questão vira um placar de 0 a 5.
 *
 * A chave agrupa grafias diferentes da mesma tag. O nível é gravado, e não
 * recalculado de acertos menos erros, porque depois que o tema bate no teto de
 * 5 a diferença não sabe quanto havia sobrado acima dele: um tema com 20
 * acertos e 1 erro precisa poder descer de 5 para 4.
 *
 * O tema também soma os motivos dos erros, para a dashboard separar falta de
 * conteúdo de conta e de leitura.
 */
import { CAUSAS, causeTotal, emptyCausas, normalizeCause, toCausas } from './causas.js';

export const THEME_MAX = 5;
export const THEME_MAX_LEN = 80;
const THEME_KEY_MAX = 80;
const LEGACY_THEME_KEY_MAX = 64;
export const FALLBACK_LABEL = 'Geral - sem tema';
export const FALLBACK_KEY = 'geral-sem-tema';

const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const DASHES = /\s*[\u2013\u2014\u2212]\s*/g;

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function oneLine(value) {
  return String(value).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * @param {unknown} value
 * @returns {string} a tag canônica, sem acento, minúscula e com hífens.
 */
export function themeKey(value) {
  if (typeof value !== 'string') return '';
  const ascii = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ascii
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, THEME_KEY_MAX)
    .replace(/-+$/, '');
}

/** Chave da versao anterior, que cortava em 64. Serve para ler lapides antigas. */
function legacyKeyOf(key) {
  return String(key).slice(0, LEGACY_THEME_KEY_MAX).replace(/-+$/, '');
}

/**
 * Versão estrita, para o que entra agora. Recusa vazio e acima de 80.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function cleanTag(value) {
  if (typeof value !== 'string') throw new Error('informe a tag do tema');
  const text = oneLine(value).replace(DASHES, ' - ').replace(/\s+/g, ' ').trim();
  if (text === '') throw new Error('informe a tag do tema');
  if (text.length > THEME_MAX_LEN) throw new Error('a tag do tema passa de ' + THEME_MAX_LEN + ' caracteres');
  return text;
}

/**
 * Versão tolerante, para o que já está gravado: corta em 80 em vez de recusar.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeTag(value) {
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
 * @param {unknown} materia
 * @param {unknown} tema
 * @returns {string}
 */
export function defaultTag(materia, tema) {
  const a = normalizeTag(materia);
  const b = normalizeTag(tema);
  if (a && b) return normalizeTag(a + ' - ' + b);
  return a || b || FALLBACK_LABEL;
}

function toLevel(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(THEME_MAX, Math.max(0, Math.floor(n)));
}

function toCount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * @param {unknown} raw
 */
export function normalizeThemeRecord(raw) {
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
 * @param {{ label: string, level: number, hits: number, misses: number, at: string, causas?: object }} a
 * @param {typeof a} b
 * @returns {number}
 */
export function compareThemeRecords(a, b) {
  const atLeft = typeof a.at === 'string' ? a.at : '';
  const atRight = typeof b.at === 'string' ? b.at : '';
  if (atLeft !== atRight) return atLeft < atRight ? -1 : 1;
  for (const key of ['level', 'hits', 'misses']) {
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
 * @param {unknown} raw
 * @returns {Record<string, { label: string, level: number, hits: number, misses: number, at: string }>}
 */
export function normalizeThemes(raw) {
  const out = {};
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
    const normalized = { ...record, label };
    const previous = out[key];
    out[key] = previous ? (compareThemeRecords(previous, normalized) >= 0 ? previous : normalized) : normalized;
  }
  return out;
}

/**
 * Aplica um lote de acertos e erros ao tema da tag. O nível sobe e desce um a
 * um, preso entre 0 e 5; os contadores sempre somam. Com zero e zero, garante
 * que o tema exista e só mexe nos motivos quando um motivo vem junto: é assim
 * que o cartão cadastrado por uma conversa registra o diagnóstico sem custar
 * um degrau do tema.
 *
 * @param {unknown} themes
 * @param {{ tag?: unknown, acertos?: unknown, erros?: unknown, causa?: unknown, at?: unknown }} input
 */
export function applyThemeResult(themes, input = {}) {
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

  const rec = previous || { label, level: 0, hits: 0, misses: 0, at: '', causas: emptyCausas() };
  const causas = { ...rec.causas };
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
 * @param {unknown} cards
 * @param {unknown} progress
 */
export function seedThemes(cards, progress) {
  const list = Array.isArray(cards) ? cards : [];
  const saved = asObject(progress) || {};
  const out = {};
  for (const card of list) {
    if (!card || typeof card !== 'object') continue;
    const label = normalizeTag(card.tag) || defaultTag(card.materia, card.tema);
    const key = themeKey(label) || FALLBACK_KEY;
    if (DANGEROUS.has(key) || key === '') continue;
    const rec = asObject(saved[card.id]) || {};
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
    const totalCausas = { ...previous.causas };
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
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeThemes(local, remote) {
  const a = normalizeThemes(local);
  const b = normalizeThemes(remote);
  const out = { ...a };
  for (const key of Object.keys(b)) {
    if (DANGEROUS.has(key)) continue;
    const left = out[key];
    out[key] = left ? (compareThemeRecords(left, b[key]) >= 0 ? left : b[key]) : b[key];
  }
  return out;
}

// ---------------- troca de nome do tema ----------------
//
// Renomear um tema move o placar para a chave nova e marca a chave antiga com
// uma lápide, para um aparelho atrasado não recriar o tema velho na fusão. A
// troca das tags dos cartões fica num mapa por cartão, porque os cartões de
// base vivem no código e não podem ser reescritos.

/**
 * Aplica as trocas de tag por cima dos cartões, sem mudar o original.
 *
 * @param {unknown} cards
 * @param {unknown} tags
 */
export function withTagOverrides(cards, tags) {
  const list = Array.isArray(cards) ? cards : [];
  const map = normalizeTagOverrides(tags);
  if (Object.keys(map).length === 0) return list;
  return list.map((card) => {
    if (!card || typeof card.id !== 'string') return card;
    const override = map[card.id];
    if (!override || override.tag === card.tag) return card;
    return { ...card, tag: override.tag };
  });
}

/**
 * @param {unknown} raw
 * @returns {Record<string, { tag: string, at: string }>}
 */
export function normalizeTagOverrides(raw) {
  const out = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const cardId of Object.keys(source)) {
    if (DANGEROUS.has(cardId) || cardId === '') continue;
    const value = asObject(source[cardId]);
    if (!value) continue;
    const tag = normalizeTag(value.tag);
    if (tag === '') continue;
    out[cardId] = { tag, at: typeof value.at === 'string' ? value.at : '' };
  }
  return out;
}

/**
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeTagOverrides(local, remote) {
  const a = normalizeTagOverrides(local);
  const b = normalizeTagOverrides(remote);
  const out = { ...a };
  for (const cardId of Object.keys(b)) {
    if (DANGEROUS.has(cardId)) continue;
    const left = out[cardId];
    if (!left) {
      out[cardId] = b[cardId];
      continue;
    }
    if (left.at !== b[cardId].at) {
      out[cardId] = left.at > b[cardId].at ? left : b[cardId];
      continue;
    }
    out[cardId] = left.tag >= b[cardId].tag ? left : b[cardId];
  }
  return out;
}

/**
 * @param {unknown} raw
 * @returns {Array<{ key: string, at: string }>}
 */
export function normalizeThemeDeleted(raw) {
  const map = new Map();
  for (const item of Array.isArray(raw) ? raw : []) {
    const value = asObject(item);
    if (!value || typeof value.key !== 'string') continue;
    const key = value.key;
    if (key === '' || DANGEROUS.has(key)) continue;
    const at = typeof value.at === 'string' ? value.at : '';
    const previous = map.get(key);
    if (previous === undefined || at > previous) map.set(key, at);
  }
  return Array.from(map.entries())
    .map(([key, at]) => ({ key, at }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/**
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeThemeDeleted(local, remote) {
  return normalizeThemeDeleted(
    [].concat(Array.isArray(local) ? local : [], Array.isArray(remote) ? remote : []),
  );
}

/**
 * Tira do mapa os temas com lápide igual ou mais nova que o registro.
 *
 * @param {unknown} themes
 * @param {unknown} deleted
 */
export function applyThemeTombstones(themes, deleted) {
  const gone = new Map(normalizeThemeDeleted(deleted).map((item) => [item.key, item.at]));
  const out = {};
  for (const [key, record] of Object.entries(normalizeThemes(themes))) {
    if (DANGEROUS.has(key)) continue;
    // Uma lapide gravada antes da 0.13.0 usa a chave de 64 caracteres. Ela
    // continua valendo para o tema novo, para aparelho atrasado não ressuscitar.
    const ats = [gone.get(key), gone.get(legacyKeyOf(key))]
      .filter((value) => value !== undefined);
    const removedAt = ats.length > 0 ? ats.reduce((a, b) => (a > b ? a : b)) : undefined;
    if (removedAt !== undefined && !(record.at > removedAt)) continue;
    out[key] = record;
  }
  return out;
}

/**
 * Troca o nome de um tema: move o placar, marca a chave antiga e troca a tag
 * de todo cartão daquele tema.
 *
 * @param {unknown} themes
 * @param {unknown} themeDeleted
 * @param {unknown} tags
 * @param {unknown} cards
 * @param {string} key
 * @param {unknown} label
 * @param {unknown} at
 */
export function renameTheme(themes, themeDeleted, tags, cards, key, label, at) {
  const clean = cleanTag(label);
  const stamp = typeof at === 'string' ? at : '';
  const normalized = normalizeThemes(themes);
  const source = normalized[key];
  if (!source) throw new Error('tema nao encontrado');

  const newKey = themeKey(clean) || FALLBACK_KEY;
  if (newKey !== key && normalized[newKey]) throw new Error('ja existe um tema com esse nome');

  const nextThemes = { ...normalized };
  delete nextThemes[key];
  nextThemes[newKey] = {
    ...source,
    label: clean,
    at: stamp > source.at ? stamp : source.at,
  };

  const nextTags = { ...normalizeTagOverrides(tags) };
  let count = 0;
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card.id !== 'string') continue;
    const atual = nextTags[card.id] ? nextTags[card.id].tag : card.tag;
    if ((themeKey(atual) || FALLBACK_KEY) !== key) continue;
    nextTags[card.id] = { tag: clean, at: stamp };
    count += 1;
  }

  const nextDeleted = newKey === key
    ? normalizeThemeDeleted(themeDeleted)
    : normalizeThemeDeleted(
        [].concat(Array.isArray(themeDeleted) ? themeDeleted : [], [{ key, at: stamp }]),
      );

  return {
    themes: applyThemeTombstones(nextThemes, nextDeleted),
    themeDeleted: nextDeleted,
    tags: nextTags,
    count,
  };
}

/**
 * Junta dois temas num so. O placar do destino soma acertos, erros e motivos;
 * o nivel vira a media ponderada pelo numero de respostas, entao um tema com
 * duas respostas nao domina um com vinte. Os cartoes da origem passam para o
 * nome do destino e a chave antiga ganha lapide.
 *
 * @param {unknown} themes
 * @param {unknown} themeDeleted
 * @param {unknown} tags
 * @param {unknown} cards
 * @param {string} fromKey
 * @param {string} intoKey
 * @param {unknown} at
 */
export function mergeThemeInto(themes, themeDeleted, tags, cards, fromKey, intoKey, at) {
  const normalized = normalizeThemes(themes);
  if (typeof fromKey !== 'string' || typeof intoKey !== 'string' || fromKey === '' || intoKey === '') {
    throw new Error('escolha os dois temas');
  }
  if (fromKey === intoKey) throw new Error('escolha um tema diferente para mesclar');
  const from = normalized[fromKey];
  const into = normalized[intoKey];
  if (!from || !into) throw new Error('tema nao encontrado');

  const stamp = typeof at === 'string' ? at : '';
  const respostasOrigem = from.hits + from.misses;
  const respostasDestino = into.hits + into.misses;
  const respostas = respostasOrigem + respostasDestino;
  const nivel = respostas === 0
    ? Math.max(from.level, into.level)
    : Math.round(((from.level * respostasOrigem) + (into.level * respostasDestino)) / respostas);

  const causas = toCausas(into.causas);
  const causasOrigem = toCausas(from.causas);
  for (const key of CAUSAS) causas[key] += causasOrigem[key];

  const nextThemes = { ...normalized };
  nextThemes[intoKey] = {
    label: into.label,
    level: toLevel(nivel),
    hits: from.hits + into.hits,
    misses: from.misses + into.misses,
    at: stamp > into.at ? stamp : into.at,
    causas,
  };
  delete nextThemes[fromKey];

  const nextTags = { ...normalizeTagOverrides(tags) };
  let count = 0;
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card.id !== 'string') continue;
    const atual = nextTags[card.id] ? nextTags[card.id].tag : card.tag;
    if ((themeKey(atual) || FALLBACK_KEY) !== fromKey) continue;
    nextTags[card.id] = { tag: into.label, at: stamp };
    count += 1;
  }

  const nextDeleted = normalizeThemeDeleted(
    [].concat(Array.isArray(themeDeleted) ? themeDeleted : [], [{ key: fromKey, at: stamp }]),
  );

  return {
    themes: applyThemeTombstones(nextThemes, nextDeleted),
    themeDeleted: nextDeleted,
    tags: nextTags,
    count,
  };
}
