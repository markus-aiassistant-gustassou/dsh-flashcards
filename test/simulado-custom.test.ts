import { test } from 'node:test';
import assert from 'node:assert';
import {
  normalizarSimuladoCustom,
  parseSimuladoCustom,
  parseSimuladoCustomInput,
} from '../src/shared/simulado-custom.ts';

const QUESTAO = {
  enunciado: 'Quanto é 20% de 150?',
  alternativas: ['20', '25', '30', '35', '40'],
  correta: 2,
  explicacao: '20% de 150 é 30.',
};

test('aceita um simulado com alternativas e explicação', () => {
  const entrada = parseSimuladoCustomInput({ titulo: '  Porcentagem  ', questoes: [QUESTAO] });
  assert.equal(entrada.titulo, 'Porcentagem');
  assert.deepEqual(entrada.questoes[0]?.alternativas, QUESTAO.alternativas);
  assert.equal(entrada.questoes[0]?.correta, 2);

  const salvo = parseSimuladoCustom({
    version: 1,
    id: 'sim-1',
    titulo: 'Porcentagem',
    criadoEm: '2026-12-17T15:00:00.000Z',
    questoes: [QUESTAO],
  });
  assert.equal(salvo.id, 'sim-1');
  assert.equal(salvo.questoes.length, 1);
});

test('aceita alternativa sem explicação e questão de duas alternativas', () => {
  const entrada = parseSimuladoCustomInput({
    titulo: 'V ou F',
    questoes: [{ enunciado: 'A Terra gira.', alternativas: ['Verdadeiro', 'Falso'], correta: 0 }],
  });
  assert.equal(entrada.questoes[0]?.explicacao, '');
  assert.equal(entrada.questoes[0]?.alternativas.length, 2);
});

test('recusa lista vazia, questão sem enunciado e título vazio', () => {
  assert.throws(() => parseSimuladoCustomInput({ titulo: 'Sem questões', questoes: [] }), /pelo menos 1 questão/);
  assert.throws(() => parseSimuladoCustomInput({
    titulo: 'Sem enunciado',
    questoes: [{ ...QUESTAO, enunciado: '   ' }],
  }), /questão 1: informe o enunciado/);
  assert.throws(() => parseSimuladoCustomInput({ titulo: ' ', questoes: [QUESTAO] }), /informe o título/);
});

test('recusa índice da correta fora da lista e alternativas demais ou de menos', () => {
  assert.throws(() => parseSimuladoCustomInput({
    titulo: 'Índice alto',
    questoes: [{ ...QUESTAO, correta: 5 }],
  }), /questão 1: a alternativa correta precisa ficar entre 0 e 4/);
  assert.throws(() => parseSimuladoCustomInput({
    titulo: 'Só uma',
    questoes: [{ ...QUESTAO, alternativas: ['30'], correta: 0 }],
  }), /questão 1: informe de 2 a 5 alternativas/);
  assert.throws(() => parseSimuladoCustomInput({
    titulo: 'Seis',
    questoes: [{ ...QUESTAO, alternativas: ['a', 'b', 'c', 'd', 'e', 'f'] }],
  }), /questão 1: informe de 2 a 5 alternativas/);
});

test('recusa alternativas repetidas e textos acima do limite', () => {
  assert.throws(() => parseSimuladoCustomInput({
    titulo: 'Repetida',
    questoes: [{ ...QUESTAO, alternativas: ['30', ' 30 ', '40'] }],
  }), /questão 1: as alternativas não podem se repetir/);
  assert.throws(() => parseSimuladoCustomInput({
    titulo: 'x'.repeat(121),
    questoes: [QUESTAO],
  }), /o título passa de 120 caracteres/);
});

test('normalizador de leitura devolve null para arquivo inválido', () => {
  assert.equal(normalizarSimuladoCustom({ version: 2 }), null);
  assert.equal(normalizarSimuladoCustom({
    version: 1,
    id: 'sim-1',
    titulo: 'Teste',
    criadoEm: 'data ruim',
    questoes: [QUESTAO],
  }), null);
});
