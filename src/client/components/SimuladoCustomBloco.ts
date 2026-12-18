import type { CSSProperties, ReactElement } from 'react';
import type { SimuladoCustom } from '../../shared/simulado-custom.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos, VERDE, VERMELHO } from '../styles.ts';
import { letraAlternativa, resumirTentativa, type SimuladoCustomTentativa } from '../lib/simulado-attempt.ts';
import { renderizarTexto, type KatexEngine } from '../lib/math.ts';
import { botao, botaoClaro } from './ui.ts';

const BORDA_NEUTRA = 'var(--dsw-alias-border-l2, rgba(127,127,127,0.35))';
const FUNDO_AZUL = 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent)';
const FUNDO_VERDE = 'color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent)';
const FUNDO_VERMELHO = 'color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent)';

export interface SimuladoCustomBlocoProps {
  simulado: SimuladoCustom | null;
  carregando: boolean;
  tentativa: SimuladoCustomTentativa | null;
  iniciandoChat: boolean;
  katex: KatexEngine | null;
  selecionar: (indice: number) => void;
  confirmar: () => void;
  avancar: () => void;
  refazer: () => void;
  fechar: () => void;
  iniciarChat: () => void;
  quadroAberto: boolean;
  alternarQuadro: () => void;
  avisoRevisao?: boolean;
  t?: Translator;
}

interface EstiloAlternativa {
  borderColor: string;
  background: string;
}

function estiloDaAlternativa(
  indice: number,
  tentativa: SimuladoCustomTentativa,
  correta: number,
): EstiloAlternativa {
  if (tentativa.fase === 'respondendo') {
    return tentativa.selecionada === indice
      ? { borderColor: AZUL, background: FUNDO_AZUL }
      : { borderColor: BORDA_NEUTRA, background: 'transparent' };
  }
  if (indice === correta) return { borderColor: VERDE, background: FUNDO_VERDE };
  if (indice === tentativa.selecionada) return { borderColor: VERMELHO, background: FUNDO_VERMELHO };
  return { borderColor: BORDA_NEUTRA, background: 'transparent' };
}

function estiloLinhaAlternativa(base: EstiloAlternativa, desabilitada: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '8px',
    padding: '10px 12px',
    marginTop: '6px',
    borderRadius: '8px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: base.borderColor,
    background: base.background,
    cursor: desabilitada ? 'default' : 'pointer',
    lineHeight: 1.45,
    fontSize: '14px',
  };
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
  const botaoQuadro = botaoClaro(
    props.quadroAberto ? t('btnCloseBoard') : t('btnOpenBoard'),
    props.alternarQuadro,
  );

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
            ? (resposta.correta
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
      h('div', { style: { ...estilos.linha, marginTop: '12px' } },
        botao(t('btnRetry'), AZUL, refazer),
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
    h('div', { style: estilos.pergunta }, ...renderizarTexto(questao.enunciado, katex)),
    h('fieldset', { style: { borderWidth: 0, borderStyle: 'none', padding: 0, margin: 0 } },
      h('legend', { style: { ...estilos.muted, padding: 0, marginBottom: '2px' } }, t('customSimAlternatives')),
      questao.alternativas.map((alternativa, indice) => {
        const estilo = estiloDaAlternativa(indice, tentativa, questao.correta);
        return h('label', {
          key: 'custom-sim-alt-' + indice,
          style: estiloLinhaAlternativa(estilo, !respondendo),
        },
          h('input', {
            type: 'radio',
            name: 'custom-sim-' + simulado.id,
            checked: tentativa.selecionada === indice,
            disabled: !respondendo,
            onChange: () => selecionar(indice),
            style: { marginTop: '3px' },
          }),
          h('span', { style: { fontWeight: 600, minWidth: '18px' } }, letraAlternativa(indice) + '.'),
          h('span', { style: { whiteSpace: 'pre-wrap' } }, ...renderizarTexto(alternativa, katex)));
      })),
    respondendo
      ? h('div', { style: { ...estilos.linha, marginTop: '12px' } },
          h(primitives.Button, {
            variant: 'primary',
            disabled: tentativa.selecionada === null,
            onClick: confirmar,
          }, t('btnConfirmAnswer')),
          botaoQuadro)
      : h('div', {},
          h('div', {
            'aria-live': 'polite',
            style: { marginTop: '12px', fontWeight: 600, color: acertou ? VERDE : VERMELHO },
          }, acertou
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
            botao(ultima ? t('btnSeeResult') : t('btnNextQuestion'), AZUL, avancar),
            botaoQuadro)));
}
