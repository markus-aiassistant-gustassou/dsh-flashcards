import { test } from 'node:test';
import assert from 'node:assert';
import { enunciadoDaQuestaoAtiva, type EntradaEnunciadoAtivo } from '../src/client/lib/enunciado-ativo.ts';
import type { Flashcard, SimuladoState } from '../src/client/types.ts';
import type { SimuladoCustom } from '../src/shared/simulado-custom.ts';

function cartao(parcial: Partial<Flashcard>): Flashcard {
  return {
    id: 'q1',
    numero: 'Q1',
    materia: 'Matemática',
    tema: 'Porcentagem',
    tag: '',
    pergunta: 'Quanto é 20% de 150?',
    resposta: '30',
    dica: '',
    dica2: '',
    ...parcial,
  };
}

const MINI: SimuladoState = {
  itens: ['q1'],
  indice: 0,
  fase: 'pergunta',
  restante: 150,
  duracao: 150,
  esgotado: false,
  respostas: [],
  semente: 1,
  filtros: { materia: '', area: '', status: 'todos', tema: '' },
  livre: false,
};

const CUSTOM: SimuladoCustom = {
  version: 1,
  id: 'sim-teste',
  titulo: 'Simulado de teste',
  criadoEm: '2026-12-17T15:00:00.000Z',
  questoes: [
    { enunciado: 'Quanto é metade de 80?', alternativas: ['20', '40'], correta: 1, explicacao: 'Metade de 80 é 40.' },
  ],
};

function entrada(parcial: Partial<EntradaEnunciadoAtivo>): EntradaEnunciadoAtivo {
  return {
    simulado: null,
    simuladoMinimizado: false,
    customAberto: false,
    customMinimizado: false,
    customSimulado: null,
    customTentativa: null,
    cards: [],
    cardDia: null,
    lacunasVisiveis: false,
    diaRevelado: false,
    ...parcial,
  };
}

test('na fila do dia, lacuna escondida antes de revelar e aberta depois de revelar', () => {
  const dia = cartao({ pergunta: 'A capital é [[Brasília]].' });
  const antes = enunciadoDaQuestaoAtiva(entrada({ cardDia: dia }));
  assert.equal(antes?.mostrarLacunas, false);
  assert.equal(antes?.usarLacunas, true);
  assert.equal(antes?.texto, 'A capital é [[Brasília]].');

  const depois = enunciadoDaQuestaoAtiva(entrada({ cardDia: dia, diaRevelado: true }));
  assert.equal(depois?.mostrarLacunas, true);

  const lacunasForcadas = enunciadoDaQuestaoAtiva(entrada({ cardDia: dia, lacunasVisiveis: true }));
  assert.equal(lacunasForcadas?.mostrarLacunas, true);
});

test('a imagem do cartão do dia acompanha o enunciado ativo', () => {
  const imagem = { id: 'img1', alt: 'gráfico de barras', mediaType: 'image/png', width: 800, height: 600 };
  const ativo = enunciadoDaQuestaoAtiva(entrada({ cardDia: cartao({ imagem }) }));
  assert.deepEqual(ativo?.imagem, imagem);
});

test('sem cartão do dia, não há enunciado ativo', () => {
  assert.equal(enunciadoDaQuestaoAtiva(entrada({})), null);
});

test('no mini simulado, vale o cartão apontado pelo índice e a fase manda nas lacunas', () => {
  const cards = [cartao({ id: 'q9', pergunta: 'Pergunta do mini [[escondido]].' })];
  const itens = [{ ...MINI, itens: ['q9'] }];
  const perguntando = enunciadoDaQuestaoAtiva(entrada({ simulado: itens[0] as SimuladoState, cards }));
  assert.equal(perguntando?.texto, 'Pergunta do mini [[escondido]].');
  assert.equal(perguntando?.mostrarLacunas, false);
  assert.equal(perguntando?.usarLacunas, true);

  const revelado = enunciadoDaQuestaoAtiva(entrada({
    simulado: { ...MINI, itens: ['q9'], fase: 'revelado' },
    cards,
  }));
  assert.equal(revelado?.mostrarLacunas, true);
});

test('mini simulado minimizado, em resumo ou com cartão removido não tem enunciado ativo', () => {
  const cards = [cartao({ id: 'q1' })];
  assert.equal(enunciadoDaQuestaoAtiva(entrada({ simulado: MINI, simuladoMinimizado: true, cards })), null);
  assert.equal(enunciadoDaQuestaoAtiva(entrada({ simulado: { ...MINI, fase: 'resumo' }, cards })), null);
  assert.equal(enunciadoDaQuestaoAtiva(entrada({ simulado: { ...MINI, itens: ['sumiu'] }, cards })), null);
});

test('no simulado do chat, o enunciado é simples e some ao minimizar ou resumir', () => {
  const tentativa = { indice: 0, selecionada: null, fase: 'respondendo' as const, respostas: [] };
  const ativo = enunciadoDaQuestaoAtiva(entrada({
    customAberto: true,
    customSimulado: CUSTOM,
    customTentativa: tentativa,
  }));
  assert.equal(ativo?.texto, 'Quanto é metade de 80?');
  assert.equal(ativo?.usarLacunas, false);
  assert.equal(ativo?.imagem, null);

  const corrigida = enunciadoDaQuestaoAtiva(entrada({
    customAberto: true,
    customSimulado: CUSTOM,
    customTentativa: { ...tentativa, fase: 'corrigida' as const },
  }));
  assert.equal(corrigida?.texto, 'Quanto é metade de 80?');

  assert.equal(enunciadoDaQuestaoAtiva(entrada({
    customAberto: true,
    customMinimizado: true,
    customSimulado: CUSTOM,
    customTentativa: tentativa,
  })), null);
  assert.equal(enunciadoDaQuestaoAtiva(entrada({
    customAberto: true,
    customSimulado: CUSTOM,
    customTentativa: { ...tentativa, fase: 'resumo' as const },
  })), null);
  assert.equal(enunciadoDaQuestaoAtiva(entrada({
    customAberto: true,
    customSimulado: CUSTOM,
    customTentativa: { indice: 5, selecionada: null, fase: 'respondendo' as const, respostas: [] },
  })), null);
});

test('o mini simulado tem prioridade sobre a fila do dia', () => {
  const ativo = enunciadoDaQuestaoAtiva(entrada({
    simulado: MINI,
    cards: [cartao({ id: 'q1', pergunta: 'Do mini.' })],
    cardDia: cartao({ id: 'q2', pergunta: 'Do dia.' }),
  }));
  assert.equal(ativo?.texto, 'Do mini.');
});
