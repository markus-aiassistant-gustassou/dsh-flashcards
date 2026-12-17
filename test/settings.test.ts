import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSettings } from '../src/host/settings.ts';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-settings-'));
}

test('sem arquivo, o envio pelos chats começa ligado', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    assert.equal(settings.submitFromChats, true);
    assert.equal((await settings.load()).submitFromChats, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('desligar grava e sobrevive a uma nova leitura', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setSubmitFromChats(false);
    const reopened = createSettings(dir);
    assert.equal((await reopened.load()).submitFromChats, false);
    assert.equal(reopened.submitFromChats, false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('arquivo estragado não derruba o modo padrão', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(path.join(dir, 'settings.json'), '{ nao é json', 'utf8');
    const settings = createSettings(dir);
    assert.equal((await settings.load()).submitFromChats, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('quatro trocas simultâneas não falham', async () => {
  const dir = await tempDir();
  try {
    const a = createSettings(dir);
    const b = createSettings(dir);
    const results = await Promise.allSettled([
      a.setSubmitFromChats(true),
      b.setSubmitFromChats(false),
      a.setSubmitFromChats(true),
      b.setSubmitFromChats(false),
    ]);
    assert.deepEqual(results.map((item) => item.status), ['fulfilled', 'fulfilled', 'fulfilled', 'fulfilled']);
    const saved = JSON.parse(await fs.readFile(path.join(dir, 'settings.json'), 'utf8'));
    assert.equal(typeof saved.submitFromChats, 'boolean');
    const files = await fs.readdir(dir);
    assert.equal(files.some((name) => name.endsWith('.tmp') || name.endsWith('.lock')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('trocar o modo não apaga o fuso escolhido', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setTimeZone('Etc/UTC');
    await settings.setSubmitFromChats(false);
    const reopened = createSettings(dir);
    assert.equal(reopened.timeZone, 'Etc/UTC');
    assert.equal(reopened.submitFromChats, false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o teto de revisões começa em 8 e sobrevive a uma nova leitura', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    assert.equal(settings.dailyLimit, 8);
    await settings.setDailyLimit(12);
    assert.equal(settings.dailyLimit, 12);
    const reopened = createSettings(dir);
    assert.equal((await reopened.load()).dailyLimit, 12);
    assert.equal(reopened.dailyLimit, 12);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('teto fora de 1 a 50 é recusado', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await assert.rejects(settings.setDailyLimit(0), /dailyLimit/);
    await assert.rejects(settings.setDailyLimit(51), /dailyLimit/);
    await assert.rejects(settings.setDailyLimit(2.5), /dailyLimit/);
    assert.equal(settings.dailyLimit, 8);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('teto estragado no arquivo cai no padrão', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(path.join(dir, 'settings.json'), JSON.stringify({ dailyLimit: 'muitas' }), 'utf8');
    const settings = createSettings(dir);
    assert.equal((await settings.load()).dailyLimit, 8);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('refreshSync vê uma mudança feita por fora, sem religar', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await fs.writeFile(
      path.join(dir, 'settings.json'),
      JSON.stringify({ submitFromChats: false, dailyLimit: 12, updatedAt: 't1' }),
      'utf8',
    );
    settings.refreshSync();
    assert.equal(settings.submitFromChats, false);
    assert.equal(settings.dailyLimit, 12);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a trava de fontes começa ligada com a lista vazia', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    assert.equal(settings.sourcesEnabled, true);
    assert.equal(settings.allowSourceRequests, true);
    assert.equal(settings.allowedDomains.length, 0);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('trocar a lista normaliza, remove repetidos e sobrevive à releitura', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    const saved = await settings.setAllowedDomains(['https://Exemplo.com.br/x', 'exemplo.com.br', 'foo.com']);
    assert.deepEqual(saved.allowedDomains, ['exemplo.com.br', 'foo.com']);
    const reopened = createSettings(dir);
    assert.equal((await reopened.load()).allowedDomains.length, 2);
    assert.equal(reopened.allowedDomains[1], 'foo.com');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('lista vazia é aceita e desliga toda leitura da trava', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    const saved = await settings.setAllowedDomains([]);
    assert.deepEqual(saved.allowedDomains, []);
    assert.deepEqual(createSettings(dir).allowedDomains, []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('entrada inválida na lista é recusada com o motivo', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await assert.rejects(settings.setAllowedDomains(['br']), /sufixo genérico/);
    await assert.rejects(settings.setAllowedDomains(['*.exemplo.com.br']), /asterisco/);
    await assert.rejects(settings.setAllowedDomains('exemplo.com.br'), /lista/);
    assert.equal(settings.allowedDomains.length, 0);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('os dois interruptores de fonte sobrevivem à releitura', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setSourcesEnabled(false);
    await settings.setAllowSourceRequests(false);
    const reopened = createSettings(dir);
    assert.equal(reopened.sourcesEnabled, false);
    assert.equal(reopened.allowSourceRequests, false);
    await reopened.setSourcesEnabled(true);
    assert.equal(createSettings(dir).sourcesEnabled, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('lista estragada no arquivo cai no padrão e não vira texto', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(
      path.join(dir, 'settings.json'),
      JSON.stringify({ allowedDomains: 'exemplo.com.br', sourcesEnabled: 'sim' }),
      'utf8',
    );
    const settings = createSettings(dir);
    assert.equal(settings.allowedDomains.length, 0);
    assert.equal(settings.sourcesEnabled, true);
    // Gravar outro campo não pode adotar a lista estragada que estava no disco.
    const saved = await settings.setDailyLimit(9);
    assert.equal(saved.allowedDomains.length, 0);
    assert.equal(Array.isArray(saved.allowedDomains), true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('gravar a lista não apaga as outras preferências', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setSubmitFromChats(false);
    await settings.setAllowedDomains(['foo.com']);
    const reopened = createSettings(dir);
    assert.equal(reopened.submitFromChats, false);
    assert.deepEqual(reopened.allowedDomains, ['foo.com']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a pasta de estudos começa vazia e a semente do patch entra', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    assert.deepEqual(settings.workspaceRoots, []);
    settings.seedWorkspaceRoots([dir]);
    assert.deepEqual(settings.workspaceRoots, [dir]);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a semente não sobrescreve uma pasta já escolhida', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setWorkspaceRoots([dir]);
    const reopened = createSettings(dir);
    reopened.seedWorkspaceRoots(['/outra/pasta']);
    assert.deepEqual(reopened.workspaceRoots, [dir]);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a primeira gravação leva a semente da pasta para o disco', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    settings.seedWorkspaceRoots([dir]);
    await settings.setSubmitFromChats(false);
    const reopened = createSettings(dir);
    assert.deepEqual(reopened.workspaceRoots, [dir]);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('trocar a pasta exige diretório existente e persiste', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await settings.setWorkspaceRoots([dir]);
    assert.deepEqual(createSettings(dir).workspaceRoots, [dir]);
    await assert.rejects(settings.setWorkspaceRoots(['/nao/existe']), /não existe/);
    await assert.rejects(settings.setWorkspaceRoots(['pasta-relativa']), /absoluto/);
    await settings.setWorkspaceRoots([]);
    assert.deepEqual(createSettings(dir).workspaceRoots, []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o nome do vestibular começa vazio e sobrevive à releitura', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    assert.equal(settings.examName, '');
    await settings.setExamName('  Fuvest  ');
    assert.equal(settings.examName, 'Fuvest');
    assert.equal(createSettings(dir).examName, 'Fuvest');
    await settings.setExamName('');
    assert.equal(createSettings(dir).examName, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o nome do vestibular recusa texto longo ou com quebra de linha', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await assert.rejects(settings.setExamName('a'.repeat(81)), /80/);
    await assert.rejects(settings.setExamName('duas\nlinhas'), /quebra/);
    await assert.rejects(settings.setExamName(3), /texto/);
    assert.equal(settings.examName, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a data da prova aceita vazio ou uma data real', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    assert.equal(settings.examDate, '');
    await settings.setExamDate('2027-04-30');
    assert.equal(settings.examDate, '2027-04-30');
    assert.equal((await settings.load()).examDate, '2027-04-30');
    await settings.setExamDate('');
    assert.equal(settings.examDate, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a data da prova recusa data impossível e texto solto', async () => {
  const dir = await tempDir();
  try {
    const settings = createSettings(dir);
    await assert.rejects(() => settings.setExamDate('2026-02-30'), /data/);
    await assert.rejects(() => settings.setExamDate('30/04/2027'), /data/);
    await assert.rejects(() => settings.setExamDate(20270430), /texto/);
    assert.equal(settings.examDate, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('data de prova estragada no arquivo não derruba o padrão', async () => {
  const dir = await tempDir();
  try {
    await fs.writeFile(path.join(dir, 'settings.json'), JSON.stringify({ examDate: '2026-13-01' }), 'utf8');
    const settings = createSettings(dir);
    assert.equal(settings.examDate, '');
    await settings.load();
    assert.equal(settings.examDate, '');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
