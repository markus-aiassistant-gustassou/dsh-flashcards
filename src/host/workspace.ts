import { statSync } from 'node:fs';
import path from 'node:path';
import { config } from '../shared/config.ts';

/** Tamanho maximo de um caminho aceito na preferencia. */
export const MAX_ROOT_LENGTH = config.workspace.maxRootLength;
/** Quantidade maxima de pastas aceitas no arquivo. */
export const MAX_ROOTS = config.workspace.maxRoots;

/** Resultado da validacao da pasta de estudos. */
export type WorkspaceRootsResult =
  | { ok: true; roots: string[] }
  | { ok: false; motivo: string };

/**
 * Deixa as pastas do workspace em uma forma comparavel: absolutas, sem barra
 * sobrando no fim.
 *
 * @param roots
 * @returns caminhos normalizados e sem repeticao
 */
export function normalizeRoots(roots: unknown): string[] {
  if (!Array.isArray(roots)) return [];
  const out: string[] = [];
  for (const item of roots) {
    if (typeof item !== 'string' || item.trim() === '') continue;
    const resolved = path.resolve(item.trim());
    out.push(resolved.length > path.parse(resolved).root.length ? resolved.replace(/[\\/]+$/, '') : resolved);
  }
  return [...new Set(out)];
}

/**
 * Valida a forma da pasta de estudos antes de gravar. Uma lista vazia e
 * valida e significa "nenhuma conversa recebe as ferramentas".
 *
 * @param value string ou lista de caminhos
 * @returns pastas normalizadas ou motivo da recusa
 */
export function parseWorkspaceRoots(value: unknown): WorkspaceRootsResult {
  const bruto: unknown = typeof value === 'string' ? [value] : value;
  if (!Array.isArray(bruto)) {
    return { ok: false, motivo: 'A pasta de estudos precisa ser um caminho de texto.' };
  }
  const caminhos: string[] = [];
  for (const item of bruto) {
    if (typeof item !== 'string') {
      return { ok: false, motivo: 'A pasta de estudos precisa ser um caminho de texto.' };
    }
    const texto = item.trim();
    if (texto === '') continue;
    if (texto.length > MAX_ROOT_LENGTH) {
      return { ok: false, motivo: 'A pasta de estudos precisa ter um caminho de até ' + MAX_ROOT_LENGTH + ' caracteres.' };
    }
    if (texto.includes('\u0000')) {
      return { ok: false, motivo: 'A pasta de estudos tem um caractere inválido.' };
    }
    if (!path.isAbsolute(texto)) {
      return { ok: false, motivo: 'A pasta de estudos precisa ser um caminho absoluto.' };
    }
    caminhos.push(texto);
  }
  const roots = normalizeRoots(caminhos);
  if (roots.length > MAX_ROOTS) {
    return { ok: false, motivo: 'Escolha no máximo ' + MAX_ROOTS + ' pastas de estudo.' };
  }
  return { ok: true, roots };
}

/**
 * Confirma que cada pasta existe e e um diretorio no computador do host.
 *
 * @param roots caminhos ja normalizados
 * @returns mensagem do problema, ou vazio quando esta tudo certo
 */
export function checkWorkspaceRoots(roots: string[]): string {
  for (const root of roots) {
    let stat;
    try {
      stat = statSync(root);
    } catch {
      return 'A pasta de estudos não existe ou não pode ser lida: ' + root;
    }
    if (!stat.isDirectory()) {
      return 'O caminho da pasta de estudos aponta para um arquivo, não para uma pasta: ' + root;
    }
  }
  return '';
}

/**
 * Diz se uma conversa roda dentro de uma das pastas configuradas.
 *
 * Sem pastas configuradas, nenhuma conversa vale. O padrao fechado evita
 * espalhar a ferramenta por qualquer pasta quando a configuracao se perde;
 * o host avisa no console quando isso acontece.
 *
 * @param cwd
 * @param roots
 */
export function matchesWorkspace(cwd: unknown, roots: readonly string[]): boolean {
  if (typeof cwd !== 'string' || cwd.trim() === '') return false;
  if (!Array.isArray(roots) || roots.length === 0) return false;
  const here = path.resolve(cwd);
  return roots.some((root) => here === root || here.startsWith(root + path.sep));
}
