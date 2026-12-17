import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos, FOCO_CSS, TEXTO } from '../styles.ts';
import { useConfiguracoes } from '../hooks/useConfiguracoes.ts';
import { BackupTab } from './settings/BackupTab.ts';
import { GeneralTab } from './settings/GeneralTab.ts';
import { SourcesTab } from './settings/SourcesTab.ts';

export interface ConfiguracoesDoPluginProps {
  ctx?: unknown;
  t?: Translator;
}

/**
 * Configuracoes do plugin na pagina do bundle, no painel de Plugins.
 * Le e grava pelas mesmas rotas do painel; o backup passa pelo host.
 */
export function ConfiguracoesDoPlugin(props: ConfiguracoesDoPluginProps): ReactElement {
  const { h, primitives } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const appCtx = props && props.ctx ? props.ctx : null;
  const config = useConfiguracoes({ appCtx, t });
  const {
    aba, setAba, ajustes, pasta, setPasta, nome, setNome, diaProva, setDiaProva,
    loaded, falhou, salvando, ocupado, aviso, arquivoPendente, setArquivoPendente,
    fileRef, carregar, salvar, salvarPasta, salvarNome, salvarDataProva,
    escolherPasta, exportar, exportarCartoes, importar, confirmarImportacao,
  } = config;

  const travado = !loaded || salvando !== '';
  const botoesTravados = travado || ocupado !== '';
  const tabs = [
    {
      value: 'general',
      label: t('tabGeneral'),
      id: 'flashcards-settings-tab-general',
      panelId: 'flashcards-settings-panel-general',
    },
    {
      value: 'sources',
      label: t('tabSources'),
      id: 'flashcards-settings-tab-sources',
      panelId: 'flashcards-settings-panel-sources',
    },
    {
      value: 'backup',
      label: t('tabBackup'),
      id: 'flashcards-settings-tab-backup',
      panelId: 'flashcards-settings-panel-backup',
    },
  ];
  const tabAtiva = tabs.find((item) => item.value === aba) ?? tabs[0]!;

  let painel: ReactElement | null = null;
  if (tabAtiva.value === 'general') {
    painel = h(GeneralTab, {
      pasta,
      setPasta,
      nome,
      setNome,
      diaProva,
      setDiaProva,
      travado,
      botoesTravados,
      salvarPasta,
      salvarNome,
      salvarDataProva,
      escolherPasta,
      t,
    });
  } else if (tabAtiva.value === 'sources') {
    painel = h(SourcesTab, { ajustes, travado, salvar, t });
  } else {
    painel = h(BackupTab, {
      ocupado,
      botoesTravados,
      fileRef,
      exportar,
      exportarCartoes,
      importar,
      t,
    });
  }

  return h('div', {
    'data-plugin-settings': '',
    'data-flashcards-config': '',
    style: { marginTop: '2px', color: TEXTO },
  },
    h('style', null, FOCO_CSS),
    h('div', { style: { fontSize: '15px', fontWeight: 600, marginBottom: '4px' } }, t('settingsTitle')),
    h('div', { style: estilos.muted }, t('settingsSubtitle')),
    !loaded
      ? h('div', { role: 'status', style: { ...estilos.muted, marginTop: '8px' } },
          t('settingsLoading'))
      : null,
    h('div', { style: { marginTop: '12px' } },
      h(primitives.SegmentedTabs, {
        items: tabs,
        value: tabAtiva.value,
        onChange: setAba,
        label: t('settingsTabsLabel'),
        size: 'sm',
      })),
    h('div', {
      role: 'tabpanel',
      id: tabAtiva.panelId,
      'aria-labelledby': tabAtiva.id,
      style: { marginTop: '4px' },
    }, painel),
    aviso
      ? h('div', { role: 'status', 'aria-live': 'polite', style: { ...estilos.muted, marginTop: '10px' } }, aviso)
      : null,
    falhou
      ? h('div', { style: { marginTop: '8px' } },
          h(primitives.Button, { variant: 'ghost', size: 'sm', onClick: carregar }, t('btnRetry')))
      : null,
    h(primitives.Modal, {
      open: arquivoPendente !== null,
      onClose: () => setArquivoPendente(null),
      title: t('importConfirmTitle'),
      closeLabel: t('btnClose'),
      footer: h('div', { style: { ...estilos.linha, justifyContent: 'flex-end' } },
        h(primitives.Button, { variant: 'outline', size: 'sm', onClick: () => setArquivoPendente(null) }, t('btnCancel')),
        h(primitives.Button, { variant: 'primary', size: 'sm', onClick: () => { void confirmarImportacao(); } }, t('btnImportConfirm'))),
    }, h('p', { style: { margin: 0 } }, t('importConfirmBody'))),
  );
}
