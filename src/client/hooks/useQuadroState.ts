import { getRuntime } from '../runtime.ts';
import {
  type CorDoQuadro,
  type FerramentaDoQuadro,
} from '../lib/quadro.ts';

export interface QuadroInicial {
  readonly aberto: boolean;
  readonly cor: CorDoQuadro;
  readonly ferramenta: FerramentaDoQuadro;
}

export interface QuadroPanelState {
  aberto: boolean;
  alternar: () => void;
  fechar: () => void;
  cor: CorDoQuadro;
  selecionarCor: (cor: CorDoQuadro) => void;
  ferramenta: FerramentaDoQuadro;
  selecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  restaurar: (inicial: QuadroInicial) => void;
}

/** Guarda o quadro aberto e a ferramenta da sessão; os traços moram no componente do quadro. */
export function useQuadroState(inicial: QuadroInicial | null = null): QuadroPanelState {
  const { React } = getRuntime();
  const [aberto, setAberto] = React.useState(inicial?.aberto ?? false);
  const [cor, setCor] = React.useState<CorDoQuadro>(inicial?.cor ?? 'tinta');
  const [ferramenta, setFerramenta] = React.useState<FerramentaDoQuadro>(inicial?.ferramenta ?? 'escrever');
  return {
    aberto,
    alternar: () => setAberto((atual) => !atual),
    fechar: () => setAberto(false),
    cor,
    selecionarCor: (escolhida) => setCor(escolhida),
    ferramenta,
    selecionarFerramenta: (escolhida) => setFerramenta(escolhida),
    restaurar: (salvo) => {
      setAberto(salvo.aberto);
      setCor(salvo.cor);
      setFerramenta(salvo.ferramenta);
    },
  };
}
