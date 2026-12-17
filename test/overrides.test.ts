import { test } from 'node:test';
import assert from 'node:assert';
import {
  applyEdits,
  isHidden,
  mergeEdits,
  mergeHidden,
  normalizeEdit,
  normalizeEdits,
  normalizeHidden,
  setHidden,
} from '../src/shared/overrides.ts';

test('a edição exige pergunta e resolução e corta nos limites', () => {
  assert.equal(normalizeEdit({ resposta: 'r' }), null);
  assert.equal(normalizeEdit({ pergunta: 'p' }), null);
  const edit = normalizeEdit({
    pergunta: '  pergunta  ',
    resposta: 'linha 1\r\nlinha 2',
    dica: 'x'.repeat(500),
    dica2: '  ',
    at: 't1',
  });
  assert.ok(edit);
  assert.equal(edit.pergunta, 'pergunta');
  assert.equal(edit.resposta, 'linha 1\nlinha 2');
  assert.equal(edit.dica.length, 400);
  assert.equal(edit.dica2, '');
  assert.equal(edit.at, 't1');
});

test('a edição ignora chave perigosa e id vazio', () => {
  const map = normalizeEdits({
    __proto__: { pergunta: 'p', resposta: 'r' },
    '': { pergunta: 'p', resposta: 'r' },
    q3: { pergunta: 'p', resposta: 'r' },
  });
  assert.deepEqual(Object.keys(map), ['q3']);
});

test('a fusão de edições escolhe o carimbo mais novo', () => {
  const velho = { q3: { pergunta: 'a', resposta: 'r', dica: '', dica2: '', at: 't1' } };
  const novo = { q3: { pergunta: 'b', resposta: 'r', dica: '', dica2: '', at: 't2' } };
  assert.equal(mergeEdits(velho, novo).q3?.pergunta, 'b');
  assert.equal(mergeEdits(novo, velho).q3?.pergunta, 'b');
});

test('a fusão de edições é simétrica no empate', () => {
  const um = { q3: { pergunta: 'a', resposta: 'r', dica: '', dica2: '', at: 't1' } };
  const dois = { q3: { pergunta: 'b', resposta: 'r', dica: '', dica2: '', at: 't1' } };
  assert.deepEqual(mergeEdits(um, dois), mergeEdits(dois, um));
});

test('aplicar edição troca o texto e mantém tag, matéria e o resto', () => {
  const cards = [{ id: 'q3', tag: 'Área - assunto', materia: 'Matemática', pergunta: 'velha', resposta: 'velha', dica: 'd', dica2: 'd2' }];
  const [editado] = applyEdits(cards, {
    q3: { pergunta: 'nova', resposta: 'nova r', dica: '', dica2: 'passo', at: 't1' },
  }) as Array<Record<string, unknown>>;
  assert.ok(editado);
  assert.equal(editado.pergunta, 'nova');
  assert.equal(editado.resposta, 'nova r');
  assert.equal(editado.dica, '');
  assert.equal(editado.dica2, 'passo');
  assert.equal(editado.tag, 'Área - assunto');
  assert.equal(editado.materia, 'Matemática');
  assert.equal(editado.editadoEm, 't1');
});

test('sem edição, a lista volta igual', () => {
  const cards = [{ id: 'q3', pergunta: 'p' }];
  assert.equal(applyEdits(cards, {}), cards);
});

test('arquivar e restaurar pelo mapa com carimbo', () => {
  const oculto = setHidden({}, 'q3', true, 't1');
  assert.equal(isHidden(oculto, 'q3'), true);
  assert.equal(isHidden(oculto, 'q27'), false);
  const restaurado = setHidden(oculto, 'q3', false, 't2');
  assert.equal(isHidden(restaurado, 'q3'), false);
});

test('a fusão de arquivamento escolhe o carimbo mais novo', () => {
  const antigo = { q3: { at: 't1', oculto: true } };
  const novo = { q3: { at: 't2', oculto: false } };
  assert.equal(isHidden(mergeHidden(antigo, novo), 'q3'), false);
  assert.equal(isHidden(mergeHidden(novo, antigo), 'q3'), false);
  assert.equal(isHidden(mergeHidden(antigo, {}), 'q3'), true);
});

test('a normalização de arquivamento descarta lixo', () => {
  const map = normalizeHidden({
    __proto__: { oculto: true },
    q3: { oculto: 'sim' },
    q27: { oculto: true, at: 't1' },
  });
  assert.deepEqual(Object.keys(map), ['q3', 'q27']);
  assert.equal(map.q3?.oculto, false);
  assert.equal(map.q27?.at, 't1');
});
