import type { ReactElement } from 'react';
import type { SimuladoCustom } from '../../shared/simulado-custom.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos, VERDE, VERMELHO } from '../styles.ts';
import { letraAlternativa, resumirTentativa, type SimuladoCustomTentativa } from '../lib/simulado-attempt.ts';
import { renderizarTexto, type KatexEngine } from '../lib/math.ts';
import { AlternativasDaQuestao } from './AlternativasDaQuestao.ts';
import { botao, botaoClaro } from './ui.ts';

export interface SimuladoCustomBlocoProps {
  simulado: SimuladoCustom | null;
  carregando: boolean;
  tentativa: SimuladoCustomTentativa | null;
  iniciandoChat: boolean;
  katex: KatexEngine | null;
  selecionar: (indice: number) => void;
  minimizado?: boolean;
  alternarMinimizado?: () => void;
  confirmar: () => void;
  marcarChute: () => void;
  avancar: () => void;
  refazer: () => void;
  fechar: () => void;
  iniciarChat: () => void;
  avisoRevisao?: boolean;
  confirmandoNovo?: boolean;
  pedirGeracaoNovo?: () => void;
  cancelarGeracaoNovo?: () => void;
  gerarNovoSimulado?: () => void;
  ocultarEnunciado?: boolean;
  t?: Translator;
}

/**
 * Bloco do simulado personalizado: caixa vazia, questão com alternativas,
 * correção e resumo final. Todo o texto do chat entra como texto ou formula,
 * nunca como HTML proprio.
 */
export function SimuladoCustomBloco(props: SimuladoCustomBlocoProps): ReactElement {
  const { h, primitives, React } = getRuntime();
  const {
    simulado, carregando, tentativa, iniciandoChat, katex,
    selecionar, confirmar, avancar, refazer, fechar, iniciarChat,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const raizRef = React.useRef<HTMLDivElement | null>(null);
  /**
   * Confirmação antes de descartar o simulado atual: descartar apaga no
   * servidor, mas os cartões de questões erradas já estão na revisão.
   */
  const confirmacaoDeNovo = (): ReactElement => (
    h('div', { style: { marginTop: '10px' } },
      h('div', { style: estilos.meta }, t('customSimNewConfirmBody')),
      h('div', { style: { ...estilos.linha, marginTop: '8px' } },
        botao(t('btnNewCustomSimConfirm'), VERMELHO, () => props.gerarNovoSimulado?.()),
        botaoClaro(t('btnCancel'), () => props.cancelarGeracaoNovo?.())))
  );

  /**
   * Linha de ações do simulado: recomeçar o mesmo quando já houve resposta,
   * ou pedir a geração de um novo, com confirmação antes de descartar.
   */
  const acoesDoSimulado = (mostrarRecomecar: boolean): ReactElement => {
    if (props.confirmandoNovo) {
      return confirmacaoDeNovo();
    }
    return h('div', { style: { ...estilos.linha, marginTop: '10px' } },
      mostrarRecomecar ? botaoClaro(t('btnRestartSim'), refazer) : null,
      typeof props.alternarMinimizado === 'function'
        ? botaoClaro(t('btnMinimizeSim'), props.alternarMinimizado)
        : null,
      botaoClaro(t('btnNewCustomSim'), () => props.pedirGeracaoNovo?.()));
  };

  React.useEffect(() => {
    if (raizRef.current && typeof raizRef.current.scrollIntoView === 'function') {
      raizRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }, []);

  if (!simulado) {
    return h('div', { ref: raizRef, 'data-custom-simulado': '', style: estilos.caixa },
      h('div', { style: estilos.subtitulo }, t('customSimEmptyTitle')),
      carregando
        ? h('div', { style: estilos.meta }, t('customSimLoading'))
        : h('div', {},
            h('div', { style: estilos.meta }, t('customSimEmptyBody')),
            h(primitives.Button, {
              variant: 'primary',
              disabled: iniciandoChat,
              onClick: iniciarChat,
            }, t('btnCreateSimInChat'))));
  }

  if (props.minimizado) {
    return h('div', { ref: raizRef, 'data-custom-simulado-minimizado': '', style: estilos.caixa },
      h('div', { style: estilos.subtitulo }, simulado.titulo),
      tentativa
        ? h('div', { style: estilos.meta }, tentativa.fase === 'resumo'
            ? t('customSimFinishedTitle')
            : t('customSimProgress', { current: tentativa.indice + 1, total: simulado.questoes.length }))
        : null,
      h('div', { style: { ...estilos.linha, marginTop: '8px' } },
        botao(t('btnRestoreSim'), AZUL, () => props.alternarMinimizado?.()),
        botaoClaro(t('btnClose'), fechar)));
  }

  if (!tentativa) {
    return h('div', { ref: raizRef, 'data-custom-simulado': '', style: estilos.caixa },
      h('div', { style: estilos.meta }, t('customSimLoading')));
  }

  if (tentativa.fase === 'resumo') {
    const resumo = resumirTentativa(tentativa);
    return h('div', { ref: raizRef, 'data-custom-simulado': '', style: estilos.caixa },
      h('div', { style: estilos.subtitulo }, t('customSimFinishedTitle')),
      h('div', { style: estilos.meta }, simulado.titulo),
      h('div', { style: { ...estilos.meta, fontWeight: 600 } }, t('customSimScore', {
        hits: resumo.acertos,
        total: resumo.total,
        percent: resumo.percentual,
      })),
      h('ol', { style: { paddingLeft: '20px', margin: '10px 0 0' } },
        simulado.questoes.map((questao, indice) => {
          const resposta = tentativa.respostas[indice];
          const linhaResposta = resposta
            ? (resposta.chute === true
              ? t('customSimAnswerGuessed', { right: letraAlternativa(questao.correta) })
              : resposta.correta
                ? t('customSimAnswerRight', { letter: letraAlternativa(resposta.escolhida) })
                : t('customSimAnswerWrong', {
                  letter: letraAlternativa(resposta.escolhida),
                  right: letraAlternativa(questao.correta),
                }))
            : '';
          return h('li', { key: 'custom-sim-resultado-' + indice, style: { marginTop: '10px' } },
            h('div', { style: { fontSize: '14px', lineHeight: 1.45, whiteSpace: 'pre-wrap' } },
              ...renderizarTexto(questao.enunciado, katex)),
            h('div', {
              style: {
                fontSize: '13px',
                fontWeight: 600,
                marginTop: '3px',
                color: resposta && resposta.correta ? VERDE : VERMELHO,
              },
            }, linhaResposta));
        })),
      props.confirmandoNovo
        ? confirmacaoDeNovo()
        : h('div', { style: { ...estilos.linha, marginTop: '12px' } },
            botao(t('btnRetry'), AZUL, refazer),
            botaoClaro(t('btnNewCustomSim'), () => props.pedirGeracaoNovo?.()),
            typeof props.alternarMinimizado === 'function'
              ? botaoClaro(t('btnMinimizeSim'), props.alternarMinimizado)
              : null,
            botaoClaro(t('btnClose'), fechar)));
  }

  const questao = simulado.questoes[tentativa.indice];
  if (!questao) {
    return h('div', { ref: raizRef, 'data-custom-simulado': '', style: estilos.caixa },
      h('div', { style: estilos.muted }, t('customSimLoading')));
  }
  const respondendo = tentativa.fase === 'respondendo';
  const respostaAtual = tentativa.respostas[tentativa.indice];
  const acertou = respostaAtual ? respostaAtual.correta : false;
  const ultima = tentativa.indice + 1 >= simulado.questoes.length;

  return h('div', { ref: raizRef, 'data-custom-simulado': '', style: estilos.caixa },
    h('div', { style: estilos.subtitulo }, simulado.titulo),
    h('div', { style: estilos.meta }, t('customSimProgress', {
      current: tentativa.indice + 1,
      total: simulado.questoes.length,
    })),
    acoesDoSimulado(tentativa.respostas.length > 0),
    props.ocultarEnunciado ? null : h('div', { style: estilos.pergunta }, ...renderizarTexto(questao.enunciado, katex)),
    h(AlternativasDaQuestao, {
      alternativas: questao.alternativas,
      correta: questao.correta,
      selecionada: tentativa.selecionada,
      revelada: !respondendo,
      nome: 'custom-sim-' + simulado.id,
      aoSelecionar: selecionar,
      katex,
      t,
    }),
    respondendo
      ? h('div', { style: { ...estilos.linha, marginTop: '12px' } },
          h(primitives.Button, {
            variant: 'primary',
            disabled: tentativa.selecionada === null,
            onClick: confirmar,
          }, t('btnConfirmAnswer')))
      : h('div', {},
          h('div', {
            'aria-live': 'polite',
            style: { marginTop: '12px', fontWeight: 600, color: acertou ? VERDE : VERMELHO },
          }, respostaAtual?.chute === true
            ? t('customSimGuessedNotice')
            : acertou
              ? t('customSimCorrect')
              : t('customSimWrong', { letter: letraAlternativa(questao.correta) })),
          !acertou && props.avisoRevisao
            ? h('div', { style: { ...estilos.muted, marginTop: '4px' } }, t('customSimToReview'))
            : null,
          questao.explicacao
            ? h('div', { style: { ...estilos.resposta, marginTop: '10px' } },
                h('div', { style: { ...estilos.muted, fontWeight: 600, marginBottom: '4px' } },
                  t('customSimExplanation')),
                ...renderizarTexto(questao.explicacao, katex))
            : null,
          h('div', { style: { ...estilos.linha, marginTop: '10px' } },
            acertou ? botaoClaro(t('btnGuessed'), () => props.marcarChute()) : null,
            botao(ultima ? t('btnSeeResult') : t('btnNextQuestion'), AZUL, avancar))));
}
