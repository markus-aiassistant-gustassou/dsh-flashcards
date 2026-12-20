import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { asTestState } from './fixtures/state.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'revisor-store-'));
}

test('leitura sem arquivo devolve null', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    assert.equal(await store.read(), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('grava e le de volta', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const state = { version: 2, progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10' } }, cards: [], last: null };
    await store.write(state);
    const read = asTestState(await store.read());
    assert.equal(read.version, 4);
    assert.equal(read.progress.q3.nextDue, '2026-12-10');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a gravacao assina app e savedAt', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    const saved = await store.write({ version: 2, progress: {}, cards: [] });
    assert.equal(saved.app, 'dsh-flashcards');
    assert.equal(typeof saved.savedAt, 'string');
    assert.ok(saved.savedAt.includes('T'));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('recusa estado que nao e objeto', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(() => store.write([]), /objeto/);
    await assert.rejects(() => store.write(null), /objeto/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('recusa progress que nao e objeto', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await assert.rejects(() => store.write({ version: 2, progress: [] }), /progress/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('nao deixa arquivo temporario para tras', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await store.write({ version: 2, progress: {}, cards: [] });
    const files = await fs.readdir(dir);
    assert.deepEqual(files.sort(), ['backups', 'state.json']);
    const backups = await fs.readdir(path.join(dir, 'backups'));
    assert.equal(backups.some((name) => name.endsWith('.tmp') || name.endsWith('.lock')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a segunda gravacao guarda a anterior no backup', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await store.write({ version: 2, progress: { q3: { stage: 1, nextDue: '2026-12-10' } }, cards: [] });
    await store.write({ version: 2, progress: { q3: { stage: 2, nextDue: '2026-12-13' } }, cards: [] });
    const backup = JSON.parse(await fs.readFile(path.join(dir, 'state.bak.json'), 'utf8'));
    assert.equal(backup.progress.q3.stage, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('na primeira abertura, copia o progresso da pasta antiga', async () => {
  const dir = await tempDir();
  const old = await tempDir();
  try {
    const legacyFile = path.join(old, 'state.json');
    await fs.writeFile(legacyFile, JSON.stringify({
      app: 'revisor-de-erros',
      version: 2,
      progress: { q3: { stage: 2, nextDue: '2026-12-20', hits: 2, misses: 1 } },
      cards: [{ id: 'c1', materia: 'Matemática', tema: 'Fração', pergunta: 'x', resposta: 'y' }],
    }), 'utf8');

    const store = createStore(dir, { legacyFile });
    const read = asTestState(await store.read());
    assert.equal(read.progress.q3.stage, 2);
    assert.equal(read.cards.length, 1);

    const saved = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(saved.app, 'dsh-flashcards');
    assert.equal(saved.progress.q3.hits, 2);

    const oldStillThere = JSON.parse(await fs.readFile(legacyFile, 'utf8'));
    assert.equal(oldStillThere.app, 'revisor-de-erros');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
    await fs.rm(old, { recursive: true, force: true });
  }
});

test('mutate antes da primeira leitura migra a pasta antiga', async () => {
  const dir = await tempDir();
  const old = await tempDir();
  try {
    const legacyFile = path.join(old, 'state.json');
    await fs.writeFile(legacyFile, JSON.stringify({
      app: 'revisor-de-erros',
      version: 2,
      progress: { q3: { stage: 3, nextDue: '2026-12-20', hits: 4, misses: 1 } },
      cards: [{ id: 'c1', materia: 'Matemática', tema: 'Fração', pergunta: 'x', resposta: 'y', at: '2026-12-01T10:00:00.000Z' }],
    }), 'utf8');
    const store = createStore(dir, { legacyFile });
    const saved = asTestState(await store.mutate((state) => ({
      ...state,
      cards: asTestState(state).cards.concat({ id: 'c2', materia: 'Física', tema: 'Espelho', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }),
    })));
    assert.equal(saved.progress.q3.stage, 3);
    assert.deepEqual(saved.cards.map((card) => card.id), ['c1', 'c2']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
    await fs.rm(old, { recursive: true, force: true });
  }
});

test('arquivo quebrado recupera do backup e guarda o original', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(path.join(dir, 'state.json'), '{ isso nao e json', 'utf8');
    await fs.writeFile(path.join(dir, 'state.bak.json'), JSON.stringify({
      app: 'dsh-flashcards',
      version: 2,
      progress: { q3: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-20' } },
      cards: [],
      deleted: [],
      last: null,
    }), 'utf8');
    const store = createStore(dir);
    const state = asTestState(await store.read());
    assert.equal(state.progress.q3.stage, 2);
    const files = await fs.readdir(dir);
    assert.ok(files.some((name) => name.startsWith('state.corrupt-')), 'o arquivo quebrado deveria ficar guardado');
    const restored = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(restored.progress.q3.stage, 2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('arquivo de versão futura preserva cartões ao gravar', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir);
    await store.write({
      version: 4,
      progress: { q3: { stage: 2, hits: 2, misses: 0, nextDue: '2026-12-20' } },
      cards: [{ id: 'c1', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' }],
      deleted: [],
    });
    const state = asTestState(await store.read());
    assert.equal(state.version, 4);
    assert.equal(state.cards.length, 1);
    assert.equal(state.progress.q3.stage, 2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('duas lojas no mesmo processo não perdem gravação', async () => {
  const dir = await tempDir();
  try {
    const a = createStore(dir);
    const b = createStore(dir);
    const cardA = { id: 'a', materia: 'A', tema: 'T', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' };
    const cardB = { id: 'b', materia: 'B', tema: 'T', pergunta: 'p', resposta: 'r', at: '2026-12-09T10:00:00.000Z' };
    await Promise.all([
      a.mutate((state) => ({ ...state, cards: asTestState(state).cards.concat(cardA) })),
      b.mutate((state) => ({ ...state, cards: asTestState(state).cards.concat(cardB) })),
    ]);
    const state = asTestState(await a.read());
    assert.deepEqual(state.cards.map((card) => card.id).sort(), ['a', 'b']);
    const files = await fs.readdir(dir);
    assert.equal(files.some((name) => name.endsWith('.tmp') || name.endsWith('.lock')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('grava e le de volta o mapa de temas', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-store-'));
  try {
    const store = createStore(dir);
    const themes = {
      'quimica-organica-funcoes-oxigenadas': {
        label: 'Química orgânica - funções oxigenadas',
        level: 5,
        hits: 9,
        misses: 0,
        at: '2026-12-09T12:00:00.000Z',
        causas: { conceito: 0, conta: 0, leitura: 0, chute: 0 },
      },
    };
    await store.write({ version: 2, progress: {}, cards: [], deleted: [], themes });
    const lido = await store.read();
    assert.deepEqual(lido?.themes, themes);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o retrato diário usa o fuso configurado, não o do processo', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-store-'));
  try {
    const store = createStore(dir, {
      timeZone: 'Pacific/Kiritimati',
      now: () => new Date('2026-12-10T12:00:00.000Z'),
    });
    await store.write({ version: 3, progress: {}, cards: [], deleted: [], themes: {} });
    const nomes = await fs.readdir(path.join(dir, 'backups'));
    assert.deepEqual(nomes.filter((n) => n.startsWith('diario-')), ['diario-2026-12-11.json']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

function rodarWorker(dir: string, tag: string): Promise<void> {
  const worker = fileURLToPath(new URL('./helpers/store-worker.ts', import.meta.url));
  return new Promise((resolve, reject) => {
    const filho = spawn(process.execPath, [worker, dir, tag, '10'], { stdio: 'pipe' });
    let erro = '';
    filho.stderr.on('data', (chunk) => { erro += String(chunk); });
    filho.on('error', reject);
    filho.on('exit', (codigo) => {
      if (codigo === 0) resolve();
      else reject(new Error('worker ' + tag + ' saiu com ' + codigo + ': ' + erro));
    });
  });
}

test('dois processos gravando no mesmo diretório não perdem cartão', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-store-'));
  try {
    await Promise.all([rodarWorker(dir, 'a'), rodarWorker(dir, 'b')]);
    const store = createStore(dir);
    const state = asTestState(await store.read());
    assert.equal(state.cards.length, 20);
    const nomes = await fs.readdir(dir);
    assert.equal(nomes.some((nome) => nome.endsWith('.lock') || nome.endsWith('.tmp')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('leitura de estado atual não espera a trava de escrita', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-store-'));
  try {
    const store = createStore(dir);
    await store.write({ version: 4, progress: {}, cards: [] });
    const lock = path.join(dir, 'state.json.lock');
    await fs.writeFile(lock, '1', 'utf8');
    const inicio = Date.now();
    const lido = asTestState(await store.read());
    assert.equal(lido.version, 4);
    assert.equal(Date.now() - inicio < 500, true, 'a leitura normal não deveria esperar a trava');
    assert.equal((await fs.readdir(dir)).includes('state.json.lock'), true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('leitura que precisa migrar ainda espera a trava', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-store-'));
  try {
    const store = createStore(dir);
    await fs.writeFile(path.join(dir, 'state.json'), JSON.stringify({
      version: 2,
      progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-20' } },
      cards: [],
    }), 'utf8');
    const lock = path.join(dir, 'state.json.lock');
    await fs.writeFile(lock, '1', 'utf8');
    let resolvida = false;
    const leitura = store.read().then((estado) => { resolvida = true; return estado; });
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(resolvida, false, 'a migração deveria aguardar a trava');
    await fs.rm(lock, { force: true });
    const estado = asTestState(await leitura);
    assert.equal(estado.version, 4);
    assert.equal(estado.progress.q3.nextDue, '2026-12-20');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
