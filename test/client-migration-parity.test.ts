import { test } from 'node:test';
import assert from 'node:assert';
import { normalizeState } from '../src/shared/merge.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';

const T = getClientTestApi(loadClient().plugin);

test('cartão sem id na migração segue a mesma regra do host', () => {
  const bruto = {
    version: 2,
    progress: {},
    cards: [{ pergunta: 'p', resposta: 'r' }],
    deleted: [],
  };
  const host = normalizeState(bruto);
  const painel = T.migrateState(bruto);
  assert.deepEqual(painel.cards, host.cards);
  assert.equal(painel.cards.length, 0);
});

test('migrateState e normalizeState comparam todos os campos, preservando só o desfazer', () => {
  const bruto = {
    version: 4,
    progress: { q3: { stage: 2, hits: 2, misses: 1, nextDue: '2026-12-20', at: 't1', causas: { conceito: 1 } } },
    cards: [{
      id: 'c1', numero: 'C1', materia: 'História', tema: 'Atenas',
      pergunta: 'p', resposta: 'r', dica: 'd', dica2: 'd2', at: 't1',
    }],
    deleted: [{ id: 'antigo', at: 't0' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 2, hits: 2, misses: 1, at: 't1' } },
    tags: { q27: { tag: 'História antiga - Atenas', at: 't1' } },
    themeDeleted: [{ key: 'tema-apagado', at: 't1' }],
    edits: {
      q28: { pergunta: 'P', resposta: 'R', dica: '', dica2: '', at: 't1' },
    },
    ocultos: { q30: { at: 't1', oculto: true } },
    daily: { '2026-12-09': ['q3'] },
    explicacoes: { q3: { texto: 'resolvi assim', at: '2026-12-09T10:00:00.000Z' } },
    semanas: { '2026-W50': { at: '2026-12-09T10:00:00.000Z', temas: { 'area-assunto': { h: 1, m: 0 } } } },
    last: {
      cardId: 'q3',
      previous: { stage: 1, hits: 1, misses: 1, nextDue: '2026-12-18', at: 't0' },
      themes: { 'area-assunto': { label: 'Área - assunto', level: 1, hits: 1, misses: 1, at: 't0' } },
    },
  };
  const host = normalizeState(bruto);
  const painel = T.migrateState(bruto);
  assert.deepEqual({ ...painel, last: null }, { ...host, last: null });
  assert.equal(host.last, null);
  assert.equal(painel.last?.cardId, 'q3');
  assert.equal(painel.last?.previous?.hits, 1);
  assert.equal(painel.last?.themes['area-assunto']?.level, 1);
});

test('formato antigo semeia temas com os cartões de base nas duas metades', () => {
  const antigo = { q3: { stage: 2, hits: 2, misses: 1, nextDue: '2026-12-20', at: 't1' } };
  const host = normalizeState(antigo);
  const painel = T.migrateState(antigo);
  assert.equal(painel.last, null);
  assert.deepEqual(painel.themes, host.themes);
  assert.deepEqual(painel.progress, host.progress);
  assert.deepEqual(painel.cards, host.cards);
  assert.deepEqual(painel.daily, host.daily);
});
