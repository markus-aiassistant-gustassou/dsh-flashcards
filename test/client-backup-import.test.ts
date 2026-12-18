import { test } from 'node:test';
import assert from 'node:assert';
import { STATE_VERSION } from '../src/shared/merge.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import { itemDe, valorDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

test('montarBackup usa o fuso e a lista de cartões que o painel mostra', () => {
  const base = T.migrateState(undefined);
  const state = {
    ...base,
    cards: [{ id: 'extra-1', numero: 'E1', materia: 'Matemática', tema: 'Teste', pergunta: 'p', resposta: 'r', at: '2026-12-10T12:00:00.000Z' }],
  };
  const { today, backup } = T.montarBackup(state, 'America/Sao_Paulo');
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(backup.app, 'dsh-flashcards');
  assert.equal(backup.version, STATE_VERSION);
  assert.equal(backup.cards.length, 1);
  assert.equal(backup.cardCount, T.CARDS.length + 1);
});

test('montarImportacao marca para apagar o que nasceu depois do backup', () => {
  const base = T.migrateState(undefined);
  const comCartaoNovo = {
    ...base,
    cards: [{ id: 'novo-1', numero: 'N1', materia: 'Física', tema: 'Teste', pergunta: 'p', resposta: 'r', at: '2026-12-11T00:00:00.000Z' }],
  };
  const imported = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'antigo-1', numero: 'A1', materia: 'Física', tema: 'Teste', pergunta: 'pa', resposta: 'ra', at: '2026-12-09T00:00:00.000Z' }],
    deleted: [],
    daily: { '2026-12-09': ['antigo-1'] },
  });
  const next = T.montarImportacao(comCartaoNovo, imported, '2026-12-12T00:00:00.000Z');
  assert.equal(next.cards.length, 1);
  assert.equal(itemDe(next.cards, 0).id, 'antigo-1');
  assert.ok(next.deleted.some((item) => item.id === 'novo-1'), 'o cartão posterior ao backup deveria virar lápide');
  assert.deepEqual(next.daily['2026-12-09'], ['antigo-1']);
  assert.equal(next.last, null);
});

test('formato antigo migra sem perder o progresso', () => {
  const v1 = { q3: { stage: 2, nextDue: '2026-12-20', hits: 2, misses: 0 } };
  const state = T.migrateState(v1);
  assert.equal(state.version, STATE_VERSION);
  assert.deepEqual(Object.keys(state.progress), ['q3']);
  assert.equal(valorDe(state.progress, 'q3').stage, 2);
  assert.deepEqual(state.cards, []);
  assert.equal(state.last, null);
});

test('formato novo atravessa a migração intacto', () => {
  const v2 = { version: 2, progress: { q3: { stage: 1, nextDue: '2026-12-12', hits: 1, misses: 0 } }, cards: [], last: null };
  const state = T.migrateState(v2);
  assert.equal(state.version, STATE_VERSION);
  assert.equal(valorDe(state.progress, 'q3').nextDue, '2026-12-12');
});

test('cartão próprio guarda a dica na migração', () => {
  const state = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: '  comece pelo iodo  ' }],
    deleted: [],
  });
  assert.equal(itemDe(state.cards, 0).dica, 'comece pelo iodo');
});

test('cartão antigo sem dica vira dica vazia', () => {
  const state = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  assert.equal(itemDe(state.cards, 0).dica, '');
  assert.equal(T.cardDica({}), '');
  assert.equal(T.cardDica({ dica: '  veja o desenho  ' }), 'veja o desenho');
});

test('a importação mantém a dica do cartão', () => {
  const backup = {
    app: 'dsh-flashcards', version: 2, progress: {},
    cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', dica: 'pense na figura' }],
  };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(itemDe(parsed.state.cards, 0).dica, 'pense na figura');
});

test('exportar e importar fazem ida e volta', () => {
  const state = T.migrateState({ q3: { stage: 2, nextDue: '2026-12-20', hits: 2, misses: 1 } });
  const backup = T.buildBackup(state, T.CARDS, '2026-12-09');
  assert.equal(backup.app, 'dsh-flashcards');
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(valorDe(parsed.state.progress, 'q3').hits, 2);
  assert.equal(valorDe(parsed.state.progress, 'q3').misses, 1);
});

test('o backup preserva as alternativas dos cartões próprios', () => {
  const state = T.migrateState({
    version: 2,
    progress: {},
    cards: [{
      id: 'c1', numero: 'Chat 1', materia: 'Matemática', tema: 'Porcentagem',
      pergunta: 'Quanto é 20% de 150?', resposta: '30',
      alternativas: ['20', '30', '40'], correta: 1,
    }],
    deleted: [],
  });
  const backup = T.buildBackup(state, T.CARDS, '2026-12-09');
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const card = itemDe(parsed.state.cards, 0);
  assert.deepEqual(card.alternativas, ['20', '30', '40']);
  assert.equal(card.correta, 1);
});

test('arquivo que não é JSON é recusado', () => {
  assert.equal(T.parseBackup('nao e json').ok, false);
});

test('arquivo sem marca do plugin é recusado', () => {
  assert.equal(T.parseBackup('{}').ok, false);
  assert.equal(T.parseBackup(JSON.stringify({ version: 2, progress: {} })).ok, false);
});

test('cartão próprio inválido derruba a importação', () => {
  const backup = { app: 'dsh-flashcards', version: 2, exportedAt: '2026-12-09', progress: {}, cards: [{ materia: 'Matemática' }] };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, false);
});

test('cartão próprio válido entra na importação', () => {
  const backup = {
    app: 'dsh-flashcards', version: 2, exportedAt: '2026-12-09', progress: {},
    cards: [{ id: 'c1', numero: 'Extra', materia: 'Matemática', tema: 'Frações', pergunta: 'Quanto é 1/2 + 1/3?', resposta: '5/6' }],
  };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  assert.equal(parsed.state.cards.length, 1);
  assert.equal(itemDe(parsed.state.cards, 0).tema, 'Frações');
});

test('a restauração preserva tags, temas apagados, edições e arquivados do backup', () => {
  const state = T.migrateState({
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: { q3: { tag: 'Tema editado no backup', at: '2026-12-09T10:00:00.000Z' } },
    themeDeleted: [{ key: 'tema-apagado', at: '2026-12-09T10:00:00.000Z' }],
    edits: {
      q27: {
        pergunta: 'Nova pergunta', resposta: 'Nova resposta', dica: 'Nova dica', dica2: 'Nova dica 2',
        at: '2026-12-09T10:00:00.000Z',
      },
    },
    ocultos: { q28: { at: '2026-12-09T10:00:00.000Z', oculto: true } },
  });
  const parsed = T.parseBackup(JSON.stringify(T.buildBackup(state, T.CARDS, '2026-12-09')));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const next = T.montarImportacao(T.migrateState(undefined), parsed.state, '2026-12-12T00:00:00.000Z');
  assert.deepEqual(next.tags, state.tags);
  assert.deepEqual(next.themeDeleted, state.themeDeleted);
  assert.deepEqual(next.edits, state.edits);
  assert.deepEqual(next.ocultos, state.ocultos);
});

test('a restauração funde os quatro campos pelo carimbo mais novo', () => {
  const base = T.migrateState({
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: { q3: { tag: 'Tag local nova', at: '2026-12-10T00:00:00.000Z' } },
    themeDeleted: [{ key: 'tema-local', at: '2026-12-10T00:00:00.000Z' }],
    edits: {
      q27: {
        pergunta: 'Pergunta local', resposta: 'Resposta local', dica: '', dica2: '',
        at: '2026-12-10T00:00:00.000Z',
      },
    },
    ocultos: { q28: { at: '2026-12-10T00:00:00.000Z', oculto: true } },
  });
  const imported = T.migrateState({
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: {
      q3: { tag: 'Tag antiga do backup', at: '2026-12-09T00:00:00.000Z' },
      q30: { tag: 'Tag só do backup', at: '2026-12-09T00:00:00.000Z' },
    },
    themeDeleted: [
      { key: 'tema-local', at: '2026-12-09T00:00:00.000Z' },
      { key: 'tema-do-backup', at: '2026-12-09T00:00:00.000Z' },
    ],
    edits: {
      q27: {
        pergunta: 'Pergunta antiga', resposta: 'Resposta antiga', dica: '', dica2: '',
        at: '2026-12-09T00:00:00.000Z',
      },
      q35: {
        pergunta: 'Pergunta só do backup', resposta: 'Resposta', dica: '', dica2: '',
        at: '2026-12-09T00:00:00.000Z',
      },
    },
    ocultos: {
      q28: { at: '2026-12-09T00:00:00.000Z', oculto: false },
      q38: { at: '2026-12-09T00:00:00.000Z', oculto: true },
    },
  });
  const next = T.montarImportacao(base, imported, '2026-12-12T00:00:00.000Z');
  assert.equal(valorDe(next.tags, 'q3').tag, 'Tag local nova');
  assert.equal(valorDe(next.tags, 'q30').tag, 'Tag só do backup');
  assert.deepEqual(next.themeDeleted, [
    { key: 'tema-do-backup', at: '2026-12-09T00:00:00.000Z' },
    { key: 'tema-local', at: '2026-12-10T00:00:00.000Z' },
  ]);
  assert.equal(valorDe(next.edits, 'q27').pergunta, 'Pergunta local');
  assert.equal(valorDe(next.edits, 'q35').pergunta, 'Pergunta só do backup');
  assert.equal(valorDe(next.ocultos, 'q28').oculto, true);
  assert.equal(valorDe(next.ocultos, 'q38').oculto, true);
});
