import { test } from 'node:test';
import assert from 'node:assert';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import type { PanelDerivedInput } from '../src/client/hooks/usePanelDerived.ts';

const T = getClientTestApi(loadClient().plugin);

function entrada(extra: Partial<PanelDerivedInput> = {}): PanelDerivedInput {
  const state = T.migrateState({
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
  });
  return {
    state,
    today: '2026-12-18',
    dailyLimit: 8,
    extraToday: 0,
    focoFuturo: '',
    statusFiltro: 'todos',
    materiaFiltro: '',
    busca: '',
    faixaDias: 30,
    ...extra,
  };
}

test('derivePanel filtra temas pela busca sem mudar a fila do dia', () => {
  const todos = T.derivePanel(entrada());
  const procurado = T.derivePanel(entrada({ busca: 'espelho' }));
  assert.deepEqual(procurado.due.map((card) => card.id), todos.due.map((card) => card.id));
  assert.equal(procurado.buscaChave, 'espelho');
  assert.equal(procurado.filtrosAtivos, true);
  assert.equal(procurado.temasFiltrados.length <= todos.temasFiltrados.length, true);
  assert.equal(
    procurado.temasFiltrados.every((row) => row.label.toLowerCase().includes('espelho')),
    true,
  );
});

test('derivePanel respeita filtros, teto extra e janela de constância', () => {
  const base = entrada({ statusFiltro: 'atencao', materiaFiltro: 'História', extraToday: 2 });
  const resultado = T.derivePanel(base);
  assert.equal(resultado.limiteHoje, 10);
  assert.equal(resultado.temasFiltrados.length <= resultado.temas.length, true);
  assert.equal(
    resultado.temasFiltrados.every((row) => (row.materias || []).includes('História')),
    true,
  );
  const trinta = T.derivePanel(entrada({ faixaDias: 30 }));
  const sessenta = T.derivePanel(entrada({ faixaDias: 60 }));
  assert.equal(trinta.faixaConstancia.janela, 30);
  assert.equal(sessenta.faixaConstancia.janela, 60);
});
