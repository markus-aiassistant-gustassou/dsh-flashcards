import { HOST_SETTINGS, HOST_SOURCES } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import type { FonteBloqueada } from '../types.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { SourcesPanelState } from './useSourcesState.ts';

export interface UseSourcesOptions {
  base: PainelBaseState;
  sources: SourcesPanelState;
  applySettings: (data: unknown) => void;
  t?: Translator;
}

export interface SourcesActions {
  refreshSources: () => void;
  addDomain: () => void;
  removeDomain: (domain: string) => void;
  allowBlockedHost: (host: string) => void;
  clearBlockedList: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return isRecord(error) && typeof error.message === 'string' ? error.message : '';
}

export function useSources(options: UseSourcesOptions): SourcesActions {
  const { React } = getRuntime();
  const { base, sources, applySettings } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const { setNotice } = base;
  const {
    allowedDomains, domainDraft, setDomainDraft,
    setSourcesBlocked,
  } = sources;
  const refreshSeqRef = React.useRef(0);
  const aliveRef = React.useRef({ alive: true });

  const refreshSources = (): void => {
    if (typeof fetch !== 'function') return;
    const seq = refreshSeqRef.current + 1;
    refreshSeqRef.current = seq;
    fetch(HOST_SOURCES, { headers: { accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!aliveRef.current.alive || seq !== refreshSeqRef.current) return;
        const lista = isRecord(data) && Array.isArray(data.blocked) ? data.blocked : [];
        setSourcesBlocked(lista.filter((item): item is FonteBloqueada => isRecord(item) && typeof item.host === 'string'));
      })
      .catch(() => {});
  };

  // As tentativas bloqueadas ficam no host, fora das preferencias; rele de
  // tempos em tempos para uma tentativa nova aparecer sem recarregar a pagina.
  React.useEffect(() => {
    aliveRef.current.alive = true;
    refreshSources();
    const timer = setInterval(refreshSources, 30000);
    return () => {
      aliveRef.current.alive = false;
      clearInterval(timer);
    };
  }, []);

  const salvarAjuste = (
    patch: Record<string, unknown>,
    aoFalhar: ((motivo: string) => void) | undefined,
    aoConcluir?: () => void,
  ): void => {
    if (typeof fetch !== 'function') {
      if (aoFalhar) aoFalhar(t('serverNoResponse'));
      return;
    }
    fetch(HOST_SETTINGS, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(patch),
    }).then((response) => response.json()
      .catch(() => null)
      .then((data: unknown) => {
        if (!response.ok) {
          const erro = isRecord(data) && isRecord(data.error) ? data.error : null;
          const motivo = erro && typeof erro.message === 'string'
            ? erro.message
            : 'http ' + response.status;
          throw new Error(motivo);
        }
        return data;
      })).then((data) => {
        if (isRecord(data) && data.settings) applySettings(data);
        if (aoConcluir) aoConcluir();
      }).catch((error) => {
        if (aoFalhar) aoFalhar(errorMessage(error));
      });
  };

  const addDomain = (): void => {
    const texto = domainDraft.trim();
    if (texto === '') {
      setNotice(t('noticeSourceEmptyInput'));
      return;
    }
    salvarAjuste({ allowedDomains: [...allowedDomains, texto] }, (motivo) => {
      setNotice(t('noticeSourceRejected') + (motivo ? ' ' + motivo : ''));
    }, () => {
      setDomainDraft('');
      setNotice(t('noticeSourceAdded'));
    });
  };

  const removeDomain = (domain: string): void => {
    const proxima = allowedDomains.filter((item) => item !== domain);
    salvarAjuste({ allowedDomains: proxima }, (motivo) => {
      setNotice(t('noticeSourceRemoveError') + (motivo ? ' ' + motivo : ''));
    }, () => setNotice(t('noticeSourceRemoved')));
  };

  // Liberar uma tentativa bloqueada usa a mesma gravacao da lista.
  const allowBlockedHost = (host: string): void => {
    const proxima = allowedDomains.includes(host) ? allowedDomains : [...allowedDomains, host];
    salvarAjuste({ allowedDomains: proxima }, (motivo) => {
      setNotice(t('noticeSourceUnlockError') + (motivo ? ' ' + motivo : ''));
    }, () => {
      setNotice(t('noticeSourceUnlocked', { host }));
      refreshSources();
    });
  };

  const clearBlockedList = (): void => {
    if (typeof fetch !== 'function') return;
    fetch(HOST_SOURCES + '/clear', { method: 'POST' })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then(() => {
        setSourcesBlocked([]);
        setNotice(t('noticeBlockedCleared'));
      })
      .catch(() => setNotice(t('noticeBlockedClearError')));
  };

  return { refreshSources, addDomain, removeDomain, allowBlockedHost, clearBlockedList };
}

