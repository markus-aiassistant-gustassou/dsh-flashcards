// Entrada de compatibilidade para processos que mantenham o package.json
// anterior em cache (exports antigo apontava para ./index.js). O caminho
// oficial continua em dist/index.js, declarado em package.json.
export * from './dist/index.js';
