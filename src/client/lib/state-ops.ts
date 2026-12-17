import { comExplicacao, comRetratoSemanal } from '../../shared/anotacoes.ts';
import { emptyCausas, normalizeCause } from '../../shared/causas.ts';
import { comRevisao } from '../../shared/daily.ts';
import { nextRecord, normalizeRecord, snoozeRecord } from '../../shared/logic.ts';
import {
  applyThemeResult,
  defaultTag,
  FALLBACK_LABEL,
  mergeThemeInto,
  normalizeThemes,
  renameTheme,
  themeKey,
  withTagOverrides,
} from '../../shared/themes.ts';
import type { Flashcard, PanelState, ThemeMap } from '../types.ts';
import { CARDS } from './cards.ts';

/** Resposta de um cartao, incluindo o placar do tema e a explicacao escrita. */
export function answerState(
  base: PanelState,
  card: Flashcard,
  ok: boolean,
  today: string,
  at: string,
  causa?: unknown,
  explicacao?: unknown,
): PanelState {
  const existente = base.progress[card.id];
  const anterior = existente ? { ...existente } : null;
  const rec = nextRecord(anterior, { ok, causa, cardId: card.id, today, at });
  const tag = card.tag || defaultTag(card.materia, card.tema);
  return {
    ...base,
    progress: { ...base.progress, [card.id]: rec },
    // A marca de constancia e aditiva: desfazer a resposta nao a apaga.
    daily: comRevisao(base.daily, today, card.id),
    explicacoes: comExplicacao(base.explicacoes, card.id, explicacao, at),
    semanas: comRetratoSemanal(base.semanas, today, base.themes, at),
    themes: applyThemeResult(base.themes, {
      tag,
      acertos: ok ? 1 : 0,
      erros: ok ? 0 : 1,
      causa: ok ? '' : normalizeCause(causa),
      at,
    }),
    last: {
      cardId: card.id,
      themeKey: themeKey(tag),
      previous: anterior,
      themes: base.themes,
    },
  };
}

/** Adiar muda so a data do cartao. O tema fica com o mesmo placar. */
export function snoozeState(base: PanelState, card: Flashcard, today: string, at: string): PanelState {
  const existente = base.progress[card.id];
  const anterior = existente ? { ...existente } : null;
  return {
    ...base,
    progress: { ...base.progress, [card.id]: snoozeRecord(anterior, today, at) },
    last: {
      cardId: card.id,
      themeKey: themeKey(card.tag || defaultTag(card.materia, card.tema)),
      previous: anterior,
      themes: base.themes,
    },
  };
}

/** Registro neutro para o desfazer de uma primeira resposta. */
export function registroNeutro(at: string): PanelState['progress'][string] {
  return normalizeRecord({ at });
}

/** Restaura so o tema afetado, com carimbo novo. */
export function undoTheme(snapshot: unknown, current: unknown, key: string, at: string): ThemeMap {
  const base = normalizeThemes(current);
  if (!key) return base;
  const anterior = normalizeThemes(snapshot);
  const antes = anterior[key];
  if (antes) {
    return { ...base, [key]: { ...antes, at } };
  }
  const atual = base[key];
  return {
    ...base,
    [key]: {
      label: atual ? atual.label : FALLBACK_LABEL,
      level: 0,
      hits: 0,
      misses: 0,
      at,
      causas: emptyCausas(),
    },
  };
}

/** Aplica a troca de nome no estado inteiro do painel. */
export function renameThemeInState(state: PanelState, key: string, label: unknown, at: string): PanelState {
  const cards = withTagOverrides(CARDS.concat(state.cards || []), state.tags);
  const renamed = renameTheme(state.themes, state.themeDeleted, state.tags, cards, key, label, at);
  return {
    ...state,
    themes: renamed.themes,
    themeDeleted: renamed.themeDeleted,
    tags: renamed.tags,
  };
}

export function mergeThemesInState(state: PanelState, fromKey: string, intoKey: string, at: string): PanelState {
  const cards = withTagOverrides(CARDS.concat(state.cards || []), state.tags);
  const merged = mergeThemeInto(state.themes, state.themeDeleted, state.tags, cards, fromKey, intoKey, at);
  return {
    ...state,
    themes: merged.themes,
    themeDeleted: merged.themeDeleted,
    tags: merged.tags,
  };
}
