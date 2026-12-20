import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar } from './helpers/render-panel.ts';
import {
  acharBotao,
  acharPorProp,
  acharTipo,
  acharTodos,
  isElement,
  texto,
} from './helpers/render-tree.ts';

function montarComQuadro() {
  return montar(estadoVazio, { quadro: { aberto: true } });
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

const CUSTOM_ABERTO = {
  simulado: {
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
  },
  aberto: true,
  carregando: false,
  tentativa: { indice: 0, selecionada: null, fase: 'respondendo', respostas: [] },
  iniciandoChat: false,
};

function faixasDoEnunciado(arvore: unknown) {
  return acharTodos(arvore, (no) => isElement(no) && no.props['data-enunciado-fixo'] !== undefined);
}

function estadoComImagem() {
  return {
    ...estadoVazio,
    edits: {
      q3: {
        pergunta: 'Enunciado único da questão com imagem.',
        resposta: '30',
        dica: '',
        dica2: '',
        imagem: {
          id: 'a'.repeat(64),
          alt: 'figura da questão',
          mediaType: 'image/png',
          width: 800,
          height: 600,
        },
        at: 't1',
      },
    },
  };
}

test('com o quadro aberto, o enunciado fica numa faixa única grudada no topo', () => {
  const arvore = montarComQuadro();
  const faixas = faixasDoEnunciado(arvore);
  assert.equal(faixas.length, 1, 'deveria existir uma única faixa de enunciado');
  const estilo = faixas[0]?.props.style as Record<string, unknown>;
  assert.equal(estilo.position, 'sticky');
  assert.equal(estilo.top, 0);
});

test('com o quadro fechado ou minimizado, não há faixa e o enunciado fica no cartão', () => {
  const fechado = montar(estadoVazio);
  assert.equal(faixasDoEnunciado(fechado).length, 0);
  assert.match(texto(fechado), /Escreva no papel/);

  const minimizado = montar(estadoVazio, { quadro: { aberto: true, minimizado: true } });
  assert.equal(faixasDoEnunciado(minimizado).length, 0);
});

test('desligar o enunciado fixo mantém a faixa no lugar, mas sem grudar', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true, enunciadoFixo: false } });
  const faixas = faixasDoEnunciado(arvore);
  assert.equal(faixas.length, 1);
  const estilo = faixas[0]?.props.style as Record<string, unknown>;
  assert.equal(estilo.position, undefined, 'desligado, a faixa não gruda');
  assert.ok(acharBotao(arvore, 'Limitar altura'), 'falta o botão de limitar a altura');
});

test('o modo de altura máxima limita a faixa com rolagem própria e botão para mostrar inteiro', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true, enunciadoAlturaMaxima: true } });
  const rolagem = acharPorProp(arvore, 'data-enunciado-fixo-rolagem', '');
  assert.ok(rolagem, 'falta a área de rolagem da faixa');
  const estilo = rolagem.props.style as Record<string, unknown>;
  assert.equal(estilo.maxHeight, '40vh');
  assert.equal(estilo.overflowY, 'auto');
  assert.equal(rolagem.props.tabIndex, 0);
  assert.equal(rolagem.props['aria-label'], 'Enunciado da questão, com altura limitada');
  assert.ok(acharBotao(arvore, 'Mostrar inteiro'), 'falta o botão de mostrar inteiro');
});

test('a imagem da questão vai para a faixa fixa, uma única vez', () => {
  const arvore = montar(estadoComImagem(), { quadro: { aberto: true } });
  const conteudo = texto(arvore);
  assert.equal(conteudo.split('Enunciado único da questão com imagem.').length - 1, 1, 'o enunciado não deveria duplicar');
  const faixas = faixasDoEnunciado(arvore);
  assert.equal(faixas.length, 1);
  assert.ok(acharTipo(faixas[0], 'img'), 'a imagem deveria estar dentro da faixa');
  assert.equal(acharTodos(arvore, (no) => isElement(no) && no.type === 'img').length, 1, 'a imagem não deveria duplicar');
});

test('o botão de altura fica antes do enunciado na faixa, alcançável mesmo com enunciado longo', () => {
  const arvore = montar(estadoComImagem(), { quadro: { aberto: true } });
  const faixas = faixasDoEnunciado(arvore);
  assert.equal(faixas.length, 1);
  const conteudo = texto(faixas[0]);
  const botao = conteudo.indexOf('Limitar altura');
  const enunciado = conteudo.indexOf('Enunciado único da questão com imagem.');
  assert.ok(botao >= 0, 'falta o botão de altura na faixa');
  assert.ok(enunciado > botao, 'o botão de altura deveria vir antes do enunciado na faixa');
});

test('no mini simulado e no simulado do chat expandidos, o enunciado também vai para a faixa', () => {
  const mini = montar(estadoVazio, {
    sim: { simulado: SIM_ATIVO },
    quadro: { aberto: true, minimizado: false },
  });
  assert.equal(faixasDoEnunciado(mini).length, 1, 'falta a faixa no mini simulado');
  assert.equal((faixasDoEnunciado(mini)[0]?.props.style as Record<string, unknown>).position, 'sticky');

  const custom = montar(estadoVazio, {
    custom: CUSTOM_ABERTO,
    quadro: { aberto: true, minimizado: false },
  });
  assert.equal(faixasDoEnunciado(custom).length, 1, 'falta a faixa no simulado do chat');
  assert.equal(
    texto(custom).split('Quanto é 20% de 150?').length - 1,
    1,
    'o enunciado do simulado do chat não deveria duplicar',
  );
});
