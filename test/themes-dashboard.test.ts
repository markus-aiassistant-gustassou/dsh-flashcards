import { test } from 'node:test';
import assert from 'node:assert';
import { themeKey, normalizeThemes, applyThemeTombstones } from '../src/shared/themes.ts';
import { allCards, queueForToday, summarize, themeRanking } from '../src/shared/logic.ts';

// ---------------- ranking ----------------

test('o ranking põe o tema mais fraco na frente e conta cartões e pendentes', () => {
  const themes = {
    'area-forte': { label: 'Área - forte', level: 5, hits: 5, misses: 0, at: 't1' },
    'area-fraca': { label: 'Área - fraca', level: 1, hits: 4, misses: 3, at: 't2' },
    'area-media': { label: 'Área - média', level: 3, hits: 3, misses: 0, at: 't3' },
  };
  const cards = [
    { id: 'a', tag: 'Área - fraca' },
    { id: 'b', tag: 'Área - fraca' },
    { id: 'c', tag: 'Área - forte' },
  ];
  const progress = {
    a: { nextDue: '2026-12-09' },
    b: { nextDue: '2026-12-20' },
    c: { nextDue: '2026-12-09' },
  };
  const rows = themeRanking(themes, cards, progress, '2026-12-09');
  assert.deepEqual(rows.map((row) => row.key), ['area-fraca', 'area-media', 'area-forte']);
  assert.equal(rows[0]?.cards, 2);
  assert.equal(rows[0]?.due, 1);
  assert.equal(rows[1]?.cards, 0);
  assert.equal(rows[2]?.due, 1);
});

test('cartão com tag fora do mapa entra no ranking com nível 0', () => {
  const rows = themeRanking({}, [{ id: 'a', tag: 'Área - solta' }], {}, '2026-12-09');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.key, 'area-solta');
  assert.equal(rows[0]?.level, 0);
  assert.equal(rows[0]?.cards, 1);
});

test('o resumo do host expõe os temas', () => {
  const state = {
    version: 2,
    progress: { x: { hits: 2, misses: 1, nextDue: '2026-12-20', at: 't1' } },
    cards: [{ id: 'x', tag: 'Área - assunto', materia: 'Geral', tema: 'Assunto', pergunta: 'p', resposta: 'r' }],
    themes: { 'area-assunto': { label: 'Área - assunto', level: 1, hits: 2, misses: 1, at: 't1' } },
    deleted: [],
  };
  const resumo = summarize(state, '2026-12-09');
  assert.equal(Array.isArray(resumo.themes), true);
  const linha = resumo.themes.find((row) => row.key === 'area-assunto');
  assert.ok(linha, 'o tema do cartão deveria estar no resumo');
  assert.equal(linha.level, 1);
});

test('o ranking do tema carrega os motivos', () => {
  const rows = themeRanking(
    {
      'area-assunto': {
        label: 'Área - assunto', level: 1, hits: 1, misses: 1, at: 't1',
        causas: { conceito: 2, conta: 1, leitura: 0 },
      },
    },
    [{ id: 'a', tag: 'Área - assunto' }],
    {},
    '2026-12-09',
  );
  assert.equal(rows[0]?.causas.conceito, 2);
  assert.equal(rows[0]?.causas.conta, 1);
});

test('o resumo do host expõe teto, pendências e empacotados', () => {
  const progress = {
    q3: { answeredOn: '2026-12-09', nextDue: '2026-12-30' },
    q27: { answeredOn: '2026-12-09', nextDue: '2026-12-30' },
    q28: { answeredOn: '2026-12-09', nextDue: '2026-12-30' },
    q55: { streak: 3, nextDue: '2026-12-09', causas: { conceito: 3 } },
  };
  const resumo = summarize({ version: 2, progress, cards: [], deleted: [], themes: {} }, '2026-12-09', { limit: 4 });
  assert.equal(resumo.limit, 4);
  assert.equal(resumo.reviewsToday, 3);
  assert.equal(resumo.dueCount, 8);
  assert.equal(resumo.queueToday.length, 1);
  assert.equal(resumo.backlog, 7);
  assert.equal(resumo.leeches.length, 1);
  assert.equal(resumo.leeches[0]?.id, 'q55');
});

// ---------------- variações isomorfas ----------------

test('variação pendente fica na frente na fila do host', () => {
  const cards = [
    { id: 'a', tag: 'Área - assunto' },
    { id: 'v', tag: 'Área - assunto', variacaoDe: 'a' },
    { id: 'b', tag: 'Área - assunto' },
  ];
  const fila = queueForToday({ b: { nextDue: '2026-12-09', streak: 2 } }, cards, {}, '2026-12-09', 10);
  assert.deepEqual(fila.map((card) => card.id), ['v', 'b', 'a']);
});

test('o resumo lista as variações pendentes com o número do pai', () => {
  const cards = [{
    id: 'v1', numero: 'Variacao 1', materia: 'Matemática', tema: 'Combinatória',
    tag: 'Análise combinatória - princípio multiplicativo', variacaoDe: 'q3',
    pergunta: 'p', resposta: 'r', at: 't1',
  }];
  const resumo = summarize({ version: 2, progress: {}, cards, deleted: [], themes: {} }, '2026-12-09');
  assert.equal(resumo.variacoesPendentes.length, 1);
  assert.equal(resumo.variacoesPendentes[0]?.paiNumero, 'Q3');
  assert.equal(resumo.variacoesPendentes[0]?.variacaoDe, 'q3');
});

// ---------------- camadas de edição e arquivamento ----------------

test('allCards aplica edição e some com arquivado', () => {
  const state = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    edits: { q3: { pergunta: 'pergunta editada', resposta: 'resposta editada', dica: '', dica2: '', at: 't1' } },
    ocultos: { q27: { at: 't1', oculto: true } },
  };
  const cards = allCards(state);
  assert.equal(cards.some((card) => card.id === 'q27'), false);
  assert.equal(cards.find((card) => card.id === 'q3')?.pergunta, 'pergunta editada');
  const todos = allCards(state, { includeHidden: true });
  assert.equal(todos.some((card) => card.id === 'q27'), true);
  assert.equal(todos.find((card) => card.id === 'q3')?.pergunta, 'pergunta editada');
});

test('o resumo conta os arquivados', () => {
  const state = {
    version: 2,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    ocultos: { q27: { at: 't1', oculto: true }, q28: { at: 't2', oculto: false } },
  };
  assert.equal(summarize(state, '2026-12-09').arquivados, 1);
});

test('o ranking do tema leva as matérias dos cartões', () => {
  const rows = themeRanking(
    { 'historia-antiga-democracia-ateniense': { label: 'História antiga - democracia ateniense', level: 1, hits: 1, misses: 0, at: 't0' } },
    [
      { id: 'q27', tag: 'História antiga - democracia ateniense', materia: 'História' },
      { id: 'c1', tag: 'História antiga - democracia ateniense', materia: 'História' },
      { id: 'c2', tag: 'História antiga - democracia ateniense', materia: 'Filosofia' },
    ],
    {},
    '2026-12-09',
  );
  assert.deepEqual(rows[0]?.materias, ['Filosofia', 'História']);
});

test('duas tags que só diferem depois de 64 caracteres têm chaves diferentes', () => {
  const base = 'Área - ' + 'x'.repeat(60);
  const a = base + ' um';
  const b = base + ' dois';
  assert.notEqual(themeKey(a), themeKey(b));
  assert.ok(themeKey(a).length <= 80);
});

test('lápide antiga de 64 caracteres ainda apaga o tema novo', () => {
  const tag = 'Área - ' + 'y'.repeat(70);
  const nova = themeKey(tag);
  const antiga = nova.slice(0, 64).replace(/-+$/, '');
  const themes = { [nova]: { label: tag, level: 2, hits: 2, misses: 0, at: 't1' } };
  assert.deepEqual(applyThemeTombstones(themes, [{ key: antiga, at: 't2' }]), {});
  assert.ok(applyThemeTombstones(themes, [{ key: antiga, at: 't0' }])[nova]);
});

test('tema gravado com a chave antiga migra para a chave nova pelo rótulo', () => {
  const tag = 'Área - ' + 'w'.repeat(70);
  const nova = themeKey(tag);
  const antiga = nova.slice(0, 64).replace(/-+$/, '');
  const out = normalizeThemes({ [antiga]: { label: tag, level: 1, hits: 1, misses: 0, at: 't1' } });
  assert.ok(out[nova]);
  assert.equal(out[antiga], undefined);
});
