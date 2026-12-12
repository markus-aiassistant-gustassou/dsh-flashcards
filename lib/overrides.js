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

import { IMAGE_MEDIA } from './images.js';

const DANGEROUS = new Set(['__proto__', 'constructor', 'prototype']);
const IMAGE_ID = /^[a-f0-9]{64}$/;

const LIMITES = Object.freeze({
  pergunta: 2000,
  resposta: 4000,
  dica: 400,
  dica2: 400,
});

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function texto(value, max) {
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

function carimbo(value) {
  return typeof value === 'string' ? value : '';
}

/**
 * Metadados da imagem. O conteudo mora no disco do plugin; o estado guarda
 * so o sha256, o tipo e as dimensoes.
 *
 * @param {unknown} raw
 * @returns {{ id: string, mediaType: string, width: number, height: number, alt: string } | null}
 */
export function normalizeImage(raw) {
  const value = asObject(raw);
  if (!value) return null;
  const id = typeof value.id === 'string' ? value.id.trim() : '';
  if (!IMAGE_ID.test(id)) return null;
  const mediaType = typeof value.mediaType === 'string' && IMAGE_MEDIA.includes(value.mediaType) ? value.mediaType : '';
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
 * @param {unknown} raw
 * @returns {{ pergunta: string, resposta: string, dica: string, dica2: string, at: string } | null}
 */
export function normalizeEdit(raw) {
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
 * @param {unknown} raw
 * @returns {Record<string, { pergunta: string, resposta: string, dica: string, dica2: string, at: string }>}
 */
export function normalizeEdits(raw) {
  const out = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const id of Object.keys(source)) {
    if (id === '' || DANGEROUS.has(id)) continue;
    const edit = normalizeEdit(source[id]);
    if (edit) out[id] = edit;
  }
  return out;
}

function chaveOrdenada(edit) {
  return [edit.pergunta, edit.resposta, edit.dica, edit.dica2, edit.imagem ? edit.imagem.id : ''].join('\u0001');
}

/**
 * Fusao par a par: vence o carimbo mais novo. No empate, o texto maior na
 * ordem lexicografica, para os dois aparelhos escolherem o mesmo vencedor.
 *
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeEdits(local, remote) {
  const a = normalizeEdits(local);
  const b = normalizeEdits(remote);
  const out = { ...a };
  for (const id of Object.keys(b)) {
    const left = out[id];
    if (!left) {
      out[id] = b[id];
      continue;
    }
    if (left.at !== b[id].at) {
      out[id] = left.at > b[id].at ? left : b[id];
      continue;
    }
    out[id] = chaveOrdenada(left) >= chaveOrdenada(b[id]) ? left : b[id];
  }
  return out;
}

/**
 * Aplica as edicoes por cima dos cartoes. Cartao sem edicao volta igual, e
 * cartao cujo id sumiu do mapa volta ao original.
 *
 * @param {unknown} cards
 * @param {unknown} edits
 */
export function applyEdits(cards, edits) {
  const list = Array.isArray(cards) ? cards : [];
  const map = normalizeEdits(edits);
  if (Object.keys(map).length === 0) return list;
  return list.map((card) => {
    if (!card || typeof card.id !== 'string') return card;
    const edit = map[card.id];
    if (!edit) return card;
    return {
      ...card,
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
 * @param {unknown} raw
 * @returns {Record<string, { at: string, oculto: boolean }>}
 */
export function normalizeHidden(raw) {
  const out = {};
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
 * @param {unknown} local
 * @param {unknown} remote
 */
export function mergeHidden(local, remote) {
  const a = normalizeHidden(local);
  const b = normalizeHidden(remote);
  const out = { ...a };
  for (const id of Object.keys(b)) {
    const left = out[id];
    if (!left) {
      out[id] = b[id];
      continue;
    }
    if (left.at !== b[id].at) {
      out[id] = left.at > b[id].at ? left : b[id];
      continue;
    }
    out[id] = left.oculto === b[id].oculto ? left : (left.oculto ? left : b[id]);
  }
  return out;
}

/**
 * @param {unknown} hidden
 * @param {string} cardId
 */
export function isHidden(hidden, cardId) {
  const map = hidden && typeof hidden === 'object' ? hidden : {};
  const entry = map[cardId];
  return !!entry && typeof entry === 'object' && entry.oculto === true;
}

/**
 * Devolve um mapa novo com o cartao arquivado ou restaurado.
 *
 * @param {unknown} hidden
 * @param {string} cardId
 * @param {boolean} oculto
 * @param {string} at
 */
export function setHidden(hidden, cardId, oculto, at) {
  if (typeof cardId !== 'string' || cardId === '') throw new Error('informe o cartao');
  const map = { ...normalizeHidden(hidden) };
  map[cardId] = { at: carimbo(at), oculto: oculto === true };
  return map;
}

/** Quantos cartoes estao arquivados agora. */
export function hiddenCount(hidden) {
  const map = normalizeHidden(hidden);
  return Object.keys(map).filter((id) => map[id].oculto).length;
}
