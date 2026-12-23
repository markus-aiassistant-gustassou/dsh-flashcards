# dsh-flashcards

Plugin local do DSH para revisão espaçada das dificuldades do vestibular.

## Fonte e artefatos

- `src/shared/` contém as regras puras usadas pelo host e pelo painel.
- `src/host/` contém disco, configurações, rota HTTP e ferramentas do agente.
- `src/client/` contém o painel, os componentes, os hooks, as traduções e o runtime do DSH.
- `src/cli/` contém o comando de linha.
- `dist/index.js`, `dist/client.js` e `scripts/state.mjs` são gerados pelo build. Não edite esses arquivos à mão.
- `index.js` na raiz é só uma ponte para processos DSH que ainda têm o `package.json` antigo em cache; o caminho oficial do host é `dist/index.js`.
- `config.json` guarda valores ajustáveis validados por `src/shared/config.ts`. Segredos não entram nele.
- Cada pasta com código tem um `AGENTS.md` com o índice de funções. Gere os índices com `npm run agents`; não edite as tabelas à mão.

## Comandos

```text
npm install
npm run build
npm run typecheck
npm run agents
npm test
npm run check
```

`npm test` gera os artefatos e roda a suíte. `npm run check` também confere tipos, limites de 400 linhas por arquivo escrito à mão, ausência de `any` explícito e índices atualizados.

## Regras do projeto

- Preserve as rotas, os nomes e parâmetros das ferramentas, o formato do estado na versão 4 e os textos visíveis.
- O painel segue os padrões do DSH: componentes nativos, abas segmentadas para categorias, seletores pesquisáveis, interruptores nativos e os quatro idiomas (`en`, `pt`, `es`, `zh`).
- Entradas externas começam como `unknown` e são validadas. Não use `any`, `@ts-ignore` ou `@ts-nocheck`.
- Cada arquivo escrito à mão tem no máximo 400 linhas, com alvo de 200 a 350. Divida por responsabilidade em vez de comprimir linhas.
- Testes usam pastas temporárias e nunca o estado real do estudante.
- Depois de alterar `src/client`, rode o build e recarregue a página. Depois de alterar `src/host`, `src/shared` ou `src/cli`, rode o build e desligue e ligue o plugin no DSH.

## Lições de operação

Regras movidas do AGENTS.md global em 23 de dezembro de 2026.

- Para verificar o painel sem alterar o progresso real, não abra nem clique no painel. Use inspeção passiva e confirme que o mtime de `~/.dsh/storages/dsh-flashcards/state.json` não mudou. (LRN-20261209-012)
- Ao mudar o texto de pergunta ou resposta de um cartão de base, edite `src/client/lib/cards.ts` (`RAW_CARDS`) e os testes que repetem o literal. Rode o build e avise que a atualização exige recarregar a página. (LRN-20261210-006)
- Ao rodar build, teste ou git do plugin, defina o workdir para a raiz deste repositório. Se o build falhar, interrompa antes de validar ao vivo e confirme que `dist/` foi regenerado. (LRN-20261217-006)
- Em teste Node direto, defina `globalThis.__PACKAGE_VERSION__` antes de importar dinamicamente módulos do client que alcancem `constants.ts`, ou teste pelo bundle. Não importe o módulo de forma estática antes disso. (LRN-20261218-004)
- Em botão de seleção com estilo inline no React, declare `borderWidth`, `borderStyle`, `borderColor` e `boxShadow` de forma explícita nos dois estados. Nunca combine o shorthand `border` na base com `borderColor` apenas no estado ativo. (LRN-20261213-004)

## Índices por pasta

- [src/shared/AGENTS.md](src/shared/AGENTS.md)
- [src/shared/temas/AGENTS.md](src/shared/temas/AGENTS.md)
- [src/host/AGENTS.md](src/host/AGENTS.md)
- [src/client/AGENTS.md](src/client/AGENTS.md)
- [src/client/components/AGENTS.md](src/client/components/AGENTS.md)
- [src/client/components/settings/AGENTS.md](src/client/components/settings/AGENTS.md)
- [src/client/hooks/AGENTS.md](src/client/hooks/AGENTS.md)
- [src/client/lib/AGENTS.md](src/client/lib/AGENTS.md)
- [src/cli/AGENTS.md](src/cli/AGENTS.md)
- [test/AGENTS.md](test/AGENTS.md)
- [test/fixtures/AGENTS.md](test/fixtures/AGENTS.md)
- [test/helpers/AGENTS.md](test/helpers/AGENTS.md)
- [scripts/AGENTS.md](scripts/AGENTS.md)
