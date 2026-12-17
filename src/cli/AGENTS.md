# src/cli

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `commands.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `reportInvalid` | 37-40 | `error: unknown, fallback: string` | Mensagem de erro de validacao do comando, com o mesmo codigo de saida 2. |
| `commandRestore` | 42-72 | `ctx: CliCommandContext` | Função auxiliar `commandRestore`. |
| `commandAdd` | 74-119 | `ctx: CliCommandContext` | Função auxiliar `commandAdd`. |
| `commandResult` | 121-141 | `ctx: CliCommandContext` | Função auxiliar `commandResult`. |
| `commandRename` | 143-161 | `ctx: CliCommandContext` | Função auxiliar `commandRename`. |
| `commandMerge` | 163-193 | `ctx: CliCommandContext` | Função auxiliar `commandMerge`. |
| `commandLevel` | 195-208 | `ctx: CliCommandContext` | Função auxiliar `commandLevel`. |
| `commandRespread` | 210-233 | `ctx: CliCommandContext` | Função auxiliar `commandRespread`. |
| `runCommand` | 242-314 | `ctx: CliCommandContext` | Executa o subcomando pedido e imprime a mesma saida JSON ou mensagem de erro |

### `parse.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `parseInvocation` | 14-17 | `argv: readonly string[]` | Le o comando e o restante dos argumentos na mesma posicao que o comando de |
| `createArgReader` | 32-44 | `rest: readonly string[]` | Cria os leitores de opcao usados pelos subcomandos. Um valor ausente ou so |
| `arg` | 33-36 | `name: string` | Função auxiliar `arg`. |
| `text` | 38-41 | `name: string, fallback: string` | Função auxiliar `text`. |

### `state.ts`

Sem funções nomeadas.
