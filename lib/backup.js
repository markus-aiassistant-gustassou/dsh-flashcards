import { promises as fs } from 'node:fs';
import path from 'node:path';
import { writeAtomic } from './fs-util.js';

/**
 * Copias de seguranca do estado, guardadas ao lado do arquivo principal.
 *
 * Sao duas familias, com propositos diferentes:
 *
 * - `diario-AAAA-MM-DD.json`: um retrato por dia, criado na primeira gravacao
 *   do dia. Cobre o caso de uma atualizacao ou de uma resposta errada estragar
 *   o estado no meio da semana.
 * - `pre-migracao-<carimbo>.json`: o texto exato do arquivo antes de ele ser
 *   reescrito num formato novo. E a rede de protecao contra uma migracao que
 *   quebre o formato.
 *
 * Toda falha aqui e best effort: quem chama decide se pode engolir o erro, e a
 * loja engole, porque perder um backup e ruim, mas perder a gravacao e pior.
 */

export const BACKUPS_DIR = 'backups';
export const DAILY_KEEP = 7;
export const PRE_MIGRATION_KEEP = 3;
export const DAILY_PREFIX = 'diario-';
export const PRE_MIGRATION_PREFIX = 'pre-migracao-';
export const SAFETY_PREFIX = 'pre-restauracao-';

const DIA = /^\d{4}-\d{2}-\d{2}$/;

function folder(dir) {
  return path.join(dir, BACKUPS_DIR);
}

function nomeDiario(date) {
  return DAILY_PREFIX + date + '.json';
}

function carimbo(at) {
  const texto = typeof at === 'string' && at.trim() !== '' ? at.trim() : new Date().toISOString();
  return texto.replace(/[:.]/g, '-');
}

async function existe(file) {
  try {
    await fs.access(file);
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Mantem apenas os `keep` arquivos mais recentes daquela familia. Os nomes ja
 * sao ordenaveis por data, entao a poda e por nome.
 */
async function prune(dir, prefix, keep) {
  const pasta = folder(dir);
  const nomes = (await fs.readdir(pasta).catch(() => []))
    .filter((name) => name.startsWith(prefix) && name.endsWith('.json'))
    .sort();
  while (nomes.length > keep) {
    await fs.rm(path.join(pasta, nomes.shift()), { force: true }).catch(() => {});
  }
}

/**
 * Grava o retrato do dia se ele ainda nao existir. Devolve o caminho gravado
 * ou null quando o dia ja tinha retrato.
 *
 * @param {string} dir
 * @param {string} text
 * @param {string} date data no formato AAAA-MM-DD
 * @param {{ keep?: number }} [options]
 */
export async function saveDaily(dir, text, date, options = {}) {
  if (typeof date !== 'string' || !DIA.test(date)) return null;
  const file = path.join(folder(dir), nomeDiario(date));
  if (await existe(file)) return null;
  await writeAtomic(file, text, { mode: 0o600 });
  await prune(dir, DAILY_PREFIX, Number.isInteger(options.keep) && options.keep > 0 ? options.keep : DAILY_KEEP);
  return file;
}

/**
 * Guarda o texto exato do arquivo anterior a uma migracao. Sempre grava um
 * arquivo novo, com carimbo, porque duas migracoes no mesmo dia precisam das
 * duas copias.
 *
 * @param {string} dir
 * @param {string} text
 * @param {string} at carimbo ISO do momento
 * @param {{ keep?: number }} [options]
 */
export async function savePreMigration(dir, text, at, options = {}) {
  const file = path.join(folder(dir), PRE_MIGRATION_PREFIX + carimbo(at) + '.json');
  await writeAtomic(file, text, { mode: 0o600 });
  await prune(dir, PRE_MIGRATION_PREFIX, Number.isInteger(options.keep) && options.keep > 0 ? options.keep : PRE_MIGRATION_KEEP);
  return file;
}

/** Aceita só nomes das três famílias, sem caminho. */
export function validBackupName(name) {
  if (typeof name !== 'string' || name === '' || name.length > 120) return false;
  if (name.includes('/') || name.includes('\\') || name.includes('..')) return false;
  if (!name.endsWith('.json')) return false;
  return name.startsWith(DAILY_PREFIX)
    || name.startsWith(PRE_MIGRATION_PREFIX)
    || name.startsWith(SAFETY_PREFIX);
}

/**
 * Le um backup pelo nome, sem aceitar caminho. O conteudo so vira estado
 * depois de quem chama validar o JSON.
 *
 * @param {string} dir
 * @param {string} name
 */
export async function readBackup(dir, name) {
  if (!validBackupName(name)) throw new Error('nome de backup invalido');
  const file = path.join(folder(dir), name);
  const text = await fs.readFile(file, 'utf8');
  return { file, name, text };
}

/**
 * Guarda o estado atual antes de uma restauracao, para desfazer o desfazer.
 *
 * @param {string} dir
 * @param {string} text
 * @param {string} at
 * @param {{ keep?: number }} [options]
 */
export async function saveSafetyCopy(dir, text, at, options = {}) {
  const file = path.join(folder(dir), SAFETY_PREFIX + carimbo(at) + '.json');
  await writeAtomic(file, text, { mode: 0o600 });
  await prune(dir, SAFETY_PREFIX, Number.isInteger(options.keep) && options.keep > 0 ? options.keep : PRE_MIGRATION_KEEP);
  return file;
}

/**
 * Lista o que existe, mais novo primeiro. Serve ao teste e a quem quiser
 * inspecionar as copias sem abrir o painel.
 *
 * @param {string} dir
 */
export async function listBackups(dir) {
  const pasta = folder(dir);
  const nomes = (await fs.readdir(pasta).catch(() => [])).sort().reverse();
  return {
    dir: pasta,
    daily: nomes.filter((name) => name.startsWith(DAILY_PREFIX) && name.endsWith('.json')),
    preMigration: nomes.filter((name) => name.startsWith(PRE_MIGRATION_PREFIX) && name.endsWith('.json')),
    safety: nomes.filter((name) => name.startsWith(SAFETY_PREFIX) && name.endsWith('.json')),
  };
}
