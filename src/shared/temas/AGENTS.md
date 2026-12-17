# src/shared/temas

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `normalizacao.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asObject` | 76-79 | `value: unknown` | Função auxiliar `asObject`. |
| `oneLine` | 85-87 | `value: unknown` | Função auxiliar `oneLine`. |
| `themeKey` | 93-102 | `value: unknown` | Função auxiliar `themeKey`. |
| `legacyKeyOf` | 110-112 | `key: string` | Chave da versao anterior, que cortava no tamanho legado. Serve para ler lapides antigas. |
| `cleanTag` | 120-126 | `value: unknown` | Versão estrita, para o que entra agora. Recusa vazio e acima do limite de caracteres. |
| `normalizeTag` | 134-141 | `value: unknown` | Versão tolerante, para o que já está gravado: corta no limite em vez de recusar. |
| `defaultTag` | 150-155 | `materia: unknown, tema: unknown` | Tag padrão de um cartão que chegou sem tag. |
| `toLevel` | 161-165 | `value: unknown` | Função auxiliar `toLevel`. |
| `toCount` | 171-174 | `value: unknown` | Função auxiliar `toCount`. |
| `normalizeThemeRecord` | 180-191 | `raw: unknown` | Função auxiliar `normalizeThemeRecord`. |
| `compareThemeRecords` | 201-222 | `a: ThemeRecordInput, b: ThemeRecordInput` | Ordem total e determinística entre dois registros do mesmo tema. Usada na |
| `normalizeThemes` | 228-249 | `raw: unknown` | Função auxiliar `normalizeThemes`. |
| `applyThemeResult` | 262-291 | `themes: unknown, input: ThemeResultInput = {}` | Aplica um lote de acertos e erros ao tema da tag. O nível sobe e desce um a |
| `seedThemes` | 301-336 | `cards: unknown, progress: unknown` | Primeiro retrato de um arquivo antigo, sem mapa de temas. A soma do |
| `mergeThemes` | 343-355 | `local: unknown, remote: unknown` | Função auxiliar `mergeThemes`. |

### `operacoes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `withTagOverrides` | 41-53 | `cards: unknown, tags: unknown` | Aplica as trocas de tag por cima dos cartões, sem mudar o original. |
| `normalizeTagOverrides` | 59-72 | `raw: unknown` | Função auxiliar `normalizeTagOverrides`. |
| `mergeTagOverrides` | 79-99 | `local: unknown, remote: unknown` | Função auxiliar `mergeTagOverrides`. |
| `normalizeThemeDeleted` | 105-120 | `raw: unknown` | Função auxiliar `normalizeThemeDeleted`. |
| `mergeThemeDeleted` | 127-131 | `local: unknown, remote: unknown` | Função auxiliar `mergeThemeDeleted`. |
| `applyThemeTombstones` | 140-156 | `themes: unknown, deleted: unknown` | Tira do mapa os temas com lápide igual ou mais nova que o registro. |
| `renameTheme` | 171-223 | `themes: unknown, themeDeleted: unknown, tags: unknown, cards: unknown, key: string, label: unknown, at: unknown` | Troca o nome de um tema: move o placar, marca a chave antiga e troca a tag |
| `mergeThemeInto` | 240-305 | `themes: unknown, themeDeleted: unknown, tags: unknown, cards: unknown, fromKey: unknown, intoKey: unknown, at: unknown` | Junta dois temas num so. O placar do destino soma acertos, erros e motivos; |
