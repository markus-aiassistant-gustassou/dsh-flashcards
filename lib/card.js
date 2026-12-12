import { randomUUID } from 'node:crypto';

/**
 * Identificacao de cartao propria, sem depender do relogio. Duas criacoes no
 * mesmo milissegundo, em aparelhos diferentes, nao podem coincidir.
 *
 * @returns {string}
 */
export function newCardId() {
  return 'c' + randomUUID();
}

/**
 * Proximo numero da serie, a partir do maior que ja existe. Assim remover um
 * cartao nao faz o seguinte repetir "Chat 2" ou "Extra 2".
 *
 * @param {unknown} cards
 * @param {string} prefix
 * @returns {string}
 */
export function nextNumero(cards, prefix) {
  const pattern = new RegExp('^' + prefix + ' (\\d+)$');
  let max = 0;
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card.numero !== 'string') continue;
    const match = pattern.exec(card.numero);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return prefix + ' ' + (max + 1);
}

/**
 * Monta o cartao no mesmo formato dos erros proprios.
 *
 * @param {{
 *   materia: string, tema: string, pergunta: string, resposta: string,
 *   dica?: string, tipo: string, referencia: string,
 * }} clean
 * @param {unknown} cards
 * @param {Date} now
 * @param {{ prefix?: string, origem?: 'chat' | 'manual' }} [options]
 */
export function buildCard(clean, cards, now, options = {}) {
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const origem = options.origem === 'manual' ? 'manual' : 'chat';
  return {
    id: newCardId(),
    numero: nextNumero(cards, options.prefix || 'Chat'),
    materia: clean.materia,
    tema: clean.tema,
    tag: clean.tag,
    pergunta: clean.pergunta,
    resposta: clean.resposta,
    dica: typeof clean.dica === 'string' ? clean.dica : '',
    dica2: typeof clean.dica2 === 'string' ? clean.dica2 : '',
    tipo: clean.tipo,
    referencia: clean.referencia,
    causaOriginal: typeof clean.causa === 'string' ? clean.causa : '',
    variacaoDe: typeof clean.variacaoDe === 'string' ? clean.variacaoDe : '',
    origem,
    at: stamp.toISOString(),
  };
}
