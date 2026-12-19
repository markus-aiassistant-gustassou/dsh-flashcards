# src/shared

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `anotacoes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asObject` | 67-70 | `value: unknown` | Função auxiliar `asObject`. |
| `contador` | 73-77 | `value: unknown` | Função auxiliar `contador`. |
| `limparTexto` | 86-94 | `value: unknown` | Texto em uma linha visivel, com no maximo dois paragrafos. A explicacao e |
| `normalizeExplicacao` | 100-106 | `value: unknown` | Função auxiliar `normalizeExplicacao`. |
| `normalizeExplicacoes` | 112-122 | `raw: unknown` | Função auxiliar `normalizeExplicacoes`. |
| `compareExplicacoes` | 125-129 | `a: Explicacao, b: Explicacao` | Função auxiliar `compareExplicacoes`. |
| `mergeExplicacoes` | 139-157 | `local: unknown, remote: unknown` | A explicacao mais nova vence. No mesmo carimbo, o texto maior vence, para a |
| `comExplicacao` | 169-180 | `explicacoes: unknown, cardId: unknown, texto: unknown, at: unknown` | Grava a explicacao do cartao. Texto vazio nao apaga a anterior: responder |
| `semanaDe` | 189-203 | `dateISO: unknown` | Semana ISO da data, no formato `AAAA-Snn`. Datas fora do calendario devolvem |
| `temaContagens` | 211-221 | `themes: unknown` | Retrato do placar dos temas: so os acumulados que a comparacao precisa. |
| `normalizeSemanas` | 227-251 | `raw: unknown` | Função auxiliar `normalizeSemanas`. |
| `mergeSemanas` | 263-295 | `local: unknown, remote: unknown` | Para a mesma semana vale o retrato mais antigo, que e o mais perto do comeco. |
| `comRetratoSemanal` | 307-320 | `semanas: unknown, today: unknown, themes: unknown, at: unknown` | Grava o retrato da semana corrente, se ele ainda nao existe. A primeira |
| `evolucaoSemanal` | 331-374 | `semanas: unknown, today: string, themes: unknown` | Diferenca do placar entre a semana passada e esta. Tudo o que desceu (tema |

### `base-cards.ts`

Sem funções nomeadas.

### `card-alternativas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `textoDaAlternativa` | 21-31 | `valor: unknown` | Função auxiliar `textoDaAlternativa`. |
| `normalizarAlternativas` | 41-57 | `alternativas: unknown, correta: unknown` | Lê alternativas estruturadas de um cartão. Qualquer dado fora do formato |
| `separarAlternativasLegadas` | 68-101 | `pergunta: unknown, resposta: unknown` | Converte o cartão antigo gerado pelo Simulado, em que o bloco `A) ...` até |
| `normalizarCamposDeAlternativas` | 113-127 | `item: Record<string, unknown>, pergunta: string, resposta: string, id: string` | Lê as alternativas de um cartão em qualquer um dos formatos conhecidos. |

### `causas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `toCount` | 21-24 | `value: unknown` | Função auxiliar `toCount`. |
| `emptyCausas` | 27-29 | `none` | Contadores zerados, sempre na mesma ordem de chaves. |
| `toCausas` | 37-42 | `value: unknown` | Le os contadores de qualquer valor conhecido, zerando o que nao serve. |
| `normalizeCause` | 48-52 | `value: unknown` | Função auxiliar `normalizeCause`. |
| `causeTotal` | 60-65 | `causas: unknown` | Soma dos motivos registrados. |

### `config.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `fail` | 79-81 | `path: string, message: string` | Função auxiliar `fail`. |
| `objectAt` | 84-88 | `parent: Record<string, unknown>, key: string, path: string` | Função auxiliar `objectAt`. |
| `positiveInteger` | 90-96 | `parent: Record<string, unknown>, key: string, path: string, min = 1` | Função auxiliar `positiveInteger`. |
| `positiveList` | 98-107 | `parent: Record<string, unknown>, key: string, path: string` | Função auxiliar `positiveList`. |
| `nonEmptyTextList` | 109-118 | `parent: Record<string, unknown>, key: string, path: string` | Função auxiliar `nonEmptyTextList`. |
| `requireOption` | 120-122 | `list: readonly number[], value: number, path: string` | Função auxiliar `requireOption`. |
| `parseConfig` | 125-240 | `value: unknown` | Valida um objeto no formato de config.json e devolve a configuracao congelada. |

### `daily.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asObject` | 29-32 | `value: unknown` | Função auxiliar `asObject`. |
| `toISODay` | 38-40 | `value: unknown` | Função auxiliar `toISODay`. |
| `normalizeDaily` | 49-67 | `raw: unknown` | Le o mapa de qualquer formato conhecido: chave invalida sai, id repetido |
| `mergeDaily` | 77-90 | `local: unknown, remote: unknown` | Une dois mapas sem duplicar nada. Serve para juntar PC e celular e para |
| `comRevisao` | 101-108 | `daily: unknown, today: unknown, cardId: unknown` | Acrescenta o cartao no dia. Devolve um mapa novo, com os dias antigos |
| `dailyFromProgress` | 117-130 | `progress: unknown` | Primeira carga depois da versao 2: cada registro sabe apenas o ultimo dia em |

### `logic-agenda.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isValidTimeZone` | 42-50 | `zone: unknown` | Função auxiliar `isValidTimeZone`. |
| `isDateLike` | 52-56 | `value: unknown` | Função auxiliar `isDateLike`. |
| `todayISO` | 66-81 | `timeZone: unknown = DEFAULT_TIME_ZONE, now: unknown = new Date()` | Data de hoje no fuso escolhido, nunca no fuso do processo. O servidor roda |
| `addDays` | 84-90 | `iso: string, days: number` | Função auxiliar `addDays`. |
| `dayNumber` | 93-96 | `iso: string` | Numero de dias entre duas datas ISO, sem depender do fuso do processo. |
| `toStage` | 98-102 | `value: unknown` | Função auxiliar `toStage`. |
| `toISODate` | 104-106 | `value: unknown` | Função auxiliar `toISODate`. |
| `normalizeRecord` | 118-147 | `rec: unknown` | Um registro de cartao. A ordem das chaves e a mesma nas duas metades, porque |
| `answerDay` | 150-152 | `iso: string` | Função auxiliar `answerDay`. |
| `isDue` | 154-157 | `rec: unknown, today: string` | Função auxiliar `isDue`. |
| `allCards` | 174-184 | `state: unknown, options: { includeHidden?: boolean } = {}` | Todos os cartoes: base mais os proprios, com as camadas de arquivamento e |
| `dueIds` | 186-189 | `state: unknown, today: string` | Função auxiliar `dueIds`. |
| `upcoming` | 191-204 | `state: unknown, today: string` | Função auxiliar `upcoming`. |
| `totals` | 206-216 | `state: unknown` | Função auxiliar `totals`. |
| `hashSeed` | 223-229 | `text: string` | Função auxiliar `hashSeed`. |
| `fuzzDays` | 238-241 | `seed: string, base: number` | Desvio em dias, de 0 ate um teto que cresce com o intervalo. Curto espalha |
| `intervalFor` | 250-254 | `stage: unknown, cardId: string, today: string` | Intervalo ate a proxima revisao, dado o degrau atual do cartao. |
| `causeStageLoss` | 257-262 | `stage: unknown, cause: unknown` | Etapa depois do erro: a lacuna conceitual e a que mais pesa. |
| `errorDays` | 265-268 | `cause: unknown` | Dias ate voltar depois do erro. |
| `nextDueFor` | 279-282 | `prev: unknown, ok: boolean, cause: unknown, cardId: string, today: string` | Data de volta depois de uma resposta. |
| `nextRecord` | 300-332 | `prev: unknown, input: NextRecordInput` | Registro novo depois de acertar ou errar. O motivo so entra no erro, e o |
| `snoozeRecord` | 341-354 | `prev: unknown, today: string, at?: unknown` | Adiar muda so a data. Nao conta acerto, erro, motivo nem revisao feita. |
| `adiantarRecord` | 366-373 | `prev: unknown, today: string, at?: unknown` | Puxa a proxima revisao para hoje sem responder nada. O carimbo `at` muda |
| `isLeech` | 377-379 | `rec: unknown` | Função auxiliar `isLeech`. |
| `dominantCause` | 382-393 | `rec: unknown` | O motivo que mais aparece no cartao, ou vazio. |

### `logic-dashboard.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `reviewsToday` | 17-24 | `progress: unknown, today: string` | Quantos cartoes ja foram respondidos no dia. Sai do proprio estado: cada |
| `toLimit` | 26-30 | `value: unknown` | Função auxiliar `toLimit`. |
| `constancia` | 65-92 | `daily: unknown, today: string, options: ConstanciaOptions = {}` | Le a faixa de constancia: volume de cartoes revisados por dia e a sequencia |
| `themeLevel` | 94-98 | `themes: ThemeMap, card: Card` | Função auxiliar `themeLevel`. |
| `queueForToday` | 111-133 | `progress: unknown, cards: unknown, themes: unknown, today: string, limit?: unknown` | Os cartoes que cabem hoje, na ordem em que devem aparecer: mais atrasado |
| `themeRanking` | 165-224 | `themes: unknown, cards: unknown, progress: unknown, today: string` | Os temas do mais fraco para o mais forte. O nível manda, depois a quantidade |
| `totalCausas` | 227-233 | `themes: unknown` | Soma as causas de todos os temas. |
| `summarize` | 235-294 | `state: unknown, today: string, options: { limit?: unknown } = {}` | Função auxiliar `summarize`. |
| `diagnosticoPorMateria` | 315-340 | `cards: unknown, progress: unknown, today: string` | Agrupa acertos e erros por materia. A taxa sai dos contadores dos cartoes, |
| `diagnosticoCompleto` | 351-388 | `state: unknown, today: string` | Diagnostico por materia que inclui os resultados relatados ao agente. |

### `logic-respread.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `localDayOf` | 12-17 | `iso: unknown, zone: string, fallback: string` | Dia local de um carimbo ISO. |
| `answerDay` | 19-21 | `iso: string` | Função auxiliar `answerDay`. |
| `respread` | 37-84 | `state: unknown, options: { zone?: unknown; today?: unknown } = {}` | Recalcula `nextDue`, `streak`, `causas` e `answeredOn` dos registros |

### `logic-simulado.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `semAcento` | 19-25 | `texto: unknown` | Compara materia sem acento e sem caixa: "matematica" casa "Matemática". |
| `areaDaMateria` | 33-41 | `materia: unknown` | Area da materia. Devolve vazio para materia ausente e "Outras" para o que |
| `materiasDaArea` | 49-51 | `area: unknown` | Materias de uma area, na ordem do mapa. Serve para os chips da tela. |
| `mulberry32` | 54-63 | `semente: unknown` | Gerador deterministico pequeno; a semente fixa permite testar a bateria. |
| `sorteio` | 56-62 | `none` | Função auxiliar `sorteio`. |
| `embaralhar` | 66-75 | `lista: readonly T[], sorteio: () => number` | Copia embaralhada com Fisher-Yates, usando o sorteio injetado. |
| `toQuantidade` | 77-81 | `value: unknown` | Função auxiliar `toQuantidade`. |
| `montarSimulado` | 121-196 | `cards: unknown, progress: unknown, options: SimuladoOptions = {}` | Monta a bateria com os erros acumulados, alternando materias: ordena as |
| `ticSimulado` | 204-210 | `simulado: unknown` | Um segundo do relogio. Devolve null quando o item nao esta correndo; quando |
| `segundosUsados` | 213-218 | `simulado: unknown` | Segundos gastos no item atual ou no ultimo revelado. |
| `resumirSimulado` | 226-283 | `simulado: unknown, cards: unknown` | Resumo da bateria: totais, tempo, taxa por materia e a lista de itens. |

### `logic.ts`

Sem funções nomeadas.

### `merge-normalize.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `emptyState` | 38-54 | `none` | Função auxiliar `emptyState`. |
| `normalizeProgress` | 59-70 | `raw: unknown` | Função auxiliar `normalizeProgress`. |
| `normalizeCards` | 75-113 | `raw: unknown` | Função auxiliar `normalizeCards`. |
| `normalizeDeleted` | 118-130 | `raw: unknown` | Função auxiliar `normalizeDeleted`. |
| `normalizeState` | 139-178 | `raw: unknown` | Le qualquer formato conhecido sem descartar o que ja existe. |

### `merge-ops.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `compareText` | 29-32 | `left: string, right: string` | Função auxiliar `compareText`. |
| `compareRecords` | 34-59 | `a: ProgressRecord, b: ProgressRecord` | Função auxiliar `compareRecords`. |
| `cardKey` | 61-67 | `card: Card` | Função auxiliar `cardKey`. |
| `compareCards` | 69-77 | `a: Card, b: Card` | Função auxiliar `compareCards`. |
| `mergeProgress` | 83-106 | `local: unknown = {}, remote: unknown = {}` | Função auxiliar `mergeProgress`. |
| `mergeCards` | 113-134 | `local: unknown, remote: unknown, deleted: unknown` | Função auxiliar `mergeCards`. |
| `mergeDeleted` | 140-150 | `local: unknown, remote: unknown` | Função auxiliar `mergeDeleted`. |
| `mergeStates` | 158-191 | `local: unknown, remote: unknown` | Funde dois estados do mesmo jeito, qualquer que seja a ordem. |
| `semRestos` | 170-174 | `map: Record<string, T>` | Função auxiliar `semRestos`. |
| `contentKey` | 198-248 | `state: unknown` | Compara conteudo sem depender da ordem das chaves. |

### `merge.ts`

Sem funções nomeadas.

### `overrides.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asObject` | 55-58 | `value: unknown` | Função auxiliar `asObject`. |
| `texto` | 61-71 | `value: unknown, max: number` | Função auxiliar `texto`. |
| `carimbo` | 74-76 | `value: unknown` | Função auxiliar `carimbo`. |
| `normalizeImage` | 85-103 | `raw: unknown` | Metadados da imagem. O conteudo mora no disco do plugin; o estado guarda |
| `normalizeEdit` | 109-123 | `raw: unknown` | Função auxiliar `normalizeEdit`. |
| `normalizeEdits` | 129-139 | `raw: unknown` | Função auxiliar `normalizeEdits`. |
| `chaveOrdenada` | 142-144 | `edit: CardEdit` | Função auxiliar `chaveOrdenada`. |
| `mergeEdits` | 154-173 | `local: unknown, remote: unknown` | Fusao par a par: vence o carimbo mais novo. No empate, o texto maior na |
| `applyEdits` | 183-203 | `cards: unknown, edits: unknown` | Aplica as edicoes por cima dos cartoes. Cartao sem edicao volta igual, e |
| `normalizeHidden` | 209-223 | `raw: unknown` | Função auxiliar `normalizeHidden`. |
| `mergeHidden` | 230-249 | `local: unknown, remote: unknown` | Função auxiliar `mergeHidden`. |
| `isHidden` | 256-262 | `hidden: unknown, cardId: string` | Função auxiliar `isHidden`. |
| `setHidden` | 273-283 | `hidden: unknown, cardId: unknown, oculto: unknown, at: unknown` | Devolve um mapa novo com o cartao arquivado ou restaurado. |
| `hiddenCount` | 291-294 | `hidden: unknown` | Quantos cartoes estao arquivados agora. |

### `reconhecimento.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `limparTextoReconhecido` | 14-28 | `value: unknown, maximo: number` | Função auxiliar `limparTextoReconhecido`. |

### `sessao-painel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `documentoVazioSessao` | 137-139 | `none` | Documento vazio, sem nenhuma seção. |
| `carimboDe` | 141-143 | `bruto: Record<string, unknown>` | Função auxiliar `carimboDe`. |
| `numeroLimitado` | 145-148 | `value: unknown, minimo: number, teto: number, fallback: number` | Função auxiliar `numeroLimitado`. |
| `textoDe` | 150-152 | `value: unknown` | Função auxiliar `textoDe`. |
| `normalizarRespostaMini` | 154-163 | `bruto: unknown` | Função auxiliar `normalizarRespostaMini`. |
| `normalizarMini` | 165-194 | `bruto: unknown` | Função auxiliar `normalizarMini`. |
| `normalizarSecaoMini` | 196-199 | `bruto: unknown` | Função auxiliar `normalizarSecaoMini`. |
| `normalizarTentativa` | 201-220 | `bruto: unknown` | Função auxiliar `normalizarTentativa`. |
| `normalizarSecaoCustom` | 222-232 | `bruto: unknown` | Função auxiliar `normalizarSecaoCustom`. |
| `pontoNormalizado` | 234-242 | `bruto: unknown` | Função auxiliar `pontoNormalizado`. |
| `normalizarTracos` | 244-264 | `bruto: unknown, limites: LimitesSessao` | Função auxiliar `normalizarTracos`. |
| `normalizarSecaoQuadro` | 266-278 | `bruto: unknown, limites: LimitesSessao` | Função auxiliar `normalizarSecaoQuadro`. |
| `normalizeSessaoPainel` | 287-295 | `raw: unknown, limites: LimitesSessao` | Valida um retrato de sessão vindo de fora, seção por seção. |
| `secaoMaisNova` | 297-301 | `local: T \| null, remoto: T \| null` | Função auxiliar `secaoMaisNova`. |
| `fundirSessaoPainel` | 310-322 | `local: SessaoPainelDocumento \| null, remoto: SessaoPainelDocumento \| null` | Funde dois retratos escolhendo a seção mais nova de cada uma. |

### `simulado-custom.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `texto` | 27-56 | `value: unknown, label: string, max: number, opcoes: { obrigatorio: boolean; umaLinha?: boolean; prefixo?: string }` | Função auxiliar `texto`. |
| `parseSimuladoCustomInput` | 65-106 | `raw: unknown` | Confere o pacote inteiro antes de gravar. O menor erro derruba a chamada e |
| `parseSimuladoCustom` | 114-129 | `raw: unknown` | Valida um simulado completo, como o que está salvo no disco. |
| `normalizarSimuladoCustom` | 137-143 | `raw: unknown` | Versão tolerante para o navegador: dado inválido vira ausência de simulado. |

### `sources.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `textOf` | 47-49 | `value: unknown` | Função auxiliar `textOf`. |
| `normalizeHost` | 58-60 | `host: unknown` | Compara hosts já normalizados. Tira o ponto final que o DNS permite e baixa |
| `motivoDoHost` | 68-78 | `host: string` | Diz se o host tem forma de domínio público, e não de sufixo solto. |
| `normalizeDomain` | 87-114 | `input: unknown` | Aceita um domínio digitado ou uma URL colada do navegador e devolve o host |
| `parseAllowedDomains` | 122-140 | `value: unknown` | Normaliza a lista inteira, sem repetidos e na ordem em que a pessoa digitou. |
| `isAllowedHost` | 150-159 | `host: unknown, domains: unknown` | Diz se um host (sem esquema) cai na lista. Virou funcao propria porque a |
| `isAllowedUrl` | 169-179 | `rawUrl: unknown, domains: unknown` | A regra do documento: correspondência exata ou subdomínio, nunca `includes`, |
| `describeAllowed` | 189-198 | `domains: unknown, limit: unknown = 12` | Texto curto com os domínios, para a mensagem de bloqueio e o prompt. Muitos |
| `defaultAllowedDomains` | 205-207 | `none` | Copia da lista padrao, para a loja poder trocar sem tocar no congelado. |

### `state-types.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 134-136 | `value: unknown` | Função auxiliar `isRecord`. |
| `asObject` | 138-140 | `value: unknown` | Função auxiliar `asObject`. |
| `asUnknownArray` | 142-144 | `value: unknown` | Função auxiliar `asUnknownArray`. |
| `toCount` | 146-149 | `value: unknown` | Função auxiliar `toCount`. |
| `isCausa` | 151-153 | `value: unknown` | Função auxiliar `isCausa`. |
| `asCausas` | 155-162 | `value: unknown` | Função auxiliar `asCausas`. |
| `asCardImage` | 164-174 | `value: unknown` | Função auxiliar `asCardImage`. |
| `isCardLike` | 176-178 | `value: unknown` | Função auxiliar `isCardLike`. |
| `asCardList` | 180-186 | `value: unknown` | Função auxiliar `asCardList`. |
| `asThemeMap` | 188-203 | `value: unknown` | Função auxiliar `asThemeMap`. |
| `asDailyMap` | 205-216 | `value: unknown` | Função auxiliar `asDailyMap`. |
| `asDeletedList` | 218-225 | `value: unknown` | Função auxiliar `asDeletedList`. |
| `asThemeDeletedList` | 227-234 | `value: unknown` | Função auxiliar `asThemeDeletedList`. |
| `asTagOverrides` | 236-244 | `value: unknown` | Função auxiliar `asTagOverrides`. |
| `asEditMap` | 246-262 | `value: unknown` | Função auxiliar `asEditMap`. |
| `asHiddenMap` | 264-275 | `value: unknown` | Função auxiliar `asHiddenMap`. |
| `asExplicacoesMap` | 277-285 | `value: unknown` | Função auxiliar `asExplicacoesMap`. |
| `asSemanasMap` | 287-301 | `value: unknown` | Função auxiliar `asSemanasMap`. |

### `themes.ts`

Sem funções nomeadas.
