import { test } from 'node:test';
import assert from 'node:assert';
import {
  acrescentarTraco,
  desfazerUltimoTraco,
  pontoNaTela,
  pontoNoQuadro,
} from '../src/client/lib/quadro.ts';

const RETANGULO = { left: 10, top: 20, width: 200, height: 100 };

test('o toque vira ponto normalizado dentro do quadro', () => {
  assert.deepEqual(pontoNoQuadro(60, 45, RETANGULO), { x: 0.25, y: 0.25 });
  assert.deepEqual(pontoNoQuadro(210, 120, RETANGULO), { x: 1, y: 1 });
});

test('ponto fora do quadro fica preso à borda', () => {
  assert.deepEqual(pontoNoQuadro(-50, 999, RETANGULO), { x: 0, y: 1 });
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

test('acrescentar e desfazer traços preservam a lista anterior', () => {
  const primeiro = [{ x: 0, y: 0 }, { x: 1, y: 1 }];
  const segundo = [{ x: 0.5, y: 0.5 }];
  const comPrimeiro = acrescentarTraco([], primeiro);
  const comSegundo = acrescentarTraco(comPrimeiro, segundo);
  assert.deepEqual(comSegundo, [primeiro, segundo]);
  assert.deepEqual(desfazerUltimoTraco(comSegundo), [primeiro]);
  assert.deepEqual(desfazerUltimoTraco([primeiro]), []);
  assert.deepEqual(comPrimeiro, [primeiro]);
});
