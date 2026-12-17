import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../src/host/store.ts';
import { listBackups, readBackup, saveSafetyCopy, validBackupName } from '../src/host/backup.ts';
import { asTestState } from './fixtures/state.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-backup-'));
}

/** Relógio fixo por dia: o backup diário usa o dia local do fuso do estudo. */
function relogio(dia: number): () => Date {
  return () => new Date(Date.UTC(2026, 11, dia, 15, 0, 0));
}

test('a primeira gravação deixa o retrato do dia', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir, { now: relogio(9) });
    await store.write({ version: 3, progress: { q3: { nextDue: '2026-12-12' } }, cards: [] });
    const copias = await listBackups(dir);
    assert.deepEqual(copias.daily, ['diario-2026-12-09.json']);
    const primeiro = copias.daily[0];
    assert.ok(primeiro);
    const salvo = JSON.parse(await fs.readFile(path.join(copias.dir, primeiro), 'utf8'));
    assert.equal(salvo.version, 4);
    assert.equal(salvo.progress.q3.nextDue, '2026-12-12');
    assert.equal(typeof salvo.savedAt, 'string');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a segunda gravação do dia não reescreve o retrato', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir, { now: relogio(9) });
    await store.write({ version: 3, progress: { q3: { nextDue: '2026-12-12', stage: 1 } }, cards: [] });
    const primeiro = await fs.readFile(path.join(dir, 'backups', 'diario-2026-12-09.json'), 'utf8');
    await store.write({ version: 3, progress: { q3: { nextDue: '2026-12-30', stage: 4 } }, cards: [] });
    const segundo = await fs.readFile(path.join(dir, 'backups', 'diario-2026-12-09.json'), 'utf8');
    assert.equal(segundo, primeiro);
    const principal = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(principal.progress.q3.stage, 4);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('dez dias de uso mantêm só os sete retratos mais recentes', async () => {
  const dir = await tempDir();
  try {
    let dia = 1;
    const store = createStore(dir, { now: () => relogio(dia)() });
    for (dia = 1; dia <= 10; dia += 1) {
      await store.write({ version: 3, progress: {}, cards: [], daily: {} });
    }
    const copias = await listBackups(dir);
    assert.equal(copias.daily.length, 7);
    assert.equal(copias.daily[0], 'diario-2026-12-10.json');
    assert.equal(copias.daily[6], 'diario-2026-12-04.json');
    assert.equal(copias.daily.includes('diario-2026-12-03.json'), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('pasta nova não ganha backup de pré-migração vazio', async () => {
  const dir = await tempDir();
  try {
    const store = createStore(dir, { now: relogio(9) });
    await store.write({ version: 3, progress: {}, cards: [] });
    const copias = await listBackups(dir);
    assert.deepEqual(copias.preMigration, []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('gravar sobre um arquivo versão 2 guarda o texto antigo antes da migração', async () => {
  const dir = await tempDir();
  try {
    const antigo = {
      app: 'dsh-flashcards',
      version: 2,
      progress: { q3: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-12', answeredOn: '2026-12-09' } },
      cards: [],
      deleted: [],
      themes: {},
      last: null,
    };
    const textoAntigo = JSON.stringify(antigo, null, 2) + '\n';
    await fs.writeFile(path.join(dir, 'state.json'), textoAntigo, 'utf8');

    const store = createStore(dir, { now: relogio(9) });
    await store.write({ ...antigo, cards: [] });

    const copias = await listBackups(dir);
    assert.equal(copias.preMigration.length, 1);
    const nome = copias.preMigration[0];
    assert.ok(nome);
    const guardado = await fs.readFile(path.join(copias.dir, nome), 'utf8');
    assert.equal(guardado, textoAntigo);

    const principal = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(principal.version, 4);
    assert.deepEqual(principal.daily, { '2026-12-09': ['q3'] });
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a leitura de um arquivo versão 2 já migra e cria o backup', async () => {
  const dir = await tempDir();
  try {
    const antigo = {
      app: 'dsh-flashcards',
      version: 2,
      progress: { q27: { stage: 0, hits: 0, misses: 1, nextDue: '2026-12-10', answeredOn: '2026-12-08' } },
      cards: [],
      deleted: [],
      themes: {},
      last: null,
    };
    await fs.writeFile(path.join(dir, 'state.json'), JSON.stringify(antigo, null, 2) + '\n', 'utf8');

    const store = createStore(dir, { now: relogio(9) });
    const estado = asTestState(await store.read());
    assert.equal(estado.version, 4);
    assert.deepEqual(estado.daily, { '2026-12-08': ['q27'] });

    const copias = await listBackups(dir);
    assert.equal(copias.preMigration.length, 1);
    assert.deepEqual(copias.daily, ['diario-2026-12-09.json']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('as migrações guardam só as três cópias mais recentes', async () => {
  const dir = await tempDir();
  try {
    let dia = 1;
    const store = createStore(dir, { now: () => relogio(dia)() });
    for (dia = 1; dia <= 4; dia += 1) {
      const antigo = { app: 'dsh-flashcards', version: 2, progress: {}, cards: [], deleted: [], themes: {} };
      await fs.writeFile(path.join(dir, 'state.json'), JSON.stringify(antigo), 'utf8');
      await store.write(antigo);
    }
    const copias = await listBackups(dir);
    assert.equal(copias.preMigration.length, 3);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('falha do backup não impede a gravação do estado', async () => {
  const dir = await tempDir();
  try {
    // Um arquivo comum no lugar da pasta faz o backup falhar.
    await fs.writeFile(path.join(dir, 'backups'), 'nao sou pasta', 'utf8');
    const store = createStore(dir, { now: relogio(9) });
    const avisos: string[] = [];
    const avisoOriginal = console.warn;
    console.warn = (...args: unknown[]) => avisos.push(args.map(String).join(' '));
    let salvo;
    try {
      salvo = await store.write({ version: 3, progress: { q3: { stage: 2, nextDue: '2026-12-20' } }, cards: [] });
    } finally {
      console.warn = avisoOriginal;
    }
    assert.ok(avisos.some((linha) => linha.includes('backup diario')), 'deveria avisar do backup');
    assert.equal(salvo.version, 4);
    const principal = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(principal.progress.q3.stage, 2);
    assert.equal(principal.version, 4);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('só nomes das famílias de backup são aceitos', () => {
  assert.equal(validBackupName('diario-2026-12-10.json'), true);
  assert.equal(validBackupName('pre-migracao-2026-12-10T03-00-00-000Z.json'), true);
  assert.equal(validBackupName('pre-restauracao-2026-12-10T03-00-00-000Z.json'), true);
  assert.equal(validBackupName('../state.json'), false);
  assert.equal(validBackupName('diario/../state.json'), false);
  assert.equal(validBackupName('outro.json'), false);
  assert.equal(validBackupName(''), false);
});

test('a cópia de segurança da restauração mantém as três mais recentes', async () => {
  const dir = await tempDir();
  try {
    for (let i = 0; i < 5; i += 1) {
      await saveSafetyCopy(dir, '{"app":"dsh-flashcards"}', '2026-12-10T0' + i + ':00:00.000Z');
    }
    const lista = await listBackups(dir);
    assert.equal(lista.safety.length, 3);
    const primeiro = lista.safety[0];
    assert.ok(primeiro);
    const lido = await readBackup(dir, primeiro);
    assert.equal(lido.text, '{"app":"dsh-flashcards"}');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
