# Aplicação das correções: dsh-flashcards 0.13.0

> Relatório da execução do plano aprovado em 10/12/2026. Parte da versão 0.12.0 e termina na 0.13.0. Nenhuma correção ficou fora por falta de tempo; o que foi recusado está registrado com motivo.

## 1. Resumo

O parecer de 09/12 virou código. Os 12 achados foram corrigidos ou documentados, os pontos visíveis da 0.12.0 entraram, o backup ganhou caminho de volta e o painel foi dividido em funções de apresentação. A versão subiu para 0.13.0, os 383 testes estão verdes e a comparação entre as duas metades rodou 6.492 vezes sem divergência.

O estado real do estudante não foi tocado: o SHA-256 de `state.json` é o mesmo antes e depois de toda a verificação, e as cópias em `backups/` continuam com o mesmo conteúdo. O plugin foi desligado e religado pelo gerenciador para carregar a metade de host nova, e a página confirmou `v0.13.0`.

## 2. O que foi aplicado

| Achado | O que mudou | Prova | Registro |
| --- | --- | --- | --- |
| A1 | Desfazer carimba o cartão e o tema afetado com o horário atual; primeiro erro vira registro neutro; tema criado pela resposta volta zerado | Dois testes de ida e volta com fusão no disco | `verificado` |
| A2 | Diagnóstico por matéria passa a somar acertos e erros dos temas, que já incluem resultado relatado; cartões e pendências continuam vindo dos cartões | Teste com tema só de relato e teste de paridade | `verificado` |
| A3 | 413 vira aviso com `role="alert"`, explica o limite e para a nova tentativa automática até a próxima ação | Teste da classificação de erro e revisão do fluxo | `verificado` |
| A6 | `resolverVariacao` é compartilhado entre chat e CLI; CLI herda tag, recusa pai inexistente e variação de variação, e usa o prefixo `Variacao` | Dois testes de CLI com o comando real | `verificado` |
| A7 | Regra da tag virou constante usada nas duas ferramentas; prompt caiu de 1.733 para 807 caracteres | Teste de tamanho e de presença da regra | `verificado` |
| A8 | Chave de tema vai a 80 caracteres; lápide antiga de 64 continua valendo; tema gravado na chave velha migra pelo rótulo | Testes de colisão, migração e paridade | `verificado` |
| A9 | `mergeStates` do painel normaliza os dois lados; `contentKey` também normaliza | Teste com estado cru igual ao host e teste do invariante de fusão | `verificado` |
| A10 | `saveState` devolve sucesso ou falha; o painel ganha o rótulo "só nesta sessão" e aviso quando a cópia local falha | Teste com `localStorage` que lança e teste de renderização | `verificado` |
| A11 | Preferências relidas por `refreshSync` no prompt, nas ferramentas, no `/settings` e no `/health` | Teste de arquivo alterado por fora | `verificado` |
| A12 | `engines.node` declara `>=24.9.0` e `vendor` entra em `files` | Teste do pacote | `verificado` |
| A13 | Oito asserções longas de texto foram trocadas por trechos estáveis; o resto do comportamento segue coberto | Suíte de tela | `verificado` |
| A14 | A reserva da rota exige `Host` e mesma origem; sem `Host` devolve 403 | Três testes de rota | `verificado` |
| A15 | Teste com dois processos filhos, dez gravações cada, no mesmo diretório | Teste de 20 cartões e nenhuma trava sobrando | `verificado` |
| A16 | Estilo `:focus-visible` próprio e atributo `data-flashcards-panel` na raiz | Teste de árvore e verificação de foco no navegador | `verificado` |
| A17 | Cartão apagado some de `edits`, `tags` e `ocultos`; a marca de constância fica; cartão ressuscitado mantém as camadas | Teste de poda e ressurreição | `verificado` |
| B1 | Adiantar escolhe a próxima revisão que não foi respondida hoje; cartão respondido hoje é pulado | Função pura + teste | `verificado` |
| B2 | CLI passa o fuso das preferências para a loja, então o retrato diário usa o dia local certo | Teste da loja com fuso e relógio fixos | `verificado` |
| Restauração | `backups` lista as três famílias; `restaurar --de <nome>` valida nome, recusa caminho, cria `pre-restauracao-<carimbo>` e só então grava | Testes de listagem, ida e volta e recusas | `verificado` |
| A5 | Painel dividido em 11 funções de apresentação; `RevisaoPanel` caiu de 1.839 para 1.186 linhas | Testes de tela e verificação no navegador | `verificado` |
| 0.13.0 | Versão no pacote e no painel, README, DESIGN, capturas de verificação | Teste de paridade de versão | `verificado` |

### O que estava fora de escopo e entrou

- Refatorar o `client.js`: entrou como divisão do painel em funções de apresentação no mesmo escopo da fábrica. Não foram componentes React com `hooks`, porque o dublê de React dos testes percorre a árvore plana; adaptar o arnês ficou para depois, e isso está registrado.
- Restauração de backup: entrou como comando de linha, com cópia de segurança antes de gravar.
- Diagnóstico por matéria: passou a cumprir a promessa do README.
- README e DESIGN: reescritos nas seções afetadas.
- Testes de concorrência, foco e falha de armazenamento: entraram.
- Migração da chave de tema: entrou com compatibilidade de leitura.

## 3. O que foi recusado, com motivo

- **Gerar o núcleo puro do cliente a partir de `lib/`.** O artefato de cliente é um arquivo único, registrado no carregador do DSH, e metade das funções do painel tem adaptadores que não existem no host. Um gerador exigiria um passo de build novo e uma reescrita ampla. A paridade passou a ser cobrada por teste diferencial, que é o caminho recomendado no parecer.
- **Mexer em `vendor/katex`.** Biblioteca de terceiros, com licença própria.
- **Adicionar dependências.** O cliente é JavaScript puro no formato do DSH; uma biblioteca nova exigiria empacotamento sem necessidade.
- **Alterar o código do DSH.** O plugin usa só os serviços e slots documentados.
- **Mudar o formato do arquivo para a versão 4.** A chave de tema mudou de cálculo, não de esquema; a versão do estado continua 3.
- **Restaurar pelo painel.** O comando de linha cobre o caso; um botão na tela é melhoria de produto, não correção.

## 4. Provas

### 4.1 Suíte e sintaxe

```
ℹ tests 383
ℹ pass 383
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ duration_ms 4409.6243
```

`node --check` em `index.js`, `client.js`, `lib/*.js` e `scripts/*.mjs`: todos ok.

### 4.2 Comparação entre as metades

```
comparações: 6492 | divergências: 0
por rótulo: {"nextRecord":700,"adiantarRecord":350,"constancia":5,"normalizeDaily":5,"comRevisao":5,"mergeDaily":1,"dailyFromProgress":1,"areaDaMateria":11,"materiasDaArea":6,"montarSimulado":7,"diagnosticoCompleto":1,"mergeStates":1200,"contentKey":1200,"queueForToday":1000,"normalizeRecord":1000,"isDue":1000}
```

### 4.3 Painel no navegador

Depois de desligar e religar o bundle, a página carregou a versão nova e o painel abriu sem gravar nada:

```
Flashcards
Revisão de erros do vestibular
O painel abriu com a fila do dia, sem gravar nada
```

Foco por teclado no botão Exportar progresso:

```
{"outlineStyle":"solid","outlineWidth":"2px","outlineColor":"rgb(65, 118, 230)"}
```

Viewport de celular a 390 px:

```
{"inner":390,"scroll":390,"body":390}
```

Capturas em `docs/verificacao-0.13.0-painel.png` e `docs/verificacao-0.13.0-celular.png`.

### 4.4 Estado real intacto

```
antes:  a81499eeb8d534a1c56d69f98f0b45949bc3d682d81d72acdd3b4621b4b8541e
depois: a81499eeb8d534a1c56d69f98f0b45949bc3d682d81d72acdd3b4621b4b8541e
```

`backups/diario-2026-12-10.json` e `backups/pre-migracao-2026-12-10T03-03-35-284Z.json` continuam com os mesmos tamanhos (7.218 e 7.001 bytes).

### 4.5 Números da entrega

- 21 commits entre a versão 0.12.0 e a 0.13.0.
- 28 arquivos alterados, 2.102 linhas adicionadas e 1.069 removidas.
- `client.js`: 4.684 linhas. `RevisaoPanel`: 1.186.
- Componentes: DashboardTemas 262, Simulado 171, FilaDoDia 112, Constancia 49, Modo 37, Ferramentas 34, Cabecalho 32, BlocoResultado 29, AvisoLocal 22, Formulario 21, MeusCartoes 19.
- Testes: 18 arquivos, 383 casos.

## 5. O que fica

- Adaptar o dublê de React para aceitar componentes aninhados e transformar as funções de apresentação em componentes memoizáveis.
- Restaurar backup pelo painel.
- Persistir o extra do teto, os filtros do simulado e a bateria entre recargas.
- Geração automática do núcleo puro, se a duplicação voltar a crescer.
- Revisão independente de terceiros, se o projeto crescer.

## 6. Limitações e observações

- A extração do painel preserva a árvore plana chamando as funções diretamente. Isso mantém os testes e o comportamento, mas não cria limites de componente para o React. É uma etapa segura, não a versão final.
- O teste do fuso da CLI na loja é determinístico; o teste do comando de linha em si continua dependente da data do sistema e foi marcado como cobertura parcial.
- A verificação de dois aparelhos foi por simulação de estados, não com dois navegadores reais.
- A suíte de tela ainda usa frases de ouro; oito asserções longas foram encurtadas, mas o caminho ideal é checar papel e estrutura, não texto.
- O estado real foi lido, migrado e verificado, mas nenhuma resposta de cartão foi dada durante a revisão. O progresso existente é o mesmo de antes.
- O plugin foi desligado e religado uma vez para carregar a metade de host. A página confirmou a versão nova depois disso.
