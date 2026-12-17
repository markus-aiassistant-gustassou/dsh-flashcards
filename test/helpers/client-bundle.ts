/** Carrega o bundle real dist/client.js num contexto de navegador falso. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { fakePrimitives, fakeRequire } from './client-fakes.ts';
import { isClientTestApi, type ClientTestApi } from './client-test-api.ts';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ModuleDefinition {
  id: string;
  factory(requireModule: (specifier: string) => unknown): PluginLike;
}

export interface PluginLike {
  apply(ctx: unknown): void;
  inject: readonly string[];
  __test?: unknown;
}

export interface LoadClientOptions {
  storage?: StorageLike;
  React?: unknown;
  primitives?: unknown;
  windowExtras?: Record<string, unknown>;
  contextExtras?: Record<string, unknown>;
}

export interface LoadedClient {
  plugin: PluginLike;
  definition: ModuleDefinition;
  source: string;
  storage: StorageLike;
  window: Record<string, unknown>;
}

export function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) ?? null : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

export function clientBundlePath(): string {
  return fileURLToPath(new URL('../../dist/client.js', import.meta.url));
}

export function readClientBundleSource(): string {
  return readFileSync(clientBundlePath(), 'utf8');
}

export function idleReact(): Record<string, unknown> {
  return {
    createElement: () => null,
    useState: (inicial: unknown) => [typeof inicial === 'function' ? (inicial as () => unknown)() : inicial, () => {}],
    useMemo: (factory: () => unknown) => factory(),
    useEffect: () => {},
    useRef: (inicial: unknown) => ({ current: inicial }),
  };
}

export function loadClient(options: LoadClientOptions = {}): LoadedClient {
  const source = readClientBundleSource();
  let definition: ModuleDefinition | undefined;
  const storage = options.storage ?? createMemoryStorage();
  const baseWindow: Record<string, unknown> = {
    __ModuleLoader__: {
      load(d: ModuleDefinition) {
        definition = d;
      },
    },
    localStorage: storage,
    addEventListener() {},
    removeEventListener() {},
  };
  const windowObject: Record<string, unknown> = { ...baseWindow, ...(options.windowExtras ?? {}) };
  const React = options.React ?? idleReact();
  const primitives = options.primitives ?? fakePrimitives();
  const context = vm.createContext({ window: windowObject, console, ...(options.contextExtras ?? {}) });
  vm.runInContext(source, context, { filename: 'dist/client.js' });
  if (!definition) throw new Error('dist/client.js deveria registrar um módulo em window.__ModuleLoader__');
  const plugin = definition.factory(fakeRequire(React, primitives));
  return { plugin, definition, source, storage, window: windowObject };
}

export function getClientTestApi(plugin: PluginLike): ClientTestApi {
  const api = plugin.__test;
  if (!isClientTestApi(api)) throw new Error('o módulo deveria expor os ganchos de teste');
  return api;
}
