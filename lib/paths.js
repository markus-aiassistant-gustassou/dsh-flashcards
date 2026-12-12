import os from 'node:os';
import path from 'node:path';

export const APP_DIR = 'dsh-flashcards';
export const LEGACY_APP_DIR = 'revisor-de-erros';
export const FILE_NAME = 'state.json';
export const BACKUP_NAME = 'state.bak.json';

function homeDir() {
  return process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
}

/**
 * Onde o progresso mora no disco. Fica fora do repositorio, para o git nao
 * versionar dado pessoal de estudo.
 *
 * @returns {string}
 */
export function dataDir() {
  const override = process.env.DSH_FLASHCARDS_DIR || process.env.REVISOR_DE_ERROS_DIR;
  if (typeof override === 'string' && override.trim() !== '') return override;
  return path.join(homeDir(), 'storages', APP_DIR);
}

/**
 * Pasta da versao anterior, de onde o progresso e copiado na primeira
 * abertura. A pasta antiga nao e apagada.
 *
 * @returns {string}
 */
export function legacyDataDir() {
  return path.join(homeDir(), 'storages', LEGACY_APP_DIR);
}

/** @returns {string} */
export function legacyStateFile() {
  return path.join(legacyDataDir(), FILE_NAME);
}
