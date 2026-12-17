import type { ReactElement } from 'react';
import { config } from '../../shared/config.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA, estilos } from '../styles.ts';

const DAILY_LIMIT_OPTIONS: readonly number[] = config.daily.options;

export interface ModoProps {
  mode: boolean;
  modeLoaded: boolean;
  dailyLimit: number;
  changeLimit: (value: number) => void;
  t?: Translator;
}

export function Modo(props: ModoProps): ReactElement {
  const { h, primitives } = getRuntime();
  const { mode, modeLoaded, dailyLimit, changeLimit } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  // Um teto gravado fora dos chips ganha um chip proprio.
  const opcoes = DAILY_LIMIT_OPTIONS.includes(dailyLimit)
    ? DAILY_LIMIT_OPTIONS
    : DAILY_LIMIT_OPTIONS.concat([dailyLimit]);
  return h('div', { style: { ...estilos.caixa, marginTop: '12px' } },
    h('div', { style: { ...estilos.muted } },
      modeLoaded
        ? (mode ? t('modeOn') : t('modeOff'))
        : t('modeChecking')),
    h('div', { style: { ...estilos.muted, marginTop: '12px', paddingTop: '10px', borderTop: BORDA } },
      t('reviewsPerDay')),
    h('div', { style: { ...estilos.linha, marginTop: '6px' } },
      opcoes.map((valor) => h(primitives.Pill, {
        key: valor,
        onClick: () => changeLimit(valor),
        active: dailyLimit === valor,
        'aria-pressed': dailyLimit === valor,
        title: t('dailyLimitTitle', { count: valor }),
      }, String(valor)))),
    h('div', { style: { ...estilos.muted, marginTop: '6px' } },
      t('dailyLimitNote'))
  );
}
