import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { useQuadroTracos } from '../hooks/useQuadroTracos.ts';
import { useQuadroReconhecimento } from '../hooks/useQuadroReconhecimento.ts';
import type { CorDoQuadro, FerramentaDoQuadro, TracoDoQuadro } from '../lib/quadro.ts';
import { getRuntime } from '../runtime.ts';
import type { CamposSessaoQuadro, SecaoQuadroSessao } from '../../shared/sessao-painel.ts';
import { estilos } from '../styles.ts';
import { QuadroDeAnotacoes } from './QuadroDeAnotacoes.ts';
import type { ResultadoUsoNaExplicacao } from './ReconhecimentoDoQuadro.ts';
import { botaoClaro } from './ui.ts';

export interface QuadroDaSessaoProps {
  aberto: boolean;
  minimizado: boolean;
  emSimulado: boolean;
  chaveQuestao: string;
  cor: CorDoQuadro;
  ferramenta: FerramentaDoQuadro;
  aoSelecionarCor: (cor: CorDoQuadro) => void;
  aoSelecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  aoMinimizar: () => void;
  aoExpandir: () => void;
  enunciadoFixo: boolean;
  aoSelecionarEnunciadoFixo: (valor: boolean) => void;
  aoUsarTextoNaExplicacao?: (texto: string) => ResultadoUsoNaExplicacao;
  sessaoQuadroInicial?: SecaoQuadroSessao | null;
  sessaoQuadroRemota?: SecaoQuadroSessao | null;
  aoSalvarSessaoQuadro?: (campos: CamposSessaoQuadro) => void;
  t?: Translator;
}

/**
 * Mantém os traços vivos enquanto o painel está montado, mas fora do estado
 * raiz. Terminar um traço re-renderiza só este componente e o quadro. O
 * retrato salvo restaura traços e texto na abertura e grava cada mudança.
 */
export function QuadroDaSessao(props: QuadroDaSessaoProps): ReactElement | null {
  const { h, React } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const inicial = props.sessaoQuadroInicial ?? null;
  const inicialAplicavel = inicial !== null
    && (inicial.chaveQuestao === props.chaveQuestao || !inicial.limparAoTrocar)
    ? inicial
    : null;
  const tracos = useQuadroTracos(inicialAplicavel?.tracos ?? []);
  const reconhecimento = useQuadroReconhecimento(inicialAplicavel?.textoReconhecido ?? '');
  const [limparAoTrocar, setLimparAoTrocar] = React.useState(inicial?.limparAoTrocar ?? false);
  const chaveAnteriorRef = React.useRef(props.chaveQuestao);
  const tocouRef = React.useRef(false);
  const remotaAplicadaRef = React.useRef(false);
  const montouRef = React.useRef(false);

  React.useEffect(() => {
    if (chaveAnteriorRef.current === props.chaveQuestao) return;
    chaveAnteriorRef.current = props.chaveQuestao;
    if (limparAoTrocar) {
      tracos.limpar();
      reconhecimento.limparTexto();
    }
  }, [props.chaveQuestao]);

  React.useEffect(() => {
    const remota = props.sessaoQuadroRemota;
    if (!remota || remotaAplicadaRef.current || tocouRef.current) return;
    if (remota.salvoEm <= (inicial?.salvoEm ?? '')) return;
    if (remota.chaveQuestao !== props.chaveQuestao && remota.limparAoTrocar) return;
    remotaAplicadaRef.current = true;
    tracos.definir(remota.tracos);
    setLimparAoTrocar(remota.limparAoTrocar);
    reconhecimento.definirTexto(remota.textoReconhecido);
  }, [props.sessaoQuadroRemota]);

  React.useEffect(() => {
    if (!montouRef.current) {
      montouRef.current = true;
      return;
    }
    if (typeof props.aoSalvarSessaoQuadro === 'function') {
      props.aoSalvarSessaoQuadro({
        chaveQuestao: props.chaveQuestao,
        limparAoTrocar,
        textoReconhecido: reconhecimento.texto,
        tracos: tracos.tracos,
      });
    }
  }, [tracos.tracos, limparAoTrocar, reconhecimento.texto, props.chaveQuestao]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined;
    const aoSair = (): void => {
      if (typeof props.aoSalvarSessaoQuadro === 'function') {
        props.aoSalvarSessaoQuadro({
          chaveQuestao: props.chaveQuestao,
          limparAoTrocar,
          textoReconhecido: reconhecimento.texto,
          tracos: tracos.tracos,
        });
      }
    };
    window.addEventListener('pagehide', aoSair);
    return () => {
      if (typeof window.removeEventListener === 'function') window.removeEventListener('pagehide', aoSair);
    };
  }, [tracos.tracos, reconhecimento.texto, limparAoTrocar, props.chaveQuestao]);

  const adicionarTraco = (traco: TracoDoQuadro): void => {
    tocouRef.current = true;
    tracos.adicionar(traco);
  };
  const desfazerTraco = (): void => {
    tocouRef.current = true;
    tracos.desfazer();
  };
  const limparTracos = (): void => {
    tocouRef.current = true;
    tracos.limpar();
  };
  const alterarTexto = (texto: string): void => {
    tocouRef.current = true;
    reconhecimento.alterarTexto(texto);
  };

  const mostrarBarrinha = (props.aberto && props.minimizado) || (!props.aberto && props.emSimulado);
  if (mostrarBarrinha) {
    return h('div', {
      'data-quadro-minimizado': '',
      style: { ...estilos.caixa, marginTop: '12px' },
    },
      h('div', {
        style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' },
      },
        h('div', { style: { ...estilos.subtitulo, marginBottom: 0 } }, t('boardTitle')),
        botaoClaro(t('btnOpenBoard'), props.aoExpandir)));
  }
  if (!props.aberto) return null;
  return h(QuadroDeAnotacoes, {
    tracos: tracos.tracos,
    cor: props.cor,
    aoSelecionarCor: props.aoSelecionarCor,
    ferramenta: props.ferramenta,
    aoSelecionarFerramenta: props.aoSelecionarFerramenta,
    aoTerminarTraco: adicionarTraco,
    aoDesfazer: desfazerTraco,
    aoLimpar: limparTracos,
    aoMinimizar: props.aoMinimizar,
    enunciadoFixo: props.enunciadoFixo,
    aoSelecionarEnunciadoFixo: props.aoSelecionarEnunciadoFixo,
    limparAoTrocar,
    aoAlterarLimparAoTrocar: setLimparAoTrocar,
    reconhecimentoStatus: reconhecimento.status,
    textoReconhecido: reconhecimento.texto,
    codigoErroReconhecimento: reconhecimento.codigoErro,
    aoConverterEscrita: reconhecimento.converter,
    aoAlterarTextoReconhecido: alterarTexto,
    aoUsarTextoReconhecidoNaExplicacao: props.aoUsarTextoNaExplicacao,
    t,
  });
}
