import { test } from 'node:test';
import assert from 'node:assert';
import { semanaDe } from '../src/shared/anotacoes.ts';
import { estadoVazio, HOJE, montar, montarConfig, montarTudo } from './helpers/render-panel.ts';
import {
  acharBotao,
  acharProps,
  acharTipo,
  acharTodos,
  noRaiz,
  texto,
} from './helpers/render-tree.ts';

test('o cartão revelado oferece escrever como resolveu e mostra a frase anterior', () => {
  const arvore = montar({
    ...estadoVazio,
    explicacoes: { q3: { texto: 'decompus em dois triângulos', at: '2020-01-05T12:00:00.000Z' } },
  }, { base: { revealed: true } });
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
  }, { base: { revealed: true } });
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
  const semana = semanaDe(HOJE);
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

  const aberto = texto(montar(estado, { base: { revealed: true } }));
  assert.match(aberto, /fórmula/);
  assert.equal(acharBotao(montar(estado, { base: { revealed: true } }), 'Mostrar lacuna'), null);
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
  const arvore = montar(estadoVazio, { host: { dailyLimit: 5 } });
  const cinco = acharBotao(arvore, '5');
  assert.ok(cinco, 'o valor 5 deveria aparecer como chip');
  assert.equal(cinco.props['aria-pressed'], true);
  assert.equal(acharBotao(montar(estadoVazio), '5'), null);
});

test('rolarParaTopoDoCartao alinha o cartão ao topo e cai para o topo do painel', () => {
  const { T } = montarTudo(estadoVazio);
  const chamadas: unknown[] = [];
  const cartao = { scrollIntoView: (opcoes: unknown) => chamadas.push(['cartao', opcoes]) };
  const raiz = { scrollTo: (opcoes: unknown) => chamadas.push(['raiz', opcoes]) };
  assert.equal(T.rolarParaTopoDoCartao(cartao, raiz), true);
  assert.deepEqual(chamadas, [['cartao', { block: 'start', behavior: 'smooth' }]]);

  const subida: unknown[] = [];
  const raizAlternativa = { scrollTo: (opcoes: unknown) => subida.push(opcoes) };
  assert.equal(T.rolarParaTopoDoCartao(null, raizAlternativa), true);
  assert.deepEqual(subida, [{ top: 0, behavior: 'smooth' }]);

  assert.equal(T.rolarParaTopoDoCartao(null, null), false);
  assert.equal(T.rolarParaTopoDoCartao({}, {}), false);
});

test('o cartão da pergunta ativa recebe o ref de rolagem', () => {
  const arvore = montar(estadoVazio);
  const raiz = noRaiz(arvore);
  const comRef = acharTodos(arvore, (no) => no.type === 'div' && Boolean(no.props.ref));
  assert.ok(raiz.props.ref, 'a raiz do painel deveria manter o ref de rolagem');
  const cartao = comRef.find((no) => no !== raiz && texto(no).includes('Matemática · Q3'));
  assert.ok(cartao, 'o cartão da pergunta ativa deveria receber um ref');
  assert.notEqual(cartao.props.ref, raiz.props.ref, 'cartão e raiz deveriam ter refs distintos');
});
