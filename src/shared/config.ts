import rawConfig from '../../config.json' with { type: 'json' };
import { isRecord } from './state-types.ts';

/** Valores ajustaveis compartilhados pelo host e pelo painel. */
export interface AppConfig {
  readonly review: {
    readonly intervals: readonly number[];
    readonly leechAt: number;
  };
  readonly daily: {
    readonly defaultLimit: number;
    readonly maxLimit: number;
    readonly options: readonly number[];
    readonly extraStep: number;
  };
  readonly history: {
    readonly dailyDays: number;
    readonly dailyMaxIds: number;
    readonly weeksMax: number;
    readonly explanationMax: number;
    readonly constanciaDays: number;
    readonly constanciaOptions: readonly number[];
  };
  readonly themes: {
    readonly maxLevel: number;
    readonly maxLabelLength: number;
    readonly keyLength: number;
    readonly legacyKeyLength: number;
    readonly maxBatch: number;
  };
  readonly simulado: {
    readonly maxQuestions: number;
    readonly maxTitle: number;
    readonly maxQuestion: number;
    readonly minAlternatives: number;
    readonly maxAlternatives: number;
    readonly maxAlternative: number;
    readonly maxExplanation: number;
  };
  readonly edits: {
    readonly question: number;
    readonly answer: number;
    readonly hint: number;
    readonly hint2: number;
  };
  readonly images: {
    readonly media: readonly string[];
    readonly maxBytes: number;
  };
  readonly http: {
    readonly maxBodyBytes: number;
  };
  readonly boardOcr: {
    readonly timeoutSeconds: number;
    readonly maxTextLength: number;
  };
  readonly sessao: {
    readonly maxBytes: number;
    readonly maxTracos: number;
    readonly maxPontosPorTraco: number;
    readonly maxPontosTotal: number;
  };
  readonly backups: {
    readonly dailyKeep: number;
    readonly preMigrationKeep: number;
  };
  readonly sources: {
    readonly maxAllowedDomains: number;
    readonly maxDomainLength: number;
    readonly maxBlockedHosts: number;
    readonly maxBlockedUrl: number;
  };
  readonly workspace: {
    readonly maxRootLength: number;
    readonly maxRoots: number;
  };
}

function fail(path: string, message: string): never {
  throw new Error('config.json: ' + path + ' ' + message);
}


function objectAt(parent: Record<string, unknown>, key: string, path: string): Record<string, unknown> {
  const value = parent[key];
  if (!isRecord(value)) fail(path, 'precisa ser um objeto');
  return value;
}

function positiveInteger(parent: Record<string, unknown>, key: string, path: string, min = 1): number {
  const value = parent[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    fail(path, 'precisa ser um numero inteiro maior ou igual a ' + min);
  }
  return value;
}

function positiveList(parent: Record<string, unknown>, key: string, path: string): number[] {
  const value = parent[key];
  if (!Array.isArray(value) || value.length === 0) fail(path, 'precisa ser uma lista nao vazia');
  return value.map((item, index) => {
    if (typeof item !== 'number' || !Number.isInteger(item) || item < 1) {
      fail(path + '[' + index + ']', 'precisa ser um inteiro positivo');
    }
    return item;
  });
}

function nonEmptyTextList(parent: Record<string, unknown>, key: string, path: string): string[] {
  const value = parent[key];
  if (!Array.isArray(value) || value.length === 0) fail(path, 'precisa ser uma lista nao vazia');
  return value.map((item, index) => {
    if (typeof item !== 'string' || item.trim() === '') {
      fail(path + '[' + index + ']', 'precisa ser um texto nao vazio');
    }
    return item;
  });
}

function requireOption(list: readonly number[], value: number, path: string): void {
  if (!list.includes(value)) fail(path, 'precisa aparecer nas opcoes permitidas');
}

/** Valida um objeto no formato de config.json e devolve a configuracao congelada. */
export function parseConfig(value: unknown): AppConfig {
  if (!isRecord(value)) fail('raiz', 'precisa ser um objeto');

  const reviewRaw = objectAt(value, 'review', 'review');
  const dailyRaw = objectAt(value, 'daily', 'daily');
  const historyRaw = objectAt(value, 'history', 'history');
  const themesRaw = objectAt(value, 'themes', 'themes');
  const simuladoRaw = objectAt(value, 'simulado', 'simulado');
  const editsRaw = objectAt(value, 'edits', 'edits');
  const imagesRaw = objectAt(value, 'images', 'images');
  const httpRaw = objectAt(value, 'http', 'http');
  const boardOcrRaw = objectAt(value, 'boardOcr', 'boardOcr');
  const sessaoRaw = objectAt(value, 'sessao', 'sessao');
  const backupsRaw = objectAt(value, 'backups', 'backups');
  const sourcesRaw = objectAt(value, 'sources', 'sources');
  const workspaceRaw = objectAt(value, 'workspace', 'workspace');

  const intervals = positiveList(reviewRaw, 'intervals', 'review.intervals');
  if (intervals.some((item, index) => index > 0 && item <= intervals[index - 1]!)) {
    fail('review.intervals', 'precisa estar em ordem crescente e sem repeticao');
  }
  const dailyOptions = positiveList(dailyRaw, 'options', 'daily.options');
  const dailyLimit = positiveInteger(dailyRaw, 'defaultLimit', 'daily.defaultLimit');
  const dailyMax = positiveInteger(dailyRaw, 'maxLimit', 'daily.maxLimit');
  requireOption(dailyOptions, dailyLimit, 'daily.defaultLimit');
  if (dailyMax < dailyLimit) fail('daily.maxLimit', 'nao pode ser menor que o limite padrao');

  const constanciaDays = positiveInteger(historyRaw, 'constanciaDays', 'history.constanciaDays');
  const constanciaOptions = positiveList(historyRaw, 'constanciaOptions', 'history.constanciaOptions');
  requireOption(constanciaOptions, constanciaDays, 'history.constanciaDays');

  const themes: AppConfig['themes'] = {
    maxLevel: positiveInteger(themesRaw, 'maxLevel', 'themes.maxLevel'),
    maxLabelLength: positiveInteger(themesRaw, 'maxLabelLength', 'themes.maxLabelLength'),
    keyLength: positiveInteger(themesRaw, 'keyLength', 'themes.keyLength'),
    legacyKeyLength: positiveInteger(themesRaw, 'legacyKeyLength', 'themes.legacyKeyLength'),
    maxBatch: positiveInteger(themesRaw, 'maxBatch', 'themes.maxBatch'),
  };
  if (themes.legacyKeyLength > themes.keyLength) {
    fail('themes.legacyKeyLength', 'nao pode superar o tamanho da chave atual');
  }

  const minAlternatives = positiveInteger(simuladoRaw, 'minAlternatives', 'simulado.minAlternatives', 2);
  const maxAlternatives = positiveInteger(simuladoRaw, 'maxAlternatives', 'simulado.maxAlternatives', 2);
  if (maxAlternatives < minAlternatives) {
    fail('simulado.maxAlternatives', 'nao pode ser menor que simulado.minAlternatives');
  }

  return Object.freeze({
    review: Object.freeze({
      intervals: Object.freeze(intervals),
      leechAt: positiveInteger(reviewRaw, 'leechAt', 'review.leechAt'),
    }),
    daily: Object.freeze({
      defaultLimit: dailyLimit,
      maxLimit: dailyMax,
      options: Object.freeze(dailyOptions),
      extraStep: positiveInteger(dailyRaw, 'extraStep', 'daily.extraStep'),
    }),
    history: Object.freeze({
      dailyDays: positiveInteger(historyRaw, 'dailyDays', 'history.dailyDays'),
      dailyMaxIds: positiveInteger(historyRaw, 'dailyMaxIds', 'history.dailyMaxIds'),
      weeksMax: positiveInteger(historyRaw, 'weeksMax', 'history.weeksMax'),
      explanationMax: positiveInteger(historyRaw, 'explanationMax', 'history.explanationMax'),
      constanciaDays,
      constanciaOptions: Object.freeze(constanciaOptions),
    }),
    themes: Object.freeze(themes),
    simulado: Object.freeze({
      maxQuestions: positiveInteger(simuladoRaw, 'maxQuestions', 'simulado.maxQuestions'),
      maxTitle: positiveInteger(simuladoRaw, 'maxTitle', 'simulado.maxTitle'),
      maxQuestion: positiveInteger(simuladoRaw, 'maxQuestion', 'simulado.maxQuestion'),
      minAlternatives,
      maxAlternatives,
      maxAlternative: positiveInteger(simuladoRaw, 'maxAlternative', 'simulado.maxAlternative'),
      maxExplanation: positiveInteger(simuladoRaw, 'maxExplanation', 'simulado.maxExplanation'),
    }),
    edits: Object.freeze({
      question: positiveInteger(editsRaw, 'question', 'edits.question'),
      answer: positiveInteger(editsRaw, 'answer', 'edits.answer'),
      hint: positiveInteger(editsRaw, 'hint', 'edits.hint'),
      hint2: positiveInteger(editsRaw, 'hint2', 'edits.hint2'),
    }),
    images: Object.freeze({
      media: Object.freeze(nonEmptyTextList(imagesRaw, 'media', 'images.media')),
      maxBytes: positiveInteger(imagesRaw, 'maxBytes', 'images.maxBytes'),
    }),
    http: Object.freeze({
      maxBodyBytes: positiveInteger(httpRaw, 'maxBodyBytes', 'http.maxBodyBytes'),
    }),
    boardOcr: Object.freeze({
      timeoutSeconds: positiveInteger(boardOcrRaw, 'timeoutSeconds', 'boardOcr.timeoutSeconds'),
      maxTextLength: positiveInteger(boardOcrRaw, 'maxTextLength', 'boardOcr.maxTextLength'),
    }),
    sessao: Object.freeze({
      maxBytes: positiveInteger(sessaoRaw, 'maxBytes', 'sessao.maxBytes'),
      maxTracos: positiveInteger(sessaoRaw, 'maxTracos', 'sessao.maxTracos'),
      maxPontosPorTraco: positiveInteger(sessaoRaw, 'maxPontosPorTraco', 'sessao.maxPontosPorTraco'),
      maxPontosTotal: positiveInteger(sessaoRaw, 'maxPontosTotal', 'sessao.maxPontosTotal'),
    }),
    backups: Object.freeze({
      dailyKeep: positiveInteger(backupsRaw, 'dailyKeep', 'backups.dailyKeep'),
      preMigrationKeep: positiveInteger(backupsRaw, 'preMigrationKeep', 'backups.preMigrationKeep'),
    }),
    sources: Object.freeze({
      maxAllowedDomains: positiveInteger(sourcesRaw, 'maxAllowedDomains', 'sources.maxAllowedDomains'),
      maxDomainLength: positiveInteger(sourcesRaw, 'maxDomainLength', 'sources.maxDomainLength'),
      maxBlockedHosts: positiveInteger(sourcesRaw, 'maxBlockedHosts', 'sources.maxBlockedHosts'),
      maxBlockedUrl: positiveInteger(sourcesRaw, 'maxBlockedUrl', 'sources.maxBlockedUrl'),
    }),
    workspace: Object.freeze({
      maxRootLength: positiveInteger(workspaceRaw, 'maxRootLength', 'workspace.maxRootLength'),
      maxRoots: positiveInteger(workspaceRaw, 'maxRoots', 'workspace.maxRoots'),
    }),
  });
}

/** Configuracao validada uma vez na carga do modulo. */
export const config: AppConfig = parseConfig(rawConfig as unknown);
