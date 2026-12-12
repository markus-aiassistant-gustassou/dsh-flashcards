import { test } from 'node:test';
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const script = path.join(root, 'scripts', 'state.mjs');

function runCli(dir, args) {
  return execFileSync(process.execPath, [script, ...args], {
    cwd: root,
    env: { ...process.env, DSH_FLASHCARDS_DIR: dir },
    encoding: 'utf8',
  });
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
    assert.throws(() => runCli(dir, ['add', '--resposta', 'x']), (error) => error.status === 2);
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
    const tema = summary.themes.find((row) => row.key === 'quimica-organica-ligacoes-covalentes');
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
    const linha = temas.temas.find((row) => row.key === 'cartografia-sensoriamento-remoto');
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
    assert.throws(() => runCli(dir, ['resultado', '--tag', 'Área - assunto']), (error) => error.status === 2);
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
    ]), (error) => error.status === 2);
    assert.throws(() => runCli(dir, [
      'nivel', '--tag', 'Óptica geométrica - espelho plano', '--nivel', '1.5',
    ]), (error) => error.status === 2);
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
    const chaves = temas.temas.map((row) => row.key);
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
    const novo = temas.temas.find((row) => row.key === 'optica-espelho-plano');
    assert.ok(novo, 'o tema novo deveria existir');
    assert.equal(novo.level, 4);
    assert.equal(temas.temas.some((row) => row.key === 'optica-geometrica-espelho-plano'), false);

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
    assert.throws(() => runCli(dir, ['renomear', '--tag', 'Área - A', '--novo', 'Área - B']), (error) => error.status === 2);
    assert.throws(() => runCli(dir, ['renomear', '--tag', 'Área - Fantasma', '--novo', 'Área - C']), (error) => error.status === 2);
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
    assert.equal(depois.version, 3);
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
    assert.deepEqual(salvo.themeDeleted.map((item) => item.key), ['optica-espelhos']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('mesclar recusa o mesmo tema com código 2', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    assert.throws(
      () => runCli(dir, ['mesclar', '--de', 'Área - A', '--para', 'Área - A']),
      (error) => error.status === 2,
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

test('summary traz o diagnóstico por matéria', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revisor-cli-'));
  try {
    const summary = JSON.parse(runCli(dir, ['summary']));
    assert.equal(Array.isArray(summary.porMateria), true);
    const matematica = summary.porMateria.find((row) => row.materia === 'Matemática');
    assert.ok(matematica, 'Matemática deveria estar no diagnóstico');
    assert.equal(matematica.cartoes, 1);
    assert.equal(matematica.taxa, null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

function runCliFalha(dir, args) {
  try {
    runCli(dir, args);
    return { falhou: false };
  } catch (error) {
    return { falhou: true, status: error.status, stderr: String(error.stderr || '') };
  }
}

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
