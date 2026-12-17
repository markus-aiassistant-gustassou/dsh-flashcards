import { CAUSAS, toCausas } from '../../shared/causas.ts';
import { DAILY_LIMIT_DEFAULT, DAILY_LIMIT_MAX } from '../../shared/logic.ts';
import { causaTexto, type Translator } from '../i18n.ts';

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'c' + crypto.randomUUID();
  }
  return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function nextNumero(cards: readonly { numero?: unknown }[] | null | undefined, prefix: string): string {
  const pattern = new RegExp('^' + prefix + ' (\\d+)$');
  let max = 0;
  for (const card of cards || []) {
    if (!card || typeof card.numero !== 'string') continue;
    const match = pattern.exec(card.numero);
    if (match && match[1] !== undefined) max = Math.max(max, Number(match[1]));
  }
  return prefix + ' ' + (max + 1);
}

export function plural(quantidade: number, singular: string, pluralForm: string): string {
  return quantidade + ' ' + (quantidade === 1 ? singular : pluralForm);
}

/** Diferenca em dias entre duas datas AAAA-MM-DD, sem depender do fuso. */
export function diasEntre(deISO: unknown, ateISO: unknown): number | null {
  const data = (iso: unknown): number | null => {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const parts = iso.split('-').map(Number);
    const ano = parts[0];
    const mes = parts[1];
    const dia = parts[2];
    if (ano === undefined || mes === undefined || dia === undefined) return null;
    const valor = Date.UTC(ano, mes - 1, dia);
    const conferido = new Date(valor);
    if (conferido.getUTCFullYear() !== ano || conferido.getUTCMonth() !== mes - 1
      || conferido.getUTCDate() !== dia) return null;
    return valor;
  };
  const a = data(deISO);
  const b = data(ateISO);
  if (a === null || b === null) return null;
  return Math.round((b - a) / 86400000);
}

export function fmtDate(iso: unknown, today?: unknown): string {
  if (!iso) return '';
  const parts = String(iso).split('-');
  if (parts.length !== 3) return String(iso);
  const short = parts[2] + '/' + parts[1];
  const year = String(today || '').slice(0, 4);
  return year && parts[0] !== year ? short + '/' + parts[0] : short;
}

export function formatarSegundos(total: unknown): string {
  const segundos = Math.max(0, Math.round(Number(total) || 0));
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return minutos + ':' + String(resto).padStart(2, '0');
}

/** Busca: sem acento, minuscula e com espaco simples; nao trunca como a chave do tema. */
export function normalizaBusca(value: unknown): string {
  return String(value === undefined || value === null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function toLimit(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return DAILY_LIMIT_DEFAULT;
  return n;
}

/** Lista traduzida dos motivos registrados, na ordem canonica. */
export function listaCausas(causas: unknown, t: Translator): string {
  const value = toCausas(causas);
  const partes: string[] = [];
  for (const key of CAUSAS) {
    if (value[key] === 0) continue;
    partes.push(value[key] + ' ' + causaTexto(t, key, value[key] === 1 ? 'short' : 'plural'));
  }
  return partes.join(' · ');
}
