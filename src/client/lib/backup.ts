import { APP_ID, LEGACY_APP_IDS } from '../constants.ts';
import { isRecord } from '../../shared/state-types.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { mergeExplicacoes, mergeSemanas, normalizeExplicacoes, normalizeSemanas } from '../../shared/anotacoes.ts';
import { causeTotal } from '../../shared/causas.ts';
import { dailyFromProgress, mergeDaily, normalizeDaily } from '../../shared/daily.ts';
import { DEFAULT_TIME_ZONE, isValidTimeZone, normalizeRecord, todayISO } from '../../shared/logic.ts';
import { STATE_VERSION, mergeDeleted, normalizeDeleted, normalizeProgress } from '../../shared/merge.ts';
import {
  applyEdits, isHidden, mergeEdits, mergeHidden, normalizeEdits, normalizeHidden,
} from '../../shared/overrides.ts';
import {
  applyThemeTombstones,
  defaultTag,
  mergeTagOverrides,
  mergeThemeDeleted,
  mergeThemes,
  normalizeTagOverrides,
  normalizeThemeDeleted,
  normalizeThemes,
  seedThemes,
  withTagOverrides,
} from '../../shared/themes.ts';
import type { Flashcard, PanelState } from '../types.ts';
import { BASE_IDS, CARDS } from './cards.ts';
import { isRealCard, normalizeCustomCards } from './card-utils.ts';
import { letraAlternativa } from './simulado-attempt.ts';
import { migrateState, tombstonesForImport } from './state.ts';

export interface BackupData {
  app: string;
  version: number;
  exportedAt: string;
  cardCount: number;
  cards: Flashcard[];
  deleted: PanelState['deleted'];
  progress: PanelState['progress'];
  themes: PanelState['themes'];
  tags: PanelState['tags'];
  themeDeleted: PanelState['themeDeleted'];
  edits: PanelState['edits'];
  ocultos: PanelState['ocultos'];
  daily: PanelState['daily'];
  explicacoes: PanelState['explicacoes'];
  semanas: PanelState['semanas'];
}


export function buildBackup(
  state: PanelState,
  cards: readonly unknown[] | null | undefined,
  today: string,
): BackupData {
  const progress: PanelState['progress'] = {};
  for (const key of Object.keys(state.progress || {})) {
    const rec = normalizeRecord(state.progress[key]);
    if (rec.nextDue || rec.hits || rec.misses || rec.stage || rec.streak || rec.answeredOn || causeTotal(rec.causas)) {
      progress[key] = rec;
    }
  }
  return {
    app: APP_ID,
    version: STATE_VERSION,
    exportedAt: today,
    cardCount: (cards || []).length,
    cards: state.cards || [],
    deleted: state.deleted || [],
    progress,
    themes: normalizeThemes(state.themes),
    tags: normalizeTagOverrides(state.tags),
    themeDeleted: normalizeThemeDeleted(state.themeDeleted),
    edits: normalizeEdits(state.edits),
    ocultos: normalizeHidden(state.ocultos),
    daily: normalizeDaily(state.daily),
    explicacoes: normalizeExplicacoes(state.explicacoes),
    semanas: normalizeSemanas(state.semanas),
  };
}

/** Escapa um campo CSV: aspas, virgula e quebra de linha. */
export function campoCsv(valor: unknown): string {
  const texto = String(valor === undefined || valor === null ? '' : valor);
  return /[",\r\n]/.test(texto) ? '"' + texto.replace(/"/g, '""') + '"' : texto;
}

export function csvDeCartoes(cards: unknown, progress: unknown, ocultos: unknown): string {
  const colunas = [
    'numero', 'materia', 'tema', 'tag', 'pergunta', 'resposta', 'dica', 'dica2',
    'degrau', 'acertos', 'erros', 'proxima_revisao', 'sequencia_erros', 'arquivado',
    'alternativas', 'correta',
  ];
  const linhas = [colunas.join(',')];
  const progresso = isRecord(progress) ? progress : {};
  for (const item of Array.isArray(cards) ? cards : []) {
    if (!isRecord(item) || typeof item.id !== 'string') continue;
    const rec = normalizeRecord(progresso[item.id]);
    const materia = item.materia;
    const tema = item.tema;
    const brutas = item.alternativas;
    const alternativas: unknown[] = Array.isArray(brutas) ? brutas as unknown[] : [];
    const lista = alternativas
      .map((alternativa, posicao) => letraAlternativa(posicao) + ') ' + (typeof alternativa === 'string' ? alternativa : ''))
      .join('\n');
    const correta = typeof item.correta === 'number' && Number.isInteger(item.correta)
      && item.correta >= 0 && item.correta < alternativas.length
      ? letraAlternativa(item.correta)
      : '';
    linhas.push([
      item.numero,
      materia,
      tema,
      item.tag || defaultTag(materia, tema),
      item.pergunta,
      item.resposta,
      item.dica || '',
      item.dica2 || '',
      rec.stage,
      rec.hits,
      rec.misses,
      rec.nextDue || '',
      rec.streak,
      isHidden(ocultos, item.id) ? 'sim' : 'nao',
      lista,
      correta,
    ].map(campoCsv).join(','));
  }
  return '\ufeff' + linhas.join('\r\n') + '\r\n';
}

export type ParseBackupResult =
  | { ok: true; state: PanelState }
  | { ok: false; error: string };

export function parseBackup(text: string, t: Translator = defaultT): ParseBackupResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { ok: false, error: t('backupInvalidJson') };
  }
  if (!isRecord(data)) return { ok: false, error: t('backupNotBackup') };
  if (data.app !== APP_ID && !(typeof data.app === 'string' && LEGACY_APP_IDS.includes(data.app))) {
    return { ok: false, error: t('backupWrongApp') };
  }
  if (!isRecord(data.progress)) {
    return { ok: false, error: t('backupNoProgress') };
  }
  if (data.cards !== undefined && !Array.isArray(data.cards)) {
    return { ok: false, error: t('backupCardsInvalid') };
  }
  if (data.deleted !== undefined && !Array.isArray(data.deleted)) {
    return { ok: false, error: t('backupDeletedInvalid') };
  }
  const rawCards: unknown[] = Array.isArray(data.cards) ? data.cards : [];
  for (const card of rawCards) {
    if (!isRealCard(card)) return { ok: false, error: t('backupCardIncomplete') };
  }
  const progress: PanelState['progress'] = normalizeProgress(data.progress);
  const cards = normalizeCustomCards(rawCards, BASE_IDS);
  const tags = normalizeTagOverrides(data.tags);
  const themeDeleted = normalizeThemeDeleted(data.themeDeleted);
  const temasGravados = data.themes === undefined ? {} : normalizeThemes(data.themes);
  const deveSemear = data.themes === undefined
    || (Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0);
  const base = deveSemear
    ? seedThemes(withTagOverrides(CARDS.concat(cards), tags), progress)
    : temasGravados;
  const state: PanelState = {
    version: STATE_VERSION,
    progress,
    cards,
    deleted: normalizeDeleted(data.deleted),
    themes: applyThemeTombstones(base, themeDeleted),
    tags,
    themeDeleted,
    edits: normalizeEdits(data.edits),
    ocultos: normalizeHidden(data.ocultos),
    daily: mergeDaily(normalizeDaily(data.daily), dailyFromProgress(progress)),
    explicacoes: normalizeExplicacoes(data.explicacoes),
    semanas: normalizeSemanas(data.semanas),
    last: null,
  };
  return { ok: true, state };
}

export function montarBackup(state: unknown, zone: unknown): { today: string; backup: BackupData } {
  const atual = migrateState(state);
  const today = todayISO(isValidTimeZone(zone) ? zone : DEFAULT_TIME_ZONE);
  const cards = applyEdits(
    withTagOverrides(CARDS.concat(atual.cards || []), atual.tags),
    atual.edits,
  ).filter((card) => isRecord(card) && typeof card.id === 'string' && !isHidden(atual.ocultos, card.id));
  return { today, backup: buildBackup(atual, cards, today) };
}

export interface ImportState {
  version: number;
  progress: PanelState['progress'];
  cards: Flashcard[];
  deleted: PanelState['deleted'];
  themes: PanelState['themes'];
  tags: PanelState['tags'];
  themeDeleted: PanelState['themeDeleted'];
  edits: PanelState['edits'];
  ocultos: PanelState['ocultos'];
  daily: PanelState['daily'];
  explicacoes: PanelState['explicacoes'];
  semanas: PanelState['semanas'];
  last: null;
}

export function montarImportacao(base: unknown, imported: PanelState, now: unknown): ImportState {
  const atual = migrateState(base);
  const stamp = typeof now === 'string' && now !== '' ? now : new Date().toISOString();
  const tombstones = tombstonesForImport(atual.cards, imported.cards, stamp);
  return {
    version: STATE_VERSION,
    progress: imported.progress,
    cards: imported.cards,
    deleted: mergeDeleted(imported.deleted, tombstones),
    themes: mergeThemes(atual.themes, imported.themes),
    tags: mergeTagOverrides(atual.tags, imported.tags),
    themeDeleted: mergeThemeDeleted(atual.themeDeleted, imported.themeDeleted),
    edits: mergeEdits(atual.edits, imported.edits),
    ocultos: mergeHidden(atual.ocultos, imported.ocultos),
    daily: mergeDaily(atual.daily, imported.daily),
    explicacoes: mergeExplicacoes(atual.explicacoes, imported.explicacoes),
    semanas: mergeSemanas(atual.semanas, imported.semanas),
    last: null,
  };
}
