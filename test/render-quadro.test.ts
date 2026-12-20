import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import { estadoVazio, HOJE, montar, montarTudo } from './helpers/render-panel.ts';
import {
  acharBotao,
  acharPorProp,
  acharTipo,
  acharTodos,
  isElement,
  texto,
} from './helpers/render-tree.ts';

function montarComQuadro(estado: unknown = estadoVazio, aberto = true) {
  return montar(estado, { quadro: { aberto } });
}

/** Textos e o canvas na ordem em que aparecem na árvore, para fixar a posição de cada fileira. */
function ordemDosMarcadores(no: unknown, marcadores: string[] = []): string[] {
  if (Array.isArray(no)) {
    for (const filho of no) ordemDosMarcadores(filho, marcadores);
    return marcadores;
  }
  if (!isElement(no)) {
    if (typeof no === 'string' || typeof no === 'number') marcadores.push(String(no));
    return marcadores;
  }
  if (no.type === 'canvas') marcadores.push('(canvas)');
  for (const filho of no.children) ordemDosMarcadores(filho, marcadores);
  return marcadores;
}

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

const SIMULADO_CUSTOM = {
  version: 1,
  id: 'sim-teste',
  titulo: 'Simulado de teste',
  criadoEm: '2026-12-17T15:00:00.000Z',
  questoes: [
    {
      enunciado: 'Quanto é 20% de 150?',
      alternativas: ['Vinte', 'Vinte e cinco', 'Trinta'],
      correta: 2,
      explicacao: 'Vinte por cento de 150 é 30.',
    },
  ],
};

const CUSTOM_ABERTO = {
  simulado: SIMULADO_CUSTOM,
  aberto: true,
  carregando: false,
  tentativa: { indice: 0, selecionada: null, fase: 'respondendo', respostas: [] },
  iniciandoChat: false,
};

test('fechado por padrão, o cartão do dia oferece abrir o quadro e não mostra o quadro', () => {
  const arvore = montar(estadoVazio);
  assert.ok(acharBotao(arvore, 'Abrir quadro'), 'falta o botão de abrir o quadro');
  assert.equal(acharPorProp(arvore, 'data-quadro', ''), null);
  assert.doesNotMatch(texto(arvore), /Quadro de anotações/);
});

test('depois de revelar, o cartão do dia continua com o botão do quadro', () => {
  const arvore = montar(estadoVazio, { base: { revealed: true } });
  assert.ok(acharBotao(arvore, 'Abrir quadro'), 'o botão do quadro sumiu depois de revelar');
});

test('com o quadro aberto, os controles aparecem e o botão vira fechar quadro', () => {
  const arvore = montarComQuadro();
  const conteudo = texto(arvore);
  assert.match(conteudo, /Quadro de anotações/);
  assert.match(conteudo, /Escreva com o dedo/);
  assert.ok(acharBotao(arvore, 'Fechar quadro'));
  assert.equal(acharBotao(arvore, 'Abrir quadro'), null);
  assert.ok(acharBotao(arvore, 'Desfazer'));
  assert.ok(acharBotao(arvore, 'Limpar quadro'));
  assert.ok(acharBotao(arvore, 'Minimizar'));
  const quadro = acharPorProp(arvore, 'data-quadro', '');
  assert.ok(quadro, 'falta o quadro');
  assert.equal(acharBotao(quadro, 'Fechar'), null, 'o botão Fechar do quadro não deveria existir');
  assert.equal(acharPorProp(arvore, 'data-quadro-minimizado', ''), null, 'sem minimizar não há barrinha');
});

test('o quadro oferece limpar ao trocar de questão como botão desmarcado por padrão', () => {
  const arvore = montarComQuadro();
  const quadro = acharPorProp(arvore, 'data-quadro', '');
  assert.ok(quadro, 'falta o quadro');
  const botao = acharBotao(quadro, 'Limpar ao trocar de questão');
  assert.ok(botao, 'falta o botão Limpar ao trocar de questão');
  assert.equal(botao.props['aria-pressed'], false);
  assert.equal(typeof botao.props.onClick, 'function');
  const caixas = acharTodos(quadro, (no) => no.type === 'input' && no.props.type === 'checkbox');
  assert.equal(caixas.length, 0);
});

test('o quadro oferece enunciado fixo ligado por padrão e desmarcado quando desligado', () => {
  const ligado = montarComQuadro();
  const quadroLigado = acharPorProp(ligado, 'data-quadro', '');
  assert.ok(quadroLigado, 'falta o quadro');
  const botaoLigado = acharBotao(quadroLigado, 'Enunciado fixo');
  assert.ok(botaoLigado, 'falta o botão Enunciado fixo');
  assert.equal(botaoLigado.props['aria-pressed'], true);

  const desligado = montar(estadoVazio, { quadro: { aberto: true, enunciadoFixo: false } });
  const quadroDesligado = acharPorProp(desligado, 'data-quadro', '');
  assert.ok(quadroDesligado, 'falta o quadro desligado');
  const botaoDesligado = acharBotao(quadroDesligado, 'Enunciado fixo');
  assert.ok(botaoDesligado, 'falta o botão Enunciado fixo desligado');
  assert.equal(botaoDesligado.props['aria-pressed'], false);
  assert.equal(typeof botaoDesligado.props.onClick, 'function');
});

test('o quadro oferece as cores do pincel e marca a cor escolhida', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true, cor: 'azul' } });
  for (const nome of ['Tinta', 'Azul', 'Vermelho', 'Verde']) {
    assert.ok(acharBotao(arvore, nome), 'falta o botão de cor: ' + nome);
  }
  assert.equal(acharBotao(arvore, 'Azul')?.props['aria-pressed'], true);
  assert.equal(acharBotao(arvore, 'Tinta')?.props['aria-pressed'], false);
  assert.equal(acharBotao(arvore, 'Vermelho')?.props['aria-pressed'], false);
  assert.equal(acharBotao(arvore, 'Verde')?.props['aria-pressed'], false);
});

test('a fileira de escrever, limpar, desfazer, limpar quadro e minimizar fica acima do quadro e a de cores fica abaixo', () => {
  const arvore = montarComQuadro();
  const quadro = acharPorProp(arvore, 'data-quadro', '');
  assert.ok(quadro, 'falta o quadro');
  const ordem = ordemDosMarcadores(quadro);
  const posicao = (marcador: string): number => ordem.indexOf(marcador);
  const canvas = posicao('(canvas)');
  assert.ok(canvas > 0, 'falta o canvas do quadro');
  for (const rotulo of ['Escrever', 'Limpar ao trocar de questão', 'Enunciado fixo', 'Desfazer', 'Limpar quadro', 'Minimizar']) {
    assert.ok(posicao(rotulo) >= 0, 'falta o botão: ' + rotulo);
    assert.ok(posicao(rotulo) < canvas, rotulo + ' deveria ficar acima do quadro');
  }
  for (const rotulo of ['Tinta', 'Azul', 'Vermelho', 'Verde']) {
    assert.ok(posicao(rotulo) >= 0, 'falta o botão: ' + rotulo);
    assert.ok(posicao(rotulo) > canvas, rotulo + ' deveria ficar abaixo do quadro');
  }
  assert.equal(posicao('Mover tela'), -1, 'o botão Mover tela não deveria existir');
  assert.equal(posicao('Fechar'), -1, 'o botão Fechar do quadro não deveria existir');
});

test('minimizado, o quadro vira uma barrinha reabrível sem canvas', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true, minimizado: true } });
  const barrinha = acharPorProp(arvore, 'data-quadro-minimizado', '');
  assert.ok(barrinha, 'falta a barrinha do quadro minimizado');
  assert.match(texto(barrinha), /Quadro de anotações/);
  const reabrir = acharBotao(barrinha, 'Abrir quadro');
  assert.ok(reabrir, 'falta o botão de reabrir na barrinha');
  assert.equal(typeof reabrir.props.onClick, 'function');
  assert.equal(acharTipo(arvore, 'canvas'), null, 'minimizado não deveria ter canvas');
  assert.equal(acharBotao(barrinha, 'Minimizar'), null, 'a barrinha não precisa do botão Minimizar');
});

test('o canvas aceita toque sem rolar a página e tem rótulo acessível', () => {
  const arvore = montarComQuadro();
  const canvas = acharTipo(arvore, 'canvas');
  assert.ok(canvas, 'falta o canvas do quadro');
  assert.equal(canvas.props['aria-label'], 'Área do quadro para escrever com o dedo');
  const estilo = canvas.props.style as Record<string, unknown>;
  assert.equal(estilo.touchAction, 'none');
  assert.equal(typeof canvas.props.onPointerDown, 'function');
  assert.equal(typeof canvas.props.onPointerMove, 'function');
  assert.equal(typeof canvas.props.onPointerUp, 'function');
  assert.equal(typeof canvas.props.onPointerCancel, 'function');
});

test('o quadro tem uma folha alta dentro de uma área de rolagem interna', () => {
  const arvore = montarComQuadro();
  const rolagem = acharPorProp(arvore, 'data-quadro-rolagem', '');
  assert.ok(rolagem, 'falta a área de rolagem do quadro');
  const estiloRolagem = rolagem.props.style as Record<string, unknown>;
  assert.equal(estiloRolagem.overflowY, 'auto');
  assert.equal(estiloRolagem.height, 'clamp(320px, 60vh, 640px)');
  const canvas = acharTipo(arvore, 'canvas');
  assert.ok(canvas, 'falta o canvas do quadro');
  const estiloCanvas = canvas.props.style as Record<string, unknown>;
  assert.equal(estiloCanvas.height, '1200px');
});

test('a área de rolagem do quadro pode receber foco e mostra o foco visível', () => {
  const arvore = montarComQuadro();
  const rolagem = acharPorProp(arvore, 'data-quadro-rolagem', '');
  assert.ok(rolagem, 'falta a área de rolagem do quadro');
  assert.equal(rolagem.props.role, 'region');
  assert.equal(rolagem.props.tabIndex, 0);
  assert.equal(rolagem.props['aria-label'], 'Área de rolagem do quadro');
  const estilo = acharTipo(arvore, 'style');
  const css = (estilo ? estilo.children : [])
    .filter((filho): filho is string => typeof filho === 'string')
    .join('');
  assert.match(css, /\[data-flashcards-panel\] \[data-quadro-rolagem\]:focus-visible\{/);
});

test('com Escrever desmarcado, o toque rola a folha sem desenhar', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true, ferramenta: 'mover' } });
  const escrever = acharBotao(arvore, 'Escrever');
  assert.ok(escrever, 'falta o botão Escrever');
  assert.equal(escrever.props['aria-pressed'], false);
  assert.equal(typeof escrever.props.onClick, 'function');
  assert.equal(acharBotao(arvore, 'Mover tela'), null, 'o botão Mover tela não deveria existir');

  const canvas = acharTipo(arvore, 'canvas');
  assert.ok(canvas, 'falta o canvas do quadro');
  const estilo = canvas.props.style as Record<string, unknown>;
  assert.equal(estilo.touchAction, 'pan-y');
  assert.equal(estilo.cursor, 'grab');
  assert.equal(canvas.props['aria-label'], 'Área do quadro para rolar e alcançar mais espaço');

  let impediu = false;
  const evento = {
    pointerType: 'touch',
    pointerId: 1,
    button: 0,
    clientX: 30,
    clientY: 30,
    preventDefault() { impediu = true; },
    currentTarget: {
      getBoundingClientRect() { return { left: 0, top: 0, width: 200, height: 1200 }; },
      setPointerCapture() { throw new Error('não deveria capturar o toque com Escrever desmarcado'); },
    },
  };
  (canvas.props.onPointerDown as (evento: unknown) => void)(evento);
  assert.equal(impediu, false);
});

test('em Escrever o canvas continua desenhando e não rola a página', () => {
  const arvore = montar(estadoVazio, { quadro: { aberto: true, ferramenta: 'escrever' } });
  const escrever = acharBotao(arvore, 'Escrever');
  assert.equal(escrever?.props['aria-pressed'], true);
  assert.equal(acharBotao(arvore, 'Mover tela'), null, 'o botão Mover tela não deveria existir');
  const canvas = acharTipo(arvore, 'canvas');
  assert.ok(canvas, 'falta o canvas do quadro');
  const estilo = canvas.props.style as Record<string, unknown>;
  assert.equal(estilo.touchAction, 'none');
  assert.equal(estilo.cursor, 'crosshair');
  assert.equal(canvas.props['aria-label'], 'Área do quadro para escrever com o dedo');
});

test('o quadro aparece depois da questão ativa e antes das seções seguintes', () => {
  const estado = {
    ...estadoVazio,
    progress: { q27: { stage: 1, nextDue: addDays(HOJE, 5), hits: 1, misses: 0 } },
  };
  const conteudo = texto(montarComQuadro(estado));
  const pergunta = conteudo.indexOf('Confirmar resposta');
  const quadro = conteudo.indexOf('Quadro de anotações');
  const futuras = conteudo.indexOf('Perguntas futuras');
  assert.ok(pergunta >= 0, 'faltou o cartão da pergunta');
  assert.ok(quadro > pergunta, 'o quadro deveria ficar abaixo da questão');
  assert.ok(futuras > quadro, 'o quadro deveria ficar antes das perguntas futuras');
});

test('no mini-simulado e no simulado do chat, o quadro nasce minimizado em barrinha e sem botão próprio', () => {
  const mini = montar(estadoVazio, { sim: { simulado: SIM_ATIVO } });
  const barrinhaMini = acharPorProp(mini, 'data-quadro-minimizado', '');
  assert.ok(barrinhaMini, 'falta a barrinha do quadro no mini-simulado');
  assert.ok(acharBotao(barrinhaMini, 'Abrir quadro'), 'falta reabrir na barrinha do mini-simulado');
  assert.equal(acharTipo(mini, 'canvas'), null, 'o quadro deveria nascer minimizado no mini-simulado');
  const miniExpandido = montar(estadoVazio, {
    sim: { simulado: SIM_ATIVO },
    quadro: { aberto: true, minimizado: false },
  });
  assert.match(texto(miniExpandido), /Quadro de anotações/);
  assert.equal(acharBotao(miniExpandido, 'Abrir quadro'), null, 'o mini-simulado não deveria ter botão de quadro');
  assert.equal(acharBotao(miniExpandido, 'Fechar quadro'), null, 'o mini-simulado não deveria ter botão de fechar o quadro');
  assert.ok(acharBotao(miniExpandido, 'Minimizar'), 'falta Minimizar com o quadro expandido no mini-simulado');

  const custom = montar(estadoVazio, { custom: CUSTOM_ABERTO });
  const barrinhaCustom = acharPorProp(custom, 'data-quadro-minimizado', '');
  assert.ok(barrinhaCustom, 'falta a barrinha do quadro no simulado do chat');
  assert.ok(acharBotao(barrinhaCustom, 'Abrir quadro'), 'falta reabrir na barrinha do simulado do chat');
  assert.equal(acharTipo(custom, 'canvas'), null, 'o quadro deveria nascer minimizado no simulado do chat');
  const customExpandido = montar(estadoVazio, {
    custom: CUSTOM_ABERTO,
    quadro: { aberto: true, minimizado: false },
  });
  assert.match(texto(customExpandido), /Quadro de anotações/);
  assert.equal(acharBotao(customExpandido, 'Abrir quadro'), null, 'o simulado do chat não deveria ter botão de quadro');
  assert.equal(acharBotao(customExpandido, 'Fechar quadro'), null, 'o simulado do chat não deveria ter botão de fechar o quadro');
  assert.ok(acharBotao(customExpandido, 'Minimizar'), 'falta Minimizar com o quadro expandido no simulado do chat');
});

test('o quadro segue o idioma do host', () => {
  const fechado = texto(montarTudo(estadoVazio, { quadro: { aberto: false } }, {}, 'en').arvore);
  assert.match(fechado, /Open board/);
  const aberto = texto(montarTudo(estadoVazio, { quadro: { aberto: true } }, {}, 'en').arvore);
  assert.match(aberto, /Notes board/);
  assert.match(aberto, /Write with your finger/);
});
