import { test } from 'node:test';
import assert from 'node:assert';
import {
  INTERVALS,
  dominantCause,
  isDue,
  isLeech,
  nextRecord,
  normalizeRecord,
  reviewsToday,
  snoozeRecord,
} from '../src/shared/logic.ts';
import { causeTotal } from '../src/shared/causas.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';

const T = getClientTestApi(loadClient().plugin);

test('registro ausente vira zeros', () => {
  const r = normalizeRecord(undefined);
  assert.equal(r.stage, 0);
  assert.equal(r.hits, 0);
  assert.equal(r.misses, 0);
  assert.equal(r.nextDue, null);
});

test('registro corrompido não vira NaN', () => {
  const r = normalizeRecord({ stage: 99, hits: 'x', misses: -2, nextDue: 3 });
  assert.equal(r.stage, INTERVALS.length - 1);
  assert.equal(r.hits, 0);
  assert.equal(r.misses, 0);
  assert.equal(r.nextDue, null);
});

test('vencimento respeita o dia de hoje', () => {
  assert.equal(isDue(null, '2026-12-09'), true);
  assert.equal(isDue({ nextDue: '2026-12-09' }, '2026-12-09'), true);
  assert.equal(isDue({ nextDue: '2026-12-10' }, '2026-12-09'), false);
});

test('cartão sem registro entra na fila do dia', () => {
  const due = T.dueCards({}, T.CARDS, '2026-12-09');
  assert.equal(due.length, T.CARDS.length);
});

test('cartão agendado para depois sai da fila do dia', () => {
  const progress = { q3: { stage: 1, nextDue: '2026-12-20', hits: 1, misses: 0 } };
  const due = T.dueCards(progress, T.CARDS, '2026-12-09');
  assert.equal(due.length, T.CARDS.length - 1);
  assert.equal(due.some((c) => c.id === 'q3'), false);
});

test('próximas revisões saem em ordem de data e, no empate, na ordem da lista', () => {
  const list = T.upcomingList({
    q28: { nextDue: '2026-12-12' },
    q3: { nextDue: '2026-12-12' },
    q27: { nextDue: '2026-12-10' },
  }, T.CARDS, '2026-12-09');
  assert.deepEqual(list.map((x) => x.card.id), ['q27', 'q3', 'q28']);
});

function diasAte(hoje: string, iso: string): number {
  const a = Date.parse(hoje + 'T12:00:00Z');
  const b = Date.parse(iso + 'T12:00:00Z');
  return Math.round((b - a) / 86400000);
}

test('a escada do acerto é 3, 6, 12, 24 e 45 dias, com desvio pequeno', () => {
  const esperado: Array<[number, number, number]> = [[0, 3, 4], [1, 6, 7], [2, 12, 14], [3, 24, 26], [4, 45, 49]];
  for (const [stage, minimo, maximo] of esperado) {
    const r = nextRecord({ stage }, { ok: true, cardId: 'q3', today: '2026-12-09' });
    const dias = diasAte('2026-12-09', r.nextDue ?? '');
    assert.ok(dias >= minimo && dias <= maximo, 'etapa ' + stage + ' deu ' + dias + ' dias');
    assert.equal(r.stage, Math.min(stage + 1, 4));
  }
});

test('o primeiro acerto nunca cai em 1 dia, como antes', () => {
  for (const card of T.CARDS) {
    const r = nextRecord({}, { ok: true, cardId: card.id, today: '2026-12-09' });
    assert.ok(diasAte('2026-12-09', r.nextDue ?? '') >= 3, card.id + ' voltou em ' + r.nextDue);
  }
});

test('o sorteio é determinístico e espalha cartões diferentes', () => {
  const um = nextRecord({}, { ok: true, cardId: 'q3', today: '2026-12-09' });
  const dois = nextRecord({}, { ok: true, cardId: 'q3', today: '2026-12-09' });
  assert.equal(um.nextDue, dois.nextDue);
  const datas = new Set(T.CARDS.map((card) => nextRecord({}, { ok: true, cardId: card.id, today: '2026-12-09' }).nextDue));
  assert.ok(datas.size >= 2, 'todos os cartões caíram na mesma data: ' + [...datas].join(', '));
});

test('erro por lacuna zera a etapa e volta em 1 dia', () => {
  const prev = { stage: 3, hits: 4, misses: 1, streak: 1, nextDue: '2027-01-01' };
  const r = nextRecord(prev, { ok: false, causa: 'conceito', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-14');
  assert.equal(r.hits, 4);
  assert.equal(r.misses, 2);
  assert.equal(r.streak, 2);
  assert.equal(r.causas.conceito, 1);
  assert.equal(r.ultimaCausa, 'conceito');
  assert.equal(r.answeredOn, '2026-12-13');
});

test('erro de conta desce um degrau e volta em 2 dias', () => {
  const r = nextRecord({ stage: 3 }, { ok: false, causa: 'conta', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 2);
  assert.equal(r.nextDue, '2026-12-15');
  assert.equal(r.causas.conta, 1);
  assert.equal(r.streak, 1);
});

test('erro de leitura desce dois degraus e não passa do chão', () => {
  const r = nextRecord({ stage: 2 }, { ok: false, causa: 'leitura', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-15');
  const chao = nextRecord({ stage: 0 }, { ok: false, causa: 'leitura', cardId: 'q3', today: '2026-12-13' });
  assert.equal(chao.stage, 0);
  const um = nextRecord({ stage: 3 }, { ok: false, causa: 'leitura', cardId: 'q3', today: '2026-12-13' });
  assert.equal(um.stage, 1);
});

test('erro sem motivo mantém o comportamento antigo e não conta motivo', () => {
  const r = nextRecord({ stage: 2 }, { ok: false, today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-14');
  assert.equal(causeTotal(r.causas), 0);
  assert.equal(r.ultimaCausa, '');
});

test('motivo desconhecido é tratado como sem motivo', () => {
  const r = nextRecord({ stage: 1 }, { ok: false, causa: 'pressa', cardId: 'q3', today: '2026-12-13' });
  assert.equal(r.stage, 0);
  assert.equal(r.nextDue, '2026-12-14');
  assert.equal(causeTotal(r.causas), 0);
});

test('erros seguidos somam, o acerto zera e o adiar não mexe', () => {
  let r = normalizeRecord({});
  for (let i = 0; i < 3; i += 1) {
    r = nextRecord(r, { ok: false, causa: 'conceito', cardId: 'q3', today: '2026-12-09' });
  }
  assert.equal(r.streak, 3);
  assert.equal(isLeech(r), true);
  assert.equal(dominantCause(r), 'conceito');

  const acerto = nextRecord(r, { ok: true, cardId: 'q3', today: '2026-12-10' });
  assert.equal(acerto.streak, 0);
  assert.equal(isLeech(acerto), false);

  const adiado = snoozeRecord(acerto, '2026-12-11', 'at1');
  assert.equal(adiado.streak, 0);
  assert.equal(adiado.causas.conceito, 3);
});

test('a resposta marca o dia e o adiar não marca', () => {
  const r = nextRecord({}, { ok: false, causa: 'conta', today: '2026-12-13' });
  assert.equal(r.answeredOn, '2026-12-13');
  const s = snoozeRecord({}, '2026-12-13', 'at1');
  assert.equal(s.answeredOn, null);
  assert.equal(reviewsToday({ a: r, b: s }, '2026-12-13'), 1);
});
