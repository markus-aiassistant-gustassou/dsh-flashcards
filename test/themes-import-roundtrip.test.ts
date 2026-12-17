import { test } from 'node:test';
import assert from 'node:assert';
import { allCards } from '../src/shared/logic.ts';
import { contentKey, mergeStates, normalizeState } from '../src/shared/merge.ts';
import { renameTheme } from '../src/shared/themes.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import { valorDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

test('importação não reutiliza identificação de cartão de base nem repetida', () => {
  const backup = {
    app: 'dsh-flashcards',
    version: 2,
    progress: {},
    cards: [
      { id: 'q3', pergunta: 'p', resposta: 'r' },
      { id: 'rep', pergunta: 'p1', resposta: 'r1' },
      { id: 'rep', pergunta: 'p2', resposta: 'r2' },
    ],
  };
  const parsed = T.parseBackup(JSON.stringify(backup));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const ids = parsed.state.cards.map((card) => card.id);
  assert.equal(new Set(ids).size, 3);
  assert.equal(ids.includes('q3'), false);
});

test('a importação cria lápides para todo cartão que não está no arquivo', () => {
  const stones = T.tombstonesForImport(
    [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    [{ id: 'b' }],
    '2026-12-09T12:00:00.000Z',
  );
  assert.deepEqual(stones, [
    { id: 'a', at: '2026-12-09T12:00:00.000Z' },
    { id: 'c', at: '2026-12-09T12:00:00.000Z' },
  ]);
});

test('a semente de temas é a mesma nas duas metades', () => {
  const legado = {
    version: 2,
    progress: { c1: { hits: 3, misses: 1, at: '2026-12-09T10:00:00.000Z' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  };
  const host = normalizeState(legado);
  const painel = T.migrateState(legado);
  assert.deepEqual(painel.themes, host.themes);
  assert.equal(contentKey(painel), contentKey(host));
  const tema = valorDe(host.themes, 'area-assunto');
  assert.equal(tema.level, 2);
  assert.equal(tema.hits, 3);
  assert.equal(tema.misses, 1);
});

test('a troca de nome do tema chega ao mesmo conteúdo nas duas metades', () => {
  const bruto = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-antiga': { label: 'Área antiga', level: 4, hits: 5, misses: 1, at: 't0' } },
  };
  const hostAntes = normalizeState(bruto);
  const hostDepois = {
    ...hostAntes,
    ...renameTheme(hostAntes.themes, hostAntes.themeDeleted, hostAntes.tags, allCards(hostAntes), 'area-antiga', 'Área nova', 't1'),
  };
  const painelAntes = T.migrateState(bruto);
  const painelDepois = T.renameThemeInState(painelAntes, 'area-antiga', 'Área nova', 't1');
  assert.equal(contentKey(hostDepois), contentKey(painelDepois));
  assert.deepEqual(hostDepois.themeDeleted, painelDepois.themeDeleted);
  const temaNovo = valorDe(hostDepois.themes, 'area-nova');
  assert.equal(temaNovo.level, 4);
  assert.equal(temaNovo.hits, 5);
  assert.equal(temaNovo.misses, 1);
  assert.equal(valorDe(painelDepois.themes, 'area-nova').level, temaNovo.level);
  assert.equal(hostDepois.themes['area-antiga'], undefined);
  assert.equal(painelDepois.themes['area-antiga'], undefined);
});

test('a fusão de trocas de tag e lápides converge nas duas metades', () => {
  const a = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-nova': { label: 'Área nova', level: 2, hits: 2, misses: 0, at: 't2' } },
    tags: { q3: { tag: 'Área nova', at: 't2' } },
    themeDeleted: [{ key: 'area-antiga', at: 't2' }],
  };
  const b = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: { 'area-antiga': { label: 'Área antiga', level: 2, hits: 2, misses: 0, at: 't1' } },
    tags: { q3: { tag: 'Área antiga', at: 't1' } },
    themeDeleted: [],
  };
  const fundido = mergeStates(normalizeState(a), normalizeState(b));
  assert.equal(fundido.themes['area-antiga'], undefined);
  assert.equal(valorDe(fundido.tags, 'q3').tag, 'Área nova');
  const painel = mergeStates(T.migrateState(a), T.migrateState(b));
  assert.equal(painel.themes['area-antiga'], undefined);
  assert.equal(valorDe(painel.tags, 'q3').tag, 'Área nova');
  assert.equal(contentKey(fundido), contentKey(painel));
});

test('a semente de temas também soma os motivos nas duas metades', () => {
  const legado = {
    version: 2,
    progress: { c1: { hits: 0, misses: 2, causas: { conceito: 2 }, at: 't1' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  };
  const host = normalizeState(legado);
  const painel = T.migrateState(legado);
  assert.deepEqual(painel.themes, host.themes);
  assert.equal(valorDe(host.themes, 'area-assunto').causas.conceito, 2);
  assert.equal(valorDe(painel.themes, 'area-assunto').causas.conceito, 2);
});
