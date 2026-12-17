/** Lê os fontes TypeScript/JSON do cliente para os testes de padrões. */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));

export function pluginRoot(): string {
  return ROOT;
}

export function clientSourceDir(): string {
  return path.join(ROOT, 'src', 'client');
}

function collect(directory: string, extensions: readonly string[], out: string[]): void {
  const entries = readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      collect(target, extensions, out);
    } else if (entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension))) {
      out.push(target);
    }
  }
}

export function listClientSourceFiles(extensions: readonly string[] = ['.ts', '.json']): string[] {
  const files: string[] = [];
  collect(clientSourceDir(), extensions, files);
  return files.sort();
}

export function readClientSourceCorpus(extensions: readonly string[] = ['.ts', '.json']): string {
  return listClientSourceFiles(extensions)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
}

export function readClientJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(path.join(clientSourceDir(), relativePath), 'utf8'));
}
