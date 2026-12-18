import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar } from './helpers/render-panel.ts';
import { acharBotao, acharPorProp, acharTodos, texto } from './helpers/render-tree.ts';

const FORM_INDEX = 6;
const DRAFT_INDEX = 8;

function draftCom(alternativas: string[], correta: number) {
  return {
    materia: 'Matemática',
    tema: 'Porcentagem',
    tag: 'Matemática - porcentagem',
    pergunta: 'Quanto é 20% de 150?',
    resposta: '30',
    dica: '',
    dica2: '',
    alternativas,
    correta,
    imagem: null,
  };
}

test('o formulário de cartão novo mostra rádio, texto e o botão de acrescentar alternativa', () => {
  const arvore = montar(estadoVazio, {
    [FORM_INDEX]: true,
    [DRAFT_INDEX]: draftCom(['20', '30'], 1),
  });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Alternativas \(marque a correta\)/);
  assert.match(conteudo, /Alternativa A/);
  assert.match(conteudo, /Alternativa B/);

  const radios = acharTodos(arvore, (no) => (
    no.type === 'input' && no.props.type === 'radio' && no.props.name === 'form-alternativa-correta'
  ));
  assert.equal(radios.length, 2);
  assert.equal(radios[0]?.props.checked, false);
  assert.equal(radios[1]?.props.checked, true);
  assert.equal(radios[1]?.props.name, 'form-alternativa-correta');
  assert.equal(radios[1]?.props['aria-label'], 'Marcar alternativa B como correta');
  assert.equal(acharPorProp(arvore, 'aria-label', 'Alternativa A')?.props.value, '20');
  assert.ok(acharBotao(arvore, 'Adicionar alternativa'));
  assert.equal(acharBotao(arvore, 'Remover alternativa A'), null);
  assert.equal(acharBotao(arvore, 'Remover alternativa B'), null);
});

test('o formulário limita a cinco alternativas e mostra remover quando há mais de duas', () => {
  const comCinco = montar(estadoVazio, {
    [FORM_INDEX]: true,
    [DRAFT_INDEX]: draftCom(['20', '25', '30', '35', '40'], 2),
  });
  assert.equal(acharBotao(comCinco, 'Adicionar alternativa'), null);
  assert.ok(acharBotao(comCinco, 'Remover alternativa A'));
  assert.ok(acharBotao(comCinco, 'Remover alternativa E'));
});
