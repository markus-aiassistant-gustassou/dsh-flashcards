import type { ChangeEventHandler, ReactElement, Ref } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';
import type { UndoSnapshot } from '../types.ts';
import { botaoClaro } from './ui.ts';

export interface FerramentasProps {
  caixaSimulado: boolean;
  setCaixaSimulado: (value: boolean) => void;
  showForm: boolean;
  setShowForm: (value: boolean) => void;
  imagemRef: Ref<HTMLInputElement>;
  aoEscolherArquivo: ChangeEventHandler<HTMLInputElement>;
  last: UndoSnapshot | null;
  undo: () => void;
  t?: Translator;
}

export function Ferramentas(props: FerramentasProps): ReactElement {
  const { h } = getRuntime();
  const {
    caixaSimulado, setCaixaSimulado, showForm, setShowForm,
    imagemRef, aoEscolherArquivo, last, undo,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  return h('div', { style: { ...estilos.linha, marginTop: '14px' } },
    botaoClaro(caixaSimulado ? t('btnCloseMiniTest') : t('btnMiniTest'), () => setCaixaSimulado(!caixaSimulado)),
    botaoClaro(showForm ? t('btnCloseForm') : t('btnNewDifficulty'), () => setShowForm(!showForm)),
    h('input', {
      ref: imagemRef,
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp',
      onChange: aoEscolherArquivo,
      style: { display: 'none' },
    }),
    last ? botaoClaro(t('btnUndoLast'), undo) : null
  );
}
