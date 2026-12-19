import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { createSettings } from '../src/host/settings.ts';
import { createHandler, PREFIX } from '../src/host/route.ts';
import { ErroOcr, type ExecutorOcr } from '../src/host/ocr-quadro.ts';
import { makeReq, PNG_1X1, run } from './fixtures/route-harness.ts';

// Monta o tratador com um executor de OCR dublê, sem chamar o Tesseract real.
async function comHandler(executor: ExecutorOcr, fn: (handler: ReturnType<typeof createHandler>) => Promise<void>): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-ocr-'));
  try {
    const handler = createHandler({
      store: createStore(dir),
      settings: createSettings(dir),
      dataDir: dir,
      boardOcrExecutor: executor,
    });
    await fn(handler);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

const executorOk: ExecutorOcr = async () => ' 2 + 3 = 5 \n';

test('POST board-ocr devolve o texto reconhecido', async () => {
  await comHandler(executorOk, async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/board-ocr', { data: 'data:image/png;base64,' + PNG_1X1 }));
    assert.equal(res.statusCode, 200);
    assert.equal(res.json.ok, true);
    assert.equal(res.json.texto, '2 + 3 = 5');
  });
});

test('GET em board-ocr devolve 405', async () => {
  await comHandler(executorOk, async (handler) => {
    const res = await run(handler, makeReq('GET', PREFIX + '/board-ocr'));
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, 'POST');
  });
});

test('imagem inválida em board-ocr devolve 400', async () => {
  await comHandler(executorOk, async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/board-ocr', { data: 'não é imagem' }));
    assert.equal(res.statusCode, 400);
    assert.equal(res.json.error.code, 'bad-image');
  });
});

test('motor ausente em board-ocr devolve 503', async () => {
  const executor: ExecutorOcr = async () => {
    throw new ErroOcr('indisponivel', 'tesseract ausente');
  };
  await comHandler(executor, async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/board-ocr', { data: PNG_1X1 }));
    assert.equal(res.statusCode, 503);
    assert.equal(res.json.error.code, 'ocr-unavailable');
  });
});

test('tempo esgotado em board-ocr devolve 504', async () => {
  const executor: ExecutorOcr = async () => {
    throw new ErroOcr('timeout', 'demorou demais');
  };
  await comHandler(executor, async (handler) => {
    const res = await run(handler, makeReq('POST', PREFIX + '/board-ocr', { data: PNG_1X1 }));
    assert.equal(res.statusCode, 504);
    assert.equal(res.json.error.code, 'ocr-timeout');
  });
});
