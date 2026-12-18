import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { normalizeSubmission, submitDifficulty } from '../src/host/submit.ts';
import { asTestState } from './fixtures/state.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-submit-alternativas-'));
}

const BASE = {
  materia: 'Matemática',
  tema: 'Porcentagem',
  pergunta: 'Quanto é 20% de 150?',
  resposta: '30',
};

test('uma conversa com alternativas guarda a lista e o índice correto', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const result = await submitDifficulty({
      store,
      input: {
        ...BASE,
        alternativas: ['20', ' 30 ', '40'],
        correta: 1,
      },
    });
    assert.deepEqual(result.card.alternativas, ['20', '30', '40']);
    assert.equal(result.card.correta, 1);
    const saved = asTestState(await store.read());
    assert.deepEqual(saved.cards[0]?.alternativas, ['20', '30', '40']);
    assert.equal(saved.cards[0]?.correta, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a validação recusa alternativas incompletas ou fora do formato', () => {
  assert.throws(
    () => normalizeSubmission({ ...BASE, alternativas: ['20', '30'], correta: 2 }),
    /alternativas|correta/i,
  );
  assert.throws(
    () => normalizeSubmission({ ...BASE, alternativas: ['20'], correta: 0 }),
    /alternativas|correta/i,
  );
  assert.throws(
    () => normalizeSubmission({ ...BASE, alternativas: ['20', '  '], correta: 1 }),
    /alternativas|correta/i,
  );
  assert.throws(
    () => normalizeSubmission({ ...BASE, alternativas: ['20', '30'] }),
    /alternativas|correta/i,
  );
  assert.throws(
    () => normalizeSubmission({ ...BASE, correta: 0 }),
    /alternativas|correta/i,
  );
});

test('campo opcional em branco ou com alternativas válidas funciona como esperado', () => {
  const semAlternativas = normalizeSubmission(BASE);
  assert.equal(semAlternativas.alternativas, undefined);
  assert.equal(semAlternativas.correta, undefined);

  const comAlternativas = normalizeSubmission({
    ...BASE,
    alternativas: ['20', '30', '40'],
    correta: 1,
  });
  assert.deepEqual(comAlternativas.alternativas, ['20', '30', '40']);
  assert.equal(comAlternativas.correta, 1);
});
