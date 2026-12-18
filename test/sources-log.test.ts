import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  BLOCKED_NAME,
  MAX_BLOCKED_HOSTS,
  clearBlocked,
  readBlocked,
  recordBlocked,
  sanitizeUrl,
} from '../src/host/sources-log.ts';
import { withLock } from '../src/host/fs-util.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-sources-'));
}

test('sem arquivo, a lista de bloqueios começa vazia', async () => {
  const dir = await tempDir();
  try {
    assert.deepEqual(await readBlocked(dir), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('arquivo quebrado não derruba a leitura', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(path.join(dir, BLOCKED_NAME), '{ nao e json', 'utf8');
    assert.deepEqual(await readBlocked(dir), []);
    await fs.writeFile(path.join(dir, BLOCKED_NAME), JSON.stringify({ entries: 'nada' }), 'utf8');
    assert.deepEqual(await readBlocked(dir), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('grava host e caminho, sem query nem fragmento', async () => {
  const dir = await tempDir();
  try {
    const lista = await recordBlocked(dir, {
      host: 'EXEMPLO.COM.BR.',
      url: 'https://exemplo.com.br/vestibular?cpf=123#topo',
    });
    assert.equal(lista.length, 1);
    assert.equal(lista[0]?.host, 'exemplo.com.br');
    assert.equal(lista[0]?.url, 'https://exemplo.com.br/vestibular');
    assert.equal(lista[0]?.count, 1);
    assert.equal(typeof lista[0]?.firstAt, 'string');

    const salvo = JSON.parse(await fs.readFile(path.join(dir, BLOCKED_NAME), 'utf8'));
    assert.equal(salvo.entries[0].url, 'https://exemplo.com.br/vestibular');
    assert.deepEqual(await readBlocked(dir), lista);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o mesmo host soma a contagem em vez de repetir a linha', async () => {
  const dir = await tempDir();
  try {
    await recordBlocked(dir, { host: 'a.com', url: 'https://a.com/1' });
    await recordBlocked(dir, { host: 'a.com', url: 'https://a.com/2' });
    const lista = await recordBlocked(dir, { host: 'b.com', url: 'https://b.com' });
    assert.equal(lista.length, 2);
    assert.equal(lista[0]?.host, 'b.com');
    assert.equal(lista[1]?.host, 'a.com');
    assert.equal(lista[1]?.count, 2);
    assert.equal(lista[1]?.url, 'https://a.com/2');
    assert.equal(typeof lista[1]?.firstAt, 'string');
    assert.equal(typeof lista[1]?.lastAt, 'string');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('host vazio ou inválido não grava nada', async () => {
  const dir = await tempDir();
  try {
    assert.deepEqual(await recordBlocked(dir, { host: '', url: 'https://a.com' }), []);
    assert.deepEqual(await recordBlocked(dir, {}), []);
    assert.deepEqual(await readBlocked(dir), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a lista respeita o teto e mantém os mais recentes', async () => {
  const dir = await tempDir();
  try {
    for (let i = 0; i < MAX_BLOCKED_HOSTS + 5; i += 1) {
      await recordBlocked(dir, { host: 'site' + i + '.com', url: 'https://site' + i + '.com' });
    }
    const lista = await readBlocked(dir);
    assert.equal(lista.length, MAX_BLOCKED_HOSTS);
    assert.equal(lista[0]?.host, 'site' + (MAX_BLOCKED_HOSTS + 4) + '.com');
    assert.equal(lista.at(-1)?.host, 'site5.com');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('duas gravações simultâneas do mesmo host contam as duas', async () => {
  const dir = await tempDir();
  try {
    await Promise.all([
      recordBlocked(dir, { host: 'a.com', url: 'https://a.com/1' }),
      recordBlocked(dir, { host: 'a.com', url: 'https://a.com/2' }),
    ]);
    const lista = await readBlocked(dir);
    assert.equal(lista.length, 1);
    assert.equal(lista[0]?.count, 2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('entrada de formato antigo é tolerada', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(path.join(dir, BLOCKED_NAME), JSON.stringify({
      version: 1,
      entries: [
        { host: 'a.com', count: 3 },
        { host: 'a.com' },
        { host: '  ' },
        { nada: true },
        'texto',
      ],
    }), 'utf8');
    const lista = await readBlocked(dir);
    assert.equal(lista.length, 1);
    assert.equal(lista[0]?.host, 'a.com');
    assert.equal(lista[0]?.count, 3);
    assert.equal(lista[0]?.url, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('limpar deixa a lista vazia e sobrevive à releitura', async () => {
  const dir = await tempDir();
  try {
    await recordBlocked(dir, { host: 'a.com', url: 'https://a.com' });
    assert.deepEqual(await clearBlocked(dir), []);
    assert.deepEqual(await readBlocked(dir), []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('sanitizeUrl trunca e tolera texto que não é URL', () => {
  assert.equal(sanitizeUrl('https://a.com/x?y=1#z'), 'https://a.com/x');
  assert.equal(sanitizeUrl(''), '');
  assert.equal(sanitizeUrl('nao e url'), 'nao e url');
  assert.equal(sanitizeUrl(null), '');
});

test('limpar a lista espera a mesma trava usada para registrar bloqueios', async () => {
  const dir = await tempDir();
  try {
    await recordBlocked(dir, { host: 'a.com' });
    let liberar: () => void = () => {};
    let travou: () => void = () => {};
    const bloqueio = new Promise<void>((resolve) => { liberar = resolve; });
    const adquiriu = new Promise<void>((resolve) => { travou = resolve; });
    const segurando = withLock(path.join(dir, BLOCKED_NAME + '.lock'), async () => {
      travou();
      await bloqueio;
    });
    await adquiriu;
    let concluiu = false;
    const limpando = clearBlocked(dir).then(() => { concluiu = true; });
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal(concluiu, false, 'clearBlocked não deveria gravar enquanto a trava está tomada');
    assert.equal((await readBlocked(dir)).length, 1);
    liberar();
    await segurando;
    await limpando;
    assert.deepEqual(await readBlocked(dir), []);
    const nomes = await fs.readdir(dir);
    assert.equal(nomes.some((nome) => nome.endsWith('.tmp') || nome.endsWith('.lock')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
