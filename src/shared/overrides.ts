/**
 * Camadas por cima do cartao, sem tocar no progresso:
 *
 * - `edits`: texto novo para um cartao de base ou proprio. O cartao original
 *   continua no codigo ou no estado, e a edicao vence na hora de listar.
 * - `ocultos`: arquivar e restaurar. O booleano com carimbo deixa a fusao
 *   escolher o estado mais novo, entao um aparelho nao desfaz o outro.
 *
 * Os dois mapas sao aditivos no estado e entram na chave de conteudo.
 */
import { config } from './config.ts';

const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const IMAGE_ID = /^[a-f0-9]{64}$/;

const LIMITES = Object.freeze({
  pergunta: config.edits.question,
  resposta: config.edits.answer,
  dica: config.edits.hint,
  dica2: config.edits.hint2,
});

/** Metadados de uma imagem guardada no disco do plugin. */
export interface ImageMeta {
  id: string;
  mediaType: string;
  width: number;
  height: number;
  alt: string;
}

/** Edicao de texto de um cartao. */
export interface CardEdit {
  pergunta: string;
  resposta: string;
  dica: string;
  dica2: string;
  imagem: ImageMeta | null;
  at: string;
}

/** Mapa de edicoes por id de cartao. */
export type EditMap = Record<string, CardEdit>;

/** Estado de arquivamento de um cartao. */
export interface HiddenEntry {
  at: string;
  oculto: boolean;
}

/** Mapa de arquivamento por id de cartao. */
export type HiddenMap = Record<string, HiddenEntry>;

/** @param value @returns objeto simples ou nulo */
function asObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** @param value @param max @returns texto limpo, cortado no limite */
function texto(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const clean = value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return clean.length > max ? clean.slice(0, max) : clean;
}

/** @param value @returns carimbo textual ou vazio */
function carimbo(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * Metadados da imagem. O conteudo mora no disco do plugin; o estado guarda
 * so o sha256, o tipo e as dimensoes.
 *
 * @param raw
 * @returns metadados validos ou nulo
 */
export function normalizeImage(raw: unknown): ImageMeta | null {
  const value = asObject(raw);
  if (!value) return null;
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  if (!IMAGE_ID.test(id)) return null;
  const mediaType = typeof value.mediaType === 'string' && config.images.media.includes(value.mediaType)
    ? value.mediaType
    : '';
  if (mediaType === '') return null;
  const width = Number(value.width);
  const height = Number(value.height);
  return {
    id,
    mediaType,
    width: Number.isFinite(width) && width > 0 ? Math.floor(width) : 0,
    height: Number.isFinite(height) && height > 0 ? Math.floor(height) : 0,
    alt: typeof value.alt === 'string' ? value.alt.trim().slice(0, 200) : '',
  };
}

/**
 * @param raw
 * @returns edicao valida ou nulo
 */
export function normalizeEdit(raw: unknown): CardEdit | null {
  const value = asObject(raw);
  if (!value) return null;
  const pergunta = texto(value.pergunta, LIMITES.pergunta);
  const resposta = texto(value.resposta, LIMITES.resposta);
  if (pergunta === '' || resposta === '') return null;
  return {
    pergunta,
    resposta,
    dica: texto(value.dica, LIMITES.dica),
    dica2: texto(value.dica2, LIMITES.dica2),
    imagem: normalizeImage(value.imagem),
    at: carimbo(value.at),
  };
}

/**
 * @param raw
 * @returns mapa de edicoes normalizado
 */
export function normalizeEdits(raw: unknown): EditMap {
  const out: EditMap = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const id of Object.keys(source)) {
    if (id === '' || DANGEROUS.has(id)) continue;
    const edit = normalizeEdit(source[id]);
    if (edit) out[id] = edit;
  }
  return out;
}

/** @param edit @returns chave de desempate ordenada */
function chaveOrdenada(edit: CardEdit): string {
  return [edit.pergunta, edit.resposta, edit.dica, edit.dica2, edit.imagem ? edit.imagem.id : ''].join('\u0001');
}

/**
 * Fusao par a par: vence o carimbo mais novo. No empate, o texto maior na
 * ordem lexicografica, para os dois aparelhos escolherem o mesmo vencedor.
 *
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeEdits(local: unknown, remote: unknown): EditMap {
  const a = normalizeEdits(local);
  const b = normalizeEdits(remote);
  const out: EditMap = { ...a };
  for (const id of Object.keys(b)) {
    const right = b[id];
    if (!right) continue;
    const left = out[id];
    if (!left) {
      out[id] = right;
      continue;
    }
    if (left.at !== right.at) {
      out[id] = left.at > right.at ? left : right;
      continue;
    }
    out[id] = chaveOrdenada(left) >= chaveOrdenada(right) ? left : right;
  }
  return out;
}

/**
 * Aplica as edicoes por cima dos cartoes. Cartao sem edicao volta igual, e
 * cartao cujo id sumiu do mapa volta ao original.
 *
 * @param cards
 * @param edits
 * @returns lista de cartoes com as edicoes aplicadas
 */
export function applyEdits(cards: unknown, edits: unknown): unknown[] {
  const list: unknown[] = Array.isArray(cards) ? cards : [];
  const map = normalizeEdits(edits);
  if (Object.keys(map).length === 0) return list;
  return list.map((card) => {
    if (!card || typeof card !== 'object') return card;
    const record = card as Record<string, unknown>;
    if (typeof record.id !== 'string') return card;
    const edit = map[record.id];
    if (!edit) return card;
    return {
      ...record,
      pergunta: edit.pergunta,
      resposta: edit.resposta,
      dica: edit.dica,
      dica2: edit.dica2,
      imagem: edit.imagem,
      editadoEm: edit.at,
    };
  });
}

/**
 * @param raw
 * @returns mapa de arquivamento normalizado
 */
export function normalizeHidden(raw: unknown): HiddenMap {
  const out: HiddenMap = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const id of Object.keys(source)) {
    if (id === '' || DANGEROUS.has(id)) continue;
    const value = asObject(source[id]);
    if (!value) continue;
    out[id] = {
      at: carimbo(value.at),
      oculto: value.oculto === true,
    };
  }
  return out;
}

/**
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeHidden(local: unknown, remote: unknown): HiddenMap {
  const a = normalizeHidden(local);
  const b = normalizeHidden(remote);
  const out: HiddenMap = { ...a };
  for (const id of Object.keys(b)) {
    const right = b[id];
    if (!right) continue;
    const left = out[id];
    if (!left) {
      out[id] = right;
      continue;
    }
    if (left.at !== right.at) {
      out[id] = left.at > right.at ? left : right;
      continue;
    }
    out[id] = left.oculto === right.oculto ? left : (left.oculto ? left : right);
  }
  return out;
}

/**
 * @param hidden
 * @param cardId
 * @returns verdadeiro quando o cartao esta arquivado
 */
export function isHidden(hidden: unknown, cardId: string): boolean {
  const map: Record<string, unknown> = hidden && typeof hidden === 'object'
    ? hidden as Record<string, unknown>
    : {};
  const entry = map[cardId];
  return !!entry && typeof entry === 'object' && (entry as { oculto?: unknown }).oculto === true;
}

/**
 * Devolve um mapa novo com o cartao arquivado ou restaurado.
 *
 * @param hidden
 * @param cardId
 * @param oculto
 * @param at
 * @returns mapa atualizado
 */
export function setHidden(
  hidden: unknown,
  cardId: unknown,
  oculto: unknown,
  at: unknown,
): HiddenMap {
  if (typeof cardId !== 'string' || cardId === '') throw new Error('informe o cartao');
  const map: HiddenMap = { ...normalizeHidden(hidden) };
  map[cardId] = { at: carimbo(at), oculto: oculto === true };
  return map;
}

/**
 * Quantos cartoes estao arquivados agora.
 *
 * @param hidden
 * @returns total de arquivados
 */
export function hiddenCount(hidden: unknown): number {
  const map = normalizeHidden(hidden);
  return Object.values(map).filter((entry) => entry.oculto).length;
}
