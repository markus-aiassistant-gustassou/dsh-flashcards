import { randomUUID } from 'node:crypto';
import { normalizarAlternativas } from '../shared/card-alternativas.ts';

/** Dados limpos usados para montar um cartao novo. */
export interface CardSeed {
  materia: string;
  tema: string;
  pergunta: string;
  resposta: string;
  tag: string;
  tipo: string;
  referencia: string;
  dica?: string;
  dica2?: string;
  alternativas?: string[];
  correta?: number;
  causa?: string;
  variacaoDe?: string;
}

/** Cartao montado no formato gravado na loja. */
export interface BuiltCard {
  id: string;
  numero: string;
  materia: string;
  tema: string;
  tag: string;
  pergunta: string;
  resposta: string;
  dica: string;
  dica2: string;
  alternativas?: string[];
  correta?: number;
  tipo: string;
  referencia: string;
  causaOriginal: string;
  variacaoDe: string;
  origem: 'chat' | 'manual';
  at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Identificacao de cartao propria, sem depender do relogio. Duas criacoes no
 * mesmo milissegundo, em aparelhos diferentes, nao podem coincidir.
 *
 * @returns identificador unico do cartao
 */
export function newCardId(): string {
  return 'c' + randomUUID();
}

/**
 * Proximo numero da serie, a partir do maior que ja existe. Assim remover um
 * cartao nao faz o seguinte repetir "Chat 2" ou "Extra 2".
 *
 * @param cards lista de cartoes existentes
 * @param prefix prefixo da serie
 * @returns proximo numero da serie
 */
export function nextNumero(cards: unknown, prefix: string): string {
  const pattern = new RegExp('^' + prefix + ' (\\d+)$');
  let max = 0;
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!isRecord(card) || typeof card.numero !== 'string') continue;
    const match = pattern.exec(card.numero);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return prefix + ' ' + (max + 1);
}

/**
 * Monta o cartao no mesmo formato dos erros proprios.
 *
 * @param clean dados limpos do cartao
 * @param cards cartoes existentes para numerar
 * @param now relogio da criacao
 * @param options prefixo e origem do cartao
 * @returns cartao montado
 */
export function buildCard(
  clean: CardSeed,
  cards: unknown,
  now: Date,
  options: { prefix?: string; origem?: 'chat' | 'manual' } = {},
): BuiltCard {
  const stamp = now instanceof Date && Number.isFinite(now.getTime()) ? now : new Date();
  const origem: 'chat' | 'manual' = options.origem === 'manual' ? 'manual' : 'chat';
  const alternativas = normalizarAlternativas(clean.alternativas, clean.correta);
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
    ...(alternativas ? alternativas : {}),
    tipo: clean.tipo,
    referencia: clean.referencia,
    causaOriginal: typeof clean.causa === 'string' ? clean.causa : '',
    variacaoDe: typeof clean.variacaoDe === 'string' ? clean.variacaoDe : '',
    origem,
    at: stamp.toISOString(),
  };
}
