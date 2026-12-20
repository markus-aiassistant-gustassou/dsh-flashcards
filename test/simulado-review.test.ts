import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import { defaultTag, themeKey } from '../src/shared/themes.ts';
import type { SimuladoCustom } from '../src/shared/simulado-custom.ts';
import type { PanelState } from '../src/client/types.ts';
import {
  idDoCartaoDoSimulado,
  registrarRespostaDoSimulado,
} from '../src/client/lib/simulado-review.ts';

const HOJE = '2026-12-18';
const AGORA = '2026-12-18T15:00:00.000Z';
const DEPOIS = '2026-12-19T15:00:00.000Z';

const SIMULADO: SimuladoCustom = {
  version: 1,
  id: 'sim-1',
  titulo: 'Porcentagem e frações',
  criadoEm: '2026-12-17T15:00:00.000Z',
  questoes: [
    {
      enunciado: 'Quanto é 20% de 150?',
      alternativas: ['Vinte', 'Vinte e cinco', 'Trinta'],
      correta: 2,
      explicacao: 'Vinte por cento de 150 é 30.',
    },
    {
      enunciado: 'Qual é a capital de Minas Gerais?',
      alternativas: ['São Paulo', 'Belo Horizonte'],
      correta: 1,
      explicacao: '',
    },
  ],
};

function estadoVazio(): PanelState {
  return {
    version: 4,
    progress: {},
    cards: [],
    deleted: [],
    themes: {},
    tags: {},
    themeDeleted: [],
    edits: {},
    ocultos: {},
    daily: {},
    explicacoes: {},
    semanas: {},
    last: null,
  };
}

test('a questão errada vira um cartão da revisão com enunciado, alternativas, gabarito e explicação', () => {
  const base = estadoVazio();
  const resultado = registrarRespostaDoSimulado(base, SIMULADO, 0, false, HOJE, AGORA);
  assert.equal(resultado.incluido, true);
  assert.equal(resultado.criado, true);
  assert.equal(resultado.state.version, base.version);
  assert.equal(resultado.state.cards.length, 1);

  const card = resultado.state.cards[0]!;
  const id = idDoCartaoDoSimulado(SIMULADO, 0);
  assert.equal(card.id, id);
  assert.equal(card.numero, 'Q1');
  assert.equal(card.materia, 'Simulado');
  assert.equal(card.tema, SIMULADO.titulo);
  assert.equal(card.tag, defaultTag('Simulado', SIMULADO.titulo));
  assert.equal(card.pergunta, 'Quanto é 20% de 150?');
  assert.deepEqual(card.alternativas, ['Vinte', 'Vinte e cinco', 'Trinta']);
  assert.equal(card.correta, 2);
  assert.equal(
    card.resposta,
    'Resposta correta: C) Trinta\n\nVinte por cento de 150 é 30.',
  );
  assert.equal(card.tipo, 'questao_errada');
  assert.equal(card.origem, 'chat');
  assert.match(card.referencia || '', /Porcentagem e frações/);
  assert.match(card.referencia || '', /questão 1/);

  const rec = resultado.state.progress[id]!;
  assert.equal(rec.misses, 1);
  assert.equal(rec.hits, 0);
  assert.equal(rec.nextDue, addDays(HOJE, 1));
  assert.equal(rec.answeredOn, HOJE);
  assert.equal(rec.at, AGORA);
  assert.ok(resultado.state.daily[HOJE]?.includes(id));
  assert.ok(resultado.state.themes[themeKey(card.tag)]);
  assert.equal(resultado.state.themes[themeKey(card.tag)]?.misses, 1);
});

test('chute no simulado cria cartão com o motivo chute no progresso, no tema e no cartão', () => {
  const resultado = registrarRespostaDoSimulado(estadoVazio(), SIMULADO, 0, false, HOJE, AGORA, 'chute');
  assert.equal(resultado.incluido, true);
  const card = resultado.state.cards[0]!;
  assert.equal(card.causaOriginal, 'chute');
  const rec = resultado.state.progress[card.id]!;
  assert.equal(rec.misses, 1);
  assert.equal(rec.causas.chute, 1);
  assert.equal(rec.ultimaCausa, 'chute');
  assert.equal(resultado.state.themes[themeKey(card.tag)]?.causas.chute, 1);
});

test('acertar no simulado não cria cartão nem altera a revisão', () => {
  const base = estadoVazio();
  const resultado = registrarRespostaDoSimulado(base, SIMULADO, 0, true, HOJE, AGORA);
  assert.equal(resultado.incluido, false);
  assert.equal(resultado.criado, false);
  assert.equal(resultado.state, base);
  assert.equal(resultado.state.cards.length, 0);
});

test('errar de novo a mesma questão atualiza o cartão sem duplicar e preserva edição', () => {
  const primeiro = registrarRespostaDoSimulado(estadoVazio(), SIMULADO, 0, false, HOJE, AGORA);
  const id = idDoCartaoDoSimulado(SIMULADO, 0);
  const editado = {
    ...primeiro.state,
    cards: primeiro.state.cards.map((card) => (
      card.id === id ? { ...card, pergunta: 'Enunciado editado por mim' } : card
    )),
  };
  const segundo = registrarRespostaDoSimulado(editado, SIMULADO, 0, false, addDays(HOJE, 1), DEPOIS);
  assert.equal(segundo.incluido, true);
  assert.equal(segundo.criado, false);
  assert.equal(segundo.state.cards.length, 1);
  assert.equal(segundo.state.cards[0]?.id, id);
  assert.equal(segundo.state.cards[0]?.pergunta, 'Enunciado editado por mim');
  const rec = segundo.state.progress[id]!;
  assert.equal(rec.misses, 2);
  assert.equal(rec.nextDue, addDays(addDays(HOJE, 1), 1));
  assert.equal(rec.at, DEPOIS);
});

test('cartão removido não é recriado quando a mesma questão erra de novo', () => {
  const primeiro = registrarRespostaDoSimulado(estadoVazio(), SIMULADO, 0, false, HOJE, AGORA);
  const id = idDoCartaoDoSimulado(SIMULADO, 0);
  const removido = {
    ...primeiro.state,
    cards: [],
    progress: {},
    deleted: [{ id, at: DEPOIS }],
  };
  const resultado = registrarRespostaDoSimulado(removido, SIMULADO, 0, false, addDays(HOJE, 1), DEPOIS);
  assert.equal(resultado.incluido, false);
  assert.equal(resultado.criado, false);
  assert.equal(resultado.state, removido);
  assert.equal(resultado.state.cards.length, 0);
});

test('cartão arquivado continua fora da revisão mesmo com novo erro no simulado', () => {
  const primeiro = registrarRespostaDoSimulado(estadoVazio(), SIMULADO, 0, false, HOJE, AGORA);
  const id = idDoCartaoDoSimulado(SIMULADO, 0);
  const arquivado = {
    ...primeiro.state,
    ocultos: { [id]: { at: DEPOIS, oculto: true } },
  };
  const resultado = registrarRespostaDoSimulado(arquivado, SIMULADO, 0, false, addDays(HOJE, 1), DEPOIS);
  assert.equal(resultado.incluido, false);
  assert.equal(resultado.state, arquivado);
  assert.equal(resultado.state.progress[id]?.misses, 1);
});

test('questão sem explicação guarda só o gabarito e questão inexistente não altera o estado', () => {
  const base = estadoVazio();
  const semExplicacao = registrarRespostaDoSimulado(base, SIMULADO, 1, false, HOJE, AGORA);
  const card = semExplicacao.state.cards[0]!;
  assert.equal(card.pergunta, 'Qual é a capital de Minas Gerais?');
  assert.deepEqual(card.alternativas, ['São Paulo', 'Belo Horizonte']);
  assert.equal(card.correta, 1);
  assert.equal(card.resposta, 'Resposta correta: B) Belo Horizonte');
  assert.equal(card.numero, 'Q2');
  assert.equal(idDoCartaoDoSimulado(SIMULADO, 1), card.id);

  const invalida = registrarRespostaDoSimulado(base, SIMULADO, 99, false, HOJE, AGORA);
  assert.equal(invalida.incluido, false);
  assert.equal(invalida.state, base);
});
