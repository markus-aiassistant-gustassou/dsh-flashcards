import { THEME_MAX, applyThemeResult, cleanTag, normalizeThemes, renameTheme, themeKey } from './themes.js';
import { allCards } from './logic.js';

/** Um lote acima disso é engano ou exagero de uma conversa. */
const MAX_BATCH = 20;

function batch(value, label) {
  if (value === undefined || value === null) return 0;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > MAX_BATCH) {
    throw new Error(label + ' precisa ser um numero inteiro de 0 a ' + MAX_BATCH);
  }
  return n;
}

/**
 * Confere o que a conversa mandou sobre questões resolvidas fora do painel.
 * A tag é obrigatória porque é ela que diz qual tema sobe ou desce.
 *
 * @param {unknown} input
 */
export function normalizeResult(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('os dados do resultado precisam ser um objeto');
  }
  const tag = typeof input.tag === 'string' && input.tag.trim() !== '' ? cleanTag(input.tag) : '';
  if (tag === '') throw new Error('informe a tag do tema');
  const acertos = batch(input.acertos, 'acertos');
  const erros = batch(input.erros, 'erros');
  if (acertos + erros === 0) throw new Error('informe pelo menos um acerto ou um erro');
  return { tag, acertos, erros };
}

/**
 * Aplica um lote ao placar do tema e devolve o registro resultante. Cada
 * acerto sobe um nível e cada erro desce um, presos entre 0 e 5.
 *
 * @param {{ store: ReturnType<import('./store.js').createStore>, input: unknown, now?: Date }} deps
 */
export async function submitResult({ store, input, now = new Date() }) {
  const clean = normalizeResult(input);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : new Date().toISOString();
  let theme = null;
  const saved = await store.mutate((state) => {
    const themes = applyThemeResult(state.themes, {
      tag: clean.tag,
      acertos: clean.acertos,
      erros: clean.erros,
      at: stamp,
    });
    theme = themes[themeKey(clean.tag)] || null;
    return { ...state, version: 2, themes };
  });
  if (!theme) throw new Error('nao consegui gravar o resultado do tema');
  return {
    tag: clean.tag,
    theme,
    savedAt: saved.savedAt,
  };
}

/**
 * Correção manual do nível de um tema, para consertar um relato errado. O
 * carimbo sobe para a correção vencer o registro antigo na próxima fusão.
 *
 * @param {{ store: ReturnType<import('./store.js').createStore>, tag: unknown, nivel: unknown, now?: Date }} deps
 */
export async function setThemeLevel({ store, tag, nivel, now = new Date() }) {
  if (typeof tag !== 'string' || tag.trim() === '') throw new Error('informe a tag do tema');
  const label = cleanTag(tag);
  const level = Number(nivel);
  if (!Number.isInteger(level) || level < 0 || level > THEME_MAX) {
    throw new Error('o nivel precisa ser um numero inteiro de 0 a ' + THEME_MAX);
  }
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : new Date().toISOString();
  let theme = null;
  await store.mutate((state) => {
    const themes = normalizeThemes(state.themes);
    const key = themeKey(label);
    const previous = themes[key] || { label, level: 0, hits: 0, misses: 0, at: '' };
    theme = { ...previous, label, level, at: stamp > previous.at ? stamp : previous.at };
    return { ...state, version: 2, themes: { ...themes, [key]: theme } };
  });
  return { tag: label, theme };
}

/**
 * Troca o nome de um tema e leva o placar junto. Os cartões daquele tema
 * passam a exibir a tag nova por uma troca guardada no estado, porque os
 * cartões de base vivem no código e não podem ser reescritos.
 *
 * @param {{ store: ReturnType<import('./store.js').createStore>, tag: unknown, novo: unknown, now?: Date }} deps
 */
export async function renameStoredTheme({ store, tag, novo, now = new Date() }) {
  if (typeof tag !== 'string' || tag.trim() === '') throw new Error('informe a tag do tema');
  const key = themeKey(cleanTag(tag));
  const label = cleanTag(novo);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : new Date().toISOString();
  let resultado = null;
  await store.mutate((state) => {
    const cards = allCards(state);
    const renamed = renameTheme(state.themes, state.themeDeleted, state.tags, cards, key, label, stamp);
    resultado = {
      theme: renamed.themes[themeKey(label)] || null,
      cards: renamed.count,
    };
    return {
      ...state,
      version: 2,
      themes: renamed.themes,
      themeDeleted: renamed.themeDeleted,
      tags: renamed.tags,
    };
  });
  if (!resultado || !resultado.theme) throw new Error('nao consegui renomear o tema');
  return { tag: label, theme: resultado.theme, cards: resultado.cards };
}
