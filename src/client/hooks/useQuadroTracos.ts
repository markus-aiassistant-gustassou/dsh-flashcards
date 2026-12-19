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
  definir: (tracos: readonly TracoDoQuadro[]) => void;
}

/** Guarda os traços da sessão perto do canvas, fora do estado raiz do painel. */
export function useQuadroTracos(inicial: readonly TracoDoQuadro[] = []): QuadroTracosState {
  const { React } = getRuntime();
  const [tracos, setTracos] = React.useState<readonly TracoDoQuadro[]>(inicial);
  return {
    tracos,
    adicionar: (traco) => setTracos((atuais) => acrescentarTraco(atuais, traco)),
    desfazer: () => setTracos((atuais) => desfazerUltimoTraco(atuais)),
    limpar: () => setTracos([]),
    definir: (novos) => setTracos([...novos]),
  };
}
