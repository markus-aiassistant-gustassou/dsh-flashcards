import type { ReactElement } from 'react';
import { CAUSAS } from '../../shared/causas.ts';
import { resumirSimulado } from '../../shared/logic.ts';
import { defaultTag } from '../../shared/themes.ts';
import { areaTexto, causaTexto, contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AMBAR_TEXTO, AZUL, estilos, VERDE, VERMELHO } from '../styles.ts';
import type { Flashcard, SimuladoState } from '../types.ts';
import { formatarSegundos } from '../lib/format.ts';
import { quantasLacunas, renderizarTexto, trechosDoEnunciado, type KatexEngine } from '../lib/math.ts';
import { ImagemDoCartao } from './ImagemDoCartao.ts';
import { botao, botaoClaro } from './ui.ts';

export interface SimuladoBlocoProps {
  simulado: SimuladoState | null;
  cards: readonly Flashcard[];
  katex: KatexEngine | null;
  revelarSimulado: () => void;
  pularSimulado: () => void;
  proximaSimulado: () => void;
  marcarSimulado: (ok: boolean, causa?: string) => void;
  iniciarSimulado: () => void;
  fecharSimulado: () => void;
  lacunasVisiveis: boolean;
  setLacunasVisiveis: (value: boolean) => void;
  minimizado?: boolean;
  alternarMinimizado?: () => void;
  quadroAberto: boolean;
  alternarQuadro: () => void;
  t?: Translator;
}

export function SimuladoBloco(props: SimuladoBlocoProps): ReactElement | null {
  const { h, primitives } = getRuntime();
  const {
    simulado, cards, katex, revelarSimulado, pularSimulado, proximaSimulado,
    marcarSimulado, iniciarSimulado, fecharSimulado, lacunasVisiveis, setLacunasVisiveis,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (!simulado) return null;
  const botaoQuadro = botaoClaro(
    props.quadroAberto ? t('btnCloseBoard') : t('btnOpenBoard'),
    props.alternarQuadro,
  );
  const botaoMinimizar = typeof props.alternarMinimizado === 'function'
    ? botaoClaro(t('btnMinimizeSim'), props.alternarMinimizado)
    : null;
  const resumoS = resumirSimulado(simulado, cards);

  const cardSimulado = simulado.fase !== 'resumo'
    ? (cards.find((candidato) => candidato.id === simulado.itens[simulado.indice]) || null)
    : null;

  const rotuloSimulado = (() => {
    if (!simulado) return '';
    const partes: string[] = [];
    const filtros = simulado.filtros || {};
    if (filtros.tema) partes.push(filtros.tema);
    if (filtros.materia) partes.push(filtros.materia);
    if (filtros.area) partes.push(areaTexto(t, filtros.area));
    if (filtros.status === 'atencao') partes.push(t('simFilterAttention'));
    if (filtros.status === 'empacotados') partes.push(t('simFilterStuck'));
    if (simulado.livre) partes.push(t('simFilterFree'));
    return partes.join(' · ');
  })();

  if (props.minimizado) {
    return h('div', { 'data-simulado-minimizado': '', style: estilos.caixa },
      h('div', { style: { ...estilos.meta, display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } },
        h('span', {}, simulado.fase === 'resumo'
          ? t('simFinishedTitle')
          : t('simProgress', { current: simulado.indice + 1, total: simulado.itens.length })),
        h('span', {
          style: { fontWeight: 600, color: simulado.restante <= 15 ? VERMELHO : AZUL },
          'aria-live': 'off',
        }, formatarSegundos(simulado.restante))),
      rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
      h('div', { style: { ...estilos.linha, marginTop: '8px' } },
        botao(t('btnRestoreSim'), AZUL, () => props.alternarMinimizado?.()),
        botaoClaro(t('btnClose'), fecharSimulado),
        botaoQuadro));
  }

  if (simulado.fase === 'resumo') {
    return h('div', { style: estilos.caixa },
      h('div', { style: estilos.subtitulo }, t('simFinishedTitle')),
      rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
      simulado.livre
        ? h('div', { style: { ...estilos.muted, color: AMBAR_TEXTO, fontWeight: 600, marginTop: '4px' } },
            t('simFreeWarning'))
        : null,
      h('div', { style: estilos.meta },
        contar(t, resumoS.acertos, 'hitOne', 'hitMany')
        + ' · ' + contar(t, resumoS.erros, 'missOne', 'missMany')
        + ' · ' + contar(t, resumoS.puladas, 'simSkippedOne', 'simSkippedMany')
        + (resumoS.naoAlcancadas > 0 ? ' · ' + t('simNotReached', { count: resumoS.naoAlcancadas }) : '')
        + ' · ' + t('simTotalTime', { time: formatarSegundos(resumoS.totalSegundos) })
        + ' · ' + t('simAverageTime', { time: formatarSegundos(resumoS.mediaSegundos) })),
      resumoS.porMateria.map((row) => h('div', {
        key: row.materia,
        style: { ...estilos.meta, marginTop: '4px' },
      }, t('simPerSubject', {
        materia: row.materia,
        hits: row.acertos,
        misses: row.erros,
        skipped: row.puladas,
      }))),
      h('div', { style: { marginTop: '8px' } },
        resumoS.itens.map((item) => h('div', {
          key: item.cardId,
          style: { ...estilos.muted, marginTop: '3px' },
        }, (item.numero || t('simItemFallback')) + ' · ' + item.materia + ' · '
          + (item.ok === true
            ? t('simAnswerCorrect')
            : item.ok === false
              ? (item.causa
                ? t('simAnswerWrongCause', { cause: causaTexto(t, item.causa, 'short') })
                : t('simAnswerWrong'))
              : item.pulada ? t('simAnswerSkipped') : t('simAnswerNotReached'))
          + ' · ' + formatarSegundos(item.segundos)
          + (item.esgotado ? t('simTimeUp') : '')))),
      h('div', { style: { ...estilos.linha, marginTop: '10px' } },
        botao(t('btnNewSim'), AZUL, iniciarSimulado),
        botaoMinimizar,
        botaoClaro(t('btnClose'), fecharSimulado)));
  }

  const conteudo = cardSimulado
    ? h('div', {},
        h('div', { style: estilos.meta }, cardSimulado.materia + ' · ' + cardSimulado.numero),
        h('div', { style: estilos.tag }, cardSimulado.tag || defaultTag(cardSimulado.materia, cardSimulado.tema)),
        h(ImagemDoCartao, { imagem: cardSimulado.imagem, t }),
        h('div', { style: estilos.pergunta },
          ...trechosDoEnunciado(cardSimulado.pergunta, katex, lacunasVisiveis || simulado.fase !== 'pergunta', 'simulado')),
        simulado.fase === 'pergunta'
          ? h('div', { style: estilos.linha },
              quantasLacunas(cardSimulado.pergunta) > 0 && !lacunasVisiveis
                ? botaoClaro(quantasLacunas(cardSimulado.pergunta) === 1 ? t('btnShowGapOne') : t('btnShowGapMany'),
                    () => setLacunasVisiveis(true))
                : null,
              botao(t('btnShowAnswer'), AZUL, revelarSimulado),
              botaoClaro(t('btnSkip'), pularSimulado),
              botaoQuadro)
          : h('div', {},
              h('div', { style: estilos.resposta }, ...renderizarTexto(cardSimulado.resposta, katex)),
              simulado.fase === 'marcado'
                ? h('div', { style: { ...estilos.linha, marginTop: '10px' } },
                    botao(simulado.indice + 1 >= simulado.itens.length ? t('btnShowSummary') : t('btnNextQuestion'), AZUL, proximaSimulado),
                    botaoQuadro)
                : h('div', { style: estilos.motivo },
                    h('span', { style: estilos.muted }, t('simHowWasIt')),
                    botao(t('btnCorrect'), VERDE, () => marcarSimulado(true)),
                    CAUSAS.map((causa) => h(primitives.Button, {
                      key: causa,
                      variant: 'outline',
                      size: 'sm',
                      title: causaTexto(t, causa, 'title'),
                      onClick: () => marcarSimulado(false, causa),
                    }, causaTexto(t, causa, 'label'))),
                    botaoClaro(t('btnSkip'), pularSimulado),
                    botaoQuadro)))
    : h('div', {},
        h('div', { style: estilos.muted }, t('simRemovedCard')),
        h('div', { style: { ...estilos.linha, marginTop: '8px' } }, botaoClaro(t('btnSkip'), pularSimulado)));

  return h('div', { style: estilos.caixa },
    h('div', { style: { ...estilos.meta, display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } },
      h('span', {}, t('simProgress', { current: simulado.indice + 1, total: simulado.itens.length })),
      h('span', {
        style: { fontWeight: 600, color: simulado.restante <= 15 ? VERMELHO : AZUL },
        'aria-live': 'off',
      }, formatarSegundos(simulado.restante)),
      botaoMinimizar),
    rotuloSimulado ? h('div', { style: estilos.muted }, rotuloSimulado) : null,
    conteudo);
}
