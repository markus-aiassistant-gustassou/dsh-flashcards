/** Monta o painel real de dist/client.js com React e primitivas falsos. */
import assert from 'node:assert';
import { todayISO } from '../../src/shared/logic.ts';
import { createFakeReact, type FakeComponent } from './fake-react.ts';
import { createFakePrimitives } from './fake-primitives.ts';
import { createMemoryStorage, getClientTestApi, loadClient, type PluginLike } from './client-bundle.ts';
import type { ClientTestApi } from './client-test-api.ts';

export interface RegisteredSlot {
  name?: string;
  id?: string;
  key?: string;
  locale?: string;
  label?: () => string;
  [key: string]: unknown;
}

export interface PanelMount {
  arvore: unknown;
  T: ClientTestApi;
  registros: Record<string, FakeComponent>;
  opcoes: Record<string, RegisteredSlot>;
  dicionarios: Record<string, Record<string, unknown>>;
  ctx: Record<string, unknown>;
  renderizar(componente: FakeComponent, props: Record<string, unknown>, vals?: Record<number, unknown>): unknown;
}

export const estadoVazio = {
  version: 2,
  progress: {},
  cards: [],
  deleted: [],
  themes: {},
  tags: {},
  themeDeleted: [],
  last: null,
};

export const HOJE = todayISO('America/Sao_Paulo');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function montarTudo(
  estado: unknown,
  valores: Record<number, unknown> = {},
  servicos: Record<string, unknown> = {},
  idioma = 'pt',
): PanelMount {
  const harness = createFakeReact();
  const primitives = createFakePrimitives(harness.React);
  const storage = createMemoryStorage({ 'dsh-flashcards:v2': JSON.stringify(estado) });
  const loaded = loadClient({
    storage,
    React: harness.React,
    primitives,
    windowExtras: { addEventListener() {}, removeEventListener() {} },
  });
  const plugin: PluginLike = loaded.plugin;
  const T = getClientTestApi(plugin);
  const dicionario = T.DICTIONARIES[idioma] ?? T.DICTIONARIES.pt ?? {};
  const dicionarioEn = T.DICTIONARIES.en ?? dicionario;
  const t = (chave: string, vars?: Record<string, unknown>): string => {
    const escolhido = dicionario[chave] !== undefined
      ? dicionario[chave]
      : (dicionarioEn[chave] ?? chave);
    return String(escolhido).replace(/\{(\w+)\}/g, (marca, nome: string) => (
      vars && Object.prototype.hasOwnProperty.call(vars, nome) ? String(vars[nome]) : marca
    ));
  };
  const registros: Record<string, FakeComponent> = {};
  const opcoes: Record<string, RegisteredSlot> = {};
  const dicionarios: Record<string, Record<string, unknown>> = {};
  const tempo = (valor: unknown): string => String(valor);
  const ctx: Record<string, unknown> = {
    slots: {
      inject(_name: string, fn: () => unknown) { fn(); },
      register(slot: unknown, component: unknown) {
        const opcoesSlot = isRecord(slot) ? slot as RegisteredSlot : {};
        const nome = typeof opcoesSlot.name === 'string' ? opcoesSlot.name : tempo(slot);
        if (typeof component === 'function') registros[nome] = component as FakeComponent;
        opcoes[nome] = opcoesSlot;
        return () => {};
      },
    },
    effect(fn: () => unknown) { fn(); return () => {}; },
    locale: {
      register(ns: string, dicts: Record<string, unknown>) {
        dicionarios[ns] = dicts;
        return () => {};
      },
      bind: () => t,
    },
    get: (nome: string) => (
      Object.prototype.hasOwnProperty.call(servicos, nome) ? servicos[nome] : null
    ),
  };
  plugin.apply(ctx);
  assert.equal(typeof registros.main, 'function', 'o painel deveria estar registrado no slot main');
  const renderizar = (
    componente: FakeComponent,
    props: Record<string, unknown>,
    vals: Record<number, unknown> = {},
  ): unknown => harness.render(() => componente(props), vals);
  const arvore = renderizar(registros.main as FakeComponent, { t }, valores);
  return { arvore, T, registros, opcoes, dicionarios, ctx, renderizar };
}

export function montar(
  estado: unknown,
  valores: Record<number, unknown> = {},
  servicos: Record<string, unknown> = {},
): unknown {
  return montarTudo(estado, valores, servicos).arvore;
}

/** Monta a seção que este bundle registra na página do plugin, no painel Plugins. */
export function montarConfig(
  estado: unknown = estadoVazio,
  valores: Record<number, unknown> = {},
): { arvore: unknown; opcoes: Record<string, RegisteredSlot>; T: ClientTestApi } {
  const { registros, opcoes, T, renderizar } = montarTudo(estado, {});
  assert.equal(typeof registros['plugins.bundle.config'], 'function',
    'o bundle deveria registrar a configuração em plugins.bundle.config');
  const arvore = renderizar(
    registros['plugins.bundle.config'] as FakeComponent,
    { view: 'page', t: T.defaultT },
    valores,
  );
  return { arvore, opcoes, T };
}
