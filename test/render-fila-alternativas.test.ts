import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar } from './helpers/render-panel.ts';
import { acharBotao, acharTodos, texto } from './helpers/render-tree.ts';

// A escolha da alternativa é o 59º useState do painel (índice 58), depois do quadro.
const ESCOLHA = 58;

function radios(arvore: unknown) {
  return acharTodos(arvore, (no) => no.type === 'input' && no.props.type === 'radio');
}

test('o cartão de base mostra as alternativas e só habilita Confirmar depois da escolha', () => {
  const semEscolha = montar(estadoVazio);
  const conteudo = texto(semEscolha);
  for (const alternativa of ['240', '216', '180', '150', '120']) {
    assert.ok(conteudo.includes(alternativa), 'falta a alternativa ' + alternativa);
  }
  const grupos = radios(semEscolha);
  assert.equal(grupos.length, 5);
  assert.equal(grupos.every((radio) => radio.props.disabled === false), true);
  assert.equal(grupos.every((radio) => radio.props.checked === false), true);
  assert.equal(acharBotao(semEscolha, 'Mostrar resposta'), null);
  const confirmarSem = acharBotao(semEscolha, 'Confirmar resposta');
  assert.ok(confirmarSem);
  assert.equal(confirmarSem.props.disabled, true);

  const comEscolha = montar(estadoVazio, { [ESCOLHA]: { cardId: 'q3', indice: 1 } });
  const gruposCom = radios(comEscolha);
  assert.equal(gruposCom[1]?.props.checked, true);
  const confirmarCom = acharBotao(comEscolha, 'Confirmar resposta');
  assert.ok(confirmarCom);
  assert.equal(confirmarCom.props.disabled, false);
});

test('confirmar com a escolha certa destaca a correta e mostra Acertei sem os motivos', () => {
  const arvore = montar(estadoVazio, { 1: true, [ESCOLHA]: { cardId: 'q3', indice: 0 } });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Resposta correta\./);
  assert.match(conteudo, /Pista 1/);
  assert.match(conteudo, /Pista 2, mais perto do primeiro passo/);
  assert.ok(acharBotao(arvore, 'Acertei'));
  assert.equal(acharBotao(arvore, 'Acertei')?.props['data-acao-principal'], 'true');
  assert.equal(acharBotao(arvore, 'Lacuna'), null);
  assert.equal(conteudo.includes('Errei por:'), false);
  assert.equal(radios(arvore).every((radio) => radio.props.disabled === true), true);
  assert.equal(acharBotao(arvore, 'Confirmar resposta'), null);
});

test('confirmar com a escolha errada mostra os motivos e esconde Acertei', () => {
  const arvore = montar(estadoVazio, { 1: true, [ESCOLHA]: { cardId: 'q3', indice: 1 } });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Resposta incorreta\. A correta é A\./);
  assert.match(conteudo, /Errei por:/);
  assert.ok(acharBotao(arvore, 'Lacuna'));
  assert.ok(acharBotao(arvore, 'Conta'));
  assert.ok(acharBotao(arvore, 'Enunciado'));
  assert.equal(acharBotao(arvore, 'Lacuna')?.props['data-acao-principal'], 'true');
  assert.equal(acharBotao(arvore, 'Conta')?.props['data-acao-principal'], undefined);
  assert.equal(acharBotao(arvore, 'Acertei'), null);
  assert.equal(radios(arvore).every((radio) => radio.props.disabled === true), true);
});

test('Ver dicas continua mostrando as duas pistas sem confirmar a alternativa', () => {
  const arvore = montar(estadoVazio, { 2: 1, [ESCOLHA]: { cardId: 'q3', indice: 0 } });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Pista 1/);
  assert.match(conteudo, /Pista 2, mais perto do primeiro passo/);
  assert.match(conteudo, /As vogais não se repetem/);
  assert.equal(conteudo.includes('Ver dicas'), false);
  assert.ok(acharBotao(arvore, 'Confirmar resposta'));
  assert.equal(acharBotao(arvore, 'Acertei'), null);
});

test('cartão próprio sem alternativas mantém o fluxo de Mostrar resposta', () => {
  const estado = {
    ...estadoVazio,
    cards: [{
      id: 'v1',
      numero: 'Variacao 1',
      materia: 'Matemática',
      tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Uma senha com 3 consoantes distintas e 2 algarismos, quantas?',
      resposta: '60',
      dica: 'Separe as posições.',
      dica2: 'Comece pelas consoantes.',
      variacaoDe: 'q3',
      at: '2026-12-09T12:00:00.000Z',
      origem: 'chat',
    }],
  };
  const arvore = montar(estado);
  assert.equal(radios(arvore).length, 0);
  assert.ok(acharBotao(arvore, 'Mostrar resposta'));
  assert.equal(acharBotao(arvore, 'Confirmar resposta'), null);
});

test('o botão Confirmar resposta é o primeiro da linha de ações do cartão', () => {
  const arvore = montar(estadoVazio);
  const linhas = acharTodos(arvore, (no) => no.type === 'div'
    && no.children.some((filho) => acharBotao(filho, 'Confirmar resposta') !== null));
  const linha = linhas[linhas.length - 1];
  assert.ok(linha, 'faltou a linha de ações do cartão');
  const rotulos = acharTodos(linha, (no) => no.type === 'button').map((botao) => texto(botao));
  assert.deepEqual(rotulos, [
    'Confirmar resposta',
    'Ver dicas',
    'Pedir ajuda',
    'Adiar para amanhã',
    'Abrir quadro',
  ]);
});
