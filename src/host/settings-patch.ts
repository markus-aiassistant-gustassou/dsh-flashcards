import { config } from '../shared/config.ts';
import { isValidTimeZone } from '../shared/logic.ts';
import { parseAllowedDomains } from '../shared/sources.ts';
import { checkWorkspaceRoots, parseWorkspaceRoots } from './workspace.ts';

/** Erro de campo invalido em um ajuste em lote, distinguido pela rota. */
export class SettingsValidationError extends Error {}

/** Campos que um ajuste atomico pode atualizar de uma vez. */
export interface SettingsUpdate {
  submitFromChats?: boolean;
  timeZone?: string;
  dailyLimit?: number;
  sourcesEnabled?: boolean;
  allowedDomains?: string[];
  allowSourceRequests?: boolean;
  examName?: string;
  examDate?: string;
  workspaceRoots?: string[];
}

/** Lote já validado que será levado ao persist. */
export interface SettingsPatch {
  submitFromChats?: boolean;
  timeZone?: string;
  dailyLimit?: number;
  sourcesEnabled?: boolean;
  allowedDomains?: string[];
  allowSourceRequests?: boolean;
  examName?: string;
  examDate?: string;
  workspaceRoots?: string[];
}

/** Data de prova: vazio ou uma data real no formato AAAA-MM-DD. */
export function isValidExamDate(value: unknown): boolean {
  if (value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split('-').map(Number);
  const [ano, mes, dia] = parts;
  if (ano === undefined || mes === undefined || dia === undefined) return false;
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}

/** @param value */
export function isValidDailyLimit(value: unknown): boolean {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= config.daily.maxLimit;
}

/**
 * Valida e normaliza todos os campos de um lote antes de qualquer I/O.
 * Um campo invalido derruba o lote inteiro sem tocar no disco.
 */
export function normalizeSettingsUpdate(
  patch: SettingsUpdate,
  options: { checkExists?: boolean } = {},
): SettingsPatch {
  const clean: SettingsPatch = {};
  if (patch.submitFromChats !== undefined) {
    if (typeof patch.submitFromChats !== 'boolean') {
      throw new SettingsValidationError('submitFromChats precisa ser verdadeiro ou falso');
    }
    clean.submitFromChats = patch.submitFromChats;
  }
  if (patch.timeZone !== undefined) {
    if (typeof patch.timeZone !== 'string' || !isValidTimeZone(patch.timeZone)) {
      throw new SettingsValidationError('timeZone invalido');
    }
    clean.timeZone = patch.timeZone;
  }
  if (patch.dailyLimit !== undefined) {
    if (!isValidDailyLimit(patch.dailyLimit)) {
      throw new SettingsValidationError('dailyLimit precisa ser um inteiro de 1 a ' + config.daily.maxLimit);
    }
    clean.dailyLimit = Number(patch.dailyLimit);
  }
  if (patch.sourcesEnabled !== undefined) {
    if (typeof patch.sourcesEnabled !== 'boolean') {
      throw new SettingsValidationError('sourcesEnabled precisa ser verdadeiro ou falso');
    }
    clean.sourcesEnabled = patch.sourcesEnabled;
  }
  if (patch.allowSourceRequests !== undefined) {
    if (typeof patch.allowSourceRequests !== 'boolean') {
      throw new SettingsValidationError('allowSourceRequests precisa ser verdadeiro ou falso');
    }
    clean.allowSourceRequests = patch.allowSourceRequests;
  }
  if (patch.allowedDomains !== undefined) {
    const parsed = parseAllowedDomains(patch.allowedDomains);
    if (!parsed.ok) throw new SettingsValidationError(parsed.motivo);
    clean.allowedDomains = parsed.domains;
  }
  if (patch.workspaceRoots !== undefined) {
    const pastas = parseWorkspaceRoots(patch.workspaceRoots);
    if (!pastas.ok) throw new SettingsValidationError(pastas.motivo);
    if (options.checkExists !== false) {
      const problema = checkWorkspaceRoots(pastas.roots);
      if (problema) throw new SettingsValidationError(problema);
    }
    clean.workspaceRoots = pastas.roots;
  }
  if (patch.examName !== undefined) {
    if (typeof patch.examName !== 'string') throw new SettingsValidationError('examName precisa ser texto');
    const nome = patch.examName.trim();
    if (nome.length > 80) throw new SettingsValidationError('examName precisa ter até 80 caracteres');
    if (/[\r\n]/.test(nome)) throw new SettingsValidationError('examName nao pode ter quebra de linha');
    clean.examName = nome;
  }
  if (patch.examDate !== undefined) {
    if (typeof patch.examDate !== 'string') throw new SettingsValidationError('examDate precisa ser texto');
    const dia = patch.examDate.trim();
    if (!isValidExamDate(dia)) {
      throw new SettingsValidationError('examDate precisa ser vazio ou uma data AAAA-MM-DD válida');
    }
    clean.examDate = dia;
  }
  return clean;
}
