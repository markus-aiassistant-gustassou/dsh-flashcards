import type { ChangeEvent, ReactElement, RefObject } from 'react';
import { defaultT, type Translator } from '../../i18n.ts';
import { getRuntime } from '../../runtime.ts';
import { estilos } from '../../styles.ts';

export interface BackupTabProps {
  ocupado: string;
  botoesTravados: boolean;
  fileRef: RefObject<HTMLInputElement | null>;
  exportar: () => unknown;
  exportarCartoes: () => unknown;
  importar: (event: ChangeEvent<HTMLInputElement>) => void;
  t?: Translator;
}

export function BackupTab(props: BackupTabProps): ReactElement {
  const { h, primitives } = getRuntime();
  const { ocupado, botoesTravados, fileRef, exportar, exportarCartoes, importar } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;

  return h('div', {},
    h('div', { style: estilos.subtitulo }, t('tabBackup')),
    h('div', { style: { fontSize: '14px', fontWeight: 600 } }, t('backupTitle')),
    h('div', { style: { ...estilos.muted, marginTop: '4px' } }, t('backupDesc')),
    h('div', { style: { ...estilos.linha, marginTop: '10px' } },
      h(primitives.Button, {
        variant: 'outline',
        size: 'sm',
        disabled: botoesTravados,
        onClick: () => { void exportar(); },
      }, ocupado === 'exportar' ? t('btnPreparing') : t('btnExportProgress')),
      h(primitives.Button, {
        variant: 'outline',
        size: 'sm',
        disabled: botoesTravados,
        onClick: () => { void exportarCartoes(); },
      }, ocupado === 'csv' ? t('btnBuilding') : t('btnExportCsv')),
      h(primitives.Button, {
        variant: 'outline',
        size: 'sm',
        disabled: botoesTravados,
        onClick: () => { if (fileRef.current) fileRef.current.click(); },
      }, ocupado === 'importar' ? t('btnImporting') : t('btnImport')),
      h('input', {
        ref: fileRef,
        type: 'file',
        accept: 'application/json,.json',
        onChange: importar,
        style: { display: 'none' },
      })));
}
