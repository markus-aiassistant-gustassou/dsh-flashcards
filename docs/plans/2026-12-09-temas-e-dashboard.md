# Tags por questão e dashboard de temas: plano de implementação

**Data:** 2026-12-09
**Versão entregue:** 0.5.0

**Objetivo:** dar a cada questão uma tag de tema de estudo, escrita pelo agente, e mostrar no painel uma dashboard por tema com placar de 0 a 5. O nível sobe 1 a cada acerto e desce 1 a cada erro, inclusive de 5 para 4. Questões resolvidas fora dos flashcards também contam, quando relatadas ao agente.

**Arquitetura:** o estado continua na versão 2, com campos aditivos. A tag entra no cartão, e o mapa `themes` guarda nível, acertos e erros por chave canônica. As duas metades (host e painel) repetem a mesma lógica de tema, e a paridade é cobrada por teste. A dashboard vive dentro da aba Flashcards, como seção recolhível.

**Stack:** JavaScript puro, React via `require('react')`, `node --test`.

## Decisões

- Nível sobe no acerto e desce no erro, de 0 a 5. O 5 não é trava, só o topo; o 0 é o piso.
- O nível é gravado, não recalculado de acertos menos erros, porque depois do teto a diferença não sabe quanto sobrou acima dele.
- A dashboard fica na aba Flashcards, não em aba nova.
- Uma tag por questão, texto livre com agrupamento normalizado. O agente define o nome.
- Responder cartão muda o tema; adiar não muda; desfazer devolve o nível anterior.
- As tags das 11 questões de base ficam no código. Correção manual de nível pelo comando `nivel`.

## Modelo de dados

```
{ version: 2, progress, cards, deleted, themes, last }
```

Cartão: `{ id, numero, materia, tema, tag, pergunta, resposta, dica, tipo, referencia, origem, at }`.

Tema:

```
themes['quimica-organica-ligacoes-covalentes'] = {
  label: 'Química orgânica - ligações covalentes',
  level: 3,      // 0 a 5
  hits: 7,
  misses: 2,
  at: '2026-12-09T20:00:00.000Z'
}
```

O desfazer passa a guardar `{ cardId, previous, themes }`.

## Regras

- `themeKey` tira acento, passa a minúsculas, troca o que não é letra ou número por hífen e corta em 64.
- `cleanTag` recusa vazio, quebra de linha e acima de 80. `normalizeTag` corta em 80 e arruma o que já está gravado. Travessão longo e curto viram hífen.
- `applyThemeResult` soma acertos e erros, aplica `clamp(0, 5, nível + acertos - erros)` e conta os dois lados mesmo quando o nível trava.
- `mergeThemes` une as chaves e escolhe o registro mais novo por `(at, level, hits, misses, label)`.
- Arquivo antigo, sem `themes`, é semeado com rótulo do primeiro cartão, contadores somados e `level = clamp(0, 5, hits - misses)`.
- `cardKey` e `contentKey` carregam tag e temas, senão o painel não grava quando só o tema muda.

## Ferramentas

- `registrar_dificuldade` ganhou `tag` obrigatória no padrão `Área - assunto específico`.
- `registrar_resultado` recebe `tag`, `acertos` e `erros` (0 a 20 cada, pelo menos um maior que zero) e atualiza o tema sem criar cartão.
- O prompt lista até 20 temas já registrados, atualizado ao prender a conversa e depois de cada gravação.
- A rota `POST /state` avisa o host para atualizar esse retrato, sem derrubar a gravação se o aviso falhar.

## Tarefas executadas

1. Núcleo de temas no host (`lib/themes.js`), com ranking em `lib/logic.js`.
2. Estado, cartões e envio no host (`merge.js`, `card.js`, `submit.js`), com tag e temas na fusão.
3. Ferramentas do agente e retrato dos temas (`index.js`, `route.js`).
4. Comando de linha (`add --tag`, `resultado`, `temas`, `nivel`).
5. Lógica pura no painel, paridade entre as metades e tags das 11 questões de base.
6. Tela: etiqueta no cartão, campo de tag no formulário e seção Temas.
7. Documentação, versão 0.5.0 e este plano.
8. Verificação e envio ao GitHub.

## Casos de borda cobertos por teste

- Dado antigo sem tag nem tema.
- Tag vazia, longa, com acento, caixa ou espaços.
- Erro que derruba 5 para 4, 4 para 3 e 1 para 0; acerto no 5; erro no 0.
- Desfazer depois de uma resposta e depois de adiar.
- Dois aparelhos mexendo no mesmo tema.
- Tema sem cartão, cartão removido e backup antigo.
- Chaves `__proto__`, `constructor` e `prototype`.

## Critérios de aceitação

- Toda questão mostra a tag na revisão do dia e nas dificuldades extras.
- A seção Temas ordena do mais fraco para o mais forte, com barra de 5, acertos, erros, cartões e pendentes.
- O nível desce a cada erro, inclusive a partir de 5.
- A dashboard nasce com os 11 temas semeados do progresso existente.
- `npm test` verde, com paridade cobrindo `tag` e `themes`.
- Alteração no GitHub, com hashes local e remoto iguais.

## Atualização 0.6.0 (2026-12-09): editar o nome do tema

- A dashboard ganhou o botão **editar nome** em cada tema, com campo de até 80 caracteres e recusa de nome repetido.
- A troca move o placar para a chave nova e preserva nível, acertos e erros.
- As questões do tema passam a mostrar a tag nova por meio de um mapa `tags` por cartão, porque as tags de base vivem no código.
- O nome antigo recebe uma lápide em `themeDeleted`, aplicada na fusão para um aparelho atrasado não recriar o tema velho.
- O comando `renomear --tag ... --novo ...` faz a mesma troca sem abrir o painel.
- O estado continua na versão 2, com campos aditivos.
