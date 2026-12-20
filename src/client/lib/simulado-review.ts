import type { SimuladoCustom } from '../../shared/simulado-custom.ts';
import { isHidden } from '../../shared/overrides.ts';
import { defaultTag, normalizeTag, withTagOverrides } from '../../shared/themes.ts';
import { normalizeCause } from '../../shared/causas.ts';
import type { Flashcard, PanelState } from '../types.ts';
import { normalizeCustomCards } from './card-utils.ts';
import { letraAlternativa } from './simulado-attempt.ts';
import { answerState } from './state-ops.ts';

/** Resultado de tratar uma resposta confirmada do simulado criado pelo chat. */
export interface ResultadoDaRespostaDoSimulado {
  state: PanelState;
  incluido: boolean;
  criado: boolean;
}

/**
 * Identificador estável de um cartão de revisão para uma questão do simulado.
 * O mesmo simulado e a mesma questão geram sempre o mesmo cartão em qualquer
 * aparelho, então a mescla não duplica o item.
 *
 * @param simulado simulado que contém a questão
 * @param indice posição da questão no simulado
 * @returns identificador próprio do cartão
 */
export function idDoCartaoDoSimulado(simulado: SimuladoCustom, indice: number): string {
  return 'sim-' + simulado.id + '-q' + (indice + 1);
}

/**
 * Monta o cartão de revisão com o texto que a questão tinha no simulado.
 * O cartão é uma cópia própria: substituir o simulado depois não altera o
 * que já vai voltar na revisão.
 *
 * @param simulado simulado que contém a questão
 * @param indice posição da questão no simulado
 * @param at carimbo de criação
 * @returns cartão completo ou null quando a questão não existe
 */
export function montarCartaoDoSimulado(
  simulado: SimuladoCustom,
  indice: number,
  at: string,
  causa: string = '',
): Flashcard | null {
  const questao = simulado.questoes[indice];
  if (!questao) return null;
  const alternativaCorreta = questao.alternativas[questao.correta];
  if (alternativaCorreta === undefined) return null;
  const titulo = normalizeTag(simulado.titulo) || 'Simulado';
  const gabarito = 'Resposta correta: ' + letraAlternativa(questao.correta) + ') ' + alternativaCorreta;
  const explicacao = questao.explicacao.trim();
  const resposta = explicacao !== '' ? gabarito + '\n\n' + explicacao : gabarito;
  return {
    id: idDoCartaoDoSimulado(simulado, indice),
    numero: 'Q' + (indice + 1),
    materia: 'Simulado',
    tema: titulo,
    tag: defaultTag('Simulado', titulo),
    pergunta: questao.enunciado,
    alternativas: questao.alternativas.slice(),
    correta: questao.correta,
    resposta,
    dica: '',
    dica2: '',
    tipo: 'questao_errada',
    referencia: ('Simulado: ' + simulado.titulo + ' - questão ' + (indice + 1)).slice(0, 200),
    origem: 'chat',
    at,
    causaOriginal: normalizeCause(causa),
    variacaoDe: '',
    imagem: null,
  };
}

/**
 * Só a resposta errada entra na revisão. Acerto não cria cartão e não mexe em
 * um cartão existente. Um cartão removido ou arquivado continua respeitado.
 *
 * @param state estado atual do painel
 * @param simulado simulado que contém a questão
 * @param indice posição da questão no simulado
 * @param correta se a alternativa confirmada estava certa
 * @param today dia local da resposta
 * @param at carimbo de tempo da resposta
 * @returns estado novo (ou o mesmo objeto quando nada muda) e o que aconteceu
 */
export function registrarRespostaDoSimulado(
  state: PanelState,
  simulado: SimuladoCustom,
  indice: number,
  correta: boolean,
  today: string,
  at: string,
  causa: string = '',
): ResultadoDaRespostaDoSimulado {
  const semMudanca: ResultadoDaRespostaDoSimulado = { state, incluido: false, criado: false };
  if (correta) return semMudanca;
  const questao = simulado.questoes[indice];
  if (!questao) return semMudanca;
  const id = idDoCartaoDoSimulado(simulado, indice);
  if (isHidden(state.ocultos, id)) return semMudanca;

  const existente = (state.cards || []).find((card) => card.id === id);
  if (!existente) {
    const removido = (state.deleted || []).some((item) => item.id === id);
    if (removido) return semMudanca;
  }

  let base = state;
  let card: Flashcard | null = null;
  let criado = false;
  if (existente) {
    // O cartão já pode ter recebido tag e edição no painel. O conteúdo não é
    // sobrescrito: só a agenda muda com o novo erro.
    card = normalizeCustomCards(withTagOverrides([existente], state.tags))[0] || null;
  } else {
    card = montarCartaoDoSimulado(simulado, indice, at, causa);
    if (!card) return semMudanca;
    base = { ...state, cards: [...(state.cards || []), card] };
    criado = true;
  }
  if (!card) return semMudanca;

  return {
    state: answerState(base, card, false, today, at, causa, ''),
    incluido: true,
    criado,
  };
}
