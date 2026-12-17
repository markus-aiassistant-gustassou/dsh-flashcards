import { test } from 'node:test';
import assert from 'node:assert';
import { semanaDe } from '../src/shared/anotacoes.ts';
import { emptyState, mergeStates } from '../src/shared/merge.ts';
import { isDue } from '../src/shared/logic.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import { itemDe, valorDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

test('o desfazer vence a fusão com a resposta já gravada', () => {
  const base = T.migrateState({
    version: 2,
    progress: {
      c1: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-20', at: 't0' },
    },
    cards: [{ id: 'c1', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 1, hits: 1, misses: 0, at: 't0' } },
  });
  const resposta = T.answerState(base, itemDe(base.cards, 0), true, '2026-12-09', 't1');
  const last = resposta.last;
  assert.ok(last);
  const anterior = last.previous;
  assert.ok(anterior);
  const at = 't2';
  const desfeito = {
    ...resposta,
    progress: { ...resposta.progress, c1: { ...anterior, at } },
    themes: T.undoTheme(last.themes, resposta.themes, last.themeKey ?? '', at),
    last: null,
  };
  const disco = mergeStates(emptyState(), T.migrateState(resposta));
  const fundido = mergeStates(desfeito, disco);
  const rec = valorDe(fundido.progress, 'c1');
  assert.equal(rec.stage, 1);
  assert.equal(rec.nextDue, '2026-12-20');
  assert.equal(rec.at, at);
  assert.equal(valorDe(fundido.themes, 'area-assunto').level, 1);
  assert.equal(valorDe(fundido.themes, 'area-assunto').hits, 1);
});

test('desfazer a primeira resposta devolve o cartão para a fila e zera o tema', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  const resposta = T.answerState(base, itemDe(base.cards, 0), true, '2026-12-09', 't1');
  const last = resposta.last;
  assert.ok(last);
  const at = 't2';
  const desfeito = {
    ...resposta,
    progress: { ...resposta.progress, c1: T.registroNeutro(at) },
    themes: T.undoTheme(last.themes, resposta.themes, last.themeKey ?? '', at),
    last: null,
  };
  const disco = mergeStates(emptyState(), T.migrateState(resposta));
  const fundido = mergeStates(desfeito, disco);
  const rec = valorDe(fundido.progress, 'c1');
  assert.equal(rec.stage, 0);
  assert.equal(rec.nextDue, null);
  assert.equal(rec.answeredOn, null);
  assert.equal(isDue(rec, '2026-12-10'), true);
  assert.equal(valorDe(fundido.themes, 'area-assunto').level, 0);
  assert.equal(valorDe(fundido.themes, 'area-assunto').hits, 0);
});

test('responder com explicação grava o texto e o retrato da semana', () => {
  const base = T.migrateState({
    version: 4,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 4, misses: 1, at: 't0' } },
  });
  const depois = T.answerState(
    base, itemDe(base.cards, 0), true, '2026-12-09', '2026-12-09T10:00:00.000Z', '',
    '  somei os dois triângulos  ',
  );
  const explicacao = valorDe(depois.explicacoes, 'c1');
  assert.equal(explicacao.texto, 'somei os dois triângulos');
  assert.equal(explicacao.at, '2026-12-09T10:00:00.000Z');
  const semana = semanaDe('2026-12-09');
  const registro = valorDe(depois.semanas, semana);
  assert.deepEqual(valorDe(registro.temas, 'area-assunto'), { h: 4, m: 1 });
});

test('responder sem escrever não apaga a explicação da revisão anterior', () => {
  const base = T.migrateState({
    version: 4,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    explicacoes: { c1: { texto: 'o que eu já tinha escrito', at: '2026-12-01T10:00:00.000Z' } },
  });
  const depois = T.answerState(base, itemDe(base.cards, 0), true, '2026-12-09', 'at2', '', '   ');
  assert.equal(valorDe(depois.explicacoes, 'c1').texto, 'o que eu já tinha escrito');
});
