import { getRuntime } from '../runtime.ts';
import {
  type CorDoQuadro,
  type FerramentaDoQuadro,
} from '../lib/quadro.ts';

export interface QuadroInicial {
  readonly aberto: boolean;
  readonly cor: CorDoQuadro;
  readonly ferramenta: FerramentaDoQuadro;
  readonly minimizado: boolean;
  readonly enunciadoFixo?: boolean;
  readonly enunciadoAlturaMaxima?: boolean;
}

export interface QuadroPanelState {
  aberto: boolean;
  alternar: () => void;
  cor: CorDoQuadro;
  selecionarCor: (cor: CorDoQuadro) => void;
  ferramenta: FerramentaDoQuadro;
  selecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  minimizado: boolean;
  minimizar: () => void;
  expandir: () => void;
  enunciadoFixo: boolean;
  selecionarEnunciadoFixo: (valor: boolean) => void;
  enunciadoAlturaMaxima: boolean;
  selecionarEnunciadoAlturaMaxima: (valor: boolean) => void;
  restaurar: (inicial: QuadroInicial) => void;
}

/** Guarda o quadro aberto e a ferramenta da sessão; os traços moram no componente do quadro. */
export function useQuadroState(inicial: QuadroInicial | null = null): QuadroPanelState {
  const { React } = getRuntime();
  const [aberto, setAberto] = React.useState(inicial?.aberto ?? false);
  const [cor, setCor] = React.useState<CorDoQuadro>(inicial?.cor ?? 'tinta');
  const [ferramenta, setFerramenta] = React.useState<FerramentaDoQuadro>(inicial?.ferramenta ?? 'escrever');
  const [minimizado, setMinimizado] = React.useState(inicial?.minimizado ?? false);
  const [enunciadoFixo, setEnunciadoFixo] = React.useState(inicial?.enunciadoFixo ?? true);
  const [enunciadoAlturaMaxima, setEnunciadoAlturaMaxima] = React.useState(inicial?.enunciadoAlturaMaxima ?? false);
  return {
    aberto,
    alternar: () => {
      if (!aberto) setMinimizado(false);
      setAberto(!aberto);
    },
    cor,
    selecionarCor: (escolhida) => setCor(escolhida),
    ferramenta,
    selecionarFerramenta: (escolhida) => setFerramenta(escolhida),
    minimizado,
    minimizar: () => setMinimizado(true),
    expandir: () => {
      setMinimizado(false);
      setAberto(true);
    },
    enunciadoFixo,
    selecionarEnunciadoFixo: (valor) => setEnunciadoFixo(valor),
    enunciadoAlturaMaxima,
    selecionarEnunciadoAlturaMaxima: (valor) => setEnunciadoAlturaMaxima(valor),
    restaurar: (salvo) => {
      setAberto(salvo.aberto);
      setCor(salvo.cor);
      setFerramenta(salvo.ferramenta);
      setMinimizado(salvo.minimizado);
      setEnunciadoFixo(salvo.enunciadoFixo ?? true);
      setEnunciadoAlturaMaxima(salvo.enunciadoAlturaMaxima ?? false);
    },
  };
}
