import { test } from 'node:test';
import assert from 'node:assert';
import { initializeRuntime } from '../src/client/runtime.ts';
import type { SimuladoCustom } from '../src/shared/simulado-custom.ts';

type HookModule = typeof import('../src/client/hooks/useSimuladoCustom.ts');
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
function createHarness(useHook: (options: HookOptions) => HookState, options: HookOptions) {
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
  if (!moduloDoHook) moduloDoHook = import('../src/client/hooks/useSimuladoCustom.ts');
  return moduloDoHook;
}

const SIMULADO_A: SimuladoCustom = {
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

const SIMULADO_B: SimuladoCustom = {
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

async function preparar(simuladoInicial: SimuladoCustom, retornoInicial = true) {
  const modulo = await carregarHook();
  let simuladoAtual = simuladoInicial;
  let retorno = retornoInicial;
  const chamadas: Array<{ id: string; indice: number }> = [];
  const notices: string[] = [];
  const options: HookOptions = {
    appCtx: null,
    workspaceRoot: '',
    setNotice: (message) => { notices.push(message); },
    miniSimuladoAtivo: false,
    fecharCaixaMini: () => {},
    registrarQuestaoErrada: (simulado, indice) => {
      chamadas.push({ id: simulado.id, indice });
      return retorno;
    },
  };
  const harness = createHarness(modulo.useSimuladoCustom, options);
  initializeRuntime((specifier) => (specifier === 'react' ? harness.React : {}));
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: true,
    status: 200,
    json: async () => ({ simulado: simuladoAtual }),
  })) as unknown as typeof fetch;
  await harness.settle();
  return {
    harness,
    chamadas,
    notices,
    mudarSimulado(simulado: SimuladoCustom) { simuladoAtual = simulado; },
    mudarRetorno(valor: boolean) { retorno = valor; },
    restaurar() { globalThis.fetch = fetchOriginal; },
  };
}

test('a resposta errada é registrada uma vez e o aviso só aparece quando entra', async () => {
  const ctx = await preparar(SIMULADO_A);
  try {
    let estado = await ctx.harness.settle();
    assert.equal(estado.simulado?.id, 'sim-a');
    ctx.harness.act((valor) => valor.alternar());
    estado = await ctx.harness.settle();
    assert.equal(estado.aberto, true);

    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.deepEqual(ctx.chamadas, [{ id: 'sim-a', indice: 0 }]);
    assert.equal(estado.avisoRevisao, true);

    ctx.harness.render();
    assert.equal(ctx.chamadas.length, 1, 'nova renderização não pode reenviar');
    ctx.harness.act((valor) => valor.fechar());
    ctx.harness.act((valor) => valor.alternar());
    estado = await ctx.harness.settle();
    assert.equal(estado.aberto, true);
    assert.equal(ctx.chamadas.length, 1, 'fechar e abrir não pode reenviar');
  } finally {
    ctx.restaurar();
  }
});

test('acerto, tentar de novo e trocar de simulado seguem a resposta confirmada', async () => {
  const ctx = await preparar(SIMULADO_A);
  try {
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.alternar());
    await ctx.harness.settle();

    ctx.harness.act((valor) => valor.selecionar(2));
    ctx.harness.act((valor) => valor.confirmar());
    let estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 0, 'acerto não pode registrar');
    assert.equal(estado.avisoRevisao, false);

    ctx.harness.act((valor) => valor.refazer());
    await ctx.harness.settle();
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 1);
    assert.equal(estado.avisoRevisao, true);

    ctx.harness.act((valor) => valor.refazer());
    estado = await ctx.harness.settle();
    assert.equal(estado.avisoRevisao, false);
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 2, 'tentar de novo deve processar o novo erro');
    assert.equal(estado.avisoRevisao, true);

    ctx.harness.act((valor) => valor.refazer());
    await ctx.harness.settle();
    ctx.mudarRetorno(false);
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.equal(ctx.chamadas.length, 3);
    assert.equal(estado.avisoRevisao, false, 'inclusão ignorada não pode avisar');

    ctx.mudarSimulado(SIMULADO_B);
    ctx.harness.act((valor) => valor.recarregar());
    estado = await ctx.harness.settle();
    assert.equal(estado.simulado?.id, 'sim-b');
    assert.equal(ctx.chamadas.length, 3, 'trocar de simulado não reprocessa o antigo');
    ctx.harness.act((valor) => valor.selecionar(0));
    ctx.harness.act((valor) => valor.confirmar());
    estado = await ctx.harness.settle();
    assert.deepEqual(ctx.chamadas[3], { id: 'sim-b', indice: 0 });
    assert.equal(ctx.chamadas.length, 4);
  } finally {
    ctx.restaurar();
  }
});
