import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Nome do pacote cujo package.json identifica a raiz deste plugin. */
const PACKAGE_NAME = '@local/dsh-flashcards';

function isPluginRoot(dir: string): boolean {
  const packageFile = path.join(dir, 'package.json');
  if (!existsSync(packageFile)) return false;
  try {
    const parsed: unknown = JSON.parse(readFileSync(packageFile, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return false;
    return (parsed as Record<string, unknown>).name === PACKAGE_NAME;
  } catch {
    // Um package.json ilegivel ou quebrado nao e a raiz procurada.
    return false;
  }
}

/**
 * Encontra a raiz do plugin subindo os diretorios a partir de `startDir` ate
 * achar o package.json deste pacote. Nao usa o diretorio de trabalho atual,
 * para funcionar tanto com o codigo-fonte quanto com o arquivo gerado em dist.
 *
 * @param startDir diretorio de origem de onde comeca a subida
 * @returns caminho absoluto da raiz do plugin
 */
export function findPluginRoot(startDir: string): string {
  let current = path.resolve(startDir);
  for (;;) {
    if (isPluginRoot(current)) return current;
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error('nao encontrei o package.json do dsh-flashcards a partir de ' + startDir);
    }
    current = parent;
  }
}

/**
 * Caminho do KaTeX embarcado no plugin, derivado da raiz encontrada.
 *
 * @param startDir diretorio de origem; por padrao o do modulo que chama
 * @returns caminho absoluto de vendor/katex
 */
export function katexVendorDir(startDir: string = import.meta.dirname): string {
  return path.join(findPluginRoot(startDir), 'vendor', 'katex');
}
