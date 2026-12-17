import type { ChangeEvent, KeyboardEvent, ReactElement, SyntheticEvent } from 'react';
import { contar, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, BORDA, estilos, MUTED } from '../styles.ts';
import type { FonteBloqueada } from '../types.ts';
import { botao, botaoClaro } from './ui.ts';

export interface FontesProps {
  enabled: boolean;
  loaded: boolean;
  domains: readonly string[];
  allowRequests: boolean;
  draft: string;
  setDraft: (value: string) => void;
  addDomain: () => void;
  removeDomain: (domain: string) => void;
  blocked: readonly FonteBloqueada[];
  allowBlockedHost: (host: string) => void;
  refreshSources: () => void;
  clearBlocked: () => void;
  t?: Translator;
}

export function Fontes(props: FontesProps): ReactElement {
  const { h, primitives } = getRuntime();
  const {
    enabled, loaded, domains, allowRequests,
    draft, setDraft, addDomain, removeDomain, blocked, allowBlockedHost,
    refreshSources, clearBlocked,
  } = props;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const semLista = enabled && domains.length === 0;
  return h('div', { style: { ...estilos.caixa, marginTop: '12px' } },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '10px' } },
      h('div', { style: { fontSize: '14px', fontWeight: 600 } }, t('sourcesTitle')),
      h(primitives.Tag, { tone: 'outline' }, contar(t, domains.length, 'domainOne', 'domainMany'))),
    h('div', { style: { ...estilos.muted, marginTop: '10px' } },
      !loaded
        ? t('sourcesLoading')
        : enabled
          ? (semLista
              ? t('sourcesLockedEmpty')
              : t('sourcesLocked'))
          : t('sourcesOff')),
    h('div', { style: { ...estilos.muted, marginTop: '4px' } },
      allowRequests ? t('sourcesRequestsOn') : t('sourcesRequestsOff')),
    h('div', { style: { ...estilos.muted, marginTop: '4px' } },
      t('sourcesConfigNote')),
    domains.length === 0
      ? h('div', { style: { ...estilos.muted, marginTop: '10px' } }, t('sourcesEmpty'))
      : h('details', { style: { marginTop: '10px' } },
          h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
            t('showDomains')),
          h('div', { style: { ...estilos.linha, marginTop: '8px' } },
            domains.map((domain) => h('span', {
              key: domain,
              style: { display: 'inline-flex', alignItems: 'center', gap: '6px', border: BORDA, borderRadius: '999px', padding: '2px 4px 2px 10px', fontSize: '12px', color: MUTED },
            },
              domain,
              h(primitives.Tooltip, { label: t('removeDomainTitle', { domain }), side: 'top' },
                h(primitives.Button, {
                  variant: 'ghost',
                  size: 'sm',
                  'aria-label': t('removeDomainTitle', { domain }),
                  onClick: () => removeDomain(domain),
                }, '×')))))),
    h('div', { style: { ...estilos.linha, marginTop: '10px', alignItems: 'center' } },
      h('div', { style: { flex: '1 1 220px', minWidth: 160 } },
        h(primitives.Input, {
          className: 'fc-input',
          value: draft,
          onChange: (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
          onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') addDomain(); },
          placeholder: t('domainInputPlaceholder'),
          'aria-label': t('domainInputAria'),
        })),
      botao(t('btnAdd'), AZUL, addDomain)),
    h('div', { style: { ...estilos.muted, marginTop: '6px' } },
      t('sourcesHint')),
    blocked.length > 0
      ? h('details', {
          style: { marginTop: '12px', paddingTop: '10px', borderTop: BORDA },
          onToggle: (event: SyntheticEvent<HTMLDetailsElement>) => {
            const target = event.target;
            if (target instanceof HTMLDetailsElement && target.open) refreshSources();
          },
        },
          h('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: AZUL } },
            t('blockedTitle', { count: blocked.length })),
          h('div', { style: { ...estilos.muted, marginTop: '6px' } },
            t('blockedHint')),
          blocked.map((item) => h('div', {
            key: item.host,
            style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '7px 0', borderBottom: BORDA },
          },
            h('div', { style: { fontSize: '13px' } },
              item.host,
              h('span', { style: { ...estilos.muted, marginLeft: '8px' } },
                contar(t, Number(item.count) || 1, 'attemptOne', 'attemptMany'))),
            botaoClaro(t('btnUnlock'), () => allowBlockedHost(item.host)))),
          h('div', { style: { ...estilos.linha, marginTop: '8px' } },
            h(primitives.Button, { variant: 'ghost', size: 'sm', onClick: refreshSources }, t('btnRefresh')),
            h(primitives.Button, { variant: 'ghost', size: 'sm', onClick: clearBlocked }, t('btnClearList'))))
      : null,
  );
}
