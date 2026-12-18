/** Monta o painel real de dist/client.js com React e primitivas falsos. */
import assert from 'node:assert';
import { todayISO } from '../../src/shared/logic.ts';
import type { RevisaoPanelModel } from '../../src/client/hooks/useRevisaoPanel.ts';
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

/** Sobreposições por seção do modelo, nunca por posição de useState. */
export type AjustesDeTela = {
  [K in keyof RevisaoPanelModel]?: Record<string, unknown>;
};

export interface PanelMount {
  arvore: unknown;
  T: ClientTestApi;
  t: (chave: string, vars?: Record<string, unknown>) => string;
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

function aplicarAjustes(
  model: RevisaoPanelModel,
  ajustes: AjustesDeTela,
  T: ClientTestApi,
): RevisaoPanelModel {
  const misto: Record<string, unknown> = { ...model };
  for (const [secao, cambio] of Object.entries(ajustes)) {
    if (!isRecord(cambio)) continue;
    const atual = misto[secao];
    misto[secao] = isRecord(atual) ? { ...atual, ...cambio } : cambio;
  }
  const base = misto.base as RevisaoPanelModel['base'];
  const host = misto.host as RevisaoPanelModel['host'];
  const ui = misto.ui as RevisaoPanelModel['ui'];
  const display = misto.display as RevisaoPanelModel['display'];
  const sim = misto.sim as RevisaoPanelModel['sim'];
  const questions = misto.questions as RevisaoPanelModel['questions'];
  misto.derived = T.derivePanel({
    state: base.state,
    today: display.today,
    dailyLimit: host.dailyLimit,
    extraToday: host.extraToday,
    focoFuturo: questions.focoFuturo,
    statusFiltro: ui.statusFiltro,
    materiaFiltro: ui.materiaFiltro,
    busca: ui.busca,
    faixaDias: sim.faixaDias,
  });
  return misto as unknown as RevisaoPanelModel;
}

export function montarTudo(
  estado: unknown,
  ajustes: AjustesDeTela = {},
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
  const arvore = harness.render(() => {
    const model = T.useRevisaoPanel({ ctx, t });
    return T.RevisaoPanelView({ model: aplicarAjustes(model, ajustes, T), t });
  });
  return { arvore, T, t, registros, opcoes, dicionarios, ctx, renderizar };
}

export function montar(
  estado: unknown,
  ajustes: AjustesDeTela = {},
  servicos: Record<string, unknown> = {},
): unknown {
  return montarTudo(estado, ajustes, servicos).arvore;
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
