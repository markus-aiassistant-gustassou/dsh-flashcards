# Revisão de código do dsh-flashcards: parecer de 9 de dezembro de 2026

> Revisão feita sobre a versão 0.11.3, sem alterar o código. O único arquivo novo é este parecer. A linha de base, os experimentos e as limitações estão registrados abaixo para que qualquer pessoa possa repetir a conta.

## 1. Resumo para você

Revisei as duas metades do plugin, a de host e a de painel, a loja em disco, a rota HTTP, o comando de linha, os testes e a documentação. Rodei 323 testes, experimentos de gravação simultânea, tentativas de acesso indevido à rota e uma comparação automática entre as funções duplicadas nas duas metades. Nada foi alterado.

O plugin está em bom estado para o uso que tem. A gravação em disco resistiu a concorrência de vários processos, a recuperação de arquivo quebrado funciona, a rota recusa origem de outro site e tentativa de sair da pasta, e as duas metades do código hoje calculam exatamente a mesma coisa.

O achado mais importante é de comportamento, não de estrutura: o botão **Desfazer última resposta** não sobrevive à sincronização. Ele desfaz na tela, o painel envia o estado desfeito, o servidor funde com a resposta que já tinha gravado e devolve a resposta de volta. Na prática, o cartão reaparece respondido poucos instantes depois. O teste que existe cobre só o desfazer local, não a ida e volta com o disco.

Depois dele, os dois pontos que mais custam manutenção são o tamanho do painel (1.604 linhas em um único componente, com 35 estados) e a lógica que existe duas vezes, uma em `lib/` e outra em `client.js`. Nenhum dos dois é defeito hoje. São o lugar onde a próxima mudança vai doer mais.

O restante é ajuste: uma frase do README promete um diagnóstico que o código não entrega, o limite de 512 KB do envio pode falhar em silêncio num cenário extremo, o comando de linha aceita uma variação que o chat recusaria e o prompt do agente repete as descrições das ferramentas.

## 2. O que eu revisei e como

### 2.1 Linha de base

| Item | Valor |
| --- | --- |
| Versão | `0.11.3` |
| Node | v24.23.0 |
| Testes | 323 passando, 0 falhando, 2,85 s |
| Arquivos de teste | 16 |
| Arquivos de código | 20 (index.js, client.js, 17 em lib, 1 em scripts) |
| Linhas de código | cerca de 7.724 |
| Linhas de teste | cerca de 4.874 |
| `node --check` | 20 de 20 arquivos ok |
| Lint, tipagem, CI, `engines` | nenhum |

### 2.2 Experimentos

1. **Gravação simultânea no mesmo processo:** 40 mutações concorrentes em lojas diferentes no mesmo diretório, 40 cartões gravados, nenhuma perda.
2. **Gravação simultânea entre processos:** 6 processos, 30 gravações cada, 180 cartões, nenhuma perda, 2,5 s no total.
3. **Arquivo quebrado:** o principal virou lixo, a leitura recuperou o backup, o arquivo quebrado foi para quarentena e o backup continuou no lugar.
4. **Trava presa:** trava de 60 s foi quebrada em 7 ms; trava recente bloqueou o segundo escritor em 2 s com a mensagem esperada.
5. **Rota HTTP:** 22 chamadas de teste, cobrindo origem cruzada, caminho com `..`, upload inválido, corpo grande, método errado e rota desconhecida.
6. **Crescimento do estado:** cenários sintéticos de 50 a 200 cartões, com textos no limite, lápides e edições.
7. **Comparação entre as metades:** 3.485 comparações automáticas entre `lib/` e `client.js` (agendamento, temas, edições, arquivamento e fusão), com zero divergências.
8. **Desfazer:** simulação da resposta, do desfazer e da fusão com o disco, usando as mesmas funções do plugin.
9. **Aplicação real:** inspeção passiva do app em execução, sem abrir o painel, para confirmar que a entrada Flashcards é registrada. O arquivo de estado não foi tocado (mtime 19:28, anterior à verificação).

### 2.3 O que não foi verificado

- Não abri o painel no navegador, para não arriscar gravar no seu progresso real. A verificação visual ficou limitada à presença da entrada Flashcards na árvore de acessibilidade do app.
- Não testei dois aparelhos de verdade, nem celular físico, nem Safari. A fusão entre aparelhos foi testada por simulação.
- Não medi tempo de renderização com muitos cartões. A observação sobre re-renderização é estrutural, não medida.
- Não testei teclado nem leitor de tela.
- Não rodei lint nem medição de cobertura, porque nenhum dos dois está instalado. A cobertura foi levantada pelos testes existentes e pela leitura.

## 3. Retrato do plugin

### 3.1 Números

| Arquivo | Linhas | Papel |
| --- | --- | --- |
| `client.js` | 3.935 | Painel, regras puras duplicadas, sincronização, LaTeX, imagens |
| `lib/logic.js` | 845 | Agenda, fila, temas, diagnóstico, mini-simulado |
| `lib/themes.js` | 510 | Chave de tema, placar, renomear, mesclar |
| `lib/merge.js` | 338 | Fusão, normalização, chave de conteúdo |
| `lib/route.js` | 307 | Rota HTTP |
| `lib/overrides.js` | 234 | Edição e arquivamento por camada |
| `index.js` | 304 | Ferramentas do agente, prompt, ciclo de vida |
| `scripts/state.mjs` | 244 | Comando de linha |

O componente `RevisaoPanel` ocupa 1.604 linhas dentro de `client.js` (linhas 2210 a 3813), com 35 `useState`, 12 `useEffect`, 11 `useMemo` e 8 `useRef`. Todo o painel, da fila do dia ao formulário, passa por esse único componente.

### 3.2 Fronteiras

```
agente no chat
   |  ferramentas registrar_dificuldade e registrar_resultado
   v
index.js  --->  lib/store.js  --->  ~/.dsh/storages/dsh-flashcards/state.json
   |                                 (state.bak.json, images/, travas)
   |  rota /dsh-flashcards
   v
client.js (painel no navegador)  <--- HTTP --->  lib/route.js
   |
   v
localStorage (cópia do navegador, para abrir sem o host)
```

O comando de linha entra pela mesma loja de `lib/store.js`. Painel, agente e comando de linha não têm estado paralelo.

### 3.3 A restrição do arquivo único

A metade de cliente é entregue como um único artefato de navegador, registrado por `window.__ModuleLoader__.load`. A documentação do DSH confirma que o artefato registra uma fábrica e que importações de módulo relativo não fazem parte desse formato. Por isso a duplicação de lógica não é descuido: é consequência da arquitetura. O parecer trata a duplicação como custo, não como erro.

## 4. O que está sólido, com prova

- **Persistência.** Gravação atômica com arquivo temporário, `fsync`, trava de arquivo e fila em memória. Passou nos testes de 40 escritas no mesmo processo e 180 escritas entre 6 processos. O backup só é sobrescrito por um arquivo que ainda pode ser lido.
- **Recuperação.** Arquivo quebrado vai para quarentena, o backup é promovido e a gravação é refeita. Quarentena mantém no máximo 3 arquivos por pasta.
- **Rota.** Origem cruzada devolve 403, `Origin` diferente do `Host` devolve 403, caminho com `..` no vendor e na imagem devolve 404, corpo acima do limite devolve 413, método errado devolve 405 com `Allow`. O upload de imagem confere o tipo pelos primeiros bytes e nomeia pelo SHA-256.
- **Fusão.** Para 300 estados aleatórios, a fusão do host e a do painel chegaram à mesma chave de conteúdo e à mesma estrutura. Os testes de paridade cobrem fusão, agenda, fila, semente de temas, renomear e mesclar.
- **Agenda.** As datas de borda conferem: 28 de fevereiro em ano comum e bissexto, 31 de dezembro, 30 de abril mais 45 dias. O sorteio é determinístico e a reescrita de vencimentos é idempotente.
- **Segurança de conteúdo.** O único ponto de HTML cru é a saída do KaTeX, que escapa o texto. Não há `innerHTML` com texto de cartão. KaTeX 0.19.1 embarcado, com licença no lugar.
- **Compatibilidade de arquivo.** Um arquivo de versão 3 é lido como versão 2 sem perder cartões, e a gravação volta para a versão 2.
- **Testes.** 323 testes em 16 arquivos, cobrindo agenda, fusão, rota, imagens, temas, CLI, ferramentas do agente e a árvore renderizada. Nenhuma falha.
- **Documentação.** README e DESIGN são detalhados, a versão do painel bate com a do pacote e os testes de consistência protegem as tags e as dicas.

## 5. Achados

### 5.1 Resumo

| ID | Severidade | Área | Achado em uma linha |
| --- | --- | --- | --- |
| A1 | Alto | Comportamento | Desfazer não sobrevive à sincronização com o disco |
| A2 | Médio | Documentação e diagnóstico | README promete diagnóstico com resultados relatados, mas a conta não os inclui |
| A3 | Médio | Sincronização | Estado acima de 512 KB falha sem mensagem e entra em nova tentativa a cada 10 s |
| A4 | Médio | Estrutura | Lógica duplicada em 67 nomes, com proteção de teste parcial |
| A5 | Médio | Estrutura | Painel em um componente de 1.604 linhas e 35 estados |
| A6 | Baixo | CLI | `add --variacao` aceita pai inexistente e variação de variação |
| A7 | Baixo | Prompt | Prompt do agente repete as descrições das ferramentas |
| A8 | Baixo | Temas | Chave de tema corta em 64 caracteres e pode juntar temas distintos |
| A9 | Baixo | Cliente | `mergeStates` do painel confia em entrada normalizada |
| A10 | Baixo | Persistência local | Falha do `localStorage` não avisa o usuário |
| A11 | Baixo | Configuração | Host não vê mudança de modo feita pela CLI até religar |
| A12 | Baixo | Empacotamento | Falta `engines` e o `vendor` fica fora de `files` |

### 5.2 A1, desfazer não sobrevive à sincronização

**Evidência.** `client.js:2721` monta o desfazer restaurando o retrato anterior do cartão e do tema, com o carimbo `at` antigo. `client.js:2471` envia o estado e, na resposta, `client.js:2484` funde o que voltou do disco com o estado local. A fusão escolhe, cartão por cartão, o registro com `at` mais novo (`lib/merge.js:200`). Como a resposta já gravada tem `at` maior que o registro restaurado, ela vence.

**Simulação feita.** Cartão no degrau 1, resposta certa no dia 9, vencimento em 15, carimbo `12:00`. O desfazer local volta para o degrau 1, vencimento em 10, carimbo `10:00`. Depois da fusão com o disco, volta para o degrau 2, vencimento em 15, carimbo `12:00`. Resultado final: `o desfazer sobreviveu? false`.

**Efeito.** O botão **Desfazer última resposta** aparece, funciona por um instante e o cartão volta respondido. O usuário não recebe explicação. O teste `client-logic.test.mjs:499` cobre só o retrato local, por isso o caso não é pego.

**Recomendação.** Carimbar o desfazer com o horário atual, no cartão e no tema, para ele vencer a fusão como qualquer outra operação nova. O registro restaurado continua com o degrau, os contadores e o vencimento anteriores, mas ganha `at` de agora. Acrescentar um teste de ida e volta que responda, desfaça, funda com o disco e confirme que o degrau anterior permanece.

**Esforço.** Rápido. Risco baixo, mas exige migração de expectativa em dois testes de desfazer.

### 5.3 A2, o diagnóstico não inclui os resultados relatados

**Evidência.** O README afirma que a conta por matéria inclui revisões, simulado e resultados relatados ao agente (`README.md:188`). O comentário em `lib/logic.js:634` repete a promessa. Mas `registrar_resultado` só altera o placar do tema (`lib/results.js:44` a `52`) e nunca toca nos contadores dos cartões. O diagnóstico por matéria é calculado a partir dos cartões (`lib/logic.js:640`).

**Prova.** Registrei um resultado de 0 acertos e 3 erros no tema "Matemática - porcentagem". O tema foi criado com 3 erros, o progresso ficou vazio e o diagnóstico por matéria continuou com 0 acertos e 0 erros em Matemática.

**Efeito.** Um tema alimentado só por relato aparece na dashboard com o selo "sem cartão" e com nível, mas não move as barras por matéria, nem os totais de acerto e erro do cabeçalho. Quem confia na frase do README vê um número menor do que o real.

**Recomendação.** Decidir qual é a verdade. A opção barata é corrigir o README e o comentário. A opção completa é calcular o diagnóstico a partir dos temas, que já somam revisão e relato, mapeando tag para matéria pelos cartões ou pelo primeiro trecho da tag. A segunda exige cuidado para não contar duas vezes, porque o tema já soma as revisões dos cartões.

**Esforço.** Rápido para a correção de texto. Médio para a conta nova, com teste de dupla contagem.

### 5.4 A3, estado grande falha em silêncio

**Evidência.** A rota aceita até 512 KB no `POST /state` (`lib/route.js:12`, `lib/route.js:127` a `141`). O painel trata qualquer falha do envio com a etiqueta "salvo no navegador" (`client.js:2496`) e a leitura de dez em dez segundos volta a enviar quando o conteúdo do disco difere do local (`client.js:2629`). Não há mensagem dizendo que o corpo passou do limite.

**Prova de escala.** O estado real tem 7 KB. Simulações: 50 cartões com um ano de progresso, 57 KB; 200 cartões com progresso, 195 KB; 200 cartões com pergunta e resposta no limite de edição, 1.233 KB; 100 edições no limite, 593 KB. O limite é alcançável, mas exige uso extremo.

**Efeito.** Num cenário de muitas questões longas, o painel acredita que está salvando, o disco não recebe nada e a única cópia fica no navegador. Como a nova tentativa se repete a cada 10 s, o problema se esconde.

**Recomendação.** Mostrar a mensagem do 413 na tela, distinguir "salvo no navegador" de "não consegui gravar no disco", e limitar o tamanho por cartão ou por envio. Alternativa: subir o limite com uma justificativa medida.

**Esforço.** Rápido para a mensagem, médio para a política de tamanho.

### 5.5 A4, lógica duplicada

**Evidência.** 67 nomes de função e constante existem nas duas metades, entre eles `mergeStates`, `normalizeThemes`, `applyThemeResult`, `nextRecord`, `queueForToday` e `normalizeEdits`. O painel expõe 97 nomes em `__test` (`client.js:3830`) e o host exporta 113.

**Prova.** A comparação automática rodada nesta revisão cobriu 3.485 casos (agendamento, temas, edições, arquivamento e fusão) e não encontrou divergência. A proteção que existe no repositório cobre fusão, agenda, fila e semente de temas, mas não cobre todos os caminhos: chave de tema com tag longa, limites de edição, normalização de imagem e a reescrita de vencimentos ficam de fora do corpus.

**Efeito.** Hoje não há defeito. O risco é a próxima mudança entrar em uma metade e não na outra, com os dois lados passando nos próprios testes.

**Recomendação.** Duas saídas. A mais barata é transformar a comparação automática desta revisão em teste de propriedades no repositório, cobrindo os caminhos que o corpus atual não vê. A mais definitiva é gerar a parte pura do cliente a partir de `lib/` num passo de build, com marcadores no arquivo. A segunda elimina a duplicação, mas cria um passo a mais no fluxo de publicação.

**Esforço.** Médio para os testes diferenciais, estrutural para a geração.

### 5.6 A5, painel monolítico

**Evidência.** `RevisaoPanel` tem 1.604 linhas, 35 `useState`, 12 `useEffect`, 11 `useMemo` e 57 variáveis locais. Cada tecla digitada na busca recalcula a lista de temas, o diagnóstico, a fila e o resumo, porque tudo vive no mesmo componente. Com 11 cartões isso é imperceptível. Com 200, o custo aparece.

**Efeito.** Mudança pequena exige mexer em um arquivo grande, com risco de colisão entre partes sem relação. Testar exige montar o painel inteiro, como faz `render.test.mjs`.

**Recomendação.** Extrair componentes no mesmo arquivo, sem importar módulo: fila do dia, dashboard de temas, formulário, simulado, resultado e configurações. Passar estado e ações por props. Deixar no topo só o que é compartilhado (estado, sincronização, filtros). Fazer em etapas, com um componente por commit.

**Esforço.** Estrutural, mas incremental e reversível.

### 5.7 Achados menores

| ID | Achado | Evidência | Recomendação |
| --- | --- | --- | --- |
| A6 | `add --variacao` aceita pai inexistente, aceita variação de variação e não herda matéria, tema e tag | `scripts/state.mjs:87` a `123` contra `lib/submit.js:96` a `125`; teste feito com o comando real | Reutilizar a mesma resolução de variação do chat, ou passar `origem` e `prefixo` para `submitDifficulty` |
| A7 | Prompt do agente repete as descrições das ferramentas | `index.js:24` a `31` contra `index.js:52` e `120`; 1.733 caracteres de prompt e 2.223 de descrições | Deixar no prompt só a política entre ferramentas e as regras de tag |
| A8 | Duas tags distintas que compartilham os primeiros 64 caracteres normalizados viram o mesmo tema | `lib/themes.js:16` e `35` a `44`; teste com duas tags de 74 e 76 caracteres devolveu a mesma chave | Acrescentar um sufixo curto de hash quando houver corte, ou elevar o limite com migração |
| A9 | `mergeStates` do painel não normaliza as entradas, ao contrário do host | `client.js:1937` contra `lib/merge.js:272`; hoje todos os chamadores passam por `migrateState` | Normalizar na entrada ou documentar a pré-condição |
| A10 | Falha do `localStorage` é engolida | `client.js:1799` a `1804` | Mostrar aviso quando a cópia local não puder ser gravada |
| A11 | Host mantém o modo em memória e não vê mudança feita pela CLI | `lib/settings.js:30` a `57` e `89` a `93`; `scripts/state.mjs:77` a `85` | Reler o arquivo no `when` das ferramentas ou ao responder `GET /settings` |
| A12 | Falta `engines`; `import.meta.dirname` exige Node 20.11 ou mais novo; `vendor` fica fora de `files` | `package.json:3` e `package.json:16` a `25`; `index.js:211` | Declarar `engines.node` e incluir `vendor` em `files` |

### 5.8 Menores ainda, sem prioridade

- **Foco visível.** O painel não define estilo de foco e depende do padrão do navegador e do host. A semântica é boa: botões nativos, rótulos em volta dos campos, `aria-live` nos avisos, `aria-pressed` nos filtros e `role="progressbar"` no relógio. Falta verificar teclado de verdade.
- **Testes de tela frágeis.** 93 `assert.match` e 82 textos literais em `test/render.test.mjs`. Cada ajuste de redação quebra teste. O caminho é manter poucas frases de ouro e checar estrutura e rótulos acessíveis no resto.
- **Trava entre processos.** O README diz que os testes cobrem a trava entre processos (`README.md:344`), mas o teste existente usa duas lojas no mesmo processo (`test/store.test.mjs:191`). O comportamento entre processos foi provado nesta revisão com 6 processos, mas não está no repositório.
- **Lápides e mapas sem poda.** `deleted` e `themeDeleted` crescem para sempre; `edits`, `tags` e `ocultos` não são limpos quando o cartão é apagado (`lib/merge.js:279` apaga só o progresso). O custo por entrada é pequeno (cerca de 40 a 200 bytes) e o estado real é 7 KB. Não é urgente.
- **`__test` exposto.** 97 funções ficam penduradas no objeto do plugin, não enumeráveis. O custo é de contrato implícito, não de memória.
- **Teto de revisões.** A rota aceita 1 a 50, a interface oferece 4 a 20 e o README fala de 4 a 20. Um valor fora da lista, vindo da CLI, funciona mas não deixa nenhum botão marcado no painel.
- **Resultado sem motivo.** `registrar_resultado` não aceita motivo de erro, então os erros relatados não entram na distribuição de lacuna, conta e leitura. É coerente com a ferramenta atual, mas a dashboard soma motivos e pode parecer incompleta.

## 6. Hipóteses: o que se confirmou e o que caiu

| Hipótese | Veredito | Evidência |
| --- | --- | --- |
| H1. A duplicação custa manutenção e a paridade cobre só parte | Confirmada em parte | 67 nomes duplicados; 3.485 comparações sem divergência; corpus de teste cobre fusão e agenda, não todos os caminhos |
| H2. O painel concentra estado e renderização | Confirmada | 1.604 linhas, 35 estados, 12 efeitos |
| H3. Lápides crescem sem limite e inflam o estado | Confirmada, impacto baixo | Cerca de 40 bytes por lápide; estado real de 7 KB |
| H4. O teto de 512 KB pode ser atingido | Confirmada só em cenário extremo | 200 cartões no limite de texto dão 1,23 MB; uso real tem 7 KB |
| H5. O prompt duplica as descrições e gasta tokens | Confirmada | 1.733 caracteres de prompt e 2.223 de descrições |
| H6. O modo de confiança da rota é frouxo sem cabeçalhos | Confirmada, impacto baixo | `trusted()` aceita sem `Host`; o guard real do DSH cobre o caso normal |
| H7. Testes de render quebram a cada ajuste de texto | Confirmada | 93 asserções de texto, 82 literais |
| H8. Falta lint, tipagem, CI e `engines` | Confirmada | Nenhum arquivo de configuração; `engines` ausente |
| H9. Erros engolidos escondem falha do usuário | Parcial | Dois casos relevantes (413 e `localStorage`); a maioria dos `catch` é justificada |
| H10. Acessibilidade limitada | Descartada em parte | Semântica e rótulos bons; falta foco visível e teste de teclado |
| H11. `locale` incompleto é dívida | Confirmada como decisão | Só o `meta` está traduzido; a interface é pt-BR fixa e funciona |
| H12. `__test` exposto é aceitável | Confirmada | 97 nomes, não enumeráveis, sem custo prático |

## 7. Cobertura e limitações

**Revisado com leitura e teste:** `index.js`, os 17 arquivos de `lib/`, `client.js`, `scripts/state.mjs`, os 16 arquivos de teste, `package.json`, `cordis.patch.yml`, README e DESIGN.

**Revisado só por leitura:** a integração com os serviços de conversa e de espaço de trabalho do DSH (`appCtx.get('sessions')` e `appCtx.get('uiWorkspace')`), que depende de serviços internos do host. O painel trata a ausência com mensagem, mas o caminho de sucesso não foi exercitado.

**Não verificado:** renderização real do painel, teclado, leitor de tela, dois aparelhos simultâneos, celular físico, Safari, tempo de renderização com muitos cartões e cobertura de linha.

**Limite desta revisão:** ela olha o código e o comportamento simulado. Ela não substitui um uso real prolongado, nem mede quantas vezes o desfazer é usado.

## 8. Backlog recomendado

### Agora, rápido e de retorno claro

1. **A1.** Carimbar o desfazer com o horário atual e acrescentar o teste de ida e volta.
2. **A2.** Corrigir o README e o comentário, ou decidir a conta nova do diagnóstico.
3. **A3.** Mostrar a mensagem do 413 e separar "salvo no navegador" de "não consegui gravar".
4. **A6.** Fazer a CLI usar a mesma regra de variação do chat.
5. **A7.** Enxugar o prompt para a política que as descrições não cobrem.
6. **A8.** Dar um sufixo estável à chave de tema quando ela for cortada.
7. **A12.** Declarar `engines` e incluir `vendor` em `files`.

### Depois, médio

1. **A5.** Extrair componentes do painel em etapas, começando por formulário e dashboard.
2. **A4.** Levar a comparação diferencial para o repositório, cobrindo os caminhos fora do corpus atual.
3. **A10 e A11.** Avisar quando a cópia local falhar e reler as preferências no host.
4. **Testes de tela.** Reduzir a dependência de texto literal.
5. **A9.** Normalizar a entrada de `mergeStates` no painel.

### Estrutural, com plano próprio

1. Gerar a parte pura do cliente a partir de `lib/`, se a duplicação continuar crescendo.
2. Política de tamanho e poda do estado, se o uso passar de algumas centenas de cartões.
3. Diagnóstico por tema, se a decisão for incluir os resultados relatados.

### O que não vale mexer agora

- Reescrever em TypeScript. O ganho não paga o custo num plugin de uma pessoa.
- Trocar React ou o formato do módulo de cliente.
- Adicionar banco de dados ou ORM para um arquivo de 7 KB.
- "Limpar" todos os `catch` de uma vez. A maioria é justificada e a troca cega esconde erro.
- Otimizar renderização antes de extrair componentes. O problema é de estrutura, não de micro-otimização.
- Refatorar nomes e formatação sem mudança de comportamento. Isso só cria ruído no histórico.

## 9. Apêndice: saídas cruas

### 9.1 Testes

```
ℹ tests 323
ℹ suites 0
ℹ pass 323
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 2847.376386
```

### 9.2 Rota HTTP

| Chamada | Status | Resposta |
| --- | --- | --- |
| `GET /state` sem cabeçalhos | 200 | `{"state":null}` (modo de reserva, sem o guard do DSH) |
| `GET /state` com `Origin` de outro site | 403 | origem não confiável |
| `GET /state` com `sec-fetch-site: cross-site` | 403 | origem não confiável |
| `GET /vendor/katex/../../etc/passwd` | 404 | rota desconhecida |
| `GET /vendor/katex/%2e%2e%2f...` | 404 | arquivo não encontrado |
| `GET /image/` com `..` | 404 | imagem não encontrada |
| `POST /image` com base64 inválido | 400 | a imagem não está em base64 |
| `POST /image` com GIF | 400 | precisa ser PNG, JPEG ou WebP |
| `POST /image` com PNG válido | 200 | imagem gravada pelo SHA-256 |
| `POST /state` com 1.190 KB | 413 | corpo acima de 524.288 bytes |
| `POST /state` com lista no lugar do objeto | 400 | falta o objeto state |
| `POST /settings` com limite 0 | 400 | inteiro de 1 a 50 |
| `PUT /state` | 405 | use GET, POST |

### 9.3 Crescimento do estado

| Cenário | Tamanho |
| --- | --- |
| Estado vazio | 0,1 KB |
| 50 cartões com um ano de progresso | 56,7 KB |
| 200 cartões com progresso | 194,8 KB |
| 200 cartões com pergunta e resposta no limite | 1.233,0 KB |
| 200 cartões apagados | 187,2 KB |
| 200 temas | 28,1 KB |
| 100 edições no limite | 592,7 KB |
| Estado real de hoje | 7,0 KB |

### 9.4 Comparação entre as metades

```
comparações ok: 3485 | divergências: 0
por rótulo: {}
```

A primeira execução, feita sem migrar os estados antes de fundir, mostrou 278 diferenças de representação. Elas desapareceram quando o teste passou a imitar o uso real (`migrateState` antes de `mergeStates`). Ficou registrado que a pré-condição do cliente não é óbvia.

### 9.5 Desfazer

```
depois de responder: stage 2 | nextDue 2026-12-15 | at 2026-12-09T12:00:00.000Z
logo após desfazer: stage 1 | nextDue 2026-12-10 | at 2026-12-09T10:00:00.000Z
depois da sincronização: stage 2 | nextDue 2026-12-15 | at 2026-12-09T12:00:00.000Z
o desfazer sobreviveu? false
```

### 9.6 Colisão de chave de tema

```
t1 len 74 key: area-xxxx...-as
t2 len 76 key: area-xxxx...-as
mesma chave? true
```

### 9.7 CLI e variação

```
variação com pai inexistente: {"ok": true, ... "variacaoDe": "inexistente-123" ...}
variação do cartão: aceita, com tag própria em vez da tag do pai
```

### 9.8 Prompt e descrições

```
parágrafos do prompt: 5
caracteres do prompt: 1733
descrições de ferramentas: 17
soma das descrições: 2223
```

### 9.9 Aplicação real

A entrada **Flashcards** apareceu na árvore de acessibilidade do app em execução, na navegação de painéis globais. O painel não foi aberto. O arquivo de estado manteve o horário de modificação das 19:28, anterior à verificação.

---

Revisão feita sem alterar o código do plugin. As melhorias acima ficam como backlog para um plano separado.
