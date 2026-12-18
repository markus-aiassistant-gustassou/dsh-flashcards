import { promises as fs } from 'node:fs';
import { isRecord } from '../shared/state-types.ts';
import type { FileHandle } from 'node:fs/promises';
import path from 'node:path';

let temporaryCounter = 0;

/** Resultado da leitura de um JSON de estado. */
export type ReadJsonFileResult =
  | { kind: 'missing' }
  | { kind: 'corrupt' }
  | { kind: 'ok'; value: Record<string, unknown> };


function hasErrorCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

/**
 * Identidade barata do arquivo para o pulso de sincronizacao: nome do inode,
 * mtime em nanossegundos e tamanho. Ausencia vira `missing`; falha de leitura
 * vira `null` para o canal ficar indisponivel sem derrubar o pulso.
 */
export async function fileToken(file: string): Promise<string | null> {
  try {
    const info = await fs.stat(file, { bigint: true });
    return `${info.ino}:${info.mtimeNs}:${info.size}`;
  } catch (error) {
    return hasErrorCode(error, 'ENOENT') ? 'missing' : null;
  }
}

/**
 * Fecha um arquivo temporario ignorando falha de fechamento na limpeza: a
 * operacao principal ja terminou ou ja vai relancar o erro original.
 */
async function closeQuietly(handle: FileHandle): Promise<void> {
  await handle.close().catch(() => {});
}

/**
 * Remove temporario ou trava que pode simplesmente nao existir mais. Erro
 * aqui e de limpeza best effort e nunca substitui o erro principal.
 */
async function removeIfPresent(file: string): Promise<void> {
  await fs.rm(file, { force: true }).catch(() => {});
}

/**
 * Le um arquivo JSON sem confundir ausencia com conteudo quebrado.
 * As duas situacoes pedem decisoes diferentes na loja.
 *
 * @param file caminho do arquivo
 * @returns ausente, quebrado ou objeto valido
 */
export async function readJsonFile(file: string): Promise<ReadJsonFileResult> {
  let text: string;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) return { kind: 'missing' };
    throw error;
  }
  try {
    const value: unknown = JSON.parse(text);
    if (!isRecord(value)) return { kind: 'corrupt' };
    return { kind: 'ok', value };
  } catch {
    return { kind: 'corrupt' };
  }
}

/**
 * Substitui um arquivo inteiro sem expor conteudo pela metade.
 * O temporario tem nome unico por processo e por chamada, para duas
 * gravacoes simultaneas nao brigarem pelo mesmo caminho.
 *
 * @param file caminho do arquivo
 * @param text conteudo completo
 * @param options modo do arquivo
 */
export async function writeAtomic(
  file: string,
  data: string | Uint8Array,
  options: { mode?: number } = {},
): Promise<void> {
  const mode = typeof options.mode === 'number' ? options.mode : 0o600;
  const dir = path.dirname(file);
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  const temporary = file + '.' + process.pid + '.' + (temporaryCounter++) + '.tmp';
  let handle: FileHandle | undefined;
  try {
    handle = await fs.open(temporary, 'w', mode);
    if (typeof data === 'string') await handle.writeFile(data, 'utf8');
    else await handle.writeFile(data);
    await handle.sync();
  } catch (error) {
    if (handle !== undefined) await closeQuietly(handle);
    await removeIfPresent(temporary);
    throw error;
  }
  if (handle !== undefined) await closeQuietly(handle);
  try {
    await fs.rename(temporary, file);
  } catch (error) {
    await removeIfPresent(temporary);
    throw error;
  }
  await syncDirectory(dir);
}

/**
 * fsync da pasta torna o rename durvel. Em sistemas que nao permitem abrir
 * diretorio para leitura, segue sem falhar: a gravacao ja aconteceu.
 *
 * @param dir caminho da pasta
 */
async function syncDirectory(dir: string): Promise<void> {
  let handle: FileHandle | undefined;
  try {
    handle = await fs.open(dir, 'r');
    await handle.sync();
  } catch {
    // melhor esforco
  } finally {
    if (handle !== undefined) await closeQuietly(handle);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Serializa leitura e escrita do mesmo arquivo entre processos. Leitores
 * tambem entram na trava porque a recuperacao de um arquivo quebrado renomeia
 * o original.
 *
 * @param lockFile caminho do arquivo de trava
 * @param task tarefa executada sob a trava
 * @param options espera maxima e idade da trava
 * @returns resultado da tarefa
 */
export async function withLock<T>(
  lockFile: string,
  task: () => Promise<T>,
  options: { waitMs?: number; staleMs?: number } = {},
): Promise<T> {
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
      if (!hasErrorCode(error, 'EEXIST')) throw error;
      if (await isStale(lockFile, staleMs)) {
        await removeIfPresent(lockFile);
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
    await removeIfPresent(lockFile);
  }
}

async function isStale(lockFile: string, staleMs: number): Promise<boolean> {
  try {
    const stat = await fs.stat(lockFile);
    return Date.now() - stat.mtimeMs > staleMs;
  } catch {
    return false;
  }
}
