import { test } from 'node:test';
import assert from 'node:assert';
import {
  avancarQuestao,
  confirmarResposta,
  criarTentativa,
  letraAlternativa,
  marcarRespostaComoChute,
  processarNovasRespostas,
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

test('chute vira a resposta certa em erro marcado e o resumo conta como erro', () => {
  const certa = confirmarResposta(selecionarAlternativa(criarTentativa(), 1, 3), SIMULADO);
  const chute = marcarRespostaComoChute(certa);
  assert.deepEqual(chute.respostas, [{ escolhida: 1, correta: false, chute: true }]);
  assert.deepEqual(resumirTentativa(chute), { acertos: 0, total: 1, percentual: 0 });
  assert.equal(marcarRespostaComoChute(chute), chute, 'marcar de novo não muda nada');
});

test('chute fora da correção ou em resposta já errada não muda a tentativa', () => {
  const respondendo = selecionarAlternativa(criarTentativa(), 1, 3);
  assert.equal(marcarRespostaComoChute(respondendo), respondendo);
  const errada = confirmarResposta(selecionarAlternativa(criarTentativa(), 0, 3), SIMULADO);
  assert.equal(marcarRespostaComoChute(errada), errada);
});

test('processar novas respostas registra cada errada uma vez só', () => {
  const chamadas: number[] = [];
  const registrar = (_simulado: SimuladoCustom, indice: number): boolean => {
    chamadas.push(indice);
    return true;
  };
  const tentativa = {
    indice: 1,
    selecionada: null,
    fase: 'corrigida' as const,
    respostas: [
      { escolhida: 1, correta: true },
      { escolhida: 1, correta: false },
    ],
  };
  const primeira = processarNovasRespostas(SIMULADO, tentativa, 0, '', registrar);
  assert.deepEqual(chamadas, [1]);
  assert.equal(primeira.avisou, true);
  assert.equal(primeira.processadas, 2);
  assert.equal(primeira.simuladoId, 'sim-1');

  const repetida = processarNovasRespostas(SIMULADO, tentativa, primeira.processadas, primeira.simuladoId, registrar);
  assert.deepEqual(chamadas, [1], 'a mesma resposta não é registrada de novo');
  assert.equal(repetida.avisou, false);

  const menor = processarNovasRespostas(
    SIMULADO,
    { ...tentativa, respostas: [{ escolhida: 1, correta: true }] },
    primeira.processadas,
    primeira.simuladoId,
    registrar,
  );
  assert.equal(menor.processadas, 1, 'tentativa menor que o contador zera o contador');
  assert.deepEqual(chamadas, [1]);
});

test('processar resposta de chute ainda não processada registra com o motivo chute', () => {
  const chamadas: Array<{ indice: number; causa?: string }> = [];
  const registrar = (_simulado: SimuladoCustom, indice: number, causa?: string): boolean => {
    chamadas.push({ indice, causa });
    return true;
  };
  const tentativa = {
    indice: 0,
    selecionada: 1,
    fase: 'corrigida' as const,
    respostas: [{ escolhida: 1, correta: false, chute: true }],
  };
  const resultado = processarNovasRespostas(SIMULADO, tentativa, 0, 'sim-1', registrar);
  assert.deepEqual(chamadas, [{ indice: 0, causa: 'chute' }]);
  assert.equal(resultado.avisou, true);
});

test('letras acompanham a ordem das alternativas', () => {
  assert.equal(letraAlternativa(0), 'A');
  assert.equal(letraAlternativa(4), 'E');
});
