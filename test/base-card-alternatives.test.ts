import { test } from 'node:test';
import assert from 'node:assert';
import { CARDS } from '../src/client/lib/cards.ts';
import { normalizarAlternativas } from '../src/shared/card-alternativas.ts';

test('todos os cartões de base têm cinco alternativas e a letra correta bate com o gabarito', () => {
  assert.equal(CARDS.length, 11);
  for (const card of CARDS) {
    const alternativas = normalizarAlternativas(card.alternativas, card.correta);
    assert.ok(alternativas, card.id + ' sem alternativas válidas');
    assert.equal(alternativas.alternativas.length, 5, card.id + ' deveria manter as cinco alternativas da prova');
    const gabarito = /Gabarito\s+([A-E])\./.exec(card.resposta);
    assert.ok(gabarito, card.id + ' sem letra do gabarito na resposta');
    const letra = gabarito[1] ?? '';
    assert.equal(card.correta, letra.charCodeAt(0) - 65, card.id + ' com índice diferente do gabarito');
  }
});
