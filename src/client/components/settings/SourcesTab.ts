import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../../i18n.ts';
import { getRuntime } from '../../runtime.ts';
import { BORDA, estilos } from '../../styles.ts';
import type { ConfiguracoesAjustes } from '../../hooks/useConfiguracoes.ts';

export interface SourcesTabProps {
  ajustes: ConfiguracoesAjustes;
  travado: boolean;
  salvar: (campo: keyof ConfiguracoesAjustes, valor: boolean) => void;
  t?: Translator;
}

export function SourcesTab(props: SourcesTabProps): ReactElement {
  const { h, primitives } = getRuntime();
  const { ajustes, travado, salvar } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;

  const linhaAjuste = (
    campo: keyof ConfiguracoesAjustes,
    titulo: string,
    descricao: string,
    comBorda = false,
  ): ReactElement => h('div', {
    key: campo,
    style: { padding: '12px 0', borderBottom: comBorda ? BORDA : 'none' },
  },
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
      h('div', { style: { fontSize: '14px', fontWeight: 600 } }, titulo),
      h(primitives.Switch, {
        checked: Boolean(ajustes[campo]),
        disabled: travado,
        label: titulo,
        title: descricao,
        onChange: (next: boolean) => salvar(campo, next),
      }),
      h('div', { style: { ...estilos.muted } }, descricao)));

  return h('div', {},
    h('div', { style: estilos.subtitulo }, t('tabSources')),
    linhaAjuste('submitFromChats', t('settingSubmitLabel'),
      ajustes.submitFromChats ? t('settingSubmitDescOn') : t('settingSubmitDescOff'), true),
    linhaAjuste('sourcesEnabled', t('settingSourcesLabel'),
      ajustes.sourcesEnabled ? t('settingSourcesDescOn') : t('settingSourcesDescOff'), true),
    linhaAjuste('allowSourceRequests', t('settingRequestsLabel'),
      ajustes.allowSourceRequests ? t('settingRequestsDescOn') : t('settingRequestsDescOff'), false));
}
