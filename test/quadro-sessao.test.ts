import { test } from 'node:test';
import assert from 'node:assert';
import { initializeRuntime } from '../src/client/runtime.ts';

(globalThis as unknown as Record<string, unknown>).__PACKAGE_VERSION__ = '0.30.0-test';
const { QuadroDaSessao } = await import('../src/client/components/QuadroDaSessao.ts');

interface ElementoFalso {
  type: unknown;
  props: Record<string, unknown>;
  children: unknown[];
}

interface StateSlot {
  kind: 'state';
  value: unknown;
}

interface RefSlot {
  kind: 'ref';
  ref: { current: unknown };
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
  return Boolean(anterior && atual)
    && anterior!.length === atual!.length
    && anterior!.every((valor, indice) => Object.is(valor, atual![indice]));
}

const BASE_PROPS = {
  aberto: true,
  minimizado: false,
  emSimulado: false,
  chaveQuestao: 'dia:q1',
  cor: 'tinta',
  ferramenta: 'escrever',
  aoSelecionarCor: () => {},
  aoSelecionarFerramenta: () => {},
  aoMinimizar: () => {},
  aoExpandir: () => {},
  enunciadoFixo: true,
  aoSelecionarEnunciadoFixo: () => {},
};

const Componente = QuadroDaSessao as unknown as (props: Record<string, unknown>) => ElementoFalso | null;

/** React mínimo com efeitos para observar a limpeza sem depender do painel inteiro. */
function criarHarness() {
  const slots: Array<Slot | undefined> = [];
  let index = 0;
  let dirty = false;
  let propsAtuais: Record<string, unknown> = {};
  let elementoAtual: ElementoFalso | null = null;

  const React = {
    createElement(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): ElementoFalso {
      return { type, props: props ?? {}, children };
    },
    useState(initial: unknown): [unknown, (next: unknown) => void] {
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
      const estado = slot as StateSlot;
      return [estado.value, (next: unknown) => {
        const novo = typeof next === 'function'
          ? (next as (anterior: unknown) => unknown)(estado.value)
          : next;
        if (Object.is(novo, estado.value)) return;
        estado.value = novo;
        dirty = true;
      }];
    },
    useRef(initial: unknown): { current: unknown } {
      const posicao = index;
      index += 1;
      let slot = slots[posicao];
      if (!slot) {
        slot = { kind: 'ref', ref: { current: initial } };
        slots[posicao] = slot;
      }
      assert.equal(slot.kind, 'ref', 'a ordem dos hooks mudou');
      return (slot as RefSlot).ref;
    },
    useEffect(effect: () => unknown, deps?: readonly unknown[]): void {
      const posicao = index;
      index += 1;
      const atual = slots[posicao];
      if (!atual) {
        slots[posicao] = {
          kind: 'effect',
          deps: deps ? deps.slice() : undefined,
          effect,
          pending: true,
        };
        return;
      }
      assert.equal(atual.kind, 'effect', 'a ordem dos hooks mudou');
      const efeito = atual as EffectSlot;
      if (!mesmoDeps(efeito.deps, deps)) {
        efeito.deps = deps ? deps.slice() : undefined;
        efeito.effect = effect;
        efeito.pending = true;
      }
    },
  };

  function render(props: Record<string, unknown>): ElementoFalso | null {
    propsAtuais = props;
    let voltas = 0;
    do {
      dirty = false;
      index = 0;
      elementoAtual = Componente(props);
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
    return elementoAtual;
  }

  function atualizarProps(parciais: Record<string, unknown>): ElementoFalso | null {
    return render({ ...propsAtuais, ...parciais });
  }

  function agir(acao: (elemento: ElementoFalso) => void): ElementoFalso | null {
    assert.ok(elementoAtual, 'o quadro deveria estar aberto');
    acao(elementoAtual);
    if (dirty) render(propsAtuais);
    return elementoAtual;
  }

  return { React, render, atualizarProps, agir };
}

function montarQuadro() {
  const harness = criarHarness();
  initializeRuntime((specifier) => (specifier === 'react' ? harness.React : {}));
  return harness;
}

function adicionarTraco(harness: ReturnType<typeof montarQuadro>): ElementoFalso {
  const elemento = harness.agir((quadro) => {
    const terminar = quadro.props.aoTerminarTraco as (traco: unknown) => void;
    terminar({ cor: 'tinta', pontos: [{ x: 0.5, y: 0.5 }] });
  });
  assert.ok(elemento, 'o quadro deveria continuar aberto');
  return elemento;
}

test('desligada, a limpeza ao trocar de questão preserva os traços', () => {
  const quadro = montarQuadro();
  let elemento = quadro.render(BASE_PROPS);
  assert.ok(elemento);
  elemento = adicionarTraco(quadro);
  assert.equal((elemento.props.tracos as unknown[]).length, 1);

  elemento = quadro.atualizarProps({ chaveQuestao: 'dia:q2' });
  assert.ok(elemento);
  assert.equal((elemento.props.tracos as unknown[]).length, 1);
});

test('minimizado, a sessão devolve a barrinha em vez do quadro', () => {
  const quadro = montarQuadro();
  const elemento = quadro.render({ ...BASE_PROPS, minimizado: true });
  assert.ok(elemento);
  assert.equal(elemento.type, 'div');
  assert.equal(elemento.props['data-quadro-minimizado'], '');
});

test('ligada, marcar a opção não apaga e a troca seguinte de questão apaga', () => {
  const quadro = montarQuadro();
  let elemento = quadro.render(BASE_PROPS);
  assert.ok(elemento);
  elemento = adicionarTraco(quadro);
  elemento = quadro.agir((atual) => {
    const alterar = atual.props.aoAlterarLimparAoTrocar as (valor: boolean) => void;
    alterar(true);
  });
  assert.ok(elemento);
  assert.equal(elemento.props.limparAoTrocar, true);
  assert.equal((elemento.props.tracos as unknown[]).length, 1);

  elemento = quadro.atualizarProps({ chaveQuestao: 'dia:q2' });
  assert.ok(elemento);
  assert.equal((elemento.props.tracos as unknown[]).length, 0);
});

test('ligada, a limpeza também acontece com o quadro fechado', () => {
  const quadro = montarQuadro();
  let elemento = quadro.render(BASE_PROPS);
  assert.ok(elemento);
  elemento = adicionarTraco(quadro);
  quadro.agir((atual) => {
    const alterar = atual.props.aoAlterarLimparAoTrocar as (valor: boolean) => void;
    alterar(true);
  });

  assert.equal(quadro.atualizarProps({ aberto: false }), null);
  assert.equal(quadro.atualizarProps({ chaveQuestao: 'dia:q2' }), null);
  elemento = quadro.atualizarProps({ aberto: true });
  assert.ok(elemento);
  assert.equal((elemento.props.tracos as unknown[]).length, 0);
});

const TRACO_SALVO = { cor: 'azul', pontos: [{ x: 0.25, y: 0.5 }] };

function sessaoQuadro(parcial: Record<string, unknown>) {
  return {
    salvoEm: '2026-12-19T12:00:00.000Z',
    chaveQuestao: 'dia:q1',
    aberto: true,
    cor: 'tinta',
    ferramenta: 'escrever',
    limparAoTrocar: false,
    enunciadoFixo: true,
    enunciadoAlturaMaxima: false,
    textoReconhecido: '',
    tracos: [TRACO_SALVO],
    ...parcial,
  };
}

test('o retrato inicial do quadro restaura traços e texto da mesma questão', () => {
  const quadro = montarQuadro();
  const elemento = quadro.render({
    ...BASE_PROPS,
    sessaoQuadroInicial: sessaoQuadro({ textoReconhecido: 'três mais três' }),
  });
  assert.ok(elemento);
  assert.deepEqual(elemento.props.tracos, [TRACO_SALVO]);
  assert.equal(elemento.props.textoReconhecido, 'três mais três');
  assert.equal(elemento.props.reconhecimentoStatus, 'pronto');
});

test('retrato de outra questão com limpar ao trocar ligado não volta', () => {
  const quadro = montarQuadro();
  const elemento = quadro.render({
    ...BASE_PROPS,
    sessaoQuadroInicial: sessaoQuadro({ chaveQuestao: 'dia:q9', limparAoTrocar: true, textoReconhecido: 'velho' }),
  });
  assert.ok(elemento);
  assert.deepEqual(elemento.props.tracos, []);
  assert.equal(elemento.props.textoReconhecido, '');
  assert.equal(elemento.props.limparAoTrocar, true);
});

test('retrato de outra questão sem limpar ao trocar ainda restaura os traços', () => {
  const quadro = montarQuadro();
  const elemento = quadro.render({
    ...BASE_PROPS,
    sessaoQuadroInicial: sessaoQuadro({ chaveQuestao: 'dia:q9', limparAoTrocar: false }),
  });
  assert.ok(elemento);
  assert.deepEqual(elemento.props.tracos, [TRACO_SALVO]);
});

test('seção remota mais nova é aplicada quando o quadro não foi tocado', () => {
  const quadro = montarQuadro();
  assert.ok(quadro.render(BASE_PROPS));
  const elemento = quadro.atualizarProps({
    sessaoQuadroRemota: sessaoQuadro({ salvoEm: '2026-12-19T13:00:00.000Z', textoReconhecido: 'do servidor' }),
  });
  assert.ok(elemento);
  assert.deepEqual(elemento.props.tracos, [TRACO_SALVO]);
  assert.equal(elemento.props.textoReconhecido, 'do servidor');
});

test('seção remota não sobrescreve escrita feita nesta abertura', () => {
  const quadro = montarQuadro();
  let elemento = quadro.render(BASE_PROPS);
  assert.ok(elemento);
  elemento = adicionarTraco(quadro);
  elemento = quadro.atualizarProps({
    sessaoQuadroRemota: sessaoQuadro({ salvoEm: '2026-12-19T13:00:00.000Z', textoReconhecido: 'do servidor' }),
  });
  assert.ok(elemento);
  assert.deepEqual(elemento.props.tracos, [{ cor: 'tinta', pontos: [{ x: 0.5, y: 0.5 }] }]);
  assert.equal(elemento.props.textoReconhecido, '');
});

test('terminar um traço grava a seção do quadro para o pai', () => {
  const gravadas: Array<Record<string, unknown>> = [];
  const quadro = montarQuadro();
  let elemento = quadro.render({
    ...BASE_PROPS,
    aoSalvarSessaoQuadro: (campos: Record<string, unknown>) => { gravadas.push(campos); },
  });
  assert.ok(elemento);
  assert.equal(gravadas.length, 0, 'a montagem sozinha não grava');
  elemento = adicionarTraco(quadro);
  assert.ok(elemento);
  assert.equal(gravadas.length, 1);
  assert.equal(gravadas[0]?.chaveQuestao, 'dia:q1');
  assert.deepEqual(gravadas[0]?.tracos, [{ cor: 'tinta', pontos: [{ x: 0.5, y: 0.5 }] }]);
});
