import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA } from '../styles.ts';
import {
  CORES_DO_QUADRO,
  tokenDaCor,
  type CorDoQuadro,
} from '../lib/quadro.ts';
import { estiloDeEscolha } from './ui.ts';

const NOMES_DAS_CORES: Readonly<Record<CorDoQuadro, string>> = Object.freeze({
  tinta: 'boardColorInk',
  azul: 'boardColorBlue',
  vermelho: 'boardColorRed',
  verde: 'boardColorGreen',
});

export interface ControlesDoQuadroProps {
  cor: CorDoQuadro;
  aoSelecionarCor: (cor: CorDoQuadro) => void;
  t?: Translator;
}

/** Barra de cores do quadro, com o estado ativo visível. */
export function ControlesDoQuadro(props: ControlesDoQuadroProps): ReactElement {
  const { h, primitives } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const botoesDeCor = CORES_DO_QUADRO.map((cor) => {
    const ativo = props.cor === cor;
    const nome = t(NOMES_DAS_CORES[cor]);
    return h(primitives.Pill, {
      key: 'cor-' + cor,
      active: ativo,
      'aria-label': nome,
      'aria-pressed': ativo,
      title: nome,
      onClick: () => props.aoSelecionarCor(cor),
      style: estiloDeEscolha(ativo),
    },
    h('span', {
      'aria-hidden': 'true',
      style: {
        display: 'inline-block',
        width: '14px',
        height: '14px',
        borderRadius: '50%',
        background: 'var(' + tokenDaCor(cor) + ')',
        border: BORDA,
        boxSizing: 'border-box',
      },
    }),
    nome);
  });

  return h('div', {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '10px',
      alignItems: 'center',
    },
  },
    h('div', {
      role: 'group',
      'aria-label': t('boardColorGroup'),
      style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' },
    }, botoesDeCor));
}
