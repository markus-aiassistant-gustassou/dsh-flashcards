import { test } from 'node:test';
import assert from 'node:assert';
import {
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
} from '../src/shared/themes.ts';

// ---------------- mesclagem ----------------

test('a mesclagem escolhe o registro mais novo e é simétrica', () => {
  const left = { 'area-assunto': { label: 'Área - assunto', level: 5, hits: 5, misses: 0, at: '2026-12-09T10:00:00.000Z' } };
  const right = { 'area-assunto': { label: 'Área - assunto', level: 4, hits: 5, misses: 1, at: '2026-12-09T11:00:00.000Z' } };
  const direto = mergeThemes(left, right);
  const inverso = mergeThemes(right, left);
  assert.deepEqual(direto, inverso);
  assert.equal(direto['area-assunto']?.level, 4);
  assert.equal(direto['area-assunto']?.misses, 1);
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
  assert.equal(merged['area-assunto']?.level, 5);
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
  assert.equal(r.themes['optica-espelho-plano']?.level, 4);
  assert.equal(r.themes['optica-espelho-plano']?.hits, 5);
  assert.equal(r.themes['optica-espelho-plano']?.label, 'Óptica - espelho plano');
  assert.equal(r.themes['optica-espelho-plano']?.at, 't1');
  assert.deepEqual(r.themeDeleted, [{ key: 'optica-geometrica-espelho-plano', at: 't1' }]);
  assert.deepEqual(Object.keys(r.tags).sort(), ['c1', 'q55']);
  assert.equal(r.tags.q55?.tag, 'Óptica - espelho plano');
  assert.equal(r.count, 2);
});

test('renomear só a grafia não cria lápide nem chave nova', () => {
  const themes = { 'area-assunto': { label: 'Area assunto', level: 3, hits: 3, misses: 0, at: 't0' } };
  const r = renameTheme(themes, [], {}, [], 'area-assunto', 'Área - assunto', 't1');
  assert.deepEqual(Object.keys(r.themes), ['area-assunto']);
  assert.equal(r.themes['area-assunto']?.label, 'Área - assunto');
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
  const mapped = withTagOverrides(cards, { q3: { tag: 'Novo', at: 't1' } }) as Array<Record<string, unknown>>;
  assert.equal(mapped[0]?.tag, 'Novo');
  assert.equal(mapped[1]?.tag, 'Outro');
  assert.equal(cards[0]?.tag, 'Antigo');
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
  assert.equal(merged.q3?.tag, 'Área - A');
  assert.equal(merged.q4?.tag, 'Área - C');
  assert.deepEqual(merged, mergeTagOverrides(b, a));
  assert.deepEqual(normalizeTagOverrides({ q3: { tag: '  ' }, q4: { tag: ' Área - D ' } }), {
    q4: { tag: 'Área - D', at: '' },
  });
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
  assert.equal(r.themes['area-b']?.label, 'Área - B');
  assert.equal(r.themes['area-b']?.level, 1);
  assert.equal(r.themes['area-b']?.hits, 2);
  assert.equal(r.themes['area-b']?.misses, 8);
  assert.equal(r.themes['area-b']?.causas.conceito, 1);
  assert.equal(r.themes['area-b']?.causas.conta, 2);
  assert.equal(r.themes['area-b']?.at, 't2');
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
  assert.equal(r.tags.q3?.tag, 'Área - B');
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
  assert.equal(r.themes['area-b']?.level, 3);
});

test('um lado sem respostas não puxa o nível do outro', () => {
  const themes = {
    'area-a': { label: 'Área - A', level: 5, hits: 3, misses: 0, at: 't0' },
    'area-b': { label: 'Área - B', level: 1, hits: 0, misses: 0, at: 't0' },
  };
  const r = mergeThemeInto(themes, [], {}, [], 'area-a', 'area-b', 't1');
  assert.equal(r.themes['area-b']?.level, 5);
});
