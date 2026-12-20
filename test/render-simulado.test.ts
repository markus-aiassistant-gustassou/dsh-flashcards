import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import { estadoVazio, HOJE, montar, montarTudo } from './helpers/render-panel.ts';
import { noRaiz, texto } from './helpers/render-tree.ts';

const SIM_ATIVO = {
  itens: ['q3', 'q27'],
  indice: 0,
  fase: 'pergunta',
  restante: 150,
  duracao: 150,
  esgotado: false,
  respostas: [],
  semente: 1,
};

test('a caixa do mini-simulado oferece quantidade e tempo', () => {
  const textoRender = texto(montar(estadoVazio, { sim: { caixaSimulado: true } }));
  assert.match(textoRender, /Mini-simulado/);
  assert.match(textoRender, /Questões/);
  assert.match(textoRender, /Tempo por item/);
  assert.match(textoRender, /Começar/);
  assert.match(textoRender, /2,5 min/);
});

test('o item em andamento mostra relógio e a pergunta', () => {
  const textoRender = texto(montar(estadoVazio, { sim: { simulado: SIM_ATIVO } }));
  assert.match(textoRender, /Mini-simulado · 1 de 2/);
  assert.match(textoRender, /2:30/);
  assert.match(textoRender, /Heloisa vai criar uma senha/);
  assert.match(textoRender, /Mostrar resposta/);
  assert.match(textoRender, /Pular/);
});

test('o cabeçalho do simulado mostra o tema escolhido', () => {
  const textoRender = texto(montar(estadoVazio, {
    sim: {
      simulado: {
        ...SIM_ATIVO,
        filtros: { materia: '', area: '', status: 'todos', tema: 'Tema só do cabeçalho' },
      },
    },
  }));
  assert.match(textoRender, /Tema só do cabeçalho/);
});

test('a lista de perguntas futuras fica escondida no mini-simulado', () => {
  const estado = { ...estadoVazio, progress: { q3: { nextDue: addDays(HOJE, 5) } } };
  const textoRender = texto(montar(estado, { sim: { simulado: SIM_ATIVO } }));
  assert.doesNotMatch(textoRender, /Perguntas futuras/);
});

test('revelado, o simulado pede a marcação', () => {
  const textoRender = texto(montar(estadoVazio, {
    sim: { simulado: { ...SIM_ATIVO, fase: 'revelado', restante: 120 } },
  }));
  assert.match(textoRender, /Como foi\?/);
  assert.match(textoRender, /Acertei/);
  assert.match(textoRender, /Lacuna/);
  assert.match(textoRender, /2:00/);
});

test('revelado, o mini simulado oferece Isso foi um chute ao lado de Acertei', () => {
  const textoRender = texto(montar(estadoVazio, {
    sim: { simulado: { ...SIM_ATIVO, fase: 'revelado', restante: 120 } },
  }));
  assert.match(textoRender, /Acertei/);
  assert.match(textoRender, /Isso foi um chute/);
  assert.equal(textoRender.includes('Chutei'), false, 'o chute não deveria aparecer também como motivo genérico');
});

test('marcado, o simulado oferece a próxima questão', () => {
  const textoRender = texto(montar(estadoVazio, {
    sim: {
      simulado: { ...SIM_ATIVO, fase: 'marcado', respostas: [{ cardId: 'q3', ok: true, causa: '', segundos: 30 }] },
    },
  }));
  assert.match(textoRender, /Próxima questão/);
});

test('o resumo do simulado mostra os totais', () => {
  const textoRender = texto(montar(estadoVazio, {
    sim: {
      simulado: {
        ...SIM_ATIVO,
        fase: 'resumo',
        respostas: [
          { cardId: 'q3', ok: true, causa: '', segundos: 60, esgotado: false },
          { cardId: 'q27', ok: null, causa: '', segundos: 90, esgotado: true },
        ],
      },
    },
  }));
  assert.match(textoRender, /Simulado concluído/);
  assert.match(textoRender, /1 acerto/);
  assert.match(textoRender, /1 pulada/);
  assert.match(textoRender, /2:30 no total/);
  assert.match(textoRender, /Novo simulado/);
});

test('o diagnóstico aparece na seção Temas e a pior matéria no resumo', () => {
  const estado = { ...estadoVazio, progress: { q3: { misses: 1, at: 't1' } } };
  const textoRender = texto(montar(estado));
  assert.match(textoRender, /Diagnóstico por matéria/);
  assert.match(textoRender, /pior: Matemática 0%/);
  assert.match(textoRender, /sem dados/);
});

test('o painel é centralizado no desktop sem mudar o celular', () => {
  const { arvore } = montarTudo(estadoVazio);
  const estilo = noRaiz(arvore).props.style as Record<string, unknown>;
  assert.equal(estilo.marginLeft, 'auto');
  assert.equal(estilo.marginRight, 'auto');
  assert.equal(estilo.maxWidth, 1180);
});
