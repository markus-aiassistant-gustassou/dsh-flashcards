import { test } from 'node:test';
import assert from 'node:assert';
import {
  CORES_DO_QUADRO,
  acrescentarTraco,
  chaveDaQuestaoAtiva,
  desfazerUltimoTraco,
  pontoNaTela,
  pontoNoQuadro,
  tokenDaCor,
} from '../src/client/lib/quadro.ts';

const RETANGULO = { left: 10, top: 20, width: 200, height: 100 };

test('o toque vira ponto normalizado dentro do quadro', () => {
  assert.deepEqual(pontoNoQuadro(60, 45, RETANGULO), { x: 0.25, y: 0.25 });
  assert.deepEqual(pontoNoQuadro(210, 120, RETANGULO), { x: 1, y: 1 });
});

test('ponto fora do quadro fica preso à borda', () => {
  assert.deepEqual(pontoNoQuadro(-50, 999, RETANGULO), { x: 0, y: 1 });
});

test('o ponto continua relativo à folha inteira quando o quadro está rolado', () => {
  const retanguloRolado = { left: 10, top: -500, width: 200, height: 1000 };
  assert.deepEqual(pontoNoQuadro(60, 0, retanguloRolado), { x: 0.25, y: 0.5 });
});

test('quadro sem tamanho ou coordenada inválida não gera ponto', () => {
  assert.equal(pontoNoQuadro(10, 20, { left: 0, top: 0, width: 0, height: 100 }), null);
  assert.equal(pontoNoQuadro(10, 20, { left: 0, top: 0, width: 100, height: 0 }), null);
  assert.equal(pontoNoQuadro(Number.NaN, 20, RETANGULO), null);
  assert.equal(pontoNoQuadro(10, Number.POSITIVE_INFINITY, RETANGULO), null);
});

test('ponto normalizado volta para a tela no tamanho atual do canvas', () => {
  assert.deepEqual(pontoNaTela({ x: 0.25, y: 0.5 }, 400, 200), { x: 100, y: 100 });
});

test('acrescentar e desfazer traços preservam a cor e a lista anterior', () => {
  const primeiro = { cor: 'tinta' as const, pontos: [{ x: 0, y: 0 }, { x: 1, y: 1 }] };
  const segundo = { cor: 'azul' as const, pontos: [{ x: 0.5, y: 0.5 }] };
  const comPrimeiro = acrescentarTraco([], primeiro);
  const comSegundo = acrescentarTraco(comPrimeiro, segundo);
  assert.deepEqual(comSegundo, [primeiro, segundo]);
  assert.deepEqual(desfazerUltimoTraco(comSegundo), [primeiro]);
  assert.deepEqual(desfazerUltimoTraco([primeiro]), []);
  assert.deepEqual(comPrimeiro, [primeiro]);
});

test('o quadro oferece tinta, azul, vermelho e verde com tokens do tema', () => {
  assert.deepEqual(CORES_DO_QUADRO, ['tinta', 'azul', 'vermelho', 'verde']);
  assert.equal(tokenDaCor('tinta'), '--dsw-alias-label-primary');
  assert.equal(tokenDaCor('azul'), '--dsw-alias-state-business-primary');
  assert.equal(tokenDaCor('vermelho'), '--dsw-alias-state-error-primary');
  assert.equal(tokenDaCor('verde'), '--dsw-alias-state-success-primary');
});

test('a chave da questão distingue os três modos e seus índices', () => {
  const simulado = { semente: 123, indice: 2 };
  const custom = { id: 'sim-a', indice: 1 };
  assert.equal(chaveDaQuestaoAtiva(simulado, true, custom, 'q3'), 'sim:123:2');
  assert.equal(chaveDaQuestaoAtiva(null, true, custom, 'q3'), 'custom:sim-a:1');
  assert.equal(chaveDaQuestaoAtiva(null, false, custom, 'q3'), 'dia:q3');
});

test('a chave da questão usa vazio enquanto o simulado do chat carrega ou o dia acaba', () => {
  assert.equal(chaveDaQuestaoAtiva(null, true, { id: '', indice: null }, 'q3'), 'custom::');
  assert.equal(chaveDaQuestaoAtiva(null, false, { id: 'sim-a', indice: 1 }, ''), 'dia:');
});
