import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar } from './helpers/render-panel.ts';
import { acharBotao, acharPorProp, acharTipo, texto } from './helpers/render-tree.ts';

test('com o quadro aberto, a conversão para texto aparece recolhida por padrão', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true } });
  assert.ok(acharBotao(arvore, 'Converter para texto'), 'falta o botão de converter');
  const caixa = acharPorProp(arvore, 'data-board-ocr', '');
  assert.ok(caixa, 'falta a caixa do texto reconhecido');
  assert.match(texto(caixa), /Texto reconhecido/);
  const detalhes = acharTipo(caixa, 'details');
  assert.ok(detalhes, 'falta a seção recolhível do texto reconhecido');
  assert.equal(detalhes.props.open, undefined, 'a seção do texto reconhecido deveria nascer fechada');
  const titulo = acharTipo(detalhes, 'summary');
  assert.ok(titulo, 'falta o título clicável do texto reconhecido');
  assert.match(texto(titulo), /Texto reconhecido/);
});

test('sem traços, converter para texto começa desabilitado', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true } });
  const botao = acharBotao(arvore, 'Converter para texto');
  assert.ok(botao, 'falta o botão de converter');
  assert.equal(botao.props.disabled, true);
});

test('com o quadro fechado, a conversão não aparece', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: false } });
  assert.equal(acharBotao(arvore, 'Converter para texto'), null);
  assert.equal(acharPorProp(arvore, 'data-board-ocr', ''), null);
});
