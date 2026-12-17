import { test } from 'node:test';
import assert from 'node:assert';
import { respread, summarize } from '../src/shared/logic.ts';

const ZONE = 'America/Sao_Paulo';
const HOJE = '2026-12-09';

// Os 11 cartões da prova 2026 como estavam no arquivo antes da 0.7.0: todos com
// vencimento em 10/12, sendo que dois já tinham um acerto.
function estadoDosOnze() {
  const errados: Array<[string, string]> = [
    ['q3', '2026-12-09T17:22:00.347Z'],
    ['q30', '2026-12-09T19:48:58.567Z'],
    ['q35', '2026-12-09T19:49:29.003Z'],
    ['q38', '2026-12-09T20:16:50.678Z'],
    ['q40', '2026-12-09T20:19:24.909Z'],
    ['q43', '2026-12-09T20:19:34.972Z'],
    ['q49', '2026-12-09T20:20:56.053Z'],
    ['q52', '2026-12-09T20:22:05.340Z'],
    ['q55', '2026-12-09T20:22:38.309Z'],
  ];
  const progress: Record<string, {
    stage: number;
    hits: number;
    misses: number;
    nextDue: string;
    at: string;
    answeredOn?: string;
    streak?: number;
  }> = {};
  for (const [id, at] of errados) {
    progress[id] = { stage: 0, hits: 0, misses: 1, nextDue: '2026-12-10', at };
  }
  progress.q27 = { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T19:45:03.622Z' };
  progress.q28 = { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T19:47:08.962Z' };
  return { version: 2, progress, cards: [], deleted: [], themes: {}, last: null };
}

test('a reescrita separa os acertados dos errados e preenche o dia da resposta', () => {
  const antes = estadoDosOnze();
  const { state, changes } = respread(antes, { zone: ZONE, today: HOJE });

  assert.deepEqual(changes.map((item) => item.id).sort(), ['q27', 'q28']);
  for (const id of Object.keys(antes.progress)) {
    assert.equal(state.progress[id]?.answeredOn, '2026-12-09', id + ' sem dia da resposta');
  }
  for (const id of ['q3', 'q30', 'q35', 'q38', 'q40', 'q43', 'q49', 'q52', 'q55']) {
    assert.equal(state.progress[id]?.nextDue, '2026-12-10', id + ' mudou sem precisar');
    assert.equal(state.progress[id]?.streak, 1);
  }
  for (const id of ['q27', 'q28']) {
    assert.ok(
      ['2026-12-12', '2026-12-13'].includes(state.progress[id]?.nextDue ?? ''),
      id + ' devia voltar em 3 ou 4 dias, veio ' + state.progress[id]?.nextDue,
    );
    assert.equal(state.progress[id]?.streak, 0);
  }
  // O estado de entrada não é alterado.
  assert.equal(antes.progress.q27?.nextDue, '2026-12-10');
  assert.equal(antes.progress.q27?.answeredOn, undefined);
});

test('a reescrita é idempotente', () => {
  const primeira = respread(estadoDosOnze(), { zone: ZONE, today: HOJE });
  const segunda = respread(primeira.state, { zone: ZONE, today: '2026-12-15' });
  assert.deepEqual(segunda.changes, []);
  assert.deepEqual(segunda.state, primeira.state);
});

test('a reescrita nunca antecipa uma revisão', () => {
  const { state, changes } = respread({
    version: 2,
    progress: { q27: { stage: 4, hits: 4, misses: 0, nextDue: '2027-03-01', at: '2026-11-10T12:00:00.000Z' } },
    cards: [],
    deleted: [],
    themes: {},
  }, { zone: ZONE, today: HOJE });
  assert.equal(state.progress.q27?.nextDue, '2027-03-01');
  assert.equal(changes.length, 0);
});

test('cartão atrasado continua atrasado', () => {
  const { state } = respread({
    version: 2,
    progress: { q3: { stage: 0, hits: 0, misses: 1, nextDue: '2026-12-06', at: '2026-12-05T12:00:00.000Z' } },
    cards: [],
    deleted: [],
    themes: {},
  }, { zone: ZONE, today: HOJE });
  assert.equal(state.progress.q3?.nextDue, '2026-12-06');
  assert.equal(state.progress.q3?.answeredOn, '2026-12-05');
});

test('carimbo inválido usa o dia de hoje como âncora', () => {
  const { state } = respread({
    version: 2,
    progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: 'lixo' } },
    cards: [],
    deleted: [],
    themes: {},
  }, { zone: ZONE, today: HOJE });
  assert.ok(['2026-12-12', '2026-12-13'].includes(state.progress.q3?.nextDue ?? ''));
  assert.equal(state.progress.q3?.answeredOn, HOJE);
});

test('registro respondido depois da 0.7.0 não é tocado', () => {
  const progress = {
    q27: { stage: 2, hits: 2, misses: 0, nextDue: '2027-01-10', at: '2026-12-20T12:00:00.000Z', answeredOn: '2026-12-20' },
  };
  const { state, changes } = respread({ version: 2, progress, cards: [], deleted: [], themes: {} }, { zone: ZONE, today: HOJE });
  assert.deepEqual(changes, []);
  assert.equal(state.progress.q27?.nextDue, '2027-01-10');
});

test('estado sem progresso não quebra', () => {
  const { state, changes } = respread({ version: 2, progress: {}, cards: [], deleted: [], themes: {} }, { zone: ZONE, today: HOJE });
  assert.deepEqual(changes, []);
  assert.deepEqual(state.progress, {});
  assert.deepEqual(respread(null, { zone: ZONE, today: HOJE }).changes, []);
});

test('depois da reescrita, 10/12 tem 9 vencidos e 8 na fila', () => {
  const { state } = respread(estadoDosOnze(), { zone: ZONE, today: HOJE });
  const resumo = summarize(state, '2026-12-10', { limit: 8 });
  assert.equal(resumo.dueCount, 9);
  assert.equal(resumo.queueToday.length, 8);
  assert.equal(resumo.backlog, 1);
});
