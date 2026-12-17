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

interface CliThemeRow {
  key?: string;
  level?: number;
  hits?: number;
  misses?: number;
  cards?: number;
}

interface CliSubjectRow {
  materia?: string;
  cartoes?: number;
  taxa?: number | null;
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

test('add grava um cartão próprio e o summary passa a contar 12', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const added = JSON.parse(runCli(dir, [
      'add',
      '--materia', 'Matemática',
      '--tema', 'Porcentagem',
      '--pergunta', 'Quanto é 20% de 150?',
      '--resposta', '30',
    ]));
    assert.equal(added.ok, true);
    assert.equal(added.card.tema, 'Porcentagem');

    const summary = JSON.parse(runCli(dir, ['summary']));
    assert.equal(summary.total, 12);
    assert.equal(summary.customCards.length, 1);
    assert.equal(summary.dueToday.length, 12);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('add sem pergunta falha com código 2', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    assert.throws(() => runCli(dir, ['add', '--resposta', 'x']), (error) => isExitStatus(error, 2));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('add --tag guarda a tag e o summary mostra o tema', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const added = JSON.parse(runCli(dir, [
      'add',
      '--materia', 'Química',
      '--tema', 'Função oxigenada',
      '--tag', 'Química orgânica - ligações covalentes',
      '--pergunta', 'O que é uma ligação covalente?',
      '--resposta', 'Ácido carboxílico.',
    ]));
    assert.equal(added.ok, true);
    assert.equal(added.card.tag, 'Química orgânica - ligações covalentes');

    const summary = JSON.parse(runCli(dir, ['summary']));
    const tema = summary.themes.find((row: CliThemeRow) => row.key === 'quimica-organica-ligacoes-covalentes');
    assert.ok(tema, 'o tema deveria estar no resumo');
    assert.equal(tema.level, 0);
    assert.equal(tema.cards, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('add sem --tag deriva a tag de matéria e tema', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const added = JSON.parse(runCli(dir, [
      'add',
      '--materia', 'Matemática',
      '--tema', 'Porcentagem',
      '--pergunta', 'Quanto é 20% de 150?',
      '--resposta', '30',
    ]));
    assert.equal(added.card.tag, 'Matemática - Porcentagem');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('resultado sobe e desce o nível do tema', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const subiu = JSON.parse(runCli(dir, [
      'resultado', '--tag', 'Cartografia - sensoriamento remoto', '--acertos', '3', '--erros', '1',
    ]));
    assert.equal(subiu.ok, true);
    assert.equal(subiu.nivel, 2);

    const desceu = JSON.parse(runCli(dir, [
      'resultado', '--tag', 'Cartografia - sensoriamento remoto', '--erros', '1',
    ]));
    assert.equal(desceu.nivel, 1);

    const temas = JSON.parse(runCli(dir, ['temas']));
    const linha = temas.temas.find((row: CliThemeRow) => row.key === 'cartografia-sensoriamento-remoto');
    assert.ok(linha, 'o tema deveria estar na lista');
    assert.equal(linha.level, 1);
    assert.equal(linha.hits, 3);
    assert.equal(linha.misses, 2);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('resultado com zero e zero falha com código 2', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    assert.throws(() => runCli(dir, ['resultado', '--tag', 'Área - assunto']), (error) => isExitStatus(error, 2));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('nivel corrige o tema e recusa valor fora de 0 a 5', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const corrigido = JSON.parse(runCli(dir, [
      'nivel', '--tag', 'Óptica geométrica - espelho plano', '--nivel', '4',
    ]));
    assert.equal(corrigido.nivel, 4);

    const derrubado = JSON.parse(runCli(dir, [
      'resultado', '--tag', 'Óptica geométrica - espelho plano', '--erros', '1',
    ]));
    assert.equal(derrubado.nivel, 3);

    assert.throws(() => runCli(dir, [
      'nivel', '--tag', 'Óptica geométrica - espelho plano', '--nivel', '6',
    ]), (error) => isExitStatus(error, 2));
    assert.throws(() => runCli(dir, [
      'nivel', '--tag', 'Óptica geométrica - espelho plano', '--nivel', '1.5',
    ]), (error) => isExitStatus(error, 2));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('temas lista do mais fraco para o mais forte', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    runCli(dir, ['resultado', '--tag', 'Área - forte', '--acertos', '5']);
    runCli(dir, ['resultado', '--tag', 'Área - fraca', '--acertos', '1', '--erros', '1']);
    const temas = JSON.parse(runCli(dir, ['temas']));
    const chaves = temas.temas.map((row: CliThemeRow) => row.key);
    assert.equal(chaves[0], 'area-fraca', 'o tema mais fraco vem primeiro');
    assert.equal(chaves[chaves.length - 1], 'area-forte', 'o tema mais forte vem por último');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('renomear troca o nome do tema e mantém o nível', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    runCli(dir, ['nivel', '--tag', 'Óptica geométrica - espelho plano', '--nivel', '4']);
    const renomeado = JSON.parse(runCli(dir, [
      'renomear', '--tag', 'Óptica geométrica - espelho plano', '--novo', 'Óptica - espelho plano',
    ]));
    assert.equal(renomeado.ok, true);
    assert.equal(renomeado.tema, 'Óptica - espelho plano');
    assert.equal(renomeado.nivel, 4);
    assert.equal(renomeado.cartoes, 1);

    const temas = JSON.parse(runCli(dir, ['temas']));
    const novo = temas.temas.find((row: CliThemeRow) => row.key === 'optica-espelho-plano');
    assert.ok(novo, 'o tema novo deveria existir');
    assert.equal(novo.level, 4);
    assert.equal(temas.temas.some((row: CliThemeRow) => row.key === 'optica-geometrica-espelho-plano'), false);

    const voltou = JSON.parse(runCli(dir, [
      'renomear', '--tag', 'Óptica - espelho plano', '--novo', 'Óptica geométrica - espelho plano',
    ]));
    assert.equal(voltou.nivel, 4);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('renomear recusa nome repetido e tema inexistente com código 2', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    runCli(dir, ['nivel', '--tag', 'Área - A', '--nivel', '2']);
    runCli(dir, ['nivel', '--tag', 'Área - B', '--nivel', '3']);
    assert.throws(() => runCli(dir, ['renomear', '--tag', 'Área - A', '--novo', 'Área - B']), (error) => isExitStatus(error, 2));
    assert.throws(() => runCli(dir, ['renomear', '--tag', 'Área - Fantasma', '--novo', 'Área - C']), (error) => isExitStatus(error, 2));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('summary traz o teto, a fila do dia e o excedente', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const summary = JSON.parse(runCli(dir, ['summary']));
    assert.equal(summary.total, 11);
    assert.equal(summary.limit, 8);
    assert.equal(summary.dueCount, 11);
    assert.equal(summary.queueToday.length, 8);
    assert.equal(summary.backlog, 3);
    assert.equal(summary.reviewsToday, 0);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('summary traz o diagnóstico por matéria', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const summary = JSON.parse(runCli(dir, ['summary']));
    assert.equal(Array.isArray(summary.porMateria), true);
    const matematica = summary.porMateria.find((row: CliSubjectRow) => row.materia === 'Matemática');
    assert.ok(matematica, 'Matemática deveria estar no diagnóstico');
    assert.equal(matematica.cartoes, 1);
    assert.equal(matematica.taxa, null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('variação com pai inexistente é recusada pela CLI', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const r = runCliFalha(dir, [
      'add', '--materia', 'Matemática', '--tema', 'Porcentagem',
      '--pergunta', 'p', '--resposta', 'r', '--variacao', 'nao-existe',
    ]);
    assert.equal(r.falhou, true);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /cartao existente/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('variação herda a tag do pai e recusa variação de variação', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const pai = JSON.parse(runCli(dir, [
      'add', '--materia', 'Matemática', '--tema', 'Porcentagem',
      '--tag', 'Matemática - porcentagem', '--pergunta', 'pai', '--resposta', 'r',
    ])).card;
    const variacao = JSON.parse(runCli(dir, [
      'add', '--materia', 'Física', '--tema', 'Outro', '--tag', 'Física - outro',
      '--pergunta', 'variação', '--resposta', 'r', '--variacao', pai.id,
    ])).card;
    assert.equal(variacao.tag, 'Matemática - porcentagem');
    assert.equal(variacao.materia, 'Matemática');
    assert.equal(variacao.variacaoDe, pai.id);
    assert.match(variacao.numero, /^Variacao /);

    const r = runCliFalha(dir, [
      'add', '--materia', 'Física', '--tema', 'Outro',
      '--pergunta', 'neto', '--resposta', 'r', '--variacao', variacao.id,
    ]);
    assert.equal(r.falhou, true);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /variacao de variacao/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
