import { test } from 'node:test';
import assert from 'node:assert';
import {
  diagnosticoPorMateria,
  montarSimulado,
  resumirSimulado,
  segundosUsados,
  ticSimulado,
} from '../src/shared/logic.ts';
import { themeKey } from '../src/shared/themes.ts';
import { itemDe } from './helpers/test-access.ts';

const CARTOES_DIAG = [
  { id: 'a', materia: 'Matemática', tag: 'Matemática - x', pergunta: 'pa' },
  { id: 'b', materia: 'Matemática', tag: 'Matemática - x', pergunta: 'pb' },
  { id: 'c', materia: 'Física', tag: 'Física - y', pergunta: 'pc' },
  { id: 'd', materia: 'História', tag: 'História - z', pergunta: 'pd' },
];

test('o diagnóstico por matéria ordena da pior taxa para a melhor', () => {
  const progress = {
    a: { hits: 3, misses: 1, at: 't1' },
    c: { hits: 0, misses: 2, at: 't1' },
  };
  const rows = diagnosticoPorMateria(CARTOES_DIAG, progress, '2026-12-09');
  assert.deepEqual(rows.map((row) => row.materia), ['Física', 'Matemática', 'História']);
  const fisica = itemDe(rows, 0);
  const matematica = itemDe(rows, 1);
  const historia = itemDe(rows, 2);
  assert.equal(fisica.taxa, 0);
  assert.equal(matematica.taxa, 0.75);
  assert.equal(matematica.acertos, 3);
  assert.equal(matematica.erros, 1);
  assert.equal(matematica.cartoes, 2);
  assert.equal(historia.taxa, null);
  assert.equal(historia.cartoes, 1);
});

test('o diagnóstico conta pendentes de hoje', () => {
  const progress = { c: { hits: 0, misses: 2, nextDue: '2026-12-20', at: 't1' } };
  const rows = diagnosticoPorMateria(CARTOES_DIAG, progress, '2026-12-09');
  const fisica = rows.find((row) => row.materia === 'Física');
  assert.ok(fisica);
  assert.equal(fisica.pendentes, 0);
  const matematica = rows.find((row) => row.materia === 'Matemática');
  assert.ok(matematica);
  assert.equal(matematica.pendentes, 2);
});

function cartoesComErro() {
  return [
    { id: 'm1', materia: 'Matemática', pergunta: 'pm1' },
    { id: 'm2', materia: 'Matemática', pergunta: 'pm2' },
    { id: 'f1', materia: 'Física', pergunta: 'pf1' },
    { id: 'h1', materia: 'História', pergunta: 'ph1' },
  ];
}

test('o simulado mistura matérias e respeita a quantidade', () => {
  const progress = {
    m1: { hits: 0, misses: 1, at: 't1' },
    m2: { hits: 0, misses: 1, at: 't1' },
    f1: { hits: 0, misses: 1, at: 't1' },
    h1: { hits: 0, misses: 1, at: 't1' },
  };
  const lista = montarSimulado(cartoesComErro(), progress, { quantidade: 4, semente: 7 });
  assert.equal(lista.itens.length, 4);
  assert.equal(lista.pedido, 4);
  assert.equal(lista.disponiveis, 4);
  const materias = lista.itens.map((id) => cartoesComErro().find((c) => c.id === id)?.materia);
  assert.equal(new Set(materias).size, 3);
  const primeira = materias[0];
  const segunda = materias[1];
  assert.ok(primeira !== undefined && segunda !== undefined);
  // As duas primeiras sempre trocam de matéria.
  assert.notEqual(primeira, segunda);
});

test('o simulado é determinístico com a mesma semente', () => {
  const progress = { m1: { misses: 1 }, m2: { misses: 1 }, f1: { misses: 1 }, h1: { misses: 1 } };
  const um = montarSimulado(cartoesComErro(), progress, { quantidade: 4, semente: 42 });
  const dois = montarSimulado(cartoesComErro(), progress, { quantidade: 4, semente: 42 });
  assert.deepEqual(um, dois);
});

test('o simulado só usa cartões com erro e avisa quando tem menos', () => {
  const progress = { m1: { hits: 3, misses: 0 }, m2: { hits: 0, misses: 2 } };
  const lista = montarSimulado(cartoesComErro(), progress, { quantidade: 10, semente: 1 });
  assert.deepEqual(lista.itens, ['m2']);
  assert.equal(lista.disponiveis, 1);
  assert.equal(lista.pedido, 10);
});

test('o simulado sem nenhum erro devolve lista vazia', () => {
  const lista = montarSimulado(cartoesComErro(), {}, { quantidade: 5, semente: 1 });
  assert.deepEqual(lista.itens, []);
  assert.equal(lista.disponiveis, 0);
});

test('o filtro por tema inclui cartões sem erro e deixa os com mais erros primeiro', () => {
  const cartoes = [
    { id: 't1', materia: 'Matemática', tag: 'Matemática - Funções', pergunta: 'p1' },
    { id: 't2', materia: 'Matemática', tag: 'Matemática - Funções', pergunta: 'p2' },
    { id: 't3', materia: 'Matemática', tag: 'Matemática - Funções', pergunta: 'p3' },
    { id: 't4', materia: 'Matemática', tema: 'Funções', pergunta: 'p4' },
    { id: 'g1', materia: 'Matemática', tag: 'Matemática - Geometria', pergunta: 'pg' },
  ];
  const progress = {
    t1: { misses: 2 },
    t3: { misses: 1 },
  };
  const lista = montarSimulado(cartoes, progress, {
    tema: themeKey('Matemática - Funções'),
    quantidade: 10,
    semente: 1,
  });
  assert.deepEqual([...lista.itens].sort(), ['t1', 't2', 't3', 't4']);
  assert.equal(lista.disponiveis, 4);
  assert.equal(lista.pedido, 10);
  assert.deepEqual(lista.itens.slice(0, 2), ['t1', 't3']);
});

test('o relógio do simulado revela sozinho ao chegar a zero', () => {
  const inicio = { fase: 'pergunta', restante: 2, duracao: 2 };
  const um = ticSimulado(inicio);
  assert.ok(um);
  assert.equal(um.restante, 1);
  assert.equal(um.fase, 'pergunta');
  const zero = ticSimulado(um);
  assert.ok(zero);
  assert.equal(zero.restante, 0);
  assert.equal(zero.fase, 'revelado');
  assert.equal(zero.esgotado, true);
  assert.equal(ticSimulado(zero), null);
  assert.equal(ticSimulado(null), null);
});

test('os segundos usados respeitam a duração', () => {
  assert.equal(segundosUsados({ duracao: 150, restante: 30 }), 120);
  assert.equal(segundosUsados({ duracao: 150, restante: 0 }), 150);
  assert.equal(segundosUsados({ duracao: 150, restante: 999 }), 0);
  assert.equal(segundosUsados(null), 0);
});

test('o resumo do simulado soma acertos, puladas, tempo e matéria', () => {
  const cards = CARTOES_DIAG;
  const simulado = {
    itens: ['a', 'c'],
    respostas: [
      { cardId: 'a', ok: true, causa: '', segundos: 60, esgotado: false },
      { cardId: 'c', ok: null, causa: '', segundos: 150, esgotado: true },
    ],
  };
  const resumo = resumirSimulado(simulado, cards);
  assert.equal(resumo.total, 2);
  assert.equal(resumo.acertos, 1);
  assert.equal(resumo.erros, 0);
  assert.equal(resumo.puladas, 1);
  assert.equal(resumo.naoAlcancadas, 0);
  assert.equal(resumo.totalSegundos, 210);
  assert.equal(resumo.mediaSegundos, 105);
  assert.equal(resumo.porMateria.length, 2);
  assert.equal(itemDe(resumo.itens, 0).ok, true);
  assert.equal(itemDe(resumo.itens, 1).pulada, true);
  assert.equal(itemDe(resumo.itens, 1).esgotado, true);
});

test('o resumo mostra itens não alcançados', () => {
  const resumo = resumirSimulado({ itens: ['a', 'c'], respostas: [{ cardId: 'a', ok: false, causa: 'conta', segundos: 10 }] }, CARTOES_DIAG);
  assert.equal(resumo.erros, 1);
  assert.equal(resumo.naoAlcancadas, 1);
  assert.equal(itemDe(resumo.itens, 1).respondida, false);
});
