import { promises as fs } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createStore } from '../../src/host/store.ts';
import type { Store } from '../../src/host/store.ts';
import { createSettings } from '../../src/host/settings.ts';
import { createHandler } from '../../src/host/route.ts';
import type { RequestGuard } from '../../src/host/dsh-types.ts';
import { createSimuladoCustomStore } from '../../src/host/simulado-custom-store.ts';

export type Handler = ReturnType<typeof createHandler>;
export type Settings = ReturnType<typeof createSettings>;

export const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function makeReq(
  method: string,
  url: string,
  body?: unknown,
  headers: Record<string, string> = {},
): IncomingMessage {
  const request = Object.assign(
    Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]),
    { method, url, headers: { host: 'localhost:3079', ...headers } },
  );
  return request as unknown as IncomingMessage;
}

export function makeRes() {
  const chunks: Buffer[] = [];
  const headers: Record<string, string> = {};
  let body = '';
  const res = {
    statusCode: 0,
    headers,
    setHeader(key: string, value: string) {
      headers[key.toLowerCase()] = value;
    },
    end(chunk?: string | Buffer) {
      if (chunk !== undefined) chunks.push(Buffer.from(chunk));
      body = Buffer.concat(chunks).toString('utf8');
    },
    get body() {
      return body;
    },
    get json() {
      return JSON.parse(body);
    },
  };
  return res as unknown as typeof res & ServerResponse;
}

export type MockRes = ReturnType<typeof makeRes>;

export async function run(handler: Handler, request: IncomingMessage): Promise<MockRes> {
  const res = makeRes();
  await handler(request, res);
  return res;
}

export async function withStore(
  fn: (handler: Handler, store: Store, dir: string, settings: Settings) => Promise<void>,
): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-route-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    settings.seedWorkspaceRoots([dir]);
    return await fn(createHandler({
      store,
      settings,
      dataDir: dir,
      simuladoStore: createSimuladoCustomStore(dir),
    }), store, dir, settings);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

export async function withGuard(
  guard: RequestGuard,
  fn: (handler: Handler, store: Store) => Promise<void>,
): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-route-'));
  try {
    const store = createStore(dir);
    const settings = createSettings(dir);
    return await fn(createHandler({ store, settings, guard }), store);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

export async function withMedia(
  fn: (handler: Handler, imagesDir: string) => Promise<void>,
): Promise<void> {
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
