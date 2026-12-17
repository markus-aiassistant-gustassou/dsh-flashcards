import { THEME_MAX, applyThemeResult, cleanTag, normalizeThemes, renameTheme, themeKey } from '../shared/themes.ts';
import { allCards } from '../shared/logic.ts';
import { config } from '../shared/config.ts';
import type { Store } from './store.ts';

/** Um lote acima disso é engano ou exagero de uma conversa. */
const MAX_BATCH = config.themes.maxBatch;

/** Contagem dos motivos de erro de um tema. */
export interface CauseCounts {
  conceito: number;
  conta: number;
  leitura: number;
}

/** Registro de placar de um tema. */
export interface ThemeRecord {
  readonly label: string;
  readonly level: number;
  readonly hits: number;
  readonly misses: number;
  readonly at: string;
  readonly causas?: CauseCounts;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCauseCounts(value: unknown): CauseCounts | undefined {
  if (!isRecord(value)) return undefined;
  const { conceito, conta, leitura } = value;
  if (typeof conceito !== 'number' || typeof conta !== 'number' || typeof leitura !== 'number') return undefined;
  return { conceito, conta, leitura };
}

function toThemeRecord(value: unknown): ThemeRecord | null {
  if (!isRecord(value)) return null;
  if (typeof value.label !== 'string'
    || typeof value.level !== 'number'
    || typeof value.hits !== 'number'
    || typeof value.misses !== 'number'
    || typeof value.at !== 'string') return null;
  const causas = toCauseCounts(value.causas);
  if (causas === undefined) {
    return { label: value.label, level: value.level, hits: value.hits, misses: value.misses, at: value.at };
  }
  return { label: value.label, level: value.level, hits: value.hits, misses: value.misses, at: value.at, causas };
}

function toThemeMap(raw: unknown): Record<string, ThemeRecord> {
  const normalized: unknown = normalizeThemes(raw);
  const out: Record<string, ThemeRecord> = {};
  if (!isRecord(normalized)) return out;
  for (const [key, value] of Object.entries(normalized)) {
    const theme = toThemeRecord(value);
    if (theme !== null) out[key] = theme;
  }
  return out;
}

function batch(value: unknown, label: string): number {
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
 * @param input
 */
export function normalizeResult(input: unknown): { tag: string; acertos: number; erros: number } {
  if (!isRecord(input)) {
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
 * @param deps loja, entrada do chat e relogio
 */
export async function submitResult(
  { store, input, now = new Date() }: { store: Store; input: unknown; now?: Date },
): Promise<{ tag: string; theme: ThemeRecord; savedAt: string }> {
  const clean = normalizeResult(input);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const holder: { theme: ThemeRecord | null } = { theme: null };
  const saved = await store.mutate((state) => {
    const themes = applyThemeResult(state.themes, {
      tag: clean.tag,
      acertos: clean.acertos,
      erros: clean.erros,
      at: stamp,
    });
    const updated = isRecord(themes) ? themes[themeKey(clean.tag)] : undefined;
    holder.theme = toThemeRecord(updated);
    return { ...state, version: 2, themes };
  });
  if (!holder.theme) throw new Error('nao consegui gravar o resultado do tema');
  return {
    tag: clean.tag,
    theme: holder.theme,
    savedAt: saved.savedAt,
  };
}

/**
 * Correção manual do nível de um tema, para consertar um relato errado. O
 * carimbo sobe para a correção vencer o registro antigo na próxima fusão.
 *
 * @param deps loja, tag, nivel e relogio
 */
export async function setThemeLevel(
  { store, tag, nivel, now = new Date() }: { store: Store; tag: unknown; nivel: unknown; now?: Date },
): Promise<{ tag: string; theme: ThemeRecord }> {
  if (typeof tag !== 'string' || tag.trim() === '') throw new Error('informe a tag do tema');
  const label = cleanTag(tag);
  const level = Number(nivel);
  if (!Number.isInteger(level) || level < 0 || level > THEME_MAX) {
    throw new Error('o nivel precisa ser um numero inteiro de 0 a ' + THEME_MAX);
  }
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const holder: { theme: ThemeRecord | null } = { theme: null };
  await store.mutate((state) => {
    const themes = toThemeMap(state.themes);
    const key = themeKey(label);
    const previous: ThemeRecord = themes[key] || { label, level: 0, hits: 0, misses: 0, at: '' };
    const next: ThemeRecord = { ...previous, label, level, at: stamp > previous.at ? stamp : previous.at };
    holder.theme = next;
    return { ...state, version: 2, themes: { ...themes, [key]: next } };
  });
  if (!holder.theme) throw new Error('nao consegui gravar o nivel do tema');
  return { tag: label, theme: holder.theme };
}

/**
 * Troca o nome de um tema e leva o placar junto. Os cartões daquele tema
 * passam a exibir a tag nova por uma troca guardada no estado, porque os
 * cartões de base vivem no código e não podem ser reescritos.
 *
 * @param deps loja, tag, novo nome e relogio
 */
export async function renameStoredTheme(
  { store, tag, novo, now = new Date() }: { store: Store; tag: unknown; novo: unknown; now?: Date },
): Promise<{ tag: string; theme: ThemeRecord; cards: number }> {
  if (typeof tag !== 'string' || tag.trim() === '') throw new Error('informe a tag do tema');
  const key = themeKey(cleanTag(tag));
  const label = cleanTag(novo);
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now.toISOString() : new Date().toISOString();
  const holder: { resultado: { theme: ThemeRecord | null; cards: number } | null } = { resultado: null };
  await store.mutate((state) => {
    const cards = allCards(state);
    const renamed: unknown = renameTheme(state.themes, state.themeDeleted, state.tags, cards, key, label, stamp);
    if (!isRecord(renamed)) return { ...state };
    const renamedThemes = renamed.themes;
    const renamedTheme = isRecord(renamedThemes) ? renamedThemes[themeKey(label)] : undefined;
    holder.resultado = {
      theme: toThemeRecord(renamedTheme),
      cards: typeof renamed.count === 'number' ? renamed.count : 0,
    };
    return {
      ...state,
      version: 2,
      themes: renamedThemes,
      themeDeleted: renamed.themeDeleted,
      tags: renamed.tags,
    };
  });
  if (!holder.resultado || !holder.resultado.theme) throw new Error('nao consegui renomear o tema');
  return { tag: label, theme: holder.resultado.theme, cards: holder.resultado.cards };
}
