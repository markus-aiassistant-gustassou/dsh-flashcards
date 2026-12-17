import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { loadClient, getClientTestApi, type PluginLike } from './helpers/client-bundle.ts';
import { readClientSourceCorpus } from './helpers/client-sources.ts';

const IDIOMAS = ['en', 'pt', 'es', 'zh'] as const;

function carregarPlugin(): PluginLike {
  return loadClient().plugin;
}

const plugin = carregarPlugin();
const T = getClientTestApi(plugin);

function lerDicionario(idioma: string): Record<string, string> {
  const bruto = JSON.parse(readFileSync(new URL('../src/client/locales/' + idioma + '.json', import.meta.url), 'utf8')) as unknown;
  assert.ok(typeof bruto === 'object' && bruto !== null && !Array.isArray(bruto), idioma + ' deveria ser um objeto');
  const dicionario: Record<string, string> = {};
  for (const [chave, valor] of Object.entries(bruto as Record<string, unknown>)) {
    assert.equal(typeof valor, 'string', idioma + '.' + chave + ' deveria ser texto');
    dicionario[chave] = String(valor);
  }
  return dicionario;
}

test('os quatro dicionários têm as mesmas chaves e os mesmos marcadores', () => {
  const dicionarios: Record<string, Record<string, string>> = {};
  for (const idioma of IDIOMAS) dicionarios[idioma] = lerDicionario(idioma);
  assert.deepEqual(Object.keys(T.DICTIONARIES).sort(), [...IDIOMAS].sort());
  const chavesEn = Object.keys(dicionarios.en ?? {}).sort();
  const marcadores = (texto: string): string[] => [...texto.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
  for (const idioma of IDIOMAS) {
    const dicionario = dicionarios[idioma] ?? {};
    assert.deepEqual(Object.keys(dicionario).sort(), chavesEn, 'chaves divergentes em ' + idioma);
    for (const chave of chavesEn) {
      const texto = dicionario[chave] ?? '';
      assert.equal(typeof texto, 'string', idioma + '.' + chave + ' deveria ser texto');
      assert.ok(texto.length > 0, idioma + '.' + chave + ' está vazio');
      assert.deepEqual(marcadores(texto), marcadores(dicionarios.en?.[chave] ?? ''),
        'marcadores divergentes em ' + idioma + '.' + chave);
    }
    assert.deepEqual(T.DICTIONARIES[idioma], dicionario, 'o bundle deveria preservar ' + idioma);
  }
});

test('os metadados localizáveis cobrem en, pt, es e zh', () => {
  const formatos = IDIOMAS.map((idioma) => {
    const dados = JSON.parse(readFileSync(new URL('../locale/' + idioma + '.json', import.meta.url), 'utf8')) as {
      meta?: Record<string, unknown>;
    };
    assert.equal(typeof dados.meta?.title, 'string', idioma + ' sem meta.title');
    assert.equal(typeof dados.meta?.description, 'string', idioma + ' sem meta.description');
    assert.ok(String(dados.meta?.title).trim().length > 0, idioma + ' com título vazio');
    assert.ok(String(dados.meta?.description).trim().length > 0, idioma + ' com descrição vazia');
    return Object.keys(dados.meta ?? {}).sort();
  });
  for (const chaves of formatos) assert.deepEqual(chaves, formatos[0]);
});

test('todo t(\'chave\') literal existe nos quatro dicionários', () => {
  const corpus = readClientSourceCorpus();
  const chaves = new Set(Object.keys(T.DICTIONARIES.en ?? {}));
  const usadas = [...corpus.matchAll(/\bt\(\s*['"]([A-Za-z0-9_]+)['"]/g)].map((m) => m[1] ?? '');
  assert.ok(usadas.length > 100, 'esperava encontrar chamadas de tradução');
  for (const chave of usadas) {
    assert.ok(chaves.has(chave), 'chave de tradução ausente: ' + chave);
  }
});

test('o registro no locale usa o namespace e os quatro ids exatos', () => {
  const registrados: Record<string, Record<string, unknown>> = {};
  let efeitos = 0;
  const ctx = {
    slots: { inject() {}, register() { return () => {}; } },
    effect(fn: () => unknown) { efeitos += 1; fn(); return () => {}; },
    locale: {
      register(ns: string, dicionarios: Record<string, unknown>) {
        registrados[ns] = dicionarios;
        return () => {};
      },
      bind: () => T.defaultT,
    },
    get: () => null,
  };
  plugin.apply(ctx);
  assert.equal(efeitos, 1);
  const registradosNoNamespace = registrados[T.NS];
  assert.ok(registradosNoNamespace, 'os dicionários deveriam ser registrados no namespace do plugin');
  assert.deepEqual(Object.keys(registradosNoNamespace).sort(), [...IDIOMAS].sort());
  for (const idioma of IDIOMAS) {
    assert.equal(registradosNoNamespace[idioma], T.DICTIONARIES[idioma]);
  }
});

test('não há select nativo, checkbox de booleano nem confirm do navegador no cliente', () => {
  const source = readClientSourceCorpus(['.ts']);
  assert.equal(/\bh\('select'/.test(source), false, 'select nativo encontrado');
  assert.equal(/<select\b/i.test(source), false, 'tag select encontrada');
  assert.equal(/type:\s*'checkbox'/.test(source), false, 'checkbox encontrado no cliente');
  assert.equal(/window\.confirm\s*\(/.test(source), false, 'confirm do navegador encontrado');
  assert.equal(/\bh\('button'/.test(source), false, 'botão nativo fora dos átomos/asset encontrado');
  assert.ok(source.includes("'@deepseek-ai/dsh-client-ui-primitives/client'"));
  assert.ok(source.includes('SearchableSelect'));
  assert.ok(source.includes('SearchableMultiSelect'));
  assert.ok(source.includes('data-searchable-select'));
  assert.ok(source.includes('data-searchable-multi-select'));
  assert.ok(source.includes('data-plugin-settings-shortcut'));
  assert.ok(source.includes('openPluginSettings(appCtx, PACKAGE_NAME)'));
  assert.ok(source.includes('SegmentedTabs'));
  assert.ok(source.includes('focus-visible'));
});

test('o seletor pesquisável local filtra sem acento e sem caixa', () => {
  const opcoes = [
    { value: 'a', label: 'Área - Funções oxigenadas' },
    { value: 'b', label: 'Óptica geométrica - espelho plano' },
    { value: 'c', label: 'Citologia - vírus' },
  ];
  assert.deepEqual(T.filterOptions(opcoes, 'funcoes').map((o) => o.value), ['a']);
  assert.deepEqual(T.filterOptions(opcoes, 'ESPELHO').map((o) => o.value), ['b']);
  assert.deepEqual(T.filterOptions(opcoes, '').map((o) => o.value), ['a', 'b', 'c']);
  assert.deepEqual(T.filterOptions(opcoes, 'zzz'), []);
});

test('o helper de configurações devolve false sem navigation e não estoura', () => {
  assert.equal(T.openPluginSettings(null, '@local/dsh-flashcards'), false);
  assert.equal(T.openPluginSettings({ get: () => null }, '@local/dsh-flashcards'), false);
  assert.equal(T.openPluginSettings({ get: () => ({ openBundle() { throw new Error('x'); } }) }, '@local/dsh-flashcards'), false);
  assert.equal(T.openPluginSettings({ get: () => ({ openBundle: () => false }) }, '@local/dsh-flashcards'), false);
});

test('os componentes locais de seleção pesquisável são exportados para teste', () => {
  assert.equal(typeof T.SearchableSelect, 'function');
  assert.equal(typeof T.SearchableMultiSelect, 'function');
});
