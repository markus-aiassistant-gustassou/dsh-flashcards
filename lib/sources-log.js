/**
 * Registro das tentativas de leitura barradas pela lista de fontes.
 *
 * Serve para a pessoa descobrir uma fonte boa que ficou de fora: o guard nega a
 * leitura e grava o host aqui, o painel mostra a lista e libera com um clique.
 * O log guarda so o host e o caminho, sem query e sem fragmento, para nao
 * arquivar termo de busca ou dado pessoal que veio na URL.
 */
import path from 'node:path';
import { readJsonFile, writeAtomic, withLock } from './fs-util.js';
import { normalizeHost } from './sources.js';

export const BLOCKED_NAME = 'sources-blocked.json';

/** Teto de hosts lembrados. Os mais recentes vencem. */
export const MAX_BLOCKED_HOSTS = 60;

/** Teto de uma URL registrada. */
export const MAX_BLOCKED_URL = 200;

/** @param {string} dir */
function fileOf(dir) {
  return path.join(dir, BLOCKED_NAME);
}

/**
 * Reduz a URL ao que ajuda a reconhecer a fonte: origem e caminho. Um arquivo
 * quebrado ou uma entrada que nao seja URL tambem sobrevive, truncado.
 *
 * @param {unknown} rawUrl
 * @returns {string}
 */
export function sanitizeUrl(rawUrl) {
  const text = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (text === '') return '';
  try {
    const parsed = new URL(text);
    return (parsed.origin + parsed.pathname).slice(0, MAX_BLOCKED_URL);
  } catch (error) {
    return text.slice(0, MAX_BLOCKED_URL);
  }
}

/** @param {unknown} value */
function isEntry(value) {
  return Boolean(value) && typeof value === 'object'
    && typeof value.host === 'string' && value.host.trim() !== '';
}

/**
 * Le a lista, tolerante a arquivo ausente, quebrado ou de formato antigo.
 *
 * @param {string} dir
 * @returns {Promise<Array<{ host: string, url: string, count: number, firstAt: string, lastAt: string }>>}
 */
export async function readBlocked(dir) {
  const saved = await readJsonFile(fileOf(dir));
  if (saved.kind !== 'ok') return [];
  const entries = Array.isArray(saved.value.entries) ? saved.value.entries : [];
  const out = [];
  const seen = new Set();
  for (const item of entries) {
    if (!isEntry(item)) continue;
    const host = normalizeHost(item.host);
    if (host === '' || seen.has(host)) continue;
    seen.add(host);
    out.push({
      host,
      url: typeof item.url === 'string' ? item.url.slice(0, MAX_BLOCKED_URL) : '',
      count: Number.isInteger(item.count) && item.count > 0 ? item.count : 1,
      firstAt: typeof item.firstAt === 'string' ? item.firstAt : '',
      lastAt: typeof item.lastAt === 'string' ? item.lastAt : '',
    });
  }
  return out.slice(0, MAX_BLOCKED_HOSTS);
}

/**
 * Grava uma tentativa barrada. Repetir o mesmo host soma o contador em vez de
 * criar uma linha nova, e a linha repetida vai para o topo.
 *
 * @param {string} dir
 * @param {{ host: unknown, url?: unknown }} tentativa
 * @returns {Promise<Array<{ host: string, url: string, count: number, firstAt: string, lastAt: string }>>}
 */
export async function recordBlocked(dir, tentativa) {
  const host = normalizeHost(tentativa && tentativa.host);
  if (host === '') return [];
  const url = sanitizeUrl(tentativa && tentativa.url);
  const file = fileOf(dir);
  return withLock(file + '.lock', async () => {
    const atuais = await readBlocked(dir);
    const agora = new Date().toISOString();
    const anterior = atuais.find((item) => item.host === host);
    const resto = atuais.filter((item) => item.host !== host);
    const linha = anterior
      ? { ...anterior, count: anterior.count + 1, lastAt: agora, url: url || anterior.url }
      : { host, url, count: 1, firstAt: agora, lastAt: agora };
    const lista = [linha, ...resto].slice(0, MAX_BLOCKED_HOSTS);
    await writeAtomic(file, JSON.stringify({ version: 1, entries: lista }, null, 2) + '\n', { mode: 0o600 });
    return lista;
  });
}

/**
 * Apaga a lista. E o botao "Limpar lista" do painel.
 *
 * @param {string} dir
 * @returns {Promise<[]>}
 */
export async function clearBlocked(dir) {
  await writeAtomic(fileOf(dir), JSON.stringify({ version: 1, entries: [] }, null, 2) + '\n', { mode: 0o600 });
  return [];
}
