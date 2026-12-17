import { mkdir, readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const packageFile = fileURLToPath(new URL('../package.json', import.meta.url));
const packageInfo = JSON.parse(await readFile(packageFile, 'utf8')) as { version: string };
const versionLiteral = JSON.stringify(packageInfo.version);

await rm(fileURLToPath(new URL('../dist', import.meta.url)), { recursive: true, force: true });
await mkdir(fileURLToPath(new URL('../dist', import.meta.url)), { recursive: true });

await build({
  entryPoints: [fileURLToPath(new URL('../src/host/index.ts', import.meta.url))],
  outfile: fileURLToPath(new URL('../dist/index.js', import.meta.url)),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node24',
  packages: 'external',
  define: { __PACKAGE_VERSION__: versionLiteral },
  absWorkingDir: root,
  logLevel: 'info',
});

await build({
  entryPoints: [fileURLToPath(new URL('../src/cli/state.ts', import.meta.url))],
  outfile: fileURLToPath(new URL('../scripts/state.mjs', import.meta.url)),
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node24',
  packages: 'external',
  define: { __PACKAGE_VERSION__: versionLiteral },
  absWorkingDir: root,
  logLevel: 'info',
});

await build({
  entryPoints: [fileURLToPath(new URL('../src/client/index.ts', import.meta.url))],
  outfile: fileURLToPath(new URL('../dist/client.js', import.meta.url)),
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  define: { __PACKAGE_VERSION__: versionLiteral },
  absWorkingDir: root,
  logLevel: 'info',
});
