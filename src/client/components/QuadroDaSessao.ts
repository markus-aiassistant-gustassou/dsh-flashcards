import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { useQuadroTracos } from '../hooks/useQuadroTracos.ts';
import type { CorDoQuadro, FerramentaDoQuadro } from '../lib/quadro.ts';
import { getRuntime } from '../runtime.ts';
import { QuadroDeAnotacoes } from './QuadroDeAnotacoes.ts';

export interface QuadroDaSessaoProps {
  aberto: boolean;
  cor: CorDoQuadro;
  ferramenta: FerramentaDoQuadro;
  aoSelecionarCor: (cor: CorDoQuadro) => void;
  aoSelecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  aoFechar: () => void;
  t?: Translator;
}

/**
 * Mantém os traços vivos enquanto o painel está montado, mas fora do estado
 * raiz. Terminar um traço re-renderiza só este componente e o quadro.
 */
export function QuadroDaSessao(props: QuadroDaSessaoProps): ReactElement | null {
  const { h } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const tracos = useQuadroTracos();
  if (!props.aberto) return null;
  return h(QuadroDeAnotacoes, {
    tracos: tracos.tracos,
    cor: props.cor,
    aoSelecionarCor: props.aoSelecionarCor,
    ferramenta: props.ferramenta,
    aoSelecionarFerramenta: props.aoSelecionarFerramenta,
    aoTerminarTraco: tracos.adicionar,
    aoDesfazer: tracos.desfazer,
    aoLimpar: tracos.limpar,
    aoFechar: props.aoFechar,
    t,
  });
}
