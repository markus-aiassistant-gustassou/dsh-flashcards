import { test } from 'node:test';
import assert from 'node:assert';
import {
  documentoVazioSessao,
  fundirSessaoPainel,
  normalizeSessaoPainel,
  type LimitesSessao,
  type SessaoPainelDocumento,
} from '../src/shared/sessao-painel.ts';

const LIMITES: LimitesSessao = {
  maxTracos: 2,
  maxPontosPorTraco: 3,
  maxPontosTotal: 5,
  maxTextoReconhecido: 5,
};

function miniBruto(indice: number) {
  return {
    salvoEm: '2026-12-19T12:00:00.000Z',
    estado: {
      itens: ['q1', 'q2', 'q3'],
      indice,
      fase: 'pergunta',
      restante: 120,
      duracao: 150,
      esgotado: false,
      respostas: [],
      semente: 42,
      filtros: { materia: '', area: '', status: 'todos', tema: '' },
      livre: false,
    },
  };
}

test('documento inválido vira as três seções vazias', () => {
  for (const bruto of [undefined, null, 42, 'texto', []]) {
    const doc = normalizeSessaoPainel(bruto, LIMITES);
    assert.deepEqual(doc, documentoVazioSessao());
    assert.equal(doc.versao, 1);
  }
});

test('o mini simulado salvo volta inteiro, com o índice preso ao tamanho', () => {
  const doc = normalizeSessaoPainel({ versao: 1, mini: miniBruto(99) }, LIMITES);
  assert.equal(doc.mini?.estado?.indice, 2);
  assert.deepEqual(doc.mini?.estado?.itens, ['q1', 'q2', 'q3']);
  assert.equal(doc.mini?.estado?.restante, 120);
});

test('mini com fase inválida e tempo negativo é corrigido para valores seguros', () => {
  const bruto = miniBruto(1);
  bruto.estado.fase = 'inventada';
  bruto.estado.restante = -5;
  bruto.estado.duracao = 0;
  const doc = normalizeSessaoPainel({ mini: bruto }, LIMITES);
  assert.equal(doc.mini?.estado?.fase, 'pergunta');
  assert.equal(doc.mini?.estado?.restante, 0);
  assert.equal(doc.mini?.estado?.duracao, 150);
});

test('mini sem itens volta como seção vazia, sem estado', () => {
  const bruto = miniBruto(0);
  bruto.estado.itens = [];
  const doc = normalizeSessaoPainel({ mini: bruto }, LIMITES);
  assert.equal(doc.mini?.estado, null);
});

test('custom sem id de simulado é descartado por inteiro', () => {
  const doc = normalizeSessaoPainel({
    custom: { salvoEm: '2026-12-19T12:00:00.000Z', simuladoId: '', aberto: true, tentativa: null },
  }, LIMITES);
  assert.equal(doc.custom, null);
});

test('tentativa inválida do custom cai para nula, mas a seção fica', () => {
  const doc = normalizeSessaoPainel({
    custom: {
      salvoEm: '2026-12-19T12:00:00.000Z',
      simuladoId: 'sim-a',
      aberto: true,
      tentativa: { indice: -1, selecionada: null, fase: 'respondendo', respostas: [] },
    },
  }, LIMITES);
  assert.equal(doc.custom?.simuladoId, 'sim-a');
  assert.equal(doc.custom?.tentativa, null);
});

test('a tentativa do custom preserva a marca de chute da resposta', () => {
  const doc = normalizeSessaoPainel({
    custom: {
      salvoEm: '2026-12-19T12:00:00.000Z',
      simuladoId: 'sim-a',
      aberto: true,
      tentativa: {
        indice: 0,
        selecionada: 2,
        fase: 'corrigida',
        respostas: [{ escolhida: 2, correta: false, chute: true }],
      },
    },
  }, LIMITES);
  assert.deepEqual(doc.custom?.tentativa?.respostas, [{ escolhida: 2, correta: false, chute: true }]);
});

test('o quadro guarda só cor e ferramenta conhecidas e pontos finitos presos à folha', () => {
  const doc = normalizeSessaoPainel({
    quadro: {
      salvoEm: '2026-12-19T12:00:00.000Z',
      chaveQuestao: 'dia:q1',
      aberto: true,
      cor: 'roxa',
      ferramenta: 'borracha',
      minimizado: true,
      limparAoTrocar: true,
      textoReconhecido: '123456789',
      tracos: [
        { cor: 'azul', pontos: [{ x: 0.5, y: 0.5 }, { x: 2, y: -1 }, { x: Number.NaN, y: 0.2 }] },
      ],
    },
  }, LIMITES);
  assert.equal(doc.quadro?.cor, 'tinta');
  assert.equal(doc.quadro?.ferramenta, 'escrever');
  assert.equal(doc.quadro?.minimizado, true);
  assert.equal(doc.quadro?.textoReconhecido, '12345');
  assert.deepEqual(doc.quadro?.tracos[0]?.pontos, [{ x: 0.5, y: 0.5 }, { x: 1, y: 0 }]);
});

test('os tetos de traços cortam a cópia em vez de deixar crescer', () => {
  const traco = (x: number) => ({ cor: 'tinta', pontos: [{ x, y: x }, { x, y: x }, { x, y: x }, { x, y: x }] });
  const doc = normalizeSessaoPainel({
    quadro: {
      salvoEm: '2026-12-19T12:00:00.000Z',
      chaveQuestao: 'dia:q1',
      aberto: true,
      cor: 'tinta',
      ferramenta: 'escrever',
      limparAoTrocar: false,
      textoReconhecido: '',
      tracos: [traco(0.1), traco(0.2), traco(0.3)],
    },
  }, LIMITES);
  assert.equal(doc.quadro?.tracos.length, 2, 'no máximo dois traços');
  assert.equal(doc.quadro?.minimizado, false, 'retrato antigo sem o campo nasce não minimizado');
  const total = doc.quadro?.tracos.reduce((soma, t) => soma + t.pontos.length, 0) ?? 0;
  assert.equal(total, 5, 'no máximo cinco pontos no total');
});

test('retrato antigo sem os campos novos nasce com enunciado fixo ligado e altura inteira', () => {
  const doc = normalizeSessaoPainel({
    quadro: {
      salvoEm: '2026-12-19T12:00:00.000Z',
      chaveQuestao: 'dia:q1',
      aberto: true,
      cor: 'tinta',
      ferramenta: 'escrever',
      limparAoTrocar: false,
      textoReconhecido: '',
      tracos: [],
    },
  }, LIMITES);
  assert.equal(doc.quadro?.enunciadoFixo, true, 'sem o campo, o enunciado fixo nasce ligado');
  assert.equal(doc.quadro?.enunciadoAlturaMaxima, false, 'sem o campo, a altura nasce inteira');
});

test('enunciado fixo desligado e altura máxima são preservados quando gravados', () => {
  const doc = normalizeSessaoPainel({
    quadro: {
      salvoEm: '2026-12-19T12:00:00.000Z',
      chaveQuestao: 'dia:q1',
      aberto: true,
      cor: 'tinta',
      ferramenta: 'escrever',
      limparAoTrocar: false,
      enunciadoFixo: false,
      enunciadoAlturaMaxima: true,
      textoReconhecido: '',
      tracos: [],
    },
  }, LIMITES);
  assert.equal(doc.quadro?.enunciadoFixo, false);
  assert.equal(doc.quadro?.enunciadoAlturaMaxima, true);
});

test('minimizado é preservado quando verdadeiro e falso nos outros casos', () => {
  const brutoMini = miniBruto(0);
  (brutoMini as unknown as Record<string, unknown>).minimizado = true;
  const brutoCustom = {
    salvoEm: '2026-12-19T12:00:00.000Z', simuladoId: 'sim-a', aberto: true, minimizado: 'sim', tentativa: null,
  };
  const doc = normalizeSessaoPainel({ mini: brutoMini, custom: brutoCustom }, LIMITES);
  assert.equal(doc.mini?.minimizado, true);
  assert.equal(doc.custom?.minimizado, false);
  const antigo = normalizeSessaoPainel({ mini: miniBruto(0) }, LIMITES);
  assert.equal(antigo.mini?.minimizado, false, 'documento antigo sem o campo nasce desminimizado');
});

test('a fusão escolhe a seção mais nova e no empate fica a local', () => {
  const local: SessaoPainelDocumento = normalizeSessaoPainel({
    mini: miniBruto(1),
    custom: { salvoEm: '2026-12-19T13:00:00.000Z', simuladoId: 'sim-a', aberto: false, tentativa: null },
  }, LIMITES);
  const brutoRemoto = miniBruto(2);
  brutoRemoto.salvoEm = '2026-12-19T11:00:00.000Z';
  const remoto: SessaoPainelDocumento = normalizeSessaoPainel({
    mini: brutoRemoto,
    custom: { salvoEm: '2026-12-19T12:00:00.000Z', simuladoId: 'sim-b', aberto: true, tentativa: null },
    quadro: {
      salvoEm: '2026-12-19T14:00:00.000Z', chaveQuestao: 'dia:q1', aberto: true, cor: 'azul',
      ferramenta: 'mover', minimizado: true, limparAoTrocar: false, textoReconhecido: '', tracos: [],
    },
  }, LIMITES);

  const fundido = fundirSessaoPainel(local, remoto);
  assert.equal(fundido.mini?.estado?.indice, 1, 'mini local é mais novo');
  assert.equal(fundido.custom?.simuladoId, 'sim-a', 'custom local é mais novo');
  assert.equal(fundido.quadro?.cor, 'azul', 'quadro só existe no remoto');
  assert.equal(fundido.quadro?.minimizado, true);
  assert.deepEqual(fundirSessaoPainel(null, null), documentoVazioSessao());
  assert.deepEqual(fundirSessaoPainel(local, null), local);
});
