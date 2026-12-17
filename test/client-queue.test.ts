import { test } from 'node:test';
import assert from 'node:assert';
import {
  DAILY_LIMIT_DEFAULT,
  nextRecord,
  normalizeRecord,
  queueForToday,
  reviewsToday,
  snoozeRecord,
} from '../src/shared/logic.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';

const T = getClientTestApi(loadClient().plugin);

test('a fila do dia respeita o teto e o excedente fica para depois', () => {
  const fila = queueForToday({}, T.CARDS, {}, '2026-12-09', 8);
  assert.equal(fila.length, 8);
  assert.equal(T.dueCards({}, T.CARDS, '2026-12-09').length, 11);
});

test('cartões já respondidos hoje descontam do teto', () => {
  const progress: Record<string, unknown> = {};
  for (const card of T.CARDS.slice(0, 3)) {
    progress[card.id] = { answeredOn: '2026-12-09', nextDue: '2026-12-20' };
  }
  assert.equal(reviewsToday(progress, '2026-12-09'), 3);
  assert.equal(queueForToday(progress, T.CARDS, {}, '2026-12-09', 8).length, 5);
});

test('teto atingido devolve fila vazia, mesmo com cartões vencidos', () => {
  const progress: Record<string, unknown> = {};
  for (const card of T.CARDS.slice(0, 8)) {
    progress[card.id] = { answeredOn: '2026-12-09', nextDue: '2026-12-20' };
  }
  assert.equal(queueForToday(progress, T.CARDS, {}, '2026-12-09', 8).length, 0);
});

test('teto inválido cai no padrão', () => {
  assert.equal(T.toLimit(0), DAILY_LIMIT_DEFAULT);
  assert.equal(T.toLimit(999), DAILY_LIMIT_DEFAULT);
  assert.equal(T.toLimit('8'), 8);
});

test('a fila põe o mais atrasado na frente e o empacotado no empate', () => {
  const cards = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const progress = {
    a: { nextDue: '2026-12-09', streak: 0 },
    b: { nextDue: '2026-12-07', streak: 0 },
    c: { nextDue: '2026-12-09', streak: 1 },
  };
  const fila = queueForToday(progress, cards, {}, '2026-12-09', 10);
  assert.deepEqual(fila.map((card) => card.id), ['b', 'c', 'a']);
});

test('registro antigo sem sequência deduz pelo total de erros', () => {
  assert.equal(normalizeRecord({ hits: 0, misses: 3 }).streak, 3);
  assert.equal(normalizeRecord({ hits: 1, misses: 3 }).streak, 0);
  assert.equal(normalizeRecord({ hits: 1, misses: 3, streak: 4 }).streak, 4);
});

test('registro antigo sem contadores continua somando', () => {
  const r = nextRecord({ nextDue: '2026-01-01' }, { ok: true, cardId: 'q3', today: '2026-12-09' });
  assert.equal(Number.isFinite(r.hits), true);
  assert.equal(r.hits, 1);
  assert.equal(r.misses, 0);
});

test('adiar empurra para amanhã sem contar acerto nem erro', () => {
  const prev = { stage: 2, hits: 3, misses: 1, nextDue: '2026-12-09' };
  const r = snoozeRecord(prev, '2026-12-09');
  assert.equal(r.nextDue, '2026-12-10');
  assert.equal(r.stage, 2);
  assert.equal(r.hits, 3);
  assert.equal(r.misses, 1);
});

test('adiantar escolhe a próxima revisão que não foi respondida hoje', () => {
  const futuros = [{ card: { id: 'a' } }, { card: { id: 'b' } }, { card: { id: 'c' } }];
  const progress = {
    a: { nextDue: '2026-12-20', answeredOn: '2026-12-09' },
    b: { nextDue: '2026-12-21', answeredOn: '2026-12-01' },
    c: { nextDue: '2026-12-22', answeredOn: '2026-12-09' },
  };
  const primeiro = T.primeiroAdiantavel(futuros, progress, '2026-12-09');
  assert.ok(primeiro);
  assert.equal(primeiro.card.id, 'b');
  assert.equal(T.primeiroAdiantavel(futuros, { a: progress.a, c: progress.c }, '2026-12-09'), null);
  assert.equal(T.primeiroAdiantavel([], progress, '2026-12-09'), null);
  const soD = T.primeiroAdiantavel([{ card: { id: 'd' } }], { d: { nextDue: '2026-12-25' } }, '2026-12-09');
  assert.ok(soD);
  assert.equal(soD.card.id, 'd');
});

test('alvoAdiantavel escolhe pelo id e aceita respondida hoje quando pedido', () => {
  const futuros = [{ card: { id: 'a' } }, { card: { id: 'b' } }];
  const progress = {
    a: { nextDue: '2026-12-20', answeredOn: '2026-12-09' },
    b: { nextDue: '2026-12-21', answeredOn: '2026-12-01' },
    c: { nextDue: '2026-12-22', answeredOn: '2026-12-01' },
    d: { nextDue: '2026-12-09', answeredOn: '2026-12-01' },
  };
  const b = T.alvoAdiantavel(futuros, progress, '2026-12-09', 'b');
  assert.ok(b);
  assert.equal(b.card.id, 'b');
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'a'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'c'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'd'), null);
  assert.equal(T.alvoAdiantavel(futuros, progress, '2026-12-09', 'zzz'), null);
  const vazio = T.alvoAdiantavel(futuros, progress, '2026-12-09', '');
  assert.ok(vazio);
  assert.equal(vazio.card.id, 'b');
  const hoje = T.alvoAdiantavel(futuros, progress, '2026-12-09', 'a', { permitirRespondidaHoje: true });
  assert.ok(hoje);
  assert.equal(hoje.card.id, 'a');
  assert.equal(
    T.alvoAdiantavel(futuros, progress, '2026-12-09', 'a', { permitirRespondidaHoje: false }),
    null,
  );
});
