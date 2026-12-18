import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { addDays } from '../src/shared/logic.ts';
import { estadoVazio, HOJE, montar, montarConfig, montarTudo } from './helpers/render-panel.ts';
import {
  acharBotao,
  acharEntrada,
  acharPorProp,
  acharTodos,
  clicar,
  noRaiz,
  texto,
} from './helpers/render-tree.ts';

const versaoDoPacote = (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version?: string }).version ?? '';

test('o painel renderiza o cartão do dia e o seletor de revisões por dia', () => {
  const textoRender = texto(montar(estadoVazio));
  assert.match(textoRender, /Revisões por dia/);
  assert.match(textoRender, /8 de 11 pendentes hoje/);
  assert.match(textoRender, /Confirmar resposta/);
  assert.ok(textoRender.includes('v' + versaoDoPacote), 'o painel deve mostrar a versão do pacote');
  assert.match(textoRender, /O que passar do teto/);
});

test('perguntas futuras aparecem com o botão de responder agora', () => {
  const estado = {
    ...estadoVazio,
    progress: { q3: { stage: 1, nextDue: addDays(HOJE, 5), hits: 1, misses: 0 } },
  };
  const arvore = montar(estado);
  const conteudo = texto(arvore);
  assert.match(conteudo, /Perguntas futuras \(1\)/);
  assert.match(conteudo, /em 5 dias/);
  assert.ok(acharBotao(arvore, 'Responder agora'), 'faltou o botão de responder agora');
});

test('pergunta futura respondida hoje mantém a tag e oferece responder agora', () => {
  const estado = {
    ...estadoVazio,
    progress: { q3: { stage: 1, nextDue: addDays(HOJE, 5), hits: 1, misses: 0, answeredOn: HOJE } },
  };
  const arvore = montar(estado);
  assert.match(texto(arvore), /respondida hoje/);
  assert.ok(acharBotao(arvore, 'Responder agora'), 'faltou o botão de responder agora');
});

test('sem perguntas futuras a seção não aparece', () => {
  assert.doesNotMatch(texto(montar(estadoVazio)), /Perguntas futuras/);
});

test('o limite selecionado usa o Pill ativo e os outros ficam inativos', () => {
  const arvore = montar(estadoVazio, { host: { modeLoaded: true, dailyLimit: 10 } });
  const oito = acharBotao(arvore, '8');
  const dez = acharBotao(arvore, '10');
  assert.ok(oito && dez, 'faltam os botões do teto diário');
  assert.equal(oito.props['aria-pressed'], false);
  assert.equal(dez.props['aria-pressed'], true);
});

test('o nome do vestibular configurado aparece no cabeçalho', () => {
  const conteudo = texto(montar(estadoVazio, { host: { modeLoaded: true }, sources: { examName: 'Fuvest' } }));
  assert.match(conteudo, /Revisão de erros do vestibular Fuvest ·/);
});

test('sem nome configurado, o cabeçalho fica só com vestibular', () => {
  const conteudo = texto(montar(estadoVazio, { host: { modeLoaded: true } }));
  assert.match(conteudo, /Revisão de erros do vestibular ·/);
  assert.doesNotMatch(conteudo, /vestibular Fuvest/);
});

test('a pergunta vem antes do envio pelos chats e das fontes', () => {
  const conteudo = texto(montar(estadoVazio, { host: { modeLoaded: true } }));
  const pergunta = conteudo.indexOf('Matemática · Q3');
  const envio = conteudo.indexOf('Envio pelos chats ligado');
  const fontes = conteudo.indexOf('Fontes de consulta');
  assert.ok(pergunta >= 0, 'faltou o cartão da pergunta');
  assert.ok(envio > pergunta, 'o envio pelos chats deveria vir depois da pergunta');
  assert.ok(fontes > envio, 'as fontes de consulta deveriam vir depois do envio');
});

test('o cabeçalho tem o botão que abre as configurações do plugin', () => {
  const chamadas: string[] = [];
  const arvore = montar(estadoVazio, {}, {
    pluginNavigation: { openBundle: (nome: string) => chamadas.push(nome) },
  });
  const botao = acharPorProp(arvore, 'data-plugin-settings-shortcut', true);
  assert.ok(botao, 'o painel deveria ter o atalho de configurações');
  assert.equal(botao.type, 'button');
  assert.equal(botao.props['aria-label'], 'Abrir configurações do plugin');
  const tooltip = acharPorProp(arvore, 'data-tooltip', 'Abrir configurações do plugin');
  assert.ok(tooltip, 'o atalho deveria ter Tooltip com o mesmo rótulo');
  clicar(botao);
  assert.deepEqual(chamadas, ['@local/dsh-flashcards']);
});

test('sem o serviço de navegação, o botão de configurações não estoura', () => {
  const arvore = montar(estadoVazio);
  const botao = acharPorProp(arvore, 'data-plugin-settings-shortcut', true);
  assert.ok(botao, 'o atalho deveria continuar visível');
  assert.doesNotThrow(() => clicar(botao));
});

test('a página do plugin registra a configuração deste bundle', () => {
  const { arvore, opcoes } = montarConfig();
  const opcao = opcoes['plugins.bundle.config'];
  assert.ok(opcao);
  assert.equal(opcao.key, '@local/dsh-flashcards');
  assert.equal(noRaiz(arvore).props['data-plugin-settings'], '');
  const conteudo = texto(arvore);
  assert.match(conteudo, /Configurações do plugin/);
  assert.match(conteudo, /Pasta de estudos/);
  assert.match(conteudo, /Escolher pasta/);
  assert.match(conteudo, /Salvar pasta/);
  assert.match(conteudo, /Nome do vestibular/);
  assert.match(conteudo, /Salvar nome/);
  const nome = acharEntrada(arvore, 'Nome do vestibular');
  assert.ok(nome, 'a página deveria ter o campo do nome do vestibular');
  const entrada = acharEntrada(arvore, 'Pasta de estudos');
  assert.ok(entrada, 'a página deveria ter o campo da pasta de estudos');
  assert.equal(entrada.props.placeholder, '/caminho/da/pasta/de/estudos');
  assert.doesNotMatch(conteudo, /Revisões por dia/);
  assert.ok(acharPorProp(arvore, 'role', 'tablist'), 'a página deveria ter abas nativas');
  const abas = acharTodos(arvore, (no) => no.props.role === 'tab');
  assert.deepEqual(abas.map((aba) => texto(aba)), ['Geral', 'Envio e fontes', 'Backup']);
  const painel = acharPorProp(arvore, 'role', 'tabpanel');
  assert.ok(painel, 'a página deveria ter painel com role tabpanel');
  assert.equal(painel.props.id, 'flashcards-settings-panel-general');
  assert.equal(painel.props['aria-labelledby'], 'flashcards-settings-tab-general');

  const fontes = montarConfig(estadoVazio, { 0: 'sources' }).arvore;
  const textoFontes = texto(fontes);
  assert.match(textoFontes, /Enviar dificuldades e resultados dos chats/);
  assert.match(textoFontes, /Consultar só as fontes de estudo/);
  assert.match(textoFontes, /Permitir que o agente peça a liberação de um site/);
  const switches = acharTodos(fontes, (no) => no.props.role === 'switch');
  assert.equal(switches.length, 3, 'os três booleanos deveriam ser Switch');

  const backup = montarConfig(estadoVazio, { 0: 'backup' }).arvore;
  assert.ok(acharBotao(backup, 'Exportar progresso'), 'falta o botão de exportar progresso');
  assert.ok(acharBotao(backup, 'Exportar cartões (CSV)'), 'falta o botão de CSV');
  assert.ok(acharBotao(backup, 'Importar'), 'falta o botão de importar');
});

test('os controles movidos saíram do painel e viraram estado', () => {
  const conteudo = texto(montar(estadoVazio, { host: { modeLoaded: true } }));
  assert.doesNotMatch(conteudo, /Enviar dificuldades e resultados dos chats/);
  assert.doesNotMatch(conteudo, /Consultar só as fontes de estudo/);
  assert.doesNotMatch(conteudo, /Permitir que o agente peça a liberação de um site/);
  assert.doesNotMatch(conteudo, /Exportar progresso/);
  assert.doesNotMatch(conteudo, /Importar/);
  assert.match(conteudo, /Envio pelos chats ligado/);
  assert.match(conteudo, /A trava está ligada/);
  assert.match(conteudo, /O agente pode pedir a liberação de um site pelo chat/);
  assert.match(conteudo, /Configurações do plugin/);
});

test('os slots usam o namespace de locale e a interface segue o idioma do host', () => {
  const { opcoes, dicionarios, T } = montarTudo(estadoVazio);
  const lateral = opcoes['sidebar.panellist'];
  const principal = opcoes.main;
  const config = opcoes['plugins.bundle.config'];
  assert.ok(lateral && principal && config);
  assert.equal(lateral.locale, T.NS);
  assert.equal(principal.locale, T.NS);
  assert.equal(config.locale, T.NS);
  assert.equal(lateral.label?.(), 'Flashcards');
  const registrados = dicionarios[T.NS];
  assert.ok(registrados);
  assert.deepEqual(Object.keys(registrados).sort(), ['en', 'es', 'pt', 'zh']);
  const inglesDict = registrados.en;
  const portuguesDict = registrados.pt;
  assert.ok(inglesDict && portuguesDict);
  assert.deepEqual(Object.keys(inglesDict).sort(), Object.keys(portuguesDict).sort());
  const ingles = texto(montarTudo(estadoVazio, {}, {}, 'en').arvore);
  assert.match(ingles, /Reviews per day/);
  assert.doesNotMatch(ingles, /Revisões por dia/);
  const espanhol = texto(montarTudo(estadoVazio, {}, {}, 'es').arvore);
  assert.match(espanhol, /Repasos por día/);
  assert.doesNotMatch(espanhol, /Revisões por dia/);
});

test('revelado, o painel mostra os três motivos do erro', () => {
  const textoRender = texto(montar(estadoVazio, { base: { revealed: true } }));
  assert.match(textoRender, /Errei por:/);
  assert.match(textoRender, /Lacuna/);
  assert.match(textoRender, /Conta/);
  assert.match(textoRender, /Enunciado/);
  assert.match(textoRender, /Adiar para amanhã/);
  assert.match(textoRender, /Acertei/);
});

test('cartão empacotado mostra o aviso e a seção de reescrita', () => {
  const estado = {
    ...estadoVazio,
    progress: {
      q3: { stage: 0, hits: 0, misses: 3, streak: 3, ultimaCausa: 'conceito', causas: { conceito: 3, conta: 0, leitura: 0 } },
    },
  };
  const textoRender = texto(montar(estado));
  assert.match(textoRender, /Cartão empacado: 3 erros seguidos/);
  assert.match(textoRender, /Criar um cartão menor/);
  assert.match(textoRender, /Precisam de reescrita \(1\)/);
  assert.match(textoRender, /3 erros seguidos · lacuna/);
});

test('teto atingido mostra o bloco do excedente e o botão de liberar', () => {
  const progress: Record<string, unknown> = {};
  const ids = ['q3', 'q27', 'q28', 'q30', 'q35', 'q38', 'q40', 'q43'];
  for (const id of ids) progress[id] = { answeredOn: HOJE, nextDue: '2027-01-10', stage: 1, hits: 1 };
  const textoRender = texto(montar({ ...estadoVazio, progress }));
  assert.match(textoRender, /teto de 8 atingido|Teto do dia atingido/);
  assert.match(textoRender, /Liberar mais 5 hoje/);
});

test('sem nada vencido, o painel diz que terminou por hoje', () => {
  const progress: Record<string, unknown> = {};
  for (const id of ['q3', 'q27', 'q28', 'q30', 'q35', 'q38', 'q40', 'q43', 'q49', 'q52', 'q55']) {
    progress[id] = { answeredOn: HOJE, nextDue: '2027-01-10', stage: 1, hits: 1 };
  }
  const textoRender = texto(montar({ ...estadoVazio, progress }));
  assert.match(textoRender, /terminou por hoje/);
  assert.match(textoRender, /Tudo em dia por hoje\./);
});

test('a dashboard mostra a distribuição de motivos quando existe', () => {
  const estado = {
    ...estadoVazio,
    themes: {
      'analise-combinatoria-principio-multiplicativo': {
        label: 'Análise combinatória - princípio multiplicativo',
        level: 0, hits: 0, misses: 2, at: 't1',
        causas: { conceito: 2, conta: 1, leitura: 0 },
      },
    },
  };
  const textoRender = texto(montar(estado));
  assert.match(textoRender, /2 lacunas · 1 conta/);
  assert.match(textoRender, /motivos: 2 lacunas · 1 conta/);
});
