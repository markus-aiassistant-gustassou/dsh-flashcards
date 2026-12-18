import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { PREFIX } from '../src/host/route.ts';
import { SettingsValidationError } from '../src/host/settings.ts';
import { makeReq, run, withStore } from './fixtures/route-harness.ts';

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
    const { recordBlocked } = await import('../src/host/sources-log.ts');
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

test('settings grava vários campos do mesmo POST de uma só vez', async () => {
  await withStore(async (handler, _store, _dir, settings) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/settings', {
      submitFromChats: false,
      dailyLimit: 12,
      examName: 'Fuvest',
      examDate: '2027-04-30',
      allowedDomains: ['exemplo.com.br'],
      sourcesEnabled: false,
    }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.settings.submitFromChats, false);
    assert.equal(res.json.settings.dailyLimit, 12);
    assert.equal(res.json.settings.examName, 'Fuvest');
    assert.equal(res.json.settings.examDate, '2027-04-30');
    assert.deepEqual(res.json.settings.allowedDomains, ['exemplo.com.br']);
    assert.equal(res.json.settings.sourcesEnabled, false);
    assert.equal(settings.submitFromChats, false);
    assert.equal(settings.dailyLimit, 12);
    const leitura = await run(handler, makeReq('GET', PREFIX + '/settings'));
    assert.equal(leitura.json.settings.examName, 'Fuvest');
    assert.deepEqual(leitura.json.settings.allowedDomains, ['exemplo.com.br']);
  });
});

test('settings recusa corpo só com campo desconhecido', async () => {
  await withStore(async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/settings', { desconhecido: true }));
    assert.equal(res.statusCode, 400);
    assert.match(res.json.error.message, /falta/);
  });
});

test('settings converte erro de validação de update em 400', async () => {
  await withStore(async (handler, _store, _dir, settings) => {
    settings.update = async () => { throw new SettingsValidationError('campo recusado'); };
    const res = await run(handler, makeReq('POST', PREFIX + '/settings', { dailyLimit: 9 }));
    assert.equal(res.statusCode, 400);
    assert.equal(res.json.error.code, 'bad-body');
    assert.equal(res.json.error.message, 'campo recusado');
  });
});

test('settings mantém erro interno de update como 500', async () => {
  await withStore(async (handler, _store, _dir, settings) => {
    settings.update = async () => { throw new Error('falha de disco'); };
    const res = await run(handler, makeReq('POST', PREFIX + '/settings', { dailyLimit: 9 }));
    assert.equal(res.statusCode, 500);
    assert.equal(res.json.error.message, 'falha de disco');
  });
});
