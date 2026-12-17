import path from 'node:path';

/** Prefixo da rota que serve o KaTeX embarcado no plugin. */
export const VENDOR_PREFIX = '/vendor/katex/';

const MEDIA: Readonly<Record<string, string>> = Object.freeze({
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
});

/** @param file */
export function mediaTypeOf(file: string): string | null {
  return MEDIA[path.extname(String(file)).toLowerCase()] || null;
}

/**
 * Resolve um arquivo do KaTeX embarcado. A lista e fechada: so o JS, o CSS e
 * as fontes woff2. Qualquer outro caminho, inclusive com "..", e recusado.
 *
 * @param vendorDir
 * @param relative
 */
export function vendorKatexFile(vendorDir: string, relative: string): { file: string; type: string | null } | null {
  let clean: string;
  try {
    clean = decodeURIComponent(String(relative || '')).replace(/\\/g, '/');
  } catch {
    return null;
  }
  const allowed = /^katex\.min\.(js|css)$/.test(clean) || /^fonts\/[A-Za-z0-9_-]+\.woff2$/.test(clean);
  if (!allowed) return null;
  return { file: path.join(vendorDir, clean), type: mediaTypeOf(clean) };
}
