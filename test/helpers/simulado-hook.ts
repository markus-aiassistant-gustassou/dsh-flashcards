import assert from 'node:assert';
import { initializeRuntime } from '../../src/client/runtime.ts';
import type { SimuladoCustom } from '../../src/shared/simulado-custom.ts';

type HookModule = typeof import('../../src/client/hooks/useSimuladoCustom.ts');
type HookOptions = Parameters<HookModule['useSimuladoCustom']>[0];
type HookState = ReturnType<HookModule['useSimuladoCustom']>;

interface StateSlot {
  kind: 'state';
  value: unknown;
}

interface RefSlot {
  kind: 'ref';
  value: { current: unknown };
}

interface EffectSlot {
  kind: 'effect';
  deps: readonly unknown[] | undefined;
  effect: () => unknown;
  pending: boolean;
  cleanup?: unknown;
}

type Slot = StateSlot | RefSlot | EffectSlot;

function mesmoDeps(
  anterior: readonly unknown[] | undefined,
  atual: readonly unknown[] | undefined,
): boolean {
  if (!anterior || !atual) return false;
  return anterior.length === atual.length
    && anterior.every((valor, indice) => Object.is(valor, atual[indice]));
}

/** React mínimo com efeitos: re-renderiza ao mudar estado e roda efeitos pendentes. */
export function createHarness(useHook: (options: HookOptions) => HookState, options: HookOptions) {
  const slots: Array<Slot | undefined> = [];
  let index = 0;
  let dirty = false;
  let current: HookState | null = null;

  function render(): HookState {
    let voltas = 0;
    do {
      dirty = false;
      index = 0;
      current = useHook(options);
      const pendentes = slots.filter((slot): slot is EffectSlot => (
        Boolean(slot && slot.kind === 'effect' && slot.pending)
      ));
      for (const slot of pendentes) {
        slot.pending = false;
        if (typeof slot.cleanup === 'function') (slot.cleanup as () => void)();
        slot.cleanup = slot.effect();
      }
      voltas += 1;
    } while (dirty && voltas < 20);
    assert.ok(current, 'o hook deveria devolver estado');
    return current;
  }

  const React = {
    createElement() { return null; },
    useState(initial: unknown) {
      const posicao = index;
      index += 1;
      let slot = slots[posicao];
      if (!slot) {
        slot = {
          kind: 'state',
          value: typeof initial === 'function' ? (initial as () => unknown)() : initial,
        };
        slots[posicao] = slot;
      }
      assert.equal(slot.kind, 'state', 'a ordem dos hooks mudou');
      const slotDeEstado = slot as StateSlot;
      return [slotDeEstado.value, (next: unknown) => {
        const novo = typeof next === 'function'
          ? (next as (anterior: unknown) => unknown)(slotDeEstado.value)
          : next;
        if (Object.is(novo, slotDeEstado.value)) return;
        slotDeEstado.value = novo;
        dirty = true;
      }] as const;
    },
    useRef(initial: unknown) {
      const posicao = index;
      index += 1;
      let slot = slots[posicao];
      if (!slot) {
        slot = { kind: 'ref', value: { current: initial } };
        slots[posicao] = slot;
      }
      assert.equal(slot.kind, 'ref', 'a ordem dos hooks mudou');
      return (slot as RefSlot).value;
    },
    useEffect(effect: () => unknown, deps?: readonly unknown[]) {
      const posicao = index;
      index += 1;
      const atual = slots[posicao];
      if (!atual) {
        slots[posicao] = { kind: 'effect', deps, effect, pending: true };
        return;
      }
      assert.equal(atual.kind, 'effect', 'a ordem dos hooks mudou');
      const slot = atual as EffectSlot;
      if (!mesmoDeps(slot.deps, deps)) {
        slot.deps = deps;
        slot.effect = effect;
        slot.pending = true;
      }
    },
  };

  const estado = (): HookState => {
    if (!current) return render();
    return current;
  };

  return {
    React,
    render,
    estado,
    act(acao: (valor: HookState) => void): void {
      acao(estado());
      if (dirty) render();
    },
    async settle(voltas = 10): Promise<HookState> {
      for (let passo = 0; passo < voltas; passo += 1) {
        await Promise.resolve();
        if (!current || dirty) render();
      }
      return estado();
    },
  };
}

let moduloDoHook: Promise<HookModule> | null = null;

function carregarHook(): Promise<HookModule> {
  (globalThis as unknown as Record<string, unknown>).__PACKAGE_VERSION__ = '0.28.0-test';
  if (!moduloDoHook) moduloDoHook = import('../../src/client/hooks/useSimuladoCustom.ts');
  return moduloDoHook;
}


export const SIMULADO_A: SimuladoCustom = {
  version: 1,
  id: 'sim-a',
  titulo: 'Simulado A',
  criadoEm: '2026-12-18T12:00:00.000Z',
  questoes: [
    {
      enunciado: 'Quanto é 20% de 150?',
      alternativas: ['Vinte', 'Vinte e cinco', 'Trinta'],
      correta: 2,
      explicacao: '',
    },
  ],
};

export const SIMULADO_B: SimuladoCustom = {
  version: 1,
  id: 'sim-b',
  titulo: 'Simulado B',
  criadoEm: '2026-12-18T13:00:00.000Z',
  questoes: [
    {
      enunciado: 'Qual é a capital de Minas Gerais?',
      alternativas: ['São Paulo', 'Belo Horizonte'],
      correta: 1,
      explicacao: '',
    },
  ],
};


export interface PrepararExtras {
  workspaceRoot?: string;
  appCtx?: unknown;
  registrarQuestaoErrada?: HookOptions['registrarQuestaoErrada'];
  sessaoInicial?: HookOptions['sessaoInicial'];
}

export async function prepararSimuladoCustom(
  simuladoInicial: SimuladoCustom,
  retornoInicial = true,
  extras: PrepararExtras = {},
) {
  const modulo = await carregarHook();
  let simuladoAtual = simuladoInicial;
  let retorno = retornoInicial;
  let clearOk = true;
  const chamadas: Array<{ id: string; indice: number; causa?: string }> = [];
  const fetches: Array<{ url: string; method: string }> = [];
  const notices: string[] = [];
  const options: HookOptions = {
    appCtx: extras.appCtx ?? null,
    workspaceRoot: extras.workspaceRoot ?? '',
    setNotice: (message) => { notices.push(message); },
    miniSimuladoAtivo: false,
    fecharCaixaMini: () => {},
    registrarQuestaoErrada: extras.registrarQuestaoErrada ?? ((simulado, indice, causa) => {
      const chamada: { id: string; indice: number; causa?: string } = { id: simulado.id, indice };
      if (causa !== undefined) chamada.causa = causa;
      chamadas.push(chamada);
      return retorno;
    }),
    sessaoInicial: extras.sessaoInicial ?? null,
  };
  const harness = createHarness(modulo.useSimuladoCustom, options);
  initializeRuntime((specifier) => (specifier === 'react' ? harness.React : {}));
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = (async (input: unknown, init?: { method?: string }) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    fetches.push({ url, method });
    if (url.endsWith('/simulado-custom/clear')) {
      return {
        ok: clearOk,
        status: clearOk ? 200 : 500,
        json: async () => ({ ok: clearOk, simulado: null }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ simulado: simuladoAtual }),
    };
  }) as unknown as typeof fetch;
  await harness.settle();
  return {
    harness,
    chamadas,
    fetches,
    notices,
    mudarSimulado(simulado: SimuladoCustom) { simuladoAtual = simulado; },
    mudarRetorno(valor: boolean) { retorno = valor; },
    mudarClearOk(valor: boolean) { clearOk = valor; },
    restaurar() { globalThis.fetch = fetchOriginal; },
  };
}

