export interface PontoDoQuadro {
  x: number;
  y: number;
}

/** Cores oferecidas para o pincel do quadro. */
export type CorDoQuadro = 'tinta' | 'azul' | 'vermelho' | 'verde';

/** Ferramentas do quadro: escrever ou rolar a folha. */
export type FerramentaDoQuadro = 'escrever' | 'mover';

export const FERRAMENTAS_DO_QUADRO: readonly FerramentaDoQuadro[] = Object.freeze([
  'escrever',
  'mover',
]);

/** Ordem em que as cores aparecem na barra do quadro. */
export const CORES_DO_QUADRO: readonly CorDoQuadro[] = Object.freeze([
  'tinta',
  'azul',
  'vermelho',
  'verde',
]);

const TOKENS_DE_COR: Readonly<Record<CorDoQuadro, string>> = Object.freeze({
  tinta: '--dsw-alias-label-primary',
  azul: '--dsw-alias-state-business-primary',
  vermelho: '--dsw-alias-state-error-primary',
  verde: '--dsw-alias-state-success-primary',
});

/** Nome do token de tema que representa a cor escolhida. */
export function tokenDaCor(cor: CorDoQuadro): string {
  return TOKENS_DE_COR[cor];
}

export interface TracoDoQuadro {
  readonly cor: CorDoQuadro;
  readonly pontos: readonly PontoDoQuadro[];
}

export interface RetanguloDoQuadro {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Converte a posição do toque em ponto de 0 a 1 dentro do quadro, preso às bordas. */
export function pontoNoQuadro(
  clientX: number,
  clientY: number,
  retangulo: RetanguloDoQuadro,
): PontoDoQuadro | null {
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
  if (!(retangulo.width > 0) || !(retangulo.height > 0)) return null;
  const x = (clientX - retangulo.left) / retangulo.width;
  const y = (clientY - retangulo.top) / retangulo.height;
  return {
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y)),
  };
}

/** Converte um ponto normalizado para a posição em pixels do canvas. */
export function pontoNaTela(
  ponto: PontoDoQuadro,
  largura: number,
  altura: number,
): PontoDoQuadro {
  return { x: ponto.x * largura, y: ponto.y * altura };
}

/** Devolve uma lista nova com o traço acrescentado no fim. */
export function acrescentarTraco(
  tracos: readonly TracoDoQuadro[],
  traco: TracoDoQuadro,
): readonly TracoDoQuadro[] {
  return [...tracos, traco];
}

/** Devolve uma lista nova sem o último traço. */
export function desfazerUltimoTraco(
  tracos: readonly TracoDoQuadro[],
): readonly TracoDoQuadro[] {
  return tracos.length > 0 ? tracos.slice(0, -1) : [];
}

/**
 * Identifica a questão visível para o quadro saber quando deve limpar.
 * O mini-simulado tem prioridade na tela, depois o simulado do chat aberto
 * e por último o cartão do dia.
 */
export function chaveDaQuestaoAtiva(
  simulado: { semente: number; indice: number } | null,
  customAberto: boolean,
  custom: { id: string; indice: number | null },
  diaId: string,
): string {
  if (simulado) return 'sim:' + simulado.semente + ':' + simulado.indice;
  if (customAberto) {
    return 'custom:' + custom.id + ':' + (custom.indice === null ? '' : custom.indice);
  }
  return 'dia:' + diaId;
}
