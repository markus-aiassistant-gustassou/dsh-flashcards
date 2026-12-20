# dsh-flashcards

Plugin para o DeepSeek Harness (DSH): um painel de repetição espaçada para revisar as dificuldades para o vestibular, receber cartões novos direto das conversas de estudo e acompanhar, por tema, o que ainda está fraco.


No celular o painel rola por conta própria: o formulário de nova dificuldade fica inteiro, mesmo com o teclado aberto.

Depois de marcar acerto ou erro em um cartão do dia, o painel sobe até o topo do cartão da próxima pergunta, para o enunciado começar na tela.


## O que faz

Adiciona a aba "Flashcards" na barra lateral esquerda do DSH. Todo dia de estudo, mostra uma dificuldade por vez: você lê o assunto, escreve a resolução à mão e confere.

## Ritmo de revisão

Quem acerta sobe um degrau da escada. Quem erra volta rápido, e a velocidade depende do motivo da falha.

| Acerto | Volta em |
| --- | --- |
| 1º | 3 a 4 dias |
| 2º | 6 a 7 dias |
| 3º | 12 a 14 dias |
| 4º | 24 a 26 dias |
| 5º em diante | 45 a 49 dias |

| Erro | Etapa depois | Volta em |
| --- | --- | --- |
| Lacuna teórica | zero | 1 dia |
| Conta ou distração | uma abaixo | 2 dias |
| Enunciado mal lido | duas abaixo | 2 dias |

O desvio dentro de cada faixa é sorteado de forma fixa a partir do cartão, do degrau e do dia. Não é sorteio livre: o mesmo cartão responde sempre a mesma coisa, e computador e celular chegam à mesma data. É isso que espalha a fila em vez de jogar todos os cartões no mesmo dia.

Lacuna teórica é o erro que mais pesa, porque é o que pede estudo de novo. Deslize de conta não joga fora semanas de acerto.

### Teto por dia

No máximo 8 revisões aparecem por dia. O painel oferece de 4 a 20, e fica gravado no servidor. O arquivo aceita de 1 a 50: quando o valor gravado está fora dos botões, o painel mostra um botão extra com ele, para nunca parecer que não há teto.

O que passa do teto não é remarcado: continua vencido e entra nos próximos dias, antes dos cartões novos. Assim, cadastrar uma prova inteira de dezenas de questões não vira uma parede de revisão no dia seguinte. Quando o teto acaba e ainda há cartão vencido, o painel mostra o bloco "Teto do dia atingido" com o número de pendentes e um botão "Liberar mais 5 hoje", que vale só para aquele dia.

Quando não há nada vencido, o painel diz "Tudo em dia por hoje" e mostra dois botões no próprio bloco: **Adiantar 1 revisão** e **Abrir mini-simulado**. O primeiro puxa a próxima revisão para hoje sem mexer em acertos, erros, sequência nem no dia da resposta; se o teto do dia já estiver cheio, ele libera uma vaga na hora. Cartão que já foi respondido hoje é pulado, para não voltar à fila sem necessidade. O segundo abre a caixa do simulado sem precisar rolar até o rodapé. Depois de recarregar a página, a vaga extra se perde, mas o cartão continua vencido e volta a aparecer assim que você usar "Liberar mais 5 hoje".


### Motivo do erro

Depois de revelar a resposta, o painel mostra três botões além do "Acertei": **Lacuna**, **Conta** e **Enunciado**. Um toque já grava a resposta com o motivo.

- **Lacuna**: não sabia o conteúdo ou esqueci a fórmula.
- **Conta**: sabia, mas errei a conta ou me distraí.
- **Enunciado**: entendi errado o que a questão pedia.

A dashboard soma os motivos por tema e no total, para mostrar se você está perdendo ponto mais por conteúdo ou por pressa. O total inclui o diagnóstico das questões cadastradas pela conversa, por isso ele pode ser maior que a contagem de erros do tema.

### Cartões empacados

Cartão que erra 3 vezes seguidas ganha o aviso **Cartão empacado** no cartão do dia, com a sugestão de dividir a pergunta em partes menores ou revisar o conceito base. O botão **Criar um cartão menor** abre o formulário com matéria e tag já preenchidas.

A seção **Precisam de reescrita** lista esses cartões com a sequência de erros e o motivo dominante, e permite criar o cartão menor ou remover o antigo. Na dashboard, o filtro **Empacados** mostra só os temas que têm pelo menos um cartão nessa situação.

Continuar errando o mesmo cartão costuma ser sinal de que a pergunta pede muita coisa de uma vez, não de que você não estudou.

## Dicas de uma vez

Cada questão tem duas camadas de pista, feitas para forçar a recuperação ativa antes de entregar a resposta.

No cartão do dia, **Ver dicas** mostra as duas camadas de uma vez: o caminho sem o gabarito e, logo abaixo, o primeiro passo, a fórmula ou o conceito-chave. O botão só aparece enquanto as pistas estão escondidas. A confirmação da resposta continua separada: nos cartões com alternativas ela é **Confirmar resposta**, e nos cartões sem alternativas continua **Mostrar resposta**. Ao revelar, as duas pistas permanecem na tela, com os rótulos "Pista 1" e "Pista 2", para comparar o seu raciocínio.

As 11 questões da prova 2026 têm as duas camadas escritas a partir do enunciado real da prova. Cartões novos recebem as pistas do agente quando a dificuldade é registrada pela conversa, ou de você no formulário. Cartão com uma camada só continua funcionando, e o botão aparece no singular, **Ver dica**.

## Alternativas no cartão do dia

Os 11 cartões de base, os erros do Simulado e os cartões novos criados pelo chat ou pelo formulário têm de 2 a 5 alternativas, com uma única correta.

Antes de confirmar, as alternativas aparecem como um grupo de rádio. **Confirmar resposta** só é habilitado depois que você escolhe uma. **Ver dicas** continua funcionando como antes: escolher uma alternativa não revela as pistas, e confirmar segue a mesma regra de hoje, em que as pistas passam a aparecer junto com a resolução.

Ao confirmar, as alternativas ficam travadas, a correta fica verde e a escolha errada fica vermelha. A mensagem de acerto ou de erro e a resolução aparecem na tela. Se a escolha foi correta, aparece **Acertei**; se foi errada, aparecem **Errei por** com Lacuna, Conta e Enunciado, e você escolhe o motivo para salvar. O campo **Como eu resolvi**, a explicação anterior, **Pedir ajuda**, **Adiar para amanhã** e o quadro continuam funcionando como hoje.

Cartões antigos ou importados que ainda não tenham alternativas válidas continuam no fluxo de **Mostrar resposta**, sem alterar a revisão. As alternativas dos cartões novos são geradas pelo assistente no chat ou marcadas no editor do formulário, que permite acrescentar até cinco opções e escolher a correta.

## Escrever como você resolveu

Depois de revelar a resposta, o cartão oferece o campo **Como eu resolvi (opcional)**. Uma frase basta: o caminho que você usou, ou onde travou. Ela é gravada junto com a resposta, numa gravação só, e não é obrigatória.

Na próxima revisão do mesmo cartão, depois de revelar, aparece **Na última vez você escreveu**, para comparar o raciocínio de antes com o de agora. A frase do mesmo dia não aparece, para não reler o que acabou de escrever.

Os botões **Pedir ajuda** e **Destravar no chat** usam essa frase quando ela existe, para não pedir que você conte tudo de novo. O texto fica no arquivo de progresso, no seu computador, e tem limite de 600 caracteres. Responder sem escrever não apaga o que já estava guardado.

## Modo lacuna

Para treinar a reconstrução de uma fórmula, esconda um trecho do enunciado entre `[[` e `]]`:

> A área do trapézio é [[$\frac{(B+b)h}{2}$]] de altura h.

Antes de responder, o trecho vira uma caixa tracejada e o cartão mostra o botão **Mostrar lacuna** (ou **Mostrar lacunas**). Depois do botão, ou depois de revelar a resposta, o texto aparece inteiro. O marcador funciona dentro e fora de `$...$`, então dá para esconder a fórmula inteira.

Regras: não existe lacuna dentro de lacuna, lacuna vazia e marcador sem fechamento continuam texto normal, e o modo vale no cartão do dia e no mini-simulado. Para criar a lacuna, escreva o marcador no enunciado, no formulário ou na edição do cartão.

## Quadro de anotações

Quando estiver no celular sem papel e caneta, abra o quadro pelo botão **Abrir quadro** no cartão do dia; no mini-simulado e no simulado do chat, toque no **Abrir quadro** da barrinha minimizada abaixo da questão. O quadro aceita escrita com o dedo, caneta ou mouse. No cartão do dia, o botão muda para **Fechar quadro** enquanto o quadro está aberto ou minimizado.

Na barra abaixo do quadro, escolha a cor do pincel entre **Tinta**, **Azul**, **Vermelho** e **Verde**. A cor vale para os próximos traços; cada traço guarda a cor em que foi feito, inclusive ao desfazer. **Tinta** acompanha a cor do texto do tema claro ou escuro.

O quadro tem uma folha bem mais alta que a área visível, com rolagem própria. Com **Escrever** marcado, o toque desenha e não rola; desmarque **Escrever** e arraste para cima para descer pela folha. Os botões **Escrever**, **Limpar ao trocar de questão**, **Desfazer**, **Limpar quadro** e **Minimizar** ficam sempre visíveis acima da folha, e as cores ficam abaixo dela. Os traços continuam no lugar ao rolar. No computador, a roda do mouse e a barra de rolagem também funcionam com **Escrever** marcado ou desmarcado.

Dentro do quadro, **Desfazer** tira o último traço, **Limpar quadro** apaga tudo e **Minimizar** recolhe o quadro para uma barrinha no mesmo lugar, mantendo o desenho para reabrir no botão **Abrir quadro** da barrinha. Por padrão, o desenho não é apagado ao trocar de questão, ao rolar o painel, ao girar o aparelho nem quando o cronômetro do simulado atualiza. Pressione **Limpar ao trocar de questão**, na barra superior do quadro, para apagar os traços quando a questão ativa mudar no cartão do dia, no mini-simulado ou no simulado do chat. Pressionar o botão não apaga o desenho na hora, só na próxima troca.

O quadro é um rascunho da sessão aberta: fica só na memória do painel e não entra no arquivo de progresso, no backup nem na sincronização entre aparelhos. A cor, a ferramenta, o estado minimizado e a opção de limpar ao trocar de questão também valem só para a sessão. Recarregar a página começa um quadro vazio, com a tinta padrão e a limpeza automática desligada.

No mini-simulado e no simulado do chat, o quadro aparece minimizado na barrinha como ponto de entrada, sem botão de quadro no bloco da questão. No cartão do dia, o botão **Abrir quadro** continua abrindo o quadro direto.

Abaixo das cores, a seção **Texto reconhecido** começa fechada. Toque no título para abrir, converter a escrita em texto, corrigir, copiar ou usar o texto na explicação do cartão. Toque de novo no título para ocultar a seção. Minimizar e reabrir o quadro volta a seção fechada.

## Matemática nos cartões

Pergunta, resolução, dica e pista 2 aceitam LaTeX entre `$...$` para fórmula na linha e `$$...$$` para fórmula em bloco. O plugin embarca o KaTeX e renderiza no painel, sem depender de internet.

Exemplo: "Quanto é $\frac{4!}{2}$?" mostra a fração montada no cartão. A regra do fechamento é a do Markdown: sem espaço logo depois do cifrão de abertura nem antes do de fechamento, então "custa $5 e $10" continua sendo dinheiro, não fórmula. Se o KaTeX não carregar, os delimitadores continuam na tela e a fórmula segue legível.


## Imagens nos cartões

Temas visuais, como Óptica, Química orgânica e Cartografia, aceitam uma imagem por cartão. No formulário de criação e no de edição, escolha um arquivo ou cole uma imagem direto no formulário.

- A imagem é reduzida no navegador para no máximo 1400 px no lado maior e recomprimida antes do envio.
- O servidor aceita PNG, JPEG e WebP até 3 MB, confere os primeiros bytes e guarda o arquivo pelo sha256 do conteúdo. A mesma imagem não ocupa espaço duas vezes.
- O estado guarda só id, tipo, dimensões e texto alternativo; o arquivo fica em `~/.dsh/storages/dsh-flashcards/images/`.
- O cartão do dia mostra a imagem acima do enunciado, com link para abrir em tamanho maior.
- O comando `state.mjs imagens` lista o que está em uso e o que sobrou no disco.


## Variações isomorfas

Revisar sempre a mesma questão tem um risco: decorar o gabarito sem dominar o método. A variação é uma questão equivalente, com outros números ou outro contexto, que testa o mesmo conceito.

Depois de responder, o bloco de resultado oferece **Gerar variação inédita**. O botão abre uma conversa com o enunciado, a resolução conferida e a instrução de manter o método, mudar os valores e o contexto e registrar a variação no painel. A conversa nasce dentro da **Pasta de estudos** escolhida em Configurações do plugin e fica agrupada nela na barra lateral. Ela volta como cartão filho, com a etiqueta "variação de Q3", e entra na fila como uma revisão normal.

- Acertar a variação move o nível do tema para cima; errar, para baixo. É esse movimento que vale como validação do conceito.
- A variação herda matéria, tema e tag do original, então nunca abre um tema novo por causa da grafia.
- Variação de variação é recusada. A corrente não ajuda a estudar.
- Se já existe uma variação pendente daquele cartão, o bloco manda revisar a que existe em vez de gerar outra.
- Variação sem resposta passa na frente dos outros cartões do mesmo atraso. Se o teto do dia acabou, ela aparece em **Variações prontas**, com o botão **Revisar agora**.

## Destravar no chat

Quando você erra uma revisão, o bloco de resultado oferece **Destravar no chat**. Ele abre uma conversa nova, dentro da **Pasta de estudos** configurada, com a questão, a resolução esperada, o motivo que você marcou, o nível do tema e os últimos erros daquele tema.

O pedido é explícito: o agente começa perguntando o que você respondeu e onde travou, explica só o ponto que faltou e termina com uma pergunta para você refazer o passo no papel. Ele não entrega a resolução inteira de primeira.

A mensagem aparece como mensagem sua na conversa, então dá para conferir exatamente o que foi enviado. O painel não guarda a resposta escrita à mão, por isso o agente começa pedindo que você a conte.

## Pedir ajuda

No cartão do dia, o botão **Pedir ajuda** fica ao lado de **Mostrar resposta** e abre uma conversa na **Pasta de estudos** configurada, com a questão, a resolução que você vai conferir, o nível do tema, os últimos erros e o que você escreveu na tentativa anterior (quando existe).

O pedido é explícito: o agente começa perguntando o que você já entendeu e onde travou, reconstrói o raciocínio passo a passo, explicando de onde vem cada ideia ou fórmula, e termina com uma pergunta para você refazer o passo no papel. Ele não entrega a resolução completa de primeira e não registra nada no painel.

O botão aparece antes e depois de revelar. Use quando estiver travado sem querer marcar um erro. Para o caso de já ter errado e querer destravar a dúvida com o motivo que você marcou, o **Destravar no chat** continua no bloco de resultado.

## Perguntas futuras

Logo abaixo do cartão do dia fica a lista **Perguntas futuras**. Ela mostra as questões que ainda não venceram, em ordem de data, com a data, há quantos dias voltam, matéria, número e tema.

Cada linha tem **Responder agora**. O botão puxa aquela pergunta específica para a fila de hoje e já mostra o enunciado completo. A resposta vale como uma revisão normal: o próximo intervalo é calculado a partir de hoje, e o tema, os contadores e a constância são atualizados como sempre.

Se o teto do dia já estiver cheio, o painel libera uma vaga automaticamente, do mesmo jeito que o botão **Adiantar 1 revisão**. A pergunta escolhida sai da lista de futuras e entra na fila do dia.

A lista mostra até 24 perguntas e ganha **Ver todas** quando houver mais. Se uma pergunta já foi respondida hoje em outro aparelho, ela aparece como **respondida hoje** e o botão continua disponível, caso você queira revisar de novo. Durante o mini-simulado, a lista fica escondida.

## Tags e temas

Cada questão tem uma tag de tema de estudo, como "Química orgânica - ligações covalentes". É a tag que agrupa as questões e alimenta o placar de dificuldade.

Quem define a tag é o agente, quando registra uma dificuldade pela conversa. O padrão é `Área - assunto específico`, em português, em uma linha e com até 80 caracteres. O agente recebe no prompt a lista dos temas que já existem, para repetir o nome em vez de criar um parecido.

A grafia não atrapalha o agrupamento: acento, maiúscula e espaço a mais caem no mesmo tema. O nome exibido é a última grafia recebida.

Nas 11 questões da prova 2026 as tags já vêm prontas no código. No formulário manual, a tag é preenchida a partir de matéria e tema se você deixar o campo em branco.

## Dashboard de temas

Dentro da aba Flashcards, logo abaixo do cartão do dia, a seção **Temas** mostra todos os temas do mais fraco para o mais forte.


- Cada tema tem uma barra de 0 a 5. O nível sobe 1 a cada acerto e desce 1 a cada erro, inclusive de 5 para 4, de 4 para 3, até o piso de 0.
- O 5 marca o tema como dominado. O 0 com pelo menos um erro marca como atenção.
- A linha mostra acertos, erros, quantos cartões o tema tem e quantos vencem hoje.
- Quando há motivo registrado, a linha ganha "motivos: 2 lacunas · 1 conta", e o topo da seção mostra o total de todos os temas. É a leitura de conteúdo contra pressa.
- A ordem é: nível menor primeiro, depois mais erros, depois mais cartões vencendo hoje, depois ordem alfabética.
- Acerto no nível 5 mantém o nível e conta o acerto. Erro no nível 0 mantém o nível e conta o erro.
- Tema que veio só de resultado relatado, sem cartão, aparece com o selo "sem cartão".
- A seção mostra 8 temas e um botão para abrir o resto.
- Cada linha tem **cartões (N)**, **editar nome**, **mesclar** e **treinar tema** quando há cartão ativo.

### Filtrar e buscar

No topo da seção Temas há pílulas de status e de matéria, além de um campo de busca.

- Status: **Todos**, **Atenção**, **Vencendo hoje**, **Dominados** e **Empacotados**.
- Matéria: derivada dos cartões de cada tema, com a contagem. Um tema com cartões de duas matérias aparece nas duas pílulas.
- A busca casa com o nome do tema, com a matéria e com o texto das perguntas, ignorando acento e caixa. "espelho" acha o tema de Óptica e "bacteriófago" acha a pergunta de Citologia.
- A linha "N de M temas" mostra o efeito do filtro, e **Limpar filtros** volta para a lista inteira.
- O filtro é só da tela: não muda o estado nem a agenda.


Responder um cartão do painel mexe no nível do tema dele. Adiar não mexe. Desfazer devolve o nível ao valor de antes da resposta.

### Editar o nome de um tema

Cada linha da dashboard tem o botão **editar nome**. Ao salvar, o nome muda para todas as questões daquele tema, e o nível e os contadores continuam iguais. O nome não pode repetir outro tema e aceita até 80 caracteres.

As tags das 11 questões de base nascem no código, mas a troca fica guardada no estado como uma etiqueta por cartão, então não é preciso mexer em arquivo. Para voltar atrás, edite de novo.

### Mesclar temas

Quando dois chats criam nomes parecidos para o mesmo assunto, o botão **mesclar** resolve sem perder progresso. Escolha o tema de destino e confirme.

- O nível do destino vira a média ponderada pelo número de respostas dos dois. Um tema com 5 e duas respostas não apaga um com 0 e vinte respostas.
- Acertos, erros e motivos somam.
- Todos os cartões da origem passam para o nome do destino.
- O nome de origem desaparece e não volta por um aparelho atrasado, porque a chave antiga ganha uma lápide.
- Não há desfazer para a mescla; a confirmação mostra exatamente o que vai acontecer.

### Ver e editar os cartões do tema

O botão **cartões (N)** abre a lista dos cartões daquele tema, com pergunta curta, próxima revisão, acertos, erros e sequência de erros.

- **editar** troca pergunta, resolução, dica e pista 2. A edição vale para cartão de base e para cartão próprio, e não mexe no degrau, na agenda nem nos contadores. As alternativas são definidas na criação e não mudam por essa edição.
- **revisar agora** libera mais 5 revisões no dia para aquele cartão aparecer.
- **arquivar** tira o cartão da fila e da lista, mas guarda o progresso. **Ver arquivados (N)** mostra os arquivados, com **restaurar**.
- Arquivar é diferente de remover: remover apaga o cartão próprio; arquivar só esconde e pode ser desfeito.

### Treinar um tema

O botão **treinar tema** abre um mini-simulado só com os cartões ativos daquele tema. Os filtros de matéria, área e foco da caixa do mini-simulado não são reaproveitados; a quantidade, o tempo por item e o estado do treino livre continuam os escolhidos ali.

Entram todos os cartões ativos do tema, inclusive os que ainda não têm erro registrado. Cartões arquivados ficam de fora. A ordem mantém os cartões com mais erros primeiro. O nome do tema aparece no cabeçalho e no resumo da bateria.

Se o tema não tiver nenhum cartão ativo, o botão não aparece. O treino por tema substitui uma bateria em andamento, do mesmo jeito que começar outro simulado pela caixa, e fecha o simulado do chat que estiver aberto.


## Diagnóstico por matéria

Dentro da seção Temas, acima dos filtros, um bloco mostra a taxa de acerto de cada matéria: acertos divididos por acertos mais erros do placar dos temas, com cartões e pendências vindos dos cartões. A ordem é da pior para a melhor, com barra colorida e o número de erros. Matéria sem resposta aparece como "sem dados" no fim.

Tocar na linha aplica o filtro daquela matéria na hora. O resumo da seção mostra o pior resultado sem precisar abrir: "Temas (12) · 3 pedindo atenção · pior: Matemática 40%".



A conta inclui revisões, simulado e os resultados relatados ao agente. Acertos e erros saem do placar dos temas, que soma tudo; cartões e pendências saem dos cartões. Fazer assim evita contar a mesma resposta duas vezes e faz um resultado relatado mover a matéria.

## Mini-simulado

O botão **Mini-simulado** monta uma bateria cronometrada com os erros acumulados, misturando matérias para treinar troca de contexto.

- No mini-simulado comum, só entram cartões com pelo menos um erro e que não estejam arquivados. O **treinar tema** é a exceção: usa todos os cartões ativos do tema, mesmo os que ainda não têm erro.
- A montagem alterna matérias: ordena da pior taxa para a melhor e tira um cartão de cada por rodada. Um sorteio escolhe entre os empatados, então a bateria não é sempre igual.
- Escolha 5, 10 ou 15 questões e 2, 2,5 ou 3 minutos por item. O relógio corre por questão, não pela bateria inteira.
- Filtre por **área** (Exatas, Humanas, Linguagens, Biológicas), por **matéria** ou por **foco** (todos os erros, só atenção, só empacados). Matéria e área não se atropelam: escolher uma matéria zera a área, e escolher uma área só mantém a matéria se ela pertencer àquela área. "Só atenção" usa a mesma regra da lista de temas: nível do tema menor ou igual a 1.
- O **Treino livre** é a válvula de escape: com ele ligado, acerto, erro e motivo aparecem só no resumo da bateria, sem mexer em agenda, sequência, nível do tema ou teto do dia.
- Responder no simulado, fora o treino livre, é uma revisão de verdade: degrau, agenda, sequência e nível do tema andam como no cartão do dia. O simulado ignora o teto para começar, mas as respostas contam na cota.
- **Pular** não mexe no progresso; o item aparece como pulado no resumo.
- No fim, o resumo mostra acertos, erros, puladas, tempo total e médio, taxa por matéria e cada item com o tempo gasto.

A bateria vive na memória da tela: recarregar a página no meio a perde, mas a agenda do que já foi respondido fica.

## Simulado criado pelo chat

O botão azul **Simulado** fica à esquerda de **Mini-simulado**. Ele abre o simulado objetivo montado pelo chat, com todas as alternativas visíveis.

- Para criar, peça no chat da pasta de estudos, por exemplo: "crie um simulado de 10 questões de matemática para o vestibular". O assistente pergunta o assunto e a quantidade quando faltam, monta as questões e chama `criar_simulado` com o simulado inteiro.
- Cada questão tem enunciado, de 2 a 5 alternativas, uma única correta e uma explicação opcional. O texto vai para o painel; o chat responde só com o título e a quantidade.
- Sem simulado, o botão mostra uma caixa explicando o caminho e oferece **Criar no chat**, que abre uma conversa na pasta de estudos já pedindo o simulado.
- Ao abrir, a pessoa escolhe uma alternativa e confirma. A correta fica destacada em verde, a escolha errada em vermelho e a explicação aparece abaixo. Depois vem a próxima questão ou o resultado.
- O resumo mostra acertos, percentual e cada questão com a resposta dada e a correta. Dá para **Tentar de novo** ou fechar.
- **Recomeçar simulado** aparece na linha de ações depois da primeira resposta e zera a tentativa mantendo as mesmas questões. No resumo, **Tentar de novo** continua com esse papel.
- **Gerar novo simulado** aparece na pergunta e no resumo. Ele pede confirmação, descarta o simulado atual no servidor e abre o chat para montar outro com `criar_simulado`. Os cartões de questões erradas já confirmados ficam na revisão. Sem pasta de estudos configurada, nada é descartado, e se o servidor falhar ao apagar, o simulado atual continua aberto.
- O simulado não tem cronômetro. Acertar não cria cartão nem altera a revisão. A tentativa fica na memória da página; recarregar reinicia.
- Confirmar uma resposta errada envia a questão para a revisão diária como um cartão comum: na revisão aparecem o enunciado com as alternativas clicáveis e, ao confirmar uma escolha, a alternativa correta e a explicação. O cartão é gravado na hora na matéria **Simulado**, com o título do simulado como tema e a referência da questão.
- O cartão errado segue a mesma regra de um erro sem motivo escolhido: volta no dia seguinte, conta como erro no tema e como revisão do dia e aparece em **Meus cartões** e em **Perguntas futuras**. Errar a mesma questão de novo atualiza o mesmo cartão, sem duplicar. Um cartão removido ou arquivado continua fora da revisão.
- Existe um simulado personalizado ativo por vez. Pedir outro no chat substitui o anterior. O conteúdo fica em `simulado-custom.json`, separado do estado de revisão.
- O simulado personalizado e o mini-simulado não ficam abertos juntos. Com um mini-simulado em andamento, o botão Simulado pede para terminar ou fechar o mini antes.


## Rumo à prova

Com a **Data da prova** preenchida na página de configurações, o painel mostra no cabeçalho quantos dias faltam, e um bloco **Rumo à prova** abaixo do cartão do dia com:

- os cartões pendentes (vencidos) e o ritmo por dia para zerar até a prova;
- a carga dos próximos sete dias, em barras, contando o que já está agendado. O dia de hoje soma o que está atrasado.

Sem data, nada disso aparece. A data é só informativa: ela não muda a agenda dos cartões nem o teto diário.

## Constância

Uma faixa enxuta no topo mostra os últimos 30 dias, ou 60 no alternador, com uma célula por dia colorida pelo número de cartões revisados. Ao lado ficam o total de revisões da janela e a sequência ativa: quantos dias seguidos tiveram pelo menos uma revisão.

- A conta é de cartões distintos por dia, a mesma do teto diário. Responder o mesmo cartão duas vezes no dia conta uma vez.
- A sequência termina hoje. Se hoje ainda não teve revisão, ela termina ontem, para o número não parecer quebrado antes do primeiro cartão do dia.
- O mapa é aditivo: desfazer uma resposta devolve agenda e placar do cartão, mas não apaga a marca do dia, porque a revisão aconteceu.
- O mapa sobrevive a remover um cartão: a marca fica, mesmo que o cartão saia da lista.
- O alternador 30/60 vale só para a sessão aberta.
- Antes da versão 0.12.0 só o último dia de cada cartão era conhecido, então as marcas antigas começam nesse dia.

O topo também avisa, em destaque, quando o disco não respondeu: nesse modo o progresso está só no navegador, sem backup automático, e o que for respondido ali só chega ao outro aparelho quando o host voltar.

## Envio pelas conversas

O painel tem a opção **Enviar dificuldades e resultados dos chats**, ligada por padrão.

Com ela ligada, qualquer conversa aberta dentro de `/caminho/da/pasta/de/estudos` ganha duas ferramentas: `registrar_dificuldade`, para cartões novos, e `registrar_resultado`, para questões resolvidas fora do painel. Quando você erra uma questão ou diz que está com dificuldade em um tema, o agente registra um cartão com:

- matéria;
- tema;
- a tag do tema de estudo;
- a pergunta nos seus termos;
- uma resolução curta para conferir;
- uma dica curta que aponta o caminho, sem o gabarito;
- uma segunda pista, mais perto do primeiro passo;
- o motivo do erro, quando você disser ou quando ele estiver claro: lacuna, conta ou enunciado;
- a origem, marcada como "do chat".

Quando a conversa pede uma variação, a ferramenta recebe também o id do cartão original em `variacaoDe`. Aí matéria, tema e tag vêm do original e a variação entra na fila como revisão normal.

O motivo enviado pela conversa entra na distribuição do tema, mas não custa um degrau do nível: quem já pagou o preço foi o erro na prova, não o cadastro do cartão.

O cartão entra na fila do dia e aparece no painel em até dez segundos. Ele fica na lista "Dificuldades extras" e pode ser removido como qualquer erro próprio.

### Consultar o painel pelo chat

Além de registrar, o agente agora lê o painel. Em qualquer conversa da pasta de estudos ele pode chamar `consultar_flashcards` e responder, com os números do painel:

- "o que vence hoje?" (a fila do dia, o teto e o que ficou para depois);
- "como está Óptica?" (nível, acertos, erros, motivos, cartões vencendo e cartões empacotados daquele tema);
- "qual matéria está mais fraca?" (a taxa de acerto por matéria, a mesma da dashboard).

A leitura continua funcionando com o envio desligado: o interruptor governa a escrita, não a consulta. O agente recebe a instrução de não inventar número quando não chamou a ferramenta.

### Resultados de questões fora do painel

Quando você resolve questões de um tema que não está nos flashcards e conta o resultado no chat, o agente usa `registrar_resultado` com a tag e quantas acertou e errou, sem criar cartão. Cada acerto sobe o nível do tema em 1 e cada erro desce em 1, presos entre 0 e 5.

Exemplo: "fiz quatro questões de ligações covalentes, acertei três e errei uma" atualiza o tema "Química orgânica - ligações covalentes" com 3 acertos e 1 erro, e o nível sobe 2.

As ferramentas não aparecem em conversas de outras pastas. Se você desligar a opção no painel, o agente para de receber as duas e o envio é recusado mesmo que ele tente chamar.

## Fontes de consulta

A caixa **Fontes de consulta** fica abaixo do bloco de revisões do dia. Ela guarda a lista que limita de onde o agente pode ler conteúdo quando a conversa está dentro de `/caminho/da/pasta/de/estudos`. Ligar e desligar a trava e permitir pedidos de liberação ficam na página **Configurações do plugin**, no painel Plugins do DSH. A lista fica recolhida em **Mostrar domínios**, para o painel não crescer no celular.

Por padrão a lista começa vazia. Adicione os domínios que quer liberar no painel, em Fontes de consulta. Exemplos:

- base didática: `brasilescola.uol.com.br`, `mundoeducacao.uol.com.br`, `todamateria.com.br`, `infoescola.com`, `pt.khanacademy.org`;
- dados e legislação: `ibge.gov.br`, `planalto.gov.br`, `scielo.br`;
- referência: `pt.wikipedia.org`.

Cada domínio vale também para os subdomínios: `exemplo.com.br` libera `www.exemplo.com.br`. Portal genérico como `com`, `br` ou `gov.br` não é aceito, para a lista não abrir a internet inteira.

### O que acontece quando o agente tenta outro site

A leitura é recusada antes de baixar a página, com uma mensagem que lista os domínios permitidos. O agente recebe no prompt a mesma lista, a regra de tratar resultado de busca como pista e a orientação de dizer que não encontrou material nas fontes liberadas em vez de inventar.

Se a fonte for boa e estiver faltando, o agente pode usar `liberar_fonte` com o domínio e o motivo. Aparece um pedido de autorização no chat com os dois dados; só depois do seu "permitir" o domínio entra na lista. Sem canal de aprovação, a ferramenta recusa e manda liberar pelo painel.

### Tentativas bloqueadas

Toda tentativa barrada entra numa lista no disco, por domínio, com o endereço sem os parâmetros da URL. A caixa mostra essas tentativas e cada uma tem o botão **Liberar**. É o jeito de descobrir uma fonte boa que ficou de fora sem precisar procurar no chat.

**Atualizar** relê o arquivo. **Limpar lista** apaga o registro.

### O que a trava não cobre

- Só a leitura de página (`web_fetch`) e a leitura de imagem por endereço http passam pela lista. O terminal, o Node e outros plugins não são filtrados.
- O resultado de busca não é filtrado: ele serve de pista e o conteúdo só entra de uma página da lista.
- A trava vale só nas conversas da pasta. Em outra pasta, o agente continua como antes.

## Recursos do painel

- Um cartão por vez, com a resolução escondida.
- Leitura do painel pelo agente: `consultar_flashcards` responde o que vence hoje, como está um tema e qual matéria está mais fraca.
- Modo lacuna: esconda uma fórmula ou um trecho no enunciado com `[[...]]` e abra no botão na hora de responder.
- Campo opcional **Como eu resolvi**, relido na próxima revisão do mesmo cartão e enviado junto no destravar pelo chat.
- Data da prova com contagem regressiva, ritmo para zerar os pendentes e carga dos próximos sete dias.
- Evolução semanal do placar: cada tema mostra a semana passada, e a faixa de constância mostra esta semana.
- Exportar cartões em CSV, com o progresso de cada um, para abrir no Excel.
- Etiqueta com a tag do tema no cartão do dia.
- Dashboard de temas com barra de 0 a 5, acertos, erros e motivos por tema.
- Dica por questão em duas camadas, mostradas juntas no botão "Ver dicas" antes da resposta.
- Variação isomorfa pelo chat, com etiqueta no cartão filho e lista de variações prontas.
- Filtros por status e matéria, busca por tema ou pergunta, mescla de temas e drill-down dos cartões.
- Edição do texto de qualquer cartão e arquivamento com restauração.
- LaTeX nas perguntas, resoluções e dicas, com o KaTeX embarcado.
- Uma imagem por cartão, por arquivo ou colada no formulário.
- Mini-simulado cronometrado com os erros acumulados, misturando matérias.
- Alternativas clicáveis no cartão do dia, com correção, motivo do erro e as dicas preservadas.
- Simulado objetivo criado pelo chat, com todas as alternativas visíveis, correção e resumo.
- Quadro de anotações embaixo da questão para escrever com o dedo no celular, com desfazer, limpar e fechar.
- Diagnóstico de acerto por matéria, com a pior no resumo da seção Temas.
- Painel largo e centralizado no desktop, colado nas bordas no celular.
- Pedir ajuda antes ou depois de revelar, com a questão, o tema e os últimos erros já montados.
- Destravar no chat depois de errar, com o contexto do tema já montado.
- Três botões de motivo do erro depois da resposta: Lacuna, Conta e Enunciado.
- Teto de revisões por dia, ajustável no painel, com aviso de excedente e botão para liberar mais no dia.
- Aviso de cartão empacotado e seção "Precisam de reescrita".
- Adiar para amanhã, sem contar acerto nem erro.
- Desfazer a última resposta.
- Contagem de acertos e erros.
- Faixa de constância dos últimos 30 ou 60 dias, com volume diário e sequência ativa.
- Lista de perguntas futuras com botão para puxar uma específica para hoje.
- Botão de adiantar uma revisão e atalho para abrir o mini-simulado quando o dia está em dia.
- Dificuldades próprias, com ou sem o envio pelos chats.
- Lista de fontes de consulta editável, com bloqueio de leitura fora dela e registro das tentativas barradas.
- Três interruptores na página **Configurações do plugin**: envio pelas conversas, trava de fontes e pedido de liberação.
- Pasta de estudos configurável, com seletor de pasta e campo manual.
- Nome do vestibular configurável, exibido no topo do painel.
- Data da prova configurável, com contagem regressiva, ritmo dos pendentes e carga dos próximos sete dias.
- Backup manual: exporta o progresso em um arquivo JSON e importa de volta, também na página **Configurações do plugin**.
- Backup automático: retrato diário rotativo e cópia antes de migrar o formato do arquivo.
- Progresso no disco: o painel grava em um arquivo no computador, com o navegador como cópia de segurança.
- Sincronização entre aparelhos: computador e celular que abrem o mesmo DSH veem o mesmo progresso, atualizado a cada dez segundos.
- Botão "Configurações do plugin" no cabeçalho, que abre a página deste plugin no painel Plugins do DSH.

### Configurações do plugin

O botão "Configurações do plugin", no alto do painel, abre a página deste plugin no painel Plugins do DSH, a mesma que o dsh-context usa. Lá ficam o interruptor de ligar e desligar, a desinstalação e a seção de configurações deste plugin.

A seção de configurações tem os três interruptores que antes ficavam no painel:

- **Enviar dificuldades e resultados dos chats**: liga ou desliga o envio automático pelas conversas da pasta.
- **Consultar só as fontes de estudo**: liga ou desliga a trava de leitura. A lista de domínios continua no painel, em Fontes de consulta.
- **Permitir que o agente peça a liberação de um site**: deixa o agente pedir um domínio pelo chat, com a sua autorização.

Cada troca é gravada na hora, sem botão de salvar. Logo abaixo fica a **Pasta de estudos**: use **Escolher pasta** para abrir o seletor do sistema, ou digite o caminho e clique em **Salvar pasta**. As ferramentas de envio e a trava de fontes só valem nas conversas abertas dentro dessa pasta; conversas já abertas mantêm as ferramentas e a pasta nova vale para as próximas. Os botões **Pedir ajuda**, **Gerar variação inédita** e **Destravar no chat** também abrem a conversa nova dentro dessa pasta, agrupada nela na barra lateral. Deixar o campo vazio e salvar desliga as ferramentas, e as conversas geradas passam a ficar em "Sem pasta"; o painel continua funcionando.

Em **Nome do vestibular**, digite o nome que aparece no topo do painel, depois de "Revisão de erros do vestibular". Deixe vazio para usar só "vestibular".

Em **Data da prova**, escolha o dia no seletor de data. Deixe vazio para esconder a contagem regressiva e o bloco de ritmo.

No mesmo lugar ficam **Exportar progresso** e **Importar**, que guardam e restauram cartões, progresso, temas, constância, edições de texto, trocas de tag, cartões arquivados e lápides de tema em um arquivo JSON, e **Exportar cartões (CSV)**, que baixa uma linha por cartão com matéria, tema, tag, enunciado, resolução, dicas, degrau, acertos, erros, próxima revisão, sequência de erros, se está arquivado, as alternativas e a letra da correta. O CSV sai em UTF-8 com BOM, para abrir certo no Excel, e não substitui o backup: ele é para ler e conferir, não para voltar atrás.

A atualização do plugin aparece quando o DSH oferece uma versão mais nova; como este plugin está instalado por link da pasta local, hoje o DSH não tem versão para oferecer e o botão de atualizar não aparece. Para atualizar manualmente, use o Git na pasta do projeto e recarregue a página.

![Seção de configurações do plugin na página do bundle, com os três interruptores, a pasta de estudos, o nome do vestibular e o backup. Captura da 0.21.2, antes do campo de data e do botão de CSV.](docs/verificacao-0.21.2-configuracoes.png)

## Como os dados são guardados

O host do plugin grava o progresso em `~/.dsh/storages/dsh-flashcards/state.json` e as preferências em `~/.dsh/storages/dsh-flashcards/settings.json`. As tentativas barradas pela lista de fontes ficam em `~/.dsh/storages/dsh-flashcards/sources-blocked.json`. O navegador mantém uma cópia na chave `dsh-flashcards:v2`, usada quando o host não responde.

Cada cartão no progresso guarda o degrau, os acertos, os erros, a data da próxima revisão, a sequência de erros seguidos, os motivos contados e o dia da última resposta. O mesmo arquivo guarda o mapa de temas, com nível, acertos, erros e motivos por tag, as trocas de nome de tema, as lápides dos nomes antigos, as edições de texto por cartão, o mapa de cartões arquivados, o mapa de constância, que guarda os cartões revisados em cada dia, a **explicação escrita** de cada cartão e o **retrato semanal** do placar dos temas.

Os cartões próprios podem guardar também `alternativas` e `correta`, com o índice da alternativa certa começando em zero. São campos opcionais: cartões antigos sem eles continuam válidos e aparecem no fluxo de **Mostrar resposta**.

O retrato semanal é tirado na primeira gravação de cada semana e guarda o placar daquele momento. Comparar a semana passada com a de agora é o que alimenta a linha de evolução no painel. Ficam as 12 semanas mais recentes. Na fusão entre computador e celular, a mesma semana fica com o retrato mais antigo, que é a base mais honesta.

A migração da versão 3 para a 4 só acrescenta esses dois mapas vazios. Quem abrir um arquivo antigo não perde nada, e a evolução semanal começa a contar dali. Quando o arquivo vem de uma versão anterior, sem esse mapa, o painel monta os temas a partir das tags e do progresso dos cartões na primeira abertura, e a partir daí o nível gravado manda.

Na primeira abertura depois da renomeação, o progresso antigo de `~/.dsh/storages/revisor-de-erros/state.json` é copiado para a pasta nova. A pasta antiga não é apagada.

As regras de convivência:

- Ao abrir, o painel funde o que está no navegador com o que está no disco. O que existir dos dois lados sobrevive.
- Cada resposta e cada cartão novo é gravado pedindo ao host que funda com o disco. O painel não substitui mais o arquivo inteiro.
- A cada gravação, o arquivo anterior vira `state.bak.json`. Se o arquivo principal ficar ilegível, o backup é usado e o arquivo quebrado é guardado ao lado.
- A primeira gravação de cada dia deixa um retrato em `backups/diario-AAAA-MM-DD.json`. Ficam os 7 retratos mais recentes, cada um com o estado logo depois da primeira gravação daquele dia. Para uma cópia do agora, use Exportar progresso na página Configurações do plugin.
- Antes de trocar o formato do arquivo, por exemplo da versão 2 para a 3, o texto antigo é guardado em `backups/pre-migracao-<carimbo>.json`. Ficam as 3 cópias mais recentes. A migração roda na primeira leitura, então basta abrir o painel depois de atualizar.
- Antes de uma restauração, o estado atual é guardado em `backups/pre-restauracao-<carimbo>.json`, também com 3 cópias. O comando `restaurar --de <nome>` valida o arquivo, cria essa cópia e só então grava o estado restaurado.
- Backup que falha não trava a gravação: o plugin avisa no log e segue salvando o progresso. No modo "salvo no navegador" não existe backup automático, e o topo do painel avisa.
- Os formatos antigos (`revisor-de-erros:v1` e `revisor-de-erros:v2`) são lidos na primeira abertura e não são apagados.

A rota do painel usa a mesma sessão da interface do DSH: sem o cookie da interface, o host recusa a leitura e a gravação.

No topo do painel aparece onde está salvando: "salvo no disco", "salvo no navegador" ou "só nesta sessão", quando o navegador também recusa a cópia local.

## Computador e celular

Os dois aparelhos precisam abrir o mesmo DSH. Como o progresso fica no disco desse servidor, o arquivo é o mesmo para os dois.


O painel consulta a cada dez segundos e quando a aba volta ao foco um pulso leve no host. O primeiro pulso só registra os tokens como linha de base, porque o painel já carrega estado, preferências, simulado e fontes ao abrir. Depois disso, só quando o token de um arquivo muda ele busca o estado, as preferências, o simulado ou a lista de fontes correspondente. Se o outro aparelho respondeu um cartão, ele aparece aqui. Se uma conversa enviou uma dificuldade nova, o aviso diz isso. A gravação também passa pela fusão, então os dois aparelhos não se sobrescrevem. Uma falha passageira de gravação não desliga a sincronização: o canal que falhou continua pendente e a próxima checagem tenta de novo.

## Comando de linha

Útil para o agente e para conferir o estado sem abrir a página.

```
node scripts/state.mjs path
node scripts/state.mjs summary
node scripts/state.mjs temas
node scripts/state.mjs add --materia "Matemática" --tema "Porcentagem" \
  --tag "Matemática - Porcentagem" \
  --pergunta "Quanto é 20% de 150?" --resposta "30" \
  --dica "Vinte por cento é a quinta parte: divida por 5." \
  --dica2 "20% é 150 dividido por 5." \
  --causa conta
node scripts/state.mjs add --materia "Matemática" --tema "Combinatória" \
  --pergunta "Senha com 3 consoantes e 2 algarismos?" --resposta "..." \
  --dica2 "Comece pelas consoantes." --variacao q3
node scripts/state.mjs resultado --tag "Química orgânica - funções oxigenadas" \
  --acertos 2 --erros 1
node scripts/state.mjs nivel --tag "Óptica geométrica - espelho plano" --nivel 4
node scripts/state.mjs renomear --tag "Óptica geométrica - espelho plano" \
  --novo "Óptica - espelho plano"
node scripts/state.mjs mesclar --de "Óptica - espelhos" \
  --para "Óptica geométrica - espelho plano"
node scripts/state.mjs imagens
node scripts/state.mjs backups
node scripts/state.mjs restaurar --de diario-2026-12-10.json
node scripts/state.mjs respread --dry-run
node scripts/state.mjs respread
node scripts/state.mjs mode
node scripts/state.mjs mode on
node scripts/state.mjs mode off
```

O comando `summary` devolve o total de cartões, os que vencem hoje, os que cabem na fila de hoje, o excedente, as próximas revisões, os motivos, os temas e o diagnóstico por matéria. O comando `temas` lista só os temas, do mais fraco para o mais forte. O comando `add` grava uma dificuldade própria, com tag, duas dicas, motivo e cartão de origem da variação opcionais. O comando `resultado` aplica acertos e erros a um tema. O comando `nivel` corrige o nível de um tema à mão, para consertar um relato errado. O comando `renomear` troca o nome do tema e leva o nível junto. O comando `mesclar` junta dois temas com a mesma regra do painel. O comando `imagens` informa o que está em uso e o que sobrou no disco, sem apagar nada. O comando `respread` recalcula os vencimentos gravados pela escada nova, sem antecipar nenhuma revisão; com `--dry-run` ele só mostra o que mudaria. O comando `backups` lista os retratos diários, as cópias de pré-migração e as de pré-restauração, sem tocar em nada. O comando `restaurar --de <nome>` volta um desses arquivos, sempre guardando antes o estado atual; ele recusa nome desconhecido e caminho com `..`. O comando `mode` mostra ou muda o envio pelos chats.

### Reescrita da versão 0.7.0

A escada mudou na 0.7.0, então os cartões antigos foram recalculados uma vez. A regra: o que a escada nova manda esperar mais do que a data gravada recebe a data nova; o que já estava mais adiante fica como estava. No arquivo de exemplo da prova 2026, os cartões já acertados foram recalculados pela regra nova e os demais mantiveram a data. A operação é idempotente: rodar de novo não muda nada.

## Instalação

Numa instalação local do DSH, instale o diretório deste projeto como bundle:

```
Plugins > Add plugin > (pasta deste projeto)
```

Ou pelo agente, com `plugin_manager install_bundle` apontando para a pasta.

Depois de instalar, abra **Configurações do plugin** e escolha a **Pasta de estudos**. O projeto não traz pasta padrão. Sem pasta, o painel funciona, mas as conversas não enviam cartões.

Quem vem da versão `revisor-de-erros` precisa remover o bundle antigo antes de instalar este, para não ficarem duas abas iguais. O progresso é migrado sozinho. O host exige Node 24.9 ou mais novo, o mesmo piso do DSH.

## Desenvolvimento

O código-fonte fica em `src/`: `src/shared` guarda as regras puras usadas pelo host e pelo painel, `src/host` guarda disco, rotas e ferramentas do agente, `src/client` guarda o painel e `src/cli` guarda o comando de linha. Os arquivos `dist/index.js`, `dist/client.js` e `scripts/state.mjs` são gerados pelo build e ficam versionados para o DSH carregar o plugin direto da pasta.

Edite apenas os arquivos de `src/`. Valores ajustáveis compartilhados ficam em `config.json` e são validados uma vez na carga; um valor inválido interrompe o carregamento com o nome do campo.

```
npm install
npm run build
npm run typecheck
npm run agents
npm test
npm run check
```

`npm run build` gera a metade de host, o painel e o comando de linha. `npm run agents` atualiza os índices `AGENTS.md` das pastas. `npm run check` confere tipos, gera os artefatos, verifica os limites e os índices e roda toda a suíte.

Depois de alterar `src/client`, rode `npm run build` e recarregue a página. Depois de alterar `src/host`, `src/shared` ou `src/cli`, rode `npm run build` e desligue e ligue o plugin em Configurações > Plugins, porque a metade de host só é aplicada de novo nesse ciclo.

## Testes

```
npm test
```

Os testes cobrem a agenda (escada do acerto com sorteio fixo, erro por motivo, sequência de erros, teto diário e ordem da fila, com variação pendente na frente), a migração do formato antigo, a reescrita dos vencimentos, o backup manual e automático (retrato diário, rotação em 7, pré-migração, leitura que migra e falha de backup que não trava a gravação), a fusão entre aparelhos, o funcionamento das regras compartilhadas entre host e painel, a recuperação de arquivo quebrado, a trava entre processos, a autenticação da rota, o fuso horário, os identificadores, o modo de envio, o teto de revisões, as ferramentas do agente, o comando de linha, as dicas mostradas juntas num toque, a variação isomorfa (herança de tag, recusa de variação de variação e de pai inexistente), os construtores de prompt, a ponte com o chat com serviços falsos, a edição e o arquivamento por camada, a mescla de temas, os filtros e a busca, a divisão de LaTeX, as imagens (tipo por bytes, sha256, limites e rotas), o diagnóstico por matéria (inclusive resultado relatado sem cartão), o adiantamento de uma revisão (que pula cartão já respondido hoje), o desfazer que vence a fusão, o 413 sem nova tentativa, a restauração de backup, o foco visível, a constância (mapa diário, união entre aparelhos, sequência, janelas 30/60 e migração pelo último dia respondido), o mini-simulado (mistura, semente, relógio, resumo, filtros por área, matéria e foco, e treino livre sem gravar), o simulado criado pelo chat (validação das questões e alternativas, armazenamento separado, rota, ferramenta, correção e resumo, botão azul à esquerda do mini), a tela renderizada e os temas (chave canônica, subida e descida do nível, motivos, semente, fusão, ranking, tag no cartão, troca de nome com nível preservado e as duas ferramentas), a consulta do painel (resumo, fila, tema exato e aproximado, diagnóstico, limite de linhas e nenhuma gravação), o modo lacuna (divisão do enunciado, marcador vazio, sem fechamento, fórmula entre cifrões e o botão no cartão do dia), a explicação escrita (limite, texto vazio, fusão pela mais nova, presença no destravar e migração), o retrato semanal (semana ISO na virada do ano, uma gravação por semana, doze semanas, fusão pelo carimbo mais antigo e a conta da evolução), a data da prova (validação, contagem no cabeçalho, ritmo e carga dos sete dias) e o CSV (BOM, escape de aspas, vírgula e quebra de linha).

## Limitações

- A sincronização vale para aparelhos que abrem o mesmo DSH. Não há conta na nuvem nem sincronização fora dele.
- O envio automático depende de o agente decidir chamar a ferramenta. Ele recebe a instrução, mas não é uma captura da conversa.
- A ferramenta só existe nas conversas que já estavam abertas no momento em que o plugin foi instalado, ou nas abertas depois. Conversas antigas retomadas depois passam a ter a ferramenta quando o plugin é ligado de novo.
- A edição é uma camada por cima: o texto original do cartão de base continua no código, e a edição vence na tela e na fusão. O cartão editado ganha um selo discreto.
- Mesclar temas não tem desfazer. A confirmação mostra o resultado antes de aplicar.
- Arquivar não apaga o cartão e não libera o histórico; para sumir de vez, remova um cartão próprio.
- Os filtros da dashboard são só da tela e voltam ao estado neutro ao recarregar.
- É uma imagem por cartão. Não há galeria, recorte ou mais de uma figura.
- Nenhum backup, manual ou automático, leva os bytes das imagens. Para guardar tudo, copie também a pasta `images` do armazenamento do plugin.
- O backup automático existe só no modo disco. No modo "salvo no navegador" não há retrato diário nem pré-migração, e o topo do painel avisa.
- O retrato diário é o primeiro do dia: duas respostas dadas depois dele não aparecem nesse arquivo. Para uma cópia do agora, use Exportar progresso na página Configurações do plugin.
- O mapa de constância conta cartões distintos por dia e é aditivo. Desfazer uma resposta não apaga a marca do dia, e remover um cartão também não.
- As marcas de constância começam na versão 0.12.0. Antes disso o estado só sabia o último dia respondido de cada cartão, então o mapa migrado começa nesse dia.
- A faixa usa o alternador 30/60 só para a sessão aberta; recarregar volta para 30 dias.
- Os filtros do mini-simulado valem só para a sessão aberta e não ficam gravados no disco.
- O agente no chat não envia imagem: a imagem entra pelo formulário ou pela edição.
- A explicação guarda só a última frase escrita de cada cartão, não o histórico de todas as revisões.
- Desfazer uma resposta devolve a agenda e o placar, mas não apaga a explicação nem o retrato da semana, pela mesma razão que a constância é aditiva.
- O retrato semanal começa na versão 0.22.0: as semanas anteriores a ela não existem e não são reconstruídas.
- A consulta pelo chat depende de o agente chamar a ferramenta. Se a chamada não acontecer, ele não inventa número, mas também não responde.
- O CSV é só de saída. Para restaurar, o caminho continua sendo o backup em JSON.
- A data da prova é informativa: ela não remarca cartões nem muda o teto diário.
- A lacuna é manual. O plugin não escolhe sozinho o que esconder, e o trecho escondido continua na resolução.
- A carga dos próximos sete dias usa os vencimentos gravados. Responder, adiantar ou adiar muda a carga na próxima leitura.
- O KaTeX cobre LaTeX de vestibular, mas não é um renderizador de markdown completo. Listas, tabelas e links no cartão continuam texto simples.
- O mini-simulado não fica salvo no estado; recarregar a página no meio perde a bateria.
- A tentativa do simulado criado pelo chat também fica só na memória; recarregar reinicia. As questões ficam guardadas em `simulado-custom.json` até o chat criar outro simulado; os cartões criados pelas questões erradas ficam no estado normal e sobrevivem ao recarregamento.
- O simulado criado pelo chat é único por vez, não tem cronômetro e não aceita imagens. O arquivo do simulado não entra no backup JSON do progresso; os cartões criados pelas questões erradas entram como qualquer cartão.
- O simulado não tem cronômetro global da prova nem correção da resposta escrita.
- O diagnóstico por matéria usa o placar dos temas, que inclui os resultados relatados, e não é um histórico por data.
- A restauração de backup é pelo comando de linha; o painel não tem botão de restaurar.
- A cópia local do navegador pode falhar (modo privado ou cota cheia); o topo do painel avisa quando o progresso está só na memória da aba.
- Pular um item do simulado não penaliza o cartão, só o resumo.
- A variação depende de uma conversa e do modelo. Se o agente não registrar, nada entra no painel: o painel só recebe o que passa pela ferramenta.
- A variação é uma revisão normal: conta no teto do dia e move o nível do tema, inclusive para baixo quando você erra.
- As pistas são duas camadas fixas. Não há uma terceira camada nem geração de pista na hora.
- O painel não guarda a resposta escrita à mão. Por isso o "Destravar no chat" começa pedindo que você conte o que respondeu.
- O quadro de anotações é só da sessão aberta e não é gravado no disco. Recarregar a página apaga o desenho. O conteúdo só é apagado automaticamente ao trocar de questão se **Limpar ao trocar de questão** estiver pressionado; sem isso, use **Limpar quadro**.
- "Pedir ajuda", "Gerar variação inédita" e "Destravar no chat" criam sessões de conversa no DSH, dentro da Pasta de estudos configurada. Elas ficam na lista até você arquivar.
- O teto diário conta cartões respondidos, não toques: dois erros no mesmo cartão no mesmo dia contam uma revisão, mas somam dois motivos.
- O botão "Liberar mais 5 hoje" vale só para a sessão aberta. Recarregar a página devolve o teto normal.
- Adiantar uma revisão grava a data de hoje no cartão, então depois de recarregar com o teto cheio ele aparece pelo botão "Liberar mais 5 hoje", não sozinho.
- "Responder agora" em Perguntas futuras muda a data daquela pergunta para hoje. Responder ou adiar depois segue a regra normal; não existe um modo de apenas ler sem mexer na agenda.
- O adiantamento atualiza o carimbo de mudança do cartão, que é o que o faz sobreviver à fusão. Uma resposta dada em outro aparelho entre a leitura e a gravação pode ser sobrescrita; o painel relê o disco antes de aplicar para reduzir essa janela.
- O resumo do treino livre não é guardado: fechar ou recarregar o painel apaga o resultado da bateria.
- Não existe teto separado para cartões novos. Uma prova inteira cadastrada de uma vez entra na mesma cota dos vencidos.
- A distribuição de motivos inclui o diagnóstico das questões cadastradas pela conversa, por isso a soma pode ser maior que a contagem de erros do tema.
- Um lote relatado com `registrar_resultado` não recebe motivo. Só o erro respondido no painel e a dificuldade cadastrada com causa entram na distribuição.
- O nível por tema é um placar de estudo, separado da agenda de cada cartão.
- Guardamos o nível e os contadores por tema, não o histórico de cada resposta.
- As tags das 11 questões de base nascem no código, mas o nome pode ser trocado pela dashboard; a troca fica guardada no estado.
- O nome do tema pode ser editado na dashboard e vale para todas as questões dele. Editar a tag de uma questão isolada, sem renomear o tema, ainda não é possível.
- Um relato com tag escrita de um jeito muito diferente do existente cria um tema novo. O agente recebe a lista de temas para evitar isso.
- O arquivo fica no computador. Para guardar fora dele, use Exportar progresso na página Configurações do plugin ou copie o JSON.
- Os 11 cartões de base continuam fixos no código. Para acrescentar, use o formulário, o comando `add` ou uma conversa.
- As dicas das 11 questões de base são texto fixo, escrito a partir da prova 2026. Elas não são geradas na hora e não se adaptam ao erro de cada revisão.
- A dica de um cartão novo depende de o agente lembrar de enviá-la ou de você preencher no formulário. Sem dica, o cartão funciona igual, só não mostra o botão "Ver dicas".
- O carimbo de horário de cada resposta vem do relógio do aparelho. Dois relógios muito diferentes podem fazer uma resposta antiga parecer mais nova.
- Importar um backup restaura os cartões e o progresso do arquivo, mas respostas mais recentes feitas neste aparelho continuam valendo.
- O fuso usado para decidir o dia é `America/Sao_Paulo` por padrão. Para mudar, ajuste `timeZone` no patch do plugin ou `DSH_FLASHCARDS_TZ` no comando de linha.
- A lista de fontes barra a leitura de página feita pela ferramenta `web_fetch` e a leitura de imagem por endereço http. Comando no terminal, código no Node e outros plugins não passam pela trava. O prompt proíbe o contorno, mas isso não é barreira técnica.
- O resultado de busca não passa pela lista. Ele volta como pista e o conteúdo só pode ser lido de uma página liberada.
- A lista de fontes é uma preferência do host: vale para todos os aparelhos que abrem este DSH, não só para o navegador onde foi editada.
- A liberação pelo chat depende de um canal de aprovação. Em sessão sem canal, `liberar_fonte` falha fechada e resta liberar pelo painel.
- A checagem da URL acontece antes da leitura. Os provedores deste perfil recusam redirecionamento entre origens diferentes, então a página final fica no mesmo domínio pedido. Se outro provedor for escolhido no futuro, a checagem pode precisar de revisão.
- O plugin não faz login e não abre site por conta própria. Quem lê páginas é o agente do DSH, e só depois da liberação da lista.
