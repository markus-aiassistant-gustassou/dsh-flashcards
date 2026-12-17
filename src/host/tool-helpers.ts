import { asObject } from '../shared/state-types.ts';

/**
 * Plural simples usado nas mensagens das ferramentas.
 *
 * @param quantidade quantidade que acompanha o substantivo
 * @param singular forma para um
 * @param pluralForm forma para mais de um
 * @returns texto com quantidade e substantivo
 */
export function plural(quantidade: number, singular: string, pluralForm: string): string {
  return quantidade + ' ' + (quantidade === 1 ? singular : pluralForm);
}

/**
 * Extrai o texto de saida de uma ferramenta, caindo na mensagem padrao se o
 * valor vier em outra forma. O valor e externo, entao comeca como `unknown`.
 *
 * @param value objeto devolvido pelo render
 * @param field campo de texto procurado
 * @param fallback mensagem padrao
 * @returns texto para o modelo
 */
export function outputText(value: unknown, field: 'mensagem' | 'texto', fallback: string): string {
  const record = asObject(value);
  if (!record) return fallback;
  const text = record[field];
  return typeof text === 'string' ? text : fallback;
}
