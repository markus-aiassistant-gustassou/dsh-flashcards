import { promises as fs } from 'node:fs';
import path from 'node:path';

let temporaryCounter = 0;

/**
 * Le um arquivo JSON sem confundir ausencia com conteudo quebrado.
 * As duas situacoes pedem decisoes diferentes na loja.
 *
 * @param {string} file
 * @returns {Promise<{ kind: 'missing' } | { kind: 'corrupt' } | { kind: 'ok', value: object }>}
 */
export async function readJsonFile(file) {
  let text;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') return { kind: 'missing' };
    throw error;
  }
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { kind: 'corrupt' };
    return { kind: 'ok', value };
  } catch (error) {
    return { kind: 'corrupt' };
  }
}

/**
 * Substitui um arquivo inteiro sem expor conteudo pela metade.
 * O temporario tem nome unico por processo e por chamada, para duas
 * gravacoes simultaneas nao brigarem pelo mesmo caminho.
 *
 * @param {string} file
 * @param {string} text
 * @param {{ mode?: number }} [options]
 */
export async function writeAtomic(file, text, options = {}) {
  const mode = typeof options.mode === 'number' ? options.mode : 0o600;
  const dir = path.dirname(file);
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  const temporary = file + '.' + process.pid + '.' + (temporaryCounter++) + '.tmp';
  let handle;
  try {
    handle = await fs.open(temporary, 'w', mode);
    await handle.writeFile(text, 'utf8');
    await handle.sync();
  } catch (error) {
    if (handle) await handle.close().catch(() => {});
    await fs.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
  await handle.close().catch(() => {});
  try {
    await fs.rename(temporary, file);
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
  await syncDirectory(dir);
}

/**
 * fsync da pasta torna o rename durvel. Em sistemas que nao permitem abrir
 * diretorio para leitura, segue sem falhar: a gravacao ja aconteceu.
 *
 * @param {string} dir
 */
async function syncDirectory(dir) {
  let handle;
  try {
    handle = await fs.open(dir, 'r');
    await handle.sync();
  } catch (error) {
    // melhor esforco
  } finally {
    if (handle) await handle.close().catch(() => {});
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Serializa leitura e escrita do mesmo arquivo entre processos. Leitores
 * tambem entram na trava porque a recuperacao de um arquivo quebrado renomeia
 * o original.
 *
 * @template T
 * @param {string} lockFile
 * @param {() => Promise<T>} task
 * @param {{ waitMs?: number, staleMs?: number }} [options]
 * @returns {Promise<T>}
 */
export async function withLock(lockFile, task, options = {}) {
  const waitMs = options.waitMs ?? 2000;
  const staleMs = options.staleMs ?? 10000;
  await fs.mkdir(path.dirname(lockFile), { recursive: true, mode: 0o700 });
  const started = Date.now();
  let acquired = false;
  while (!acquired) {
    try {
      const handle = await fs.open(lockFile, 'wx', 0o600);
      await handle.writeFile(String(process.pid), 'utf8');
      await handle.close();
      acquired = true;
    } catch (error) {
      if (!error || error.code !== 'EEXIST') throw error;
      if (await isStale(lockFile, staleMs)) {
        await fs.rm(lockFile, { force: true }).catch(() => {});
        continue;
      }
      if (Date.now() - started > waitMs) {
        throw new Error('outra gravacao esta em andamento');
      }
      await sleep(15 + Math.floor(Math.random() * 25));
    }
  }
  try {
    return await task();
  } finally {
    await fs.rm(lockFile, { force: true }).catch(() => {});
  }
}

async function isStale(lockFile, staleMs) {
  try {
    const stat = await fs.stat(lockFile);
    return Date.now() - stat.mtimeMs > staleMs;
  } catch (error) {
    return false;
  }
}
