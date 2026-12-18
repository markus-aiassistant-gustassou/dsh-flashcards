import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSettings } from '../src/host/settings.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-settings-'));
}

test('update grava vários campos de uma vez e sobrevive à releitura', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    const saved = await settings.update({
      submitFromChats: false,
      dailyLimit: 12,
      examName: ' Fuvest ',
      examDate: '2027-04-30',
      allowedDomains: ['https://Exemplo.com.br/x', 'exemplo.com.br'],
      sourcesEnabled: false,
      allowSourceRequests: false,
      workspaceRoots: [dir],
    });
    assert.equal(saved.submitFromChats, false);
    assert.equal(saved.dailyLimit, 12);
    assert.equal(saved.examName, 'Fuvest');
    assert.equal(saved.examDate, '2027-04-30');
    assert.deepEqual(saved.allowedDomains, ['exemplo.com.br']);
    assert.equal(saved.sourcesEnabled, false);
    assert.equal(saved.allowSourceRequests, false);
    assert.deepEqual(saved.workspaceRoots, [dir]);
    const reopened = createSettings(dir);
    const loaded = await reopened.load();
    assert.equal(loaded.submitFromChats, false);
    assert.equal(loaded.dailyLimit, 12);
    assert.equal(loaded.examName, 'Fuvest');
    assert.equal(loaded.examDate, '2027-04-30');
    assert.deepEqual(loaded.allowedDomains, ['exemplo.com.br']);
    assert.equal(loaded.sourcesEnabled, false);
    assert.equal(loaded.allowSourceRequests, false);
    assert.deepEqual(loaded.workspaceRoots, [dir]);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('update com campo inválido não altera memória nem arquivo', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setDailyLimit(9);
    const antes = await fs.readFile(path.join(dir, 'settings.json'), 'utf8');
    await assert.rejects(
      settings.update({ dailyLimit: 12, examName: 'a'.repeat(81) }),
      /80/,
    );
    assert.equal(settings.dailyLimit, 9);
    assert.equal(settings.examName, '');
    assert.equal(await fs.readFile(path.join(dir, 'settings.json'), 'utf8'), antes);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('dois updates concorrentes de campos diferentes não perdem nenhum', async () => {
  const dir = await tempDir();
  try {
    const a = createSettings(dir);
    const b = createSettings(dir);
    await Promise.all([
      a.update({ dailyLimit: 12, examName: 'Fuvest' }),
      b.update({ sourcesEnabled: false, allowSourceRequests: false }),
    ]);
    const loaded = await createSettings(dir).load();
    assert.equal(loaded.dailyLimit, 12);
    assert.equal(loaded.examName, 'Fuvest');
    assert.equal(loaded.sourcesEnabled, false);
    assert.equal(loaded.allowSourceRequests, false);
    const files = await fs.readdir(dir);
    assert.equal(files.some((name) => name.endsWith('.tmp') || name.endsWith('.lock')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
