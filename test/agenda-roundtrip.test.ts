import { test } from 'node:test';
import assert from 'node:assert';
import {
  allCards,
  nextRecord,
  normalizeRecord,
  queueForToday,
  snoozeRecord,
  todayISO,
} from '../src/shared/logic.ts';
import { applyThemeResult } from '../src/shared/themes.ts';
import { valorDe } from './helpers/test-access.ts';

test('fuso horário impede a virada do dia antes da meia-noite local', () => {
  const instant = new Date('2026-12-10T00:30:00.000Z');
  assert.equal(todayISO('America/Sao_Paulo', instant), '2026-12-09');
  assert.equal(todayISO('Etc/UTC', instant), '2026-12-10');
});

test('a agenda nova calcula acerto, erro e adiamento sem perder histórico', () => {
  const anteriores: Array<Record<string, unknown> | undefined> = [
    undefined,
    {},
    { stage: 2, hits: 2, misses: 1, streak: 1 },
    { stage: 4, hits: 4, misses: 0 },
    { stage: 1, hits: 0, misses: 2, causas: { conceito: 1 } },
  ];
  const respostas = [
    { ok: true, cardId: 'q3', today: '2026-12-09', at: '2026-12-09T10:00:00.000Z' },
    { ok: false, causa: 'conceito', cardId: 'q3', today: '2026-12-09', at: '2026-12-09T10:00:00.000Z' },
    { ok: false, causa: 'conta', cardId: 'q55', today: '2026-12-09' },
    { ok: false, cardId: 'q27', today: '2026-12-09' },
  ];
  for (const anterior of anteriores) {
    const base = normalizeRecord(anterior);
    for (const resposta of respostas) {
      const rec = nextRecord(anterior, resposta);
      assert.equal(rec.answeredOn, resposta.today);
      assert.equal(rec.hits >= base.hits, true);
      assert.equal(rec.misses >= base.misses, true);
      assert.equal(typeof rec.nextDue, 'string');
      if (resposta.ok) {
        assert.equal(rec.ultimaCausa, '');
        assert.equal(rec.streak, 0);
        assert.equal(rec.stage, Math.min(base.stage + 1, 4));
      } else {
        assert.equal(rec.ultimaCausa, resposta.causa ?? '');
      }
      const adiado = snoozeRecord(anterior, '2026-12-09', 't1');
      assert.equal(adiado.nextDue, '2026-12-10');
      assert.equal(adiado.at, 't1');
      assert.equal(adiado.stage, base.stage);
      assert.equal(adiado.hits, base.hits);
      assert.equal(adiado.misses, base.misses);
      assert.equal(adiado.answeredOn, base.answeredOn);
    }
  }
});

test('a fila do dia com teto usa os cartões de base e põe o mais atrasado na frente', () => {
  const progress = {
    q3: { answeredOn: '2026-12-09', nextDue: '2026-12-20' },
    q27: { nextDue: '2026-12-01', streak: 2 },
    q28: { nextDue: '2026-12-09', streak: 0 },
  };
  const cartoes = allCards({ cards: [] });
  assert.equal(cartoes.length, 11);
  const fila = queueForToday(progress, cartoes, {}, '2026-12-09', 4).map((card) => card.id);
  // q3 já foi respondido hoje: desconta do teto e não entra na fila.
  assert.equal(fila.length, 3);
  assert.equal(fila[0], 'q27');
  assert.equal(fila.includes('q28'), true);
  assert.equal(fila.includes('q3'), false);
  assert.equal(new Set(fila).size, 3);
});

test('o placar do tema com motivo desce um degrau e registra a causa', () => {
  const temas = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const entrada = { tag: 'Área - assunto', acertos: 0, erros: 1, causa: 'leitura', at: 't1' };
  const atualizado = applyThemeResult(temas, entrada);
  const tema = valorDe(atualizado, 'area-assunto');
  assert.equal(tema.level, 2);
  assert.equal(tema.hits, 3);
  assert.equal(tema.misses, 1);
  assert.equal(tema.causas.leitura, 1);
  assert.equal(tema.at, 't1');
});
