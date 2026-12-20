import type { SimuladoCustom } from '../../shared/simulado-custom.ts';
import type { SecaoCustomSessao } from '../../shared/sessao-painel.ts';

/** Fase da tentativa do simulado personalizado. */
export type SimuladoCustomFase = 'respondendo' | 'corrigida' | 'resumo';

/** Uma resposta já confirmada no simulado. */
export interface SimuladoCustomResposta {
  escolhida: number;
  correta: boolean;
  chute?: boolean;
}

/** Tentativa em memória, sem gravação no estado de revisão. */
export interface SimuladoCustomTentativa {
  indice: number;
  selecionada: number | null;
  fase: SimuladoCustomFase;
  respostas: SimuladoCustomResposta[];
}

/** Placar do simulado. */
export interface SimuladoCustomResumo {
  acertos: number;
  total: number;
  percentual: number;
}

/** Começa uma tentativa nova na primeira questão. */
export function criarTentativa(): SimuladoCustomTentativa {
  return { indice: 0, selecionada: null, fase: 'respondendo', respostas: [] };
}

/**
 * Guarda a alternativa escolhida enquanto a questão ainda aceita troca.
 *
 * @param tentativa estado atual
 * @param indice alternativa escolhida
 * @param totalAlternativas quantidade de alternativas da questão
 */
export function selecionarAlternativa(
  tentativa: SimuladoCustomTentativa,
  indice: number,
  totalAlternativas: number,
): SimuladoCustomTentativa {
  if (tentativa.fase !== 'respondendo') return tentativa;
  if (!Number.isInteger(indice) || indice < 0 || indice >= totalAlternativas) return tentativa;
  if (tentativa.selecionada === indice) return tentativa;
  return { ...tentativa, selecionada: indice };
}

/**
 * Confere a alternativa escolhida e trava a questão. Sem escolha, não muda
 * nada; a mesma questão não pode ser confirmada duas vezes.
 *
 * @param tentativa estado atual
 * @param simulado simulado com as questões e o gabarito
 */
export function confirmarResposta(
  tentativa: SimuladoCustomTentativa,
  simulado: SimuladoCustom,
): SimuladoCustomTentativa {
  if (tentativa.fase !== 'respondendo' || tentativa.selecionada === null) return tentativa;
  const questao = simulado.questoes[tentativa.indice];
  if (!questao) return tentativa;
  const escolhida = tentativa.selecionada;
  if (escolhida < 0 || escolhida >= questao.alternativas.length) return tentativa;
  return {
    ...tentativa,
    fase: 'corrigida',
    respostas: tentativa.respostas.concat([{ escolhida, correta: escolhida === questao.correta }]),
  };
}

/**
 * Vira a resposta certa recém-confirmada em erro marcado como chute. Fora
 * da fase corrigida, em resposta já errada ou já marcada, nada muda.
 */
export function marcarRespostaComoChute(tentativa: SimuladoCustomTentativa): SimuladoCustomTentativa {
  if (tentativa.fase !== 'corrigida') return tentativa;
  const atual = tentativa.respostas[tentativa.indice];
  if (!atual || !atual.correta || atual.chute === true) return tentativa;
  return {
    ...tentativa,
    respostas: tentativa.respostas.map((resposta, indice) => (
      indice === tentativa.indice ? { ...resposta, correta: false, chute: true } : resposta
    )),
  };
}

/**
 * Avança para a questão seguinte ou fecha o simulado no resumo.
 *
 * @param tentativa estado atual
 * @param totalQuestoes quantidade de questões do simulado
 */
export function avancarQuestao(
  tentativa: SimuladoCustomTentativa,
  totalQuestoes: number,
): SimuladoCustomTentativa {
  if (tentativa.fase !== 'corrigida') return tentativa;
  if (tentativa.indice + 1 >= totalQuestoes) {
    return { ...tentativa, fase: 'resumo' };
  }
  return {
    ...tentativa,
    indice: tentativa.indice + 1,
    selecionada: null,
    fase: 'respondendo',
  };
}

/** Calcula acertos, total respondido e percentual inteiro. */
export function resumirTentativa(tentativa: SimuladoCustomTentativa): SimuladoCustomResumo {
  const total = tentativa.respostas.length;
  const acertos = tentativa.respostas.filter((resposta) => resposta.correta).length;
  return {
    acertos,
    total,
    percentual: total === 0 ? 0 : Math.round((acertos / total) * 100),
  };
}

function tentativaIntacta(tentativa: SimuladoCustomTentativa | null): boolean {
  return tentativa === null
    || (tentativa.indice === 0
      && tentativa.selecionada === null
      && tentativa.fase === 'respondendo'
      && tentativa.respostas.length === 0);
}

/**
 * Recupera a tentativa salva somente quando ela pertence ao simulado
 * carregado e a tentativa atual ainda não foi tocada nesta abertura.
 *
 * @param secao seção salva da sessão, ou nula
 * @param simulado simulado carregado no servidor
 * @param atual tentativa viva agora
 * @returns tentativa restaurada, ou nulo quando não deve aplicar
 */
export function tentativaDaSecao(
  secao: SecaoCustomSessao | null,
  simulado: SimuladoCustom,
  atual: SimuladoCustomTentativa | null,
): SimuladoCustomTentativa | null {
  if (!secao || secao.simuladoId !== simulado.id || !secao.tentativa) return null;
  if (!tentativaIntacta(atual)) return null;
  const salva = secao.tentativa;
  if (salva.indice < 0 || salva.indice >= simulado.questoes.length) return null;
  return {
    indice: salva.indice,
    selecionada: salva.selecionada,
    fase: salva.fase,
    respostas: salva.respostas.map((resposta) => ({ ...resposta })),
  };
}

/** Contadores para o processamento de respostas novas do hook. */
export interface ResultadoDoProcessamento {
  readonly processadas: number;
  readonly simuladoId: string;
  readonly avisou: boolean;
}

/**
 * Registra cada resposta errada nova uma única vez. Troca de simulado ou
 * tentativa menor que o contador recomeça a contagem do zero.
 */
export function processarNovasRespostas(
  simulado: SimuladoCustom,
  tentativa: SimuladoCustomTentativa,
  processadas: number,
  simuladoProcessadoId: string,
  registrarQuestaoErrada: (simulado: SimuladoCustom, indice: number, causa?: string) => boolean,
): ResultadoDoProcessamento {
  let contador = processadas;
  let simuladoId = simuladoProcessadoId;
  if (simuladoId !== simulado.id) {
    simuladoId = simulado.id;
    contador = 0;
  }
  if (tentativa.respostas.length < contador) contador = 0;
  let avisou = false;
  for (let indice = contador; indice < tentativa.respostas.length; indice += 1) {
    const resposta = tentativa.respostas[indice];
    if (resposta && !resposta.correta && registrarQuestaoErrada(simulado, indice, resposta.chute === true ? 'chute' : undefined)) {
      avisou = true;
    }
  }
  return { processadas: tentativa.respostas.length, simuladoId, avisou };
}

/** Letra visível da alternativa (A, B, C...). */
export function letraAlternativa(indice: number): string {
  if (indice >= 0 && indice < 26) return String.fromCharCode(65 + indice);
  return String(indice + 1);
}
