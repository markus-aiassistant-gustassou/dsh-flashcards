# Fontes de consulta: plano de implementação

**Data:** 2026-12-10
**Versão entregue:** 0.14.0

**Objetivo:** o plugin dsh-flashcards passa a valer como plugin da pasta de estudos também na consulta à internet. Nas conversas abertas dentro de `/caminho/da/pasta/de/estudos`, o agente só abre páginas de uma lista de domínios liberados, recebe um erro claro quando tenta outra coisa e pode pedir autorização para incluir um site novo. A lista é editável no painel.

**Arquitetura:** a preferência mora em `settings.json`, junto de `submitFromChats` e do teto diário. A regra de domínio é um módulo puro (`lib/sources.js`) e o registro de tentativas barradas é outro (`lib/sources-log.js`). O host registra, no contexto de cada agente da pasta, um `tools.guard` que barra a leitura fora da lista, um ouvinte de `tools/pre-execute` que pede aprovação para `liberar_fonte`, e uma seção de prompt independente do envio de cartões. O painel ganha a caixa Fontes de consulta. A metade de cliente não importa módulo, então a lista chega pelo `GET /settings` e as tentativas pelo `GET /sources`.

**Stack:** JavaScript puro, React via `require('react')`, `node --test`.

## Decisões

- **Trava no código, não só no prompt.** O guard do DSH é chamado antes da ferramenta executar e devolve o motivo da recusa. É o único ponto que prende de fato.
- **Não substituir o `web_fetch`.** A ferramenta nativa já converte HTML, limita tamanho e segue só redirecionamento da mesma origem. Um leitor próprio trocaria essa manutenção por uma comparação de domínio.
- **Redirecionamento já coberto.** Os provedores de leitura deste perfil (o `http` nativo e o `g1-clean-fetch`) recusam redirecionamento entre origens diferentes. A checagem antes da chamada basta.
- **Liberação com aprovação.** `liberar_fonte` declara `ask` em `tools/pre-execute`; o cartão mostra domínio e motivo, e a gravação só acontece depois do "permitir". Sem canal de aprovação, a ferramenta falha fechada.
- **Resultado de busca não é filtrado.** Não há provedor de busca neste perfil, e a ferramenta nativa não deixa reescrever a lista de resultados. O prompt trata resultado como pista e o conteúdo só é lido de página liberada.
- **Lista vazia é permitida.** Fechar tudo por um tempo é uma decisão legítima. Arquivo de preferências quebrado volta para a lista do documento.

## Modelo de dados

`settings.json` ganha três campos aditivos:

```
{
  submitFromChats: true,
  timeZone: 'America/Sao_Paulo',
  dailyLimit: 8,
  sourcesEnabled: true,
  allowedDomains: ['exemplo.com.br', 'outro.com.br', ...],
  allowSourceRequests: true,
  updatedAt: '...'
}
```

`sources-blocked.json`, separado porque é registro e não preferência:

```
{
  version: 1,
  entries: [
    { host: 'google.com', url: 'https://google.com/busca', count: 2, firstAt: '...', lastAt: '...' }
  ]
}
```

A URL do registro perde query e fragmento, para não arquivar termo de busca. A lista é limitada a 60 hosts, mais recentes primeiro, e a rota esconde o host que já está em `allowedDomains`.

## Mudanças

### `lib/sources.js` (novo)

- `DEFAULT_ALLOWED_DOMAINS` com os 14 domínios do documento.
- `normalizeDomain`: aceita URL colada ou domínio, usa `new URL()` para obter o host em punycode e minúsculas, tira ponto final. Recusa vazio, espaço, asterisco, sem ponto, sufixo genérico (`br`, `com.br`, ...), porta, usuário e senha.
- `parseAllowedDomains`: normaliza, remove repetidos, preserva a ordem, recusa item não string e lista acima de 60.
- `isAllowedHost` e `isAllowedUrl`: correspondência exata ou subdomínio, nunca `includes`, protocolo só http/https.
- `describeAllowed`: texto curto para mensagens, com contagem do resto.

### `lib/sources-log.js` (novo)

- `recordBlocked`, `readBlocked`, `clearBlocked`, `sanitizeUrl`.
- Trava e escrita atômica de `lib/fs-util.js`, tolerante a arquivo ausente, quebrado ou de formato antigo.
- Repetir o mesmo host soma a contagem e move a linha para o topo.

### `lib/settings.js`

- Três campos novos, leitura sincrona, validação na leitura e na gravação.
- Setters `setSourcesEnabled`, `setAllowSourceRequests`, `setAllowedDomains`.
- `persist` revalida a lista vinda do disco, para edição manual estragada não virar texto no lugar de lista.

### `index.js`

- `sourcesPrompt(settings)`: seção `flashcards:fontes`, ordem 4001, independente de `submitFromChats`.
- `blockedMessage(settings)`: mensagem de recusa com a lista permitida e o caminho de liberação.
- `makeSourcesGuard`: roda só em `web_fetch` e em `modlens_read_image` com URL http; desligado no painel, deixa passar; registra a tentativa sem esperar.
- `makeSourceRequestGate`: valida o domínio (inválido vira `deny`), deixa passar o já liberado e devolve `ask` para domínio novo.
- `makeSourceTool`: `liberar_fonte`, com `dominio` e `motivo`, disponível quando a trava e o pedido estão ligados.
- Guard, ouvinte e ferramenta entram no efeito de `attach`, então desligar o plugin não deixa nada preso.

### `lib/route.js`

- `POST /settings` aceita os três campos novos, com 400 e motivo por entrada inválida.
- `GET /sources` devolve as tentativas ainda fora da lista.
- `POST /sources/clear` apaga o registro.

### `client.js`

- Estados novos no fim da lista de `useState`, para não mudar os índices do arnês de renderização.
- Caixa Fontes de consulta abaixo do envio pelos chats: interruptor, chips com remover, campo de adicionar, interruptor de pedido pelo chat, tentativas bloqueadas com "Liberar", "Atualizar" e "Limpar lista".
- Toda gravação usa a resposta do servidor como fonte da verdade.

## Casos de borda

- Arquivo de preferências quebrado: padrão do documento, trava ligada.
- Lista vazia: toda leitura barrada, com mensagem própria no prompt, no guard e no painel.
- Domínio já liberado pedido pelo agente: responde "já está liberado" e não abre cartão de aprovação.
- Domínio inválido pedido pelo agente: recusa com o motivo, sem gravar e sem cartão.
- Sem canal de aprovação: `liberar_fonte` falha fechada e manda ao painel.
- Falha ao gravar o registro: silenciosa, a recusa continua valendo.
- Leitura de imagem por caminho local: não passa pela checagem.
- Duas abas: cada gravação relê o disco antes de gravar, como as outras preferências.

## Critérios de aceitação

- Em conversa na pasta, `web_fetch` fora da lista falha com a lista permitida; domínio da lista funciona.
- Fora da pasta, nada muda.
- Desligar a trava no painel libera a próxima leitura sem religar o plugin.
- `liberar_fonte` só grava depois de aprovação aceita; recusado não entra.
- O painel lista, adiciona e remove domínios, mostra tentativas e libera uma com um clique.
- `npm test` verde, sem regressão nos testes anteriores.
- README, DESIGN e este plano atualizados; versão 0.14.0; commit publicado com hashes iguais.

## Limites conhecidos

- Só `web_fetch` e a leitura de imagem por URL passam pela trava. Terminal, Node e outros plugins não são filtrados.
- Resultado de busca não é filtrado.
- A checagem acontece na URL pedida, contando com a recusa de redirecionamento entre origens dos provedores deste perfil.
- A liberação vale para aquela inclusão. Não existe aprovação permanente fora da lista.

## O que fica

- Ferramenta de busca filtrada pela lista, se um provedor de busca for configurado.
- Trava para outras ferramentas de rede que venham a existir.
- Data e hora de cada tentativa no painel, se o registro crescer.
