# test/fixtures

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `host-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `makeAgent` | 116-152 | `id: string, cwd: string` | Função auxiliar `makeAgent`. |
| `effect` | 125-128 | `fn: () => unknown` | Função auxiliar `effect`. |
| `section` | 130-133 | `definition: MockSection` | Função auxiliar `section`. |
| `register` | 136-139 | `definition: MockToolDefinition, options: MockToolOptions` | Função auxiliar `register`. |
| `guard` | 140-143 | `definition: MockGuard` | Função auxiliar `guard`. |
| `on` | 145-148 | `name: string, listener: GateListener` | Função auxiliar `on`. |
| `makeCtx` | 154-178 | `agents: AgentRig[]` | Função auxiliar `makeCtx`. |
| `effect` | 160-163 | `fn` | Função auxiliar `effect`. |
| `on` | 164-169 | `name, listener` | Função auxiliar `on`. |
| `register` | 171-174 | `route` | Função auxiliar `register`. |
| `makeReq` | 180-186 | `method: string, url: string, body: unknown` | Função auxiliar `makeReq`. |
| `makeRes` | 188-210 | `none` | Função auxiliar `makeRes`. |
| `setHeader` | 195-197 | `key: string, value: string` | Função auxiliar `setHeader`. |
| `end` | 198-201 | `chunk?: string \| Buffer` | Função auxiliar `end`. |
| `toolNamed` | 212-214 | `tools: MockToolEntry[], name: string` | Função auxiliar `toolNamed`. |
| `guardBlock` | 216-220 | `guard: MockGuard, exec: ToolCall` | Função auxiliar `guardBlock`. |
| `withHarness` | 222-244 | `fn: (dentro: AgentRig, ctx: MockCtx, dir: string) => Promise<void>` | Função auxiliar `withHarness`. |

### `route-harness.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `makeReq` | 18-29 | `method: string, url: string, body?: unknown, headers: Record<string, string> = {}` | Função auxiliar `makeReq`. |
| `makeRes` | 31-53 | `none` | Função auxiliar `makeRes`. |
| `setHeader` | 38-40 | `key: string, value: string` | Função auxiliar `setHeader`. |
| `end` | 41-44 | `chunk?: string \| Buffer` | Função auxiliar `end`. |
| `run` | 57-61 | `handler: Handler, request: IncomingMessage` | Função auxiliar `run`. |
| `withStore` | 63-80 | `fn: (handler: Handler, store: Store, dir: string, settings: Settings) => Promise<void>` | Função auxiliar `withStore`. |
| `withGuard` | 82-94 | `guard: RequestGuard, fn: (handler: Handler, store: Store) => Promise<void>` | Função auxiliar `withGuard`. |
| `withMedia` | 96-117 | `fn: (handler: Handler, imagesDir: string) => Promise<void>` | Função auxiliar `withMedia`. |

### `state.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asTestState` | 76-78 | `value: unknown` | Função auxiliar `asTestState`. |
