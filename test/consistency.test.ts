import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { BASE_CARDS } from '../src/shared/base-cards.ts';
import { CAUSAS, normalizeCause } from '../src/shared/causas.ts';
import {
  DAILY_LIMIT_DEFAULT,
  LEECH_AT,
  diagnosticoPorMateria,
  diagnosticoCompleto,
  isDue,
  montarSimulado,
  normalizeRecord,
  resumirSimulado,
  ticSimulado,
} from '../src/shared/logic.ts';
import { normalizeState } from '../src/shared/merge.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';

const T = getClientTestApi(loadClient().plugin);

test('a lista de base do host bate com os cartões do painel', () => {
  const painel = T.CARDS.map((card) => ({
    id: card.id,
    numero: card.numero,
    materia: card.materia,
    tema: card.tema,
    tag: card.tag,
  }));
  assert.deepEqual(painel, BASE_CARDS);
});

test('toda questão de base tem dica curta, diferente da resposta e sem gabarito', () => {
  assert.equal(T.CARDS.length, 11);
  for (const card of T.CARDS) {
    assert.equal(typeof card.dica, 'string', card.id + ' sem campo dica');
    const dica = card.dica.trim();
    assert.ok(dica.length > 0, card.id + ' com dica vazia');
    assert.ok(dica.length <= 400, card.id + ' com dica acima de 400 caracteres');
    assert.notEqual(dica, card.resposta.trim(), card.id + ' repete a resposta');
    assert.equal(/gabarito/i.test(dica), false, card.id + ' entrega o gabarito');
    assert.equal(/[–—]/.test(dica), false, card.id + ' usa travessão');
  }
});

test('a regra de vencimento do host bate com a do painel', () => {
  const casos: unknown[] = [
    undefined,
    {},
    { nextDue: '2026-12-09' },
    { nextDue: '2026-12-10' },
    { nextDue: '2026-01-01', stage: 3 },
    { stage: 99, hits: 'x', misses: -2, nextDue: 5 },
    { hits: 0, misses: 2 },
    { hits: 1, misses: 2 },
    {
      stage: 2, hits: 2, misses: 1, streak: 2, nextDue: '2026-12-09', at: 't1',
      causas: { conceito: 2, conta: 0, leitura: 1 }, ultimaCausa: 'conceito',
      answeredOn: '2026-12-09',
    },
    { streak: 'x', causas: { conceito: 'x', conta: -1 }, ultimaCausa: 7, answeredOn: 42 },
  ];
  for (const caso of casos) {
    const normalizado = normalizeRecord(caso);
    assert.equal(typeof isDue(caso, '2026-12-09'), 'boolean');
    assert.deepEqual(normalizeRecord(normalizado), normalizado,
      'normalizar duas vezes mudou em ' + JSON.stringify(caso));
    for (const numero of [normalizado.stage, normalizado.hits, normalizado.misses, normalizado.streak]) {
      assert.equal(Number.isFinite(numero), true, 'campo numérico virou NaN em ' + JSON.stringify(caso));
    }
  }
  assert.equal(isDue({ nextDue: '2026-12-09' }, '2026-12-09'), true);
  assert.equal(isDue({ nextDue: '2026-12-10' }, '2026-12-09'), false);
  const estado = {
    version: 2,
    progress: { a: { nextDue: '2026-12-10', stage: 2 }, b: { hits: 0, misses: 2 } },
    cards: [],
    deleted: [],
    daily: {},
    themes: {},
  };
  assert.deepEqual(T.migrateState(estado).progress, normalizeState(estado).progress);
});

test('a regra do motivo e do cartão empacotado é a mesma nas duas metades', () => {
  assert.deepEqual([...CAUSAS], ['conceito', 'conta', 'leitura', 'chute']);
  assert.equal(LEECH_AT, 3);
  assert.equal(DAILY_LIMIT_DEFAULT, 8);
  assert.equal(normalizeCause('conceito'), 'conceito');
  assert.equal(normalizeCause('conta'), 'conta');
  assert.equal(normalizeCause('leitura'), 'leitura');
  assert.equal(normalizeCause('chute'), 'chute');
  assert.equal(normalizeCause(' Conceito '), 'conceito');
  for (const causa of ['', 'xx', null, 3]) {
    assert.equal(normalizeCause(causa), '', 'motivo deveria ser vazio em ' + JSON.stringify(causa));
  }
});

test('toda questão de base tem tag com área e assunto, sem travessão', () => {
  assert.equal(T.CARDS.length, 11);
  for (const card of T.CARDS) {
    assert.equal(typeof card.tag, 'string', card.id + ' sem tag');
    const tag = card.tag.trim();
    assert.ok(tag.length > 0, card.id + ' com tag vazia');
    assert.ok(tag.length <= 80, card.id + ' com tag acima de 80 caracteres');
    assert.match(tag, / - /, card.id + ' sem separador de área e assunto');
    assert.equal(/[–—]/.test(tag), false, card.id + ' usa travessão na tag');
    assert.equal(/^\s|\s$/.test(tag), false, card.id + ' com espaço nas pontas');
  }
});

test('a tag de base sobrevive à normalização do cartão', () => {
  for (const card of T.CARDS) {
    const normalizado = T.normalizeCustomCards([{ ...card, id: 'c' + card.id }], [])[0];
    assert.ok(normalizado);
    assert.equal(normalizado.tag, card.tag);
  }
});

test('toda questão de base tem a segunda pista, mais perto do primeiro passo', () => {
  assert.equal(T.CARDS.length, 11);
  for (const card of T.CARDS) {
    const dica2 = String(card.dica2 || '').trim();
    assert.ok(dica2.length > 0, card.id + ' sem segunda dica');
    assert.ok(dica2.length <= 400, card.id + ' com segunda dica acima de 400 caracteres');
    assert.notEqual(dica2, card.dica.trim(), card.id + ' repete a primeira dica');
    assert.notEqual(dica2, card.resposta.trim(), card.id + ' repete a resposta');
    assert.equal(/gabarito/i.test(dica2), false, card.id + ' entrega o gabarito');
    assert.equal(/[–—]/.test(dica2), false, card.id + ' usa travessão');
  }
});

test('o diagnóstico e o simulado do host batem com os do painel', () => {
  const cards = [
    { id: 'a', numero: 'A', materia: 'Matemática', tag: 'Matemática - x', pergunta: 'pa' },
    { id: 'b', numero: 'B', materia: 'Física', tag: 'Física - y', pergunta: 'pb' },
    { id: 'c', numero: 'C', materia: 'Matemática', tag: 'Matemática - x', pergunta: 'pc' },
  ];
  const progress = {
    a: { hits: 2, misses: 1, at: 't1' },
    b: { hits: 0, misses: 3, at: 't1' },
  };
  const linhas = diagnosticoPorMateria(cards, progress, '2026-12-09');
  assert.deepEqual(linhas.map((row) => row.materia), ['Física', 'Matemática']);
  const simulado = montarSimulado(cards, progress, { quantidade: 3, semente: 5 });
  assert.deepEqual(montarSimulado(cards, progress, { quantidade: 3, semente: 5 }), simulado);
  const sim = {
    itens: simulado.itens,
    respostas: [{ cardId: simulado.itens[0], ok: true, causa: '', segundos: 10, esgotado: false }],
  };
  const resumo = resumirSimulado(sim, cards);
  assert.equal(resumo.total, simulado.itens.length);
  assert.equal(resumo.acertos, 1);
  assert.deepEqual(
    ticSimulado({ fase: 'pergunta', restante: 1, duracao: 1 }),
    { fase: 'revelado', restante: 0, duracao: 1, esgotado: true },
  );
});

test('o diagnóstico completo inclui tema só de relato e não conta duas vezes', () => {
  const state = {
    version: 3,
    progress: { a: { stage: 1, hits: 1, misses: 0, at: 't1', answeredOn: '2026-12-09' } },
    cards: [{ id: 'a', materia: 'Matemática', tema: 'x', tag: 'Matemática - x', pergunta: 'p', resposta: 'r', at: 't0' }],
    deleted: [],
    themes: {
      'matematica-x': { label: 'Matemática - x', level: 1, hits: 1, misses: 0, at: 't1' },
      'filosofia-y': { label: 'Filosofia - y', level: 0, hits: 1, misses: 3, at: 't1' },
    },
    daily: {},
  };
  const host = diagnosticoCompleto(state, '2026-12-09');
  const matematica = host.find((row) => row.materia === 'Matemática');
  const fisica = host.find((row) => row.materia === 'Filosofia');
  assert.ok(matematica);
  assert.ok(fisica);
  assert.equal(matematica.acertos, 1);
  assert.equal(matematica.cartoes, 2);
  assert.equal(fisica.acertos, 1);
  assert.equal(fisica.erros, 3);
  assert.equal(fisica.cartoes, 0);
  assert.equal(fisica.taxa, 0.25);
});

test('o pacote declara o Node do DSH e leva o vendor embarcado', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
    engines?: { node?: string };
    files?: string[];
  };
  assert.match(pkg.engines?.node ?? '', />=24\.9/);
  assert.ok((pkg.files ?? []).includes('vendor'), 'vendor precisa entrar no pacote');
});
