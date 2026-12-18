import { normalizeExplicacoes, normalizeSemanas } from './anotacoes.ts';
import { normalizarCamposDeAlternativas } from './card-alternativas.ts';
import { normalizeCause } from './causas.ts';
import { dailyFromProgress, mergeDaily, normalizeDaily } from './daily.ts';
import { allCards, normalizeRecord } from './logic-agenda.ts';
import { normalizeEdits, normalizeHidden, normalizeImage } from './overrides.ts';
import {
  applyThemeTombstones,
  defaultTag,
  normalizeTag,
  normalizeTagOverrides,
  normalizeThemeDeleted,
  normalizeThemes,
  seedThemes,
  withTagOverrides,
} from './themes.ts';
import {
  asCardImage,
  asDailyMap,
  asDeletedList,
  asEditMap,
  asExplicacoesMap,
  asHiddenMap,
  asObject,
  asSemanasMap,
  asTagOverrides,
  asThemeDeletedList,
  asThemeMap,
  type Card,
  type DeletedRecord,
  type FlashcardsState,
  type ProgressRecord,
} from './state-types.ts';

/** Versao do estado que esta metade entende. */
export const STATE_VERSION = 4;

export function emptyState(): FlashcardsState {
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
 * @param {unknown} raw
 */
export function normalizeProgress(raw: unknown): Record<string, ProgressRecord> {
  const out: Record<string, ProgressRecord> = {};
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
export function normalizeCards(raw: unknown): Card[] {
  if (!Array.isArray(raw)) return [];
  const out: Card[] = [];
  for (const card of raw) {
    const value = asObject(card);
    if (!value) continue;
    if (typeof value.id !== 'string' || value.id === '') continue;
    const id = value.id;
    const pergunta = typeof value.pergunta === 'string' ? value.pergunta.trim() : '';
    if (pergunta === '') continue;
    const resposta = typeof value.resposta === 'string' ? value.resposta.trim() : '';
    if (resposta === '') continue;
    const materia = typeof value.materia === 'string' && value.materia.trim() ? value.materia.trim() : 'Geral';
    const tema = typeof value.tema === 'string' && value.tema.trim() ? value.tema.trim() : 'Sem tema';
    const campos = normalizarCamposDeAlternativas(value, pergunta, resposta, id);
    out.push({
      id,
      numero: typeof value.numero === 'string' && value.numero ? value.numero : 'Extra',
      materia,
      tema,
      tag: normalizeTag(value.tag) || defaultTag(materia, tema),
      pergunta: campos.pergunta,
      resposta,
      dica: typeof value.dica === 'string' ? value.dica.trim() : '',
      dica2: typeof value.dica2 === 'string' ? value.dica2.trim() : '',
      ...(campos.alternativas && campos.correta !== undefined
        ? { alternativas: campos.alternativas, correta: campos.correta }
        : {}),
      tipo: typeof value.tipo === 'string' && value.tipo ? value.tipo : 'outro',
      referencia: typeof value.referencia === 'string' ? value.referencia : '',
      origem: value.origem === 'chat' ? 'chat' : 'manual',
      at: typeof value.at === 'string' ? value.at : '',
      causaOriginal: normalizeCause(value.causaOriginal),
      variacaoDe: typeof value.variacaoDe === 'string' ? value.variacaoDe : '',
      imagem: asCardImage(normalizeImage(value.imagem)),
    });
  }
  return out;
}

/**
 * @param {unknown} raw
 */
export function normalizeDeleted(raw: unknown): DeletedRecord[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, string>();
  for (const item of raw) {
    const value = asObject(item);
    if (!value || typeof value.id !== 'string' || value.id === '') continue;
    const id = value.id;
    const at = typeof value.at === 'string' ? value.at : '';
    const previous = map.get(id);
    if (previous === undefined || at > previous) map.set(id, at);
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
export function normalizeState(raw: unknown): FlashcardsState {
  const value = asObject(raw);
  if (!value) return emptyState();
  const version = Number(value.version);
  const isVersion2 = Number.isFinite(version) && version >= 2;
  const progress = normalizeProgress(isVersion2 ? value.progress : value);
  const cards: Card[] = isVersion2 ? normalizeCards(value.cards) : [];
  const tags = asTagOverrides(isVersion2 ? normalizeTagOverrides(value.tags) : {});
  const themeDeleted = asThemeDeletedList(isVersion2 ? normalizeThemeDeleted(value.themeDeleted) : []);
  // Um arquivo da versao anterior nao tem o mapa de temas. A semente so vale
  // nesse primeiro retrato; depois dela o nivel gravado manda, inclusive para
  // descer de 5 para 4.
  const temMapa = Object.prototype.hasOwnProperty.call(value, 'themes');
  const temasGravados = asThemeMap(temMapa ? normalizeThemes(value.themes) : {});
  // Mapa vazio com progresso já gravado também é semeado: é o caso do arquivo
  // que passou por uma versão que não olhava os cartões de base.
  const deveSemear = !temMapa || (Object.keys(temasGravados).length === 0 && Object.keys(progress).length > 0);
  const base = deveSemear
    ? asThemeMap(seedThemes(withTagOverrides(allCards({ cards }), tags), progress))
    : temasGravados;
  // O mapa de constancia e aditivo. Quem veio da versao 2 so tem o ultimo dia
  // respondido em cada registro, e esse dia vira a primeira marca. A uniao com
  // o mapa gravado e idempotente, entao reler o arquivo nao duplica nada.
  const daily = asDailyMap(mergeDaily(asDailyMap(normalizeDaily(value.daily)), asDailyMap(dailyFromProgress(progress))));
  return {
    version: STATE_VERSION,
    progress,
    cards,
    deleted: asDeletedList(isVersion2 ? normalizeDeleted(value.deleted) : []),
    themes: asThemeMap(applyThemeTombstones(base, themeDeleted)),
    tags,
    themeDeleted,
    edits: asEditMap(isVersion2 ? normalizeEdits(value.edits) : {}),
    ocultos: asHiddenMap(isVersion2 ? normalizeHidden(value.ocultos) : {}),
    daily,
    explicacoes: asExplicacoesMap(isVersion2 ? normalizeExplicacoes(value.explicacoes) : {}),
    semanas: asSemanasMap(isVersion2 ? normalizeSemanas(value.semanas) : {}),
    last: null,
  };
}
