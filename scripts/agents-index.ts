import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const sourceRoots = ['src', 'test', 'scripts'];
const ignored = new Set(['node_modules', 'dist', 'vendor', '.git']);
const lineThreshold = 200;
const checkOnly = process.argv.includes('--check');

interface FunctionRow {
  name: string;
  start: number;
  end: number;
  parameters: string;
  description: string;
}

interface FolderPlan {
  folder: string;
  output: string;
  content: string;
}

function cell(value: string): string {
  return value.replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
}

function countLines(text: string): number {
  if (text === '') return 0;
  return text.endsWith('\n') ? text.slice(0, -1).split('\n').length : text.split('\n').length;
}

async function collectFiles(directory: string, files: string[]): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await collectFiles(target, files);
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
      files.push(target);
    }
  }
}

function descriptionOf(node: ts.Node, sourceFile: ts.SourceFile, name: string): string {
  const text = sourceFile.text;
  const ranges = ts.getLeadingCommentRanges(text, node.getFullStart()) ?? [];
  const last = ranges[ranges.length - 1];
  if (last) {
    const comment = text.slice(last.pos, last.end);
    if (comment.startsWith('/**')) {
      const lines = comment
        .slice(3, -2)
        .split('\n')
        .map((line) => line.replace(/^\s*\*\s?/, '').trim())
        .filter((line) => line !== '' && !line.startsWith('@'));
      if (lines.length > 0) return lines[0]!;
    }
  }
  return 'Função auxiliar `' + name + '`.';
}

function parametersOf(node: ts.FunctionLikeDeclaration, sourceFile: ts.SourceFile): string {
  if (node.parameters.length === 0) return 'none';
  return node.parameters.map((parameter) => parameter.getText(sourceFile)).join(', ');
}

function addRow(rows: FunctionRow[], name: string, node: ts.Node, functionNode: ts.FunctionLikeDeclaration, sourceFile: ts.SourceFile): void {
  const start = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
  const end = sourceFile.getLineAndCharacterOfPosition(node.end).line + 1;
  rows.push({
    name,
    start,
    end,
    parameters: parametersOf(functionNode, sourceFile),
    description: descriptionOf(node, sourceFile, name),
  });
}

function visit(node: ts.Node, sourceFile: ts.SourceFile, rows: FunctionRow[], classNames: string[]): void {
  if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
    const name = node.name?.text ?? 'Class';
    const nextNames = [...classNames, name];
    ts.forEachChild(node, (child) => visit(child, sourceFile, rows, nextNames));
    return;
  }
  if (ts.isMethodDeclaration(node) || ts.isConstructorDeclaration(node)) {
    const rawName = ts.isConstructorDeclaration(node) ? 'constructor' : node.name.getText(sourceFile);
    const owner = classNames[classNames.length - 1];
    const name = owner ? owner + '.' + rawName : rawName;
    addRow(rows, name, node, node, sourceFile);
    ts.forEachChild(node, (child) => visit(child, sourceFile, rows, classNames));
    return;
  }
  if (ts.isFunctionDeclaration(node) && node.name && node.body) {
    addRow(rows, node.name.text, node, node, sourceFile);
  } else if (ts.isFunctionExpression(node) || ts.isArrowFunction(node)) {
    const parent = node.parent;
    if (ts.isVariableDeclaration(parent) && ts.isIdentifier(parent.name)) {
      addRow(rows, parent.name.text, parent, node, sourceFile);
    } else if (ts.isFunctionExpression(node) && node.name) {
      addRow(rows, node.name.text, node, node, sourceFile);
    }
  }
  ts.forEachChild(node, (child) => visit(child, sourceFile, rows, classNames));
}

function renderFile(relative: string, sourceFile: ts.SourceFile): string {
  const rows: FunctionRow[] = [];
  visit(sourceFile, sourceFile, rows, []);
  rows.sort((left, right) => left.start - right.start || left.name.localeCompare(right.name));
  const lines = ['### `' + path.basename(relative) + '`', ''];
  if (rows.length === 0) {
    lines.push('Sem funções nomeadas.', '');
    return lines.join('\n');
  }
  lines.push('| Function | Lines | Parameters | Description |', '| --- | --- | --- | --- |');
  for (const row of rows) {
    lines.push(
      '| `' + cell(row.name) + '` | ' + row.start + '-' + row.end + ' | `' + cell(row.parameters) + '` | '
      + cell(row.description) + ' |',
    );
  }
  lines.push('');
  return lines.join('\n');
}

async function buildPlan(folder: string, files: string[]): Promise<FolderPlan | null> {
  const fileStats = await Promise.all(files.map(async (file) => {
    const text = await readFile(file, 'utf8');
    return { file, text, lines: countLines(text) };
  }));
  if (fileStats.length < 2 && !fileStats.some((item) => item.lines > lineThreshold)) return null;
  fileStats.sort((left, right) => left.file.localeCompare(right.file));
  const relativeFolder = path.relative(root, folder);
  const sections = [`# ${relativeFolder}`, '', 'Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.', '', '## Index', ''];
  for (const item of fileStats) {
    const sourceFile = ts.createSourceFile(item.file, item.text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
    sections.push(renderFile(path.relative(folder, item.file), sourceFile));
  }
  return {
    folder,
    output: path.join(folder, 'AGENTS.md'),
    content: sections.join('\n').replace(/\n+$/, '\n'),
  };
}

const files: string[] = [];
for (const name of sourceRoots) await collectFiles(path.join(root, name), files);
const byFolder = new Map<string, string[]>();
for (const file of files) {
  const folder = path.dirname(file);
  const list = byFolder.get(folder) ?? [];
  list.push(file);
  byFolder.set(folder, list);
}

const stale: string[] = [];
for (const [folder, list] of [...byFolder.entries()].sort(([left], [right]) => left.localeCompare(right))) {
  const plan = await buildPlan(folder, list);
  if (!plan) continue;
  if (checkOnly) {
    let current = '';
    try {
      current = await readFile(plan.output, 'utf8');
    } catch {
      stale.push(path.relative(root, plan.output) + ' ausente');
      continue;
    }
    if (current !== plan.content) stale.push(path.relative(root, plan.output) + ' desatualizado');
  } else {
    await mkdir(folder, { recursive: true });
    await writeFile(plan.output, plan.content, 'utf8');
  }
}

if (checkOnly) {
  if (stale.length > 0) {
    for (const item of stale) console.error(item);
    process.exitCode = 1;
  } else {
    console.log('índices AGENTS.md conferem');
  }
} else {
  console.log('índices AGENTS.md atualizados');
}
