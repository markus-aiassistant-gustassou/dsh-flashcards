import { test } from 'node:test';
import assert from 'node:assert';
import {
  normalizarAlternativas,
  separarAlternativasLegadas,
} from '../src/shared/card-alternativas.ts';
import { normalizeCards } from '../src/shared/merge.ts';
import { normalizeCustomCards } from '../src/client/lib/card-utils.ts';

test('a validação guarda alternativas limpas e o índice correto', () => {
  assert.deepEqual(normalizarAlternativas(['  Dois  ', 'Três'], 1), {
    alternativas: ['Dois', 'Três'],
    correta: 1,
  });
});

test('a validação recusa quantidade, texto vazio e índice fora do intervalo', () => {
  assert.equal(normalizarAlternativas(['Só uma'], 0), null);
  assert.equal(normalizarAlternativas(['a', 'b', 'c', 'd', 'e', 'f'], 0), null);
  assert.equal(normalizarAlternativas(['a', '   '], 0), null);
  assert.equal(normalizarAlternativas(['a', 'b'], 2), null);
  assert.equal(normalizarAlternativas(['a', 'b'], -1), null);
  assert.equal(normalizarAlternativas(['a', 'b'], 0.5), null);
  assert.equal(normalizarAlternativas('a,b', 0), null);
});

test('o formato antigo do Simulado volta a ser enunciado, alternativas e índice', () => {
  const legado = separarAlternativasLegadas(
    'Quanto é 20% de 150?\n\nA) Vinte\nB) Vinte e cinco\nC) Trinta',
    'Resposta correta: C) Trinta\n\nVinte por cento de 150 é 30.',
  );
  assert.deepEqual(legado, {
    pergunta: 'Quanto é 20% de 150?',
    alternativas: ['Vinte', 'Vinte e cinco', 'Trinta'],
    correta: 2,
  });
});

test('o formato antigo aceita alternativa com mais de uma linha e recusa texto quebrado', () => {
  const legado = separarAlternativasLegadas(
    'Qual é a resposta?\n\nA) Primeira linha\ncontinuação\nB) Segunda',
    'Resposta correta: A) Primeira linha\ncontinuação',
  );
  assert.equal(legado?.pergunta, 'Qual é a resposta?');
  assert.deepEqual(legado?.alternativas, ['Primeira linha\ncontinuação', 'Segunda']);
  assert.equal(legado?.correta, 0);

  assert.equal(separarAlternativasLegadas('Sem alternativas', 'Resposta correta: A) x'), null);
  assert.equal(separarAlternativasLegadas(
    'Pergunta\n\nA) Uma\nB) Duas',
    'Resposta sem gabarito',
  ), null);
  assert.equal(separarAlternativasLegadas(
    'Pergunta\n\nA) Uma\nB) Duas',
    'Resposta correta: C) Três',
  ), null);
});

test('o cartão próprio guarda alternativas estruturadas e o próprio Simulado atualiza o índice', () => {
  const card = normalizeCustomCards([{
    id: 'c1',
    numero: 'Chat 1',
    materia: 'Matemática',
    tema: 'Porcentagem',
    tag: 'Porcentagem',
    pergunta: 'Quanto é 20% de 150?',
    resposta: '30',
    dica: 'Divida por 5.',
    dica2: '',
    alternativas: ['20', ' 30 ', '40'],
    correta: 1,
  }])[0];
  assert.deepEqual(card?.alternativas, ['20', '30', '40']);
  assert.equal(card?.correta, 1);
});

test('cartão antigo do Simulado é convertido apenas quando tem id e referência do Simulado', () => {
  const legado = normalizeCustomCards([{
    id: 'sim-abc-q1',
    numero: 'Q1',
    materia: 'Simulado',
    tema: 'Geral',
    tag: 'Simulado - Geral',
    pergunta: 'Pergunta\n\nA) Um\nB) Dois',
    resposta: 'Resposta correta: B) Dois\n\nExplicação.',
    dica: '',
    dica2: '',
    referencia: 'Simulado: Geral - questão 1',
  }])[0];
  assert.equal(legado?.pergunta, 'Pergunta');
  assert.deepEqual(legado?.alternativas, ['Um', 'Dois']);
  assert.equal(legado?.correta, 1);

  const foraDoFormato = normalizeCustomCards([{
    id: 'sim-abc-q1',
    numero: 'Q1',
    materia: 'Simulado',
    tema: 'Geral',
    tag: 'Simulado - Geral',
    pergunta: 'Pergunta\n\nA) Um\nB) Dois',
    resposta: 'Resposta editada sem gabarito',
    dica: '',
    dica2: '',
    referencia: 'Simulado: Geral - questão 1',
  }])[0];
  assert.equal(foraDoFormato?.pergunta, 'Pergunta\n\nA) Um\nB) Dois');
  assert.equal(foraDoFormato?.alternativas, undefined);

  const outroCartao = normalizeCustomCards([{
    id: 'c2',
    numero: 'Chat 2',
    materia: 'Geral',
    tema: 'Geral',
    tag: 'Geral',
    pergunta: 'Pergunta\n\nA) Um\nB) Dois',
    resposta: 'Resposta correta: B) Dois',
    dica: '',
    dica2: '',
    referencia: '',
  }])[0];
  assert.equal(outroCartao?.alternativas, undefined);
});

test('a normalização do host também preserva e converte alternativas', () => {
  const [estruturado, legado, invalido] = normalizeCards([
    {
      id: 'c1', numero: 'Extra 1', materia: 'Geral', tema: 'Geral', tag: 'Geral',
      pergunta: 'Pergunta', resposta: 'Resposta',
      alternativas: ['Um', 'Dois'], correta: 0,
    },
    {
      id: 'sim-x-q1', numero: 'Q1', materia: 'Simulado', tema: 'Geral', tag: 'Simulado - Geral',
      pergunta: 'Pergunta do simulado\n\nA) Um\nB) Dois',
      resposta: 'Resposta correta: A) Um',
      referencia: 'Simulado: Geral - questão 1',
    },
    {
      id: 'c2', numero: 'Extra 2', materia: 'Geral', tema: 'Geral', tag: 'Geral',
      pergunta: 'Pergunta inválida', resposta: 'Resposta',
      alternativas: ['Um'], correta: 0,
    },
  ]);
  assert.deepEqual(estruturado?.alternativas, ['Um', 'Dois']);
  assert.equal(estruturado?.correta, 0);
  assert.equal(legado?.pergunta, 'Pergunta do simulado');
  assert.deepEqual(legado?.alternativas, ['Um', 'Dois']);
  assert.equal(legado?.correta, 0);
  assert.equal(invalido?.alternativas, undefined);
  assert.equal(invalido?.correta, undefined);
});
