import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';

export interface ModaisDeConfirmacaoProps {
  removerAberto: boolean;
  aoFecharRemover: () => void;
  aoConfirmarRemover: () => void;
  fundirAberto: boolean;
  fundirDe: string;
  fundirPara: string;
  aoFecharFundir: () => void;
  aoConfirmarFundir: () => void;
  t?: Translator;
}

/** Modais de confirmação de remover cartão e de fundir temas, no fim do painel. */
export function ModaisDeConfirmacao(props: ModaisDeConfirmacaoProps): ReactElement {
  const { h, primitives } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const rodape = (aoFechar: () => void, aoConfirmar: () => void, rotuloConfirmar: string): ReactElement =>
    h('div', { style: { ...estilos.linha, justifyContent: 'flex-end' } },
      h(primitives.Button, { variant: 'outline', size: 'sm', onClick: aoFechar }, t('btnCancel')),
      h(primitives.Button, { variant: 'primary', size: 'sm', onClick: aoConfirmar }, rotuloConfirmar));
  return h('div', null,
    h(primitives.Modal, {
      open: props.removerAberto,
      onClose: props.aoFecharRemover,
      title: t('removeCardTitle'),
      closeLabel: t('btnClose'),
      tone: 'warning',
      footer: rodape(props.aoFecharRemover, props.aoConfirmarRemover, t('btnRemoveConfirm')),
    }, h('p', { style: { margin: 0 } }, t('removeCardBody'))),
    h(primitives.Modal, {
      open: props.fundirAberto,
      onClose: props.aoFecharFundir,
      title: t('mergeModalTitle'),
      closeLabel: t('btnClose'),
      tone: 'warning',
      footer: rodape(props.aoFecharFundir, props.aoConfirmarFundir, t('btnMergeAction')),
    }, h('p', { style: { margin: 0, whiteSpace: 'pre-wrap' } },
      props.fundirAberto ? t('mergeModalBody', { from: props.fundirDe, to: props.fundirPara }) : '')));
}
