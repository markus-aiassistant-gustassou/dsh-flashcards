import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeRequire } from './helpers/client-fakes.mjs';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
// A versão do painel tem de acompanhar o pacote; ler o pacote evita o teste
// falhar a cada subida de versão.
const versaoDoPacote = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

/**
 * Monta o painel de verdade, com um React falso: a árvore é construída como
 * objetos em vez de DOM. Serve para provar que a tela nova renderiza sem
 * estourar, sem depender de navegador.
 *
 * `valores` escolhe o valor inicial de um useState pela ordem: 1 é o
 * `revealed`, por exemplo.
 */
function createFakePrimitives(React) {
  const h = React.createElement;
  const kids = (children) => (children === undefined ? [] : (Array.isArray(children) ? children : [children]));
  const Button = (props) => {
    const { variant = 'ghost', size = 'md', icon, className, children, ...rest } = props;
    return h('button', {
      ...rest,
      type: rest.type || 'button',
      'data-variant': variant,
      'data-size': size,
    }, ...(icon ? [h('span', { 'data-icon': true }, icon)] : []), ...kids(children));
  };
  const Tooltip = (props) => h('span', { 'data-tooltip': props.label }, ...kids(props.children));
  const Switch = (props) => h('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': Boolean(props.checked),
    'aria-label': props.label,
    disabled: props.disabled,
    title: props.title,
    onClick: () => { if (!props.disabled && props.onChange) props.onChange(!props.checked); },
  });
  const Checkbox = (props) => h('label', {},
    h('input', {
      type: 'checkbox',
      checked: Boolean(props.checked),
      disabled: props.disabled,
      onChange: (event) => props.onChange(event.target.checked),
    }),
    props.label);
  const Input = (props) => h('input', { type: 'text', ...props });
  const Menu = (props) => {
    const ativo = props.open === true;
    const busca = ativo && props.search ? props.search : null;
    const lista = ativo && Array.isArray(props.items) ? props.items : [];
    return h('div', { 'data-menu': ativo ? 'open' : 'closed' },
      props.anchor,
      busca
        ? h('input', {
          'aria-label': busca.label,
          value: busca.value,
          placeholder: busca.label,
          onChange: (event) => busca.onChange(event.target.value),
        })
        : null,
      ativo && props.search && lista.length === 0 && props.search.emptyMessage
        ? h('p', { role: 'status' }, props.search.emptyMessage)
        : null,
      ativo
        ? h('div', { role: 'menu' }, ...lista.map((item) => h('button', {
          key: item.id,
          role: 'menuitem',
          disabled: item.disabled,
          onClick: () => props.onSelect && props.onSelect(item.id),
        }, item.label)))
        : null);
  };
  const SegmentedTabs = (props) => h('div', { role: 'tablist', 'aria-label': props.label },
    ...(props.items || []).map((item) => h('button', {
      key: item.value,
      role: 'tab',
      id: item.id,
      'aria-selected': item.value === props.value,
      'aria-controls': item.panelId,
      onClick: () => props.onChange && props.onChange(item.value),
    }, item.label)));
  const Modal = (props) => {
    if (!props.open) return null;
    return h('div', { role: 'dialog', 'aria-label': props.title },
      h('div', { 'data-modal-body': true }, ...kids(props.children)),
      props.footer ? h('div', { 'data-modal-footer': true }, ...kids(props.footer)) : null);
  };
  const Pill = (props) => {
    const { active, className, children, onClick, ...rest } = props;
    if (!onClick) return h('span', rest, kids(children));
    return h('button', {
      type: 'button',
      ...rest,
      'aria-pressed': rest['aria-pressed'] === undefined ? Boolean(active) : rest['aria-pressed'],
      onClick,
    }, ...kids(children));
  };
  const Tag = (props) => {
    const { tone, children, ...rest } = props;
    return h('span', { 'data-tag-tone': tone || 'outline', ...rest }, ...kids(children));
  };
  const SettingsValueField = (props) => h('div', { 'data-settings-value-field': true },
    h('label', { htmlFor: props.id }, props.label),
    h('input', {
      id: props.id,
      type: 'text',
      value: props.text,
      placeholder: props.placeholder || '',
      disabled: props.disabled,
      'aria-label': props.label,
      onChange: (event) => props.onEdit(event.target.value),
    }),
    props.invalid
      ? h('p', {}, props.invalidLabel)
      : (props.hint ? h('p', {}, props.hint) : null));
  const IconSettingsOutlineRegular = () => h('svg', { 'aria-hidden': true, 'data-icon': 'settings-outline' });
  const IconSettingsOutlineMedium = () => h('svg', { 'aria-hidden': true, 'data-icon': 'settings-outline' });
  return {
    Button,
    Tooltip,
    Switch,
    Checkbox,
    Input,
    Menu,
    SegmentedTabs,
    Modal,
    Pill,
    Tag,
    SettingsValueField,
    IconSettingsOutlineRegular,
    IconSettingsOutlineMedium,
  };
}

function montarTudo(estado, valores = {}, servicos = {}, idioma = 'pt') {
  let definition;
  const chave = 'dsh-flashcards:v2';
  const storage = new Map([[chave, JSON.stringify(estado)]]);
  const window = {
    __ModuleLoader__: { load(d) { definition = d; } },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: () => {},
      removeItem: () => {},
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  let indice = 0;
  let valoresAtuais = valores;
  const React = {
    createElement: (type, props, ...children) => {
      if (typeof type === 'function') {
        const proximos = { ...(props || {}) };
        if (children.length === 1) proximos.children = children[0];
        else if (children.length > 1) proximos.children = children;
        return type(proximos);
      }
      return { type, props: props || {}, children };
    },
    useState: (inicial) => {
      const i = indice;
      indice += 1;
      const valor = Object.prototype.hasOwnProperty.call(valoresAtuais, i)
        ? valoresAtuais[i]
        : (typeof inicial === 'function' ? inicial() : inicial);
      return [valor, () => {}];
    },
    useMemo: (fn) => fn(),
    useEffect: () => {},
    useRef: (inicial) => ({ current: inicial }),
  };
  const primitives = createFakePrimitives(React);

  vm.runInContext(source, vm.createContext({ window, console }), { filename: 'client.js' });
  const plugin = definition.factory(fakeRequire(React, primitives));
  const T = plugin.__test;
  const dicionario = T.DICTIONARIES[idioma] || T.DICTIONARIES.pt;
  const t = (chave, vars) => {
    const texto = dicionario[chave] !== undefined ? dicionario[chave] : (T.DICTIONARIES.en[chave] ?? chave);
    return String(texto).replace(/\{(\w+)\}/g, (marca, nome) => (
      vars && Object.prototype.hasOwnProperty.call(vars, nome) ? String(vars[nome]) : marca
    ));
  };
  const registros = {};
  const opcoes = {};
  const dicionarios = {};
  const ctx = {
    slots: {
      inject(name, fn) { fn(); },
      register(slot, component) {
        registros[slot.name] = component;
        opcoes[slot.name] = slot;
        return () => {};
      },
    },
    effect(fn) { fn(); return () => {}; },
    locale: {
      register(ns, dicts) { dicionarios[ns] = dicts; return () => {}; },
      bind: () => t,
    },
    get: (nome) => (Object.prototype.hasOwnProperty.call(servicos, nome) ? servicos[nome] : null),
  };
  plugin.apply(ctx);
  assert.equal(typeof registros.main, 'function', 'o painel deveria estar registrado no slot main');
  // O slot entrega o t da locale ativa e o wrapper passa o contexto do plugin.
  const renderizar = (componente, props, vals = {}) => {
    indice = 0;
    valoresAtuais = vals;
    return componente(props);
  };
  let arvore = renderizar(registros.main, { t }, valores);
  for (let i = 0; i < 5 && arvore && typeof arvore.type === 'function'; i += 1) {
    arvore = arvore.type(arvore.props);
  }
  return { arvore, T, registros, opcoes, dicionarios, ctx, renderizar };
}

function montar(estado, valores = {}, servicos = {}) {
  return montarTudo(estado, valores, servicos).arvore;
}

/** Monta a seção que este bundle registra na página do plugin, no painel Plugins. */
function montarConfig(estado = estadoVazio, valores = {}) {
  const { registros, opcoes, T, renderizar } = montarTudo(estado, {});
  assert.equal(typeof registros['plugins.bundle.config'], 'function',
    'o bundle deveria registrar a configuração em plugins.bundle.config');
  let arvore = renderizar(registros['plugins.bundle.config'], { view: 'page', t: T.defaultT }, valores);
  for (let i = 0; i < 5 && arvore && typeof arvore.type === 'function'; i += 1) {
    arvore = arvore.type(arvore.props);
  }
  return { arvore, opcoes, T };
}

function acharBotao(no, rotulo) {
  if (!no || typeof no !== 'object') return null;
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = acharBotao(filho, rotulo);
      if (achado) return achado;
    }
    return null;
  }
  const textos = no.children.map((filho) => (typeof filho === 'string' ? filho : null)).filter(Boolean);
  if (no.type === 'button' && textos.includes(rotulo) && no.props && typeof no.props.onClick === 'function') {
    return no;
  }
  for (const filho of no.children) {
    const achado = acharBotao(filho, rotulo);
    if (achado) return achado;
  }
  return null;
}

function acharEntrada(no, rotulo) {
  if (!no || typeof no !== 'object') return null;
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = acharEntrada(filho, rotulo);
      if (achado) return achado;
    }
    return null;
  }
  if (no.type === 'input' && no.props && no.props['aria-label'] === rotulo) return no;
  for (const filho of no.children) {
    const achado = acharEntrada(filho, rotulo);
    if (achado) return achado;
  }
  return null;
}

function textos(no, saida = []) {
  if (no === null || no === undefined) return saida;
  if (typeof no === 'string' || typeof no === 'number') {
    saida.push(String(no));
    return saida;
  }
  if (Array.isArray(no)) {
    for (const filho of no) textos(filho, saida);
    return saida;
  }
  if (no.children) for (const filho of no.children) textos(filho, saida);
  return saida;
}

function texto(arvore) {
  return textos(arvore).join(' ');
}

const estadoVazio = { version: 2, progress: {}, cards: [], deleted: [], themes: {}, tags: {}, themeDeleted: [], last: null };

// O painel decide o dia pelo fuso configurado, não pelo relógio do teste.
// Fixar a data aqui fazia o teste passar de manhã e falhar depois da meia-noite.
const HOJE = montarTudo(estadoVazio).T.todayISO('America/Sao_Paulo');

test('o painel renderiza o cartão do dia e o seletor de revisões por dia', () => {
  const textoRender = texto(montar(estadoVazio));
  assert.match(textoRender, /Revisões por dia/);
  assert.match(textoRender, /8 de 11 pendentes hoje/);
  assert.match(textoRender, /Mostrar resposta/);
  assert.ok(textoRender.includes('v' + versaoDoPacote), 'o painel deve mostrar a versão do pacote');
  assert.match(textoRender, /O que passar do teto/);
});

test('perguntas futuras aparecem com o botão de responder agora', () => {
  const T = montarTudo(estadoVazio).T;
  const estado = {
    ...estadoVazio,
    progress: { q3: { stage: 1, nextDue: T.addDays(HOJE, 5), hits: 1, misses: 0 } },
  };
  const arvore = montar(estado);
  const conteudo = texto(arvore);
  assert.match(conteudo, /Perguntas futuras \(1\)/);
  assert.match(conteudo, /em 5 dias/);
  assert.ok(acharBotao(arvore, 'Responder agora'), 'faltou o botão de responder agora');
});

test('pergunta futura respondida hoje mantém a tag e oferece responder agora', () => {
  const T = montarTudo(estadoVazio).T;
  const estado = {
    ...estadoVazio,
    progress: { q3: { stage: 1, nextDue: T.addDays(HOJE, 5), hits: 1, misses: 0, answeredOn: HOJE } },
  };
  const arvore = montar(estado);
  assert.match(texto(arvore), /respondida hoje/);
  assert.ok(acharBotao(arvore, 'Responder agora'), 'faltou o botão de responder agora');
});

test('sem perguntas futuras a seção não aparece', () => {
  assert.doesNotMatch(texto(montar(estadoVazio)), /Perguntas futuras/);
});

test('o limite selecionado usa o Pill ativo e os outros ficam inativos', () => {
  const arvore = montar(estadoVazio, { 11: true, 12: 10 });
  const oito = acharBotao(arvore, '8');
  const dez = acharBotao(arvore, '10');
  assert.ok(oito && dez, 'faltam os botões do teto diário');
  assert.equal(oito.props['aria-pressed'], false);
  assert.equal(dez.props['aria-pressed'], true);
});

test('o nome do vestibular configurado aparece no cabeçalho', () => {
  const conteudo = texto(montar(estadoVazio, { 11: true, 46: 'Fuvest' }));
  assert.match(conteudo, /Revisão de erros do vestibular Fuvest ·/);
});

test('sem nome configurado, o cabeçalho fica só com vestibular', () => {
  const conteudo = texto(montar(estadoVazio, { 11: true }));
  assert.match(conteudo, /Revisão de erros do vestibular ·/);
  assert.doesNotMatch(conteudo, /vestibular Fuvest/);
});

test('a pergunta vem antes do envio pelos chats e das fontes', () => {
  const conteudo = texto(montar(estadoVazio, { 11: true }));
  const pergunta = conteudo.indexOf('Matemática · Q3');
  const envio = conteudo.indexOf('Envio pelos chats ligado');
  const fontes = conteudo.indexOf('Fontes de consulta');
  assert.ok(pergunta >= 0, 'faltou o cartão da pergunta');
  assert.ok(envio > pergunta, 'o envio pelos chats deveria vir depois da pergunta');
  assert.ok(fontes > envio, 'as fontes de consulta deveriam vir depois do envio');
});

test('o cabeçalho tem o botão que abre as configurações do plugin', () => {
  const chamadas = [];
  const arvore = montar(estadoVazio, {}, {
    pluginNavigation: { openBundle: (nome) => chamadas.push(nome) },
  });
  const botao = acharPorProp(arvore, 'data-plugin-settings-shortcut', true);
  assert.ok(botao, 'o painel deveria ter o atalho de configurações');
  assert.equal(botao.type, 'button');
  assert.equal(botao.props['aria-label'], 'Abrir configurações do plugin');
  const tooltip = acharPorProp(arvore, 'data-tooltip', 'Abrir configurações do plugin');
  assert.ok(tooltip, 'o atalho deveria ter Tooltip com o mesmo rótulo');
  botao.props.onClick();
  assert.deepEqual(chamadas, ['@local/dsh-flashcards']);
});

test('sem o serviço de navegação, o botão de configurações não estoura', () => {
  const arvore = montar(estadoVazio);
  const botao = acharPorProp(arvore, 'data-plugin-settings-shortcut', true);
  assert.ok(botao, 'o atalho deveria continuar visível');
  assert.doesNotThrow(() => botao.props.onClick());
});

test('a página do plugin registra a configuração deste bundle', () => {
  const { arvore, opcoes } = montarConfig();
  assert.equal(opcoes['plugins.bundle.config'].key, '@local/dsh-flashcards');
  assert.equal(arvore.props['data-plugin-settings'], '');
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
  const abas = acharTodos(arvore, (no) => no.props && no.props.role === 'tab');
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
  const switches = acharTodos(fontes, (no) => no.props && no.props.role === 'switch');
  assert.equal(switches.length, 3, 'os três booleanos deveriam ser Switch');

  const backup = montarConfig(estadoVazio, { 0: 'backup' }).arvore;
  assert.ok(acharBotao(backup, 'Exportar progresso'), 'falta o botão de exportar progresso');
  assert.ok(acharBotao(backup, 'Exportar cartões (CSV)'), 'falta o botão de CSV');
  assert.ok(acharBotao(backup, 'Importar'), 'falta o botão de importar');
});

test('os controles movidos saíram do painel e viraram estado', () => {
  const conteudo = texto(montar(estadoVazio, { 11: true }));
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
  assert.equal(opcoes['sidebar.panellist'].locale, T.NS);
  assert.equal(opcoes['main'].locale, T.NS);
  assert.equal(opcoes['plugins.bundle.config'].locale, T.NS);
  assert.equal(opcoes['sidebar.panellist'].label(), 'Flashcards');
  assert.deepEqual(Object.keys(dicionarios[T.NS]).sort(), ['en', 'es', 'pt', 'zh']);
  assert.deepEqual(Object.keys(dicionarios[T.NS].en).sort(), Object.keys(dicionarios[T.NS].pt).sort());
  const ingles = texto(montarTudo(estadoVazio, {}, {}, 'en').arvore);
  assert.match(ingles, /Reviews per day/);
  assert.doesNotMatch(ingles, /Revisões por dia/);
  const espanhol = texto(montarTudo(estadoVazio, {}, {}, 'es').arvore);
  assert.match(espanhol, /Repasos por día/);
  assert.doesNotMatch(espanhol, /Revisões por dia/);
});

test('revelado, o painel mostra os três motivos do erro', () => {
  const textoRender = texto(montar(estadoVazio, { 1: true }));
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
  const progress = {};
  const ids = ['q3', 'q27', 'q28', 'q30', 'q35', 'q38', 'q40', 'q43'];
  for (const id of ids) progress[id] = { answeredOn: HOJE, nextDue: '2027-01-10', stage: 1, hits: 1 };
  const textoRender = texto(montar({ ...estadoVazio, progress }));
  assert.match(textoRender, /teto de 8 atingido|Teto do dia atingido/);
  assert.match(textoRender, /Liberar mais 5 hoje/);
});

test('sem nada vencido, o painel diz que terminou por hoje', () => {
  const progress = {};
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

// ---------------- dicas em escada, variações e chat ----------------

const CARTAO_Q3 = {
  id: 'q3',
  numero: 'Q3',
  materia: 'Matemática',
  tema: 'Combinatória',
  tag: 'Análise combinatória - princípio multiplicativo',
  pergunta: 'Heloisa vai criar uma senha de 5 caracteres distintos, usando as 4 vogais do nome dela, {a, e, i, o}, e um algarismo de 0 a 9 no fim. Quantas senhas diferentes ela pode formar?',
  resposta: '240',
  dica: 'São duas decisões independentes: a ordem das vogais e o algarismo final.',
  dica2: 'As vogais não se repetem e a ordem importa: 4 x 3 x 2 x 1.',
};

function estadoComVariação(progress = {}) {
  return {
    ...estadoVazio,
    progress,
    cards: [{
      id: 'v1',
      numero: 'Variacao 1',
      materia: 'Matemática',
      tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Uma senha com 3 consoantes distintas e 2 algarismos, quantas?',
      resposta: 'r',
      dica: 'Separe.',
      dica2: 'Comece pelas consoantes.',
      variacaoDe: 'q3',
      at: '2026-12-09T12:00:00.000Z',
      origem: 'chat',
    }],
  };
}

test('um toque em Ver dicas mostra as duas pistas juntas', () => {
  const textoRender = texto(montar(estadoVazio, { 2: 1 }));
  assert.match(textoRender, /São duas decisões independentes/);
  assert.match(textoRender, /As vogais não se repetem/);
  assert.match(textoRender, /Pista 1/);
  assert.match(textoRender, /Pista 2, mais perto do primeiro passo/);
  assert.equal(/Mais uma pista/.test(textoRender), false);
  assert.match(textoRender, /Mostrar resposta/);
});

test('revelar a resposta mantém as duas pistas na tela', () => {
  const textoRender = texto(montar(estadoVazio, { 1: true }));
  assert.match(textoRender, /Pista 1/);
  assert.match(textoRender, /Pista 2, mais perto do primeiro passo/);
  assert.match(textoRender, /As vogais não se repetem/);
  assert.match(textoRender, /Acertei/);
});

function estadoSoComPista2() {
  return {
    ...estadoVazio,
    cards: [{
      id: 's1',
      numero: 'Variacao 2',
      materia: 'Matemática',
      tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Quantos anagramas tem a palavra SOL?',
      resposta: '6',
      dica2: 'São 3 letras distintas: comece pela primeira posição.',
      variacaoDe: 'q3',
      at: '2026-12-09T12:00:00.000Z',
      origem: 'chat',
    }],
  };
}

test('cartão só com a segunda camada mostra Ver dica no singular', () => {
  const fechado = texto(montar(estadoSoComPista2()));
  assert.match(fechado, /Ver dica(?!s)/);
  assert.equal(/Ver dicas/.test(fechado), false);

  const aberto = texto(montar(estadoSoComPista2(), { 2: 1 }));
  assert.match(aberto, /Dica, mais perto do primeiro passo/);
  assert.match(aberto, /São 3 letras distintas/);
  assert.equal(/Pista 1/.test(aberto), false);
});

test('cartão de variação mostra de qual cartão ele veio', () => {
  const textoRender = texto(montar(estadoComVariação()));
  assert.match(textoRender, /variação de Q3/);
  assert.match(textoRender, /Uma senha com 3 consoantes distintas/);
});

test('cartão original mostra as variações que tem', () => {
  // A variação respondida com erro deixa o tema no nível 0, então o Q3
  // continua na frente da fila e o cartão original aparece.
  const estado = estadoComVariação({
    v1: { answeredOn: '2026-12-09', nextDue: '2026-12-20', misses: 1 },
  });
  const textoRender = texto(montar(estado));
  assert.match(textoRender, /Variacao 1 \(respondida\)/);
});

test('o bloco de resultado do acerto oferece a variação', () => {
  const textoRender = texto(montar(estadoVazio, {
    16: { card: CARTAO_Q3, ok: true, causa: '', nextDue: '2026-12-13' },
  }));
  assert.match(textoRender, /Acertei\. Volta em 13\/12\./);
  assert.match(textoRender, /Gerar variação inédita/);
  assert.match(textoRender, /Fechar/);
  assert.equal(/Destravar no chat/.test(textoRender), false);
});

test('o bloco de resultado do erro oferece destravar e variação', () => {
  const textoRender = texto(montar(estadoVazio, {
    16: { card: CARTAO_Q3, ok: false, causa: 'conceito', nextDue: '2026-12-10' },
  }));
  assert.match(textoRender, /Errei por lacuna\. Volta em 10\/12\./);
  assert.match(textoRender, /Destravar no chat/);
  assert.match(textoRender, /Gerar variação inédita/);
});

test('com variação pendente, o bloco manda revisar em vez de gerar outra', () => {
  const textoRender = texto(montar(estadoComVariação(), {
    16: { card: CARTAO_Q3, ok: true, causa: '', nextDue: '2026-12-13' },
  }));
  assert.match(textoRender, /Já existe uma variação pendente: Variacao 1/);
  assert.match(textoRender, /Revisar a variação agora/);
  assert.equal(/Gerar variação inédita/.test(textoRender), false);
});

test('variação vencida fora do teto aparece na lista de prontas', () => {
  const progress = {};
  for (const id of ['q3', 'q27', 'q28', 'q30', 'q35', 'q38', 'q40', 'q43']) {
    progress[id] = { answeredOn: HOJE, nextDue: '2027-01-10', stage: 1, hits: 1 };
  }
  const textoRender = texto(montar(estadoComVariação(progress)));
  assert.match(textoRender, /Variações prontas \(1\)/);
  assert.match(textoRender, /Revisar agora/);
});

test('o formulário manual tem o campo da segunda pista', () => {
  const textoRender = texto(montar(estadoVazio, { 6: true }));
  assert.match(textoRender, /Pista 2 \(opcional\)/);
});

test('Destravar no chat abre a conversa com o texto montado', async () => {
  const chamadas = [];
  const sessions = {
    async create(opts) { chamadas.push(['create', opts]); return 's1'; },
    retain(id) {
      chamadas.push(['retain', id]);
      return {
        ready: Promise.resolve(),
        binding: { session: { async prompt(content) { chamadas.push(['prompt', content[0].text]); return { ok: true }; } } },
        release() { chamadas.push(['release']); },
      };
    },
  };
  const uiWorkspace = { openSession(id) { chamadas.push(['open', id]); } };
  const { arvore } = montarTudo(estadoVazio, {
    15: '/estudos',
    16: { card: CARTAO_Q3, ok: false, causa: 'conceito', nextDue: '2026-12-10' },
  }, { sessions, uiWorkspace });
  const botao = acharBotao(arvore, 'Destravar no chat');
  assert.ok(botao, 'o botão Destravar no chat deveria existir');
  botao.props.onClick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(chamadas.map((chamada) => chamada[0]), ['create', 'retain', 'prompt', 'release', 'open']);
  assert.equal(chamadas[0][1].cwd, '/estudos');
  assert.match(chamadas[2][1], /Heloisa vai criar uma senha/);
  assert.match(chamadas[2][1], /lacuna teórica/i);
  assert.equal(chamadas[4][1], 's1');
});

test('quando o envio falha, a conversa não abre e a referência é liberada', async () => {
  const chamadas = [];
  const sessions = {
    async create() { chamadas.push(['create']); return 's1'; },
    retain() {
      chamadas.push(['retain']);
      return {
        ready: Promise.resolve(),
        binding: { session: { async prompt() { chamadas.push(['prompt']); return { ok: false, error: { message: 'sessao ocupada' } }; } } },
        release() { chamadas.push(['release']); },
      };
    },
  };
  const uiWorkspace = { openSession() { chamadas.push(['open']); } };
  const { arvore } = montarTudo(estadoVazio, {
    16: { card: CARTAO_Q3, ok: false, causa: 'conta', nextDue: '2026-12-11' },
  }, { sessions, uiWorkspace });
  const botao = acharBotao(arvore, 'Destravar no chat');
  botao.props.onClick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(chamadas.map((chamada) => chamada[0]), ['create', 'retain', 'prompt', 'release']);
});

// ---------------- filtros, mescla e drill-down ----------------

const TEMA_ANALISE = 'analise-combinatoria-principio-multiplicativo';

test('a pílula de matéria filtra a lista de temas', () => {
  const textoRender = texto(montar(estadoVazio, { 20: 'História' }));
  assert.match(textoRender, /História antiga - democracia ateniense/);
  assert.equal(/Citologia - vírus e seres acelulares/.test(textoRender), false);
  assert.match(textoRender, /3 de 11 temas/);
});

test('a pílula de atenção mostra só tema com erro e nível baixo', () => {
  const estado = { ...estadoVazio, progress: { q3: { misses: 1, at: 't1' } } };
  const textoRender = texto(montar(estado, { 19: 'atencao' }));
  assert.match(textoRender, /Análise combinatória - princípio multiplicativo/);
  assert.equal(/Citologia - vírus e seres acelulares/.test(textoRender), false);
  assert.match(textoRender, /1 de 11 temas/);
});

test('a busca casa com o nome do tema e com o texto da pergunta', () => {
  const porNome = texto(montar(estadoVazio, { 18: 'espelho' }));
  assert.match(porNome, /Óptica geométrica - espelho plano/);
  assert.equal(/Citologia - vírus e seres acelulares/.test(porNome), false);
  const porPergunta = texto(montar(estadoVazio, { 18: 'bacteriófago' }));
  assert.match(porPergunta, /Citologia - vírus e seres acelulares/);
  assert.equal(/Óptica geométrica - espelho plano/.test(porPergunta), false);
});

test('busca sem resultado mostra o convite para limpar', () => {
  const textoRender = texto(montar(estadoVazio, { 18: 'zzz' }));
  assert.match(textoRender, /Nenhum tema com esses filtros\./);
  assert.match(textoRender, /Limpar filtros/);
});

test('o formulário de mescla aparece no tema escolhido', () => {
  const textoRender = texto(montar(estadoVazio, { 21: TEMA_ANALISE }));
  assert.match(textoRender, /mesclar em/);
  assert.match(textoRender, /Mesclar/);
  assert.match(textoRender, /escolha o tema/);
  const arvore = montar(estadoVazio, { 21: TEMA_ANALISE });
  assert.ok(acharPorProp(arvore, 'data-searchable-select', true),
    'a lista de temas deveria usar o seletor pesquisável local');
  assert.equal(acharTodos(arvore, (no) => no.type === 'select').length, 0,
    'não deveria existir select nativo');
});

test('o drill-down lista os cartões do tema', () => {
  const textoRender = texto(montar(estadoVazio, { 23: TEMA_ANALISE }));
  assert.match(textoRender, /1 ativo/);
  assert.match(textoRender, /Heloisa vai criar uma senha/);
  assert.match(textoRender, /editar/);
  assert.match(textoRender, /arquivar/);
  assert.match(textoRender, /revisar agora/);
  assert.match(textoRender, /fechar cartões/);
});

test('o formulário de edição abre no cartão escolhido', () => {
  const textoRender = texto(montar(estadoVazio, {
    23: TEMA_ANALISE,
    25: 'q3',
    26: { pergunta: 'Pergunta nova', resposta: 'Resposta nova', dica: '', dica2: '' },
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
  const fechado = texto(montar(estado, { 23: TEMA_ANALISE }));
  assert.match(fechado, /0 ativos · 1 arquivado/);
  assert.match(fechado, /Ver arquivados \(1\)/);
  const aberto = texto(montar(estado, { 23: TEMA_ANALISE, 24: true }));
  assert.match(aberto, /Q3 · arquivado/);
  assert.match(aberto, /restaurar/);
});

test('o normalizador de busca ignora acento e caixa', () => {
  const { T } = montarTudo(estadoVazio);
  assert.equal(T.normalizaBusca('Óptica  Geométrica'), 'optica geometrica');
  assert.equal(T.normalizaBusca('ESPELHO PLANO'), 'espelho plano');
});

// ---------------- matemática e imagens na tela ----------------

function acharHtml(arvore, saida = []) {
  if (!arvore || typeof arvore !== 'object') return saida;
  if (Array.isArray(arvore)) {
    for (const filho of arvore) acharHtml(filho, saida);
    return saida;
  }
  const html = arvore.props && arvore.props.dangerouslySetInnerHTML
    ? arvore.props.dangerouslySetInnerHTML.__html
    : null;
  if (html) saida.push(html);
  for (const filho of arvore.children || []) acharHtml(filho, saida);
  return saida;
}

function acharProps(arvore, nome, saida = []) {
  if (!arvore || typeof arvore !== 'object') return saida;
  if (Array.isArray(arvore)) {
    for (const filho of arvore) acharProps(filho, nome, saida);
    return saida;
  }
  if (arvore.props && arvore.props[nome] !== undefined) saida.push(arvore.props[nome]);
  for (const filho of arvore.children || []) acharProps(filho, nome, saida);
  return saida;
}

const ID_IMAGEM = 'a'.repeat(64);

function estadoComMatematica() {
  return {
    ...estadoVazio,
    edits: {
      q3: {
        pergunta: 'Quanto é $x^2$?',
        resposta: 'É $4$.',
        dica: 'Pense em $x \\cdot x$.',
        dica2: '',
        at: 't1',
      },
    },
  };
}

test('com KaTeX, a fórmula vira HTML renderizado', () => {
  const katexFalso = {
    renderToString: (expr, opts) => '<span class="katex-fake">' + expr + (opts && opts.displayMode ? '!' : '') + '</span>',
  };
  const { arvore } = montarTudo(estadoComMatematica(), { 1: true, 28: katexFalso });
  const htmls = acharHtml(arvore);
  assert.ok(htmls.some((html) => html.includes('x^2')), 'a fórmula da pergunta deveria ser renderizada');
  assert.ok(htmls.some((html) => html.includes('4')), 'a resposta também deveria renderizar');
});

test('sem KaTeX, a fórmula continua legível no texto cru', () => {
  const textoRender = texto(montar(estadoComMatematica()));
  assert.match(textoRender, /\$x\^2\$/);
});

test('a imagem do cartão é passada para o componente', () => {
  const id = ID_IMAGEM;
  const estado = {
    ...estadoVazio,
    edits: {
      q3: {
        pergunta: 'p', resposta: 'r', dica: '', dica2: '',
        imagem: { id, mediaType: 'image/png', width: 10, height: 10, alt: 'estrutura' },
        at: 't1',
      },
    },
  };
  const { arvore } = montarTudo(estado);
  const imagens = acharProps(arvore, 'src').filter((src) => typeof src === 'string' && src.includes(id));
  assert.equal(imagens.length, 1);
  const alts = acharProps(arvore, 'alt').filter((alt) => alt === 'estrutura');
  assert.equal(alts.length, 1);
});

test('o formulário de criação mostra o campo de imagem', () => {
  const vazio = texto(montar(estadoVazio, { 6: true }));
  assert.match(vazio, /Imagem \(opcional\)/);
  assert.match(vazio, /Escolher imagem/);
  const comImagem = {
    materia: '', tema: '', tag: '', pergunta: '', resposta: '', dica: '', dica2: '',
    imagem: { id: ID_IMAGEM, mediaType: 'image/png', width: 1, height: 1, alt: '' },
  };
  const preenchido = texto(montar(estadoVazio, { 6: true, 8: comImagem }));
  assert.match(preenchido, /Remover imagem/);
  const srcs = acharProps(montar(estadoVazio, { 6: true, 8: comImagem }), 'src').filter((src) => typeof src === 'string');
  assert.equal(srcs.some((src) => src.includes(ID_IMAGEM)), true);
});

test('o formulário de edição também mostra o campo de imagem', () => {
  const textoRender = texto(montar(estadoVazio, {
    23: TEMA_ANALISE,
    25: 'q3',
    26: { pergunta: 'p', resposta: 'r', dica: '', dica2: '', imagem: null },
  }));
  assert.match(textoRender, /Imagem \(opcional\)/);
});

// ---------------- mini-simulado e diagnóstico ----------------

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
  const textoRender = texto(montar(estadoVazio, { 32: true }));
  assert.match(textoRender, /Mini-simulado/);
  assert.match(textoRender, /Questões/);
  assert.match(textoRender, /Tempo por item/);
  assert.match(textoRender, /Começar/);
  assert.match(textoRender, /2,5 min/);
});

test('o item em andamento mostra relógio e a pergunta', () => {
  const textoRender = texto(montar(estadoVazio, { 31: SIM_ATIVO }));
  assert.match(textoRender, /Mini-simulado · 1 de 2/);
  assert.match(textoRender, /2:30/);
  assert.match(textoRender, /Heloisa vai criar uma senha/);
  assert.match(textoRender, /Mostrar resposta/);
  assert.match(textoRender, /Pular/);
});

test('a lista de perguntas futuras fica escondida no mini-simulado', () => {
  const T = montarTudo(estadoVazio).T;
  const estado = { ...estadoVazio, progress: { q3: { nextDue: T.addDays(HOJE, 5) } } };
  const textoRender = texto(montar(estado, { 31: SIM_ATIVO }));
  assert.doesNotMatch(textoRender, /Perguntas futuras/);
});

test('revelado, o simulado pede a marcação', () => {
  const textoRender = texto(montar(estadoVazio, { 31: { ...SIM_ATIVO, fase: 'revelado', restante: 120 } }));
  assert.match(textoRender, /Como foi\?/);
  assert.match(textoRender, /Acertei/);
  assert.match(textoRender, /Lacuna/);
  assert.match(textoRender, /2:00/);
});

test('marcado, o simulado oferece a próxima questão', () => {
  const textoRender = texto(montar(estadoVazio, {
    31: { ...SIM_ATIVO, fase: 'marcado', respostas: [{ cardId: 'q3', ok: true, causa: '', segundos: 30 }] },
  }));
  assert.match(textoRender, /Próxima questão/);
});

test('o resumo do simulado mostra os totais', () => {
  const textoRender = texto(montar(estadoVazio, {
    31: {
      ...SIM_ATIVO,
      fase: 'resumo',
      respostas: [
        { cardId: 'q3', ok: true, causa: '', segundos: 60, esgotado: false },
        { cardId: 'q27', ok: null, causa: '', segundos: 90, esgotado: true },
      ],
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
  const estilo = arvore.props.style;
  assert.equal(estilo.marginLeft, 'auto');
  assert.equal(estilo.marginRight, 'auto');
  assert.equal(estilo.maxWidth, 1180);
});

// ---------------- ações do dia, constância, filtros e modo local ----------------

function estadoTudoEmDia(extras = {}) {
  const progress = {};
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
    32: true,
    18: 'x',
    19: 'todos',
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
    31: {
      ...SIM_ATIVO,
      fase: 'resumo',
      livre: true,
      filtros: { materia: 'Matemática', area: '', status: 'todos' },
      respostas: [{ cardId: 'q3', ok: true, causa: '', segundos: 60 }],
    },
  }));
  assert.match(textoRender, /Matemática · treino livre/);
  assert.match(textoRender, /Modo treino livre/);
});

test('a faixa de constância mostra volume, sequência e o alternador', () => {
  const hoje = HOJE;
  const ontem = montarTudo(estadoVazio).T.addDays(hoje, -1);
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
  }, { 39: 60 }));
  assert.match(texto60, /Constância · 1 revisão em 60 dias/);
});

test('sem histórico, a faixa explica em vez de desenhar zeros', () => {
  const { arvore } = montarTudo(estadoVazio);
  assert.match(texto(arvore), /As marcas começam/);
  const resumos = acharProps(arvore, 'aria-label').filter((valor) => typeof valor === 'string' && valor.startsWith('Últimos '));
  assert.deepEqual(resumos, [], 'sem histórico não deveria desenhar a barra');
});

test('o modo local avisa que não há disco nem backup', () => {
  const textoRender = texto(montar(estadoVazio, { 9: 'local' }));
  assert.match(textoRender, /O disco não respondeu/);
  assert.match(textoRender, /Nada está sendo gravado/);

  const comDisco = texto(montar(estadoVazio, { 9: 'disk' }));
  assert.doesNotMatch(comDisco, /O disco não respondeu/);
});

test('sem cópia local, o rodapé e o aviso dizem que é só nesta sessão', () => {
  const arvore = montar(
    { version: 3, progress: {}, cards: [], deleted: [], themes: {}, daily: {} },
    { 9: 'local', 40: false },
  );
  const conteudo = texto(arvore);
  assert.match(conteudo, /só nesta sessão/);
  assert.match(conteudo, /recusou guardar a cópia local/);
});

function acharTipo(no, tipo) {
  if (!no || typeof no !== 'object') return null;
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = acharTipo(filho, tipo);
      if (achado) return achado;
    }
    return null;
  }
  if (no.type === tipo) return no;
  return acharTipo(no.children, tipo);
}

function acharTodos(no, filtro, saida = []) {
  if (!no || typeof no !== 'object') return saida;
  if (Array.isArray(no)) {
    for (const filho of no) acharTodos(filho, filtro, saida);
    return saida;
  }
  if (filtro(no)) saida.push(no);
  for (const filho of no.children || []) acharTodos(filho, filtro, saida);
  return saida;
}

function acharPorProp(arvore, prop, valor) {
  return acharTodos(arvore, (no) => no.props && no.props[prop] === valor)[0] || null;
}

test('o painel traz foco visível e o atributo próprio', () => {
  const arvore = montar({ version: 3, progress: {}, cards: [], deleted: [], themes: {}, daily: {} });
  const estilo = acharTipo(arvore, 'style');
  assert.ok(estilo, 'falta o estilo de foco');
  assert.match(estilo.children.join(''), /focus-visible/);
  assert.equal(arvore.props['data-flashcards-panel'], '');
});

test('a caixa de fontes lista os domínios, o campo e as tentativas bloqueadas', () => {
  const conteudo = texto(montar(estadoVazio, {
    11: true,
    41: true,
    42: ['exemplo.com.br', 'foo.com'],
    43: true,
    44: [{ host: 'google.com', count: 2 }],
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
  const conteudo = texto(montar(estadoVazio, { 11: true, 41: true, 42: [] }));
  assert.match(conteudo, /0 domínios/);
  assert.match(conteudo, /lista está vazia/);
  assert.match(conteudo, /Nenhum domínio na lista/);
});

test('com a trava desligada, a caixa de fontes diz que a lista continua guardada', () => {
  const conteudo = texto(montar(estadoVazio, { 11: true, 41: false, 42: ['exemplo.com.br'] }));
  assert.match(conteudo, /Desligada: o agente pode abrir qualquer site/);
  assert.match(conteudo, /exemplo\.com\.br/);
  assert.doesNotMatch(conteudo, /lista está vazia/);
});

test('o cartão revelado oferece escrever como resolveu e mostra a frase anterior', () => {
  const arvore = montar({
    ...estadoVazio,
    explicacoes: { q3: { texto: 'decompus em dois triângulos', at: '2020-01-05T12:00:00.000Z' } },
  }, { 1: true });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Como eu resolvi/);
  assert.match(conteudo, /Na última vez você escreveu/);
  assert.match(conteudo, /decompus em dois triângulos/);
  assert.ok(acharTipo(arvore, 'textarea'), 'falta o campo de explicação no cartão revelado');
});

test('a explicação do mesmo dia não aparece antes da próxima revisão', () => {
  const arvore = montar({
    ...estadoVazio,
    explicacoes: { q3: { texto: 'acabei de escrever', at: new Date().toISOString() } },
  }, { 1: true });
  const conteudo = texto(arvore);
  assert.match(conteudo, /Como eu resolvi/);
  assert.doesNotMatch(conteudo, /Na última vez você escreveu/);
});

test('antes de revelar, o cartão não pede a explicação', () => {
  const arvore = montar(estadoVazio);
  assert.doesNotMatch(texto(arvore), /Como eu resolvi/);
  assert.equal(acharTipo(arvore, 'textarea'), null);
});

test('a faixa de constância mostra a evolução da semana', () => {
  const semana = montarTudo(estadoVazio).T.semanaDe(HOJE);
  const { arvore } = montarTudo({
    ...estadoVazio,
    themes: { 'area-um': { label: 'Área - um', level: 2, hits: 3, misses: 1, at: 't1' } },
    semanas: { [semana]: { at: 't1', temas: { 'area-um': { h: 1, m: 1 } } } },
  });
  assert.match(texto(arvore), /Esta semana: \+2 acertos, \+0 erros/);
});

test('a lacuna do enunciado fica escondida até o botão', () => {
  const estado = {
    ...estadoVazio,
    edits: {
      q3: {
        pergunta: 'A área do trapézio é [[fórmula]] de altura h.',
        resposta: 'A média das bases vezes a altura.',
        dica: '',
        dica2: '',
        at: '2026-12-10T10:00:00.000Z',
      },
    },
  };
  const escondido = texto(montar(estado));
  assert.match(escondido, /A área do trapézio é/);
  assert.match(escondido, /⋯/);
  assert.doesNotMatch(escondido, /fórmula\]\]/);
  assert.ok(acharBotao(montar(estado), 'Mostrar lacuna'), 'falta o botão que abre a lacuna');

  const aberto = texto(montar(estado, { 1: true }));
  assert.match(aberto, /fórmula/);
  assert.equal(acharBotao(montar(estado, { 1: true }), 'Mostrar lacuna'), null);
});

test('enunciado sem marcador não ganha botão de lacuna', () => {
  assert.equal(acharBotao(montar(estadoVazio), 'Mostrar lacuna'), null);
});

test('o cabeçalho conta os dias até a prova quando há data', () => {
  const { T } = montarTudo(estadoVazio);
  const base = {
    today: '2026-12-12', pendentes: 0, naFila: 0, feitasHoje: 0, limiteHoje: 8,
    simulado: null, saved: 'disk', localSaveOk: true, cartoes: 11, hits: 0, misses: 0,
    onOpenSettings: () => {}, examName: 'Exame X',
  };
  const futuro = texto(T.Cabecalho({ ...base, examDate: '2027-04-30' }));
  assert.match(futuro, /faltam 139 dias para a prova/);
  const hoje = texto(T.Cabecalho({ ...base, examDate: '2026-12-12' }));
  assert.match(hoje, /a prova é hoje/);
  const passado = texto(T.Cabecalho({ ...base, examDate: '2026-12-01' }));
  assert.match(passado, /a prova passou há 11 dias/);
  const semData = texto(T.Cabecalho({ ...base, examDate: '' }));
  assert.doesNotMatch(semData, /prova/);
});

test('o bloco rumo à prova mostra ritmo e carga dos próximos dias', () => {
  const { T } = montarTudo(estadoVazio);
  const arvoreBloco = T.RumoProva({
    faltam: 139,
    pendentes: 12,
    ritmo: 1,
    hoje: '2026-12-12',
    carga: [
      { dia: '2026-12-12', count: 3 },
      { dia: '2026-12-13', count: 0 },
      { dia: '2026-12-14', count: 2 },
      { dia: '2026-12-15', count: 0 },
      { dia: '2026-12-16', count: 0 },
      { dia: '2026-12-17', count: 1 },
      { dia: '2026-12-18', count: 0 },
    ],
  });
  const bloco = texto(arvoreBloco);
  assert.match(bloco, /Rumo à prova · faltam 139 dias/);
  assert.match(bloco, /12 cartões pendentes/);
  assert.match(bloco, /ritmo de 1 por dia/);
  assert.match(bloco, /Carga dos próximos 7 dias/);
  const dicas = acharProps(arvoreBloco, 'title').join(' | ');
  assert.match(dicas, /12\/12: 3 cartões/);
  assert.match(dicas, /14\/12: 2 cartões/);
});

test('sem data de prova, o bloco não aparece', () => {
  const { T } = montarTudo(estadoVazio);
  assert.equal(T.RumoProva({ faltam: null, pendentes: 0, ritmo: null, hoje: '2026-12-12', carga: [] }), null);
});

test('a página de configurações oferece data da prova e exportar em CSV', () => {
  const geral = montarConfig().arvore;
  assert.ok(acharBotao(geral, 'Salvar data'), 'falta o botão de salvar a data da prova');
  assert.match(texto(geral), /Data da prova/);
  const backup = montarConfig(estadoVazio, { 0: 'backup' }).arvore;
  assert.ok(acharBotao(backup, 'Exportar cartões (CSV)'), 'falta o botão de CSV');
});

test('teto gravado fora dos chips ganha um chip próprio', () => {
  const arvore = montar(estadoVazio, { 12: 5 });
  const cinco = acharBotao(arvore, '5');
  assert.ok(cinco, 'o valor 5 deveria aparecer como chip');
  assert.equal(cinco.props['aria-pressed'], true);
  assert.equal(acharBotao(montar(estadoVazio), '5'), null);
});

test('rolarParaTopoDoCartao alinha o cartão ao topo e cai para o topo do painel', () => {
  const { T } = montarTudo(estadoVazio);
  const chamadas = [];
  const cartao = { scrollIntoView: (opcoes) => chamadas.push(['cartao', opcoes]) };
  const raiz = { scrollTo: (opcoes) => chamadas.push(['raiz', opcoes]) };
  assert.equal(T.rolarParaTopoDoCartao(cartao, raiz), true);
  assert.deepEqual(chamadas, [['cartao', { block: 'start', behavior: 'smooth' }]]);

  const subida = [];
  const raizAlternativa = { scrollTo: (opcoes) => subida.push(opcoes) };
  assert.equal(T.rolarParaTopoDoCartao(null, raizAlternativa), true);
  assert.deepEqual(subida, [{ top: 0, behavior: 'smooth' }]);

  assert.equal(T.rolarParaTopoDoCartao(null, null), false);
  assert.equal(T.rolarParaTopoDoCartao({}, {}), false);
});

test('o cartão da pergunta ativa recebe o ref de rolagem', () => {
  const arvore = montar(estadoVazio);
  const comRef = acharTodos(arvore, (no) => no.type === 'div' && no.props && no.props.ref);
  assert.ok(arvore.props.ref, 'a raiz do painel deveria manter o ref de rolagem');
  const cartao = comRef.find((no) => no !== arvore && texto(no).includes('Matemática · Q3'));
  assert.ok(cartao, 'o cartão da pergunta ativa deveria receber um ref');
  assert.notEqual(cartao.props.ref, arvore.props.ref, 'cartão e raiz deveriam ter refs distintos');
});
