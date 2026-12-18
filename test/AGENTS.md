# test

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `agenda-roundtrip.test.ts`

Sem funções nomeadas.

### `anotacoes.test.ts`

Sem funções nomeadas.

### `assets.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 11-13 | `none` | Função auxiliar `tempDir`. |

### `backup.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 10-12 | `none` | Função auxiliar `tempDir`. |
| `relogio` | 15-17 | `dia: number` | Relógio fixo por dia: o backup diário usa o dia local do fuso do estudo. |

### `base-card-alternatives.test.ts`

Sem funções nomeadas.

### `card-alternatives.test.ts`

Sem funções nomeadas.

### `cli-manutencao.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runCli` | 12-18 | `dir: string, args: string[]` | Função auxiliar `runCli`. |
| `isExitStatus` | 26-28 | `error: unknown, status: number` | Função auxiliar `isExitStatus`. |
| `runCliFalha` | 30-40 | `dir: string, args: string[]` | Função auxiliar `runCliFalha`. |

### `cli.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `runCli` | 12-18 | `dir: string, args: string[]` | Função auxiliar `runCli`. |
| `isExitStatus` | 40-42 | `error: unknown, status: number` | Função auxiliar `isExitStatus`. |
| `runCliFalha` | 44-54 | `dir: string, args: string[]` | Função auxiliar `runCliFalha`. |

### `client-agenda.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `diasAte` | 61-65 | `hoje: string, iso: string` | Função auxiliar `diasAte`. |

### `client-backup-import.test.ts`

Sem funções nomeadas.

### `client-chat-prompts.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `servicosFalsos` | 20-45 | `promptResult: unknown` | Função auxiliar `servicosFalsos`. |
| `create` | 23-26 | `opts: Record<string, unknown>` | Função auxiliar `create`. |
| `retain` | 27-41 | `id: string, opts: { source: string }` | Função auxiliar `retain`. |
| `prompt` | 33-36 | `content: Array<{ text?: string }>, mode: string` | Função auxiliar `prompt`. |
| `release` | 39-39 | `none` | Função auxiliar `release`. |
| `openSession` | 43-43 | `id: string` | Função auxiliar `openSession`. |
| `create` | 62-65 | `input: { path: string }` | Função auxiliar `create`. |
| `create` | 77-79 | `none` | Função auxiliar `create`. |

### `client-integration.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `inject` | 27-27 | `_name: string, fn: () => unknown` | Função auxiliar `inject`. |
| `register` | 28-31 | `options: { name?: string }, _component: unknown` | Função auxiliar `register`. |
| `effect` | 33-33 | `fn: () => unknown` | Função auxiliar `effect`. |
| `register` | 35-35 | `none` | Função auxiliar `register`. |

### `client-math-image.test.ts`

Sem funções nomeadas.

### `client-plugin.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `openBundle` | 39-39 | `none` | Função auxiliar `openBundle`. |
| `setItem` | 56-56 | `none` | Função auxiliar `setItem`. |

### `client-queue.test.ts`

Sem funções nomeadas.

### `client-simulation.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `cartoesComErro` | 49-56 | `none` | Função auxiliar `cartoesComErro`. |

### `client-themes.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `cartoesComTags` | 10-12 | `tags: unknown` | Função auxiliar `cartoesComTags`. |

### `client-undo-explanations.test.ts`

Sem funções nomeadas.

### `config.test.ts`

Sem funções nomeadas.

### `consistency.test.ts`

Sem funções nomeadas.

### `constancia.test.ts`

Sem funções nomeadas.

### `host-sources.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `next` | 63-63 | `none` | Função auxiliar `next`. |

### `host.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `semTag` | 177-177 | `none` | Função auxiliar `semTag`. |

### `merge.test.ts`

Sem funções nomeadas.

### `overrides.test.ts`

Sem funções nomeadas.

### `quadro.test.ts`

Sem funções nomeadas.

### `render-day-constancia.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `estadoTudoEmDia` | 18-24 | `extras: Record<string, unknown> = {}` | Função auxiliar `estadoTudoEmDia`. |

### `render-explanations-lacunas.test.ts`

Sem funções nomeadas.

### `render-fila-alternativas.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `radios` | 9-11 | `arvore: unknown` | Função auxiliar `radios`. |

### `render-filters-themes.test.ts`

Sem funções nomeadas.

### `render-form-alternatives.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `draftCom` | 9-22 | `alternativas: string[], correta: number` | Função auxiliar `draftCom`. |

### `render-hints-variations.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `estadoComVariação` | 19-38 | `progress: Record<string, unknown> = {}` | Função auxiliar `estadoComVariação`. |
| `estadoSoComPista2` | 58-75 | `none` | Função auxiliar `estadoSoComPista2`. |
| `create` | 157-157 | `opts: Record<string, unknown>` | Função auxiliar `create`. |
| `retain` | 158-172 | `id: string` | Função auxiliar `retain`. |
| `prompt` | 164-167 | `content: Array<{ text?: string }>` | Função auxiliar `prompt`. |
| `release` | 170-170 | `none` | Função auxiliar `release`. |
| `openSession` | 174-174 | `id: string` | Função auxiliar `openSession`. |
| `create` | 194-194 | `none` | Função auxiliar `create`. |
| `retain` | 195-209 | `none` | Função auxiliar `retain`. |
| `prompt` | 201-204 | `none` | Função auxiliar `prompt`. |
| `release` | 207-207 | `none` | Função auxiliar `release`. |
| `openSession` | 211-211 | `none` | Função auxiliar `openSession`. |

### `render-math-image.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `estadoComMatematica` | 9-22 | `none` | Função auxiliar `estadoComMatematica`. |

### `render-panel-main.test.ts`

Sem funções nomeadas.

### `render-quadro.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `montarComQuadro` | 13-15 | `estado: unknown = estadoVazio, aberto = true` | Função auxiliar `montarComQuadro`. |
| `preventDefault` | 149-149 | `none` | Função auxiliar `preventDefault`. |
| `getBoundingClientRect` | 151-151 | `none` | Função auxiliar `getBoundingClientRect`. |
| `setPointerCapture` | 152-152 | `none` | Função auxiliar `setPointerCapture`. |

### `render-simulado-custom.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `montarCustom` | 38-40 | `estado: Record<string, unknown>` | Função auxiliar `montarCustom`. |
| `botoes` | 42-44 | `arvore: unknown` | Função auxiliar `botoes`. |

### `render-simulado.test.ts`

Sem funções nomeadas.

### `respread.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `estadoDosOnze` | 10-37 | `none` | Função auxiliar `estadoDosOnze`. |

### `route-media.test.ts`

Sem funções nomeadas.

### `route-settings-sources.test.ts`

Sem funções nomeadas.

### `route.test.ts`

Sem funções nomeadas.

### `settings.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 8-10 | `none` | Função auxiliar `tempDir`. |

### `simulado-attempt.test.ts`

Sem funções nomeadas.

### `simulado-custom-hook.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mesmoDeps` | 30-37 | `anterior: readonly unknown[] \| undefined, atual: readonly unknown[] \| undefined` | Função auxiliar `mesmoDeps`. |
| `createHarness` | 40-140 | `useHook: (options: HookOptions) => HookState, options: HookOptions` | React mínimo com efeitos: re-renderiza ao mudar estado e roda efeitos pendentes. |
| `render` | 46-64 | `none` | Função auxiliar `render`. |
| `createElement` | 67-67 | `none` | Função auxiliar `createElement`. |
| `useState` | 68-89 | `initial: unknown` | Função auxiliar `useState`. |
| `useRef` | 90-100 | `initial: unknown` | Função auxiliar `useRef`. |
| `useEffect` | 101-116 | `effect: () => unknown, deps?: readonly unknown[]` | Função auxiliar `useEffect`. |
| `estado` | 119-122 | `none` | Função auxiliar `estado`. |
| `act` | 128-131 | `acao: (valor: HookState) => void` | Função auxiliar `act`. |
| `settle` | 132-138 | `voltas = 10` | Função auxiliar `settle`. |
| `carregarHook` | 144-148 | `none` | Função auxiliar `carregarHook`. |
| `preparar` | 180-214 | `simuladoInicial: SimuladoCustom, retornoInicial = true` | Função auxiliar `preparar`. |
| `mudarSimulado` | 210-210 | `simulado: SimuladoCustom` | Função auxiliar `mudarSimulado`. |
| `mudarRetorno` | 211-211 | `valor: boolean` | Função auxiliar `mudarRetorno`. |
| `restaurar` | 212-212 | `none` | Função auxiliar `restaurar`. |

### `simulado-custom.test.ts`

Sem funções nomeadas.

### `simulado-host.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `setHeader` | 66-66 | `none` | Função auxiliar `setHeader`. |
| `end` | 67-67 | `none` | Função auxiliar `end`. |

### `simulado-review.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `estadoVazio` | 37-53 | `none` | Função auxiliar `estadoVazio`. |

### `sources-log.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 15-17 | `none` | Função auxiliar `tempDir`. |

### `sources.test.ts`

Sem funções nomeadas.

### `standards.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `carregarPlugin` | 9-11 | `none` | Função auxiliar `carregarPlugin`. |
| `lerDicionario` | 16-25 | `idioma: string` | Função auxiliar `lerDicionario`. |
| `marcadores` | 32-32 | `texto: string` | Função auxiliar `marcadores`. |
| `inject` | 75-75 | `none` | Função auxiliar `inject`. |
| `register` | 75-75 | `none` | Função auxiliar `register`. |
| `effect` | 76-76 | `fn: () => unknown` | Função auxiliar `effect`. |
| `register` | 78-81 | `ns: string, dicionarios: Record<string, unknown>` | Função auxiliar `register`. |
| `openBundle` | 129-129 | `none` | Função auxiliar `openBundle`. |

### `state-roundtrip.test.ts`

Sem funções nomeadas.

### `store.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 11-13 | `none` | Função auxiliar `tempDir`. |
| `rodarWorker` | 253-265 | `dir: string, tag: string` | Função auxiliar `rodarWorker`. |

### `submit-alternatives.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 10-12 | `none` | Função auxiliar `tempDir`. |

### `submit.test.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tempDir` | 10-12 | `none` | Função auxiliar `tempDir`. |

### `themes-dashboard.test.ts`

Sem funções nomeadas.

### `themes-import-roundtrip.test.ts`

Sem funções nomeadas.

### `themes-merge.test.ts`

Sem funções nomeadas.

### `themes.test.ts`

Sem funções nomeadas.

### `workspace.test.ts`

Sem funções nomeadas.
