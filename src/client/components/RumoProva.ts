import type { ReactElement } from 'react';
import { contar, defaultT, palavra, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, estilos, MUTED } from '../styles.ts';
import { fmtDate, plural } from '../lib/format.ts';

export interface RumoProvaProps {
  faltam: number | null;
  carga: { dia: string; count: number }[];
  pendentes: number;
  ritmo: number | null;
  hoje: string;
  t?: Translator;
}

// Rumo a prova: quantos dias faltam, pendentes, ritmo e carga dos 7 dias.
export function RumoProva(props: RumoProvaProps): ReactElement | null {
  const { h } = getRuntime();
  const { faltam, carga, pendentes, ritmo, hoje } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  if (faltam === null) return null;
  const maior = carga.reduce((maiorAte, dia) => Math.max(maiorAte, dia.count), 0);
  const titulo = faltam > 0
    ? t('rumoTitleDays', { days: plural(faltam, t('dayOne'), t('dayMany')) })
    : faltam === 0
      ? t('rumoTitleToday')
      : t('rumoTitlePassed', { days: plural(-faltam, t('dayOne'), t('dayMany')) });
  const resumo = pendentes === 0
    ? t('rumoNoPending')
    : contar(t, pendentes, 'rumoPendingOne', 'rumoPendingMany')
      + (ritmo ? t('rumoPace', { rate: ritmo }) : '');

  return h('div', { style: estilos.caixa },
    h('div', { style: estilos.subtitulo }, titulo),
    h('div', { style: estilos.meta }, resumo),
    carga.length > 0 && maior > 0
      ? h('div', { style: { marginTop: '4px' } },
          h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, t('rumoLoadTitle')),
          h('div', {
            role: 'img',
            'aria-label': t('rumoLoadAria', {
              list: carga.map((dia) => fmtDate(dia.dia, hoje) + ': ' + dia.count).join(', '),
            }),
            style: { display: 'flex', alignItems: 'flex-end', gap: '6px', height: '46px' },
          },
            carga.map((dia) => h('div', {
              key: 'carga-' + dia.dia,
              title: t('dayCardsTitle', {
                date: fmtDate(dia.dia, hoje),
                count: dia.count,
                cardWord: palavra(t, dia.count, 'wordCardOne', 'wordCardMany'),
              }),
              style: { flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', gap: '2px' },
            },
              h('div', {
                style: {
                  height: maior > 0 ? Math.max(3, Math.round((dia.count / maior) * 34)) : 3,
                  borderRadius: '3px',
                  background: dia.dia === hoje ? AZUL : 'color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent)',
                },
              }),
              h('div', { style: { fontSize: '10px', color: MUTED, textAlign: 'center' } },
                fmtDate(dia.dia, hoje))))))
      : h('div', { style: { ...estilos.muted, marginTop: '4px' } },
          t('rumoNone')));
}
