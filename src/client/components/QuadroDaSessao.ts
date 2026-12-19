import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { useQuadroTracos } from '../hooks/useQuadroTracos.ts';
import { useQuadroReconhecimento } from '../hooks/useQuadroReconhecimento.ts';
import type { CorDoQuadro, FerramentaDoQuadro } from '../lib/quadro.ts';
import { getRuntime } from '../runtime.ts';
import { QuadroDeAnotacoes } from './QuadroDeAnotacoes.ts';
import type { ResultadoUsoNaExplicacao } from './ReconhecimentoDoQuadro.ts';

export interface QuadroDaSessaoProps {
  aberto: boolean;
  chaveQuestao: string;
  cor: CorDoQuadro;
  ferramenta: FerramentaDoQuadro;
  aoSelecionarCor: (cor: CorDoQuadro) => void;
  aoSelecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  aoFechar: () => void;
  aoUsarTextoNaExplicacao?: (texto: string) => ResultadoUsoNaExplicacao;
  t?: Translator;
}

/**
 * Mantém os traços vivos enquanto o painel está montado, mas fora do estado
 * raiz. Terminar um traço re-renderiza só este componente e o quadro.
 */
export function QuadroDaSessao(props: QuadroDaSessaoProps): ReactElement | null {
  const { h, React } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const tracos = useQuadroTracos();
  const reconhecimento = useQuadroReconhecimento();
  const [limparAoTrocar, setLimparAoTrocar] = React.useState(false);
  const chaveAnteriorRef = React.useRef(props.chaveQuestao);
  React.useEffect(() => {
    if (chaveAnteriorRef.current === props.chaveQuestao) return;
    chaveAnteriorRef.current = props.chaveQuestao;
    if (limparAoTrocar) {
      tracos.limpar();
      reconhecimento.limparTexto();
    }
  }, [props.chaveQuestao]);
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
    limparAoTrocar,
    aoAlterarLimparAoTrocar: setLimparAoTrocar,
    reconhecimentoStatus: reconhecimento.status,
    textoReconhecido: reconhecimento.texto,
    codigoErroReconhecimento: reconhecimento.codigoErro,
    aoConverterEscrita: reconhecimento.converter,
    aoAlterarTextoReconhecido: reconhecimento.alterarTexto,
    aoUsarTextoReconhecidoNaExplicacao: props.aoUsarTextoNaExplicacao,
    t,
  });
}
