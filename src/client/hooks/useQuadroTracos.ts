import { getRuntime } from '../runtime.ts';
import {
  acrescentarTraco,
  desfazerUltimoTraco,
  type TracoDoQuadro,
} from '../lib/quadro.ts';

export interface QuadroTracosState {
  tracos: readonly TracoDoQuadro[];
  adicionar: (traco: TracoDoQuadro) => void;
  desfazer: () => void;
  limpar: () => void;
}

/** Guarda os traços da sessão perto do canvas, fora do estado raiz do painel. */
export function useQuadroTracos(): QuadroTracosState {
  const { React } = getRuntime();
  const [tracos, setTracos] = React.useState<readonly TracoDoQuadro[]>([]);
  return {
    tracos,
    adicionar: (traco) => setTracos((atuais) => acrescentarTraco(atuais, traco)),
    desfazer: () => setTracos((atuais) => desfazerUltimoTraco(atuais)),
    limpar: () => setTracos([]),
  };
}
