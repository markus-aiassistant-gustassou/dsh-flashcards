# test/helpers

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `client-bundle.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createMemoryStorage` | 41-54 | `initial: Record<string, string> = {}` | Função auxiliar `createMemoryStorage`. |
| `getItem` | 44-46 | `key` | Função auxiliar `getItem`. |
| `setItem` | 47-49 | `key, value` | Função auxiliar `setItem`. |
| `removeItem` | 50-52 | `key` | Função auxiliar `removeItem`. |
| `clientBundlePath` | 56-58 | `none` | Função auxiliar `clientBundlePath`. |
| `readClientBundleSource` | 60-62 | `none` | Função auxiliar `readClientBundleSource`. |
| `idleReact` | 64-72 | `none` | Função auxiliar `idleReact`. |
| `loadClient` | 74-96 | `options: LoadClientOptions = {}` | Função auxiliar `loadClient`. |
| `load` | 80-82 | `d: ModuleDefinition` | Função auxiliar `load`. |
| `addEventListener` | 85-85 | `none` | Função auxiliar `addEventListener`. |
| `removeEventListener` | 86-86 | `none` | Função auxiliar `removeEventListener`. |
| `getClientTestApi` | 98-102 | `plugin: PluginLike` | Função auxiliar `getClientTestApi`. |

### `client-fakes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fakePrimitives` | 3-17 | `none` | Helpers para carregar dist/client.js nos testes com React e primitivos falsos. |
| `get` | 9-15 | `atual, prop` | Função auxiliar `get`. |
| `fake` | 11-11 | `none` | Função auxiliar `fake`. |
| `fakeRequire` | 19-25 | `React: unknown, primitives: unknown = fakePrimitives()` | Função auxiliar `fakeRequire`. |

### `client-sources.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `pluginRoot` | 8-10 | `none` | Função auxiliar `pluginRoot`. |
| `clientSourceDir` | 12-14 | `none` | Função auxiliar `clientSourceDir`. |
| `collect` | 16-26 | `directory: string, extensions: readonly string[], out: string[]` | Função auxiliar `collect`. |
| `listClientSourceFiles` | 28-32 | `extensions: readonly string[] = ['.ts', '.json']` | Função auxiliar `listClientSourceFiles`. |
| `readClientSourceCorpus` | 34-38 | `extensions: readonly string[] = ['.ts', '.json']` | Função auxiliar `readClientSourceCorpus`. |
| `readClientJson` | 40-42 | `relativePath: string` | Função auxiliar `readClientJson`. |

### `client-test-api.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 151-153 | `value: unknown` | Função auxiliar `isRecord`. |
| `isClientTestApi` | 155-163 | `value: unknown` | Função auxiliar `isClientTestApi`. |

### `fake-primitives.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `kids` | 6-9 | `children: Children` | Função auxiliar `kids`. |
| `asRecord` | 11-13 | `value: unknown` | Função auxiliar `asRecord`. |
| `asArray` | 15-17 | `value: unknown` | Função auxiliar `asArray`. |
| `createFakePrimitives` | 19-158 | `React: FakeReactApi` | Função auxiliar `createFakePrimitives`. |
| `Button` | 26-34 | `props: Record<string, unknown>` | Função auxiliar `Button`. |
| `Tooltip` | 35-35 | `props: Record<string, unknown>` | Função auxiliar `Tooltip`. |
| `Switch` | 36-44 | `props: Record<string, unknown>` | Função auxiliar `Switch`. |
| `Checkbox` | 45-54 | `props: Record<string, unknown>` | Função auxiliar `Checkbox`. |
| `Input` | 55-55 | `props: Record<string, unknown>` | Função auxiliar `Input`. |
| `Menu` | 56-88 | `props: Record<string, unknown>` | Função auxiliar `Menu`. |
| `SegmentedTabs` | 89-104 | `props: Record<string, unknown>` | Função auxiliar `SegmentedTabs`. |
| `Modal` | 105-110 | `props: Record<string, unknown>` | Função auxiliar `Modal`. |
| `Pill` | 111-120 | `props: Record<string, unknown>` | Função auxiliar `Pill`. |
| `Tag` | 121-124 | `props: Record<string, unknown>` | Função auxiliar `Tag`. |
| `SettingsValueField` | 125-140 | `props: Record<string, unknown>` | Função auxiliar `SettingsValueField`. |
| `IconSettingsOutlineRegular` | 141-141 | `none` | Função auxiliar `IconSettingsOutlineRegular`. |
| `IconSettingsOutlineMedium` | 142-142 | `none` | Função auxiliar `IconSettingsOutlineMedium`. |

### `fake-react.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isFakeElement` | 29-31 | `value: unknown` | Função auxiliar `isFakeElement`. |
| `createFakeReact` | 33-117 | `none` | Função auxiliar `createFakeReact`. |
| `currentFrame` | 39-42 | `none` | Função auxiliar `currentFrame`. |
| `createElement` | 44-62 | `type: unknown, props: Record<string, unknown> \| null, ...children: unknown[]` | Função auxiliar `createElement`. |
| `useState` | 64-84 | `initial: unknown` | Função auxiliar `useState`. |
| `setter` | 77-82 | `next: unknown` | Função auxiliar `setter`. |
| `useMemo` | 86-90 | `factory: () => unknown, _deps?: unknown` | Função auxiliar `useMemo`. |
| `useEffect` | 92-95 | `_effect: () => unknown, _deps?: unknown` | Função auxiliar `useEffect`. |
| `useRef` | 97-103 | `initial: unknown` | Função auxiliar `useRef`. |
| `render` | 109-115 | `fn: () => T, overrideValues: Record<number, unknown> = {}` | Função auxiliar `render`. |

### `render-panel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 41-43 | `value: unknown` | Função auxiliar `isRecord`. |
| `montarTudo` | 45-108 | `estado: unknown, valores: Record<number, unknown> = {}, servicos: Record<string, unknown> = {}, idioma = 'pt'` | Função auxiliar `montarTudo`. |
| `addEventListener` | 58-58 | `none` | Função auxiliar `addEventListener`. |
| `removeEventListener` | 58-58 | `none` | Função auxiliar `removeEventListener`. |
| `t` | 64-71 | `chave: string, vars?: Record<string, unknown>` | Função auxiliar `t`. |
| `tempo` | 75-75 | `valor: unknown` | Função auxiliar `tempo`. |
| `inject` | 78-78 | `_name: string, fn: () => unknown` | Função auxiliar `inject`. |
| `register` | 79-85 | `slot: unknown, component: unknown` | Função auxiliar `register`. |
| `effect` | 87-87 | `fn: () => unknown` | Função auxiliar `effect`. |
| `register` | 89-92 | `ns: string, dicts: Record<string, unknown>` | Função auxiliar `register`. |
| `renderizar` | 101-105 | `componente: FakeComponent, props: Record<string, unknown>, vals: Record<number, unknown> = {}` | Função auxiliar `renderizar`. |
| `montar` | 110-116 | `estado: unknown, valores: Record<number, unknown> = {}, servicos: Record<string, unknown> = {}` | Função auxiliar `montar`. |
| `montarConfig` | 119-132 | `estado: unknown = estadoVazio, valores: Record<number, unknown> = {}` | Monta a seção que este bundle registra na página do plugin, no painel Plugins. |

### `render-tree.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isElement` | 4-6 | `value: unknown` | Função auxiliar `isElement`. |
| `acharBotao` | 8-29 | `no: unknown, rotulo: string` | Função auxiliar `acharBotao`. |
| `acharEntrada` | 31-47 | `no: unknown, rotulo: string` | Função auxiliar `acharEntrada`. |
| `textos` | 49-62 | `no: unknown, saida: string[] = []` | Função auxiliar `textos`. |
| `texto` | 64-66 | `arvore: unknown` | Função auxiliar `texto`. |
| `acharHtml` | 68-82 | `arvore: unknown, saida: string[] = []` | Função auxiliar `acharHtml`. |
| `acharProps` | 84-94 | `arvore: unknown, nome: string, saida: unknown[] = []` | Função auxiliar `acharProps`. |
| `acharTipo` | 96-108 | `no: unknown, tipo: string` | Função auxiliar `acharTipo`. |
| `acharTodos` | 110-124 | `no: unknown, filtro: (elemento: FakeElement) => boolean, saida: FakeElement[] = []` | Função auxiliar `acharTodos`. |
| `acharPorProp` | 126-128 | `arvore: unknown, prop: string, valor: unknown` | Função auxiliar `acharPorProp`. |
| `clicar` | 130-134 | `elemento: FakeElement` | Função auxiliar `clicar`. |
| `noRaiz` | 136-139 | `arvore: unknown` | Função auxiliar `noRaiz`. |

### `store-worker.ts`

Sem funções nomeadas.

### `test-access.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `valorDe` | 4-8 | `mapa: Record<string, V>, chave: string` | Função auxiliar `valorDe`. |
| `itemDe` | 10-14 | `lista: readonly T[], indice: number` | Função auxiliar `itemDe`. |
