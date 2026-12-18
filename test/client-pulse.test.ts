import { test } from 'node:test';
import assert from 'node:assert';
import { initializeRuntime } from '../src/client/runtime.ts';
import { emptyState } from '../src/shared/merge.ts';

(globalThis as unknown as Record<string, unknown>).__PACKAGE_VERSION__ = '0.29.0-test';

type EffectSlot = { deps?: unknown[]; effect: () => unknown; cleanup?: unknown; pending: boolean };

function criarHarness() {
  const refs = new Map<number, { current: unknown }>();
  const effects = new Map<number, EffectSlot>();
  const states = new Map<number, unknown>();
  let index = 0;

  const React = {
    createElement: () => null,
    useState(initial: unknown) {
      const slot = index++;
      if (!states.has(slot)) {
        states.set(slot, typeof initial === 'function' ? (initial as () => unknown)() : initial);
      }
      return [states.get(slot), (next: unknown) => {
        const atual = states.get(slot);
        states.set(slot, typeof next === 'function' ? (next as (old: unknown) => unknown)(atual) : next);
      }];
    },
    useRef(initial: unknown) {
      const slot = index++;
      if (!refs.has(slot)) refs.set(slot, { current: initial });
      return refs.get(slot);
    },
    useMemo(factory: () => unknown) {
      index += 1;
      return factory();
    },
    useEffect(effect: () => unknown, deps?: unknown[]) {
      const slot = index++;
      const anterior = effects.get(slot);
      const mudou = !anterior || !deps || !anterior.deps
        || deps.length !== anterior.deps.length
        || deps.some((valor, i) => !Object.is(valor, anterior.deps?.[i]));
      if (!mudou) return;
      effects.set(slot, { deps, effect, cleanup: anterior?.cleanup, pending: true });
    },
  };

  function render<T>(fn: () => T): T {
    index = 0;
    const result = fn();
    for (const slot of effects.values()) {
      if (!slot.pending) continue;
      slot.pending = false;
      if (typeof slot.cleanup === 'function') (slot.cleanup as () => void)();
      slot.cleanup = slot.effect();
    }
    return result;
  }

  function unmount(): void {
    for (const slot of effects.values()) {
      if (typeof slot.cleanup === 'function') (slot.cleanup as () => void)();
      slot.cleanup = undefined;
    }
  }

  return { React, render, unmount };
}

function instalarJanela() {
  const ouvintes = new Map<string, Set<() => void>>();
  const alvo = {
    addEventListener(nome: string, fn: () => void) {
      const lista = ouvintes.get(nome) ?? new Set();
      lista.add(fn);
      ouvintes.set(nome, lista);
    },
    removeEventListener(nome: string, fn: () => void) { ouvintes.get(nome)?.delete(fn); },
  };
  const documento = { visibilityState: 'visible', ...alvo };
  const intervalo = { fn: null as null | (() => void) };
  (globalThis as unknown as Record<string, unknown>).window = alvo;
  (globalThis as unknown as Record<string, unknown>).document = documento;
  (globalThis as unknown as Record<string, unknown>).setInterval = (fn: () => void) => {
    intervalo.fn = fn;
    return 1;
  };
  (globalThis as unknown as Record<string, unknown>).clearInterval = () => {};
  return {
    documento,
    intervalo,
    acordar(nome: string) { for (const fn of ouvintes.get(nome) ?? []) fn(); },
  };
}

async function esperar(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function resposta(body: unknown) {
  return Promise.resolve({ ok: true, status: 200, json: async () => body });
}

test('o pulso usa um único timer e só chama o canal cujo token mudou', async () => {
  const harness = criarHarness();
  initializeRuntime((specifier) => specifier === 'react' ? harness.React : {});
  const janela = instalarJanela();
  const chamadas: string[] = [];
  const respostas = [
    { tokens: { state: 's1', settings: 'c1', simulado: 'm1', sources: 'f1' } },
    { tokens: { state: 's1', settings: 'c1', simulado: 'm1', sources: 'f1' } },
    { tokens: { state: 's2', settings: 'c1', simulado: 'm1', sources: 'f1' } },
  ];
  let requisoes = 0;
  const fetchOriginal = globalThis.fetch;
  (globalThis as unknown as Record<string, unknown>).fetch = (url: string) => {
    assert.equal(url, '/dsh-flashcards/pulse');
    requisoes += 1;
    return resposta(respostas.shift() ?? { tokens: { state: 's2', settings: 'c1', simulado: 'm1', sources: 'f1' } });
  };
  try {
    const { useHostPulse } = await import('../src/client/hooks/useHostPulse.ts');
    const handler = (canal: string) => async () => { chamadas.push(canal); return true; };
    harness.render(() => useHostPulse({
      handlers: { state: handler('state'), settings: handler('settings'), simulado: handler('simulado'), sources: handler('sources') },
    }));
    assert.ok(janela.intervalo.fn, 'deveria existir um timer');
    assert.equal(requisoes, 0, 'o pulso não roda antes do primeiro intervalo');
    janela.intervalo.fn();
    await esperar();
    assert.equal(requisoes, 1);
    assert.deepEqual(chamadas, [], 'o primeiro pulso só grava a linha de base');
    janela.intervalo.fn();
    await esperar();
    assert.equal(requisoes, 2);
    assert.deepEqual(chamadas, [], 'tokens iguais não deveriam relê nenhum canal');
    janela.intervalo.fn();
    await esperar();
    assert.equal(requisoes, 3);
    assert.deepEqual(chamadas, ['state']);
    chamadas.length = 0;
    janela.documento.visibilityState = 'hidden';
    janela.acordar('focus');
    await esperar();
    assert.equal(requisoes, 3, 'aba escondida não deveria buscar o pulso');
    janela.documento.visibilityState = 'visible';
    janela.acordar('visibilitychange');
    await esperar();
    assert.equal(requisoes, 4);
    assert.deepEqual(chamadas, []);
  } finally {
    harness.unmount();
    (globalThis as unknown as Record<string, unknown>).fetch = fetchOriginal;
  }
});

test('um primeiro pulso com erro ou sem tokens não grava a linha de base', async () => {
  const harness = criarHarness();
  initializeRuntime((specifier) => specifier === 'react' ? harness.React : {});
  const janela = instalarJanela();
  const chamadas: string[] = [];
  let passo = 0;
  const fetchOriginal = globalThis.fetch;
  (globalThis as unknown as Record<string, unknown>).fetch = () => {
    passo += 1;
    if (passo === 1) return Promise.resolve({ ok: false, status: 500, json: async () => ({}) });
    if (passo === 2) return Promise.resolve({ ok: true, status: 200, json: async () => ({}) });
    if (passo === 3) return resposta({ tokens: { state: 's1', settings: 'c1', simulado: 'm1', sources: 'f1' } });
    return resposta({ tokens: { state: 's1', settings: 'c2', simulado: 'm1', sources: 'f1' } });
  };
  try {
    const { useHostPulse } = await import('../src/client/hooks/useHostPulse.ts');
    const handler = (canal: string) => async () => { chamadas.push(canal); return true; };
    harness.render(() => useHostPulse({
      handlers: { state: handler('state'), settings: handler('settings'), simulado: handler('simulado'), sources: handler('sources') },
    }));
    const tick = janela.intervalo.fn;
    assert.ok(tick);
    tick();
    await esperar();
    assert.deepEqual(chamadas, [], 'pulso com erro não deveria chamar canal');
    tick();
    await esperar();
    assert.deepEqual(chamadas, [], 'resposta sem tokens não deveria chamar canal');
    tick();
    await esperar();
    assert.deepEqual(chamadas, [], 'o primeiro pulso válido só deveria gravar a linha de base');
    tick();
    await esperar();
    assert.deepEqual(chamadas, ['settings']);
  } finally {
    harness.unmount();
    (globalThis as unknown as Record<string, unknown>).fetch = fetchOriginal;
  }
});

test('o pulso não chama handler depois de desmontar com resposta tardia', async () => {
  const harness = criarHarness();
  initializeRuntime((specifier) => specifier === 'react' ? harness.React : {});
  const janela = instalarJanela();
  let resolver: (valor: unknown) => void = () => {};
  const fetchOriginal = globalThis.fetch;
  let chamadasPulso = 0;
  (globalThis as unknown as Record<string, unknown>).fetch = () => {
    chamadasPulso += 1;
    if (chamadasPulso === 1) {
      return new Promise((resolve) => { resolver = resolve; });
    }
    return resposta({ tokens: { state: 's1', settings: 'c1', simulado: 'm1', sources: 'f1' } });
  };
  try {
    const { useHostPulse } = await import('../src/client/hooks/useHostPulse.ts');
    const chamadas: string[] = [];
    harness.render(() => useHostPulse({
      handlers: {
        state: async () => { chamadas.push('state'); return true; },
        settings: async () => { chamadas.push('settings'); return true; },
        simulado: async () => { chamadas.push('simulado'); return true; },
        sources: async () => { chamadas.push('sources'); return true; },
      },
    }));
    const tick = janela.intervalo.fn;
    assert.ok(tick);
    tick();
    harness.unmount();
    resolver({ ok: true, status: 200, json: async () => ({ tokens: { state: 's1', settings: 'c1', simulado: 'm1', sources: 'f1' } }) });
    await esperar();
    assert.deepEqual(chamadas, [], 'resposta tardia não deveria chamar handler após desmontar');
  } finally {
    harness.unmount();
    (globalThis as unknown as Record<string, unknown>).fetch = fetchOriginal;
  }
});

test('runPush e changeLimit não mexem no estado depois de desmontar', async () => {
  const harness = criarHarness();
  initializeRuntime((specifier) => specifier === 'react' ? harness.React : {});
  const { useHostSync } = await import('../src/client/hooks/useHostSync.ts');
  const registros: string[] = [];
  const registrar = (nome: string) => (..._args: unknown[]) => { registros.push(nome); };
  const estado = emptyState();
  const refs = {
    stateRef: { current: estado },
    hostRef: { current: { ok: false, savedAt: '' } },
    pushRef: { current: { running: false, dirty: false, blocked: false } },
    formRef: { current: null },
    imagemRef: { current: null },
    explicacaoRef: { current: null },
    raizRef: { current: null },
    cartaoRef: { current: null },
    simuladoRef: { current: null },
    adiantandoRef: { current: false },
  };
  const pendentes: Array<{ resolver: (valor: unknown) => void; url: string }> = [];
  const fetchOriginal = globalThis.fetch;
  (globalThis as unknown as Record<string, unknown>).fetch = (url: string, init?: { method?: string }) => {
    const metodo = init?.method ?? 'GET';
    if (url === '/dsh-flashcards/settings' && metodo === 'GET') return resposta({ settings: {} });
    if (url === '/dsh-flashcards/state' && metodo === 'GET') {
      return resposta({ state: { ...estado, savedAt: 't0' } });
    }
    return new Promise((resolve) => { pendentes.push({ resolver: resolve, url }); });
  };
  try {
    const actions = harness.render(() => useHostSync({
      base: { state: estado, setState: registrar('base.setState'), setNotice: registrar('base.setNotice') },
      host: {
        setSaved: registrar('host.setSaved'), setMode: registrar('host.setMode'),
        setModeLoaded: registrar('host.setModeLoaded'), setDailyLimit: registrar('host.setDailyLimit'),
        setZone: registrar('host.setZone'), setWorkspaceRoot: registrar('host.setWorkspaceRoot'),
        dailyLimit: 8,
      },
      sources: {
        setLocalSaveOk: registrar('sources.setLocalSaveOk'), setExamName: registrar('sources.setExamName'),
        setSourcesEnabled: registrar('sources.setSourcesEnabled'), setAllowSourceRequests: registrar('sources.setAllowSourceRequests'),
        setAllowedDomains: registrar('sources.setAllowedDomains'),
      },
      questions: { setExamDate: registrar('questions.setExamDate') },
      refs,
      t: (chave: string) => chave,
    } as unknown as Parameters<typeof useHostSync>[0]));
    await esperar();
    assert.ok(actions.pullState);
    actions.commit({ ...estado } as Parameters<typeof actions.commit>[0]);
    assert.equal(pendentes.length, 1, 'commit deveria abrir o POST de estado');
    harness.unmount();
    const antes = registros.length;
    pendentes[0]?.resolver({ ok: true, status: 200, json: async () => ({ ok: true, savedAt: 't1', state: refs.stateRef.current }) });
    await esperar();
    assert.equal(registros.length, antes, 'runPush não deveria chamar setter depois de desmontar');
  } finally {
    (globalThis as unknown as Record<string, unknown>).fetch = fetchOriginal;
  }
});

test('changeLimit desmontado não desfaz o teto nem avisa erro', async () => {
  const harness = criarHarness();
  initializeRuntime((specifier) => specifier === 'react' ? harness.React : {});
  const { useHostSync } = await import('../src/client/hooks/useHostSync.ts');
  const registros: string[] = [];
  const registrar = (nome: string) => (..._args: unknown[]) => { registros.push(nome); };
  const estado = emptyState();
  const refs = {
    stateRef: { current: estado },
    hostRef: { current: { ok: false, savedAt: '' } },
    pushRef: { current: { running: false, dirty: false, blocked: false } },
  };
  let resolverPost: (valor: unknown) => void = () => {};
  const fetchOriginal = globalThis.fetch;
  (globalThis as unknown as Record<string, unknown>).fetch = (url: string, init?: { method?: string }) => {
    const metodo = init?.method ?? 'GET';
    if (url === '/dsh-flashcards/settings' && metodo === 'GET') return resposta({ settings: {} });
    if (url === '/dsh-flashcards/state' && metodo === 'GET') {
      return resposta({ state: { ...estado, savedAt: 't0' } });
    }
    return new Promise((resolve) => { resolverPost = resolve; });
  };
  try {
    const actions = harness.render(() => useHostSync({
      base: { state: estado, setState: registrar('base.setState'), setNotice: registrar('base.setNotice') },
      host: {
        setSaved: registrar('host.setSaved'), setMode: registrar('host.setMode'),
        setModeLoaded: registrar('host.setModeLoaded'), setDailyLimit: registrar('host.setDailyLimit'),
        setZone: registrar('host.setZone'), setWorkspaceRoot: registrar('host.setWorkspaceRoot'),
        dailyLimit: 8,
      },
      sources: {
        setLocalSaveOk: registrar('sources.setLocalSaveOk'), setExamName: registrar('sources.setExamName'),
        setSourcesEnabled: registrar('sources.setSourcesEnabled'), setAllowSourceRequests: registrar('sources.setAllowSourceRequests'),
        setAllowedDomains: registrar('sources.setAllowedDomains'),
      },
      questions: { setExamDate: registrar('questions.setExamDate') },
      refs,
      t: (chave: string) => chave,
    } as unknown as Parameters<typeof useHostSync>[0]));
    await esperar();
    actions.changeLimit(10);
    assert.ok(resolverPost);
    harness.unmount();
    const antes = registros.length;
    resolverPost({ ok: true, status: 200, json: async () => ({ settings: { dailyLimit: 10 } }) });
    await esperar();
    assert.equal(registros.length, antes, 'changeLimit não deveria chamar setter depois de desmontar');
  } finally {
    (globalThis as unknown as Record<string, unknown>).fetch = fetchOriginal;
  }
});
