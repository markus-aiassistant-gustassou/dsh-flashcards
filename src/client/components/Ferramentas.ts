import type { ChangeEventHandler, ReactElement, Ref } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';
import type { UndoSnapshot } from '../types.ts';
import { botaoAzul, botaoClaro } from './ui.ts';

export interface FerramentasProps {
  caixaSimulado: boolean;
  alternarMini: () => void;
  simuladoCustomAberto: boolean;
  alternarSimuladoCustom: () => void;
  simuladoCustomMinimizado?: boolean;
  restaurarSimuladoCustom?: () => void;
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
    caixaSimulado, alternarMini, simuladoCustomAberto, alternarSimuladoCustom,
    simuladoCustomMinimizado, restaurarSimuladoCustom,
    showForm, setShowForm,
    imagemRef, aoEscolherArquivo, last, undo,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const customMinimizado = simuladoCustomAberto && simuladoCustomMinimizado === true;
  const rotuloCustom = customMinimizado
    ? t('btnRestoreSim')
    : (simuladoCustomAberto ? t('btnCloseCustomSim') : t('btnCustomSim'));
  const aoClicarCustom = customMinimizado && typeof restaurarSimuladoCustom === 'function'
    ? restaurarSimuladoCustom
    : alternarSimuladoCustom;
  return h('div', { style: { ...estilos.linha, marginTop: '14px' } },
    botaoAzul(rotuloCustom, aoClicarCustom),
    botaoClaro(caixaSimulado ? t('btnCloseMiniTest') : t('btnMiniTest'), alternarMini),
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
