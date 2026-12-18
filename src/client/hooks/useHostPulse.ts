import { HOST_PULSE } from '../constants.ts';
import { getRuntime } from '../runtime.ts';
import { isRecord } from '../../shared/state-types.ts';

export type HostPulseChannel = 'state' | 'settings' | 'simulado' | 'sources';

export interface HostPulseHandlers {
  state: () => Promise<boolean>;
  settings: () => Promise<boolean>;
  simulado: () => Promise<boolean>;
  sources: () => Promise<boolean>;
}

export interface UseHostPulseOptions {
  handlers: HostPulseHandlers;
  intervalMs?: number;
}

const CANAIS: readonly HostPulseChannel[] = ['state', 'settings', 'simulado', 'sources'];

/**
 * Única tarefa de polling do painel: confere o pulso a cada dez segundos e
 * chama a leitura completa somente do canal cujo token de arquivo mudou.
 */
export function useHostPulse(options: UseHostPulseOptions): void {
  const { React } = getRuntime();
  const handlersRef = React.useRef(options.handlers);
  handlersRef.current = options.handlers;
  const tokensRef = React.useRef<Partial<Record<HostPulseChannel, string>>>({});
  const linhaDeBaseRef = React.useRef(false);
  const busyRef = React.useRef(false);
  const aliveRef = React.useRef({ alive: true });
  const intervalMs = options.intervalMs ?? 10000;

  React.useEffect(() => {
    if (typeof fetch !== 'function' || typeof window === 'undefined') return undefined;
    aliveRef.current.alive = true;
    const check = (): void => {
      if (!aliveRef.current.alive || busyRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      busyRef.current = true;
      fetch(HOST_PULSE, { headers: { accept: 'application/json' } })
        .then((response) => {
          if (!response.ok) throw new Error('http ' + response.status);
          return response.json() as Promise<unknown>;
        })
        .then(async (data) => {
          if (!aliveRef.current.alive) return;
          if (!isRecord(data) || !isRecord(data.tokens)) return;
          const tokens = data.tokens;
          if (!linhaDeBaseRef.current) {
            // A carga inicial de cada canal ja acontece na montagem do painel.
            // O primeiro pulso so guarda a linha de base, sem repetir os GETs.
            linhaDeBaseRef.current = true;
            const base: Partial<Record<HostPulseChannel, string>> = {};
            for (const canal of CANAIS) {
              const valor = tokens[canal];
              if (typeof valor === 'string') base[canal] = valor;
            }
            tokensRef.current = base;
            return;
          }
          for (const canal of CANAIS) {
            const valor = tokens[canal];
            if (typeof valor !== 'string') continue;
            if (tokensRef.current[canal] === valor) continue;
            const ok = await handlersRef.current[canal]().catch(() => false);
            if (!aliveRef.current.alive) return;
            if (ok) tokensRef.current = { ...tokensRef.current, [canal]: valor };
          }
        })
        .catch(() => {})
        .finally(() => { busyRef.current = false; });
    };
    const timer = setInterval(check, intervalMs);
    const onWake = (): void => { check(); };
    window.addEventListener('focus', onWake);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onWake);
    return () => {
      aliveRef.current.alive = false;
      clearInterval(timer);
      window.removeEventListener('focus', onWake);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onWake);
    };
  }, [intervalMs]);
}
