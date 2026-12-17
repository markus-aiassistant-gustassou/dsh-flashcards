import os from 'node:os';
import path from 'node:path';

export const APP_DIR = 'dsh-flashcards';
export const LEGACY_APP_DIR = 'revisor-de-erros';
export const FILE_NAME = 'state.json';
export const BACKUP_NAME = 'state.bak.json';

function homeDir(): string {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
}

/**
 * Onde o progresso mora no disco. Fica fora do repositorio, para o git nao
 * versionar dado pessoal de estudo.
 *
 * @returns caminho da pasta de dados
 */
export function dataDir(): string {
  const override = process.env.DSH_FLASHCARDS_DIR || process.env.REVISOR_DE_ERROS_DIR;
  if (typeof override === 'string' && override.trim() !== '') return override;
  return path.join(homeDir(), 'storages', APP_DIR);
}

/**
 * Pasta da versao anterior, de onde o progresso e copiado na primeira
 * abertura. A pasta antiga nao e apagada.
 *
 * @returns caminho da pasta antiga
 */
export function legacyDataDir(): string {
  return path.join(homeDir(), 'storages', LEGACY_APP_DIR);
}

/** @returns caminho do arquivo de estado da versao anterior */
export function legacyStateFile(): string {
  return path.join(legacyDataDir(), FILE_NAME);
}
