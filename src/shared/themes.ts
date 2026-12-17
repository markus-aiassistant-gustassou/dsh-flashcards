/**
 * Tema de estudo: a tag de uma questão vira um placar limitado por THEME_MAX.
 *
 * Fachada publica dos temas. A normalizacao fica em `temas/normalizacao.ts` e
 * as operacoes sobre o mapa ficam em `temas/operacoes.ts`; este modulo
 * reexporta todos os nomes usados pelo restante do plugin.
 */
export {
  THEME_MAX,
  THEME_MAX_LEN,
  FALLBACK_LABEL,
  FALLBACK_KEY,
  themeKey,
  cleanTag,
  normalizeTag,
  defaultTag,
  normalizeThemeRecord,
  compareThemeRecords,
  normalizeThemes,
  applyThemeResult,
  seedThemes,
  mergeThemes,
} from './temas/normalizacao.ts';

export {
  withTagOverrides,
  normalizeTagOverrides,
  mergeTagOverrides,
  normalizeThemeDeleted,
  mergeThemeDeleted,
  applyThemeTombstones,
  renameTheme,
  mergeThemeInto,
} from './temas/operacoes.ts';
