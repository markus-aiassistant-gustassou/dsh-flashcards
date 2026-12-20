# src/client

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `constants.ts`

Sem funções nomeadas.

### `i18n.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `dictionaryFrom` | 13-25 | `value: unknown, locale: string` | Função auxiliar `dictionaryFrom`. |
| `interpolate` | 35-40 | `template: unknown, vars?: Record<string, unknown>` | Troca marcadores `{nome}` pelos valores recebidos. |
| `makeTranslator` | 43-50 | `dictionary: Dictionary, fallback: Dictionary` | Cria um tradutor que cai no idioma reserva e, por fim, na propria chave. |
| `causaTexto` | 85-88 | `t: Translator, causa: string, parte: CausePart` | Texto traduzido de uma causa de erro, ou vazio quando a causa nao existe. |
| `areaTexto` | 99-101 | `t: Translator, area: string` | Texto traduzido de uma area de conhecimento. |
| `contar` | 104-106 | `t: Translator, quantidade: number, chaveUm: string, chaveMuitos: string` | Traduz uma contagem escolhendo singular ou plural. |
| `palavra` | 109-111 | `t: Translator, quantidade: number, chaveUm: string, chaveMuitos: string` | Traduz uma palavra escolhendo singular ou plural, sem marcador de quantidade. |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `factory` | 6-9 | `requireModule` | Função auxiliar `factory`. |

### `plugin.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `testHooks` | 82-236 | `none` | Função auxiliar `testHooks`. |
| `createPlugin` | 238-281 | `none` | Função auxiliar `createPlugin`. |
| `apply` | 241-274 | `ctx: PluginContextLike` | Função auxiliar `apply`. |
| `registrar` | 248-253 | `none` | Função auxiliar `registrar`. |

### `runtime.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `initializeRuntime` | 33-44 | `requireModule: (specifier: string) => unknown` | Guarda o runtime recebido pelo carregador do DSH antes de qualquer renderizacao. |
| `getRuntime` | 47-58 | `none` | Devolve o runtime ja inicializado; chamadas antes da fabrica sao erro de programacao. |

### `searchable.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeSearchText` | 81-86 | `value: string` | Função auxiliar `normalizeSearchText`. |
| `filterOptions` | 89-93 | `options: readonly T[], query: string` | Filtra opcoes ignorando acento e caixa. |
| `SearchableSelect` | 97-170 | `{ label, value, options, onChange, placeholder, searchLabel, emptyMessage, clearLabel, disabled = false, portal = false, }: SearchableSelectProps` | Função auxiliar `SearchableSelect`. |
| `close` | 119-122 | `none` | Função auxiliar `close`. |
| `SearchableMultiSelect` | 174-285 | `{ label, values, options, onChange, summary, placeholder, searchLabel, emptyMessage, clearLabel, disabled = false, }: SearchableMultiSelectProps` | Função auxiliar `SearchableMultiSelect`. |
| `close` | 194-197 | `none` | Função auxiliar `close`. |
| `onPointerDown` | 200-204 | `event: PointerEvent` | Função auxiliar `onPointerDown`. |
| `onKeyDown` | 205-207 | `event: KeyboardEvent` | Função auxiliar `onKeyDown`. |
| `toggle` | 216-221 | `optionValue: OptionValue` | Função auxiliar `toggle`. |

### `styles.ts`

Sem funções nomeadas.

### `types.ts`

Sem funções nomeadas.
