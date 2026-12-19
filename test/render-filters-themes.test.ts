import { test } from 'node:test';
import assert from 'node:assert';
import { estadoVazio, montar, montarTudo } from './helpers/render-panel.ts';
import { acharBotao, acharPorProp, acharTodos, clicar, texto } from './helpers/render-tree.ts';

const TEMA_ANALISE = 'analise-combinatoria-principio-multiplicativo';

test('a pílula de matéria filtra a lista de temas', () => {
  const textoRender = texto(montar(estadoVazio, { ui: { materiaFiltro: 'História' } }));
  assert.match(textoRender, /História antiga - democracia ateniense/);
  assert.equal(/Citologia - vírus e seres acelulares/.test(textoRender), false);
  assert.match(textoRender, /3 de 11 temas/);
});

test('a pílula de atenção mostra só tema com erro e nível baixo', () => {
  const estado = { ...estadoVazio, progress: { q3: { misses: 1, at: 't1' } } };
  const textoRender = texto(montar(estado, { ui: { statusFiltro: 'atencao' } }));
  assert.match(textoRender, /Análise combinatória - princípio multiplicativo/);
  assert.equal(/Citologia - vírus e seres acelulares/.test(textoRender), false);
  assert.match(textoRender, /1 de 11 temas/);
});

test('a busca casa com o nome do tema e com o texto da pergunta', () => {
  const porNome = texto(montar(estadoVazio, { ui: { busca: 'espelho' } }));
  assert.match(porNome, /Óptica geométrica - espelho plano/);
  assert.equal(/Citologia - vírus e seres acelulares/.test(porNome), false);
  const porPergunta = texto(montar(estadoVazio, { ui: { busca: 'bacteriófago' } }));
  assert.match(porPergunta, /Citologia - vírus e seres acelulares/);
  assert.equal(/Óptica geométrica - espelho plano/.test(porPergunta), false);
});

test('busca sem resultado mostra o convite para limpar', () => {
  const textoRender = texto(montar(estadoVazio, { ui: { busca: 'zzz' } }));
  assert.match(textoRender, /Nenhum tema com esses filtros\./);
  assert.match(textoRender, /Limpar filtros/);
});

test('o formulário de mescla aparece no tema escolhido', () => {
  const textoRender = texto(montar(estadoVazio, { ui: { mesclando: TEMA_ANALISE } }));
  assert.match(textoRender, /mesclar em/);
  assert.match(textoRender, /Mesclar/);
  assert.match(textoRender, /escolha o tema/);
  const arvore = montar(estadoVazio, { ui: { mesclando: TEMA_ANALISE } });
  assert.ok(acharPorProp(arvore, 'data-searchable-select', true),
    'a lista de temas deveria usar o seletor pesquisável local');
  assert.equal(acharTodos(arvore, (no) => no.type === 'select').length, 0,
    'não deveria existir select nativo');
});

test('o drill-down lista os cartões do tema', () => {
  const textoRender = texto(montar(estadoVazio, { ui: { detalheTema: TEMA_ANALISE } }));
  assert.match(textoRender, /1 ativo/);
  assert.match(textoRender, /Heloisa vai criar uma senha/);
  assert.match(textoRender, /editar/);
  assert.match(textoRender, /arquivar/);
  assert.match(textoRender, /revisar agora/);
  assert.match(textoRender, /fechar cartões/);
});

test('cada linha com cartão ativo oferece treinar tema com a chave e o rótulo', () => {
  const chamadas: Array<[string, string]> = [];
  const arvore = montar(estadoVazio, {
    ui: { busca: 'Análise combinatória' },
    simActions: {
      treinarTema: (key: string, label: string) => { chamadas.push([key, label]); },
    },
  });
  const botao = acharBotao(arvore, 'treinar tema');
  assert.ok(botao, 'falta o botão de treinar tema');
  assert.equal(botao.props['data-variant'], 'ghost');
  assert.equal(botao.props['data-size'], 'sm');
  clicar(botao);
  assert.deepEqual(chamadas, [[TEMA_ANALISE, 'Análise combinatória - princípio multiplicativo']]);
});

test('um tema sem cartão ativo não mostra o botão de treinar tema', () => {
  const estado = {
    ...estadoVazio,
    ocultos: { q3: { at: 't1', oculto: true } },
    themes: {
      [TEMA_ANALISE]: {
        label: 'Análise combinatória - princípio multiplicativo',
        level: 0, hits: 0, misses: 1, at: 't1',
        causas: { conceito: 0, conta: 0, leitura: 0 },
      },
    },
  };
  const arvore = montar(estado, { ui: { busca: 'Análise combinatória' } });
  assert.equal(acharBotao(arvore, 'treinar tema'), null);
});

test('o formulário de edição abre no cartão escolhido', () => {
  const textoRender = texto(montar(estadoVazio, {
    ui: {
      detalheTema: TEMA_ANALISE,
      editandoCartao: 'q3',
      editDraft: { pergunta: 'Pergunta nova', resposta: 'Resposta nova', dica: '', dica2: '' },
    },
  }));
  assert.match(textoRender, /A resolução para conferir/);
  assert.match(textoRender, /Salvar edição/);
});

test('cartão arquivado sai da lista e aparece em Ver arquivados', () => {
  const estado = {
    ...estadoVazio,
    ocultos: { q3: { at: 't1', oculto: true } },
    themes: {
      [TEMA_ANALISE]: {
        label: 'Análise combinatória - princípio multiplicativo',
        level: 0, hits: 0, misses: 1, at: 't1',
        causas: { conceito: 0, conta: 0, leitura: 0 },
      },
    },
  };
  const fechado = texto(montar(estado, { ui: { detalheTema: TEMA_ANALISE } }));
  assert.match(fechado, /0 ativos · 1 arquivado/);
  assert.match(fechado, /Ver arquivados \(1\)/);
  const aberto = texto(montar(estado, { ui: { detalheTema: TEMA_ANALISE, mostrarArquivados: true } }));
  assert.match(aberto, /Q3 · arquivado/);
  assert.match(aberto, /restaurar/);
});

test('o normalizador de busca ignora acento e caixa', () => {
  const { T } = montarTudo(estadoVazio);
  assert.equal(T.normalizaBusca('Óptica  Geométrica'), 'optica geometrica');
  assert.equal(T.normalizaBusca('ESPELHO PLANO'), 'espelho plano');
});
