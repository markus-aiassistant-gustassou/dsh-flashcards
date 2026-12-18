import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { createSettings } from '../src/host/settings.ts';
import { createHandler, PREFIX } from '../src/host/route.ts';
import { makeReq, run, withGuard, withStore } from './fixtures/route-harness.ts';
import { asTestState } from './fixtures/state.ts';

test('GET state sem arquivo devolve null', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.state, null);
  });
});

test('POST state grava e o GET seguinte encontra', async () => {
  await withStore(async (handler, store, _dir, settings) => {
    const state = { version: 2, progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10' } }, cards: [] };
    const posted = await run(handler, makeReq('POST', PREFIX + '/state', { state }));
    assert.equal(posted.statusCode, 200);
    assert.equal(posted.json.ok, true);

    const read = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(read.json.state.progress.q3.stage, 1);
    assert.equal((await store.read())?.app, 'dsh-flashcards');
  });
});

test('settings mostra o modo ligado e aceita desligar', async () => {
  await withStore(async (handler, _store, dir, settings) => {
    const before = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(before.statusCode, 200);
    assert.equal(before.json.settings.submitFromChats, true);
    assert.deepEqual(before.json.settings.workspaceRoots, [dir]);

    const posted = await run(handler, makeReq('POST', PREFIX + '/settings', { submitFromChats: false }));
    assert.equal(posted.statusCode, 200);
    assert.equal(posted.json.settings.submitFromChats, false);
    assert.equal(settings.submitFromChats, false);

    const after = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(after.json.settings.submitFromChats, false);
  });
});

test('settings recusa corpo sem booleano', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/settings', { submitFromChats: 'sim' }));
    assert.equal(res.statusCode, 400);
  });
});

test('origem de outro site e recusada', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state', undefined, { 'sec-fetch-site': 'cross-site' }));
    assert.equal(res.statusCode, 403);
  });
});

test('Origin diferente do Host e recusada', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state', undefined, { origin: 'https://exemplo.test', host: '127.0.0.1:3079' }));
    assert.equal(res.statusCode, 403);
  });
});

test('metodo nao permitido devolve 405 com Allow', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('PUT', PREFIX + '/state'));
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'GET, POST');
  });
});

test('POST sem state devolve 400', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/state', { nada: true }));
    assert.equal(res.statusCode, 400);
  });
});

test('health nao expoe o caminho do arquivo', async () => {
  await withStore(async (handler, store, _dir, settings) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/health'));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.file, undefined);
    assert.equal(res.json.submitFromChats, settings.submitFromChats);
    assert.equal(res.json.timeZone, settings.timeZone);
  });
});

test('POST do painel funde com o cartão que o chat acabou de criar', async () => {
  await withStore(async (handler, store) => {
    const { submitDifficulty } = await import('../src/host/submit.ts');
    await submitDifficulty({
      store,
      input: { materia: 'Física', tema: 'Espelho', pergunta: 'p', resposta: 'r' },
    });
    const stale = {
      version: 2,
      progress: { q27: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T10:05:00.000Z' } },
      cards: [],
      deleted: [],
    };
    const posted = await run(handler, makeReq('POST', PREFIX + '/state', { state: stale }));
    assert.equal(posted.statusCode, 200);
    assert.equal(posted.json.state.cards.length, 1);
    assert.equal(posted.json.state.progress.q27.hits, 1);
    const read = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(read.json.state.cards.length, 1);
  });
});

test('POST state preserva tag, tema apagado, edição e arquivamento no disco', async () => {
  await withStore(async (handler) => {
    const posted = await run(handler, makeReq('POST', PREFIX + '/state', {
      state: {
        version: 4,
        progress: {},
        cards: [],
        deleted: [],
        themes: {},
        tags: { q3: { tag: 'Tema restaurado', at: '2026-12-09T10:00:00.000Z' } },
        themeDeleted: [{ key: 'tema-antigo', at: '2026-12-09T10:00:00.000Z' }],
        edits: {
          q27: {
            pergunta: 'Pergunta restaurada', resposta: 'Resposta restaurada', dica: '', dica2: '',
            at: '2026-12-09T10:00:00.000Z',
          },
        },
        ocultos: { q28: { at: '2026-12-09T10:00:00.000Z', oculto: true } },
      },
    }));
    assert.equal(posted.statusCode, 200);
    assert.equal(posted.json.state.tags.q3.tag, 'Tema restaurado');
    assert.deepEqual(posted.json.state.themeDeleted, [{ key: 'tema-antigo', at: '2026-12-09T10:00:00.000Z' }]);
    assert.equal(posted.json.state.edits.q27.pergunta, 'Pergunta restaurada');
    assert.equal(posted.json.state.ocultos.q28.oculto, true);
    const read = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(read.json.state.tags.q3.tag, 'Tema restaurado');
    assert.equal(read.json.state.edits.q27.pergunta, 'Pergunta restaurada');
    assert.equal(read.json.state.ocultos.q28.oculto, true);
  });
});

test('caminho desconhecido devolve 404 e prefixo parecido não é aceito', async () => {
  await withStore(async (handler) => {
    const unknown = await run(handler, makeReq('GET', PREFIX + '/nao-existe'));
    assert.equal(unknown.statusCode, 404);
    const parecido = await run(handler, makeReq('GET', PREFIX + 'X/state'));
    assert.equal(parecido.statusCode, 404);
  });
});

test('corpo acima do limite devolve 413', async () => {
  await withStore(async (handler) => {
    const body = { state: { version: 2, progress: {}, cards: [], filler: 'x'.repeat(600 * 1024) } };
    const res = await run(handler, makeReq('POST', PREFIX + '/state', body));
    assert.equal(res.statusCode, 413);
  });
});

test('guarda de sessão recusa sem autenticação', async () => {
  await withGuard(() => 401, async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(res.statusCode, 401);
  });
  await withGuard(() => 403, async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(res.statusCode, 403);
  });
  await withGuard(() => undefined, async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.equal(res.statusCode, 200);
  });
});

test('metodo errado em rota conhecida devolve 405', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('PUT', PREFIX + '/settings'));
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'GET, POST');
  });
});

test('POST state avisa quem mantém o retrato dos temas', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-route-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    const salvos: ReturnType<typeof asTestState>[] = [];
    const handler = createHandler({
      store,
      settings,
      onStateSaved: (state: unknown) => { salvos.push(asTestState(state)); },
    });
    const res = await run(handler, makeReq('POST', PREFIX + '/state', {
      state: {
        version: 2,
        progress: {},
        cards: [],
        deleted: [],
        themes: { 'area-assunto': { label: 'Área - assunto', level: 2, hits: 2, misses: 0, at: 't1' } },
      },
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(salvos.length, 1);
    assert.equal(salvos[0]?.themes['area-assunto']?.level, 2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('erro no aviso dos temas não derruba a gravação', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-route-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    const handler = createHandler({
      store,
      settings,
      onStateSaved: () => { throw new Error('falha de proposito'); },
    });
    const res = await run(handler, makeReq('POST', PREFIX + '/state', {
      state: { version: 2, progress: {}, cards: [], deleted: [] },
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.ok, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('settings devolve e grava o teto de revisões', async () => {
  await withStore(async (handler, _store, _dir, settings) => {
    const inicial = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(inicial.statusCode, 200);
    assert.equal(inicial.json.settings.dailyLimit, 8);

    const salvo = await run(handler, makeReq('POST', PREFIX + '/settings', { dailyLimit: 12 }));
    assert.equal(salvo.statusCode, 200);
    assert.equal(salvo.json.settings.dailyLimit, 12);
    assert.equal(settings.dailyLimit, 12);

    const lido = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(lido.json.settings.dailyLimit, 12);
  });
});

test('settings recusa teto inválido', async () => {
  await withStore(async (handler) => {
    for (const valor of [0, 51, 2.5, 'abc', null]) {
      const res = await run(handler, makeReq('POST', PREFIX + '/settings', { dailyLimit: valor }));
      assert.equal(res.statusCode, 400, 'aceitou ' + JSON.stringify(valor));
    }
  });
});

test('settings aceita mudar só o modo e preserva o teto', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/settings', { submitFromChats: false }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.settings.submitFromChats, false);
    assert.equal(res.json.settings.dailyLimit, 8);
  });
});

test('POST state une o mapa de constância dos dois lados', async () => {
  await withStore(async (handler, store) => {
    await store.write({
      version: 3,
      progress: {},
      cards: [],
      deleted: [],
      daily: { '2026-12-09': ['q3'] },
    });
    const posted = await run(handler, makeReq('POST', PREFIX + '/state', {
      state: {
        version: 3,
        progress: {},
        cards: [],
        deleted: [],
        daily: { '2026-12-09': ['q27'], '2026-12-08': ['q40'] },
      },
    }));
    assert.equal(posted.statusCode, 200);
    assert.deepEqual(posted.json.state.daily, {
      '2026-12-08': ['q40'],
      '2026-12-09': ['q27', 'q3'],
    });
    const read = await run(handler, makeReq('GET', PREFIX + '/state'));
    assert.deepEqual(read.json.state.daily, posted.json.state.daily);
  });
});

test('sem Host, a reserva da rota recusa', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state', undefined, { host: '' }));
    assert.equal(res.statusCode, 403);
    assert.equal(res.json.error.code, 'forbidden');
  });
});

test('com Host e mesma origem, a reserva aceita', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/state', undefined, { origin: 'http://localhost:3079' }));
    assert.equal(res.statusCode, 200);
  });
});
