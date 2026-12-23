import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar } from './helpers/render-panel.ts';
import { acharBotao, acharTodos, texto } from './helpers/render-tree.ts';
import type { FakeElement } from './helpers/fake-react.ts';
import { AZUL } from '../src/client/styles.ts';

const SIMULADO = {
  version: 1,
  id: 'sim-teste',
  titulo: 'Simulado de teste',
  criadoEm: '2026-12-17T15:00:00.000Z',
  questoes: [
    {
      enunciado: 'Quanto é 20% de 150?',
      alternativas: ['Vinte', 'Vinte e cinco', 'Trinta', 'Trinta e cinco', 'Quarenta'],
      correta: 2,
      explicacao: 'Vinte por cento de 150 é 30.',
    },
    {
      enunciado: 'Qual é a capital de Minas Gerais?',
      alternativas: ['São Paulo', 'Belo Horizonte'],
      correta: 1,
      explicacao: 'Belo Horizonte é a capital mineira.',
    },
  ],
};

const ABERTO = {
  simulado: SIMULADO,
  aberto: true,
  carregando: false,
  tentativa: { indice: 0, selecionada: null, fase: 'respondendo', respostas: [] },
  iniciandoChat: false,
};

function montarCustom(estado: Record<string, unknown>) {
  return montar(estadoVazio, { custom: estado });
}

function botoes(arvore: unknown): FakeElement[] {
  return acharTodos(arvore, (no) => no.type === 'button');
}

test('o botão Simulado é azul e fica à esquerda de Mini-simulado', () => {
  const arvore = montar(estadoVazio);
  const lista = botoes(arvore);
  const custom = lista.find((botao) => texto(botao) === 'Simulado');
  const mini = lista.find((botao) => texto(botao) === 'Mini-simulado');
  assert.ok(custom, 'falta o botão Simulado');
  assert.ok(mini, 'falta o botão Mini-simulado');
  assert.ok(lista.indexOf(custom) < lista.indexOf(mini), 'Simulado deveria vir antes do mini-simulado');
  assert.equal(custom.props['data-variant'], 'primary');
  const estilo = custom.props.style as Record<string, unknown>;
  assert.equal(estilo.backgroundColor, AZUL);
  assert.equal(mini.props['data-variant'], 'outline');
});

test('sem simulado, a caixa explica que a criação acontece pelo chat', () => {
  const arvore = montarCustom({
    simulado: null, aberto: true, carregando: false, tentativa: null, iniciandoChat: false,
  });
  const textoRender = texto(arvore);
  assert.match(textoRender, /Ainda não há simulado/);
  assert.match(textoRender, /Criar no chat/);
  assert.ok(acharBotao(arvore, 'Criar no chat'));
});

test('a questão mostra todas as alternativas e só habilita a confirmação depois da escolha', () => {
  const semEscolha = montarCustom(ABERTO);
  for (const alternativa of SIMULADO.questoes[0]!.alternativas) {
    assert.ok(texto(semEscolha).includes(alternativa), 'falta a alternativa: ' + alternativa);
  }
  const radios = acharTodos(semEscolha, (no) => no.type === 'input' && no.props.type === 'radio');
  assert.equal(radios.length, 5);
  assert.equal(radios[0]?.props.checked, false);
  const confirmarSem = acharBotao(semEscolha, 'Confirmar resposta');
  assert.ok(confirmarSem);
  assert.equal(confirmarSem.props.disabled, true);

  const comEscolha = montarCustom({
    ...ABERTO,
    tentativa: { indice: 0, selecionada: 2, fase: 'respondendo', respostas: [] },
  });
  const radiosCom = acharTodos(comEscolha, (no) => no.type === 'input' && no.props.type === 'radio');
  assert.equal(radiosCom[2]?.props.checked, true);
  const confirmarCom = acharBotao(comEscolha, 'Confirmar resposta');
  assert.ok(confirmarCom);
  assert.equal(confirmarCom.props.disabled, false);
});

test('depois de confirmar, todas as alternativas continuam visíveis e a correção aparece', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 0,
      selecionada: 0,
      fase: 'corrigida',
      respostas: [{ escolhida: 0, correta: false }],
    },
  });
  const textoRender = texto(arvore);
  for (const alternativa of SIMULADO.questoes[0]!.alternativas) {
    assert.ok(textoRender.includes(alternativa), 'a alternativa sumiu depois da correção: ' + alternativa);
  }
  assert.match(textoRender, /Resposta incorreta\. A correta é C\./);
  assert.match(textoRender, /Vinte por cento de 150 é 30\./);
  assert.match(textoRender, /Próxima questão/);
  const radios = acharTodos(arvore, (no) => no.type === 'input' && no.props.type === 'radio');
  assert.equal(radios.every((radio) => radio.props.disabled === true), true);
  assert.equal(acharBotao(arvore, 'Confirmar resposta'), null);
});

test('na última questão, o botão seguinte vira Ver resultado', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 1,
      selecionada: 1,
      fase: 'corrigida',
      respostas: [
        { escolhida: 2, correta: true },
        { escolhida: 1, correta: true },
      ],
    },
  });
  assert.ok(acharBotao(arvore, 'Ver resultado'));
});

test('o resumo traz acertos, alternativas escolhidas e opção de refazer', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 1,
      selecionada: 0,
      fase: 'resumo',
      respostas: [
        { escolhida: 2, correta: true },
        { escolhida: 0, correta: false },
      ],
    },
  });
  const textoRender = texto(arvore);
  assert.match(textoRender, /Simulado concluído/);
  assert.match(textoRender, /Acertos: 1 de 2 \(50%\)\./);
  assert.match(textoRender, /Sua resposta: C \(certa\)\./);
  assert.match(textoRender, /Sua resposta: A\. A correta: B\./);
  assert.ok(acharBotao(arvore, 'Tentar de novo'));
  assert.ok(acharBotao(arvore, 'Fechar'));
});

test('a questão errada avisa que entrou na revisão diária', () => {
  const errada = {
    ...ABERTO,
    tentativa: {
      indice: 0,
      selecionada: 0,
      fase: 'corrigida',
      respostas: [{ escolhida: 0, correta: false }],
    },
    avisoRevisao: true,
  };
  const arvore = montarCustom(errada);
  assert.match(
    texto(arvore),
    /Questão errada enviada para a revisão diária\./,
  );
  const semAviso = montarCustom({
    ...ABERTO,
    tentativa: errada.tentativa,
  });
  assert.doesNotMatch(texto(semAviso), /enviada para a revisão diária/);
  const certa = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 0,
      selecionada: 2,
      fase: 'corrigida',
      respostas: [{ escolhida: 2, correta: true }],
    },
    avisoRevisao: true,
  });
  assert.doesNotMatch(texto(certa), /enviada para a revisão diária/);
});

test('com o simulado aberto, a linha de ações oferece gerar um novo simulado', () => {
  const arvore = montarCustom(ABERTO);
  assert.ok(acharBotao(arvore, 'Gerar novo simulado'));
  assert.equal(acharBotao(arvore, 'Recomeçar simulado'), null);
});

test('depois da primeira resposta, aparece a opção de recomeçar o mesmo simulado', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 1,
      selecionada: 1,
      fase: 'corrigida',
      respostas: [{ escolhida: 2, correta: true }],
    },
  });
  assert.ok(acharBotao(arvore, 'Recomeçar simulado'));
  assert.ok(acharBotao(arvore, 'Gerar novo simulado'));
});

test('confirmando a geração, a tela pede a confirmação antes de descartar', () => {
  const arvore = montarCustom({ ...ABERTO, confirmandoNovo: true });
  const textoRender = texto(arvore);
  assert.match(textoRender, /Descartar o simulado atual e criar outro no chat\?/);
  assert.ok(acharBotao(arvore, 'Descartar e criar outro'));
  assert.ok(acharBotao(arvore, 'Cancelar'));
  assert.equal(acharBotao(arvore, 'Gerar novo simulado'), null);
});

test('no resumo, gerar novo fica no rodapé, uma vez só, sem duplicar o tentar de novo', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 1,
      selecionada: 0,
      fase: 'resumo',
      respostas: [
        { escolhida: 2, correta: true },
        { escolhida: 0, correta: false },
      ],
    },
  });
  const lista = botoes(arvore).map((botao) => texto(botao));
  assert.equal(lista.filter((rotulo) => rotulo === 'Gerar novo simulado').length, 1);
  assert.equal(acharBotao(arvore, 'Recomeçar simulado'), null);
  assert.ok(acharBotao(arvore, 'Tentar de novo'));
  assert.ok(acharBotao(arvore, 'Fechar'));
  assert.ok(
    lista.indexOf('Gerar novo simulado') > lista.indexOf('Tentar de novo'),
    'gerar novo deveria ficar no rodapé, depois do tentar de novo',
  );
});

test('no resumo, confirmar a geração troca o rodapé pela confirmação', () => {
  const arvore = montarCustom({
    ...ABERTO,
    confirmandoNovo: true,
    tentativa: {
      indice: 1,
      selecionada: 0,
      fase: 'resumo',
      respostas: [
        { escolhida: 2, correta: true },
        { escolhida: 0, correta: false },
      ],
    },
  });
  assert.match(texto(arvore), /Descartar o simulado atual e criar outro no chat\?/);
  assert.ok(acharBotao(arvore, 'Descartar e criar outro'));
  assert.ok(acharBotao(arvore, 'Cancelar'));
  assert.equal(acharBotao(arvore, 'Gerar novo simulado'), null);
  assert.equal(acharBotao(arvore, 'Tentar de novo'), null);
});

test('sem simulado, nenhum botão de gerar novo ou recomeçar aparece', () => {
  const arvore = montarCustom({
    simulado: null, aberto: true, carregando: false, tentativa: null, iniciandoChat: false,
  });
  assert.equal(acharBotao(arvore, 'Gerar novo simulado'), null);
  assert.equal(acharBotao(arvore, 'Recomeçar simulado'), null);
  assert.ok(acharBotao(arvore, 'Criar no chat'));
});

test('com o simulado aberto, a fila do dia e as perguntas futuras somem', () => {
  const textoRender = texto(montarCustom(ABERTO));
  assert.doesNotMatch(textoRender, /Perguntas futuras/);
  assert.match(textoRender, /Fechar simulado/);
});

test('acertando no simulado do chat, Isso foi um chute aparece para contar como erro', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 0,
      selecionada: 2,
      fase: 'corrigida',
      respostas: [{ escolhida: 2, correta: true }],
    },
  });
  const chute = acharBotao(arvore, 'Isso foi um chute');
  assert.ok(chute, 'falta o botão Isso foi um chute depois do acerto');
  assert.equal(typeof chute.props.onClick, 'function');
});

test('depois do chute, a tela conta como erro e esconde o botão', () => {
  const arvore = montarCustom({
    ...ABERTO,
    avisoRevisao: true,
    tentativa: {
      indice: 0,
      selecionada: 2,
      fase: 'corrigida',
      respostas: [{ escolhida: 2, correta: false, chute: true }],
    },
  });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Contada como erro porque foi chute\./);
  assert.match(conteudo, /enviada para a revisão diária/);
  assert.equal(acharBotao(arvore, 'Isso foi um chute'), null);
});

test('no resumo, a resposta de chute aparece como erro com a letra certa', () => {
  const arvore = montarCustom({
    ...ABERTO,
    tentativa: {
      indice: 0,
      selecionada: 2,
      fase: 'resumo',
      respostas: [{ escolhida: 2, correta: false, chute: true }],
    },
  });
  assert.match(texto(arvore), /Chute, contada como erro \(certa: C\)/);
});
