import type { ReactElement } from 'react';
import { CONSTANCIA_OPCOES } from '../../shared/logic.ts';
import { contar, defaultT, palavra, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos } from '../styles.ts';
import type { ConstanciaView, EvolucaoView } from '../types.ts';
import { fmtDate } from '../lib/format.ts';
import { corDaConstancia } from './ui.ts';

export interface ConstanciaProps {
  faixaConstancia: ConstanciaView;
  faixaDias: number;
  setFaixaDias: (dias: number) => void;
  today: string;
  evolucao: EvolucaoView | null;
  t?: Translator;
}

export function Constancia(props: ConstanciaProps): ReactElement {
  const { h, primitives } = getRuntime();
  const { faixaConstancia, faixaDias, setFaixaDias, today, evolucao } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const maiorDia = faixaConstancia.dias.reduce((maior, dia) => (dia.count > maior ? dia.count : maior), 0);
  const rotuloSequencia = faixaConstancia.sequencia > 0
    ? contar(t, faixaConstancia.sequencia, 'sequenceDaysOne', 'sequenceDaysMany')
    : t('noSequence');
  const resumoConstancia = t('constanciaAria', {
    days: faixaConstancia.janela,
    reviews: contar(t, faixaConstancia.total, 'reviewOne', 'reviewMany'),
    sequence: rotuloSequencia,
  });

  return h('div', { style: { marginTop: '10px' } },
    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' } },
      h('span', { style: { ...estilos.muted, fontWeight: 600 } },
        t('constanciaTitle', {
          reviews: contar(t, faixaConstancia.total, 'reviewOne', 'reviewMany'),
          days: faixaConstancia.janela,
        })),
      h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
        h('span', { style: estilos.muted }, rotuloSequencia),
        h('span', { style: { display: 'inline-flex', gap: '4px' } },
          CONSTANCIA_OPCOES.map((dias) => h(primitives.Pill, {
            key: 'constancia-' + dias,
            onClick: () => setFaixaDias(dias),
            active: faixaDias === dias,
            'aria-pressed': faixaDias === dias,
            title: t('constanciaWindowTitle', { days: dias }),
          }, String(dias)))))),
    faixaConstancia.semHistorico
      ? h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          t('constanciaNoHistory'))
      : h('div', {
          role: 'img',
          'aria-label': resumoConstancia,
          style: { display: 'flex', gap: '2px', marginTop: '6px' },
        }, faixaConstancia.dias.map((dia) => h('div', {
            key: 'dia-' + dia.date,
            title: t('constanciaDayTitle', {
              date: fmtDate(dia.date, today),
              reviews: contar(t, dia.count, 'reviewOne', 'reviewMany'),
            }),
            style: {
              flex: '1 1 0',
              minWidth: '2px',
              height: '12px',
              borderRadius: '2px',
              background: corDaConstancia(dia.count, maiorDia),
              outline: dia.date === today ? '1px solid ' + AZUL : 'none',
              outlineOffset: '-1px',
            },
          }))),
    evolucao && evolucao.temAtual
      ? h('div', { style: { ...estilos.muted, marginTop: '5px' } },
          t('evolutionWeek', {
            hits: evolucao.estaSemana.h,
            hitWord: palavra(t, evolucao.estaSemana.h, 'wordHitOne', 'wordHitMany'),
            misses: evolucao.estaSemana.m,
            missWord: palavra(t, evolucao.estaSemana.m, 'wordMissOne', 'wordMissMany'),
          })
          + (evolucao.temAnterior
            ? t('evolutionLastWeek', { hits: evolucao.semanaAnterior.h, misses: evolucao.semanaAnterior.m })
            : ''))
      : null);
}
