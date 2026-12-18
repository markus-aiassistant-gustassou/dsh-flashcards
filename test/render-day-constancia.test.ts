import { test } from 'node:test';
import assert from 'node:assert';
import { addDays } from '../src/shared/logic.ts';
import { estadoVazio, HOJE, montar, montarTudo } from './helpers/render-panel.ts';
import { acharProps, acharTipo, noRaiz, texto } from './helpers/render-tree.ts';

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

function estadoTudoEmDia(extras: Record<string, unknown> = {}) {
  const progress: Record<string, unknown> = {};
  for (const id of ['q3', 'q27', 'q28', 'q30', 'q35', 'q38', 'q40', 'q43', 'q49', 'q52', 'q55']) {
    progress[id] = { answeredOn: HOJE, nextDue: '2027-01-10', stage: 1, hits: 1 };
  }
  return { ...estadoVazio, progress, ...extras };
}

test('o bloco do dia oferece adiantar uma revisão e abrir o simulado', () => {
  const textoRender = texto(montar(estadoTudoEmDia()));
  assert.match(textoRender, /Adiantar 1 revisão/);
  assert.match(textoRender, /Abrir mini-simulado/);
  assert.doesNotMatch(textoRender, /use o cartão de amanhã quando ele aparecer/);
});

test('o filtro de cartões travados se chama Empacados', () => {
  const textoRender = texto(montar(estadoVazio));
  assert.match(textoRender, /Empacados/);
  assert.doesNotMatch(textoRender, /Empacotados/);
});

test('a caixa do simulado oferece matéria, área, foco e treino livre', () => {
  const estado = {
    ...estadoVazio,
    progress: { q3: { misses: 2, at: 't1' }, q27: { misses: 1, at: 't1' } },
    themes: {
      'analise-combinatoria-principio-multiplicativo': {
        label: 'Análise combinatória - princípio multiplicativo',
        level: 0, hits: 0, misses: 2, at: 't1',
      },
    },
  };
  const textoRender = texto(montar(estado, {
    sim: { caixaSimulado: true },
    ui: { busca: 'x', statusFiltro: 'todos' },
  }));
  assert.match(textoRender, /Área/);
  assert.match(textoRender, /Matéria/);
  assert.match(textoRender, /Foco/);
  assert.match(textoRender, /Só atenção/);
  assert.match(textoRender, /Só empacados/);
  assert.match(textoRender, /Treino livre \(não mexe na agenda\)/);
});

test('a bateria em treino livre avisa que nada foi gravado', () => {
  const textoRender = texto(montar(estadoVazio, {
    sim: { simulado: {
      ...SIM_ATIVO,
      fase: 'resumo',
      livre: true,
      filtros: { materia: 'Matemática', area: '', status: 'todos' },
      respostas: [{ cardId: 'q3', ok: true, causa: '', segundos: 60 }],
    } },
  }));
  assert.match(textoRender, /Matemática · treino livre/);
  assert.match(textoRender, /Modo treino livre/);
});

test('a faixa de constância mostra volume, sequência e o alternador', () => {
  const hoje = HOJE;
  const ontem = addDays(hoje, -1);
  const textoRender = texto(montar({
    ...estadoVazio,
    daily: { [hoje]: ['q3', 'q27'], [ontem]: ['q3'] },
  }));
  assert.match(textoRender, /Constância · 3 revisões em 30 dias/);
  assert.match(textoRender, /sequência de 2 dias/);
  assert.match(textoRender, /30/);
  assert.match(textoRender, /60/);

  const texto60 = texto(montar({
    ...estadoVazio,
    daily: { [hoje]: ['q3'] },
  }, { sim: { faixaDias: 60 } }));
  assert.match(texto60, /Constância · 1 revisão em 60 dias/);
});

test('sem histórico, a faixa explica em vez de desenhar zeros', () => {
  const { arvore } = montarTudo(estadoVazio);
  assert.match(texto(arvore), /As marcas começam/);
  const resumos = acharProps(arvore, 'aria-label')
    .filter((valor) => typeof valor === 'string' && valor.startsWith('Últimos '));
  assert.deepEqual(resumos, [], 'sem histórico não deveria desenhar a barra');
});

test('o modo local avisa que não há disco nem backup', () => {
  const textoRender = texto(montar(estadoVazio, { host: { saved: 'local' } }));
  assert.match(textoRender, /O disco não respondeu/);
  assert.match(textoRender, /Nada está sendo gravado/);

  const comDisco = texto(montar(estadoVazio, { host: { saved: 'disk' } }));
  assert.doesNotMatch(comDisco, /O disco não respondeu/);
});

test('sem cópia local, o rodapé e o aviso dizem que é só nesta sessão', () => {
  const arvore = montar(
    { version: 3, progress: {}, cards: [], deleted: [], themes: {}, daily: {} },
    { host: { saved: 'local' }, sources: { localSaveOk: false } },
  );
  const conteudo = texto(arvore);
  assert.match(conteudo, /só nesta sessão/);
  assert.match(conteudo, /recusou guardar a cópia local/);
});

test('o painel traz foco visível e o atributo próprio', () => {
  const arvore = montar({ version: 3, progress: {}, cards: [], deleted: [], themes: {}, daily: {} });
  const estilo = acharTipo(arvore, 'style');
  assert.ok(estilo, 'falta o estilo de foco');
  assert.match(estilo.children.join(''), /focus-visible/);
  assert.equal(noRaiz(arvore).props['data-flashcards-panel'], '');
});

test('a caixa de fontes lista os domínios, o campo e as tentativas bloqueadas', () => {
  const conteudo = texto(montar(estadoVazio, {
    host: { modeLoaded: true },
    sources: {
      sourcesEnabled: true,
      allowedDomains: ['exemplo.com.br', 'foo.com'],
      allowSourceRequests: true,
      sourcesBlocked: [{ host: 'google.com', count: 2 }],
    },
  }));
  assert.match(conteudo, /Fontes de consulta/);
  assert.match(conteudo, /2 domínios/);
  assert.match(conteudo, /Mostrar domínios/);
  assert.match(conteudo, /exemplo\.com\.br/);
  assert.match(conteudo, /foo\.com/);
  assert.match(conteudo, /A trava está ligada/);
  assert.match(conteudo, /Vale para subdomínios/);
  assert.match(conteudo, /O agente pode pedir a liberação de um site pelo chat/);
  assert.match(conteudo, /Tentativas bloqueadas \(1\)/);
  assert.match(conteudo, /google\.com/);
  assert.match(conteudo, /2 tentativas/);
  assert.match(conteudo, /Liberar/);
});

test('sem domínio, a caixa de fontes avisa que nada pode ser aberto', () => {
  const conteudo = texto(montar(estadoVazio, {
    host: { modeLoaded: true },
    sources: { sourcesEnabled: true, allowedDomains: [] },
  }));
  assert.match(conteudo, /0 domínios/);
  assert.match(conteudo, /lista está vazia/);
  assert.match(conteudo, /Nenhum domínio na lista/);
});

test('com a trava desligada, a caixa de fontes diz que a lista continua guardada', () => {
  const conteudo = texto(montar(estadoVazio, {
    host: { modeLoaded: true },
    sources: { sourcesEnabled: false, allowedDomains: ['exemplo.com.br'] },
  }));
  assert.match(conteudo, /Desligada: o agente pode abrir qualquer site/);
  assert.match(conteudo, /exemplo\.com\.br/);
  assert.doesNotMatch(conteudo, /lista está vazia/);
});
