import { test } from 'node:test';
import assert from 'node:assert';
import { applyEdits, mergeEdits, normalizeImage } from '../src/shared/overrides.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import { itemDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

test('a divisão de matemática separa inline e bloco do texto comum', () => {
  assert.deepEqual(T.dividirMatematica('sem formula'), [{ tipo: 'texto', valor: 'sem formula' }]);
  assert.deepEqual(T.dividirMatematica('a $x^2$ b'), [
    { tipo: 'texto', valor: 'a ' },
    { tipo: 'inline', valor: 'x^2' },
    { tipo: 'texto', valor: ' b' },
  ]);
  assert.deepEqual(T.dividirMatematica('veja $$\\frac{1}{2}$$ fim'), [
    { tipo: 'texto', valor: 'veja ' },
    { tipo: 'bloco', valor: '\\frac{1}{2}' },
    { tipo: 'texto', valor: ' fim' },
  ]);
  assert.deepEqual(T.dividirMatematica('nao fecha $x'), [{ tipo: 'texto', valor: 'nao fecha $x' }]);
  assert.deepEqual(T.dividirMatematica('vazio $$ $$ fica'), [{ tipo: 'texto', valor: 'vazio $$ $$ fica' }]);
});

test('cifrão de dinheiro não vira fórmula', () => {
  assert.deepEqual(T.dividirMatematica('custa $5 e $10'), [{ tipo: 'texto', valor: 'custa $5 e $10' }]);
  assert.deepEqual(T.dividirMatematica('$ x $ não conta'), [{ tipo: 'texto', valor: '$ x $ não conta' }]);
});

test('a imagem do cartão exige id de sha256 e tipo conhecido', () => {
  const id = 'a'.repeat(64);
  const imagem = normalizeImage({ id, mediaType: 'image/png', width: 10.7, height: 0, alt: '  desenho  ' });
  assert.deepEqual(imagem, { id, mediaType: 'image/png', width: 10, height: 0, alt: 'desenho' });
  assert.equal(normalizeImage({ id: 'curto', mediaType: 'image/png' }), null);
  assert.equal(normalizeImage({ id, mediaType: 'image/gif' }), null);
  assert.equal(normalizeImage(null), null);
});

test('a edição com imagem desempata pelo id do arquivo', () => {
  const id = 'a'.repeat(64);
  const outro = 'b'.repeat(64);
  const um = { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: { id, mediaType: 'image/png', width: 1, height: 1, alt: '' }, at: 't1' } };
  const dois = { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: { id: outro, mediaType: 'image/png', width: 1, height: 1, alt: '' }, at: 't1' } };
  assert.deepEqual(mergeEdits(um, dois), mergeEdits(dois, um));
  const cards = [{ id: 'q3', pergunta: 'velha', resposta: 'r' }];
  const editados = applyEdits(cards, um) as Array<{ id?: string; imagem?: { id?: string } | null }>;
  assert.equal(itemDe(editados, 0).imagem?.id, id);
  const sem = applyEdits(cards, { q3: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: null, at: 't1' } }) as Array<{ id?: string; imagem?: { id?: string } | null }>;
  assert.equal(itemDe(sem, 0).imagem, null);
});

test('o marcador [[...]] separa texto e lacuna', () => {
  assert.deepEqual(T.dividirLacunas('A área é [[fórmula]].'), [
    { tipo: 'texto', valor: 'A área é ' },
    { tipo: 'lacuna', valor: 'fórmula' },
    { tipo: 'texto', valor: '.' },
  ]);
  assert.deepEqual(T.dividirLacunas('sem marcador'), [{ tipo: 'texto', valor: 'sem marcador' }]);
  assert.deepEqual(T.dividirLacunas('[[um]] e [[dois]]'), [
    { tipo: 'lacuna', valor: 'um' },
    { tipo: 'texto', valor: ' e ' },
    { tipo: 'lacuna', valor: 'dois' },
  ]);
  assert.equal(T.quantasLacunas('[[um]] e [[dois]]'), 2);
  assert.equal(T.quantasLacunas('nada'), 0);
});

test('marcador sem fechamento e marcador vazio continuam texto', () => {
  assert.deepEqual(T.dividirLacunas('abre [[sem fim'), [{ tipo: 'texto', valor: 'abre [[sem fim' }]);
  assert.deepEqual(T.dividirLacunas('[[]] vazio'), [{ tipo: 'texto', valor: '[[]] vazio' }]);
});

test('a lacuna aceita fórmula sem comer o cifrão', () => {
  const partes = T.dividirLacunas('A área é [[$\\frac{(B+b)h}{2}$]].');
  assert.equal(itemDe(partes, 1).tipo, 'lacuna');
  assert.equal(itemDe(partes, 1).valor, '$\\frac{(B+b)h}{2}$');
  assert.equal(itemDe(partes, 2).valor, '.');
});
