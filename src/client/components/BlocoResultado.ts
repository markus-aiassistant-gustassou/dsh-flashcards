import type { ReactElement } from 'react';
import { causaTexto, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos } from '../styles.ts';
import type { Flashcard, ProgressRecord, ResultadoRevisao } from '../types.ts';
import { defaultTag } from '../../shared/themes.ts';
import { variacaoPendenteDe } from '../lib/card-utils.ts';
import { fmtDate } from '../lib/format.ts';
import { botao, botaoClaro } from './ui.ts';

export interface BlocoResultadoProps {
  resultado: ResultadoRevisao | null;
  cards: readonly Flashcard[];
  progress: Record<string, ProgressRecord>;
  enviando: string;
  today: string;
  aoRevisarVariacao: () => void;
  aoGerarVariacao: () => void;
  aoDestravar: () => void;
  aoFechar: () => void;
  t?: Translator;
}

export function BlocoResultado(props: BlocoResultadoProps): ReactElement | null {
  const { h } = getRuntime();
  const {
    resultado, cards, progress, enviando, today,
    aoRevisarVariacao, aoGerarVariacao, aoDestravar, aoFechar,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (!resultado) return null;
  const variacaoDoResultado = variacaoPendenteDe(cards, progress, resultado.card.id);
  const titulo = resultado.ok
    ? t('resultCorrect', { date: fmtDate(resultado.nextDue, today) })
    : resultado.causa
      ? t('resultWrongCause', {
        cause: causaTexto(t, resultado.causa, 'short'),
        date: fmtDate(resultado.nextDue, today),
      })
      : t('resultWrong', { date: fmtDate(resultado.nextDue, today) });

  return h('div', { style: estilos.caixa },
    h('div', { style: estilos.subtitulo }, titulo),
    h('div', { style: estilos.meta },
      resultado.card.numero + ' · ' + (resultado.card.tag || defaultTag(resultado.card.materia, resultado.card.tema))),
    variacaoDoResultado
      ? h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          t('resultPendingVariation', { number: variacaoDoResultado.card.numero }))
      : null,
    h('div', { style: { ...estilos.linha, marginTop: '10px' } },
      variacaoDoResultado
        ? botaoClaro(t('btnReviewVariationNow'), aoRevisarVariacao)
        : botao(enviando === 'variacao' ? t('btnOpeningConversation') : t('btnGenerateVariation'), AZUL, aoGerarVariacao),
      !resultado.ok
        ? botaoClaro(enviando === 'destravar' ? t('btnOpeningConversation') : t('btnUnlockChat'), aoDestravar)
        : null,
      botaoClaro(t('btnClose'), aoFechar)));
}
