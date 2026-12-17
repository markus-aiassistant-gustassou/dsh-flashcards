import type { ReactElement } from 'react';
import { dominantCause, LEECH_AT } from '../../shared/logic.ts';
import { causaTexto, contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AMBAR_TEXTO, BORDA, estilos } from '../styles.ts';
import type { Flashcard, ProgressRecord } from '../types.ts';
import { botaoClaro } from './ui.ts';

export interface BlocoEmpacotadosProps {
  leeches: readonly { card: Flashcard; rec: ProgressRecord }[];
  startSmallCard: (card: Flashcard) => void;
  pedirRemoveCard: (cardId: string) => void;
  t?: Translator;
}

export function BlocoEmpacotados(props: BlocoEmpacotadosProps): ReactElement | null {
  const { h } = getRuntime();
  const { leeches, startSmallCard, pedirRemoveCard } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (!leeches.length) return null;
  return h('details', { open: true, style: { marginTop: '14px' } },
    h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AMBAR_TEXTO } },
      t('rewriteTitle', { count: leeches.length })),
    h('div', { style: { ...estilos.muted, marginTop: '6px' } },
      t('rewriteHint', { count: LEECH_AT })),
    leeches.map((item) => {
      const dominante = dominantCause(item.rec);
      return h('div', {
        key: item.card.id,
        style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
      },
        h('div', { style: { fontSize: '13px' } },
          item.card.materia + ' · ' + item.card.numero + ' ' + (item.card.tag || item.card.tema),
          h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
            contar(t, item.rec.streak, 'streakErrorOne', 'streakErrorMany')
            + (dominante ? ' · ' + causaTexto(t, dominante, 'short') : ''))),
        h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
          botaoClaro(t('btnCreateSmall'), () => startSmallCard(item.card)),
          botaoClaro(t('btnRemove'), () => pedirRemoveCard(item.card.id))));
    }));
}
