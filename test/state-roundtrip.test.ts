import { test } from 'node:test';
import assert from 'node:assert';
import { EXPLICACAO_MAX, comExplicacao, evolucaoSemanal, semanaDe } from '../src/shared/anotacoes.ts';
import { contentKey, emptyState, mergeStates, normalizeState } from '../src/shared/merge.ts';
import { applyThemeTombstones, themeKey } from '../src/shared/themes.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import { valorDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

const ESTADOS: unknown[] = [
  {
    version: 2,
    progress: {
      q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T10:00:00.000Z' },
      q27: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-13', at: '2026-12-09T11:00:00.000Z' },
    },
    cards: [],
    deleted: [],
    last: null,
  },
  {
    version: 2,
    progress: {
      q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-12', at: '2026-12-09T10:00:00.000Z', streak: 0, causas: { conceito: 1, conta: 0, leitura: 0 }, ultimaCausa: 'conceito', answeredOn: '2026-12-09' },
    },
    cards: [],
    deleted: [],
    last: null,
  },
  {
    version: 2,
    progress: { c1: { hits: 2, misses: 0, at: '2026-12-09T10:00:00.000Z' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }],
    deleted: [],
    last: null,
  },
  {
    version: 2,
    progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'um', at: '2026-12-09T10:00:00.000Z' }],
    deleted: [],
    last: null,
  },
  {
    version: 2,
    progress: {},
    cards: [{
      id: 'c1', pergunta: 'p', resposta: 'r', tag: 'Área - um', at: '2026-12-09T10:00:00.000Z',
      imagem: { id: 'a'.repeat(64), mediaType: 'image/png', width: 1, height: 1, alt: '' },
      causaOriginal: 'conta', dica2: 'passo dois', variacaoDe: 'q3',
    }],
    deleted: [],
    themes: {},
    last: null,
  },
  {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: '2026-12-09T10:00:00.000Z' } },
    tags: { q3: { tag: 'Área - assunto', at: 't2' } },
    themeDeleted: [{ key: 'area-antiga', at: 't2' }],
    last: null,
  },
  {
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    edits: { q3: { pergunta: 'a', resposta: 'r', dica: '', dica2: '', at: 't1' } },
    ocultos: { q27: { at: 't1', oculto: true } },
    daily: { '2026-12-09': ['q3', 'q27'], '2026-12-08': ['q40'] },
    explicacoes: { q3: { texto: 'pensei em 4!', at: 't1' } },
    semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 2, m: 1 } } } },
  },
];

test('a fusão de estados crus é idempotente e comutativa', () => {
  for (const estado of ESTADOS) {
    assert.equal(contentKey(mergeStates(estado, estado)), contentKey(estado));
    assert.equal(contentKey(mergeStates(estado, emptyState())), contentKey(estado));
  }
  for (const a of ESTADOS) {
    for (const b of ESTADOS) {
      assert.equal(
        contentKey(mergeStates(a, b)),
        contentKey(mergeStates(b, a)),
        'fusão divergiu em ' + JSON.stringify([a, b]),
      );
    }
  }
});

test('a fusão é simétrica também no empate de horário', () => {
  const empates: Array<[unknown, unknown]> = [
    [
      { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'um', at: '2026-12-09T10:00:00.000Z' }], deleted: [], themes: {} },
      { version: 2, progress: {}, cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'dois', at: '2026-12-09T10:00:00.000Z' }], deleted: [], themes: {} },
    ],
    [
      { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: '2026-12-09T10:00:00.000Z' } } },
      { version: 2, progress: {}, cards: [], deleted: [], themes: { 'area-assunto': { label: 'Área - assunto', level: 4, hits: 5, misses: 1, at: '2026-12-09T10:00:00.000Z' } } },
    ],
    [
      { version: 4, progress: {}, cards: [], deleted: [], semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 4, m: 1 } } } } },
      { version: 4, progress: {}, cards: [], deleted: [], semanas: { '2026-W49': { at: 't1', temas: { 'area-um': { h: 2, m: 3 }, 'area-dois': { h: 1, m: 0 } } } } },
    ],
  ];
  for (const [a, b] of empates) {
    const esquerda = mergeStates(a, b);
    const direita = mergeStates(b, a);
    assert.equal(contentKey(esquerda), contentKey(direita));
    assert.deepEqual(esquerda.cards, direita.cards);
  }
});

test('a semana e a evolução são calculadas a partir do estado', () => {
  const semanasEsperadas: Array<[string, string]> = [
    ['2026-01-01', '2026-W01'],
    ['2026-01-04', '2026-W01'],
    ['2026-12-12', '2026-W50'],
    ['2026-12-31', '2026-W53'],
    ['2027-01-01', '2026-W53'],
    ['2024-12-30', '2025-W01'],
  ];
  for (const [dia, esperada] of semanasEsperadas) assert.equal(semanaDe(dia), esperada, dia);
  const semanas = {
    '2026-W49': { at: 'b', temas: { tema: { h: 2, m: 1 } } },
    '2026-W50': { at: 'c', temas: { tema: { h: 5, m: 2 } } },
  };
  const temas = { tema: { label: 'Tema', level: 3, hits: 8, misses: 4, at: 'x' } };
  assert.deepEqual(evolucaoSemanal(semanas, '2026-12-12', temas), {
    temAtual: true,
    temAnterior: true,
    estaSemana: { h: 3, m: 2 },
    semanaAnterior: { h: 3, m: 1 },
    porTemaSemanaPassada: { tema: { h: 3, m: 1 } },
  });
});

test('a explicação tem limite e não é apagada por texto vazio', () => {
  const longo = 'x'.repeat(900);
  const gravada = valorDe(comExplicacao({}, 'q3', longo, 't1'), 'q3');
  assert.equal(gravada.texto.length, EXPLICACAO_MAX);
  assert.equal(gravada.at, 't1');
  const antes = { q3: { texto: 'antes', at: 't1' } };
  const depois = valorDe(comExplicacao(antes, 'q3', '', 't2'), 'q3');
  assert.equal(depois.texto, 'antes');
  assert.equal(depois.at, 't1');
});

test('arquivo de versão futura não perde cartões', () => {
  const futuro = {
    version: 4,
    progress: { q3: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-20' } },
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }],
    deleted: [],
  };
  const estado = T.migrateState(futuro);
  assert.equal(estado.cards.length, 1);
  assert.equal(valorDe(estado.progress, 'q3').stage, 2);
});

test('a fusão do painel normaliza estados crus como o host', () => {
  const a = {
    version: 2,
    progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-20', at: 't1' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r', at: 't1' }],
    deleted: [],
  };
  const b = {
    version: 2,
    progress: { q27: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-15', at: 't2' } },
    cards: [],
    deleted: [{ id: 'c1', at: 't3' }],
  };
  const host = mergeStates(normalizeState(a), normalizeState(b));
  const painel = mergeStates(T.migrateState(a), T.migrateState(b));
  assert.equal(contentKey(host), contentKey(painel));
  assert.equal(painel.cards.length, 0);
  assert.equal(painel.progress.c1, undefined);
});

test('a chave longa e a lápide antiga são iguais nas duas metades', () => {
  const tag = 'Área - ' + 'z'.repeat(70);
  const nova = themeKey(tag);
  const antiga = nova.slice(0, 64).replace(/-+$/, '');
  assert.equal(nova, 'area-' + 'z'.repeat(70));
  assert.notEqual(antiga, nova);
  const themes = { [nova]: { label: tag, level: 1, hits: 1, misses: 0, at: 't1' } };
  const deleted = [{ key: antiga, at: 't2' }];
  assert.deepEqual(applyThemeTombstones(themes, deleted), {});
});
