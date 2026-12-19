import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar } from './helpers/render-panel.ts';
import { acharBotao, acharPorProp, texto } from './helpers/render-tree.ts';
import { SIMULADO_A } from './helpers/simulado-hook.ts';

const MINI = {
  itens: ['q3', 'q27'],
  indice: 1,
  fase: 'pergunta',
  restante: 75,
  duracao: 150,
  esgotado: false,
  respostas: [],
  semente: 1,
  filtros: { materia: '', area: '', status: 'todos', tema: '' },
  livre: false,
};

const TENTATIVA = {
  indice: 0,
  selecionada: 2,
  fase: 'corrigida',
  respostas: [{ escolhida: 2, correta: true }],
};

test('mini minimizado mostra só a barrinha, com o tempo parado e Restaurar', () => {
  const arvore = montar(estadoVazio, { sim: { simulado: MINI, minimizado: true } });
  const barra = acharPorProp(arvore, 'data-simulado-minimizado', '');
  assert.ok(barra, 'falta a barrinha do mini minimizado');
  assert.ok(acharBotao(barra, 'Restaurar simulado'), 'falta Restaurar na barrinha');
  assert.equal(acharBotao(arvore, 'Mostrar resposta'), null, 'a questão não pode aparecer minimizado');
  assert.match(texto(barra), /1:15/);
  assert.match(texto(barra), /2 de 2/);
});

test('mini aberto mostra o botão Minimizar ao lado da questão', () => {
  const arvore = montar(estadoVazio, { sim: { simulado: MINI, minimizado: false } });
  assert.ok(acharBotao(arvore, 'Mostrar resposta'), 'a questão deveria estar visível');
  assert.ok(acharBotao(arvore, 'Minimizar'), 'falta o botão Minimizar');
  assert.equal(acharPorProp(arvore, 'data-simulado-minimizado', ''), null);
});

test('personalizado minimizado mostra só a barrinha, com Restaurar', () => {
  const arvore = montar(estadoVazio, {
    custom: { simulado: SIMULADO_A, tentativa: TENTATIVA, aberto: true, minimizado: true },
  });
  const barra = acharPorProp(arvore, 'data-custom-simulado-minimizado', '');
  assert.ok(barra, 'falta a barrinha do personalizado minimizado');
  assert.match(texto(barra), /Simulado A/);
  assert.ok(acharBotao(barra, 'Restaurar simulado'), 'falta Restaurar na barrinha');
  assert.equal(acharBotao(arvore, 'Confirmar resposta'), null, 'as alternativas não podem aparecer minimizado');
});

test('personalizado aberto mostra o botão Minimizar', () => {
  const arvore = montar(estadoVazio, {
    custom: { simulado: SIMULADO_A, tentativa: TENTATIVA, aberto: true, minimizado: false },
  });
  assert.ok(acharBotao(arvore, 'Minimizar'), 'falta o botão Minimizar no personalizado');
  assert.equal(acharPorProp(arvore, 'data-custom-simulado-minimizado', ''), null);
});
