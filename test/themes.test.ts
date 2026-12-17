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
} from '../src/shared/themes.ts';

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
  assert.equal(themes['quimica-organica-ligacoes-covalentes']?.level, 2);
});

// ---------------- ajuste de nível ----------------

test('tema novo nasce no nível 0, mesmo sem acerto nem erro', () => {
  const themes = applyThemeResult({}, { tag: 'Óptica geométrica - espelho plano', acertos: 0, erros: 0, at: 't1' });
  const rec = themes['optica-geometrica-espelho-plano'];
  assert.ok(rec);
  assert.equal(rec.level, 0);
  assert.equal(rec.hits, 0);
  assert.equal(rec.misses, 0);
  assert.equal(rec.label, 'Óptica geométrica - espelho plano');
});

test('acerto sobe um nível e conta o acerto', () => {
  let themes = applyThemeResult({}, { tag: 'Área - assunto', acertos: 0, erros: 0, at: 't0' });
  themes = applyThemeResult(themes, { tag: 'Área - assunto', acertos: 1, erros: 0, at: 't1' });
  const rec = themes['area-assunto'];
  assert.ok(rec);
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
    assert.equal(depois['area-assunto']?.level, caso.esperado, 'nível ' + caso.level);
    assert.equal(depois['area-assunto']?.misses, 1);
    assert.equal(depois['area-assunto']?.hits, 10);
  }
});

test('dois erros derrubam de 5 para 3', () => {
  const antes = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: 't1' } };
  const depois = applyThemeResult(antes, { tag: 'Área - assunto', acertos: 0, erros: 2, at: 't2' });
  assert.equal(depois['area-assunto']?.level, 3);
  assert.equal(depois['area-assunto']?.misses, 2);
});

test('o nível não passa de 5 nem desce abaixo de 0, mas os contadores seguem', () => {
  const noTopo = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 20, misses: 1, at: 't1' } };
  const subiu = applyThemeResult(noTopo, { tag: 'Área - assunto', acertos: 1, erros: 0, at: 't2' });
  assert.equal(subiu['area-assunto']?.level, 5);
  assert.equal(subiu['area-assunto']?.hits, 21);

  const noChao = { 'area-assunto': { label: 'Área - assunto', level: 0, hits: 0, misses: 3, at: 't1' } };
  const desceu = applyThemeResult(noChao, { tag: 'Área - assunto', acertos: 0, erros: 1, at: 't2' });
  assert.equal(desceu['area-assunto']?.level, 0);
  assert.equal(desceu['area-assunto']?.misses, 4);
});

test('lote misto aplica o saldo e conta os dois lados', () => {
  const depois = applyThemeResult({}, { tag: 'Área - assunto', acertos: 3, erros: 1, at: 't1' });
  assert.equal(depois['area-assunto']?.level, 2);
  assert.equal(depois['area-assunto']?.hits, 3);
  assert.equal(depois['area-assunto']?.misses, 1);
});

test('carimbo antigo não volta no tempo', () => {
  const antes = { 'area-assunto': { label: 'Área - assunto', level: 2, hits: 2, misses: 0, at: 't2' } };
  const depois = applyThemeResult(antes, { tag: 'Área - assunto', acertos: 1, erros: 0, at: 't1' });
  assert.equal(depois['area-assunto']?.at, 't2');
});

test('tag vazia cai no tema de segurança', () => {
  const themes = applyThemeResult({}, { tag: '   ', acertos: 1, erros: 0, at: 't1' });
  assert.deepEqual(Object.keys(themes), ['geral-sem-tema']);
  assert.equal(themes['geral-sem-tema']?.label, 'Geral - sem tema');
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
  assert.ok(quimica);
  assert.equal(quimica.level, 2);
  assert.equal(quimica.hits, 4);
  assert.equal(quimica.misses, 2);
  assert.equal(quimica.label, 'Química orgânica - funções oxigenadas');
  assert.equal(quimica.at, 't2');

  const optica = themes['optica-geometrica-espelho-plano'];
  assert.ok(optica);
  assert.equal(optica.level, 4);
  assert.equal(optica.hits, 5);
  assert.equal(optica.misses, 1);
});

test('cartão sem tag ainda semeia um tema pela matéria e pelo tema', () => {
  const themes = seedThemes([{ id: 'a', materia: 'Matemática', tema: 'Porcentagem' }], {});
  assert.equal(themeKey('Matemática - Porcentagem') in themes, true);
});

// ---------------- motivo do erro ----------------

test('o motivo do erro entra no tema sem custar um degrau', () => {
  const temas = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const depois = applyThemeResult(temas, { tag: 'Área - assunto', acertos: 0, erros: 0, causa: 'conceito', at: 't1' });
  assert.equal(depois['area-assunto']?.level, 3);
  assert.equal(depois['area-assunto']?.misses, 0);
  assert.equal(depois['area-assunto']?.hits, 3);
  assert.equal(depois['area-assunto']?.causas.conceito, 1);
});

test('o motivo inválido não conta como motivo', () => {
  const depois = applyThemeResult({}, { tag: 'Área - assunto', acertos: 0, erros: 0, causa: 'pressa', at: 't1' });
  assert.equal(depois['area-assunto']?.level, 0);
  assert.equal(depois['area-assunto']?.causas.conceito, 0);
});

test('erro com motivo soma o motivo e desce o nível', () => {
  const temas = { 'area-assunto': { label: 'Área - assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const depois = applyThemeResult(temas, { tag: 'Área - assunto', acertos: 0, erros: 1, causa: 'leitura', at: 't1' });
  assert.equal(depois['area-assunto']?.level, 2);
  assert.equal(depois['area-assunto']?.misses, 1);
  assert.equal(depois['area-assunto']?.causas.leitura, 1);
});
