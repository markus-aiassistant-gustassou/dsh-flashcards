import { DAILY_LIMIT_MAX, isValidTimeZone } from '../../shared/logic.ts';
import { contentKey } from '../../shared/merge.ts';
import { themeContentKey as themeContentKeyOf } from '../lib/state.ts';
import { HOST_SETTINGS, HOST_STATE } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import type { PanelState } from '../types.ts';
import { pushErrorInfo, type PushErrorInfo } from '../lib/errors.ts';
import { diskPayload, mergePanelStates, migrateState, saveState } from '../lib/state.ts';
import type { PanelRefs } from './usePanelRefs.ts';
import type { HostSettingsState } from './useHostSettingsState.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { QuestionsPanelState } from './useQuestionsState.ts';
import type { SourcesPanelState } from './useSourcesState.ts';

class PushHttpError extends Error {
  readonly info: PushErrorInfo;
  constructor(message: string, info: PushErrorInfo) {
    super(message);
    this.info = info;
  }
}

export interface UseHostSyncOptions {
  base: PainelBaseState;
  host: HostSettingsState;
  sources: SourcesPanelState;
  questions: QuestionsPanelState;
  refs: PanelRefs;
  t?: Translator;
}

export interface HostSyncActions {
  applySettings: (data: unknown) => void;
  refreshSettings: () => void;
  commit: (next: PanelState) => void;
  changeLimit: (value: number) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function useHostSync(options: UseHostSyncOptions): HostSyncActions {
  const { React } = getRuntime();
  const { base, host, sources, questions, refs } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const { setState, setNotice } = base;
  const {
    setSaved, setMode, setModeLoaded, setDailyLimit, setZone, setWorkspaceRoot,
    dailyLimit,
  } = host;
  const { setLocalSaveOk } = sources;
  const { stateRef, hostRef, pushRef } = refs;
  const settingsSeqRef = React.useRef(0);
  const aliveRef = React.useRef({ alive: true });

  const applySettings = (data: unknown): void => {
    if (!isRecord(data) || !isRecord(data.settings)) return;
    const settings = data.settings;
    if (typeof settings.submitFromChats === 'boolean') setMode(settings.submitFromChats);
    if (isValidTimeZone(settings.timeZone)) setZone(settings.timeZone);
    const limite = Number(settings.dailyLimit);
    if (Number.isInteger(limite) && limite >= 1 && limite <= DAILY_LIMIT_MAX) setDailyLimit(limite);
    const pastas = Array.isArray(settings.workspaceRoots) ? settings.workspaceRoots : [];
    setWorkspaceRoot(typeof pastas[0] === 'string' ? pastas[0] : '');
    if (typeof settings.examName === 'string') sources.setExamName(settings.examName);
    if (typeof settings.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(settings.examDate)) {
      questions.setExamDate(settings.examDate);
    } else {
      questions.setExamDate('');
    }
    if (typeof settings.sourcesEnabled === 'boolean') sources.setSourcesEnabled(settings.sourcesEnabled);
    if (typeof settings.allowSourceRequests === 'boolean') sources.setAllowSourceRequests(settings.allowSourceRequests);
    if (Array.isArray(settings.allowedDomains)) {
      sources.setAllowedDomains(settings.allowedDomains.filter((item): item is string => typeof item === 'string' && item.trim() !== ''));
    }
  };

  const refreshSettings = (): void => {
    if (typeof fetch !== 'function') return;
    const seq = settingsSeqRef.current + 1;
    settingsSeqRef.current = seq;
    fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!aliveRef.current.alive || settingsSeqRef.current !== seq) return;
        applySettings(data);
      })
      .catch(() => {});
  };

  // Uma gravacao por vez. Cada envio leva o estado inteiro; o servidor funde
  // com o disco e devolve o resultado, que o painel adota.
  function runPush(): void {
    if (typeof fetch !== 'function') {
      setSaved('local');
      return;
    }
    if (pushRef.current.blocked) return;
    if (pushRef.current.running) {
      pushRef.current.dirty = true;
      return;
    }
    pushRef.current.running = true;
    const sent = diskPayload(stateRef.current);
    fetch(HOST_STATE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ state: sent }),
    }).then(async (response) => {
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new PushHttpError('http ' + response.status, pushErrorInfo(response, body));
      }
      return body;
    }).then((data) => {
      const payload = isRecord(data) ? data : {};
      hostRef.current.ok = true;
      if (typeof payload.savedAt === 'string') hostRef.current.savedAt = payload.savedAt;
      if (payload.state) {
        const remote = migrateState(payload.state);
        const currentState = stateRef.current;
        const merged = mergePanelStates(currentState, remote);
        const next: PanelState = { ...merged, last: currentState.last, updatedAt: new Date().toISOString() };
        if (contentKey(next) !== contentKey(currentState)) {
          stateRef.current = next;
          setState(next);
          setLocalSaveOk(saveState(next));
        }
      }
      setSaved('disk');
      if (contentKey(diskPayload(stateRef.current)) !== contentKey(sent)) {
        pushRef.current.dirty = true;
      }
    }).catch((error: unknown) => {
      hostRef.current.ok = false;
      setSaved('local');
      if (error instanceof PushHttpError && error.info.tooLarge) {
        pushRef.current.blocked = true;
        pushRef.current.dirty = false;
        setNotice(t('noticeTooLarge'));
      }
    }).finally(() => {
      pushRef.current.running = false;
      if (pushRef.current.dirty && !pushRef.current.blocked) {
        pushRef.current.dirty = false;
        runPush();
      }
    });
  }

  const commit = (next: PanelState): void => {
    pushRef.current.blocked = false;
    const stamped: PanelState = { ...next, updatedAt: new Date().toISOString() };
    stateRef.current = stamped;
    setState(stamped);
    setLocalSaveOk(saveState(stamped, stamped.updatedAt));
    runPush();
  };

  // Carga inicial: funde o que esta no navegador com o que esta no disco.
  React.useEffect(() => {
    aliveRef.current.alive = true;
    let alive = true;
    if (typeof fetch !== 'function') {
      setSaved('local');
      return () => { alive = false; aliveRef.current.alive = false; };
    }
    fetch(HOST_STATE, { headers: { accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!alive) return;
        hostRef.current.ok = true;
        setSaved('disk');
        if (!isRecord(data) || !data.state) {
          runPush();
          return;
        }
        const disk = migrateState(data.state);
        hostRef.current.savedAt = isRecord(data.state) && typeof data.state.savedAt === 'string'
          ? data.state.savedAt
          : '';
        const local = stateRef.current;
        const merged = mergePanelStates(local, disk);
        const next: PanelState = { ...merged, last: local.last, updatedAt: new Date().toISOString() };
        if (contentKey(next) !== contentKey(local)) {
          stateRef.current = next;
          setState(next);
          setLocalSaveOk(saveState(next));
        }
        if (contentKey(diskPayload(stateRef.current)) !== contentKey(diskPayload(disk))) {
          runPush();
        }
      })
      .catch(() => {
        if (!alive) return;
        hostRef.current.ok = false;
        setSaved('local');
      });
    return () => { alive = false; aliveRef.current.alive = false; };
  }, []);

  // Le o modo e o fuso que o host guarda. Se o host nao responder, segue o padrao.
  React.useEffect(() => {
    let alive = true;
    if (typeof fetch !== 'function') {
      setModeLoaded(true);
      return () => { alive = false; };
    }
    fetch(HOST_SETTINGS, { headers: { accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('http ' + response.status);
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!alive) return;
        applySettings(data);
        setModeLoaded(true);
      })
      .catch(() => {
        if (alive) setModeLoaded(true);
      });
    return () => { alive = false; };
  }, []);

  // Outro aparelho pode responder enquanto este esta aberto. A cada dez
  // segundos, e ao voltar o foco, o painel busca o disco e funde.
  React.useEffect(() => {
    if (typeof fetch !== 'function' || typeof window === 'undefined') return undefined;
    let alive = true;
    let inFlight = false;
    const pull = (): void => {
      if (!alive || inFlight) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      inFlight = true;
      fetch(HOST_STATE, { headers: { accept: 'application/json' } })
        .then((response) => {
          if (!response.ok) throw new Error('http ' + response.status);
          return response.json() as Promise<unknown>;
        })
        .then((data) => {
          if (!alive) return;
          hostRef.current.ok = true;
          setSaved('disk');
          if (!isRecord(data) || !data.state) return;
          const diskAt = isRecord(data.state) && typeof data.state.savedAt === 'string' ? data.state.savedAt : '';
          if (diskAt !== '' && diskAt === hostRef.current.savedAt) return;
          hostRef.current.savedAt = diskAt;
          const local = stateRef.current;
          const disk = migrateState(data.state);
          const localIds = new Set((local.cards || []).map((card) => card.id));
          const chegouDoChat = (disk.cards || []).some((card) => !localIds.has(card.id) && card.origem === 'chat');
          const temasAntes = themeContentKeyOf(local.themes);
          const progressoAntes = contentKey({ version: 2, progress: local.progress, cards: [], deleted: [], themes: {} });
          const merged = mergePanelStates(local, disk);
          const next: PanelState = { ...merged, last: local.last, updatedAt: new Date().toISOString() };
          if (contentKey(next) !== contentKey(local)) {
            stateRef.current = next;
            setState(next);
            setLocalSaveOk(saveState(next));
            const temaMudou = themeContentKeyOf(next.themes) !== temasAntes;
            const progressoMudou = contentKey({ version: 2, progress: next.progress, cards: [], deleted: [], themes: {} }) !== progressoAntes;
            setNotice(chegouDoChat
              ? t('noticeNewChatCard')
              : (temaMudou && !progressoMudou
                ? t('noticeThemeProgress')
                : t('noticeOtherDevice')));
          }
          if (!pushRef.current.blocked
            && contentKey(diskPayload(stateRef.current)) !== contentKey(diskPayload(disk))) {
            runPush();
          }
        })
        .catch(() => {
          if (!alive) return;
          hostRef.current.ok = false;
          setSaved('local');
        })
        .finally(() => { inFlight = false; });
    };
    const timer = setInterval(pull, 10000);
    const onWake = (): void => {
      pull();
      refreshSettings();
    };
    window.addEventListener('focus', onWake);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onWake);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener('focus', onWake);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onWake);
    };
  }, []);

  const changeLimit = (value: number): void => {
    const limite = Number(value);
    if (!Number.isInteger(limite) || limite < 1 || limite > DAILY_LIMIT_MAX) return;
    const anterior = dailyLimit;
    setDailyLimit(limite);
    setNotice(t('noticeDailyLimit', { count: limite }));
    if (typeof fetch !== 'function') return;
    fetch(HOST_SETTINGS, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ dailyLimit: limite }),
    }).then((response) => {
      if (!response.ok) throw new Error('http ' + response.status);
      return response.json() as Promise<unknown>;
    }).then((data) => {
      if (isRecord(data) && data.settings) applySettings(data);
    }).catch(() => {
      setDailyLimit(anterior);
      setNotice(t('errorDailyLimit'));
    });
  };

  return { applySettings, refreshSettings, commit, changeLimit };
}

