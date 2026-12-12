import { test } from 'node:test';
import assert from 'node:assert';
import { normalizeRoots, matchesWorkspace } from '../lib/workspace.js';

test('normaliza barras e remove repetidos', () => {
  const roots = normalizeRoots(['/estudos/', '/estudos', '', 3]);
  assert.deepEqual(roots, ['/estudos']);
});

test('aceita a pasta e as subpastas dela', () => {
  const roots = ['/estudos'];
  assert.equal(matchesWorkspace('/estudos', roots), true);
  assert.equal(matchesWorkspace('/estudos/provas', roots), true);
});

test('não aceita vizinha com o mesmo começo', () => {
  const roots = ['/estudos'];
  assert.equal(matchesWorkspace('/estudos-antigo', roots), false);
  assert.equal(matchesWorkspace('/root/Ambiente', roots), false);
});

test('sem pasta configurada, nenhuma conversa vale', () => {
  assert.equal(matchesWorkspace('/qualquer/lugar', []), false);
  assert.equal(matchesWorkspace(undefined, []), false);
});

import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkWorkspaceRoots, parseWorkspaceRoots } from '../lib/workspace.js';

test('parse aceita caminho absoluto, limpa espaços e remove repetidos', () => {
  const parsed = parseWorkspaceRoots([' /tmp/estudos/ ', '/tmp/estudos']);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.roots, ['/tmp/estudos']);
});

test('parse trata string vazia e lista vazia como limpar', () => {
  assert.deepEqual(parseWorkspaceRoots(''), { ok: true, roots: [] });
  assert.deepEqual(parseWorkspaceRoots([]), { ok: true, roots: [] });
});

test('parse recusa caminho relativo, NUL e caminho longo', () => {
  assert.match(parseWorkspaceRoots('estudos').motivo, /absoluto/);
  assert.match(parseWorkspaceRoots('/tmp/estudos\0x').motivo, /inválido/);
  assert.match(parseWorkspaceRoots('/' + 'a'.repeat(1100)).motivo, /1024/);
});

test('check confirma pasta e recusa arquivo ou caminho inexistente', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-pasta-'));
  try {
    const arquivo = path.join(dir, 'arquivo.txt');
    await fs.writeFile(arquivo, 'x', 'utf8');
    assert.equal(checkWorkspaceRoots([dir]), '');
    assert.match(checkWorkspaceRoots([arquivo]), /arquivo, não para uma pasta/);
    assert.match(checkWorkspaceRoots([path.join(dir, 'nao-existe')]), /não existe/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
