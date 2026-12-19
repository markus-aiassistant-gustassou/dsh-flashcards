import { test } from 'node:test';
import assert from 'node:assert';
import { initializeRuntime } from '../src/client/runtime.ts';
import { themeKey } from '../src/shared/themes.ts';
import { createFakeReact } from './helpers/fake-react.ts';

type EngineModule = typeof import('../src/client/hooks/useSimuladoEngine.ts');
type EngineOptions = Parameters<EngineModule['useSimuladoEngine']>[0];

interface SimuladoCapturado {
  itens: string[];
  filtros: { materia: string; area: string; status: string; tema: string };
  livre: boolean;
  duracao: number;
}

function resolver<T>(proximo: unknown, atual: T): T {
  return typeof proximo === 'function' ? (proximo as (anterior: T) => T)(atual) : proximo as T;
}

let moduloDoMotor: EngineModule | null = null;

async function carregarMotor(): Promise<EngineModule> {
  if (moduloDoMotor) return moduloDoMotor;
  (globalThis as unknown as Record<string, unknown>).__PACKAGE_VERSION__ = '0.30.0-test';
  const fake = createFakeReact();
  initializeRuntime((specifier) => (specifier === 'react' ? fake.React : {}));
  moduloDoMotor = await import('../src/client/hooks/useSimuladoEngine.ts');
  return moduloDoMotor;
}

function criarCenario(
  modulo: EngineModule,
  cards: unknown[],
  progress: Record<string, unknown>,
  ajustesSim: Record<string, unknown> = {},
) {
  let simulado: SimuladoCapturado | null = null;
  let minimizadoCapturado = ajustesSim.minimizado === true;
  let caixa = true;
  let resultado: unknown = 'inicial';
  let lacunas: unknown = true;
  let fechouCustom = 0;
  let gravacoes = 0;
  const avisos: string[] = [];
  const sim = {
    simulado: null,
    setSimulado: (proximo: unknown) => { simulado = proximo as SimuladoCapturado | null; },
    minimizado: minimizadoCapturado,
    setMinimizado: (proximo: unknown) => { minimizadoCapturado = resolver(proximo, minimizadoCapturado); },
    alternarMinimizado: () => { minimizadoCapturado = !minimizadoCapturado; },
    caixaSimulado: true,
    setCaixaSimulado: (proximo: unknown) => { caixa = resolver(proximo, caixa); },
    simuladoQtd: 10,
    setSimuladoQtd: () => {},
    simuladoSegundos: 150,
    setSimuladoSegundos: () => {},
    simuladoMateria: 'História',
    setSimuladoMateria: () => {},
    simuladoArea: 'Humanas',
    setSimuladoArea: () => {},
    simuladoStatus: 'empacotados',
    setSimuladoStatus: () => {},
    treinoLivre: true,
    setTreinoLivre: () => {},
    faixaDias: 30,
    setFaixaDias: () => {},
    ...ajustesSim,
  };
  const acoes = modulo.useSimuladoEngine({
    base: { setNotice: (mensagem: string) => { avisos.push(mensagem); } },
    ui: { setResultado: (proximo: unknown) => { resultado = proximo; } },
    sim,
    questions: { setLacunasVisiveis: (proximo: unknown) => { lacunas = proximo; } },
    refs: {
      stateRef: { current: { progress } },
      simuladoRef: { current: null },
      raizRef: { current: null },
    },
    cards,
    today: '2026-12-18',
    commit: () => { gravacoes += 1; },
    fecharSimuladoCustom: () => { fechouCustom += 1; },
    t: (chave: string, vars?: Record<string, unknown>) => (
      chave === 'noticeSimStarted' ? chave + ':' + String(vars?.count) : chave
    ),
  } as unknown as EngineOptions);
  return {
    acoes,
    simulado: () => simulado,
    minimizado: () => minimizadoCapturado,
    caixa: () => caixa,
    resultado: () => resultado,
    lacunas: () => lacunas,
    fechouCustom: () => fechouCustom,
    gravacoes: () => gravacoes,
    avisos,
  };
}

const CARTOES_DE_TEMA = [
  { id: 't1', materia: 'Matemática', tag: 'Matemática - Funções', pergunta: 'p1' },
  { id: 't2', materia: 'Matemática', tag: 'Matemática - Funções', pergunta: 'p2' },
  { id: 't3', materia: 'Matemática', tag: 'Matemática - Funções', pergunta: 'p3' },
  { id: 'g1', materia: 'Matemática', tag: 'Matemática - Geometria', pergunta: 'pg' },
];

test('treinar tema abre a bateria com os cartões ativos, o rótulo e fecha o simulado do chat', async () => {
  const modulo = await carregarMotor();
  const cenario = criarCenario(modulo, CARTOES_DE_TEMA, {
    t1: { misses: 2 },
    t2: { misses: 1 },
    g1: { misses: 2 },
  });
  cenario.acoes.treinarTema(themeKey('Matemática - Funções'), 'Matemática - Funções');
  const simulado = cenario.simulado();
  assert.ok(simulado, 'deveria abrir o mini-simulado do tema');
  assert.deepEqual([...simulado.itens].sort(), ['t1', 't2', 't3']);
  assert.deepEqual(simulado.filtros, {
    materia: '',
    area: '',
    status: 'todos',
    tema: 'Matemática - Funções',
  });
  assert.equal(simulado.livre, true);
  assert.equal(simulado.duracao, 150);
  assert.equal(cenario.fechouCustom(), 1);
  assert.equal(cenario.caixa(), false);
  assert.equal(cenario.resultado(), null);
  assert.equal(cenario.lacunas(), false);
  assert.deepEqual(cenario.avisos, ['noticeSimStarted:3']);
  assert.equal(cenario.gravacoes(), 0);
});

test('treinar um tema sem cartão não abre bateria nem fecha o simulado do chat', async () => {
  const modulo = await carregarMotor();
  const cenario = criarCenario(modulo, CARTOES_DE_TEMA, {});
  cenario.acoes.treinarTema(themeKey('Matemática - Inexistente'), 'Matemática - Inexistente');
  assert.equal(cenario.simulado(), null);
  assert.equal(cenario.caixa(), true);
  assert.equal(cenario.fechouCustom(), 0);
  assert.deepEqual(cenario.avisos, ['themeEmpty']);
});

test('o mini-simulado comum continua usando só cartões com erro e sem tema', async () => {
  const modulo = await carregarMotor();
  const cenario = criarCenario(
    modulo,
    CARTOES_DE_TEMA,
    { t1: { misses: 2 }, t2: { misses: 1 }, g1: { misses: 2 } },
    { simuladoMateria: '', simuladoArea: '', simuladoStatus: 'todos' },
  );
  cenario.acoes.iniciarSimulado();
  const simulado = cenario.simulado();
  assert.ok(simulado, 'deveria abrir o mini-simulado comum');
  assert.deepEqual([...simulado.itens].sort(), ['g1', 't1', 't2']);
  assert.equal(simulado.filtros.tema, '');
});

test('bateria nova nasce desminimizada mesmo com o minimizado ligado antes', async () => {
  const modulo = await carregarMotor();
  const cenario = criarCenario(
    modulo,
    CARTOES_DE_TEMA,
    { t1: { misses: 2 } },
    { simuladoMateria: '', simuladoArea: '', simuladoStatus: 'todos', minimizado: true },
  );
  assert.equal(cenario.minimizado(), true);
  cenario.acoes.iniciarSimulado();
  assert.ok(cenario.simulado(), 'deveria abrir a bateria');
  assert.equal(cenario.minimizado(), false);
});
