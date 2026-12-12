import { buildCard } from './card.js';
import { CAUSAS, normalizeCause } from './causas.js';
import { allCards } from './logic.js';
import { applyThemeResult, cleanTag, defaultTag } from './themes.js';

const TIPOS = new Set(['questao_errada', 'tema_dificil', 'duvida', 'outro']);

function singleLine(value, label, max) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('informe ' + label);
  }
  const clean = value.trim().replace(/\s+/g, ' ');
  if (clean.length > max) throw new Error(label + ' passa de ' + max + ' caracteres');
  return clean;
}

/**
 * Texto de resolucao conserva as quebras de linha. Uma conta em tres passos
 * enviada pelo chat precisa chegar ao painel do mesmo jeito que foi escrita.
 */
function multiLine(value, label, max) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error('informe ' + label);
  }
  const clean = value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (clean.length > max) throw new Error(label + ' passa de ' + max + ' caracteres');
  return clean;
}

/**
 * Confere e limpa o que o agente mandou. A ferramenta so aceita um cartao
 * completo: sem pergunta ou sem resposta, nao entra na fila. A dica e
 * opcional, mas quando vem precisa caber na tela. O motivo do erro tambem e
 * opcional, e quando vem precisa ser um dos tres que o painel entende.
 *
 * @param {unknown} input
 */
export function normalizeSubmission(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('os dados da dificuldade precisam ser um objeto');
  }
  const tipo = typeof input.tipo === 'string' && TIPOS.has(input.tipo) ? input.tipo : 'outro';
  const referencia = typeof input.referencia === 'string' && input.referencia.trim() !== ''
    ? singleLine(input.referencia, 'a referencia', 200)
    : '';
  const dica = typeof input.dica === 'string' && input.dica.trim() !== ''
    ? singleLine(input.dica, 'a dica', 400)
    : '';
  const dica2 = typeof input.dica2 === 'string' && input.dica2.trim() !== ''
    ? singleLine(input.dica2, 'a segunda dica', 400)
    : '';
  const variacaoDe = typeof input.variacaoDe === 'string' && input.variacaoDe.trim() !== ''
    ? singleLine(input.variacaoDe, 'a variacao', 200)
    : '';
  const causaBruta = typeof input.causa === 'string' ? input.causa.trim() : '';
  const causa = causaBruta === '' ? '' : normalizeCause(causaBruta);
  if (causaBruta !== '' && causa === '') {
    throw new Error('a causa precisa ser ' + CAUSAS.join(', ') + ' ou ficar em branco');
  }
  const materia = singleLine(input.materia, 'a materia', 60);
  const tema = singleLine(input.tema, 'o tema', 80);
  const tag = typeof input.tag === 'string' && input.tag.trim() !== ''
    ? cleanTag(input.tag)
    : defaultTag(materia, tema);
  return {
    materia,
    tema,
    tag,
    pergunta: multiLine(input.pergunta, 'a pergunta', 2000),
    resposta: multiLine(input.resposta, 'a resposta', 4000),
    dica,
    dica2,
    tipo,
    referencia,
    causa,
    variacaoDe,
  };
}

/**
 * Resolve a variacao isomorfa contra o estado. Vale para o chat e para o
 * comando de linha, para as duas portas recusarem e herdarem do mesmo jeito.
 *
 * @param {object} state
 * @param {object} entrada ja normalizada por normalizeSubmission
 */
export function resolverVariacao(state, entrada) {
  const clean = entrada && typeof entrada === 'object' ? entrada : {};
  if (!clean.variacaoDe) return { clean, parentNumero: '' };
  const parent = allCards(state).find((candidate) => candidate && candidate.id === clean.variacaoDe);
  if (!parent) throw new Error('a variacao precisa apontar para um cartao existente');
  if (parent.variacaoDe) throw new Error('nao crie variacao de variacao');
  return {
    clean: {
      ...clean,
      materia: parent.materia,
      tema: parent.tema,
      tag: parent.tag || defaultTag(parent.materia, parent.tema),
    },
    parentNumero: parent.numero,
  };
}

/**
 * Acrescenta uma dificuldade enviada por uma conversa e devolve o cartao
 * gravado. A gravacao acontece na fila da loja, junto com o painel.
 *
 * @param {{ store: ReturnType<import('./store.js').createStore>, input: unknown, now?: Date }} deps
 */
export async function submitDifficulty({ store, input, now = new Date() }) {
  const clean = normalizeSubmission(input);
  let card = null;
  let parentNumero = '';
  const saved = await store.mutate((state) => {
    const cards = Array.isArray(state.cards) ? state.cards : [];
    // Variacao isomorfa: herda materia, tema e tag do cartao original para
    // validar o mesmo conceito, e nao abre um tema novo por causa da grafia do
    // modelo. Variacao de variacao e recusada: a corrente nao ajuda a estudar.
    const resolvida = resolverVariacao(state, clean);
    const base = resolvida.clean;
    parentNumero = resolvida.parentNumero;
    card = buildCard(base, cards, now, { prefix: base.variacaoDe ? 'Variacao' : 'Chat', origem: 'chat' });
    // O cartão novo já aparece na dashboard com o tema no nível atual. Quando o
    // motivo do erro vem, ele entra na distribuição sem custar um degrau.
    const themes = applyThemeResult(state.themes, {
      tag: card.tag,
      acertos: 0,
      erros: 0,
      causa: card.causaOriginal,
      at: card.at,
    });
    return { ...state, version: 2, cards: cards.concat(card), themes };
  });
  if (!card) throw new Error('nao consegui montar o cartao');
  return {
    card,
    parentNumero,
    total: Array.isArray(saved.cards) ? saved.cards.length : 0,
    savedAt: saved.savedAt,
  };
}
