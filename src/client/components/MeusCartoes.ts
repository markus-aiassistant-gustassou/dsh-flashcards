import type { ReactElement } from 'react';
import { isLeech } from '../../shared/logic.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AMBAR_TEXTO, BORDA, estilos } from '../styles.ts';
import type { Flashcard, ProgressRecord } from '../types.ts';
import { botaoClaro } from './ui.ts';

export interface MeusCartoesProps {
  cards: readonly Flashcard[];
  progress: Record<string, ProgressRecord>;
  removeCard: (id: string) => void;
  t?: Translator;
}

export function MeusCartoes(props: MeusCartoesProps): ReactElement | null {
  const { h } = getRuntime();
  const { cards, progress, removeCard } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (!cards.length) return null;

  return h('details', { style: { marginTop: '14px' } },
    h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: 'var(--dsw-alias-label-primary, inherit)' } },
      t('extraCardsTitle', { count: cards.length })),
    cards.map((card) => h('div', {
      key: card.id,
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
    },
      h('div', { style: { fontSize: '13px' } },
        card.materia + ' · ' + (card.tag || card.tema),
        h('span', { style: { ...estilos.muted, marginLeft: '8px' } }, card.origem === 'chat' ? t('originChat') : t('originManual')),
        isLeech(progress[card.id])
          ? h('span', { style: { ...estilos.muted, marginLeft: '8px', color: AMBAR_TEXTO } }, t('badgeLeech'))
          : null),
      botaoClaro(t('btnRemove'), () => removeCard(card.id)))));
}
