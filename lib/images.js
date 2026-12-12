import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { mediaTypeOf } from './assets.js';

/** Formatos aceitos. O tipo vem dos primeiros bytes, nunca do nome do arquivo. */
export const IMAGE_MEDIA = Object.freeze(['image/png', 'image/jpeg', 'image/webp']);
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const EXT = Object.freeze({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' });
const ID = /^[a-f0-9]{64}$/;

/** @param {Buffer} bytes */
export function sniffImage(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 12) return '';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return '';
}

/**
 * Grava uma imagem enviada em base64 no diretorio do plugin. O nome e o
 * sha256 do conteudo, entao o mesmo arquivo nao e gravado duas vezes.
 *
 * @param {string} imagesDir
 * @param {unknown} dataBase64
 */
export async function saveImage(imagesDir, dataBase64) {
  if (typeof dataBase64 !== 'string' || dataBase64.trim() === '') {
    throw new Error('falta a imagem');
  }
  const raw = dataBase64.trim().replace(/^data:[^;,]+;base64,/, '');
  if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) throw new Error('a imagem nao esta em base64');
  const bytes = Buffer.from(raw.replace(/\s+/g, ''), 'base64');
  if (bytes.length === 0) throw new Error('a imagem esta vazia');
  if (bytes.length > MAX_IMAGE_BYTES) {
    throw new Error('a imagem passa de ' + Math.round(MAX_IMAGE_BYTES / 1024 / 1024) + ' MB');
  }
  const mediaType = sniffImage(bytes);
  if (mediaType === '') throw new Error('a imagem precisa ser PNG, JPEG ou WebP');
  const id = createHash('sha256').update(bytes).digest('hex');
  const file = path.join(imagesDir, id + '.' + EXT[mediaType]);
  await fs.mkdir(imagesDir, { recursive: true, mode: 0o700 });
  let existe = true;
  try {
    await fs.access(file);
  } catch (error) {
    existe = false;
  }
  if (!existe) await fs.writeFile(file, bytes, { mode: 0o600 });
  return { id, mediaType, bytes: bytes.length };
}

/**
 * Acha a imagem pelo id, tentando as extensoes conhecidas.
 *
 * @param {string} imagesDir
 * @param {string} id
 */
export async function findImage(imagesDir, id) {
  if (!ID.test(String(id))) return null;
  for (const ext of ['png', 'jpg', 'webp']) {
    const file = path.join(imagesDir, id + '.' + ext);
    try {
      await fs.access(file);
      return { file, type: mediaTypeOf(file) };
    } catch (error) {
      // tenta a proxima extensao
    }
  }
  return null;
}

/**
 * Lista o que existe no disco e o que os cartoes usam. Serve ao comando
 * `imagens`, que so informa; nada e apagado sem pedido.
 *
 * @param {string} imagesDir
 * @param {Array<{ id?: unknown }>} cards
 */
export async function imageInventory(imagesDir, cards) {
  const usados = new Map();
  for (const card of Array.isArray(cards) ? cards : []) {
    const imagem = card && card.imagem && typeof card.imagem === 'object' ? card.imagem : null;
    if (!imagem || typeof imagem.id !== 'string' || !ID.test(imagem.id)) continue;
    usados.set(imagem.id, (usados.get(imagem.id) || 0) + 1);
  }
  let nomes = [];
  try {
    nomes = await fs.readdir(imagesDir);
  } catch (error) {
    nomes = [];
  }
  const arquivos = [];
  for (const nome of nomes) {
    const id = nome.split('.')[0];
    if (!ID.test(id)) continue;
    let bytes = 0;
    try {
      const stat = await fs.stat(path.join(imagesDir, nome));
      bytes = stat.size;
    } catch (error) {
      continue;
    }
    arquivos.push({ id, file: nome, bytes, usados: usados.get(id) || 0 });
  }
  const orfaos = arquivos.filter((item) => item.usados === 0);
  return {
    diretorio: imagesDir,
    arquivos,
    totalBytes: arquivos.reduce((soma, item) => soma + item.bytes, 0),
    orfaos: orfaos.length,
  };
}
