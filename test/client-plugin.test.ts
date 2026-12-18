import { test } from 'node:test';
import assert from 'node:assert';
import {
  createMemoryStorage,
  getClientTestApi,
  loadClient,
  type StorageLike,
} from './helpers/client-bundle.ts';
import { readClientSourceCorpus } from './helpers/client-sources.ts';

const T = getClientTestApi(loadClient().plugin);
const PACOTE = '@local/dsh-flashcards';

test('o módulo continua sendo um plugin do DSH', () => {
  const { plugin, definition } = loadClient();
  assert.equal(definition.id, PACOTE);
  assert.equal(typeof plugin.apply, 'function');
  assert.deepEqual(plugin.inject, ['slots', 'locale']);
  assert.equal(Object.prototype.propertyIsEnumerable.call(plugin, '__test'), false);
});

test('o botão de configurações abre este plugin no painel de Plugins', () => {
  const chamadas: string[] = [];
  const ctx = {
    get: (nome: string) => (nome === 'pluginNavigation'
      ? { openBundle: (pacote: string) => chamadas.push(pacote) }
      : null),
  };
  assert.equal(T.abrirConfiguracoesDoPlugin(ctx), true);
  assert.deepEqual(chamadas, [PACOTE]);
});

test('o serviço de navegação ausente ou quebrado devolve false', () => {
  assert.equal(T.abrirConfiguracoesDoPlugin(null), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({ get: () => null }), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({ get: () => ({}) }), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({ get: () => ({ openBundle: 'x' }) }), false);
  assert.equal(T.abrirConfiguracoesDoPlugin({
    get: () => ({ openBundle() { throw new Error('sem painel'); } }),
  }), false);
});

test('o painel usa os nomes reais das variáveis do tema', () => {
  const source = readClientSourceCorpus(['.ts']);
  for (const inventada of ['--dsw-alias-text,', '--dsw-alias-text-muted', '--dsw-alias-border,', '--dsw-alias-surface', '--dsw-alias-accent']) {
    assert.equal(source.includes(inventada), false, 'variável que não existe no tema: ' + inventada);
  }
  for (const real of ['--dsw-alias-label-primary', '--dsw-alias-label-tertiary', '--dsw-alias-border-l2']) {
    assert.equal(source.includes(real), true, 'variável do tema ausente: ' + real);
  }
});

test('saveState devolve falso quando o navegador recusa a cópia', () => {
  const storage: StorageLike = {
    getItem: () => null,
    setItem() { throw new Error('cota cheia'); },
    removeItem: () => {},
  };
  const T2 = getClientTestApi(loadClient({ storage }).plugin);
  assert.equal(T2.saveState({ version: 3, progress: {}, cards: [], deleted: [], themes: {} }), false);
  const normal = getClientTestApi(loadClient({ storage: createMemoryStorage() }).plugin);
  assert.equal(normal.saveState({ version: 3, progress: {}, cards: [], deleted: [], themes: {} }), true);
});

test('413 é reconhecido como corpo grande e 500 não é', () => {
  const grande = T.pushErrorInfo({ status: 413 }, { error: { code: 'body-too-large', message: 'corpo acima' } });
  assert.equal(grande.tooLarge, true);
  assert.equal(grande.message, 'corpo acima');
  const outro = T.pushErrorInfo({ status: 500 }, { error: { code: 'internal', message: 'falhou' } });
  assert.equal(outro.tooLarge, false);
  assert.equal(T.pushErrorInfo({ status: 400 }, null).tooLarge, false);
});

test('a diferença em dias entre duas datas não escorrega no fuso', () => {
  assert.equal(T.diasEntre('2026-12-12', '2026-12-13'), 1);
  assert.equal(T.diasEntre('2026-12-12', '2026-12-12'), 0);
  assert.equal(T.diasEntre('2026-12-12', '2026-12-10'), -2);
  assert.equal(T.diasEntre('2026-12-12', '2027-04-30'), 139);
  assert.equal(T.diasEntre('2026-02-28', '2026-03-01'), 1);
  assert.equal(T.diasEntre('', '2026-12-12'), null);
  assert.equal(T.diasEntre('2026-02-30', '2026-03-01'), null);
});

test('o campo de CSV escapa aspas, vírgula e quebra de linha', () => {
  assert.equal(T.campoCsv('simples'), 'simples');
  assert.equal(T.campoCsv('com, vírgula'), '"com, vírgula"');
  assert.equal(T.campoCsv('com "aspas"'), '"com ""aspas"""');
  assert.equal(T.campoCsv('linha 1\nlinha 2'), '"linha 1\nlinha 2"');
  assert.equal(T.campoCsv('ponto; e vírgula'), 'ponto; e vírgula');
  assert.equal(T.campoCsv(null), '');
  assert.equal(T.campoCsv(7), '7');
});

test('o CSV de cartões traz BOM, cabeçalho e o progresso', () => {
  const csv = T.csvDeCartoes([
    {
      id: 'c1', numero: 'Chat 1', materia: 'Matemática', tema: 'Porcentagem',
      tag: 'Matemática - Porcentagem', pergunta: 'Quanto é "20%" de 150?',
      resposta: '30', dica: 'Divida por 5.', dica2: '',
      alternativas: ['20', '30', '40'], correta: 1,
    },
    {
      id: 'c2', numero: 'Q3', materia: 'Matemática', tema: 'Combinatória',
      tag: 'Análise combinatória - princípio multiplicativo',
      pergunta: 'Senha\ncom 3 letras?', resposta: 'x', dica: '', dica2: '',
    },
  ], {
    c1: { stage: 2, hits: 3, misses: 1, nextDue: '2026-12-20', streak: 0 },
  }, { c2: { at: 't1', oculto: true } });

  assert.ok(csv.startsWith('\ufeff'), 'falta o BOM para o Excel');
  assert.match(csv.slice(1), /^numero,materia,tema,tag,pergunta,resposta,dica,dica2,degrau,acertos,erros,proxima_revisao,sequencia_erros,arquivado,alternativas,correta/);
  assert.match(csv, /Chat 1,Matemática,Porcentagem,Matemática - Porcentagem,"Quanto é ""20%"" de 150\?",30,Divida por 5\.,,2,3,1,2026-12-20,0,nao,"A\) 20\nB\) 30\nC\) 40",B/);
  assert.match(csv, /"Senha\ncom 3 letras\?"/);
  const linhas = csv.split('\r\n').filter(Boolean);
  assert.equal(linhas.length, 3);
  assert.equal(linhas[2]?.startsWith('Q3,Matemática,Combinatória'), true);
  assert.equal(linhas[2]?.endsWith(',0,sim,,'), true);
  assert.ok(csv.endsWith('\r\n'));
});
