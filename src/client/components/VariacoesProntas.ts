import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, BORDA, estilos } from '../styles.ts';
import type { VariacaoPendente } from '../hooks/usePanelDerived.ts';
import { botaoClaro } from './ui.ts';

export interface VariacoesProntasProps {
  variacoesForaDoTeto: readonly VariacaoPendente[];
  onReviewNow: () => void;
  t?: Translator;
}

export function VariacoesProntas(props: VariacoesProntasProps): ReactElement | null {
  const { h } = getRuntime();
  const { variacoesForaDoTeto, onReviewNow } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (variacoesForaDoTeto.length === 0) return null;
  return h('details', { open: true, style: { marginTop: '14px' } },
    h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
      t('variationsReadyTitle', { count: variacoesForaDoTeto.length })),
    h('div', { style: { ...estilos.muted, marginTop: '6px' } },
      t('variationsReadyHint')),
    variacoesForaDoTeto.map((item) => h('div', {
      key: item.card.id,
      style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '8px 0', borderBottom: BORDA },
    },
      h('div', { style: { fontSize: '13px' } },
        item.card.numero + ' · ' + (item.card.tag || item.card.tema),
        h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
          t('fromCard', { number: item.pai ? item.pai.numero : t('cardRemoved') }))),
      botaoClaro(t('btnReviewNowCaps'), onReviewNow))));
}
