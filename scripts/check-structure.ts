import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('..', import.meta.url));
const sourceRoots = ['src', 'test', 'scripts'];
const ignored = new Set(['node_modules', 'dist', 'vendor', '.git']);
const lineLimit = 400;

interface Problem {
  file: string;
  line: number;
  message: string;
}

async function collectTypeScriptFiles(directory: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (ignored.has(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectTypeScriptFiles(target));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      files.push(target);
    }
  }
  return files;
}

function findAnyNodes(node: ts.Node, sourceFile: ts.SourceFile, problems: Problem[], file: string): void {
  if (node.kind === ts.SyntaxKind.AnyKeyword) {
    const place = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    problems.push({ file, line: place.line + 1, message: 'tipo any explicito' });
  }
  ts.forEachChild(node, (child) => findAnyNodes(child, sourceFile, problems, file));
}

async function checkFile(file: string, problems: Problem[]): Promise<void> {
  const relative = path.relative(root, file);
  const text = await readFile(file, 'utf8');
  const lines = text.endsWith('\n') ? text.slice(0, -1).split('\n') : text.split('\n');
  if (lines.length > lineLimit) {
    problems.push({ file: relative, line: lines.length, message: 'passa de ' + lineLimit + ' linhas' });
  }
  if (/@ts-(?:nocheck|ignore)/.test(text)) {
    problems.push({ file: relative, line: 1, message: 'contem supressao de tipos' });
  }
  const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  findAnyNodes(sourceFile, sourceFile, problems, relative);
}

async function checkClientBundle(problems: Problem[]): Promise<void> {
  const bundle = path.join(root, 'dist', 'client.js');
  try {
    const info = await stat(bundle);
    if (!info.isFile()) return;
  } catch {
    problems.push({ file: 'dist/client.js', line: 1, message: 'arquivo gerado ausente' });
    return;
  }
  const text = await readFile(bundle, 'utf8');
  if (/(?:require\(|from\s*|import\()\s*["']node:/.test(text)) {
    problems.push({ file: 'dist/client.js', line: 1, message: 'painel importa modulo do Node' });
  }
}

const files = (await Promise.all(sourceRoots.map((name) => collectTypeScriptFiles(path.join(root, name)))))
  .flat()
  .sort();
const problems: Problem[] = [];
for (const file of files) await checkFile(file, problems);
await checkClientBundle(problems);

if (problems.length > 0) {
  for (const problem of problems) {
    console.error(problem.file + ':' + problem.line + ': ' + problem.message);
  }
  process.exitCode = 1;
} else {
  console.log('estrutura ok: ' + files.length + ' arquivos TypeScript, limite de ' + lineLimit + ' linhas e nenhum any explicito');
}
