import { test } from 'node:test';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const script = path.join(root, 'scripts', 'state.mjs');

function runCli(dir: string, args: string[]): string {
  return execFileSync(process.execPath, [script, ...args], {
    cwd: root,
    env: { ...process.env, DSH_FLASHCARDS_DIR: dir },
    encoding: 'utf8',
  });
}

interface CliRunResult {
  falhou: boolean;
  status?: unknown;
  stderr: string;
}

function isExitStatus(error: unknown, status: number): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === status;
}

function runCliFalha(dir: string, args: string[]): CliRunResult {
  try {
    runCli(dir, args);
    return { falhou: false, stderr: '' };
  } catch (error) {
    if (typeof error !== 'object' || error === null) throw error;
    const status = 'status' in error ? error.status : undefined;
    const stderr = 'stderr' in error ? String(error.stderr || '') : '';
    return { falhou: true, status, stderr };
  }
}

test('respread --dry-run mostra a mudança sem gravar', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const state = {
      version: 2,
      progress: {
        q27: { stage: 1, hits: 1, misses: 0, nextDue: '2026-12-10', at: '2026-12-09T12:00:00.000Z' },
      },
      cards: [],
      deleted: [],
      themes: {},
    };
    const file = path.join(dir, 'state.json');
    await fs.writeFile(file, JSON.stringify(state, null, 2) + '\n', 'utf8');
    const antes = await fs.readFile(file, 'utf8');

    const seco = JSON.parse(runCli(dir, ['respread', '--dry-run']));
    assert.equal(seco.dryRun, true);
    assert.equal(seco.changes.length, 1);
    assert.equal(seco.changes[0].id, 'q27');
    assert.equal(seco.changes[0].before, '2026-12-10');
    assert.ok(['2026-12-12', '2026-12-13'].includes(seco.changes[0].after));
    assert.equal(seco.rows[0].answeredOn, '2026-12-09');
    // A leitura normaliza o arquivo para a versão nova (e cria o backup de
    // pré-migração), mas não aplica a reescrita: o nextDue continua o mesmo.
    const depois = JSON.parse(await fs.readFile(file, 'utf8'));
    assert.equal(depois.version, 4);
    assert.equal(depois.progress.q27.nextDue, JSON.parse(antes).progress.q27.nextDue);

    const real = JSON.parse(runCli(dir, ['respread']));
    assert.equal(real.dryRun, false);
    assert.equal(real.changes.length, 1);
    const salvo = JSON.parse(await fs.readFile(file, 'utf8'));
    assert.equal(salvo.progress.q27.nextDue, seco.changes[0].after);
    assert.equal(salvo.progress.q27.answeredOn, '2026-12-09');

    const denovo = JSON.parse(runCli(dir, ['respread', '--dry-run']));
    assert.equal(denovo.changes.length, 0);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('mesclar junta os temas, soma o placar e move o cartão', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const estado = {
      version: 2,
      progress: {},
      cards: [],
      deleted: [],
      themes: {
        'optica-espelhos': {
          label: 'Óptica - espelhos', level: 3, hits: 2, misses: 1, at: 't1',
          causas: { conceito: 0, conta: 0, leitura: 0 },
        },
        'optica-geometrica-espelho-plano': {
          label: 'Óptica geométrica - espelho plano', level: 1, hits: 1, misses: 1, at: 't1',
          causas: { conceito: 0, conta: 0, leitura: 0 },
        },
      },
      tags: { q27: { tag: 'Óptica - espelhos', at: 't1' } },
      themeDeleted: [],
    };
    await fs.writeFile(path.join(dir, 'state.json'), JSON.stringify(estado, null, 2) + '\n', 'utf8');

    const saida = JSON.parse(runCli(dir, [
      'mesclar',
      '--de', 'Óptica - espelhos',
      '--para', 'Óptica geométrica - espelho plano',
    ]));
    assert.equal(saida.ok, true);
    assert.equal(saida.nivel, 2);
    assert.equal(saida.cartoes, 1);

    const salvo = JSON.parse(await fs.readFile(path.join(dir, 'state.json'), 'utf8'));
    assert.equal(salvo.themes['optica-espelhos'], undefined);
    assert.equal(salvo.themes['optica-geometrica-espelho-plano'].hits, 3);
    assert.equal(salvo.themes['optica-geometrica-espelho-plano'].misses, 2);
    assert.equal(salvo.tags.q27.tag, 'Óptica geométrica - espelho plano');
    assert.deepEqual(salvo.themeDeleted.map((item: { key?: string }) => item.key), ['optica-espelhos']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('mesclar recusa o mesmo tema com código 2', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    assert.throws(
      () => runCli(dir, ['mesclar', '--de', 'Área - A', '--para', 'Área - A']),
      (error) => isExitStatus(error, 2),
    );
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('imagens separa o que está em uso do que sobrou', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const id = 'a'.repeat(64);
    await fs.mkdir(path.join(dir, 'images'), { recursive: true });
    await fs.writeFile(path.join(dir, 'images', id + '.png'), Buffer.from('x'));
    const estado = {
      version: 2,
      progress: {},
      cards: [{
        id: 'c1', numero: 'Extra 1', materia: 'Biologia', tema: 'Célula',
        pergunta: 'p', resposta: 'r', at: 't1',
        imagem: { id, mediaType: 'image/png', width: 1, height: 1, alt: '' },
      }],
      deleted: [],
      themes: {},
    };
    const arquivo = path.join(dir, 'state.json');
    await fs.writeFile(arquivo, JSON.stringify(estado), 'utf8');

    const usado = JSON.parse(runCli(dir, ['imagens']));
    assert.equal(usado.arquivos.length, 1);
    assert.equal(usado.arquivos[0].usados, 1);
    assert.equal(usado.orfaos, 0);

    await fs.writeFile(arquivo, JSON.stringify({ ...estado, cards: [] }), 'utf8');
    const orfao = JSON.parse(runCli(dir, ['imagens']));
    assert.equal(orfao.orfaos, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('backups lista o retrato diário e restaurar volta o estado anterior', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    runCli(dir, ['add', '--materia', 'Matemática', '--tema', 'Um', '--pergunta', 'p1', '--resposta', 'r1']);
    runCli(dir, ['add', '--materia', 'Física', '--tema', 'Dois', '--pergunta', 'p2', '--resposta', 'r2']);
    const lista = JSON.parse(runCli(dir, ['backups']));
    assert.equal(lista.daily.length, 1);
    const nome = lista.daily[0];

    const restaurado = JSON.parse(runCli(dir, ['restaurar', '--de', nome]));
    assert.equal(restaurado.ok, true);
    const estado = JSON.parse(runCli(dir, ['show']));
    assert.equal(estado.cards.length, 1);
    assert.equal(estado.cards[0].pergunta, 'p1');

    const depois = JSON.parse(runCli(dir, ['backups']));
    assert.equal(depois.safety.length, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('restaurar recusa caminho e nome desconhecido', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const caminho = runCliFalha(dir, ['restaurar', '--de', '../state.json']);
    assert.equal(caminho.falhou, true);
    assert.equal(caminho.status, 2);
    const desconhecido = runCliFalha(dir, ['restaurar', '--de', 'nao-existe.json']);
    assert.equal(desconhecido.falhou, true);
    assert.equal(desconhecido.status, 2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
