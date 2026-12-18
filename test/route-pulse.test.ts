import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { createSettings } from '../src/host/settings.ts';
import { createHandler, PREFIX } from '../src/host/route.ts';
import { recordBlocked, BLOCKED_NAME } from '../src/host/sources-log.ts';
import { makeReq, run, withStore } from './fixtures/route-harness.ts';

test('o pulso devolve tokens estaveis e muda cada canal quando o arquivo muda', async () => {
  await withStore(async (handler, store, dir, settings) => {
    const primeira = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.equal(primeira.statusCode, 200);
    assert.equal(primeira.json.ok, true);
    const tokens = primeira.json.tokens as Record<string, unknown>;
    for (const canal of ['state', 'settings', 'simulado', 'sources']) {
      assert.equal(typeof tokens[canal], 'string', 'token ausente: ' + canal);
    }
    const segunda = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.deepEqual(segunda.json.tokens, primeira.json.tokens, 'tokens deveriam ficar parados sem escrita');

    await store.write({ version: 4, progress: {}, cards: [] });
    const depoisEstado = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.notEqual(depoisEstado.json.tokens.state, tokens.state);

    await settings.setExamName('Fuvest');
    const depoisAjustes = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.notEqual(depoisAjustes.json.tokens.settings, depoisEstado.json.tokens.settings);
    assert.notEqual(depoisAjustes.json.tokens.sources, depoisEstado.json.tokens.sources);

    await fs.writeFile(path.join(dir, 'simulado-custom.json'), JSON.stringify({ version: 1, id: 'novo' }), 'utf8');
    const depoisSimulado = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.notEqual(depoisSimulado.json.tokens.simulado, depoisAjustes.json.tokens.simulado);

    await recordBlocked(dir, { host: 'exemplo.com', url: 'https://exemplo.com/x' });
    assert.equal((await fs.stat(path.join(dir, BLOCKED_NAME))).isFile(), true);
    const depoisBloqueio = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.notEqual(depoisBloqueio.json.tokens.sources, depoisSimulado.json.tokens.sources);
  });
});

test('o pulso devolve null nos canais sem armazenamento', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-pulse-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    const handler = createHandler({ store, settings });
    const res = await run(handler, makeReq('GET', PREFIX + '/pulse'));
    assert.equal(res.statusCode, 200);
    assert.equal(typeof res.json.tokens.state, 'string');
    assert.equal(typeof res.json.tokens.settings, 'string');
    assert.equal(res.json.tokens.simulado, null);
    assert.equal(res.json.tokens.sources, null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o pulso so aceita GET', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/pulse', {}));
    assert.equal(res.statusCode, 405);
  });
});
