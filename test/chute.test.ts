import { test } from 'node:test';
import assert from 'node:assert';
import { emptyCausas, normalizeCause, toCausas } from '../src/shared/causas.ts';
import { asCausas, isCausa } from '../src/shared/state-types.ts';
import { addDays, nextRecord } from '../src/shared/logic.ts';
import { applyThemeResult, themeKey } from '../src/shared/themes.ts';

test('chute é um motivo de erro reconhecido e normalizado', () => {
  assert.equal(normalizeCause('chute'), 'chute');
  assert.equal(normalizeCause(' CHUTE '), 'chute');
  assert.equal(isCausa('chute'), true);
});

test('os contadores zerados incluem chute e o valor gravado é preservado', () => {
  assert.equal(emptyCausas().chute, 0);
  assert.equal(toCausas({ chute: 3 }).chute, 3);
  assert.equal(asCausas({ conceito: 1 }).chute, 0, 'tema antigo sem chute nasce com zero');
  assert.equal(asCausas({ chute: 2 }).chute, 2);
});

test('erro por chute volta no dia seguinte e conta no motivo do cartão', () => {
  const hoje = '2026-12-20';
  const rec = nextRecord(null, { ok: false, causa: 'chute', cardId: 'q1', today: hoje, at: hoje + 'T12:00:00.000Z' });
  assert.equal(rec.nextDue, addDays(hoje, 1));
  assert.equal(rec.misses, 1);
  assert.equal(rec.hits, 0);
  assert.equal(rec.causas.chute, 1);
  assert.equal(rec.ultimaCausa, 'chute');
});

test('o tema soma o erro no contador de chute', () => {
  const themes = applyThemeResult({}, {
    tag: 'Matemática: porcentagem',
    acertos: 0,
    erros: 1,
    causa: 'chute',
    at: '2026-12-20T12:00:00.000Z',
  });
  const tema = themes[themeKey('Matemática: porcentagem')];
  assert.equal(tema?.misses, 1);
  assert.equal(tema?.causas.chute, 1);
  assert.equal(tema?.hits, 0);
});
