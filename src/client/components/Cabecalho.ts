import type { ReactElement } from 'react';
import { VERSION } from '../constants.ts';
import { contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';
import type { SavedMode } from '../types.ts';
import { diasEntre, plural } from '../lib/format.ts';

export interface CabecalhoProps {
  today: string;
  pendentes: number;
  naFila: number;
  feitasHoje: number;
  limiteHoje: number;
  simulado: { indice: number; itens: unknown[]; fase: string } | null;
  saved: SavedMode;
  localSaveOk: boolean;
  cartoes: number;
  hits: number;
  misses: number;
  onOpenSettings?: () => unknown;
  onSettingsUnavailable?: () => void;
  examName: string;
  examDate: string;
  t?: Translator;
}

export function Cabecalho(props: CabecalhoProps): ReactElement {
  const { h, primitives } = getRuntime();
  const {
    today, pendentes, naFila, feitasHoje, limiteHoje, simulado,
    saved, localSaveOk, cartoes, hits, misses, onOpenSettings, examName, examDate,
    onSettingsUnavailable,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const faltamProva = diasEntre(today, examDate);
  const rotuloProva = examDate === '' || faltamProva === null
    ? ''
    : faltamProva > 0
      ? ' · ' + t('examInDays', { days: plural(faltamProva, t('dayOne'), t('dayMany')) })
      : faltamProva === 0
        ? ' · ' + t('examToday')
        : ' · ' + t('examPassed', { days: plural(-faltamProva, t('dayOne'), t('dayMany')) });
  const savedLabel = saved === 'disk'
    ? t('savedDisk')
    : saved === 'local'
      ? (localSaveOk ? t('savedBrowser') : t('savedSession'))
      : t('savedChecking');
  const savedTitle = saved === 'local'
    ? (localSaveOk
      ? t('savedTitleBrowser')
      : t('savedTitleSession'))
    : t('savedTitleDisk');
  const resumoFila = simulado
    ? t('simRunning', { current: simulado.indice + 1, total: simulado.itens.length })
      + (simulado.fase === 'resumo' ? t('simFinishedSuffix') : '')
    : (pendentes === 0
      ? t('summaryFinished') + (feitasHoje ? ' · ' + contar(t, feitasHoje, 'reviewedOne', 'reviewedMany') : '')
      : (naFila > 0
          ? t('summaryQueue', { inQueue: naFila, pending: pendentes, limit: limiteHoje })
            + (feitasHoje ? ' · ' + contar(t, feitasHoje, 'doneOne', 'doneMany') : '')
          : t('summaryCap', { limit: limiteHoje, pending: pendentes })));

  return h('div', { style: { marginBottom: '4px' } },
    h('div', {
      style: {
        display: 'flex', alignItems: 'flex-start',
        justifyContent: 'space-between', gap: '12px', marginBottom: '4px',
      },
    },
      h('div', { style: { fontSize: '16px', fontWeight: 600 } }, t('panelTitle')),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        h(primitives.Tooltip, { label: t('openSettings'), side: 'bottom' },
          h(primitives.Button, {
            variant: 'ghost',
            size: 'sm',
            'aria-label': t('openSettings'),
            'data-plugin-settings-shortcut': true,
            icon: h(primitives.IconSettingsOutlineRegular, { size: 18 }),
            onClick: () => {
              if (typeof onOpenSettings !== 'function' || onOpenSettings() === false) {
                if (typeof onSettingsUnavailable === 'function') onSettingsUnavailable();
              }
            },
          })))),
    h('div', { style: estilos.muted }, t('examReview') + (examName ? ' ' + examName : '') + ' · ' + today
      + ' · ' + resumoFila + rotuloProva),
    h('div', { title: savedTitle, style: { ...estilos.muted, marginTop: '4px' } },
      contar(t, cartoes, 'cardOne', 'cardMany') + ' · '
      + contar(t, hits, 'hitOne', 'hitMany') + ' · '
      + contar(t, misses, 'missOne', 'missMany') + ' · ' + savedLabel + ' · '
      + t('versionLabel', { version: VERSION }))
  );
}
