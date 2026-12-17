import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import { PREFIX } from '../src/host/route.ts';
import {
  PNG_1X1,
  makeReq,
  run,
  withMedia,
} from './fixtures/route-harness.ts';

test('serve o katex embarcado com cache imutavel', async () => {
  await withMedia(async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/vendor/katex/katex.min.js'));
    assert.equal(res.statusCode, 200);
    assert.match(res.headers['content-type'] ?? '', /javascript/);
    assert.match(res.headers['cache-control'] ?? '', /immutable/);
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
    assert.match(leitura.headers['cache-control'] ?? '', /immutable/);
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
