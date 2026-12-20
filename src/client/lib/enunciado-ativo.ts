import type { SimuladoCustom } from '../../shared/simulado-custom.ts';
import type { Flashcard, ImageMeta, SimuladoState } from '../types.ts';
import type { SimuladoCustomTentativa } from './simulado-attempt.ts';

/** Enunciado da questão em tela, pronto para a faixa fixa do quadro. */
export interface EnunciadoAtivo {
  readonly texto: string;
  readonly imagem: ImageMeta | null;
  readonly usarLacunas: boolean;
  readonly mostrarLacunas: boolean;
}

/** Estado dos três modos, do qual sai a questão visível. */
export interface EntradaEnunciadoAtivo {
  readonly simulado: SimuladoState | null;
  readonly simuladoMinimizado: boolean;
  readonly customAberto: boolean;
  readonly customMinimizado: boolean;
  readonly customSimulado: SimuladoCustom | null;
  readonly customTentativa: SimuladoCustomTentativa | null;
  readonly cards: readonly Flashcard[];
  readonly cardDia: Flashcard | null;
  readonly lacunasVisiveis: boolean;
  readonly diaRevelado: boolean;
}

/**
 * Identifica o enunciado da questão ativa com as mesmas regras de lacuna
 * dos blocos de hoje. A prioridade é mini simulado, simulado do chat e
 * cartão do dia. Minimizado, resumo e cartão removido não têm faixa.
 */
export function enunciadoDaQuestaoAtiva(entrada: EntradaEnunciadoAtivo): EnunciadoAtivo | null {
  if (entrada.simulado) {
    if (entrada.simuladoMinimizado || entrada.simulado.fase === 'resumo') return null;
    const card = entrada.cards.find((candidato) => candidato.id === entrada.simulado?.itens[entrada.simulado.indice]) ?? null;
    if (!card) return null;
    return {
      texto: card.pergunta,
      imagem: card.imagem ?? null,
      usarLacunas: true,
      mostrarLacunas: entrada.lacunasVisiveis || entrada.simulado.fase !== 'pergunta',
    };
  }
  if (entrada.customAberto) {
    if (entrada.customMinimizado) return null;
    const tentativa = entrada.customTentativa;
    if (!tentativa || tentativa.fase === 'resumo') return null;
    const questao = entrada.customSimulado?.questoes[tentativa.indice] ?? null;
    if (!questao) return null;
    return {
      texto: questao.enunciado,
      imagem: null,
      usarLacunas: false,
      mostrarLacunas: true,
    };
  }
  const dia = entrada.cardDia;
  if (!dia) return null;
  return {
    texto: dia.pergunta,
    imagem: dia.imagem ?? null,
    usarLacunas: true,
    mostrarLacunas: entrada.lacunasVisiveis || entrada.diaRevelado,
  };
}
