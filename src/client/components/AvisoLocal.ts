import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AMBAR_TEXTO } from '../styles.ts';
import type { SavedMode } from '../types.ts';

export interface AvisoLocalProps {
  saved: SavedMode;
  localSaveOk: boolean;
  t?: Translator;
}

// Quando o host nao responde, o progresso fica so no navegador.
export function AvisoLocal(props: AvisoLocalProps): ReactElement | null {
  const { h } = getRuntime();
  const { saved, localSaveOk } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (saved !== 'local') return null;
  return h('div', {
    role: 'alert',
    style: {
      marginTop: '10px',
      border: '1px solid var(--dsw-alias-state-warn-primary)',
      borderRadius: '10px',
      background: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent)',
      padding: '10px 12px',
      fontSize: '13px',
      lineHeight: 1.45,
    },
  },
    h('div', { style: { fontWeight: 600, color: AMBAR_TEXTO, marginBottom: '4px' } },
      t('localModeTitle')),
    h('div', {},
      localSaveOk
        ? t('localModeNoSave')
        : t('localModeNoLocal')));
}
