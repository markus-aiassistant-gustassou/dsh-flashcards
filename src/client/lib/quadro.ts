export interface PontoDoQuadro {
  x: number;
  y: number;
}

export type TracoDoQuadro = readonly PontoDoQuadro[];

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
