import type { CSSProperties, ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA } from '../styles.ts';
import {
  CORES_DO_QUADRO,
  FERRAMENTAS_DO_QUADRO,
  tokenDaCor,
  type CorDoQuadro,
  type FerramentaDoQuadro,
} from '../lib/quadro.ts';

const NOMES_DAS_CORES: Readonly<Record<CorDoQuadro, string>> = Object.freeze({
  tinta: 'boardColorInk',
  azul: 'boardColorBlue',
  vermelho: 'boardColorRed',
  verde: 'boardColorGreen',
});

const NOMES_DAS_FERRAMENTAS: Readonly<Record<FerramentaDoQuadro, string>> = Object.freeze({
  escrever: 'boardToolWrite',
  mover: 'boardToolMove',
});

function estiloDeEscolha(ativo: boolean): CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '5px 9px',
    borderRadius: '999px',
    cursor: 'pointer',
    fontSize: '12px',
    fontWeight: ativo ? 600 : 400,
    color: 'inherit',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: ativo
      ? 'var(--dsw-alias-state-business-primary)'
      : 'var(--dsw-alias-border-l2, rgba(127,127,127,0.35))',
    background: ativo ? 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,0.12))' : 'transparent',
    boxShadow: ativo
      ? '0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent)'
      : 'none',
  };
}

export interface ControlesDoQuadroProps {
  cor: CorDoQuadro;
  aoSelecionarCor: (cor: CorDoQuadro) => void;
  ferramenta: FerramentaDoQuadro;
  aoSelecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  t?: Translator;
}

/** Barra de cores e ferramentas do quadro, com o estado ativo visível. */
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

  const botoesDeFerramenta = FERRAMENTAS_DO_QUADRO.map((ferramenta) => {
    const ativo = props.ferramenta === ferramenta;
    const nome = t(NOMES_DAS_FERRAMENTAS[ferramenta]);
    return h(primitives.Pill, {
      key: 'ferramenta-' + ferramenta,
      active: ativo,
      'aria-label': nome,
      'aria-pressed': ativo,
      title: nome,
      onClick: () => props.aoSelecionarFerramenta(ferramenta),
      style: estiloDeEscolha(ativo),
    }, nome);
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
    }, botoesDeCor),
    h('div', {
      role: 'group',
      'aria-label': t('boardToolGroup'),
      style: { display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' },
    }, botoesDeFerramenta));
}
