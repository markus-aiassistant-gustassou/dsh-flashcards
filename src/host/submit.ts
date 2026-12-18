import { buildCard } from './card.ts';
import type { BuiltCard } from './card.ts';
import type { Store, StoredState } from './store.ts';
import { config } from '../shared/config.ts';
import { CAUSAS, normalizeCause } from '../shared/causas.ts';
import { normalizarAlternativas } from '../shared/card-alternativas.ts';
import { allCards } from '../shared/logic.ts';
import { applyThemeResult, cleanTag, defaultTag } from '../shared/themes.ts';

const TIPOS: ReadonlySet<string> = new Set(['questao_errada', 'tema_dificil', 'duvida', 'outro']);

/** Dados limpos de uma dificuldade enviada por conversa ou pela linha de comando. */
export interface Submission {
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
  causa: string;
  variacaoDe: string;
}

function isRecord(value: unknown): value is StoredState {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function singleLine(value: unknown, label: string, max: number): string {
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
function multiLine(value: unknown, label: string, max: number): string {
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
 * @param input
 */
export function normalizeSubmission(input: unknown): Submission {
  if (!isRecord(input)) {
    throw new Error('os dados da dificuldade precisam ser um objeto');
  }
  const tipo = typeof input.tipo === 'string' && TIPOS.has(input.tipo) ? input.tipo : 'outro';
  const referencia = typeof input.referencia === 'string' && input.referencia.trim() !== ''
    ? singleLine(input.referencia, 'a referencia', 200)
    : '';
  const dica = typeof input.dica === 'string' && input.dica.trim() !== ''
    ? singleLine(input.dica, 'a dica', config.edits.hint)
    : '';
  const dica2 = typeof input.dica2 === 'string' && input.dica2.trim() !== ''
    ? singleLine(input.dica2, 'a segunda dica', config.edits.hint2)
    : '';
  const variacaoDe = typeof input.variacaoDe === 'string' && input.variacaoDe.trim() !== ''
    ? singleLine(input.variacaoDe, 'a variacao', 200)
    : '';
  const causaBruta = typeof input.causa === 'string' ? input.causa.trim() : '';
  const causa = causaBruta === '' ? '' : normalizeCause(causaBruta);
  if (causaBruta !== '' && causa === '') {
    throw new Error('a causa precisa ser ' + CAUSAS.join(', ') + ' ou ficar em branco');
  }
  let alternativas: string[] | undefined;
  let correta: number | undefined;
  if (input.alternativas !== undefined || input.correta !== undefined) {
    const lidas = normalizarAlternativas(input.alternativas, input.correta);
    if (!lidas) {
      throw new Error('informe de 2 a 5 alternativas não vazias e o índice correto começando em zero');
    }
    alternativas = lidas.alternativas;
    correta = lidas.correta;
  }
  const materia = singleLine(input.materia, 'a materia', 60);
  const tema = singleLine(input.tema, 'o tema', config.themes.maxLabelLength);
  const tag = typeof input.tag === 'string' && input.tag.trim() !== ''
    ? cleanTag(input.tag)
    : defaultTag(materia, tema);
  return {
    materia,
    tema,
    tag,
    pergunta: multiLine(input.pergunta, 'a pergunta', config.edits.question),
    resposta: multiLine(input.resposta, 'a resposta', config.edits.answer),
    dica,
    dica2,
    ...(alternativas && correta !== undefined ? { alternativas, correta } : {}),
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
 * @param state
 * @param entrada ja normalizada por normalizeSubmission
 */
export function resolverVariacao(state: unknown, entrada: Submission): { clean: Submission; parentNumero: string } {
  const clean = entrada;
  if (!clean.variacaoDe) return { clean, parentNumero: '' };
  let parent: StoredState | null = null;
  for (const candidate of allCards(state)) {
    if (isRecord(candidate) && candidate.id === clean.variacaoDe) {
      parent = candidate;
      break;
    }
  }
  if (!parent) throw new Error('a variacao precisa apontar para um cartao existente');
  if (parent.variacaoDe) throw new Error('nao crie variacao de variacao');
  const materia = typeof parent.materia === 'string' ? parent.materia : '';
  const tema = typeof parent.tema === 'string' ? parent.tema : '';
  const tag = typeof parent.tag === 'string' ? parent.tag : '';
  return {
    clean: {
      ...clean,
      materia,
      tema,
      tag: tag || defaultTag(materia, tema),
    },
    parentNumero: typeof parent.numero === 'string' ? parent.numero : '',
  };
}

/**
 * Acrescenta uma dificuldade enviada por uma conversa e devolve o cartao
 * gravado. A gravacao acontece na fila da loja, junto com o painel.
 *
 * @param deps loja, entrada do chat e relogio
 */
export async function submitDifficulty(
  { store, input, now = new Date() }: { store: Store; input: unknown; now?: Date },
): Promise<{ card: BuiltCard; parentNumero: string; total: number; savedAt: string }> {
  const clean = normalizeSubmission(input);
  let card: BuiltCard | null = null;
  let parentNumero = '';
  const saved = await store.mutate((state) => {
    const cards: unknown[] = Array.isArray(state.cards) ? state.cards : [];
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
