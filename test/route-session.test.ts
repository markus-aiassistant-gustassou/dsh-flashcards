import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { createSettings } from '../src/host/settings.ts';
import { createHandler, PREFIX } from '../src/host/route.ts';
import { createSessaoStore } from '../src/host/sessao-store.ts';
import { makeReq, run } from './fixtures/route-harness.ts';

type Handler = ReturnType<typeof createHandler>;

async function comSessao(fn: (handler: Handler, dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-sessao-'));
  try {
    const handler = createHandler({
      store: createStore(dir),
      settings: createSettings(dir),
      dataDir: dir,
      sessaoStore: createSessaoStore(dir),
    });
    await fn(handler, dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

const DOC = {
  versao: 1,
  mini: {
    salvoEm: '2026-12-19T12:00:00.000Z',
    minimizado: true,
    estado: {
      itens: ['q1', 'q2'],
      indice: 1,
      fase: 'pergunta',
      restante: 90,
      duracao: 150,
      esgotado: false,
      respostas: [{ cardId: 'q1', ok: true, causa: '', segundos: 40, esgotado: false }],
      semente: 7,
      filtros: { materia: '', area: '', status: 'todos', tema: '' },
      livre: false,
    },
  },
  custom: null,
  quadro: null,
};

test('a loja grava o documento e lê de volta o mesmo retrato', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-sessao-loja-'));
  try {
    const store = createSessaoStore(dir);
    assert.equal(await store.read(), null);
    const salvo = await store.save(DOC);
    assert.equal(salvo.mini?.estado?.indice, 1);
    assert.deepEqual(await store.read(), salvo);
    await fs.writeFile(store.file, '{corrompido', 'utf8');
    assert.equal(await store.read(), null, 'arquivo corrompido vira ausência, não erro');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('GET session sem retrato devolve nulo e POST grava para o GET seguinte', async () => {
  await comSessao(async (handler) => {
    const antes = await run(handler, makeReq('GET', PREFIX + '/session'));
    assert.equal(antes.statusCode, 200);
    assert.equal(antes.json.sessao, null);

    const postado = await run(handler, makeReq('POST', PREFIX + '/session', { sessao: DOC }));
    assert.equal(postado.statusCode, 200);
    assert.equal(postado.json.sessao.mini.estado.indice, 1);
    assert.equal(postado.json.sessao.mini.minimizado, true);

    const depois = await run(handler, makeReq('GET', PREFIX + '/session'));
    assert.equal(depois.json.sessao.mini.estado.indice, 1);
    assert.equal(depois.json.sessao.mini.estado.restante, 90);
  });
});

test('POST session sem o documento devolve 400', async () => {
  await comSessao(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/session', { outra: true }));
    assert.equal(res.statusCode, 400);
  });
});

test('PUT em session devolve 405', async () => {
  await comSessao(async (handler) => {
    const res = await run(handler, makeReq('PUT', PREFIX + '/session'));
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'GET, POST');
  });
});
