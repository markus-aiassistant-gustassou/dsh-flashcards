import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { BASE_CARDS } from '../lib/base-cards.js';
import { CAUSAS, normalizeCause } from '../lib/causas.js';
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
} from '../lib/logic.js';
import { fakeRequire } from './helpers/client-fakes.mjs';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

let definition;
const window = {
  __ModuleLoader__: { load(d) { definition = d; } },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
};
vm.runInContext(source, vm.createContext({ window, console }), { filename: 'client.js' });
const client = definition.factory(fakeRequire({ createElement() {}, useState() {}, useMemo() {}, useEffect() {} })).__test;

test('a lista de base do host bate com os cartões do painel', () => {
  const painel = Array.from(client.CARDS, (card) => ({
    id: card.id,
    numero: card.numero,
    materia: card.materia,
    tema: card.tema,
    tag: card.tag,
  }));
  assert.deepEqual(painel, BASE_CARDS);
});

test('toda questão de base tem dica curta, diferente da resposta e sem gabarito', () => {
  assert.equal(client.CARDS.length, 11);
  for (const card of client.CARDS) {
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
  const casos = [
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
    assert.equal(isDue(caso, '2026-12-09'), client.isDue(caso, '2026-12-09'), 'isDue diverge em ' + JSON.stringify(caso));
    const host = normalizeRecord(caso);
    const painel = client.normalizeRecord(caso);
    assert.deepEqual(host, painel, 'normalizeRecord diverge em ' + JSON.stringify(caso));
  }
});

test('a regra do motivo e do cartão empacotado é a mesma nas duas metades', () => {
  assert.deepEqual(client.CAUSAS, CAUSAS);
  assert.equal(client.LEECH_AT, LEECH_AT);
  assert.equal(client.DAILY_LIMIT_DEFAULT, DAILY_LIMIT_DEFAULT);
  for (const causa of ['conceito', 'conta', 'leitura', '', 'xx', ' Conceito ', null, 3]) {
    assert.equal(client.normalizeCause(causa), normalizeCause(causa), 'motivo diverge em ' + JSON.stringify(causa));
  }
});

test('toda questão de base tem tag com área e assunto, sem travessão', () => {
  assert.equal(client.CARDS.length, 11);
  for (const card of client.CARDS) {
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
  for (const card of client.CARDS) {
    const normalizado = client.normalizeCustomCards([{ ...card, id: 'c' + card.id }], [])[0];
    assert.equal(normalizado.tag, card.tag);
  }
});

test('toda questão de base tem a segunda pista, mais perto do primeiro passo', () => {
  assert.equal(client.CARDS.length, 11);
  for (const card of client.CARDS) {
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
  assert.deepEqual(
    diagnosticoPorMateria(cards, progress, '2026-12-09'),
    client.diagnosticoPorMateria(cards, progress, '2026-12-09'),
  );
  const host = montarSimulado(cards, progress, { quantidade: 3, semente: 5 });
  const painel = client.montarSimulado(cards, progress, { quantidade: 3, semente: 5 });
  assert.deepEqual(host, painel);
  const sim = {
    itens: host.itens,
    respostas: [{ cardId: host.itens[0], ok: true, causa: '', segundos: 10, esgotado: false }],
  };
  assert.deepEqual(resumirSimulado(sim, cards), client.resumirSimulado(sim, cards));
  assert.deepEqual(
    ticSimulado({ fase: 'pergunta', restante: 1, duracao: 1 }),
    client.ticSimulado({ fase: 'pergunta', restante: 1, duracao: 1 }),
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
  const painel = client.diagnosticoCompleto(state, '2026-12-09');
  assert.deepEqual(host, painel);
  const matematica = host.find((row) => row.materia === 'Matemática');
  const fisica = host.find((row) => row.materia === 'Filosofia');
  assert.equal(matematica.acertos, 1);
  assert.equal(matematica.cartoes, 2);
  assert.equal(fisica.acertos, 1);
  assert.equal(fisica.erros, 3);
  assert.equal(fisica.cartoes, 0);
  assert.equal(fisica.taxa, 0.25);
});

test('o pacote declara o Node do DSH e leva o vendor embarcado', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.engines.node, />=24\.9/);
  assert.ok(pkg.files.includes('vendor'), 'vendor precisa entrar no pacote');
});
