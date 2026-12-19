import { test } from 'node:test';
import assert from 'node:assert';
import rawConfig from '../config.json' with { type: 'json' };
import { parseConfig } from '../src/shared/config.ts';

test('config.json valido vira uma configuracao com os mesmos valores', () => {
  const parsed = parseConfig(rawConfig);

  assert.deepEqual(parsed, rawConfig);
  assert.equal(Object.isFrozen(parsed.review.intervals), true);
});

test('limite diario fora das opcoes e recusado com o nome do campo', () => {
  const invalid = {
    ...rawConfig,
    daily: { ...rawConfig.daily, options: [4, 6] },
  };

  assert.throws(() => parseConfig(invalid), /daily\.defaultLimit/);
});

test('intervalos fora de ordem crescente sao recusados', () => {
  const invalid = {
    ...rawConfig,
    review: { ...rawConfig.review, intervals: [3, 6, 6] },
  };

  assert.throws(() => parseConfig(invalid), /review\.intervals/);
});

test('chave antiga maior que a atual e recusada', () => {
  const invalid = {
    ...rawConfig,
    themes: { ...rawConfig.themes, legacyKeyLength: 81, keyLength: 80 },
  };

  assert.throws(() => parseConfig(invalid), /themes\.legacyKeyLength/);
});

test('limites do simulado precisam fazer sentido', () => {
  const invalid = {
    ...rawConfig,
    simulado: { ...rawConfig.simulado, maxAlternatives: 1 },
  };
  assert.throws(() => parseConfig(invalid), /simulado\.maxAlternatives/);
});

test('a configuracao traz os limites do reconhecimento do quadro', () => {
  const parsed = parseConfig(rawConfig);
  assert.deepEqual(parsed.boardOcr, { timeoutSeconds: 30, maxTextLength: 2000 });
});

test('tempo de reconhecimento invalido e recusado com o nome do campo', () => {
  const invalid = {
    ...rawConfig,
    boardOcr: { ...rawConfig.boardOcr, timeoutSeconds: 0 },
  };
  assert.throws(() => parseConfig(invalid), /boardOcr\.timeoutSeconds/);
});

test('a configuracao traz os limites da sessao do painel', () => {
  const parsed = parseConfig(rawConfig);
  assert.deepEqual(parsed.sessao, {
    maxBytes: 2097152,
    maxTracos: 2000,
    maxPontosPorTraco: 1000,
    maxPontosTotal: 30000,
  });
});

test('limite de sessao invalido e recusado com o nome do campo', () => {
  const invalid = {
    ...rawConfig,
    sessao: { ...rawConfig.sessao, maxTracos: 0 },
  };
  assert.throws(() => parseConfig(invalid), /sessao\.maxTracos/);
});
