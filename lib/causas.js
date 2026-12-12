/**
 * Motivo do erro. Fica em modulo proprio porque a agenda, os temas e o
 * cadastro usam a mesma lista, e um deles nao pode importar o outro.
 */

/** Motivos aceitos pelo painel e pelas ferramentas. Vazio significa "sem marcar". */
export const CAUSAS = ['conceito', 'conta', 'leitura'];

function toCount(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Contadores zerados, sempre na mesma ordem de chaves. */
export function emptyCausas() {
  return { conceito: 0, conta: 0, leitura: 0 };
}

/**
 * @param {unknown} value
 * @returns {{ conceito: number, conta: number, leitura: number }}
 */
export function toCausas(value) {
  const out = emptyCausas();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const key of CAUSAS) out[key] = toCount(value[key]);
  return out;
}

/** @param {unknown} value @returns {string} motivo canonico ou vazio */
export function normalizeCause(value) {
  if (typeof value !== 'string') return '';
  const clean = value.trim().toLowerCase();
  return CAUSAS.includes(clean) ? clean : '';
}

/** Soma dos motivos registrados. */
export function causeTotal(causas) {
  const value = toCausas(causas);
  let total = 0;
  for (const key of CAUSAS) total += value[key];
  return total;
}
