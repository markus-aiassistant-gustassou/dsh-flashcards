# Correção do painel Revisão de erros: plano de implementação

> **Para quem executa:** plano feito para ser executado inline nesta sessão. Passos com caixa (`- [ ]`) para acompanhamento.

**Objetivo:** corrigir os defeitos encontrados no estudo e fechar os dois buracos que mais atrapalham o uso diário: perder o histórico e não conseguir incluir erros novos.

**Arquitetura:** o painel continua inteiro no `client.js`, porque o DSH entrega a metade de cliente como JavaScript puro, sem imports de módulo. A lógica de agenda virou funções puras dentro do mesmo arquivo, expostas para teste por uma propriedade não enumerável `__test`, que o DSH ignora. O estado sobe para a versão 2 com migração automática do formato antigo.

**Stack:** JavaScript puro, React via `require('react')`, `node --test` para a lógica, `localStorage` para persistência.

**Especificação:** este documento, mais o estudo da sessão e o `DESIGN.md` do plugin.

## Restrições globais

- A metade de cliente não pode importar módulos relativos. Tudo que ela usa vive no próprio `client.js`.
- Português do Brasil em toda a interface. Sem travessão e sem hífen solto.
- Nenhuma dependência nova. Só o que já existe no DSH.
- O arquivo antigo de progresso (`revisor-de-erros:v1`) não pode ser apagado nem sobrescrito.
- A escada de intervalos passa a ser 1, 3, 7, 15, 30 dias, como o README já prometia.

## Foco de revisão

1. Arquivo de importação inválido ou de outra origem. Deve recusar com mensagem, sem apagar o progresso atual.
2. Registro antigo sem os campos de acerto e erro. Deve virar números, nunca `NaN`.
3. Cartão atrasado há semanas. Deve aparecer uma vez, sem multiplicar nem travar a fila.
4. Data virando meia-noite com o painel aberto. A lista deve se recalcular ao responder, sem estado preso.
5. Lista grande de cartões. A tela não pode virar uma parede; as próximas revisões ficam recolhidas.

---

### Tarefa 1: Lógica pura e testes

**Arquivos:**
- Criar: `test/client-logic.test.mjs`
- Modificar: `client.js`

**Interfaces:**
- Produz: `__test = { INTERVALS, addDays, normalizeRecord, isDue, dueCards, upcomingList, nextRecord, migrateState, buildBackup, parseBackup }`

- [ ] Passo 1: escrever o teste, carregando `client.js` num contexto de `node:vm` com `window.__ModuleLoader__` falso, e cobrindo: registro vazio, registro corrompido, cartão vencido, ordem estável, escada de 1 a 30 dias, erro voltando para 1 dia, migração do formato antigo, exportação e importação ida e volta, e recusa de arquivo inválido.
- [ ] Passo 2: rodar `node --test test/*.test.mjs` e confirmar que falha por falta de `__test`.
- [ ] Passo 3: implementar as funções puras em `client.js`.
- [ ] Passo 4: rodar de novo e confirmar que passa.

### Tarefa 2: Estado versão 2, migração e desfazer

**Arquivos:**
- Modificar: `client.js`

**Interfaces:**
- Consome: `migrateState`, `normalizeRecord`
- Produz: estado `{ version: 2, progress, cards, last }` e `answer(ok)`, `snooze()`, `undo()`

- [ ] Passo 1: carregar `v2`; se não existir, migrar de `v1` sem apagar o antigo.
- [ ] Passo 2: gravar `last` a cada resposta e implementar desfazer de um nível.
- [ ] Passo 3: adicionar adiar para amanhã, sem mexer em acertos e erros.

### Tarefa 3: Exportar, importar e cartões próprios

**Arquivos:**
- Modificar: `client.js`

**Interfaces:**
- Consome: `buildBackup`, `parseBackup`
- Produz: download `revisor-progresso-AAAA-MM-DD.json`, importação com confirmação, e lista `state.cards` somada aos 11 cartões de base.

- [ ] Passo 1: botão de exportar que baixa um JSON com versão, data, cartões e progresso.
- [ ] Passo 2: botão de importar que lê o arquivo, valida e pede confirmação antes de substituir.
- [ ] Passo 3: formulário para acrescentar um erro próprio, com remoção disponível.

### Tarefa 4: Tela, acessibilidade e documentação

**Arquivos:**
- Modificar: `client.js`, `README.md`, `DESIGN.md`, `package.json`

- [ ] Passo 1: mostrar total de cartões, acertos e erros, e a próxima data.
- [ ] Passo 2: manter as próximas revisões sempre acessíveis, recolhidas.
- [ ] Passo 3: `type="button"`, região com `aria-live`, textos de botão sem ambiguidade.
- [ ] Passo 4: atualizar README e DESIGN para dizer a verdade sobre onde o progresso mora, e subir a versão para 0.1.1.
- [ ] Passo 5: rodar os testes, checar sintaxe, commitar sem enviar ao GitHub.
