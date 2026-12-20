# Revisor de erros: projeto do primeiro plugin

Data: 2026-12-08

## Para que serve

Um painel no DSH que mostra, todo dia de estudo, quais erros do caderno você deve revisar naquele dia. Você escreve a resposta à mão, confere, e marca se acertou ou errou. O painel decide quando cada erro volta, usando repetição espaçada: quem você acerta some por mais dias, quem você erra volta logo.

## Por que fazer

Você quer um plugin útil de verdade e, ao mesmo tempo, aprender como um plugin se monta. Este projeto atende os dois. Ele ataca o seu ponto fraco declarado, que é esquecer fórmula e conteúdo, e é simples o bastante para servir de degrau de aprendizado.

## O que ele faz (objetivos)

- Mostra uma aba lateral no DSH com os erros do dia.
- Cada erro vira um cartão: tema, espaço para escrever à mão, botão "mostrar resposta".
- Depois de revelar a resposta, você marca "acertei" ou "errei".
- A agenda segue repetição espaçada: o intervalo cresce conforme os acertos.
- Uma lista abaixo do cartão mostra as próximas revisões.

## O que ele não faz (não objetivos)

- Não corrige redação.
- Não gera a planilha nem o cronograma.
- Não conecta em site externo nem faz login.

## O que faria o projeto fracassar mesmo funcionando (anti objetivos)

- Ser difícil de abrir: se você não usar no dia a dia, não serve.
- Virar uma parede de código que te desanima a aprender.

## Como vai ser construído

Um plugin do DSH tem duas metades.

A metade de dentro, chamada host, guarda os cartões e a agenda, e salva no disco para sobreviver a reinícios. A metade de fora, chamada cliente, desenha o painel na tela com os botões.

O painel mostra um cartão por vez, com a lista de próximas revisões abaixo.

## O que você já decidiu

- Painel visual, não no chat.
- Uma aba lateral, junto de Arquivos e Terminal.
- Ritmo de aprendizado: eu construo tudo, e explico como funciona depois de pronto, sem passo a passo de código no meio.
- Ao final, o plugin vai para o GitHub.

## Decisões que eu tomei (você pode mudar)

- Nome do plugin: revisor-de-erros.
- Agenda inicial: começa com os 11 cartões de exemplo da prova 2026, que são Q3, Q27, Q28, Q30, Q35, Q38, Q40, Q43, Q49, Q52 e Q55.
- Intervalos: quem acerta passa para 1, 3, 7, 15 e 30 dias. Quem erra volta para 1 dia.
- A resposta de cada cartão é um texto curto da resolução, do jeito que você usa no caderno de erros.

## O que ainda precisa ser confirmado na hora de construir

- O nome exato do lugar, chamado slot, onde a aba lateral encaixa. Vou confirmar no DSH instalado.
- Como guardar os cartões no disco de forma que sobrevivam a reinícios. Vou confirmar o serviço certo.

## O que fica para o construtor

- Desenhar o cartão com os botões e a lista de próximas revisões.
- Escrever a regra de repetição espaçada.
- Carregar os 11 cartões de exemplo na primeira execução.

## Atualização 0.1.1 (2026-12-09)

O plugin foi estudado de ponta a ponta e corrigido. O que mudou:

- A escada de intervalos passou a ser de fato 1, 3, 7, 15 e 30 dias. Na versão 0.1.0 o primeiro acerto pulava direto para 3 dias, e o degrau de 1 dia só existia no erro.
- A ordenação das próximas revisões ficou estável quando duas datas empatam.
- Registro antigo sem contador de acerto e erro não gera mais valor inválido.
- Entraram desfazer, adiar para amanhã, contagem de acertos e erros, formulário de erro próprio, exportar e importar.

### Onde este documento deixou de valer

A frase que dizia que a metade de dentro guarda os cartões e salva no disco não foi cumprida. A implementação sempre guardou no armazenamento do navegador, e a 0.1.1 mantém isso, com backup em arquivo como mitigação.

O host segue vazio de propósito. Criar armazenamento no host exige uma ponte entre as duas metades, e isso ficou para uma versão futura.

### O que fica para a próxima versão

- Guardar o progresso no host, em arquivo, para sobreviver à limpeza do navegador.
- Ferramentas para o agente ler o estado, sugerir cartões a partir de uma prova corrigida e montar um resumo semanal.
- Mais cartões de Matemática, matéria que hoje tem só um.

## Atualização 0.1.2 (2026-12-09)

O progresso saiu do navegador e passou a morar no disco. O que mudou:

- A metade de host deixou de ser vazia. Ela guarda um JSON em `~/.dsh/storages/revisor-de-erros/state.json`, mantém a versão anterior em `state.bak.json` e serve uma rota estreita em `/revisor-de-erros` para o painel ler e gravar.
- O painel sincroniza com o host ao abrir, mostra onde está salvando e mantém o navegador como cópia de segurança.
- Se o disco está vazio, o painel sobe o progresso local. Se o navegador tem progresso mais novo que o disco, ele vence, para uma queda do host não apagar revisão recente.
- O comando `scripts/state.mjs` consulta o resumo e inclui erros usando a mesma loja.

### Por que comando de linha e não ferramenta de modelo

O host precisaria importar `@deepseek-ai/dsh-tools` para registrar ferramentas. Neste perfil esse pacote não resolve a partir da pasta real do plugin (`ERR_MODULE_NOT_FOUND`), e criar um `node_modules` paralelo seria frágil. O comando de linha entrega a mesma capacidade ao agente sem dependência nova.

### O que fica

- Sincronizar o progresso entre computadores.
- Sugerir cartões automaticamente a partir de uma prova corrigida.
- Mais cartões de Matemática, que segue com um só.

## Atualização 0.1.3 (2026-12-09)

Agora o computador e o celular enxergam o mesmo progresso.

- Cada resposta e cada erro próprio ganham um carimbo de horário.
- A remoção de um erro próprio vira uma lápide com horário, para o cartão não voltar pelo outro aparelho.
- O painel busca o disco a cada dez segundos e também quando a aba volta ao foco.
- A fusão escolhe, cartão por cartão, o registro mais recente. Responder cartões diferentes nos dois aparelhos mantém os dois.
- A gravação só acontece quando o conteúdo muda. Sem isso, dois aparelhos abertos ficariam gravando um por causa do outro para sempre.

### Por que isso basta para computador e celular

Os dois aparelhos abrem o mesmo DSH, então o arquivo no disco é o ponto de encontro. Não foi preciso criar servidor nem conta.

### O que fica

- Sincronizar fora do mesmo DSH, com conta na nuvem.
- Editar cartão existente em vez de remover e criar de novo.
- Sugerir cartões a partir de uma prova corrigida.


## Atualização 0.2.1 (2026-12-09)

O plugin passou a se chamar **dsh-flashcards** e a receber dificuldades das conversas de estudo.

- O bundle, o pacote, a aba e a chave do navegador foram renomeados. O progresso antigo é copiado de `~/.dsh/storages/revisor-de-erros/state.json` na primeira abertura, sem apagar a pasta antiga.
- Entrou a opção **Enviar dificuldades dos chats**, ligada por padrão. Ela grava em `settings.json` e pode ser desligada no painel.
- Com a opção ligada, o host registra a ferramenta `registrar_dificuldade` apenas nas conversas cuja pasta de trabalho está dentro de `/caminho/da/pasta/de/estudos`.
- A ferramenta recebe matéria, tema, pergunta, resposta, tipo e uma referência opcional. O cartão entra na fila do dia marcado como "do chat" e aparece na lista de dificuldades extras.
- A escolha de escopo foi feita na criação de cada agente, olhando o `cwd` da sessão. O modo desligado esconde a ferramenta e recusa a chamada, mesmo que o modelo tente.
- O painel ganhou a chave de ligar e desligar, o aviso de dificuldade recebida e a origem de cada dificuldade extra.
- O comando de linha ganhou `mode` e continua aceitando `DSH_FLASHCARDS_DIR` ou `REVISOR_DE_ERROS_DIR`.

### Por que ferramenta e não só o comando de linha

O agente já podia rodar `scripts/state.mjs add`, mas precisava saber o caminho e o formato. A ferramenta registrada no contexto do agente aparece com nome, descrição e parâmetros no passo do modelo. É a forma mais direta de qualquer conversa contribuir sem instrução manual.

### O que fica

- Revisar o cartão antes de ele entrar na fila, se o envio automático começar a trazer cartão fraco.
- Editar uma dificuldade existente.
- Sincronizar fora do mesmo DSH.

## Atualização 0.3.0 (2026-12-09)

Correção dos defeitos encontrados na análise sistemática do código.

- A gravação passou a fundir com o disco no servidor, dentro da fila e da trava da loja. O painel não substitui mais o arquivo inteiro, então um cartão criado pela conversa ou por outro aparelho não é apagado.
- A função que acrescenta cartão passou a consultar a pasta antiga antes de gravar, o que corrige a migração quando o primeiro acesso é a ferramenta ou o comando de linha.
- A importação cria lápides para os cartões que não estão no arquivo e não reutiliza identificação de cartão de base.
- Identificação de cartão usa UUID, e a numeração parte do maior número existente em vez do tamanho da lista.
- Arquivo ilegível cai para o backup, guarda a cópia quebrada ao lado e nunca sobrescreve o backup com o arquivo quebrado.
- Versão futura do estado é preservada em vez de virar vazio.
- A rota usa a sessão do DSH (Host, Origin e cookie assinado) e recusa requisição sem cookie.
- Fuso horário único e configurável, para servidor e painel concordarem sobre o dia.
- Resoluções enviadas pela conversa mantêm as quebras de linha, e o painel as exibe.
- Falha passageira de gravação volta a sincronizar sozinha, sem recarregar a página.
- O escopo de conversas passa a ser fechado quando não há pasta configurada.
- Entraram testes de fusão, paridade entre as duas metades, recuperação de arquivo quebrado, trava entre processos, autenticação da rota, fuso e identificações.

## Correção 0.3.1 (2026-12-09)

O painel não rolava no celular: ao abrir o formulário de nova dificuldade, o conteúdo passava do limite inferior da tela e ficava inalcançável.

- A causa é a coluna do DSH: o contêiner do painel principal tem altura fixa e `overflow: hidden`. Quem precisa rolar é o componente do plugin, e a `div` do painel não tinha altura nem rolagem.
- O painel passou a ocupar a altura disponível com rolagem própria, incluindo folga para a área segura do aparelho.
- Ao abrir o formulário, ele é trazido para a área visível, porque no celular ele nasce abaixo da dobra.
- Medido no navegador em 390x380 (tela de celular com teclado aberto): antes não havia rolagem e o último botão ficava em 937px, fora da tela de 380px. Depois há 602px de rolagem e o botão chega a 335px, dentro da tela.

## Atualização 0.4.0 (2026-12-09)

Cada questão passou a ter uma dica curta, escrita para lembrar o caminho da resolução sem entregar o gabarito.

- As 11 questões de base ganharam dica escrita a partir do enunciado real da prova 2026. A seleção das questões veio do diagnóstico de erros usado no desenvolvimento, que não faz parte do repositório.
- O painel mostra o botão "Ver dica" antes da resposta. A dica continua visível depois de revelar a resposta, para comparar o raciocínio.
- `registrar_dificuldade` passou a aceitar uma dica opcional, de até 400 caracteres, e o prompt orienta o agente a sempre enviar uma.
- O formulário manual e o comando `add` ganharam o campo de dica.
- Cartões antigos, gravados sem dica, continuam iguais e apenas não mostram o botão.
- A dica entra na chave de fusão, então computador e celular convergem também quando dois cartões com a mesma data diferem só na dica.
- O formato do estado continua a versão 2: o campo novo é aditivo e não exige migração.

### Por que dica fixa e não gerada na hora

O painel não conversa com o modelo enquanto está aberto. Gerar a dica na hora exigiria um canal novo, dependência de rede a cada revisão e custo por cartão. A dica fixa funciona offline, custa zero por revisão e pode ser revisada por quem escreveu.

### O que fica

- Editar a dica de um cartão existente sem remover e criar de novo.
- Mais de uma dica por questão, para quem quiser uma escada de pistas.

## Atualização 0.5.0 (2026-12-09)

Cada questão passou a ter uma tag de tema de estudo, e o painel ganhou uma dashboard que mostra, por tema, o que está fraco.

- As 11 questões de base receberam tag no formato `Área - assunto específico`, como "Química orgânica - funções oxigenadas".
- `registrar_dificuldade` passou a exigir a tag, e o agente que define o nome. O prompt lista os temas já registrados para o modelo repetir o nome em vez de criar parecido.
- O formulário manual ganhou o campo de tag, preenchido a partir de matéria e tema quando fica em branco.
- Entrou a ferramenta `registrar_resultado`, para questões que não estão nos flashcards: ela recebe a tag e quantas foram certas e erradas, e atualiza o placar sem criar cartão.
- O estado ganhou o mapa `themes`, com nível de 0 a 5, acertos e erros por tag. O formato continua o 2, porque os campos são aditivos.
- A dashboard fica dentro da aba Flashcards, logo abaixo do cartão do dia: lista os temas do mais fraco para o mais forte, com barra de 5 células, acertos, erros, cartões e pendentes de hoje.
- Responder um cartão muda o nível do tema. Adiar não muda. Desfazer devolve o valor de antes.
- Arquivo antigo, sem o mapa, semeia os temas a partir das tags e do progresso na primeira abertura.
- A fusão entre aparelhos passou a incluir os temas, com o mesmo critério do progresso: vence o registro mais novo, e tema que só existe de um lado é mantido.
- O comando de linha ganhou `temas`, `resultado`, `nivel` e a tag no `add`.

### Por que o nível desce, e por que ele é gravado

Você pediu que o nível subisse no acerto e descesse no erro, inclusive de 5 para 4. Se o nível fosse recalculado como acertos menos erros, depois que um tema batesse no teto de 5 a conta perderia a informação de quanto havia sobrado acima do teto: um tema com 20 acertos e 1 erro continuaria dando 5, em vez de cair para 4. Guardar o nível faz cada erro custar um degrau de verdade.

### Por que a dashboard fica na aba, e não em uma aba nova

Você escolheu a seção dentro da aba Flashcards. Um lugar só, sem clique extra, e a revisão do dia continua no topo. Se a seção ficar apertada no celular, ela é recolhível e pode virar aba depois, porque a lógica do ranking já está separada da tela.

### Por que a tag é do agente

Você disse que o nome da tag deve ser definido pelo agente. O padrão `Área - assunto específico` e a lista de temas no prompt dão o vocabulário comum, e a chave canônica junta acento, caixa e espaço. Para corrigir um nome ou um nível errado, existe o comando `nivel` e, no futuro, a edição de tag pela tela.

### O que fica

- Editar a tag de um cartão existente pela tela.
- Histórico de cada resposta por tema, em vez de só o placar.
- Gráficos por matéria e evolução ao longo do tempo.
- Filtrar a fila do dia por tema.

## Atualização 0.6.0 (2026-12-09)

Agora dá para trocar o nome de um tema pela dashboard.

- Cada linha da seção Temas ganhou o botão **editar nome**, com campo de até 80 caracteres. O nome não pode repetir outro tema.
- A troca move o placar inteiro: nível, acertos e erros continuam os mesmos.
- Todas as questões daquele tema passam a mostrar a tag nova. Nas questões de base isso vale por uma etiqueta guardada no estado, porque a tag original vive no código.
- O nome antigo vira uma lápide no estado, para um aparelho atrasado não recriar o tema velho na fusão.
- O comando de linha ganhou `renomear`.
- O estado continua na versão 2, com os campos `tags` e `themeDeleted` aditivos.

### Por que trocar o nome do tema, e não a tag de cada questão

O nível e os contadores são do tema. Trocar a tag de uma questão isolada criaria um tema novo com nível 0 e deixaria o placar velho sem cartão, o que confunde justamente a leitura de dificuldade. Renomear o tema mantém o histórico coerente. Editar uma questão isolada fica para quando houver uma tela de edição de cartão.

### Por que a etiqueta por cartão

As 11 questões de base vivem num único módulo compartilhado, `src/shared/base-cards.ts`, usado pelo host e pelo painel. Sem a etiqueta por cartão, trocar o nome exigiria alterar arquivo e recarregar o plugin. O mapa `tags` guarda só a troca, por cartão, e a fusão escolhe a mais nova.

### O que fica

- Editar a tag de uma questão isolada.
- Histórico de cada resposta por tema.
- Gráficos por matéria.

## Atualização 0.7.0 (2026-12-09)

A agenda passou a diferenciar acerto de erro, o dia ganhou teto e o erro passou a ter motivo.

- A escada do acerto virou 3, 6, 12, 24 e 45 dias, com desvio de 0 a 4 dias conforme o degrau. Isso substitui a linha "quem acerta passa para 1, 3, 7, 15 e 30 dias" das decisões da primeira versão.
- O erro ganhou três motivos: `conceito` zera a etapa e volta em 1 dia, `conta` desce um degrau e volta em 2 dias, `leitura` desce dois e volta em 2 dias. Sem motivo, vale o comportamento antigo.
- Cada cartão guarda `streak` (erros seguidos), `causas`, `ultimaCausa` e `answeredOn`. Três erros seguidos marcam o cartão como empacotado.
- Cada tema soma os mesmos motivos, e a dashboard mostra a distribuição por tema e no total.
- O teto diário é 8, ajustável de 1 a 50 no painel. A fila do dia é ordenada por atraso, sequência de erros e fraqueza do tema, e o excedente continua vencido para os dias seguintes.
- `registrar_dificuldade` passou a aceitar `causa`.
- O painel ganhou os três botões de motivo, o aviso de cartão empacotado, a seção "Precisam de reescrita" e o seletor de revisões por dia.
- O comando de linha ganhou `respread`, que recalculou uma vez os vencimentos gravados.
- O estado continua na versão 2: todos os campos são aditivos e registros antigos são lidos com valores padrão.

### Por que o sorteio é fixo

Um sorteio com `Math.random` faria o computador e o celular chegarem a datas diferentes para a mesma resposta, e o desfazer poderia mudar a data de um cartão já respondido. O desvio vem de um hash do cartão, do degrau e do dia, então a mesma entrada dá sempre a mesma saída e os testes podem conferir a data exata.

### Por que o teto sai do próprio estado

Um contador separado de revisões do dia seria mais um campo para fundir entre aparelhos, e um desfazer teria de desfazê-lo também. Cada registro já guarda o dia da última resposta, então a conta sai do que existe: quantos cartões têm `answeredOn` igual a hoje. Dois aparelhos que respondem cartões diferentes no mesmo dia somam certo na fusão.

O `at` não serve para isso porque adiar também o atualiza, e adiar não é revisão.

### Por que o motivo muda o peso

Se todo erro custasse a etapa inteira, um deslize de conta apagaria semanas de acerto e ensinaria a lição errada. A lacuna teórica é a que pede voltar ao começo. Conta e leitura custam pouco na escada e voltam em 2 dias, o suficiente para você reparar no padrão de pressa sem perder o que já sabia.

### Por que reescrever os 11 cartões

A escada nova só valeria a partir da próxima resposta, e a fila de exemplo continuaria misturando cartões acertados e errados, que era justamente o problema relatado. A reescrita recalcula pela regra nova usando o carimbo da última resposta e a etapa gravada, sem antecipar nenhuma data. A marca de registro antigo é `answeredOn` vazio, então a operação é idempotente e não toca no que já foi respondido depois da 0.7.0.

### Por que três erros seguidos

Dois erros podem ser coincidência de um dia ruim. No terceiro, o padrão já aparece, e é o momento de olhar para o cartão em vez de repetir a mesma revisão. O aviso sugere dividir a pergunta ou revisar o conceito base, e o botão de cartão menor usa o formulário existente, porque editar o texto de um cartão de base ainda não é possível.

### O que fica

- Histórico de cada resposta, em vez de só os contadores.
- Teto separado para cartões novos.
- Editar o texto de um cartão existente.
- Gráficos por matéria e evolução ao longo do tempo.
- Motivo em lote no `registrar_resultado`.

## Atualização 0.8.0 (2026-12-09)

O painel passou a usar a conversa para atacar dois riscos: decorar o gabarito e não conseguir destravar uma dúvida.

- Cada cartão ganhou uma segunda camada de dica (`dica2`), mostrada no botão "Mais uma pista", entre a primeira dica e a resposta. As 11 questões de base ganharam a camada escrita à mão.
- Entrou a variação isomorfa: o bloco de resultado oferece "Gerar variação inédita", que abre uma conversa com o enunciado, a resolução e a instrução de manter o método e mudar números e contexto.
- A variação volta pela ferramenta `registrar_dificuldade` com `variacaoDe` igual ao id do original. Matéria, tema e tag vêm do original, para não abrir tema novo por grafia. Variação de variação é recusada.
- Variação sem resposta vai na frente dos outros cartões do mesmo atraso, e o resumo ganhou `variacoesPendentes`. Quando o teto do dia acabou, ela aparece em "Variações prontas" com "Revisar agora".
- Entrou o "Destravar no chat": abre uma conversa com a questão, a resolução esperada, o motivo marcado, o nível do tema e os últimos três erros, pedindo que o agente comece perguntando o que foi respondido.
- A ponte usa `ctx.sessions.create`, `ctx.sessions.retain`, `binding.session.prompt` e `ctx.uiWorkspace.openSession`, todos verificados no código instalado do DSH. A mensagem vai como mensagem da pessoa, não como rascunho.
- O painel registra a própria chave `main` com um componente que recebe o contexto do plugin, para os botões falarem com esses serviços sem depender de `inject` global.
- O estado continua na versão 2: `dica2` e `variacaoDe` são aditivos.

### Por que a mensagem vai enviada, e não como rascunho

Rascunho exigiria um segundo passo de envio que o painel não controla, e a pessoa poderia editar sem querer o texto que o painel montou. Enviada, a mensagem aparece no histórico como qualquer outra, deixa claro o que foi pedido e o agente responde na hora.

### Por que a tag vem do original

O modelo poderia escrever a tag de um jeito diferente e abrir um tema novo. A variação existe para validar o mesmo conceito, então ela herda matéria, tema e tag, e o nível do tema é o sinal de que o conceito subiu ou não.

### Por que o destravar pergunta o que foi respondido

A resposta escrita à mão não é guardada: o painel não tem editor de resposta. Em vez de inventar a resposta errada, o prompt manda o agente perguntar em uma frase, e só então explicar o ponto que faltou.

### Por que a segunda dica é fixa

Gerar pista na hora exigiria uma chamada de modelo por revisão, com custo e dependência de rede. A segunda camada fixa funciona offline, pode ser revisada por quem escreveu e mantém a escada de recuperação ativa previsível.

### O que fica

- Terceira camada de dica ou pista gerada na hora.
- Corrigir automaticamente a resposta dada no chat.
- Editar o texto de um cartão de base.
- Arquivar as sessões criadas pela ponte direto pelo painel.

## Atualização 0.9.0 (2026-12-09)

A dashboard passou a aguentar uma lista grande de temas e a permitir mexer nos cartões sem perder progresso.

- A seção Temas ganhou pílulas de status (Todos, Atenção, Vencendo hoje, Dominados, Empacotados), pílulas de matéria derivadas dos cartões e uma busca que casa com tema, matéria e texto da pergunta, sem acento e sem caixa.
- Entrou a mescla de temas: soma acertos, erros e motivos, usa a média ponderada para o nível, move a tag dos cartões da origem e grava lápide da chave antiga. Disponível no painel e no comando `state.mjs mesclar`.
- O botão "cartões (N)" abre o drill-down do tema, com a pergunta curta, a próxima revisão e os contadores de cada cartão.
- A edição de texto é uma camada `edits` por cartão, com carimbo próprio. Vale para cartão de base e próprio e não toca no progresso, na agenda nem nos contadores.
- Arquivar usa o mapa `ocultos`, com `{ at, oculto }`: arquivar tira o cartão da fila, restaurar devolve, e a fusão escolhe o estado mais novo pelo carimbo.
- O drill-down oferece editar, revisar agora e arquivar/restaurar, e mostra "Ver arquivados (N)".
- O estado continua na versão 2: `edits` e `ocultos` são mapas aditivos.

### Por que edição por camada, e não reescrever o cartão

As 11 questões de base vivem no código. Reescrever o cartão no estado exigiria duplicar o cartão e perder a identidade do progresso, ou reservar ids de base que hoje são proibidos. A camada `edits` guarda só o texto novo, por id, e é aplicada na hora de listar. O cartão original continua ali como referência, e a fusão entre aparelhos escolhe o texto mais novo pelo carimbo da edição.

### Por que média ponderada na mescla

Manter o maior nível inventaria domínio: um tema com nível 5 e duas respostas somado a outro com nível 0 e vinte erros não é um tema dominado. Somar níveis estouraria o teto. A média ponderada pelo número de respostas usa toda a evidência dos dois lados, e quando um lado não tem resposta ele simplesmente não pesa.

### Por que arquivar em vez de apagar

O cartão arquivado guarda o histórico e pode voltar com a agenda intacta. Apagar continua sendo a lixeira do cartão próprio. O booleano com carimbo resolve o caso de um aparelho arquivar e o outro restaurar: vence a ação mais nova, como já acontece com as tags e com os temas.

### Por que o filtro não vai para o estado

Filtro é uma forma de olhar, não um dado de estudo. Guardar no estado faria a fusão entre aparelhos brigar por causa de uma pílula. Ele vive na tela e volta ao neutro ao recarregar.

### O que fica

- Editar a tag de um cartão isolado.
- Desfazer a mescla de temas.
- Filtro salvo por sessão.
- LaTeX e imagens, que entram na 0.10.0.

## Atualização 0.10.0 (2026-12-09)

LaTeX e imagens chegaram aos cartões.

- O painel renderiza `$...$` e `$$...$$` nas perguntas, resoluções e dicas com o KaTeX 0.19.1 embarcado em `vendor/katex/` (JS, CSS e 20 fontes woff2, cerca de 600 KB).
- A rota `/dsh-flashcards/vendor/katex/<arquivo>` serve só o JS, o CSS e as fontes, com lista fechada, `nosniff` e cache imutável.
- O carregador injeta o CSS e o script uma vez; se falhar, a fórmula aparece com os delimitadores.
- A divisão da fórmula é uma função pura: `$$...$$` vira bloco, `$...$` vira linha, e a regra de fechamento do Markdown evita que "custa $5 e $10" vire fórmula.
- Cada cartão aceita uma imagem (`imagem: { id, mediaType, width, height, alt }`). O painel reduz para no máximo 1400 px e envia em base64 para `POST /dsh-flashcards/image`.
- O host confere os primeiros bytes (PNG, JPEG ou WebP), o limite de 3 MB e grava em `images/<sha256>.<ext>`. O GET serve pelo id com cache imutável.
- A edição também carrega a imagem, então trocar ou remover a figura de um cartão de base funciona sem tocar no código.
- O comando `state.mjs imagens` informa o uso e os órfãos.
- O estado continua na versão 2.

### Por que embarcar o KaTeX

A tabela de módulos estáticos do aplicativo só expõe React, Cordis, zod, slots, primitives e dockkit; não há KaTeX nem renderizador de markdown para plugins. Um CDN quebraria o uso offline e a privacidade. Embarcar o KaTeX custa cerca de 600 KB no repositório e funciona sem rede.

### Por que a imagem fica no disco, e não no estado

O estado é um JSON pequeno, trafega inteiro a cada gravação e tem limite de corpo na rota. Guardar base64 ali inflaria o arquivo e a sincronização entre aparelhos. O arquivo fica no disco do plugin, endereçado pelo sha256; o estado guarda só a referência, e a mesma figura usada em dois cartões ocupa um arquivo só.

### Por que a compressão acontece no navegador

A foto de um celular tem vários MB e passaria do limite. Reduzir para 1400 px antes de subir economiza rede, disco e tempo, e a qualidade continua suficiente para um diagrama ou uma estrutura molecular.

### Por que o tipo vem dos bytes

Confiar no nome ou no tipo declarado pelo navegador deixaria passar qualquer arquivo com extensão trocada. A assinatura PNG, JPEG ou WebP é conferida no host antes de gravar.

### O que fica

- Mais de uma imagem por cartão.
- Galeria e recorte.
- Imagens no backup JSON.
- Imagem enviada pelo agente no chat.
- Markdown completo além de LaTeX.

## Atualização 0.11.0 (2026-12-09)

Entraram o mini-simulado cronometrado e o diagnóstico por matéria.

- `diagnosticoPorMateria(cards, progress, today)` agrupa acertos e erros por matéria e ordena da pior taxa para a melhor. A conta usa os contadores dos cartões, então inclui revisão, simulado e resultado relatado.
- O bloco fica dentro da seção Temas, acima dos filtros, com barra por matéria e clique que aplica o filtro. A linha de resumo da seção mostra a pior matéria.
- `montarSimulado(cards, progress, { quantidade, semente })` usa só cartões com erro, agrupa por matéria, ordena as matérias da pior taxa para a melhor e tira um cartão de cada por rodada. O sorteio usa mulberry32 com semente.
- O simulado tem 5, 10 ou 15 questões e 2, 2,5 ou 3 minutos por item. `ticSimulado` é puro, então o estouro do tempo é testável sem esperar.
- A marcação usa o mesmo `answerState` da revisão; pular registra `ok: null` e não toca no progresso.
- `resumirSimulado` devolve totais, tempo, taxa por matéria e a lista de itens.
- O `summary` do host passou a trazer `porMateria`.
- Nenhum campo novo no estado: a bateria vive na memória da tela.

### Por que rodízio de matérias

Uma bateria em ordem de erro acumulado concentraria Matemática e depois Física, que é o contrário do que a prova pede. O rodízio força a troca de contexto a cada item, que é a habilidade treinada.

### Por que o relógio é por item

Um cronômetro único de 25 minutos não mostra onde o tempo foi embora. O tempo por item deixa o resumo apontar qual questão comeu o relógio, e o estouro revela a resposta em vez de travar a bateria.

### Por que o simulado grava no progresso

Se fosse um modo de treino separado, a agenda mentiria: o cartão continuaria vencendo mesmo depois de você ter respondido. Como a marcação usa o mesmo caminho da revisão, o cartão sai da fila e o tema move junto. Pular é a única ação que não grava, porque não houve resposta.

### Por que o diagnóstico não guarda histórico

O objetivo é ver o gargalo de agora. Acertos e erros dos cartões já existem e mudam com qualquer resposta; um histórico por data exigiria um log novo, com custo de estado e de fusão, e ficaria para quando houver gráficos.

### O que fica

- Simulado salvo para continuar depois de recarregar.
- Cronômetro global da prova e redação.
- Histórico de simulados e evolução por data.
- Correção automática da resposta escrita.

### Atualização 0.11.2 (2026-12-09)

O painel ocupava só 760 px e ficava encostado à esquerda no desktop, com uma área vazia grande à direita. Agora ele usa a largura da coluna até 1180 px e centraliza o que sobra.

- `maxWidth: 1180` com `width: '100%'` e margens laterais automáticas.
- No celular a coluna é menor que o limite, então a largura é 100% e as margens automáticas valem zero. Nenhuma media query foi necessária, e a rolagem própria do painel continua igual.
- O valor 1180 foi escolhido para as linhas não ficarem longas demais; acima disso o texto da pergunta cansa a vista, e a barra de temas já fica confortável.

### O que fica

- Layout em duas colunas no desktop, com o cartão de um lado e a dashboard do outro.
- Largura ajustável pelo usuário.

### Atualização 0.11.3 (2026-12-09)

O botão Mini-simulado parecia não fazer nada. A caixa de configuração abria acima da seção Temas, longe do botão; com a página rolada até a linha de ferramentas, ela nascia fora da vista.

- A caixa agora abre logo abaixo do botão, e um efeito rola até ela quando necessário.
- O botão vira "Fechar simulado" enquanto a caixa está aberta, para dar retorno imediato.
- Ao começar a bateria, o painel volta ao topo, porque o item aparece no lugar do cartão do dia, que fica no alto.

### Atualização 0.12.0 (2026-12-09)

A lista de temas passou de uma dezena para mais de cinquenta em pouco tempo, e o painel começou a cobrar rolagem para tarefas que cabem numa linha. Esta versão encurta o caminho de três delas, dá um jeito de treinar sem sujar a agenda, mostra regularidade de estudo e protege meses de histórico contra uma atualização quebrada.

#### Por que os botões ficam no bloco do dia

O Mini-simulado vivia no rodapé, depois da lista inteira de temas. Com a lista grande, abrir uma bateria custava uma rolagem longa e uma volta ao topo. Os dois botões no bloco "Tudo em dia por hoje" resolvem isso sem tirar o botão antigo do lugar.

#### Por que adiantar não é responder

Adiantar puxa a próxima revisão para hoje mudando só o vencimento. Acertos, erros, sequência, motivos e o dia da resposta ficam intactos, então o mapa de constância e o diagnóstico não veem uma revisão que não houve. O carimbo `at` muda porque é ele que vence a fusão contra a cópia do disco; sem isso, o adiantamento sumiria na primeira sincronização. Antes de aplicar, o painel relê o disco e funde, para não passar por cima de uma resposta dada em outro aparelho.

#### Por que o treino livre não grava

A resposta do simulado mudava agenda, sequência e nível do tema. Isso é o certo quando a bateria vale como revisão, e é atrito quando o objetivo é só treinar a troca de contexto. O toggle desliga a gravação inteira: a resposta fica no resumo da bateria, que se perde ao fechar. O modo é escolhido na caixa e fica guardado no objeto da bateria, então trocar o toggle no meio não muda o que já está correndo.

#### Por que o mapa de constância é um conjunto de ids por dia

Contar toques infla a métrica quando você empaca e responde o mesmo cartão várias vezes. Contar cartões distintos por dia é a mesma conta do teto e diz mais sobre regularidade. O formato é `data -> [ids]`, não um número: a fusão entre computador e celular une conjuntos, então o mesmo dia respondido nos dois lados não conta duas vezes. Um contador simples teria esse problema e exigiria uma regra de qual lado vence.

O mapa é aditivo de propósito. Desfazer uma resposta corrige agenda e placar, mas não apaga a marca do dia. Se o desfazer removesse o id e mandasse o estado sem ele, a fusão com o disco o traria de volta na resposta seguinte. A alternativa seria guardar lápides por `(data, cartão)`, custo grande para um ganho pequeno. Como o mapa também não depende dos cartões vivos, remover uma questão repetida não abre buracos na faixa.

#### Por que a migração roda na leitura

Se a migração só acontecesse na primeira gravação, atualizar o plugin e abrir o painel deixaria o arquivo na versão antiga até a primeira resposta. A leitura passou a marcar a loja para reescrever quando encontra versão anterior, e a reescrita faz o backup de pré-migração antes de trocar o formato. Sem arquivo no disco, não há cópia vazia. Se o disco estiver somente leitura, a leitura devolve o estado em memória em vez de estourar.

#### Por que o backup diário é o primeiro do dia

Um retrato por dia, gravado na primeira escrita, é barato e protege contra o dia inteiro. Guardar a última versão do dia exigiria reescrever o arquivo a cada resposta e perderia o começo do dia, que é justamente onde um erro de atualização costuma aparecer. Ficam os 7 mais recentes, e as cópias de migração ficam em 3.

#### Por que o rótulo muda e o id fica

O filtro dizia "Empacotados" e o resto da interface dizia "empacado". O rótulo virou "Empacados"; o id interno continua `empacotados`, com comentário no código. Trocar o id não muda comportamento e mexeria nos testes sem ganho.

#### Por que o modo navegador ganhou aviso

O uso principal é no servidor local, então não ter backup no navegador é aceitável. O perigo é fazer uma bateria no celular em modo local achando que está no disco. Um bloco âmbar no topo passa a dizer, sem rodeio, que nada está sendo gravado e que o progresso dali não chega ao outro aparelho.

### O que fica

- Salvar a bateria do simulado para continuar depois de recarregar.
- Persistir o extra do teto do dia, hoje só de sessão.
- Filtros do simulado lembrados entre sessões.
- Sequência mais longa que os 90 dias guardados no mapa.

## Atualização 0.13.0 (2026-12-10)

Esta versão é a aplicação do parecer de 09/12. O foco não é recurso novo de estudo, e sim fechar promessas que o código não cumpria e deixar o painel mais fácil de manter.

#### Por que o desfazer carimba de novo

O painel funde por carimbo. O desfazer restaurava o registro anterior com o carimbo antigo, então a resposta já gravada no disco vencia a fusão e o cartão voltava respondido. Agora o registro restaurado recebe o carimbo do momento, e só o tema afetado é carimbado. Quando não havia registro antes, entra um registro neutro com o carimbo novo, que vence a fusão sem inventar acerto ou erro. A marca de constância continua, porque a revisão aconteceu.

#### Por que o diagnóstico saiu dos cartões

O README prometia que o diagnóstico por matéria incluía os resultados relatados. O placar dos temas já soma revisão, simulado e relato; os cartões não. A conta de acertos e erros passou a sair dos temas, e cartões e pendências continuam saindo dos cartões. É a única forma de incluir o relato sem contar a mesma resposta duas vezes. Tema sem cartão usa o prefixo antes de " - " para achar a matéria; sem prefixo, cai em "Geral".

#### Por que o 413 para de tentar

O limite de 512 KB do envio é do servidor. Quando o corpo passava, o painel mostrava "salvo no navegador" e tentava de novo a cada dez segundos, escondendo o problema. Agora o 413 vira aviso com papel de alerta, e a nova tentativa automática para até a próxima ação do usuário. A mensagem diz o limite e pede exportação.

#### Por que a chave do tema passou a 80

A tag é limitada a 80 caracteres, mas a chave cortava em 64. Duas tags que só diferiam depois do caractere 64 viravam o mesmo tema. A chave passou a 80. Para aparelho atrasado não ressuscitar tema renomeado, a leitura de lápides considera também a chave antiga de 64, e o tema gravado com a chave velha migra pelo rótulo.

#### Por que a restauração tem cópia de segurança

Ter backup sem caminho de volta é meia proteção. O comando `restaurar` valida o nome contra a lista fechada, recusa caminho e JSON inválido, guarda o estado atual em `backups/pre-restauracao-<carimbo>.json` e só então grava. Se a restauração for um erro, o estado anterior ainda está lá.

#### Por que a lógica passou a ser compartilhada

O painel continha uma segunda cópia das regras de agenda, temas, fusão e diagnóstico. As duas cópias eram protegidas por testes de paridade, mas toda mudança precisava ser feita duas vezes. A partir da 0.25.0 as regras puras vivem em `src/shared/`, o host em `src/host/`, o painel em `src/client/` e o comando de linha em `src/cli/`. O build gera `dist/index.js`, `dist/client.js` e `scripts/state.mjs`. A lógica compartilhada agora tem uma única implementação, e os testes de paridade foram trocados por testes diretos das regras comuns e por uma prova de integração do estado entre host e painel.

#### Por que o projeto passou a usar TypeScript e build

O código era JavaScript sem verificação de tipos e reunia arquivos de milhares de linhas. TypeScript estrito, com `noUncheckedIndexedAccess`, torna explícitos os formatos do estado, das entradas externas e dos contratos das rotas. O esbuild monta três artefatos: a metade de host em formato ESM para Node, o painel em um único arquivo de navegador e o comando de linha no caminho antigo. O Node 24 executa diretamente os scripts e testes em TypeScript durante o desenvolvimento. Valores ajustáveis e repetidos ficam em `config.json`, lidos por um carregador que valida cada campo antes de o plugin carregar.

#### Por que o painel foi dividido

O `RevisaoPanel` chegou a mais de 1.800 linhas com dezenas de estados. A partir da 0.25.0 o painel é formado por componentes React em `src/client/components` e hooks por assunto em `src/client/hooks`, com as regras puras importadas de `src/shared`. O teste de renderização usa um React falso que monta os componentes aninhados, preservando a verificação dos textos e controles que o estudante vê. A meta é reduzir o custo de mudança sem tocar no comportamento visível.

#### Por que o Node passou a ser declarado

O host usa `import.meta.dirname` e roda dentro do DSH, que exige Node 24.9 ou mais novo. O `engines` do pacote agora diz isso, e o `vendor` entrou em `files` para o KaTeX não sumir de um empacotamento.

### O que fica

- Geração automática do núcleo puro do cliente, se a duplicação voltar a crescer.
- Restaurar pelo painel, sem comando de linha.
- Persistir o extra do teto, os filtros do simulado e a bateria entre recargas.
- Revisão independente de terceiros, se o projeto crescer.

## Atualização 0.14.0 (2026-12-10)

O plugin passou a valer como trava de fontes de consulta da pasta, seguindo o documento de estudo de quem usa o plugin. Não é recurso de revisão: é limite de pesquisa para o agente.

#### Por que a trava fica no código, e não só no prompt

Instrução no prompt funciona quase sempre e falha justamente quando o modelo empaca numa dúvida, que é quando ele mais tende a abrir qualquer site. O DSH já tem um ponto de recusa antes de cada ferramenta: o `tools.guard`. Ele roda no agente, recebe o nome e os argumentos e devolve o motivo da recusa, que chega ao modelo como erro. O prompt continua existindo, mas como política e desempate, não como barreira.

#### Por que não reimplementar o web_fetch

A ferramenta nativa já converte HTML em markdown, respeita o limite de tamanho e segue só redirecionamento da mesma origem. Escrever um leitor novo trocaria essa manutenção por uma lista de domínios. O guard barra a URL antes da chamada e deixa o resto com o DSH.

#### Por que a liberação passa por aprovação

Se a ferramenta de liberar gravasse sozinha, a lista deixaria de ser uma decisão do estudante e viraria um detalhe que o modelo resolve quando quer. O pedido de aprovação em `tools/pre-execute` faz o contrário: o cartão mostra domínio e motivo, e a gravação só acontece depois do "permitir". Sem canal de aprovação, a ferramenta falha fechada e manda ao painel.

#### Por que o log guarda o caminho e não a URL inteira

Tentativa barrada serve para descobrir fonte boa. Query e fragmento não ajudam nisso e podem carregar termo de busca. O registro fica com origem e caminho, sem parâmetros, somando contagem por host e limitado a 60 linhas. Um host que entra na lista desaparece da leitura da rota, então a lista não cobra decisão já tomada.

#### Por que o resultado de busca não é filtrado

Não existe provedor de busca neste perfil, e a ferramenta nativa não deixa reescrever a lista de resultados. Filtrar exigiria reimplementar a busca. A escolha foi separar pista de conteúdo: o resultado pode vir de qualquer lugar, mas o texto só é lido de página liberada. Quando houver provedor de busca, isso pode virar uma ferramenta própria; fica registrado como limite, não como promessa.

#### Por que lista vazia é permitida

Uma lista vazia é uma decisão legítima (querer fechar tudo por um tempo), e o padrão do arquivo quebrado é voltar para a lista do documento. A trava, o prompt e o painel avisam quando a lista está vazia, para o silêncio não parecer defeito.

### O que fica

- Ferramenta de busca filtrada pela lista, se um provedor de busca for configurado.
- Trava para outras ferramentas de rede que venham a existir (o conjunto é explícito nos módulos de fontes em `src/host`).
- Data e hora de cada tentativa no painel, se a lista de bloqueios crescer.
- Revisão da checagem se o provedor de leitura mudar para um que siga redirecionamento entre origens.

## Atualização 0.15.0 (2026-12-10)

O painel ganhou o botão "Configurações do plugin", no cabeçalho, com o mesmo destino do botão equivalente do dsh-context.

#### Por que reutilizar a página de Plugins

O dsh-context não desenha uma tela de ajustes própria: ele chama `pluginNavigation.openBundle('dsh-context')` e deixa o painel de Plugins do DSH mostrar a página do bundle. Essa página já concentra o interruptor de ligar e desligar, a desinstalação com confirmação, a recarga depois da mudança e as mensagens de erro. Repetir isso dentro do painel significaria duplicar chamadas ao perfil, confirmação e recarga, e ficar preso a APIs internas que podem mudar. O botão novo só navega; a gestão continua com o DSH.

#### Por que o serviço é lido no clique

`pluginNavigation` só existe enquanto a interface tem acesso ao gerenciador de plugins. O próprio README do gerenciador avisa que listar o serviço em `inject` deixa o plugin pendente em telas sem acesso. A leitura no clique, com `try/catch`, mantém o painel funcionando em qualquer tela: quando o serviço falta, o aviso mostra o caminho manual pela barra lateral.

#### Por que o Atualizar não é nosso

O plugin está instalado por link da pasta local. O DSH só marca um bundle como atualizável quando ele vem de registro npm ou de um commit Git fixado; para link não há versão oferecida, então a página mostra desinstalar e o interruptor, sem Atualizar. O controle nativo aparece sozinho se a forma de instalação mudar ou se o DSH passar a oferecer uma versão. Um `git pull` próprio mexeria no repositório por baixo das edições locais e duplicaria uma decisão que é do DSH.

#### Por que o botão fica no cabeçalho

É onde o dsh-context o coloca e onde a pessoa procura ajustes do plugin. No celular a faixa do título quebra a linha em vez de cortar o rótulo. O texto segue o português fixo do painel, sem passar pelo locale do DSH, como o resto da tela.

### O que fica

- Atualizador próprio a partir do repositório, se o link local deixar de ser o modo de instalação.
- Levar teto diário e fontes de consulta para a página do DSH, se fizer sentido juntar tudo num lugar.

## Atualização 0.15.1 (2026-12-10)

O botão "Configurações do plugin" nasceu alinhado à direita da faixa, longe do título. O dsh-context o coloca logo depois do título, e era isso que o painel devia imitar. A faixa perdeu o `space-between` e virou um grupo à esquerda, com o mesmo intervalo de 10 px entre título e botão. No celular o grupo continua quebrando a linha sem cortar o rótulo.

## Atualização 0.16.0 (2026-12-10)

A configuração do plugin saiu do painel e foi para a página do bundle no painel Plugins, no mesmo lugar em que o dsh-context mostra a dele. O painel ficou com o conteúdo do dia a dia, e a página ficou com o que vale para o plugin inteiro e com o backup.

#### Por que a página é um componente nosso, e não um Config do DSH

O dsh-context declara `Config` e usa o serviço `configForms`. Aqui a configuração já mora em `settings.json`, é lida pelo host nas ferramentas e no prompt e carrega a lista de domínios e o registro de bloqueios. Migrar isso para o patch do perfil trocaria armazenamento e risco por forma, sem ganho para o estudante. O slot `plugins.bundle.config` aceita qualquer componente e a seção aparece pela chave do pacote; então a página fala com as rotas que já existem, e a preferência continua num arquivo só.

#### Por que só cinco controles mudaram

Os três interruptores e os dois botões de backup são preferências do plugin. Teto diário, lista de domínios, tentativas bloqueadas, mini-simulado e formulário de dificuldade continuam no painel porque são uso do dia. O painel mantém linhas de estado para o envio e para a trava, para a pessoa saber em que modo está sem abrir a outra página.

#### Por que o backup foi para a página

Exportar e importar mexem no progresso inteiro, não na revisão do dia. Como a página não compartilha o estado em memória do painel, o backup é montado a partir de `GET /state` e a importação faz leitura fresca, calcula as lápides e manda por `POST /state`. É a mesma fusão do servidor; a diferença é que a tela de configurações não tem estado local para mesclar antes.

#### Por que os hooks do painel ficaram

O teste de renderização escolhe valores de `useState` por posição. Remover `mode`, `sourcesEnabled` e `allowSourceRequests` deslocaria todos os índices seguintes e obrigaria a reescrever dezenas de testes sem ganho. Os hooks ficaram e agora alimentam só as linhas de estado.

#### Por que a versão é 0.16.0

A superfície visível de configuração estabilizou: painel para o dia, página do plugin para preferências e backup. Não há quebra de armazenamento nem de ferramentas; o número marca o fim dessa arrumação.

### O que fica

- Mover a lista de domínios para a página, se ela crescer a ponto de atrapalhar o painel.
- Um teste de navegador para os interruptores, além do teste de renderização.

## Atualização 0.18.0 (2026-12-10)

A pasta de estudos saiu do `cordis.patch.yml` e virou preferência na página de configurações. Outra pessoa pode instalar o plugin e apontar para a própria pasta sem editar o patch.

#### Por que a pasta vai para settings.json

O patch do bundle é um valor de instalação, não uma escolha do dia a dia. A pasta precisa ser trocável sem reinstalar e sem perder o progresso. `settings.json` já guarda as preferências e é lido pelo host antes de cada conversa; a pasta entrou lá.

#### Por que o patch continua com o caminho

Se o caminho saísse do patch agora, a instalação de quem usa acordaria sem pasta e sem ferramentas até alguém abrir a tela e escolher. O patch fica como semente da primeira execução. Quando não há `workspaceRoots` no arquivo, o host usa o valor do patch em memória; a primeira gravação de qualquer ajuste leva a pasta para o disco. Depois disso, o arquivo manda, inclusive quando a escolha é vazio.

#### Por que a tela valida existência

Um caminho digitado errado desligaria as ferramentas em silêncio. O host recusa caminho relativo, arquivo, caminho inexistente e caminho acima de 1024 caracteres, com mensagem no campo. O seletor de pasta entrega um caminho que já existe, então o caso comum nem passa pela digitação.

#### Por que o seletor usa o uiWorkspace

O DSH já oferece `pickDirectory()` no serviço `uiWorkspace`, que abre o seletor nativo ou o navegador de pastas conforme a instalação. Não valia trazer uma dependência nova. Quando o serviço falta ou o seletor falha, o campo manual continua e o aviso explica.

#### Por que só conversas novas mudam

As ferramentas entram no contexto do agente em `agent/created`, com o `cwd` da sessão. Desanexar uma conversa viva quando a pasta muda exigiria guardar e revogar cada efeito por agente; a escolha foi aplicar a pasta nova nas próximas conversas e avisar isso na tela. O painel e o progresso não dependem da pasta.

### O que fica

- Editar mais de uma pasta pela tela, se o uso passar de uma.
- Uma checagem no painel avisando que a pasta configurada não existe, antes de a pessoa tentar abrir uma conversa.

### Atualização 0.18.1 (2026-12-10)

O texto de ajuda dos subdomínios usava o domínio da banca como exemplo, o que dava a impressão de a regra valer só para a fonte principal. O exemplo passou a ser `google.com.br` liberando `www.google.com.br`; a regra continua a mesma e o aviso sobre `br` e `com` segue no fim.

### Atualização 0.18.2 (2026-12-10)

O campo de adicionar domínio ainda sugeria o domínio da banca como exemplo, mesmo depois de o texto de ajuda passar a usar `google.com.br`. O placeholder passou a ser `google.com.br ou https://google.com.br`, para o exemplo ser o mesmo na dica e no campo.

## Atualização 0.19.0 (2026-12-10)

A pergunta do dia subiu para o topo do painel, e a lista de domínios passou a ficar recolhida.

#### Por que a pergunta vem primeiro

A ação do dia é responder o cartão. Envio pelos chats e fontes de consulta são apoio: um liga o recebimento pelas conversas, o outro guarda a lista da trava. Quem abre o painel para revisar não devia rolar por dois blocos de configuração antes de ver a pergunta. A ordem nova é pergunta, envio com o teto de revisões e fontes.

#### Por que os domínios viram um details

No celular, catorze chips ocupavam várias linhas e empurravam a pergunta e o restante para baixo. O elemento nativo `details` recolhe a lista em **Mostrar domínios**, sem estado novo, sem JavaScript de abertura e com teclado e leitor de tela funcionando. O contador continua no cabeçalho da caixa, e o campo de adicionar segue visível. As tentativas bloqueadas já usavam o mesmo padrão.

### O que fica

- Lembrar se a lista de domínios estava aberta entre recargas, se alguém sentir falta do estado.

### Atualização 0.19.1 (2026-12-10)

O botão do teto diário que já tinha sido selecionado ficava com uma borda branca ao voltar para o estado normal. O estilo base do chip usa a abreviação `border`, mas o estado selecionado trocava só `borderColor`. Na troca de selecionado para normal, o React removia as partes da abreviação e o botão caía na borda padrão do navegador. Os três chips com esse padrão passaram a trocar a `border` inteira (`1px solid` com a cor), e o teste de renderização confere que o selecionado tem borda azul e o normal tem a borda cinza, sem `borderColor` misturado.

## Atualização 0.20.0 (2026-12-10)

O plugin deixou de ser um painel de um vestibular específico no que aparece no repositório. O nome do vestibular virou configuração local, as fontes padrão começam vazias e o caminho da pasta saiu do patch.

#### Por que o nome do vestibular virou configuração

O cabeçalho precisa continuar dizendo o nome da prova para quem já usa o plugin, mas o repositório não deve carregar esse nome. `examName` entrou em `settings.json` com padrão vazio; o cabeçalho monta "Revisão de erros do vestibular" mais o nome quando ele existe. A página de configurações ganhou o campo **Nome do vestibular**. A instalação de quem usa guarda o nome no arquivo local, fora do Git.

#### Por que as fontes padrão começaram vazias

A lista antiga era a banca e o plano de estudo de uma prova só. Uma lista padrão enviesada faria o plugin parecer de outro dono e ainda bloquearia fontes legítimas de outros vestibulares. O padrão agora é vazio; a pessoa adiciona os domínios no painel. A instalação existente mantém a lista que já está no `settings.json`.

#### Por que a pasta saiu do patch

O `cordis.patch.yml` não carrega mais o caminho da pasta. O caminho fica só no `settings.json` da instalação, e a tela de configurações é o lugar de trocar. Quem instala do zero começa sem pasta e escolhe a sua.

#### Por que a versão é 0.20.0

Mudam os padrões de instalação: lista de fontes vazia, sem pasta no patch e nome do vestibular configurável. O progresso, o formato do estado e as rotas continuam iguais, mas uma instalação nova se comporta de outro jeito; o número maior avisa isso.

### O que fica

- Regenerar as capturas de tela antigas, que ainda mostram o cabeçalho da instalação local.
- Trocar os cartões de exemplo por um conjunto neutro, se o projeto for publicado para outras provas.

## Atualização 0.21.2 (2026-12-10)

O cartão do dia passou a mostrar as duas camadas de dica num toque só. Antes, "Ver dica" abria a primeira camada e só então aparecia "Mais uma pista". Ao revelar a resposta, as duas apareciam de repente, com a segunda numeração. Quem revisa lia a primeira pista, ia direto para "Mostrar resposta" e recebia a segunda camada junto com o gabarito, sem chance de usar a pista para pensar.

#### Por que as camadas aparecem juntas

A dica serve para destravar o raciocínio antes da resposta, não para alongar a tela. O botão virou **Ver dicas** (ou **Ver dica**, quando o cartão tem uma camada só) e revela as duas de uma vez, com rótulos fixos "Pista 1" e "Pista 2". Cartão sem a primeira camada e com a segunda ganhou o rótulo "Dica, mais perto do primeiro passo", para não numerar uma camada sozinha.

#### O que mudou por dentro

`dica2Visivel` passou a depender de `hint >= 1`, o mesmo toque que já mostrava a primeira camada. Saíram o botão "Mais uma pista" e o estado intermediário `hint === 2`. O `hint` continua inteiro e zera na troca de cartão, no acerto, no erro e ao adiar, então nada muda na agenda nem no formato do estado. O rótulo "Pista 1" deixou de depender de `revealed`, o que mantém a numeração estável entre pedir a dica e revelar a resposta.

### O que fica

- Regenerar as capturas de tela antigas, que ainda mostram os botões "Ver dica" e "Mais uma pista".

## Atualização 0.22.0 (2026-12-12)

Esta versão fecha as lacunas que o mercado de plugins de estudo mostrava, sem trocar a escada de revisão nem o jeito de responder um cartão. Foram cinco entregas.

#### Por que o agente passou a ler o painel

Até a 0.21.2 o agente só escrevia: para saber o que vence hoje ele precisaria rodar o comando de linha, e nada no prompt dizia que o comando existia. Os plugins de estudo mais instalados do market expõem leitura. A ferramenta `consultar_flashcards` lê o resumo, a fila do dia, um tema e o diagnóstico por matéria, e é só leitura. Ela fica fora do interruptor de envio porque consultar não grava nada, e o interruptor existe para a escrita.

#### Por que a data da prova virou configuração

A contagem regressiva é o número que organiza o ritmo de estudo, e ele só faz sentido se for o dia da prova de quem usa. `examDate` entrou em `settings.json`, com validação de data real, e o painel mostra dias restantes, pendentes, ritmo para zerar e a carga dos próximos sete dias. A data é informativa de propósito: remarcar cartões por causa dela esconderia o atraso em vez de mostrar.

#### Por que a lacuna é escrita à mão

Gerar a lacuna automaticamente exigiria o modelo decidir o que esconder, e o que ele esconderia nem sempre é o que precisa ser reconstruído. O marcador `[[...]]` deixa a decisão com quem estuda. A regra de fechamento é simples, não aninha, e o que não fecha continua texto, para um `[[` perdido no enunciado não quebrar o cartão. O marcador também funciona entre cifrões, então dá para esconder a fórmula inteira.

#### Por que a explicação fica no estado

Escrever o raciocínio é a parte que fixa, e o painel até aqui mandava escrever no papel sem guardar nada. A explicação é opcional, entra na mesma gravação da resposta e volta na próxima revisão do cartão, depois de revelar. Ela também alimenta o destravar no chat, que deixa de perguntar o que a pessoa respondeu quando a resposta já está escrita. O formato é uma frase por cartão, não um histórico: guardar todas as tentativas faria o arquivo crescer sem ganho de revisão.

#### Por que o retrato é semanal, e não diário

A pergunta que faltava era "estou melhorando?". O mapa de constância guarda revisões por dia, mas não acertos e erros. Guardar o resultado de cada cartão por dia dobraria o tamanho do estado e criaria conflito na fusão entre aparelhos. O retrato semanal do placar resolve com dois números por tema: ele é tirado na primeira gravação da semana, e a diferença contra o retrato anterior dá a evolução. Na fusão, a mesma semana fica com o carimbo mais antigo, que é a base mais próxima do começo. São 12 semanas, o mesmo espírito do retrato diário de backup.

#### Por que a versão do estado subiu para 4

As duas chaves novas são mapas pequenos e de fusão determinística. A migração só acrescenta mapas vazios, e a cópia de pré-migração continua sendo feita antes. O teste de paridade ganhou casos para explicação e semana, porque a metade do painel repete a mesma lógica da metade do host.

#### Por que o teto diário ganhou um chip extra

O README dizia de 4 a 20, o host aceita de 1 a 50 e o painel só desenhava os valores 4, 6, 8, 10, 12, 15 e 20. Um teto gravado em 5, pelo comando de linha, não aparecia selecionado. Agora o valor fora da lista ganha um chip próprio, e o texto do README diz a faixa real.

#### Por que existe exportação em CSV

O backup em JSON serve para voltar atrás, não para ler. O CSV é para conferir no Excel e para levar os cartões para fora sem depender do formato interno. Ele sai com BOM, para o Excel reconhecer o acento, e a instrução é clara: CSV é saída, não restauração.

### O que fica

- Histórico de explicações por cartão, se a comparação entre tentativas se mostrar útil.
- Peso por matéria no diagnóstico e no simulado, agora que existe a data da prova.
- Importar uma prova inteira em uma chamada, em vez de um cartão por ferramenta.
- Levar a data da prova para o prompt do agente, para ele puxar o assunto sem ser perguntado.

## Atualização 0.22.1 (2026-12-13)

As conversas geradas por "Gerar variação inédita" e "Destravar no chat" passaram a nascer dentro da pasta escolhida em Configurações do plugin.

- `abrirConversa` resolve o workspace da pasta com `workspaces.create({ path })` e cria a sessão com `workspaceId`. Antes, passava só `cwd`.
- O `cwd` sozinho fazia o agente trabalhar na pasta, mas a sessão ficava em "Sem pasta", porque o agrupamento da barra lateral vem do workspace, não do diretório da sessão.
- Se o registro do workspace falhar, a conversa volta a ser criada com `cwd`, para o botão não deixar de abrir a conversa.
- Sem pasta configurada, a conversa continua indo para "Sem pasta".

## Atualização 0.23.0 (2026-12-13)

O cartão do dia ganhou **Pedir ajuda**, para abrir uma conversa de explicação antes ou depois de revelar.

- O botão usa o mesmo `abrirConversa`, então a conversa nasce dentro do workspace da **Pasta de estudos** configurada.
- O prompt leva questão, resolução, tema, últimos erros e a explicação anterior. Ele pede que o agente comece perguntando o que já foi entendido e onde travou, reconstrua o raciocínio e não entregue a resolução antes de a pessoa tentar de novo.
- O "Pedir ajuda" não grava resposta e não mexe no nível do tema. O "Destravar no chat" continua sendo o caminho depois de errar, porque usa o motivo marcado.

## Atualização 0.24.0 (2026-12-13)

O painel passou a deixar você puxar uma pergunta específica de "Perguntas futuras" para responder hoje.

- A lista antiga "Próximas revisões" era só leitura e ficava no fim do painel. Agora ela se chama "Perguntas futuras", fica logo abaixo do cartão e cada linha tem "Responder agora".
- O adiantamento continua sendo `adiantarRecord`, que muda só `nextDue` e `at`. A etapa, os acertos e os erros ficam intactos, e a resposta recalcula o próximo intervalo a partir de hoje.
- `alvoAdiantavel` aceita um id: sem id escolhe a próxima, com id escolhe a pergunta certa. Os dois botões, o antigo "Adiantar 1 revisão" e o novo "Responder agora", compartilham a mesma regra.
- A pergunta puxada precisa aparecer na frente mesmo quando há cartões mais atrasados. Por isso o painel guarda um foco de sessão, que cai quando a pergunta é respondida, adiada, arquivada ou deixa de estar vencida.
- O teto do dia não bloqueia o acesso: se não houver vaga, o painel libera a vaga que falta antes de puxar, como o botão antigo já fazia. O cálculo usa o estado fundido do disco para dois cliques rápidos não descontarem a mesma vaga.
- A lista fica escondida no mini-simulado e mostra "respondida hoje" com o botão disponível para revisar de novo uma pergunta que outra conversa já respondeu no mesmo dia.
- Os dois estados novos ficam no fim da lista de `useState`, depois de `examDate`, para não deslocar os índices do teste de renderização.

## Atualização 0.24.1 (2026-12-13)

- O botão "Responder agora" passou a aparecer também para perguntas que já foram respondidas hoje. A etiqueta "respondida hoje" continua ao lado, e o adiantamento automático "Adiantar 1 revisão" segue pulando essas perguntas.

## Atualização 0.24.2 (2026-12-17)

Depois de marcar a resposta de um cartão do dia, o painel sobe até o topo do cartão da pergunta seguinte.

- O cartão ativo ganhou uma referência própria; um efeito disparado quando o bloco de resultado aparece rola a área do painel até alinhar o topo do cartão à borda superior.
- Quando não há pergunta seguinte (fila vazia ou teto do dia atingido), a rolagem sobe até o começo do painel, mostrando o resultado e o bloco de conclusão ou de teto.
- A mudança vale para "Acertei" e para os botões de motivo de erro. Abrir o painel, mostrar resposta, adiar, desfazer e o mini-simulado não mudam de comportamento.

## Atualização 0.26.0 (2026-12-17)

O painel ganhou um simulado objetivo montado pelo chat, com todas as alternativas visíveis e um botão azul próprio à esquerda do mini-simulado.

### Por que o simulado não vive no `state.json`

O simulado personalizado é conteúdo de prova, não progresso de revisão. Guardá-lo em `simulado-custom.json` mantém a versão 4 do estado e a fusão entre aparelhos intactas, evita carregar o texto das questões a cada gravação do painel e deixa o arquivo ser substituído por inteiro quando o chat cria outro simulado. O custo é assumido de propósito: o simulado não entra no backup JSON do progresso nem na fusão do estado. A cópia do arquivo no disco é feita de forma atômica, com trava para duas chamadas do chat não se atropelarem.

### Por que uma ferramenta própria do chat

O assistente já registra cartões por ferramenta, então o caminho natural para "construir direto no aplicativo" é `criar_simulado`, e não um formulário no painel. A ferramenta recebe o simulado inteiro, com enunciado, alternativas, índice da correta e explicação opcional. A validação derruba o pacote todo se uma questão estiver inválida, para nunca substituir o simulado bom por um pela metade. Ela fica disponível nas conversas da pasta de estudos mesmo com o envio de cartões desligado, porque criar um simulado é um pedido explícito do estudante. O prompt novo pede para perguntar tema e quantidade quando faltarem, preferir cinco alternativas, usar a ferramenta uma vez e responder só com o título e o total, sem despejar as questões no chat.

### Como o painel apresenta

- O botão primário azul **Simulado** é o primeiro da linha de ferramentas, antes de **Mini-simulado**, e vira **Fechar simulado** enquanto o bloco está aberto.
- O `primary` do DSH neste tema tem fundo quase branco. Para o botão ficar de fato azul, `botaoAzul` aplica a cor de destaque do plugin no fundo e usa a cor da camada de fundo no texto, mantendo contraste no tema escuro e no claro.
- Sem simulado criado, o bloco explica o caminho e oferece **Criar no chat**, que usa `abrirConversa` na pasta de estudos. O prompt inicial já pede que o assistente pergunte o tema e a quantidade.
- A consulta ao arquivo acontece ao abrir, ao voltar o foco e a cada dez segundos. O identificador novo dispara aviso e reinicia a tentativa.
- As alternativas são um grupo de rádio nativo. Confirmar trava a resposta; a correta fica verde, a errada fica vermelha e a explicação aparece. O resumo final lista a escolha e a correta de cada questão.
- A tentativa é só da tela e não grava no estado de revisão. O simulado personalizado e o mini-simulado são mutuamente exclusivos; um mini-simulado em andamento bloqueia a abertura do outro.
- O estado novo do hook ficou depois de todos os `useState` existentes, para não deslocar os índices do teste de renderização.

### O que fica

- O mini-simulado, o atalho "Abrir mini-simulado" do bloco do dia e o formato do estado continuam iguais.
- Simulado único por vez. Pedir outro no chat substitui o anterior. A tentativa recomeça ao recarregar a página e não vai para o backup do progresso.

## Atualização 0.27.0 (2026-12-17)

O cartão do dia e as telas de simulado ganharam um quadro para escrever com o dedo no celular. O botão **Abrir quadro** fica nas ações da questão e o quadro aparece logo abaixo do bloco ativo, antes das seções seguintes do painel. Quando está aberto, o botão vira **Fechar quadro** e o próprio quadro oferece **Desfazer**, **Limpar quadro** e **Fechar**.

#### Por que o quadro é um rascunho em memória

Escrever à mão faz parte de como o estudante aprende, e o painel já pedia papel para resolver a questão. Um campo de texto não serve para rascunho de conta e figura. O quadro existe para substituir a folha no celular, não para virar arquivo de estudo. Por isso ele fica só na memória do painel: fechar e abrir mantém o conteúdo, recarregar a página apaga e nada vai para o backup ou para a sincronização. O formato do estado continua na versão 4, e o host não mudou.

#### Por que Pointer Events e coordenadas normalizadas

Pointer Events cobrem toque, caneta e mouse com os mesmos manipuladores, e `touch-action: none` apenas no canvas impede que o dedo role a página enquanto desenha sem bloquear a rolagem do painel. Os pontos são guardados de 0 a 1 dentro do quadro; quando a tela muda de largura ou de altura, os traços são redesenhados no tamanho novo. O canvas usa a densidade de pixels do aparelho para o traço não ficar serrilhado. O redesenho só acontece ao mudar a lista de traços ou o tamanho: o relógio de um segundo do simulado não apaga nem repinta o quadro.

#### Por que o botão está nas três telas

O quadro serve a qualquer questão, então o mesmo estado aparece no cartão do dia, no mini-simulado e no simulado criado pelo chat. O hook novo foi chamado depois de `useSimuladoCustom`, e seus dois `useState` ficaram nos índices 54 e 55, sem deslocar os índices que os testes de renderização já usavam. O componente usa só `useState`, `useEffect` e `useRef`, os mesmos hooks oferecidos pelo React falso dos testes.

### O que fica

- Salvar o quadro junto do cartão, exportar imagem e importar desenho.
- Borracha e espessura configurável.
- Apagar o desenho automaticamente ao trocar de questão. Hoje isso só acontece pelo botão **Limpar quadro**.

## Atualização 0.28.0 (2026-12-18)

O Simulado criado pelo chat passou a mandar as questões respondidas incorretamente para a revisão diária. O Mini-simulado não mudou. O Quadro de anotações ganhou quatro cores de pincel e uma folha alta com rolagem própria, controlada pela ferramenta **Mover tela**.

#### Por que a questão errada do Simulado vira um cartão comum

A revisão diária é feita de cartões, e o Simulado já tem enunciado, alternativas, gabarito e explicação. Copiar esses dados para um cartão no momento em que a resposta errada é confirmada faz a questão entrar na mesma fila, nas mesmas regras de intervalo, tema, cota, desfazer e mescla, sem criar um segundo tipo de item nem mudar o formato do estado. O enunciado e as alternativas vão para a pergunta; a alternativa correta e a explicação vão para a resposta. A matéria fica como Simulado e o título vira tema e tag, porque o simulado não guarda uma matéria própria.

O identificador do cartão é formado pelo identificador do simulado e pelo número da questão. Assim, o mesmo erro confirmado em dois aparelhos aponta para o mesmo cartão, e errar de novo a mesma questão atualiza a agenda em vez de criar uma duplicata. A regra usa o mesmo caminho de resposta do cartão do dia: sem motivo escolhido, a próxima revisão fica um dia à frente, o erro conta no tema e a resposta entra na cota do dia. Acertar no Simulado não cria cartão e não altera um cartão que já exista. Um cartão removido ou arquivado continua respeitado.

O cartão é gravado na confirmação, não no resumo. A tentativa continua só na memória da página: fechar o simulado no meio não perde o erro já confirmado, mas uma tentativa antiga não é reprocessada ao recarregar. O Simulado não guarda matéria, então os cartões errados ficam agrupados em Simulado e podem ser editados como qualquer cartão próprio. O formato do estado continua na versão 4 e o host não mudou.

#### Por que cada traço guarda a cor

O traço passou a guardar, além dos pontos, o nome da cor escolhida. O canvas resolve essa cor pelos tokens do tema do DSH no momento de desenhar, então Tinta acompanha o texto e Azul, Vermelho e Verde usam as cores de estado do tema, legíveis nos modos claro e escuro. A cor vale só para os traços novos: trocar de pincel não repinta o que já foi escrito, e Desfazer remove o último traço inteiro, com a cor dele. A cor selecionada e a ferramenta ficam na memória da sessão, como o desenho.

#### Por que a folha rola por dentro

O painel do DSH já rola por conta própria e a coluna onde ele vive esconde o que passa do limite. Para a folha crescer sem sumir com os controles, o quadro virou uma área de rolagem com altura limitada, um pouco maior que a área antiga, contendo uma folha alta de 1200 px. A barra de cores, a ferramenta e os botões de Desfazer, Limpar e Fechar ficam fora da área rolada, sempre visíveis.

Na ferramenta **Escrever**, o canvas continua com bloqueio de rolagem por toque, para o dedo desenhar sem arrastar o painel. Em **Mover tela**, o canvas deixa o gesto vertical para o navegador e não captura o ponteiro, então o toque e o arraste rolam a folha; a roda do mouse e a barra de rolagem funcionam nas duas ferramentas. Os pontos continuam normalizados pela folha inteira, não pela parte visível: rolar não muda a posição de um traço, e um toque na parte de baixo é convertido levando em conta o deslocamento do quadro. O desenho continua sem entrar no estado, no backup ou na sincronização.

### O que fica

- Borracha, espessura configurável e mais cores de pincel.
- Exportar o desenho como imagem e guardar o quadro junto do cartão.
- Escolher se o Simulado também deve registrar acertos em cartões que já existem.
- Editar a matéria e o tema do simulado direto no arquivo criado pelo chat.

## Atualização 0.29.0 (2026-12-18)

Todos os cartões da fila do dia passaram a mostrar alternativas clicáveis e a corrigir a escolha como no Simulado. As dicas continuam com o mesmo texto, botão e regra de exibição da 0.28. Os 11 cartões de base ganharam as alternativas da prova de 2026, com o índice correto conferido contra o gabarito da resposta. Os cartões novos passam a receber alternativas pelo chat ou pelo formulário.

#### Campos opcionais e leitura do formato antigo

`alternativas` (de 2 a 5 textos) e `correta` (índice começando em zero) entram como campos opcionais do cartão no estado e nos tipos compartilhados. A versão do estado continua 4. A normalização do host e do client valida os dois campos, aceita cartões sem eles e inclui os campos na chave de conteúdo da mescla, para dois aparelhos convergirem quando só as alternativas diferem.

Na 0.28, o cartão criado por erro no Simulado guardava o bloco de alternativas dentro de `pergunta`. Na 0.29, os cartões novos guardam o enunciado sozinho em `pergunta` e as alternativas nos campos próprios. Para não perder cartões já gravados com o formato anterior, a leitura reconhece cartões com id `sim-` e referência `Simulado:`, separa o bloco `A) ...` até `E)` e lê o índice na linha `Resposta correta: X)`. Texto editado ou fora desse formato fica como estava e segue no fluxo de resposta aberta.

`registrar_dificuldade` ganhou `alternativas` e `correta` obrigatórios no schema, e o prompt orienta o agente a fornecer distratores plausíveis e uma única correta. A validação compartilhada aceita a ausência dos dois apenas para backups, importação e CLI antigos; se um deles vier, os dois são validados. O formulário de cartão novo começou a pedir de duas a cinco alternativas e a marcar a correta, e `CardDraft` ganhou os dois campos. Editar o texto de um cartão existente não altera as alternativas.

O CSV ganhou as colunas `alternativas` e `correta` no fim, com as opções em linhas `A) ...` e a letra da correta. O backup JSON já preserva os campos pelos normalizadores.

#### Como a fila do dia corrige

O grupo de alternativas do Simulado personalizado foi extraído para `AlternativasDaQuestao`, usado pelo Simulado e pela fila do dia. Antes de revelar, a escolha fica em azul. Depois de revelar, a correta fica verde e a escolha errada em vermelho, usando as mesmas cores de estado do tema do Simulado.

Na fila do dia, cartões com alternativas válidas mostram o grupo de rádio depois do enunciado e antes dos blocos de dica. Enquanto não confirmado, **Mostrar resposta** vira **Confirmar resposta**, desabilitado sem escolha. Confirmar marca a revisão como revelada e trava as alternativas. Se a escolha foi correta, aparecem a mensagem de acerto, **Acertei** e a explicação; a linha de motivos fica escondida. Se foi errada, aparece a mensagem de erro com a letra correta, escondem-se **Acertei** e mostram-se Lacuna, Conta e Enunciado, que continuam chamando a mesma gravação de resposta. Ajuda, Adiar, Quadro, o campo de explicação e a explicação anterior continuam iguais.

As dicas não foram alteradas. **Ver dicas** continua antes de revelar, mostra as duas camadas juntas e não é acionado pela escolha da alternativa. Confirmar segue a regra que já existia ao revelar: as pistas passam a aparecer e permanecem na tela. Cartões sem alternativas válidas, inclusive os revelados sem escolha, mantêm o fluxo antigo inteiro.

O estado da escolha mora em `useAlternativaDaFila`, chamado depois de `useQuadroState` no painel, para não deslocar os índices usados nos testes de renderização. A escolha é associada ao id do cartão e descartada quando o cartão muda ou quando a revisão deixa de estar revelada. O estado da fila continua só na tela, sem entrar no backup ou na sincronização.

#### O que fica

- Editar as alternativas de um cartão já criado pelo painel.
- Gerar alternativas automaticamente para cartões antigos restaurados de backups que não tenham os campos.

## Revisão técnica (2026-12-18)

Esta revisão corrige a restauração de backup, tira a ordem dos hooks do contrato dos testes e reduz trabalho repetido no painel e no host.

#### Backup e testes de renderização

`montarImportacao` passou a devolver também `tags`, `themeDeleted`, `edits` e `ocultos`, cada um fundido com o estado atual pela mesma regra de carimbo dos outros campos. Restaurar um backup pelo painel deixa de perder edições de texto, tags, cartões arquivados e lápides de tema.

O painel virou dois componentes: `RevisaoPanel` chama os hooks e `RevisaoPanelView` recebe pronto o `RevisaoPanelModel`. Os testes de renderização montam a view com seções nomeadas (por exemplo `{ quadro: { aberto: true, cor: 'azul' } }`) e recalculam os derivados com `derivePanel`; não existe mais índice numérico de `useState` no contrato dos testes. Os textos de atualizações antigas que citam índices descrevem a época em que foram escritos.

#### Desempenho e sincronização

Os cálculos derivados do estado e da fila ficaram em `deriveCore`, memorizado por estado, dia, teto, extra e foco; busca, filtros, constância e evolução têm memo própria. Terminar um traço do quadro atualiza só `QuadroDaSessao` e o canvas, que guardam os traços da sessão sem passarem pelo estado raiz.

As três tarefas de polling viraram uma: `GET /dsh-flashcards/pulse` devolve tokens de arquivo para estado, preferências, simulado e fontes (o de fontes combina o arquivo de bloqueios e o de preferências), e `useHostPulse` mantém um único temporizador de dez segundos e um único par de ouvintes de foco e visibilidade. Como os quatro canais já são carregados na montagem do painel, o primeiro pulso só guarda os tokens como linha de base e não repete as buscas; um pulso com erro ou sem tokens não grava a linha de base. Um canal que falha mantém o token antigo para tentar de novo; respostas depois de desmontar são ignoradas, inclusive nos envios de `useHostSync`.

#### Escritas do host

`settings.update(patch)` valida o lote inteiro antes do I/O e aplica todos os campos em uma única trava, leitura e escrita atômica; a rota `POST /settings` só recusa corpo sem campo conhecido e delega a validação a `normalizeSettingsUpdate`, convertendo `SettingsValidationError` em 400 e deixando falhas internas subirem como 500. `store.read` dispensa a trava quando o arquivo está na versão atual e só migra ou põe em quarentena dentro da trava, relendo o disco na dupla checagem. `saveImage` grava com `writeAtomic` e regrava arquivo de tamanho diferente, e `clearBlocked` usa a mesma trava de `recordBlocked`.

#### Duplicação

`isRecord` vem de `shared/state-types.ts` em client e host; `errorMessage` mora em `client/lib/errors.ts` e `serviceOf` em `client/lib/services.ts`. `migrateState` delega para o `normalizeState` compartilhado e só acrescenta o `last` do desfazer quando o formato tem versão 2 ou mais; o formato antigo continua com `last` nulo.

## Atualização 0.30.0 (2026-12-18)

O Quadro de anotações ganhou a opção **Limpar ao trocar de questão**, e cada linha de tema ganhou o botão **treinar tema**.

#### Por que a limpeza depende da chave da questão

O `RevisaoPanelView` chama `chaveDaQuestaoAtiva`, em `client/lib/quadro.ts`, para montar a chave nos três modos: `sim:semente:indice` no mini-simulado, `custom:id:indice` no simulado do chat e `dia:id` no cartão do dia. A prioridade segue a mesma da tela, do mini-simulado para o simulado do chat e depois para o cartão do dia. O estado atual chama os dois índices de `indice`; não foi criado nenhum campo novo. Quando o simulado do chat ainda carrega ou o cartão do dia não existe, a chave usa vazio para não quebrar. A função pura fica fora da view para os três modos e os fallbacks poderem ser testados sem renderizar o painel.

O `QuadroDaSessao` guarda a opção em `useState(false)` e a chave anterior em `useRef`. Um efeito com dependência só na chave atualiza a referência em toda troca e chama `tracos.limpar()` apenas quando a opção está ligada. A referência é atualizada mesmo com a opção desligada, para ligar a caixa mais tarde não apagar o desenho na primeira troca seguinte. Marcar a caixa não apaga na hora, e trocar de fase, revelar a resposta ou atualizar o relógio da mesma questão não muda a chave. O componente continua montado com o quadro fechado, então a limpeza também vale enquanto o desenho está escondido. O estado mora no componente do quadro, e não no painel raiz, para o clique na caixa não renderizar o painel inteiro.

O `QuadroDeAnotacoes` recebe a opção e coloca o `Checkbox` nativo na barra inferior. A opção vale só para a sessão, como a cor e a ferramenta, e não entra no arquivo de progresso, no backup nem na sincronização.

#### Como o treino por tema monta a bateria

`SimuladoOptions` ganhou `tema`, e `montarSimulado` compara a chave canônica de `card.tag || defaultTag(card.materia, card.tema)` com o tema pedido. Quando o tema é explícito, a montagem aceita todos os cartões ativos daquele tema, mesmo os que ainda não têm erro; a regra normal, sem tema, continua exigindo `misses > 0`. A ordenação existente não mudou, então os cartões com mais erros continuam primeiro. O painel já entrega somente os cartões ativos, então arquivados ficam de fora sem novo parâmetro.

O motor expõe `treinarTema(key, label)`, que monta a bateria só com o tema, sem reaproveitar matéria, área ou foco da caixa, e mantém a quantidade, o tempo por item e o treino livre atuais. `SimuladoFiltros.tema` guarda o rótulo apenas na memória do simulado e o `SimuladoBloco` o mostra no cabeçalho. O motor fecha o simulado do chat antes de abrir a bateria, mas só depois de confirmar que há cartões; uma lista vazia não fecha o chat nem substitui a tela. Como o estado do simulado do chat não depende das ações do motor, a criação dos dois hooks foi reordenada no `useRevisaoPanel` para passar o fechamento sem dependência circular. O estado persistido, o host e as rotas não mudaram.

## Simulado novo pelo painel e questões erradas certificadas (2026-12-19)

O aluno não conseguia gerar um simulado novo pelo painel: depois que o chat criava o simulado personalizado, o botão **Simulado** só reabria o mesmo, e o botão **Criar no chat** só existia na caixa vazia. A única saída era lembrar de pedir outro no chat, sem nenhum sinal na tela de que o caminho existia.

#### Por que o descarte acontece no servidor

A linha de ações do `SimuladoCustomBloco` ganhou **Recomeçar simulado** (depois da primeira resposta, chamando o `refazer` que já existia) e **Gerar novo simulado**, com confirmação em duas etapas na própria tela (`confirmandoNovo` mora no hook, como o `avisoRevisao`, para a confirmação poder ser testada sem montar a árvore inteira e para uma troca de simulado cancelar a pendência). Confirmar chama `POST /dsh-flashcards/simulado-custom/clear`, no mesmo padrão de `/sources/clear`, e o `SimuladoCustomStore.clear()` remove o arquivo sob a mesma trava do `save`, então um salvamento simultâneo do chat nunca deixa arquivo pela metade.

Apagar no servidor, e não só esconder na tela, tem três efeitos que a tela sozinha não teria: o outro aparelho recebe o estado vazio pelo pulso que já existe; apagar funciona mesmo com o arquivo corrompido, caso em que a leitura só devolve erro; e a ordem é segura, porque o cliente só limpa a tela depois da confirmação do servidor e só abre o chat se houver pasta de estudos configurada. Se a pasta faltar ou o apagar falhar, o simulado e a tentativa ficam intactos. Os cartões de questões erradas não estão no arquivo do simulado: foram copiados para o estado de revisão na hora da confirmação, então sobrevivem ao descarte.

#### A garantia de que a errada vira cartão

A regra já existia desde 18 de dezembro, mas estava coberta por testes separados: a função pura com estado montado à mão, o hook com um substituto que só gravava o índice chamado, e a tela com o aviso já ligado. O estado real não tinha nenhum cartão `sim-...`, e o simulado em questão era anterior à regra, então faltava provar a cadeia inteira. O teste novo liga o hook à função real `registrarRespostaDoSimulado` com um `commit` que guarda o estado: errar cria um cartão só, com gabarito e explicação, um erro no progresso, vencimento no dia seguinte e presença na cota do dia; acertar não grava; errar de novo atualiza o mesmo cartão. A conferência ao vivo respondeu uma questão errada de propósito com os arquivos reais copiados antes e restaurados depois, conferidos por SHA-256: o cartão nasceu no disco, o aviso apareceu na tela, o descarte apagou o arquivo e abriu o chat, e os originais voltaram idênticos ao final.

#### O que fica

- Descartar um simulado pela metade sem perder os erros já confirmados, e recomeçar o mesmo simulado sem responder até o fim.
- Um histórico de simulados gerados, com data e placar.
- Apagar o arquivo do simulado também pelo chat, sem precisar abrir o painel.
- A matéria própria do simulado criado pelo chat, que hoje agrupa os cartões de erro em **Simulado**.

## Atualização do quadro: ferramenta única e texto reconhecido recolhível (2026-12-19)

O quadro tinha duas ferramentas lado a lado, **Escrever** e **Mover tela**, abaixo da folha, e a opção de limpeza era uma caixa de seleção na fileira superior. As duas ferramentas viraram uma alternância só: o botão **Escrever** subiu para a fileira superior e, desmarcado, a folha rola pelo gesto que antes pertencia à ferramenta de mover. O botão **Mover tela** saiu da tela. Internamente a ferramenta continua valendo escrever ou mover no retrato da sessão, então uma sessão salva rolar a folha abre com **Escrever** desmarcado, sem migração de formato.

A opção **Limpar ao trocar de questão** deixou de ser caixa e virou botão de alternância com o estado pressionado visível, no mesmo padrão das cores. O comportamento não mudou: ligar não apaga na hora e a limpeza continua amarrada à troca da chave da questão ativa. A seção **Texto reconhecido** virou recolhível com detalhes e título clicável, fechada por padrão e aberta só pelo clique, sem salvar esse estado. Fechar durante a conversão não cancela o reconhecimento; o texto aparece na próxima abertura da seção.

O botão **Fechar** dentro do quadro saiu e entrou **Minimizar** no mesmo lugar da fileira superior. Minimizar recolhe o quadro para uma barrinha no mesmo lugar da tela, com título e botão **Abrir quadro** para voltar ao desenho, que fica guardado. O estado minimizado entrou no retrato da sessão como campo novo com leitura de retrato antigo como não minimizado. No mini-simulado e no simulado do chat, a barrinha minimizada é a entrada do quadro e os blocos perderam os botões próprios de abrir e fechar o quadro; no cartão do dia, o botão do cartão continua abrindo o quadro direto e escondendo tudo quando já está aberto.
