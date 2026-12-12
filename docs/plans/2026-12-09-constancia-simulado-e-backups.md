# Constância, filtros do simulado e backups: plano de implementação

> **Para quem executa:** plano feito para ser executado inline nesta sessão. Passos com caixa (`- [ ]`) para acompanhamento.

**Data:** 2026-12-09
**Versão entregue:** 0.12.0

**Objetivo:** encurtar o caminho de três tarefas do dia a dia, dar um jeito de treinar sem mexer na agenda, mostrar regularidade de estudo e proteger o histórico contra uma atualização que quebre o formato do arquivo.

**Arquitetura:** o estado sobe para a versão 3 com um campo aditivo `daily`, mapa de data para ids de cartão revisados. O painel continua com a lógica duplicada em `client.js`, e a paridade entre as duas metades é cobrada por teste, como nas versões anteriores. A loja do host ganha um módulo de backup e passa a migrar na leitura, com cópia do arquivo antigo antes da troca de formato.

**Stack:** JavaScript puro, React via `require('react')`, `node --test`, `localStorage` como espelho do disco.

## Decisões

- O bloco "Tudo em dia por hoje" ganha **Adiantar 1 revisão** e **Abrir mini-simulado**, sem tirar o botão do rodapé.
- Adiantar muda só `nextDue` e `at`. Acertos, erros, sequência, motivos e `answeredOn` ficam intactos. O `at` é atualizado porque a fusão ordena por ele.
- Antes de adiantar, o painel relê e funde o estado do disco, para não sobrescrever uma resposta dada em outro aparelho.
- O mini-simulado filtra por área, matéria e foco (todos, só atenção, só empacados). Escolher matéria zera a área; escolher área só mantém a matéria se ela pertencer à área.
- O treino livre não grava nada: a resposta fica no resumo da bateria, que se perde ao fechar o painel.
- O mapa de constância é `data -> [ids]`. Conjunto, não contador, para a união entre aparelhos não duplicar dia. É aditivo: desfazer não apaga a marca, e remover cartão não abre buraco.
- A sequência termina hoje; se hoje estiver zerado, termina ontem.
- A faixa mostra 30 dias por padrão e 60 no alternador, que vale só para a sessão.
- O filtro de travados passa a dizer **Empacados**. O id interno continua `empacotados`.
- O modo "salvo no navegador" ganha um aviso destacado com `role="alert"`, porque sem disco não há backup automático.
- A migração roda na primeira leitura, não só na primeira gravação.
- O backup diário é o primeiro do dia e fica em `backups/diario-AAAA-MM-DD.json`, com 7 cópias. A pré-migração fica em `backups/pre-migracao-<carimbo>.json`, com 3.
- Falha de backup nunca impede a gravação do estado.

## Modelo de dados

```
{
  version: 3,
  progress: { q3: { stage, hits, misses, nextDue, at, streak, causas, ultimaCausa, answeredOn } },
  cards, deleted, themes, tags, themeDeleted, edits, ocultos,
  daily: { '2026-12-09': ['q3', 'q27'], '2026-12-08': ['q40'] },
  last
}
```

- `normalizeDaily`: só chave `AAAA-MM-DD`, ids únicos e ordenados, 90 dias e 200 ids por dia.
- `comRevisao`: chamada só por `answerState`.
- `mergeDaily`: união por data, idempotente e simétrica.
- Migração v2: o `answeredOn` de cada registro vira a primeira marca, com união idempotente.
- `constancia(daily, today, { janela })` devolve série, total, sequência, `ativaHoje` e `semHistorico`.
- `adiantarRecord(prev, today, at)` devolve o registro com o vencimento de hoje, sem tocar no resto.

## Tarefas executadas

### Tarefa 1: mapa diário e funções puras

**Arquivos:** criar `lib/daily.js`; modificar `lib/merge.js`, `lib/logic.js`, `client.js`.

- [x] Escrever `lib/daily.js` com `normalizeDaily`, `mergeDaily`, `comRevisao`, `dailyFromProgress` e as constantes de retenção.
- [x] Subir `STATE_VERSION` para 3, incluir `daily` em `emptyState`, `normalizeState`, `mergeStates` e `contentKey` nas duas metades.
- [x] Criar `adiantarRecord`, `constancia`, `AREAS`, `areaDaMateria` e `materiasDaArea`.
- [x] Estender `montarSimulado` com `materia`, `area`, `status` e `themes`, usando `isLeech` e o nível do tema em vez de duplicar a regra.
- [x] Exportar tudo no `__test` do painel.

### Tarefa 2: backups e migração na leitura

**Arquivos:** criar `lib/backup.js`; modificar `lib/store.js`, `index.js`, `scripts/state.mjs`.

- [x] `saveDaily` grava o primeiro retrato do dia e poda em 7.
- [x] `savePreMigration` grava o texto exato do arquivo antigo e poda em 3.
- [x] A loja recebe `timeZone` e um relógio injetável e grava o backup diário depois do estado.
- [x] A leitura marca para reescrever quando a versão é menor que 3, com fallback em memória se o disco recusar.
- [x] Falha de backup vira aviso no log, nunca erro de gravação.

### Tarefa 3: tela

**Arquivos:** `client.js`.

- [x] Botões no bloco do dia, com releitura do disco antes do adiantamento e liberação de vaga quando o teto está cheio.
- [x] Rótulo `Empacados`.
- [x] Aviso de modo local.
- [x] Chips de área, matéria e foco, mais o toggle de treino livre, com o resumo e o cabeçalho contando os filtros.
- [x] Faixa de constância com alternador 30/60, `role="img"`, `outline` no dia de hoje e explicação quando não há histórico.

### Tarefa 4: testes

**Arquivos:** criar `test/constancia.test.mjs`, `test/backup.test.mjs`; atualizar `store`, `client-logic`, `parity`, `render`, `route` e `cli`.

- [x] Cobrir normalização, união, migração, sequência, janelas, áreas, filtros e treino livre.
- [x] Cobrir retrato diário, rotação, pré-migração, pasta nova, leitura que migra e falha que não trava.
- [x] Conciliar com o corpus de fusão e com a tela renderizada.

### Tarefa 5: documentação e versão

- [x] README com as seções novas e as limitações revistas.
- [x] DESIGN com a decisão de cada ponto.
- [x] `package.json` e `VERSION` em 0.12.0.

## Verificação

- `npm test`: **356 testes, 356 passando, 0 falhando.**
- `node --check` em `client.js`, `index.js`, `lib/*.js` e `scripts/state.mjs`: todos ok.
- Bundle `@local/dsh-flashcards` desligado e ligado pelo gerenciador de plugins. Na primeira leitura, o arquivo real migrou sozinho: `state.json` com `version: 3` e `daily` preenchido com os 11 cartões de 2026-12-09.
- Disco: `backups/diario-2026-12-10.json` e `backups/pre-migracao-2026-12-10T03-03-35-284Z.json`. A cópia de pré-migração é byte a byte igual ao arquivo anterior (7.001 bytes), conferida com `cmp`.
- Painel aberto com o token da sessão em navegador headless: rodapé `v0.12.0`, `salvo no disco`, faixa `Constância · 11 revisões em 30 dias` com `aria-label` "Últimos 30 dias: 11 revisões, sequência de 1 dia.", filtro `Empacados` presente e `Empacotados` ausente, caixa do simulado com Área, Matéria, Foco e Treino livre. O aviso de modo local não aparece, como esperado com o disco respondendo.
- Capturas: `docs/verificacao-0.12.0-painel.png`, `docs/verificacao-0.12.0-temas.png` e `docs/verificacao-0.12.0-simulado.png`.
- O bloco "Tudo em dia por hoje" com os dois botões não aparece no estado real (há 9 cartões vencidos hoje), então essa parte fica coberta pelo teste de renderização, que monta o estado sem pendências.
- Push no GitHub com hash local igual ao remoto.

## O que fica

- Salvar a bateria do simulado para continuar depois de recarregar.
- Persistir o extra do teto do dia.
- Lembrar os filtros do simulado entre sessões.
- Sequência maior que os 90 dias guardados.
