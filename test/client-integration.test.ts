import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { getClientTestApi, loadClient } from './helpers/client-bundle.ts';
import { estadoVazio, montarTudo } from './helpers/render-panel.ts';
import type { FakeComponent } from './helpers/fake-react.ts';
import { texto } from './helpers/render-tree.ts';

test('versão do painel bate com a do pacote', () => {
  const T = getClientTestApi(loadClient().plugin);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version?: string };
  assert.equal(T.VERSION, pkg.version);
});

test('o plugin carrega, registra o módulo com os quatro idiomas e renderiza com o bundle real', () => {
  const { plugin, definition } = loadClient();
  assert.equal(definition.id, '@local/dsh-flashcards');
  assert.equal(typeof plugin.apply, 'function');
  assert.deepEqual(plugin.inject, ['slots', 'locale']);
  assert.equal(Object.prototype.propertyIsEnumerable.call(plugin, '__test'), false);
  const T = getClientTestApi(plugin);
  assert.deepEqual([...T.LOCALE_IDS].sort(), ['en', 'es', 'pt', 'zh']);
  assert.deepEqual(Object.keys(T.DICTIONARIES).sort(), ['en', 'es', 'pt', 'zh']);

  const registrados: string[] = [];
  const ctx = {
    slots: {
      inject(_name: string, fn: () => unknown) { fn(); },
      register(options: { name?: string }, _component: unknown) {
        if (options.name) registrados.push(options.name);
        return () => {};
      },
    },
    effect(fn: () => unknown) { fn(); return () => {}; },
    locale: {
      register() { return () => {}; },
      bind: () => T.defaultT,
    },
    get: () => null,
  };
  plugin.apply(ctx);
  assert.deepEqual(registrados.sort(), ['main', 'plugins.bundle.config', 'sidebar.panellist']);

  const { arvore } = montarTudo(estadoVazio);
  const conteudo = texto(arvore);
  assert.match(conteudo, /Revisões por dia/);
  assert.match(conteudo, /Matemática · Q3/);
});

test('o componente registrado no slot main renderiza o painel pelo container', () => {
  const { registros, renderizar, t } = montarTudo(estadoVazio);
  const main = registros.main as FakeComponent | undefined;
  assert.ok(main, 'o slot main deveria ter um componente');
  const arvore = renderizar(main, { t });
  assert.match(texto(arvore), /Revisões por dia/);
});
