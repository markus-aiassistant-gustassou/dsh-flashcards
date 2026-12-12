import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createStore } from '../lib/store.js';
import { createSettings } from '../lib/settings.js';
import { createHandler, PREFIX } from '../lib/route.js';

function makeReq(method, url, body, headers = {}) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  stream.method = method;
  stream.url = url;
  stream.headers = { host: 'localhost:3079', ...headers };
  return stream;
}

function makeRes() {
  const chunks = [];
  return {
    statusCode: 0,
    headers: {},
    setHeader(key, value) {
      this.headers[key.toLowerCase()] = value;
    },
    end(chunk) {
      if (chunk !== undefined) chunks.push(Buffer.from(chunk));
      this.body = Buffer.concat(chunks).toString('utf8');
    },
    get json() {
      return JSON.parse(this.body);
    },
  };
}

async function run(handler, request) {
  const res = makeRes();
  await handler(request, res);
  return res;
}

async function withStore(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-route-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    settings.seedWorkspaceRoots([dir]);
    return await fn(createHandler({
      store,
      settings,
      dataDir: dir,
    }), store, dir, settings);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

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
    assert.equal((await store.read()).app, 'dsh-flashcards');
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

async function withGuard(guard, fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-route-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    return await fn(createHandler({ store, settings, guard }), store);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('POST do painel funde com o cartão que o chat acabou de criar', async () => {
  await withStore(async (handler, store) => {
    const { submitDifficulty } = await import('../lib/submit.js');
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
    const salvos = [];
    const handler = createHandler({
      store,
      settings,
      onStateSaved: (state) => { salvos.push(state); },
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
    assert.equal(salvos[0].themes['area-assunto'].level, 2);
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

// ---------------- arquivos do plugin e imagens ----------------

const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function withMedia(fn) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-media-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    const imagesDir = path.join(dir, 'images');
    const vendorDir = path.join(dir, 'vendor');
    await fs.mkdir(vendorDir, { recursive: true });
    await fs.writeFile(path.join(vendorDir, 'katex.min.js'), 'window.katex={};', 'utf8');
    const handler = createHandler({
      store,
      settings,
      imagesDir,
      vendorDir,
    });
    return await fn(handler, imagesDir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('serve o katex embarcado com cache imutavel', async () => {
  await withMedia(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/vendor/katex/katex.min.js'));
    assert.equal(res.statusCode, 200);
    assert.match(res.headers['content-type'], /javascript/);
    assert.match(res.headers['cache-control'], /immutable/);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.body, 'window.katex={};');
  });
});

test('recusa caminho fora da lista do vendor', async () => {
  await withMedia(async (handler) => {
    const traversal = await run(handler, makeReq('GET', PREFIX + '/vendor/katex/%2e%2e%2findex.js'));
    assert.equal(traversal.statusCode, 404);
    const arquivo = await run(handler, makeReq('GET', PREFIX + '/vendor/katex/package.json'));
    assert.equal(arquivo.statusCode, 404);
    const metodo = await run(handler, makeReq('POST', PREFIX + '/vendor/katex/katex.min.js'));
    assert.equal(metodo.statusCode, 405);
  });
});

test('envia e serve a imagem do cartao', async () => {
  await withMedia(async (handler, imagesDir) => {
    const envio = await run(handler, makeReq('POST', PREFIX + '/image', { data: PNG_1X1 }));
    assert.equal(envio.statusCode, 200);
    assert.match(envio.json.image.id, /^[a-f0-9]{64}$/);
    assert.equal(envio.json.image.mediaType, 'image/png');
    const arquivos = await fs.readdir(imagesDir);
    assert.deepEqual(arquivos, [envio.json.image.id + '.png']);

    const leitura = await run(handler, makeReq('GET', PREFIX + '/image/' + envio.json.image.id));
    assert.equal(leitura.statusCode, 200);
    assert.equal(leitura.headers['content-type'], 'image/png');
    assert.match(leitura.headers['cache-control'], /immutable/);
    assert.equal(Number(leitura.headers['content-length']) > 0, true);

    const semImagem = await run(handler, makeReq('GET', PREFIX + '/image/' + 'f'.repeat(64)));
    assert.equal(semImagem.statusCode, 404);
    const idInvalido = await run(handler, makeReq('GET', PREFIX + '/image/abc'));
    assert.equal(idInvalido.statusCode, 404);
  });
});

test('recusa imagem invalida e metodo errado no envio', async () => {
  await withMedia(async (handler) => {
    const invalida = await run(handler, makeReq('POST', PREFIX + '/image', { data: Buffer.from('texto').toString('base64') }));
    assert.equal(invalida.statusCode, 400);
    assert.match(invalida.json.error.message, /PNG, JPEG ou WebP/);
    const vazia = await run(handler, makeReq('POST', PREFIX + '/image', {}));
    assert.equal(vazia.statusCode, 400);
    const metodo = await run(handler, makeReq('GET', PREFIX + '/image'));
    assert.equal(metodo.statusCode, 405);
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

test('as preferências de fontes são lidas e gravadas pela rota', async () => {
  await withStore(async (handler) => {
    let res = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.settings.sourcesEnabled, true);
    assert.equal(res.json.settings.allowSourceRequests, true);
    assert.equal(res.json.settings.allowedDomains.length, 0);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', {
      sourcesEnabled: false,
      allowedDomains: ['https://Foo.com/x', 'exemplo.com.br'],
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.settings.sourcesEnabled, false);
    assert.deepEqual(res.json.settings.allowedDomains, ['foo.com', 'exemplo.com.br']);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { allowSourceRequests: false }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.settings.allowSourceRequests, false);

    res = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(res.json.settings.sourcesEnabled, false);
    assert.equal(res.json.settings.allowSourceRequests, false);
    assert.deepEqual(res.json.settings.allowedDomains, ['foo.com', 'exemplo.com.br']);
  });
});

test('a rota recusa ajuste de fonte inválido com o motivo', async () => {
  await withStore(async (handler) => {
    let res = await run(handler, makeReq('POST', PREFIX + '/settings', { allowedDomains: ['br'] }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /sufixo genérico/);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { allowedDomains: 'exemplo.com.br' }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /lista/);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { sourcesEnabled: 'sim' }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /verdadeiro ou falso/);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { allowSourceRequests: 1 }));
    assert.equal(res.statusCode, 400);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', {}));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /falta/);
  });
});

test('a rota das tentativas esconde domínio já liberado e limpa a lista', async () => {
  await withStore(async (handler, store, dir, settings) => {
    await settings.setAllowedDomains(['exemplo.com.br']);
    const { recordBlocked } = await import('../lib/sources-log.js');
    await recordBlocked(dir, { host: 'google.com', url: 'https://google.com/x?q=1' });
    await recordBlocked(dir, { host: 'exemplo.com.br', url: 'https://exemplo.com.br/x' });

    let res = await run(handler, makeReq('GET', PREFIX + '/sources'));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.blocked.length, 1);
    assert.equal(res.json.blocked[0].host, 'google.com');
    assert.equal(res.json.blocked[0].url, 'https://google.com/x');

    res = await run(handler, makeReq('POST', PREFIX + '/sources/clear', {}));
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json.blocked, []);

    res = await run(handler, makeReq('GET', PREFIX + '/sources'));
    assert.deepEqual(res.json.blocked, []);
  });
});

test('a rota das tentativas só aceita o método certo', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/sources', {}));
    assert.equal(res.statusCode, 405);
  });
});

test('settings troca a pasta de estudos e recusa caminho inválido', async () => {
  await withStore(async (handler, _store, dir) => {
    const pasta = path.join(dir, 'estudos');
    await fs.mkdir(pasta);

    let res = await run(handler, makeReq('POST', PREFIX + '/settings', { workspaceRoots: [pasta] }));
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json.settings.workspaceRoots, [pasta]);

    res = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.deepEqual(res.json.settings.workspaceRoots, [pasta]);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { workspaceRoots: ['/nao/existe'] }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /não existe/);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { workspaceRoots: ['relativa'] }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /absoluto/);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { workspaceRoots: [] }));
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json.settings.workspaceRoots, []);
  });
});

test('settings grava o nome do vestibular e recusa texto inválido', async () => {
  await withStore(async (handler) => {
    let res = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(res.json.settings.examName, '');

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { examName: ' Fuvest ' }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.settings.examName, 'Fuvest');

    res = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(res.json.settings.examName, 'Fuvest');

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { examName: 'a'.repeat(81) }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /80/);

    res = await run(handler, makeReq('POST', PREFIX + '/settings', { examName: 'a\nb' }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /quebra/);
  });
});

test('settings grava a data da prova e recusa data inválida', async () => {
  await withStore(async (handler, _store, _dir, settings) => {
    const salvo = await run(handler, makeReq('POST', PREFIX + '/settings', { examDate: '2027-04-30' }));
    assert.equal(salvo.statusCode, 200);
    assert.equal(salvo.json.settings.examDate, '2027-04-30');
    assert.equal(settings.examDate, '2027-04-30');

    const invalido = await run(handler, makeReq('POST', PREFIX + '/settings', { examDate: '2026-02-30' }));
    assert.equal(invalido.statusCode, 400);
    assert.equal(settings.examDate, '2027-04-30');

    const limpo = await run(handler, makeReq('POST', PREFIX + '/settings', { examDate: '' }));
    assert.equal(limpo.statusCode, 200);
    assert.equal(limpo.json.settings.examDate, '');
  });
});
