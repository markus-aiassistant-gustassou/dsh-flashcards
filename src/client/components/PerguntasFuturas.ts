import type { ReactElement } from 'react';
import { normalizeRecord } from '../../shared/logic.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA, estilos, TEXTO } from '../styles.ts';
import type { Flashcard, ProgressRecord } from '../types.ts';
import type { UpcomingEntry } from '../lib/card-utils.ts';
import { diasEntre, fmtDate, plural } from '../lib/format.ts';
import { botaoClaro } from './ui.ts';

export interface PerguntasFuturasProps {
  upcoming: readonly UpcomingEntry<Flashcard>[];
  mostrarTodasFuturas: boolean;
  setMostrarTodasFuturas: (value: boolean) => void;
  today: string;
  progress: Record<string, ProgressRecord>;
  adiantarUma: (cardId?: string) => unknown;
  t?: Translator;
}

export function PerguntasFuturas(props: PerguntasFuturasProps): ReactElement | null {
  const { h } = getRuntime();
  const { upcoming, mostrarTodasFuturas, setMostrarTodasFuturas, today, progress, adiantarUma } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (!upcoming.length) return null;
  const futurasVisiveis = mostrarTodasFuturas ? upcoming : upcoming.slice(0, 24);
  return h('details', { style: { marginTop: '14px' } },
    h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TEXTO } },
      t('futureQuestionsTitle', { count: upcoming.length })),
    h('div', { style: { ...estilos.muted, marginTop: '6px' } },
      t('futureQuestionsHint')),
    futurasVisiveis.map((item) => {
      const rec = normalizeRecord(progress[item.card.id]);
      const respondidaHoje = rec.answeredOn === today;
      const dias = diasEntre(today, item.nextDue);
      const quando = dias !== null && dias > 0
        ? fmtDate(item.nextDue, today) + ' (' + t('relativeInDays', {
          days: plural(dias, t('dayOne'), t('dayMany')),
        }) + ')'
        : fmtDate(item.nextDue, today);
      return h('div', {
        key: item.card.id,
        style: {
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          gap: '10px', padding: '8px 0', borderBottom: BORDA, flexWrap: 'wrap',
        },
      },
        h('div', { style: { fontSize: '13px' } },
          quando + ' · ' + item.card.materia + ' · ' + item.card.numero + ' '
          + (item.card.tag || item.card.tema)),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
          respondidaHoje
            ? h('span', { style: { ...estilos.muted, fontSize: '12px' } }, t('answeredTodayBadge'))
            : null,
          botaoClaro(t('btnAnswerNow'), () => { void adiantarUma(item.card.id); })));
    }),
    upcoming.length > 24
      ? h('div', { style: { marginTop: '8px' } },
          botaoClaro(
            mostrarTodasFuturas ? t('btnShowLess') : t('btnShowAllFuture', { count: upcoming.length }),
            () => setMostrarTodasFuturas(!mostrarTodasFuturas),
          ))
      : null);
}
