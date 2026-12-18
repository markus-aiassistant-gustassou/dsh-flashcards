import { getRuntime } from '../runtime.ts';
import {
  type CorDoQuadro,
  type FerramentaDoQuadro,
} from '../lib/quadro.ts';

export interface QuadroPanelState {
  aberto: boolean;
  alternar: () => void;
  fechar: () => void;
  cor: CorDoQuadro;
  selecionarCor: (cor: CorDoQuadro) => void;
  ferramenta: FerramentaDoQuadro;
  selecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
}

/** Guarda o quadro aberto e a ferramenta da sessão; os traços moram no componente do quadro. */
export function useQuadroState(): QuadroPanelState {
  const { React } = getRuntime();
  const [aberto, setAberto] = React.useState(false);
  const [cor, setCor] = React.useState<CorDoQuadro>('tinta');
  const [ferramenta, setFerramenta] = React.useState<FerramentaDoQuadro>('escrever');
  return {
    aberto,
    alternar: () => setAberto((atual) => !atual),
    fechar: () => setAberto(false),
    cor,
    selecionarCor: (escolhida) => setCor(escolhida),
    ferramenta,
    selecionarFerramenta: (escolhida) => setFerramenta(escolhida),
  };
}
