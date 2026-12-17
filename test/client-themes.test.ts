import { test } from 'node:test';
import assert from 'node:assert';
import { themeRanking } from '../src/shared/logic.ts';
import { withTagOverrides } from '../src/shared/themes.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import { itemDe, valorDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

function cartoesComTags(tags: unknown): Array<{ id?: string; tag?: string }> {
  return withTagOverrides(T.CARDS, tags) as Array<{ id?: string; tag?: string }>;
}

test('estado antigo sem temas é semeado no painel', () => {
  const estado = T.migrateState({
    version: 2,
    progress: { c1: { hits: 3, misses: 1, at: 't1' } },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  const tema = valorDe(estado.themes, 'area-assunto');
  assert.equal(tema.level, 2);
  assert.equal(tema.hits, 3);
});

test('cartão importado sem tag ganha uma pela matéria e pelo tema', () => {
  const cards = T.normalizeCustomCards([
    { id: 'c1', materia: 'Matemática', tema: 'Porcentagem', pergunta: 'p', resposta: 'r' },
  ]);
  assert.equal(itemDe(cards, 0).tag, 'Matemática - Porcentagem');
});

test('responder errado derruba o nível do tema e desfazer devolve', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't0' } },
  });
  const card = itemDe(base.cards, 0);
  const depois = T.answerState(base, card, false, '2026-12-09', 'at1');
  const tema = valorDe(depois.themes, 'area-assunto');
  assert.equal(tema.level, 4);
  assert.equal(tema.misses, 1);
  assert.ok(depois.last);
  assert.equal(valorDe(depois.last.themes, 'area-assunto').level, 5);

  const desfeito = T.undoTheme(depois.last.themes, depois.themes, depois.last.themeKey ?? '', 'at2');
  const temaDesfeito = valorDe(desfeito, 'area-assunto');
  assert.equal(temaDesfeito.level, 5);
  assert.equal(temaDesfeito.misses, 0);
});

test('acerto no topo continua 5 e conta o acerto', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't0' } },
  });
  const depois = T.answerState(base, itemDe(base.cards, 0), true, '2026-12-09', 'at1');
  const tema = valorDe(depois.themes, 'area-assunto');
  assert.equal(tema.level, 5);
  assert.equal(tema.hits, 6);
});

test('erro no chão continua 0 e conta o erro', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 0, hits: 0, misses: 0, at: 't0' } },
  });
  const depois = T.answerState(base, itemDe(base.cards, 0), false, '2026-12-09', 'at1');
  const tema = valorDe(depois.themes, 'area-assunto');
  assert.equal(tema.level, 0);
  assert.equal(tema.misses, 1);
});

test('adiar não muda o placar do tema', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } },
  });
  const depois = T.snoozeState(base, itemDe(base.cards, 0), '2026-12-09', 'at1');
  assert.deepEqual(depois.themes, base.themes);
  assert.equal(valorDe(depois.progress, 'c1').nextDue, '2026-12-10');
});

test('o ranking do painel põe o tema mais fraco na frente', () => {
  const rows = themeRanking(
    {
      'area-forte': { label: 'Área - forte', level: 5, hits: 5, misses: 0, at: 't1' },
      'area-fraca': { label: 'Área - fraca', level: 1, hits: 3, misses: 2, at: 't2' },
    },
    [{ id: 'a', tag: 'Área - fraca' }],
    { a: { nextDue: '2026-12-09' } },
    '2026-12-09',
  );
  assert.deepEqual(rows.map((row) => row.key), ['area-fraca', 'area-forte']);
  const primeira = itemDe(rows, 0);
  assert.equal(primeira.cards, 1);
  assert.equal(primeira.due, 1);
});

test('o painel também semeia tema vazio com progresso, inclusive de base', () => {
  const estado = T.migrateState({
    version: 2,
    progress: { q27: { hits: 1, misses: 0, at: 't1' }, q3: { hits: 0, misses: 1, at: 't0' } },
    cards: [],
    themes: {},
    deleted: [],
  });
  assert.equal(valorDe(estado.themes, 'historia-antiga-democracia-ateniense').level, 1);
  assert.equal(valorDe(estado.themes, 'analise-combinatoria-principio-multiplicativo').misses, 1);
});

test('o formato antigo v1 também semeia os temas de base', () => {
  const estado = T.migrateState({ q27: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10' } });
  assert.equal(valorDe(estado.themes, 'historia-antiga-democracia-ateniense').level, 1);
});

test('renomear no painel troca a tag dos cartões de base e move o nível', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {
      'optica-geometrica-espelho-plano': { label: 'Óptica geométrica - espelho plano', level: 4, hits: 5, misses: 1, at: 't0' },
    },
  });
  const depois = T.renameThemeInState(base, 'optica-geometrica-espelho-plano', 'Óptica - espelho plano', 't1');
  const tema = valorDe(depois.themes, 'optica-espelho-plano');
  assert.equal(tema.level, 4);
  assert.equal(tema.hits, 5);
  assert.equal(depois.themes['optica-geometrica-espelho-plano'], undefined);
  assert.deepEqual(depois.themeDeleted, [{ key: 'optica-geometrica-espelho-plano', at: 't1' }]);

  const cartoes = cartoesComTags(depois.tags);
  const q55 = cartoes.find((card) => card.id === 'q55');
  assert.ok(q55);
  assert.equal(q55.tag, 'Óptica - espelho plano');
});

test('o ranking do painel mostra o nome novo depois de renomear', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {
      'optica-geometrica-espelho-plano': { label: 'Óptica geométrica - espelho plano', level: 4, hits: 5, misses: 1, at: 't0' },
    },
  });
  const depois = T.renameThemeInState(base, 'optica-geometrica-espelho-plano', 'Óptica - espelho plano', 't1');
  const ranking = themeRanking(
    depois.themes,
    cartoesComTags(depois.tags),
    depois.progress,
    '2026-12-09',
  );
  assert.ok(ranking.find((linha) => linha.label === 'Óptica - espelho plano'));
  assert.equal(ranking.some((linha) => linha.label === 'Óptica geométrica - espelho plano'), false);
});

test('renomear no painel recusa nome repetido', () => {
  const base = T.migrateState({
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {
      'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't0' },
      'area-b': { label: 'Área - B', level: 2, hits: 2, misses: 0, at: 't0' },
    },
  });
  assert.throws(() => T.renameThemeInState(base, 'area-a', 'Área - B', 't1'), /ja existe/);
});

test('desfazer devolve a sequência e as causas do cartão', () => {
  const base = T.migrateState({
    version: 2,
    progress: {
      c1: {
        stage: 2, hits: 2, misses: 1, streak: 1, at: 't0',
        causas: { conceito: 1, conta: 0, leitura: 0 }, ultimaCausa: 'conceito',
      },
    },
    cards: [{ id: 'c1', tag: 'Área - assunto', pergunta: 'p', resposta: 'r' }],
    deleted: [],
  });
  const depois = T.answerState(base, itemDe(base.cards, 0), false, '2026-12-09', 'at1', 'conta');
  const rec = valorDe(depois.progress, 'c1');
  assert.equal(rec.streak, 2);
  assert.equal(rec.causas.conta, 1);
  assert.equal(valorDe(depois.themes, 'area-assunto').causas.conta, 1);
  assert.ok(depois.last);
  const anterior = depois.last.previous;
  assert.ok(anterior);
  assert.equal(anterior.streak, 1);
  assert.equal(anterior.causas.conta, 0);
  const desfeito = T.undoTheme(depois.last.themes, depois.themes, depois.last.themeKey ?? '', 'at2');
  assert.equal(valorDe(desfeito, 'area-assunto').causas.conta, 0);
});

test('a migração preserva sequência, causas e dia da resposta', () => {
  const estado = T.migrateState({
    version: 2,
    progress: {
      c1: {
        stage: 1, hits: 1, misses: 0, streak: 2,
        causas: { conceito: 2, conta: 0, leitura: 0 }, ultimaCausa: 'conceito',
        answeredOn: '2026-12-09',
      },
    },
    cards: [],
    deleted: [],
    themes: {},
  });
  const rec = valorDe(estado.progress, 'c1');
  assert.equal(rec.streak, 2);
  assert.equal(rec.causas.conceito, 2);
  assert.equal(rec.ultimaCausa, 'conceito');
  assert.equal(rec.answeredOn, '2026-12-09');
});

test('cartão enviado com motivo guarda o motivo original', () => {
  const cards = T.normalizeCustomCards([
    { id: 'c1', pergunta: 'p', resposta: 'r', causaOriginal: 'conta' },
    { id: 'c2', pergunta: 'p', resposta: 'r', causaOriginal: 'pressa' },
  ], []);
  assert.equal(itemDe(cards, 0).causaOriginal, 'conta');
  assert.equal(itemDe(cards, 1).causaOriginal, '');
});
