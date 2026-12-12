import { test } from 'node:test';
import assert from 'node:assert';
import {
  THEME_MAX,
  THEME_MAX_LEN,
  themeKey,
  cleanTag,
  normalizeTag,
  defaultTag,
  normalizeThemeRecord,
  normalizeThemes,
  applyThemeResult,
  seedThemes,
  compareThemeRecords,
  mergeThemes,
  withTagOverrides,
  normalizeTagOverrides,
  mergeTagOverrides,
  normalizeThemeDeleted,
  mergeThemeDeleted,
  applyThemeTombstones,
  renameTheme,
  mergeThemeInto,
} from '../lib/themes.js';
import { allCards, queueForToday, summarize, themeRanking } from '../lib/logic.js';

// ---------------- chave e limpeza ----------------

test('a chave do tema ignora acento, caixa e espaços', () => {
  assert.equal(themeKey('Química orgânica - ligações covalentes'), 'quimica-organica-ligacoes-covalentes');
  assert.equal(themeKey('  QUÍMICA   Orgânica '), 'quimica-organica');
  assert.equal(themeKey('Pré-história'), 'pre-historia');
  assert.equal(themeKey('Área - assunto'), 'area-assunto');
});

test('tag vazia ou só pontuação não gera chave', () => {
  assert.equal(themeKey(''), '');
  assert.equal(themeKey('   '), '');
  assert.equal(themeKey('— – !!!'), '');
  assert.equal(themeKey(undefined), '');
});

test('a chave é cortada sem terminar em hífen', () => {
  const key = themeKey('a'.repeat(200));
  assert.ok(key.length <= 80, 'chave com ' + key.length + ' caracteres');
  assert.equal(/^-|-$/.test(key), false);
});

test('a tag é limpa, achatada e recusada quando vazia ou longa', () => {
  assert.equal(cleanTag('  Química   orgânica  –  ligações '), 'Química orgânica - ligações');
  assert.equal(cleanTag('Química orgânica - ligações covalentes'), 'Química orgânica - ligações covalentes');
  assert.throws(() => cleanTag(''), /informe a tag/);
  assert.throws(() => cleanTag('   '), /informe a tag/);
  assert.throws(() => cleanTag('a'.repeat(THEME_MAX_LEN + 1)), /80/);
  assert.equal(cleanTag('a'.repeat(THEME_MAX_LEN)).length, THEME_MAX_LEN);
  assert.equal(cleanTag('linha\nquebrada'), 'linha quebrada');
});

test('o hífen de palavra composta não vira separador', () => {
  assert.equal(cleanTag('Pré-história'), 'Pré-história');
  assert.equal(themeKey('Pré-história'), themeKey('Pré - história'));
});

test('a versão tolerante corta em 80 e aceita campo ausente', () => {
  assert.equal(normalizeTag(undefined), '');
  assert.equal(normalizeTag(42), '');
  assert.ok(normalizeTag('b'.repeat(90)).length <= THEME_MAX_LEN);
  assert.equal(normalizeTag('  Óptica   geométrica '), 'Óptica geométrica');
});

test('a tag padrão sai de matéria e tema', () => {
  assert.equal(defaultTag('Matemática', 'Porcentagem'), 'Matemática - Porcentagem');
  assert.equal(defaultTag('Matemática', ''), 'Matemática');
  assert.equal(defaultTag('', ''), 'Geral - sem tema');
});

// ---------------- registros ----------------

test('registro corrompido de tema vira valores seguros', () => {
  const rec = normalizeThemeRecord({ label: '  ', level: 99, hits: 'x', misses: -2, at: 3 });
  assert.equal(rec.label, 'Geral - sem tema');
  assert.equal(rec.level, THEME_MAX);
  assert.equal(rec.hits, 0);
  assert.equal(rec.misses, 0);
  assert.equal(rec.at, '');
});

test('mapa de temas une grafias e ignora chaves perigosas', () => {
  const raw = JSON.parse('{"__proto__":{"label":"perigo","level":5},'
    + '"constructor":{"label":"perigo","level":5},'
    + '"qualquer":{"label":"Química orgânica - Ligações covalentes","level":2,"hits":2,"at":"t1"},'
    + '"prototipo":{"label":"Química orgânica - ligações covalentes","level":1,"hits":1,"at":"t0"}}');
  const themes = normalizeThemes(raw);
  assert.deepEqual(Object.keys(themes), ['quimica-organica-ligacoes-covalentes']);
  assert.equal(themes['quimica-organica-ligacoes-covalentes'].level, 2);
});

// ---------------- ajuste de nível ----------------

test('tema novo nasce no nível 0, mesmo sem acerto nem erro', () => {
  const themes = applyThemeResult({}, { tag: 'Óptica geométrica - espelho plano', acertos: 0, erros: 0, at: 't1' });
  const rec = themes['optica-geometrica-espelho-plano'];
  assert.equal(rec.level, 0);
  assert.equal(rec.hits, 0);
  assert.equal(rec.misses, 0);
  assert.equal(rec.label, 'Óptica geométrica - espelho plano');
});

test('acerto sobe um nível e conta o acerto', () => {
  let themes = applyThemeResult({}, { tag: 'Área - assunto', acertos: 0, erros: 0, at: 't0' });
  themes = applyThemeResult(themes, { tag: 'Área - assunto', acertos: 1, erros: 0, at: 't1' });
  const rec = themes['area-assunto'];
  assert.equal(rec.level, 1);
  assert.equal(rec.hits, 1);
  assert.equal(rec.at, 't1');
});

test('erro desce o nível a partir de 5, 4 e 1', () => {
  const casos = [
    { level: 5, esperado: 4 },
    { level: 4, esperado: 3 },
    { level: 1, esperado: 0 },
  ];
  for (const caso of casos) {
    const antes = { 'area-assunto': { label: 'Área - assunto', level: caso.level, hits: 10, misses: 0, at: 't1' } };
    const depois = applyThemeResult(antes, { tag: 'Área - assunto', acertos: 0, erros: 1, at: 't2' });
    assert.equal(depois['area-assunto'].level, caso.esperado, 'nível ' + caso.level);
    assert.equal(depois['area-assunto'].misses, 1);
    assert.equal(depois['area-assunto'].hits, 10);
  }
});

test('dois erros derrubam de 5 para 3', () => {
  const antes = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't1' } };
  const depois = applyThemeResult(antes, { tag: 'Área - assunto', acertos: 0, erros: 2, at: 't2' });
  assert.equal(depois['area-assunto'].level, 3);
  assert.equal(depois['area-assunto'].misses, 2);
});

test('o nível não passa de 5 nem desce abaixo de 0, mas os contadores seguem', () => {
  const noTopo = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 20, misses: 1, at: 't1' } };
  const subiu = applyThemeResult(noTopo, { tag: 'Área - assunto', acertos: 1, erros: 0, at: 't2' });
  assert.equal(subiu['area-assunto'].level, 5);
  assert.equal(subiu['area-assunto'].hits, 21);

  const noChao = { 'area-assunto': { label: 'Área - assunto', level: 0, hits: 0, misses: 3, at: 't1' } };
  const desceu = applyThemeResult(noChao, { tag: 'Área - assunto', acertos: 0, erros: 1, at: 't2' });
  assert.equal(desceu['area-assunto'].level, 0);
  assert.equal(desceu['area-assunto'].misses, 4);
});

test('lote misto aplica o saldo e conta os dois lados', () => {
  const depois = applyThemeResult({}, { tag: 'Área - assunto', acertos: 3, erros: 1, at: 't1' });
  assert.equal(depois['area-assunto'].level, 2);
  assert.equal(depois['area-assunto'].hits, 3);
  assert.equal(depois['area-assunto'].misses, 1);
});

test('carimbo antigo não volta no tempo', () => {
  const antes = { 'area-assunto': { label: 'Área - assunto', level: 2, hits: 2, misses: 0, at: 't2' } };
  const depois = applyThemeResult(antes, { tag: 'Área - assunto', acertos: 1, erros: 0, at: 't1' });
  assert.equal(depois['area-assunto'].at, 't2');
});

test('tag vazia cai no tema de segurança', () => {
  const themes = applyThemeResult({}, { tag: '   ', acertos: 1, erros: 0, at: 't1' });
  assert.deepEqual(Object.keys(themes), ['geral-sem-tema']);
  assert.equal(themes['geral-sem-tema'].label, 'Geral - sem tema');
});

// ---------------- semente ----------------

test('a semente sai das tags e do progresso já gravado', () => {
  const cards = [
    { id: 'a', tag: 'Química orgânica - funções oxigenadas', materia: 'Química', tema: 'Função oxigenada' },
    { id: 'b', tag: 'Química orgânica - funções oxigenadas', materia: 'Química', tema: 'Função oxigenada' },
    { id: 'c', tag: 'Óptica geométrica - espelho plano', materia: 'Física', tema: 'Espelho plano' },
  ];
  const progress = {
    a: { hits: 3, misses: 0, at: 't2' },
    b: { hits: 1, misses: 2, at: 't1' },
    c: { hits: 5, misses: 1, at: 't3' },
  };
  const themes = seedThemes(cards, progress);
  const quimica = themes['quimica-organica-funcoes-oxigenadas'];
  assert.equal(quimica.level, 2);
  assert.equal(quimica.hits, 4);
  assert.equal(quimica.misses, 2);
  assert.equal(quimica.label, 'Química orgânica - funções oxigenadas');
  assert.equal(quimica.at, 't2');

  const optica = themes['optica-geometrica-espelho-plano'];
  assert.equal(optica.level, 4);
  assert.equal(optica.hits, 5);
  assert.equal(optica.misses, 1);
});

test('cartão sem tag ainda semeia um tema pela matéria e pelo tema', () => {
  const themes = seedThemes([{ id: 'a', materia: 'Matemática', tema: 'Porcentagem' }], {});
  assert.equal(themeKey('Matemática - Porcentagem') in themes, true);
});

// ---------------- mesclagem ----------------

test('a mesclagem escolhe o registro mais novo e é simétrica', () => {
  const left = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: '2026-12-09T10:00:00.000Z' } };
  const right = { 'area-assunto': { label: 'Área - assunto', level: 4, hits: 5, misses: 1, at: '2026-12-09T11:00:00.000Z' } };
  const direto = mergeThemes(left, right);
  const inverso = mergeThemes(right, left);
  assert.deepEqual(direto, inverso);
  assert.equal(direto['area-assunto'].level, 4);
  assert.equal(direto['area-assunto'].misses, 1);
});

test('a mesclagem mantém tema que só existe de um lado', () => {
  const merged = mergeThemes(
    { 'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't1' } },
    { 'area-b': { label: 'Área - B', level: 3, hits: 3, misses: 0, at: 't2' } },
  );
  assert.deepEqual(Object.keys(merged).sort(), ['area-a', 'area-b']);
});

test('empate de carimbo resolve igual nas duas ordens', () => {
  const a = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't1' } };
  const b = { 'area-assunto': { label: 'Área - assunto', level: 2, hits: 2, misses: 0, at: 't1' } };
  assert.deepEqual(mergeThemes(a, b), mergeThemes(b, a));
  assert.equal(compareThemeRecords(a['area-assunto'], b['area-assunto']) > 0, true);
});

test('tema em nível 5 que errou vence o empate de carimbo pelo nível maior', () => {
  const a = { 'area-assunto': { label: 'Área - assunto', level: 4, hits: 5, misses: 1, at: 't1' } };
  const b = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't1' } };
  const merged = mergeThemes(a, b);
  assert.equal(merged['area-assunto'].level, 5);
});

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
  assert.equal(rows[0].cards, 2);
  assert.equal(rows[0].due, 1);
  assert.equal(rows[1].cards, 0);
  assert.equal(rows[2].due, 1);
});

test('cartão com tag fora do mapa entra no ranking com nível 0', () => {
  const rows = themeRanking({}, [{ id: 'a', tag: 'Área - solta' }], {}, '2026-12-09');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].key, 'area-solta');
  assert.equal(rows[0].level, 0);
  assert.equal(rows[0].cards, 1);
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

// ---------------- renomear tema ----------------

test('renomear move o tema, o nível e as tags dos cartões', () => {
  const cards = [
    { id: 'q55', tag: 'Óptica geométrica - espelho plano' },
    { id: 'c1', tag: 'Óptica geométrica - espelho plano' },
    { id: 'q3', tag: 'Análise combinatória - princípio multiplicativo' },
  ];
  const themes = {
    'optica-geometrica-espelho-plano': { label: 'Óptica geométrica - espelho plano', level: 4, hits: 5, misses: 1, at: 't0' },
    'analise-combinatoria-principio-multiplicativo': { label: 'Análise combinatória - princípio multiplicativo', level: 2, hits: 2, misses: 0, at: 't0' },
  };
  const r = renameTheme(themes, [], {}, cards, 'optica-geometrica-espelho-plano', 'Óptica - espelho plano', 't1');

  assert.deepEqual(Object.keys(r.themes).sort(), ['analise-combinatoria-principio-multiplicativo', 'optica-espelho-plano']);
  assert.equal(r.themes['optica-espelho-plano'].level, 4);
  assert.equal(r.themes['optica-espelho-plano'].hits, 5);
  assert.equal(r.themes['optica-espelho-plano'].label, 'Óptica - espelho plano');
  assert.equal(r.themes['optica-espelho-plano'].at, 't1');
  assert.deepEqual(r.themeDeleted, [{ key: 'optica-geometrica-espelho-plano', at: 't1' }]);
  assert.deepEqual(Object.keys(r.tags).sort(), ['c1', 'q55']);
  assert.equal(r.tags.q55.tag, 'Óptica - espelho plano');
  assert.equal(r.count, 2);
});

test('renomear só a grafia não cria lápide nem chave nova', () => {
  const themes = { 'area-assunto': { label: 'Area assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const r = renameTheme(themes, [], {}, [], 'area-assunto', 'Área - assunto', 't1');
  assert.deepEqual(Object.keys(r.themes), ['area-assunto']);
  assert.equal(r.themes['area-assunto'].label, 'Área - assunto');
  assert.deepEqual(r.themeDeleted, []);
  assert.equal(r.count, 0);
});

test('renomear recusa nome que já existe e tema desconhecido', () => {
  const themes = {
    'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't0' },
    'area-b': { label: 'Área - B', level: 2, hits: 2, misses: 0, at: 't0' },
  };
  assert.throws(() => renameTheme(themes, [], {}, [], 'area-a', 'Área - B', 't1'), /ja existe/);
  assert.throws(() => renameTheme(themes, [], {}, [], 'sumiu', 'Área - C', 't1'), /nao encontrado/);
  assert.throws(() => renameTheme(themes, [], {}, [], 'area-a', '   ', 't1'), /informe a tag/);
});

test('o atalho de tag aplica a troca sem tocar no cartão de origem', () => {
  const cards = [{ id: 'q3', tag: 'Antigo' }, { id: 'q4', tag: 'Outro' }];
  const mapped = withTagOverrides(cards, { q3: { tag: 'Novo', at: 't1' } });
  assert.equal(mapped[0].tag, 'Novo');
  assert.equal(mapped[1].tag, 'Outro');
  assert.equal(cards[0].tag, 'Antigo');
  assert.deepEqual(withTagOverrides(cards, {}), cards);
});

test('a lápide de tema apaga o registro antigo e respeita um registro mais novo', () => {
  const themes = {
    'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't1' },
    'area-b': { label: 'Área - B', level: 2, hits: 2, misses: 0, at: 't1' },
  };
  const deleted = [{ key: 'area-a', at: 't2' }];
  assert.deepEqual(Object.keys(applyThemeTombstones(themes, deleted)), ['area-b']);
  const recriado = { 'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't3' } };
  assert.deepEqual(Object.keys(applyThemeTombstones(recriado, deleted)), ['area-a']);
});

test('as lápides de tema guardam o carimbo mais novo e ignoram chave perigosa', () => {
  const deleted = normalizeThemeDeleted([
    { key: 'area-a', at: 't2' },
    { key: 'area-a', at: 't3' },
    { key: '__proto__', at: 't3' },
    { key: '', at: 't3' },
  ]);
  assert.deepEqual(deleted, [{ key: 'area-a', at: 't3' }]);
  const merged = mergeThemeDeleted([{ key: 'area-a', at: 't1' }], [{ key: 'area-a', at: 't2' }, { key: 'area-b', at: 't1' }]);
  assert.deepEqual(merged, [{ key: 'area-a', at: 't2' }, { key: 'area-b', at: 't1' }]);
});

test('as trocas de tag são mescladas pelo carimbo mais novo', () => {
  const a = { q3: { tag: 'Área - A', at: 't2' } };
  const b = { q3: { tag: 'Área - B', at: 't1' }, q4: { tag: 'Área - C', at: 't1' } };
  const merged = mergeTagOverrides(a, b);
  assert.equal(merged.q3.tag, 'Área - A');
  assert.equal(merged.q4.tag, 'Área - C');
  assert.deepEqual(merged, mergeTagOverrides(b, a));
  assert.deepEqual(normalizeTagOverrides({ q3: { tag: '  ' }, q4: { tag: ' Área - D ' } }), {
    q4: { tag: 'Área - D', at: '' },
  });
});

// ---------------- motivo do erro ----------------

test('o motivo do erro entra no tema sem custar um degrau', () => {
  const temas = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const depois = applyThemeResult(temas, { tag: 'Área - assunto', acertos: 0, erros: 0, causa: 'conceito', at: 't1' });
  assert.equal(depois['area-assunto'].level, 3);
  assert.equal(depois['area-assunto'].misses, 0);
  assert.equal(depois['area-assunto'].hits, 3);
  assert.equal(depois['area-assunto'].causas.conceito, 1);
});

test('o motivo inválido não conta como motivo', () => {
  const depois = applyThemeResult({}, { tag: 'Área - assunto', acertos: 0, erros: 0, causa: 'pressa', at: 't1' });
  assert.equal(depois['area-assunto'].level, 0);
  assert.equal(depois['area-assunto'].causas.conceito, 0);
});

test('erro com motivo soma o motivo e desce o nível', () => {
  const temas = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const depois = applyThemeResult(temas, { tag: 'Área - assunto', acertos: 0, erros: 1, causa: 'leitura', at: 't1' });
  assert.equal(depois['area-assunto'].level, 2);
  assert.equal(depois['area-assunto'].misses, 1);
  assert.equal(depois['area-assunto'].causas.leitura, 1);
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
  assert.equal(rows[0].causas.conceito, 2);
  assert.equal(rows[0].causas.conta, 1);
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
  assert.equal(resumo.leeches[0].id, 'q55');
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
  assert.equal(resumo.variacoesPendentes[0].paiNumero, 'Q3');
  assert.equal(resumo.variacoesPendentes[0].variacaoDe, 'q3');
});

// ---------------- mesclar temas ----------------

test('mesclar temas soma o placar e usa a média ponderada', () => {
  const themes = {
    'area-a': {
      label: 'Área - A', level: 5, hits: 2, misses: 0, at: 't1',
      causas: { conceito: 1, conta: 0, leitura: 0 },
    },
    'area-b': {
      label: 'Área - B', level: 0, hits: 0, misses: 8, at: 't0',
      causas: { conceito: 0, conta: 2, leitura: 0 },
    },
  };
  const cards = [
    { id: 'q3', tag: 'Área - A' },
    { id: 'q27', tag: 'Área - B' },
  ];
  const r = mergeThemeInto(themes, [], {}, cards, 'area-a', 'area-b', 't2');
  assert.equal(r.themes['area-a'], undefined);
  assert.equal(r.themes['area-b'].label, 'Área - B');
  assert.equal(r.themes['area-b'].level, 1);
  assert.equal(r.themes['area-b'].hits, 2);
  assert.equal(r.themes['area-b'].misses, 8);
  assert.equal(r.themes['area-b'].causas.conceito, 1);
  assert.equal(r.themes['area-b'].causas.conta, 2);
  assert.equal(r.themes['area-b'].at, 't2');
  assert.deepEqual(r.themeDeleted, [{ key: 'area-a', at: 't2' }]);
});

test('mesclar move a tag dos cartões da origem', () => {
  const themes = {
    'area-a': { label: 'Área - A', level: 2, hits: 2, misses: 0, at: 't0' },
    'area-b': { label: 'Área - B', level: 2, hits: 2, misses: 0, at: 't0' },
  };
  const cards = [
    { id: 'q3', tag: 'Área - A' },
    { id: 'q27', tag: 'Área - B' },
  ];
  const r = mergeThemeInto(themes, [], {}, cards, 'area-a', 'area-b', 't1');
  assert.equal(r.count, 1);
  assert.equal(r.tags.q3.tag, 'Área - B');
  assert.equal(r.tags.q27, undefined);
});

test('mesclar recusa o mesmo tema e destino inexistente', () => {
  const themes = { 'area-a': { label: 'Área - A', level: 1, hits: 1, misses: 0, at: 't0' } };
  assert.throws(() => mergeThemeInto(themes, [], {}, [], 'area-a', 'area-a', 't1'), /diferente/);
  assert.throws(() => mergeThemeInto(themes, [], {}, [], 'area-a', 'area-b', 't1'), /nao encontrado/);
});

test('sem respostas dos dois lados, o nível é o maior', () => {
  const themes = {
    'area-a': { label: 'Área - A', level: 3, hits: 0, misses: 0, at: 't0' },
    'area-b': { label: 'Área - B', level: 1, hits: 0, misses: 0, at: 't0' },
  };
  const r = mergeThemeInto(themes, [], {}, [], 'area-a', 'area-b', 't1');
  assert.equal(r.themes['area-b'].level, 3);
});

test('um lado sem respostas não puxa o nível do outro', () => {
  const themes = {
    'area-a': { label: 'Área - A', level: 5, hits: 3, misses: 0, at: 't0' },
    'area-b': { label: 'Área - B', level: 1, hits: 0, misses: 0, at: 't0' },
  };
  const r = mergeThemeInto(themes, [], {}, [], 'area-a', 'area-b', 't1');
  assert.equal(r.themes['area-b'].level, 5);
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
  assert.equal(cards.find((card) => card.id === 'q3').pergunta, 'pergunta editada');
  const todos = allCards(state, { includeHidden: true });
  assert.equal(todos.some((card) => card.id === 'q27'), true);
  assert.equal(todos.find((card) => card.id === 'q3').pergunta, 'pergunta editada');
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
  assert.deepEqual(rows[0].materias, ['Filosofia', 'História']);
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
