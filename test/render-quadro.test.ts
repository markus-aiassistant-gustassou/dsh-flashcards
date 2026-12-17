import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import { estadoVazio, HOJE, montar, montarTudo } from './helpers/render-panel.ts';
import {
  acharBotao,
  acharPorProp,
  acharTipo,
  texto,
} from './helpers/render-tree.ts';

// O quadro aberto é o 55º useState do painel (índice 54), depois do simulado do chat.
function montarComQuadro(estado: unknown = estadoVazio, aberto = true) {
  return montar(estado, { 54: aberto });
}

const SIM_ATIVO = {
  itens: ['q3', 'q27'],
  indice: 0,
  fase: 'pergunta',
  restante: 150,
  duracao: 150,
  esgotado: false,
  respostas: [],
  semente: 1,
};

const SIMULADO_CUSTOM = {
  version: 1,
  id: 'sim-teste',
  titulo: 'Simulado de teste',
  criadoEm: '2026-12-17T15:00:00.000Z',
  questoes: [
    {
      enunciado: 'Quanto é 20% de 150?',
      alternativas: ['Vinte', 'Vinte e cinco', 'Trinta'],
      correta: 2,
      explicacao: 'Vinte por cento de 150 é 30.',
    },
  ],
};

const CUSTOM_ABERTO = {
  simulado: SIMULADO_CUSTOM,
  aberto: true,
  carregando: false,
  tentativa: { indice: 0, selecionada: null, fase: 'respondendo', respostas: [] },
  iniciandoChat: false,
};

test('fechado por padrão, o cartão do dia oferece abrir o quadro e não mostra o quadro', () => {
  const arvore = montar(estadoVazio);
  assert.ok(acharBotao(arvore, 'Abrir quadro'), 'falta o botão de abrir o quadro');
  assert.equal(acharPorProp(arvore, 'data-quadro', ''), null);
  assert.doesNotMatch(texto(arvore), /Quadro de anotações/);
});

test('depois de revelar, o cartão do dia continua com o botão do quadro', () => {
  const arvore = montar(estadoVazio, { 1: true });
  assert.ok(acharBotao(arvore, 'Abrir quadro'), 'o botão do quadro sumiu depois de revelar');
});

test('com o quadro aberto, os controles aparecem e o botão vira fechar quadro', () => {
  const arvore = montarComQuadro();
  const conteudo = texto(arvore);
  assert.match(conteudo, /Quadro de anotações/);
  assert.match(conteudo, /Escreva com o dedo/);
  assert.ok(acharBotao(arvore, 'Fechar quadro'));
  assert.equal(acharBotao(arvore, 'Abrir quadro'), null);
  assert.ok(acharBotao(arvore, 'Desfazer'));
  assert.ok(acharBotao(arvore, 'Limpar quadro'));
  assert.ok(acharBotao(arvore, 'Fechar'));
});

test('o canvas aceita toque sem rolar a página e tem rótulo acessível', () => {
  const arvore = montarComQuadro();
  const canvas = acharTipo(arvore, 'canvas');
  assert.ok(canvas, 'falta o canvas do quadro');
  assert.equal(canvas.props['aria-label'], 'Área do quadro para escrever com o dedo');
  const estilo = canvas.props.style as Record<string, unknown>;
  assert.equal(estilo.touchAction, 'none');
  assert.equal(typeof canvas.props.onPointerDown, 'function');
  assert.equal(typeof canvas.props.onPointerMove, 'function');
  assert.equal(typeof canvas.props.onPointerUp, 'function');
  assert.equal(typeof canvas.props.onPointerCancel, 'function');
});

test('o quadro aparece depois da questão ativa e antes das seções seguintes', () => {
  const estado = {
    ...estadoVazio,
    progress: { q27: { stage: 1, nextDue: addDays(HOJE, 5), hits: 1, misses: 0 } },
  };
  const conteudo = texto(montarComQuadro(estado));
  const pergunta = conteudo.indexOf('Mostrar resposta');
  const quadro = conteudo.indexOf('Quadro de anotações');
  const futuras = conteudo.indexOf('Perguntas futuras');
  assert.ok(pergunta >= 0, 'faltou o cartão da pergunta');
  assert.ok(quadro > pergunta, 'o quadro deveria ficar abaixo da questão');
  assert.ok(futuras > quadro, 'o quadro deveria ficar antes das perguntas futuras');
});

test('o mini-simulado e o simulado do chat oferecem o quadro', () => {
  const mini = montar(estadoVazio, { 31: SIM_ATIVO });
  assert.ok(acharBotao(mini, 'Abrir quadro'), 'falta o botão no mini-simulado');
  const miniAberto = texto(montar(estadoVazio, { 31: SIM_ATIVO, 54: true }));
  assert.match(miniAberto, /Quadro de anotações/);

  const custom = montar(estadoVazio, { 53: CUSTOM_ABERTO });
  assert.ok(acharBotao(custom, 'Abrir quadro'), 'falta o botão no simulado do chat');
  const customAberto = texto(montar(estadoVazio, { 53: CUSTOM_ABERTO, 54: true }));
  assert.match(customAberto, /Quadro de anotações/);
});

test('o quadro segue o idioma do host', () => {
  const fechado = texto(montarTudo(estadoVazio, { 54: false }, {}, 'en').arvore);
  assert.match(fechado, /Open board/);
  const aberto = texto(montarTudo(estadoVazio, { 54: true }, {}, 'en').arvore);
  assert.match(aberto, /Notes board/);
  assert.match(aberto, /Write with your finger/);
});
