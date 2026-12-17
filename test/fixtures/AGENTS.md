# test/fixtures

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `host-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `makeAgent` | 114-150 | `id: string, cwd: string` | Função auxiliar `makeAgent`. |
| `effect` | 123-126 | `fn: () => unknown` | Função auxiliar `effect`. |
| `section` | 128-131 | `definition: MockSection` | Função auxiliar `section`. |
| `register` | 134-137 | `definition: MockToolDefinition, options: MockToolOptions` | Função auxiliar `register`. |
| `guard` | 138-141 | `definition: MockGuard` | Função auxiliar `guard`. |
| `on` | 143-146 | `name: string, listener: GateListener` | Função auxiliar `on`. |
| `makeCtx` | 152-176 | `agents: AgentRig[]` | Função auxiliar `makeCtx`. |
| `effect` | 158-161 | `fn` | Função auxiliar `effect`. |
| `on` | 162-167 | `name, listener` | Função auxiliar `on`. |
| `register` | 169-172 | `route` | Função auxiliar `register`. |
| `makeReq` | 178-184 | `method: string, url: string, body: unknown` | Função auxiliar `makeReq`. |
| `makeRes` | 186-208 | `none` | Função auxiliar `makeRes`. |
| `setHeader` | 193-195 | `key: string, value: string` | Função auxiliar `setHeader`. |
| `end` | 196-199 | `chunk?: string \| Buffer` | Função auxiliar `end`. |
| `toolNamed` | 210-212 | `tools: MockToolEntry[], name: string` | Função auxiliar `toolNamed`. |
| `guardBlock` | 214-218 | `guard: MockGuard, exec: ToolCall` | Função auxiliar `guardBlock`. |
| `withHarness` | 220-242 | `fn: (dentro: AgentRig, ctx: MockCtx, dir: string) => Promise<void>` | Função auxiliar `withHarness`. |

### `route-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `makeReq` | 17-28 | `method: string, url: string, body?: unknown, headers: Record<string, string> = {}` | Função auxiliar `makeReq`. |
| `makeRes` | 30-52 | `none` | Função auxiliar `makeRes`. |
| `setHeader` | 37-39 | `key: string, value: string` | Função auxiliar `setHeader`. |
| `end` | 40-43 | `chunk?: string \| Buffer` | Função auxiliar `end`. |
| `run` | 56-60 | `handler: Handler, request: IncomingMessage` | Função auxiliar `run`. |
| `withStore` | 62-78 | `fn: (handler: Handler, store: Store, dir: string, settings: Settings) => Promise<void>` | Função auxiliar `withStore`. |
| `withGuard` | 80-92 | `guard: RequestGuard, fn: (handler: Handler, store: Store) => Promise<void>` | Função auxiliar `withGuard`. |
| `withMedia` | 94-115 | `fn: (handler: Handler, imagesDir: string) => Promise<void>` | Função auxiliar `withMedia`. |

### `state.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asTestState` | 76-78 | `value: unknown` | Função auxiliar `asTestState`. |
