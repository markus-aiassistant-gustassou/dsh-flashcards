# scripts

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `agents-index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `cell` | 26-28 | `value: string` | Função auxiliar `cell`. |
| `countLines` | 30-33 | `text: string` | Função auxiliar `countLines`. |
| `collectFiles` | 35-46 | `directory: string, files: string[]` | Função auxiliar `collectFiles`. |
| `descriptionOf` | 48-64 | `node: ts.Node, sourceFile: ts.SourceFile, name: string` | Função auxiliar `descriptionOf`. |
| `parametersOf` | 66-69 | `node: ts.FunctionLikeDeclaration, sourceFile: ts.SourceFile` | Função auxiliar `parametersOf`. |
| `addRow` | 71-81 | `rows: FunctionRow[], name: string, node: ts.Node, functionNode: ts.FunctionLikeDeclaration, sourceFile: ts.SourceFile` | Função auxiliar `addRow`. |
| `visit` | 83-109 | `node: ts.Node, sourceFile: ts.SourceFile, rows: FunctionRow[], classNames: string[]` | Função auxiliar `visit`. |
| `renderFile` | 111-129 | `relative: string, sourceFile: ts.SourceFile` | Função auxiliar `renderFile`. |
| `buildPlan` | 131-149 | `folder: string, files: string[]` | Função auxiliar `buildPlan`. |

### `build.ts`

Sem funções nomeadas.

### `check-structure.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `collectTypeScriptFiles` | 17-30 | `directory: string` | Função auxiliar `collectTypeScriptFiles`. |
| `findAnyNodes` | 32-38 | `node: ts.Node, sourceFile: ts.SourceFile, problems: Problem[], file: string` | Função auxiliar `findAnyNodes`. |
| `checkFile` | 40-52 | `file: string, problems: Problem[]` | Função auxiliar `checkFile`. |
| `checkClientBundle` | 54-67 | `problems: Problem[]` | Função auxiliar `checkClientBundle`. |
