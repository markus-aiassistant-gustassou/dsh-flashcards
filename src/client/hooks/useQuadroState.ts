import { getRuntime } from '../runtime.ts';
import {
  acrescentarTraco,
  desfazerUltimoTraco,
  type CorDoQuadro,
  type FerramentaDoQuadro,
  type TracoDoQuadro,
} from '../lib/quadro.ts';

export interface QuadroPanelState {
  aberto: boolean;
  alternar: () => void;
  fechar: () => void;
  tracos: readonly TracoDoQuadro[];
  cor: CorDoQuadro;
  selecionarCor: (cor: CorDoQuadro) => void;
  ferramenta: FerramentaDoQuadro;
  selecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  adicionarTraco: (traco: TracoDoQuadro) => void;
  desfazer: () => void;
  limpar: () => void;
}

/** Guarda o quadro aberto e os traços da sessão enquanto o painel está montado. */
export function useQuadroState(): QuadroPanelState {
  const { React } = getRuntime();
  const [aberto, setAberto] = React.useState(false);
  const [tracos, setTracos] = React.useState<readonly TracoDoQuadro[]>([]);
  const [cor, setCor] = React.useState<CorDoQuadro>('tinta');
  const [ferramenta, setFerramenta] = React.useState<FerramentaDoQuadro>('escrever');
  return {
    aberto,
    alternar: () => setAberto((atual) => !atual),
    fechar: () => setAberto(false),
    tracos,
    cor,
    selecionarCor: (escolhida) => setCor(escolhida),
    ferramenta,
    selecionarFerramenta: (escolhida) => setFerramenta(escolhida),
    adicionarTraco: (traco) => setTracos((atuais) => acrescentarTraco(atuais, traco)),
    desfazer: () => setTracos((atuais) => desfazerUltimoTraco(atuais)),
    limpar: () => setTracos([]),
  };
}
