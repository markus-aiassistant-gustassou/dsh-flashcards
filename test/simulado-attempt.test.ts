import { test } from 'node:test';
import assert from 'node:assert';
import {
  avancarQuestao,
  confirmarResposta,
  criarTentativa,
  letraAlternativa,
  resumirTentativa,
  selecionarAlternativa,
} from '../src/client/lib/simulado-attempt.ts';
import type { SimuladoCustom } from '../src/shared/simulado-custom.ts';

const SIMULADO: SimuladoCustom = {
  version: 1,
  id: 'sim-1',
  titulo: 'Teste',
  criadoEm: '2026-12-17T15:00:00.000Z',
  questoes: [
    { enunciado: 'Q1', alternativas: ['a', 'b', 'c'], correta: 1, explicacao: 'e1' },
    { enunciado: 'Q2', alternativas: ['d', 'e'], correta: 0, explicacao: '' },
  ],
};

test('seleciona uma alternativa válida enquanto está respondendo', () => {
  const inicial = criarTentativa();
  const marcada = selecionarAlternativa(inicial, 2, 3);
  assert.equal(marcada.selecionada, 2);
  assert.equal(selecionarAlternativa(marcada, 9, 3).selecionada, 2);
  assert.equal(selecionarAlternativa(marcada, -1, 3).selecionada, 2);
});

test('confirma acerto e erro, trava a troca e não duplica resposta', () => {
  const certa = confirmarResposta(selecionarAlternativa(criarTentativa(), 1, 3), SIMULADO);
  assert.equal(certa.fase, 'corrigida');
  assert.deepEqual(certa.respostas, [{ escolhida: 1, correta: true }]);
  assert.equal(confirmarResposta(certa, SIMULADO).respostas.length, 1);
  assert.equal(selecionarAlternativa(certa, 0, 3).selecionada, 1);

  const errada = confirmarResposta(selecionarAlternativa(criarTentativa(), 0, 3), SIMULADO);
  assert.deepEqual(errada.respostas, [{ escolhida: 0, correta: false }]);
});

test('não confirma sem escolha e avança até o resumo na última questão', () => {
  const semEscolha = confirmarResposta(criarTentativa(), SIMULADO);
  assert.equal(semEscolha.fase, 'respondendo');

  const primeira = avancarQuestao(confirmarResposta(selecionarAlternativa(criarTentativa(), 1, 3), SIMULADO), 2);
  assert.equal(primeira.indice, 1);
  assert.equal(primeira.selecionada, null);
  assert.equal(primeira.fase, 'respondendo');

  const segunda = confirmarResposta(selecionarAlternativa(primeira, 0, 2), SIMULADO);
  const resumo = avancarQuestao(segunda, 2);
  assert.equal(resumo.fase, 'resumo');
  assert.deepEqual(resumirTentativa(resumo), { acertos: 2, total: 2, percentual: 100 });
});

test('letras acompanham a ordem das alternativas', () => {
  assert.equal(letraAlternativa(0), 'A');
  assert.equal(letraAlternativa(4), 'E');
});
