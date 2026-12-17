/**
 * Motivo do erro. Fica em modulo proprio porque a agenda, os temas e o
 * cadastro usam a mesma lista, e um deles nao pode importar o outro.
 */

/** Motivos aceitos pelo painel e pelas ferramentas. Vazio significa "sem marcar". */
export const CAUSAS = ['conceito', 'conta', 'leitura'] as const;

/** Motivo aceito para um erro. */
export type Causa = (typeof CAUSAS)[number];

/** Contadores de motivos por cartao. */
export interface Causas {
  conceito: number;
  conta: number;
  leitura: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toCount(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Contadores zerados, sempre na mesma ordem de chaves. */
export function emptyCausas(): Causas {
  return { conceito: 0, conta: 0, leitura: 0 };
}

/**
 * Le os contadores de qualquer valor conhecido, zerando o que nao serve.
 *
 * @param value valor bruto guardado no estado
 * @returns contadores normalizados
 */
export function toCausas(value: unknown): Causas {
  const out = emptyCausas();
  if (!isRecord(value)) return out;
  for (const key of CAUSAS) out[key] = toCount(value[key]);
  return out;
}

/**
 * @param value valor digitado ou guardado
 * @returns motivo canonico ou vazio
 */
export function normalizeCause(value: unknown): Causa | '' {
  if (typeof value !== 'string') return '';
  const clean = value.trim().toLowerCase();
  return CAUSAS.find((causa) => causa === clean) ?? '';
}

/**
 * Soma dos motivos registrados.
 *
 * @param causas contadores em qualquer formato conhecido
 * @returns total de erros com motivo
 */
export function causeTotal(causas: unknown): number {
  const value = toCausas(causas);
  let total = 0;
  for (const key of CAUSAS) total += value[key];
  return total;
}
