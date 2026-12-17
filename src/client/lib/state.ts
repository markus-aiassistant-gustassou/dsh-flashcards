import { dailyFromProgress, mergeDaily, normalizeDaily } from '../../shared/daily.ts';
import { normalizeExplicacoes, normalizeSemanas } from '../../shared/anotacoes.ts';
import { STATE_VERSION, mergeStates, normalizeDeleted, normalizeProgress } from '../../shared/merge.ts';
import { normalizeRecord } from '../../shared/logic.ts';
import { normalizeEdits, normalizeHidden } from '../../shared/overrides.ts';
import {
  applyThemeTombstones,
  normalizeTagOverrides,
  normalizeThemeDeleted,
  normalizeThemes,
  seedThemes,
  withTagOverrides,
} from '../../shared/themes.ts';
import type { Flashcard, PanelState, ProgressRecord, UndoSnapshot } from '../types.ts';
import { LEGACY_KEYS, STORE_KEY } from '../constants.ts';
import { CARDS } from './cards.ts';
import { normalizeCustomCards } from './card-utils.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeLast(raw: unknown): UndoSnapshot | null {
  if (!isRecord(raw) || typeof raw.cardId !== 'string') return null;
  return {
    cardId: raw.cardId,
    previous: raw.previous ? normalizeRecord(raw.previous) : null,
    themes: normalizeThemes(raw.themes),
    themeKey: typeof raw.themeKey === 'string' ? raw.themeKey : undefined,
  };
}

function progressOf(raw: unknown): Record<string, ProgressRecord> {
  return normalizeProgress(raw);
}

const EMPTY_THEMES = normalizeThemes({});

export function migrateState(raw: unknown): PanelState {
  if (!isRecord(raw)) {
    return {
      version: STATE_VERSION,
      progress: {},
      cards: [],
      deleted: [],
      themes: EMPTY_THEMES,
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
  const version = Number(raw.version);
  if (Number.isFinite(version) && version >= 2) {
    const last = normalizeLast(raw.last);
    const progress = progressOf(raw.progress);
    const cards = normalizeCustomCards(raw.cards);
    const tags = normalizeTagOverrides(raw.tags);
    const themeDeleted = normalizeThemeDeleted(raw.themeDeleted);
    // O arquivo antigo, ou o mapa vazio de uma versao anterior, e semeado
    // com os cartoes de base tambem. Depois disso o nivel gravado manda.
    const temMapa = Object.prototype.hasOwnProperty.call(raw, 'themes');
    const temasGravados = temMapa ? normalizeThemes(raw.themes) : {};
    const deveSemear = !temMapa || (Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0);
    const base = deveSemear
      ? seedThemes(withTagOverrides(CARDS.concat(cards), tags), progress)
      : temasGravados;
    const daily = mergeDaily(normalizeDaily(raw.daily), dailyFromProgress(progress));
    return {
      version: STATE_VERSION,
      progress,
      cards,
      deleted: normalizeDeleted(raw.deleted),
      themes: applyThemeTombstones(base, themeDeleted),
      tags,
      themeDeleted,
      edits: normalizeEdits(raw.edits),
      ocultos: normalizeHidden(raw.ocultos),
      daily,
      explicacoes: normalizeExplicacoes(raw.explicacoes),
      semanas: normalizeSemanas(raw.semanas),
      last,
    };
  }
  // Formato antigo: mapa direto de registros por cartao.
  const progressoAntigo = progressOf(raw);
  return {
    version: STATE_VERSION,
    progress: progressoAntigo,
    cards: [],
    deleted: [],
    themes: seedThemes(CARDS, progressoAntigo),
    tags: {},
    themeDeleted: [],
    edits: {},
    ocultos: {},
    daily: dailyFromProgress(progressoAntigo),
    explicacoes: {},
    semanas: {},
    last: null,
  };
}

/** Funde dois estados normalizados do painel, preservando o desfazer local. */
export function mergePanelStates(local: PanelState, remote: PanelState): PanelState {
  const fundido = mergeStates(local, remote);
  return migrateState({ ...fundido, last: local.last });
}

export function loadState(): PanelState {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      return {
        ...migrateState(parsed),
        updatedAt: isRecord(parsed) && typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        last: null,
      };
    }
  } catch (e) { /* sem v2, tenta o formato antigo */ }
  for (const key of LEGACY_KEYS) {
    try {
      const legacy = window.localStorage.getItem(key);
      if (!legacy) continue;
      const parsed: unknown = JSON.parse(legacy);
      return {
        ...migrateState(parsed),
        updatedAt: isRecord(parsed) && typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        last: null,
      };
    } catch (e) { /* tenta a proxima chave antiga */ }
  }
  return migrateState(undefined);
}

export function saveState(state: unknown, at?: string): boolean {
  try {
    const mirror = { ...(isRecord(state) ? state : {}), updatedAt: at || new Date().toISOString() };
    window.localStorage.setItem(STORE_KEY, JSON.stringify(mirror));
    return true;
  } catch (e) {
    // Sem armazenamento, o painel segue em memoria e avisa na tela.
    return false;
  }
}

/** O que vai para o disco: sem o desfazer, que e so da sessao. */
export function diskPayload(state: PanelState): PanelState {
  return {
    version: STATE_VERSION,
    progress: state.progress || {},
    cards: state.cards || [],
    deleted: state.deleted || [],
    themes: normalizeThemes(state.themes),
    tags: normalizeTagOverrides(state.tags),
    themeDeleted: normalizeThemeDeleted(state.themeDeleted),
    edits: normalizeEdits(state.edits),
    ocultos: normalizeHidden(state.ocultos),
    daily: normalizeDaily(state.daily),
    explicacoes: normalizeExplicacoes(state.explicacoes),
    semanas: normalizeSemanas(state.semanas),
    last: null,
  };
}

export function tombstonesForImport(
  currentCards: readonly Flashcard[] | null | undefined,
  importedCards: readonly Flashcard[] | null | undefined,
  at: string,
): { id: string; at: string }[] {
  const known = new Set((importedCards || []).map((card) => card.id));
  return (currentCards || [])
    .filter((card) => !known.has(card.id))
    .map((card) => ({ id: card.id, at }));
}

/** So o mapa de temas, para o painel distinguir mudanca de tema de progresso. */
export function themeContentKey(themes: unknown): string {
  const map = normalizeThemes(themes);
  return Object.keys(map)
    .sort()
    .map((key) => key + '=' + JSON.stringify(map[key]))
    .join(';');
}

/** Chave do mapa de progresso, usada para detectar mudancas entre aparelhos. */
export function progressContentKey(progress: unknown): string {
  const source = isRecord(progress) ? progress : {};
  return Object.keys(source)
    .sort()
    .map((id) => id + '=' + JSON.stringify(normalizeRecord(source[id])))
    .join(';');
}

export function updatedAtOf(value: unknown): string {
  return isRecord(value) && typeof value.updatedAt === 'string' ? value.updatedAt : '';
}
