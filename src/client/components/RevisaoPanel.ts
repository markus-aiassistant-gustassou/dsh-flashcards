import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { useRevisaoPanel } from '../hooks/useRevisaoPanel.ts';
import { RevisaoPanelView } from './RevisaoPanelView.ts';

export interface RevisaoPanelProps {
  ctx?: unknown;
  t?: Translator;
}

/** Liga os hooks do painel à view puramente apresentacional. */
export function RevisaoPanel(props: RevisaoPanelProps): ReactElement {
  const { h } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const model = useRevisaoPanel(props);
  return h(RevisaoPanelView, { model, t });
}
