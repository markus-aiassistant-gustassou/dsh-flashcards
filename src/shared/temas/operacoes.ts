/**
 * Operacoes sobre o mapa de temas: trocas de tag por cartao, lapides, troca
 * de nome e juncao de dois temas.
 *
 * Renomear um tema move o placar para a chave nova e marca a chave antiga com
 * uma lápide, para um aparelho atrasado não recriar o tema velho na fusão. A
 * troca das tags dos cartões fica num mapa por cartão, porque os cartões de
 * base vivem no código e não podem ser reescritos.
 */
import { CAUSAS, toCausas } from '../causas.ts';
import {
  DANGEROUS,
  FALLBACK_KEY,
  asObject,
  cleanTag,
  legacyKeyOf,
  normalizeTag,
  normalizeThemes,
  themeKey,
  toLevel,
  type TagOverrideMap,
  type ThemeMap,
  type ThemeTombstone,
} from './normalizacao.ts';

/** Resultado de renomear ou juntar temas. */
export interface ThemeChangeResult {
  themes: ThemeMap;
  themeDeleted: ThemeTombstone[];
  tags: TagOverrideMap;
  count: number;
}

/**
 * Aplica as trocas de tag por cima dos cartões, sem mudar o original.
 *
 * @param cards
 * @param tags
 * @returns lista de cartoes com as tags trocadas
 */
export function withTagOverrides(cards: unknown, tags: unknown): unknown[] {
  const list: unknown[] = Array.isArray(cards) ? cards : [];
  const map = normalizeTagOverrides(tags);
  if (Object.keys(map).length === 0) return list;
  return list.map((card) => {
    if (!card || typeof card !== 'object') return card;
    const record = card as Record<string, unknown>;
    if (typeof record.id !== 'string') return card;
    const override = map[record.id];
    if (!override || override.tag === record.tag) return card;
    return { ...record, tag: override.tag };
  });
}

/**
 * @param raw
 * @returns mapa de trocas de tag normalizado
 */
export function normalizeTagOverrides(raw: unknown): TagOverrideMap {
  const out: TagOverrideMap = {};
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
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeTagOverrides(local: unknown, remote: unknown): TagOverrideMap {
  const a = normalizeTagOverrides(local);
  const b = normalizeTagOverrides(remote);
  const out: TagOverrideMap = { ...a };
  for (const cardId of Object.keys(b)) {
    if (DANGEROUS.has(cardId)) continue;
    const right = b[cardId];
    if (!right) continue;
    const left = out[cardId];
    if (!left) {
      out[cardId] = right;
      continue;
    }
    if (left.at !== right.at) {
      out[cardId] = left.at > right.at ? left : right;
      continue;
    }
    out[cardId] = left.tag >= right.tag ? left : right;
  }
  return out;
}

/**
 * @param raw
 * @returns lista de lapides normalizada e ordenada por chave
 */
export function normalizeThemeDeleted(raw: unknown): ThemeTombstone[] {
  const map = new Map<string, string>();
  const list: readonly unknown[] = Array.isArray(raw) ? raw : [];
  for (const item of list) {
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
 * @param local
 * @param remote
 * @returns lista unida de lapides
 */
export function mergeThemeDeleted(local: unknown, remote: unknown): ThemeTombstone[] {
  const localList: readonly unknown[] = Array.isArray(local) ? local : [];
  const remoteList: readonly unknown[] = Array.isArray(remote) ? remote : [];
  return normalizeThemeDeleted([...localList, ...remoteList]);
}

/**
 * Tira do mapa os temas com lápide igual ou mais nova que o registro.
 *
 * @param themes
 * @param deleted
 * @returns mapa sem os temas apagados
 */
export function applyThemeTombstones(themes: unknown, deleted: unknown): ThemeMap {
  const gone = new Map<string, string>(
    normalizeThemeDeleted(deleted).map((item): [string, string] => [item.key, item.at]),
  );
  const out: ThemeMap = {};
  for (const [key, record] of Object.entries(normalizeThemes(themes))) {
    if (DANGEROUS.has(key)) continue;
    // Uma lapide gravada antes da 0.13.0 usa a chave legada. Ela
    // continua valendo para o tema novo, para aparelho atrasado não ressuscitar.
    const ats = [gone.get(key), gone.get(legacyKeyOf(key))]
      .filter((value): value is string => value !== undefined);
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
 * @param themes
 * @param themeDeleted
 * @param tags
 * @param cards
 * @param key
 * @param label
 * @param at
 * @returns mapas atualizados e quantos cartoes mudaram
 */
export function renameTheme(
  themes: unknown,
  themeDeleted: unknown,
  tags: unknown,
  cards: unknown,
  key: string,
  label: unknown,
  at: unknown,
): ThemeChangeResult {
  const clean = cleanTag(label);
  const stamp = typeof at === 'string' ? at : '';
  const normalized = normalizeThemes(themes);
  const source = normalized[key];
  if (!source) throw new Error('tema nao encontrado');

  const newKey = themeKey(clean) || FALLBACK_KEY;
  if (newKey !== key && normalized[newKey]) throw new Error('ja existe um tema com esse nome');

  const nextThemes: ThemeMap = { ...normalized };
  delete nextThemes[key];
  nextThemes[newKey] = {
    ...source,
    label: clean,
    at: stamp > source.at ? stamp : source.at,
  };

  const nextTags: TagOverrideMap = { ...normalizeTagOverrides(tags) };
  let count = 0;
  const cardList: readonly unknown[] = Array.isArray(cards) ? cards : [];
  for (const card of cardList) {
    if (!card || typeof card !== 'object') continue;
    const record = card as Record<string, unknown>;
    if (typeof record.id !== 'string') continue;
    const cardId = record.id;
    const override = nextTags[cardId];
    const atual = override ? override.tag : record.tag;
    if ((themeKey(atual) || FALLBACK_KEY) !== key) continue;
    nextTags[cardId] = { tag: clean, at: stamp };
    count += 1;
  }

  const deletedList: readonly unknown[] = Array.isArray(themeDeleted) ? themeDeleted : [];
  const nextDeleted = newKey === key
    ? normalizeThemeDeleted(themeDeleted)
    : normalizeThemeDeleted([...deletedList, { key, at: stamp }]);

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
 * @param themes
 * @param themeDeleted
 * @param tags
 * @param cards
 * @param fromKey
 * @param intoKey
 * @param at
 * @returns mapas atualizados e quantos cartoes mudaram
 */
export function mergeThemeInto(
  themes: unknown,
  themeDeleted: unknown,
  tags: unknown,
  cards: unknown,
  fromKey: unknown,
  intoKey: unknown,
  at: unknown,
): ThemeChangeResult {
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

  const nextThemes: ThemeMap = { ...normalized };
  nextThemes[intoKey] = {
    label: into.label,
    level: toLevel(nivel),
    hits: from.hits + into.hits,
    misses: from.misses + into.misses,
    at: stamp > into.at ? stamp : into.at,
    causas,
  };
  delete nextThemes[fromKey];

  const nextTags: TagOverrideMap = { ...normalizeTagOverrides(tags) };
  let count = 0;
  const cardList: readonly unknown[] = Array.isArray(cards) ? cards : [];
  for (const card of cardList) {
    if (!card || typeof card !== 'object') continue;
    const record = card as Record<string, unknown>;
    if (typeof record.id !== 'string') continue;
    const cardId = record.id;
    const override = nextTags[cardId];
    const atual = override ? override.tag : record.tag;
    if ((themeKey(atual) || FALLBACK_KEY) !== fromKey) continue;
    nextTags[cardId] = { tag: into.label, at: stamp };
    count += 1;
  }

  const deletedList: readonly unknown[] = Array.isArray(themeDeleted) ? themeDeleted : [];
  const nextDeleted = normalizeThemeDeleted([...deletedList, { key: fromKey, at: stamp }]);

  return {
    themes: applyThemeTombstones(nextThemes, nextDeleted),
    themeDeleted: nextDeleted,
    tags: nextTags,
    count,
  };
}
