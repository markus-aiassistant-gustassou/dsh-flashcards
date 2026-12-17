import { test } from 'node:test';
import assert from 'node:assert';
import {
  EXPLICACAO_MAX,
  SEMANAS_MAX,
  comExplicacao,
  comRetratoSemanal,
  evolucaoSemanal,
  mergeExplicacoes,
  mergeSemanas,
  normalizeExplicacao,
  normalizeExplicacoes,
  normalizeSemanas,
  semanaDe,
  temaContagens,
  type Semanas,
} from '../src/shared/anotacoes.ts';
import { STATE_VERSION, contentKey, mergeStates, normalizeState } from '../src/shared/merge.ts';

// ---------------- explicação escrita ----------------

test('a explicação vazia não entra e o texto é aparado', () => {
  assert.equal(normalizeExplicacao({ texto: '   ', at: 't1' }), null);
  assert.equal(normalizeExplicacao(null), null);
  assert.deepEqual(
    normalizeExplicacao({ texto: '  somei os dois triângulos  ', at: 't1' }),
    { texto: 'somei os dois triângulos', at: 't1' },
  );
});

test('a explicação tem no máximo 600 caracteres e dois parágrafos', () => {
  const longo = 'a'.repeat(EXPLICACAO_MAX + 200);
  const cortado = normalizeExplicacao({ texto: longo, at: 't1' });
  assert.ok(cortado);
  assert.equal(cortado.texto.length, EXPLICACAO_MAX);
  const paragrafos = normalizeExplicacao({ texto: 'um\n\n\n\ndois\n\n três', at: 't1' });
  assert.ok(paragrafos);
  assert.equal(paragrafos.texto, 'um\n\ndois\n\n três');
});

test('a explicação mais nova vence nas duas ordens', () => {
  const a = { q3: { texto: 'primeira', at: '2026-12-09T10:00:00.000Z' } };
  const b = { q3: { texto: 'segunda', at: '2026-12-10T10:00:00.000Z' } };
  assert.equal(mergeExplicacoes(a, b).q3?.texto, 'segunda');
  assert.equal(mergeExplicacoes(b, a).q3?.texto, 'segunda');
});

test('no mesmo carimbo a explicação escolhida não depende da ordem', () => {
  const a = { q3: { texto: 'aaa', at: 't1' } };
  const b = { q3: { texto: 'bbb', at: 't1' } };
  assert.equal(mergeExplicacoes(a, b).q3?.texto, mergeExplicacoes(b, a).q3?.texto);
});

test('responder sem escrever não apaga a explicação anterior', () => {
  const antes = { q3: { texto: 'o que eu fiz', at: 't1' } };
  assert.deepEqual(comExplicacao(antes, 'q3', '', 't2'), antes);
  assert.deepEqual(comExplicacao(antes, 'q3', '   ', 't2'), antes);
});

test('responder escrevendo troca a explicação do cartão', () => {
  const depois = comExplicacao({ q3: { texto: 'antigo', at: 't1' } }, 'q3', 'novo caminho', 't2');
  assert.deepEqual(depois.q3, { texto: 'novo caminho', at: 't2' });
});

// ---------------- semana ISO ----------------

test('a semana ISO cobre a virada do ano', () => {
  // Valores conferidos com datetime.isocalendar() do Python.
  assert.equal(semanaDe('2026-01-01'), '2026-W01');
  assert.equal(semanaDe('2026-01-04'), '2026-W01');
  assert.equal(semanaDe('2026-01-05'), '2026-W02');
  assert.equal(semanaDe('2026-12-07'), '2026-W50');
  assert.equal(semanaDe('2026-12-12'), '2026-W50');
  assert.equal(semanaDe('2026-12-31'), '2026-W53');
  assert.equal(semanaDe('2027-01-01'), '2026-W53');
  assert.equal(semanaDe('2024-12-30'), '2025-W01');
});

test('data fora do calendário não vira semana', () => {
  assert.equal(semanaDe('2026-02-30'), '');
  assert.equal(semanaDe('2026-13-01'), '');
  assert.equal(semanaDe(''), '');
  assert.equal(semanaDe(null), '');
});

// ---------------- retrato semanal ----------------

test('o retrato da semana é gravado uma vez e não é reescrito', () => {
  const temas = { 'area-um': { label: 'Área - um', level: 2, hits: 3, misses: 1, at: 't1' } };
  const primeiro = comRetratoSemanal({}, '2026-12-12', temas, 't1');
  assert.deepEqual(primeiro['2026-W50'], { at: 't1', temas: { 'area-um': { h: 3, m: 1 } } });
  const depois = comRetratoSemanal(primeiro, '2026-12-12', {
    'area-um': { label: 'Área - um', level: 3, hits: 8, misses: 2, at: 't2' },
  }, 't2');
  assert.deepEqual(depois['2026-W50'], primeiro['2026-W50']);
});

test('o retrato guarda só as 12 semanas mais recentes', () => {
  const mapa: Semanas = {};
  for (let i = 1; i <= 15; i += 1) {
    mapa['2026-W' + String(i).padStart(2, '0')] = { at: 't' + i, temas: { a: { h: i, m: 0 } } };
  }
  mapa['2026-W54'] = { at: 'fora', temas: { a: { h: 1, m: 0 } } };
  const salvo = normalizeSemanas(mapa);
  const chaves = Object.keys(salvo);
  assert.equal(chaves.length, SEMANAS_MAX);
  assert.equal(chaves[0], '2026-W04');
  assert.equal(chaves[chaves.length - 1], '2026-W15');
  assert.equal(salvo['2026-W54'], undefined);
});

test('a fusão da semana fica com o retrato mais antigo', () => {
  const cedo = { '2026-W49': { at: 't1', temas: { a: { h: 1, m: 0 } } } };
  const tarde = { '2026-W49': { at: 't2', temas: { a: { h: 9, m: 4 } } } };
  assert.deepEqual(mergeSemanas(cedo, tarde)['2026-W49'], cedo['2026-W49']);
  assert.deepEqual(mergeSemanas(tarde, cedo)['2026-W49'], cedo['2026-W49']);
});

test('no mesmo carimbo da semana, cada contador fica com o maior', () => {
  const a = { '2026-W49': { at: 't1', temas: { tema: { h: 4, m: 1 } } } };
  const b = { '2026-W49': { at: 't1', temas: { tema: { h: 2, m: 3 }, outro: { h: 1, m: 0 } } } };
  const unido = mergeSemanas(a, b)['2026-W49'];
  assert.ok(unido);
  assert.deepEqual(unido.temas.tema, { h: 4, m: 3 });
  assert.deepEqual(unido.temas.outro, { h: 1, m: 0 });
  assert.deepEqual(mergeSemanas(b, a), mergeSemanas(a, b));
});

test('a evolução soma esta semana e a semana passada', () => {
  const semanas = {
    '2026-W49': { at: 'b', temas: { tema: { h: 2, m: 1 } } },
    '2026-W50': { at: 'c', temas: { tema: { h: 5, m: 2 } } },
  };
  const temas = { tema: { label: 'Tema', level: 3, hits: 8, misses: 4, at: 'x' } };
  const conta = evolucaoSemanal(semanas, '2026-12-12', temas);
  assert.equal(conta.temAtual, true);
  assert.equal(conta.temAnterior, true);
  assert.deepEqual(conta.estaSemana, { h: 3, m: 2 });
  assert.deepEqual(conta.semanaAnterior, { h: 3, m: 1 });
  assert.deepEqual(conta.porTemaSemanaPassada, { tema: { h: 3, m: 1 } });
});

test('a evolução nunca fica negativa quando o tema sumiu', () => {
  const semanas = {
    '2026-W49': { at: 'b', temas: { velho: { h: 7, m: 5 } } },
    '2026-W50': { at: 'c', temas: { velho: { h: 8, m: 6 } } },
  };
  const conta = evolucaoSemanal(semanas, '2026-12-12', { novo: { label: 'Novo', level: 1, hits: 1, misses: 0 } });
  assert.deepEqual(conta.estaSemana, { h: 1, m: 0 });
  assert.deepEqual(conta.semanaAnterior, { h: 1, m: 1 });
  assert.deepEqual(conta.porTemaSemanaPassada, { velho: { h: 1, m: 1 } });
});

test('sem retrato, a evolução fica vazia em vez de inventar número', () => {
  const conta = evolucaoSemanal({}, '2026-12-12', { tema: { hits: 4, misses: 1 } });
  assert.equal(conta.temAtual, false);
  assert.equal(conta.temAnterior, false);
  assert.deepEqual(conta.estaSemana, { h: 0, m: 0 });
  assert.deepEqual(conta.porTemaSemanaPassada, {});
});

test('as contagens por tema ignoram tema zerado', () => {
  assert.deepEqual(temaContagens({ a: { hits: 0, misses: 0 }, b: { hits: 2, misses: 1 } }), {
    b: { h: 2, m: 1 },
  });
});

// ---------------- estado ----------------

test('um arquivo da versão 3 abre na 4 com os mapas vazios', () => {
  const estado = normalizeState({
    version: 3,
    progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-12', at: 't1' } },
    cards: [],
    deleted: [],
    themes: { 'area-um': { label: 'Área - um', level: 1, hits: 1, misses: 0, at: 't1' } },
    daily: { '2026-12-09': ['q3'] },
  });
  assert.equal(estado.version, STATE_VERSION);
  assert.equal(estado.version, 4);
  assert.deepEqual(estado.explicacoes, {});
  assert.deepEqual(estado.semanas, {});
  assert.deepEqual(estado.daily['2026-12-09'], ['q3']);
});

test('a fusão preserva explicação e retrato e é idempotente', () => {
  const a = normalizeState({
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    explicacoes: { q3: { texto: 'meu caminho', at: 't1' } },
    semanas: { '2026-W50': { at: 't1', temas: { 'area-um': { h: 2, m: 1 } } } },
  });
  const b = normalizeState({
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    explicacoes: { q27: { texto: 'outro', at: 't2' } },
    semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 1, m: 0 } } } },
  });
  const unido = mergeStates(a, b);
  assert.equal(unido.explicacoes.q3?.texto, 'meu caminho');
  assert.equal(unido.explicacoes.q27?.texto, 'outro');
  assert.ok(unido.semanas['2026-W49']);
  assert.ok(unido.semanas['2026-W50']);
  assert.equal(contentKey(unido), contentKey(mergeStates(unido, b)));
  assert.equal(contentKey(unido), contentKey(mergeStates(b, unido)));
});

test('a explicação de um cartão removido de vez não fica no estado', () => {
  const unido = mergeStates(
    normalizeState({
      version: 4, progress: {}, cards: [], deleted: [{ id: 'c1', at: 't2' }],
      explicacoes: { c1: { texto: 'some', at: 't1' } },
    }),
    normalizeState({
      version: 4, progress: {}, cards: [], deleted: [], explicacoes: { c1: { texto: 'some', at: 't1' } },
    }),
  );
  assert.equal(unido.explicacoes.c1, undefined);
});

test('a chave de conteúdo muda quando a explicação ou a semana mudam', () => {
  const base = normalizeState({ version: 4, progress: {}, cards: [], deleted: [] });
  const comExplicacaoSalva = { ...base, explicacoes: { q3: { texto: 'a', at: 't1' } } };
  const comSemana = { ...base, semanas: { '2026-W50': { at: 't1', temas: { 'area-um': { h: 1, m: 0 } } } } };
  assert.notEqual(contentKey(base), contentKey(comExplicacaoSalva));
  assert.notEqual(contentKey(base), contentKey(comSemana));
  assert.notEqual(contentKey(comExplicacaoSalva), contentKey(comSemana));
});
