import { test } from 'node:test';
import assert from 'node:assert';
import { queueForToday } from '../src/shared/logic.ts';
import { loadClient, getClientTestApi } from './helpers/client-bundle.ts';
import type { PromptErrorInput } from './helpers/client-test-api.ts';
import { itemDe } from './helpers/test-access.ts';

const T = getClientTestApi(loadClient().plugin);

interface Chamada {
  tipo: string;
  opts?: Record<string, unknown>;
  id?: string;
  source?: unknown;
  texto?: string;
  modo?: string;
  input?: Record<string, unknown>;
}

function servicosFalsos(promptResult: unknown) {
  const chamadas: Chamada[] = [];
  const sessions = {
    async create(opts: Record<string, unknown>) {
      chamadas.push({ tipo: 'create', opts });
      return 's1';
    },
    retain(id: string, opts: { source: string }) {
      chamadas.push({ tipo: 'retain', id, source: opts.source });
      return {
        ready: Promise.resolve(),
        binding: {
          session: {
            async prompt(content: Array<{ text?: string }>, mode: string) {
              chamadas.push({ tipo: 'prompt', texto: content[0]?.text ?? '', modo: mode });
              return promptResult;
            },
          },
        },
        release() { chamadas.push({ tipo: 'release' }); },
      };
    },
  };
  const uiWorkspace = { openSession(id: string) { chamadas.push({ tipo: 'open', id }); } };
  return { chamadas, sessions, uiWorkspace };
}

test('abrirConversa cria, retém, envia, libera e abre', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: true });
  const id = await T.abrirConversa({ sessions, uiWorkspace, cwd: '/estudos', texto: 'oi' });
  assert.equal(id, 's1');
  assert.deepEqual(chamadas.map((chamada) => chamada.tipo), ['create', 'retain', 'prompt', 'release', 'open']);
  assert.equal(itemDe(chamadas, 0).opts?.cwd, '/estudos');
  assert.equal(itemDe(chamadas, 1).source, 'gateway');
  assert.equal(itemDe(chamadas, 2).texto, 'oi');
  assert.equal(itemDe(chamadas, 2).modo, 'queue');
  assert.equal(itemDe(chamadas, 4).id, 's1');
});

test('abrirConversa cria a conversa dentro do workspace da pasta', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: true });
  const workspaces = {
    async create(input: { path: string }) {
      chamadas.push({ tipo: 'workspace', input: { path: input.path } });
      return { workspaceId: 'w1', path: input.path };
    },
  };
  const id = await T.abrirConversa({ sessions, uiWorkspace, workspaces, cwd: '/estudos', texto: 'oi' });
  assert.equal(id, 's1');
  assert.deepEqual(chamadas.map((chamada) => chamada.tipo), ['workspace', 'create', 'retain', 'prompt', 'release', 'open']);
  assert.deepEqual(itemDe(chamadas, 0).input, { path: '/estudos' });
  assert.deepEqual(itemDe(chamadas, 1).opts, { workspaceId: 'w1' });
});

test('abrirConversa volta ao cwd quando a pasta nao vira workspace', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: true });
  const workspaces = {
    async create() {
      throw new Error('workspace indisponivel');
    },
  };
  await T.abrirConversa({ sessions, uiWorkspace, workspaces, cwd: '/estudos', texto: 'oi' });
  assert.deepEqual(itemDe(chamadas, 0).opts, { cwd: '/estudos' });
});

test('abrirConversa libera a referência e não abre quando o envio falha', async () => {
  const { chamadas, sessions, uiWorkspace } = servicosFalsos({ ok: false, error: { message: 'sessao ocupada' } });
  await assert.rejects(
    T.abrirConversa({ sessions, uiWorkspace, cwd: '', texto: 'oi' }),
    /sessao ocupada/,
  );
  assert.deepEqual(chamadas.map((chamada) => chamada.tipo), ['create', 'retain', 'prompt', 'release']);
  assert.equal(itemDe(chamadas, 0).opts?.cwd, undefined);
});

test('abrirConversa explica quando falta o serviço de conversas', async () => {
  await assert.rejects(T.abrirConversa({ sessions: null, uiWorkspace: {}, texto: 'x' }), /conversas/);
  await assert.rejects(T.abrirConversa({ sessions: {}, uiWorkspace: null, texto: 'x' }), /conversas/);
});

test('o prompt da variação fixa o método e manda registrar com variacaoDe', () => {
  const card = itemDe(T.CARDS, 0);
  const texto = T.montarPromptVariacao({ card, tema: { label: card.tag, level: 0, hits: 0, misses: 1 } });
  assert.match(texto, /Heloisa vai criar uma senha/);
  assert.match(texto, /variacaoDe: "q3"/);
  assert.match(texto, /dica2/);
  assert.match(texto, /Mantenha o método/);
  assert.match(texto, /nível 0 de 5/);
});

test('o prompt de destravar leva o motivo, o tema e os últimos erros', () => {
  const card = itemDe(T.CARDS, 0);
  const erros: PromptErrorInput[] = [{ card: itemDe(T.CARDS, 1), rec: { ultimaCausa: 'conta' } }];
  const texto = T.montarPromptDestravar({
    card,
    tema: { label: card.tag, level: 1, hits: 1, misses: 2 },
    motivo: 'conceito',
    erros,
  });
  assert.match(texto, /Heloisa vai criar uma senha/);
  assert.match(texto, /lacuna teórica/i);
  assert.match(texto, /nível 1 de 5, 1 acertos e 2 erros/);
  assert.match(texto, /Atenas/);
  assert.match(texto, /motivo: conta/);
  assert.match(texto, /Não entregue a resolução completa/);
});

test('o pedido de ajuda leva o tema e os erros e manda explicar sem entregar', () => {
  const card = itemDe(T.CARDS, 0);
  const erros: PromptErrorInput[] = [{ card: itemDe(T.CARDS, 1), rec: { ultimaCausa: 'conta' } }];
  const texto = T.montarPromptAjuda({
    card,
    tema: { label: card.tag, level: 2, hits: 3, misses: 4 },
    erros,
  });
  assert.match(texto, /Heloisa vai criar uma senha/);
  assert.match(texto, /Resolução que eu vou conferir/);
  assert.match(texto, /nível 2 de 5, 3 acertos e 4 erros/);
  assert.match(texto, /Atenas/);
  assert.match(texto, /motivo: conta/);
  assert.match(texto, /o que eu já entendi e onde travei/);
  assert.match(texto, /não registre nada no painel/);
  assert.match(texto, /Não entregue a resolução completa/);
});

test('o pedido de ajuda usa a explicação anterior quando existe', () => {
  const card = { numero: 'Q3', materia: 'Matemática', tema: 'Combinatória', pergunta: 'p', resposta: 'r' };
  const texto = T.montarPromptAjuda({
    card, erros: [], explicacao: { texto: 'travei na fração', at: 't1' },
  });
  assert.match(texto, /travei na fração/);
  assert.match(texto, /Tema: Matemática - Combinatória/);
});

test('o histórico do tema junta os últimos erros e ignora outro tema', () => {
  const cards = [
    { id: 'a', tag: 'Área - assunto', numero: 'Q1', pergunta: 'pa' },
    { id: 'b', tag: 'Área - assunto', numero: 'Q2', pergunta: 'pb' },
    { id: 'c', tag: 'Outra - coisa', numero: 'Q3', pergunta: 'pc' },
  ];
  const progress = {
    a: { misses: 1, at: '2026-12-01' },
    b: { misses: 2, at: '2026-12-05' },
    c: { misses: 1, at: '2026-12-09' },
  };
  const linhas = T.errosDoTema(cards, progress, 'Área - assunto', 2);
  assert.deepEqual(linhas.map((item) => item.card.id), ['b', 'a']);
});

test('variação pendente é reconhecida e some depois da resposta', () => {
  const cards: Array<{ id: string; variacaoDe?: string }> = [{ id: 'a' }, { id: 'v', variacaoDe: 'a' }];
  assert.ok(T.variacaoPendenteDe(cards, {}, 'a'));
  assert.equal(T.variacaoPendenteDe(cards, { v: { answeredOn: '2026-12-09' } }, 'a'), null);
  const pai = T.cardPai(cards, itemDe(cards, 1));
  assert.ok(pai);
  assert.equal(pai.id, 'a');
});

test('variação pendente vai na frente dos outros cartões do mesmo atraso', () => {
  const cards = [
    { id: 'a', tag: 'Área - assunto' },
    { id: 'v', tag: 'Área - assunto', variacaoDe: 'a' },
    { id: 'b', tag: 'Área - assunto' },
  ];
  const progress = { b: { nextDue: '2026-12-09', streak: 2 } };
  const fila = queueForToday(progress, cards, {}, '2026-12-09', 10);
  assert.deepEqual(fila.map((card) => card.id), ['v', 'b', 'a']);
});

test('o destravar no chat manda o que eu escrevi e não pede de novo', () => {
  const card = { numero: 'Q3', materia: 'Matemática', tema: 'Combinatória', pergunta: 'p', resposta: 'r' };
  const comTexto = T.montarPromptDestravar({
    card, motivo: 'conta', erros: [], explicacao: { texto: 'travei na fração', at: 't1' },
  });
  assert.match(comTexto, /travei na fração/);
  assert.match(comTexto, /Já contei o que escrevi/);
  assert.doesNotMatch(comTexto, /Comece me perguntando/);

  const semTexto = T.montarPromptDestravar({ card, motivo: '', erros: [] });
  assert.match(semTexto, /Comece me perguntando/);
  assert.doesNotMatch(semTexto, /Já contei o que escrevi/);
});
