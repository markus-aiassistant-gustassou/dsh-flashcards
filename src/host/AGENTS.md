# src/host

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `agent-lifecycle.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mountAgentLifecycle` | 32-132 | `{ ctx, store, settings, dir, refreshThemeCache, themeLines, simuladoStore, }: AgentLifecycleDeps` | Monta as ferramentas e prompts uma vez e prende as duas coisas a cada |
| `attach` | 51-123 | `agent: Agent` | Função auxiliar `attach`. |

### `assets.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `mediaTypeOf` | 17-19 | `file: string` | Função auxiliar `mediaTypeOf`. |
| `vendorKatexFile` | 28-38 | `vendorDir: string, relative: string` | Resolve um arquivo do KaTeX embarcado. A lista e fechada: so o JS, o CSS e |

### `backup.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `folder` | 51-53 | `dir: string` | Função auxiliar `folder`. |
| `nomeDiario` | 55-57 | `date: string` | Função auxiliar `nomeDiario`. |
| `carimbo` | 59-62 | `at: unknown` | Função auxiliar `carimbo`. |
| `keepOr` | 64-66 | `value: unknown, fallback: number` | Função auxiliar `keepOr`. |
| `removeOldBackup` | 72-74 | `file: string` | Poda e best effort: uma copia antiga que nao pode ser removida nao impede a |
| `existe` | 76-83 | `file: string` | Função auxiliar `existe`. |
| `prune` | 89-99 | `dir: string, prefix: string, keep: number` | Mantem apenas os `keep` arquivos mais recentes daquela familia. Os nomes ja |
| `saveDaily` | 110-122 | `dir: string, text: string, date: unknown, options: BackupOptions = {}` | Grava o retrato do dia se ele ainda nao existir. Devolve o caminho gravado |
| `savePreMigration` | 134-144 | `dir: string, text: string, at: string, options: BackupOptions = {}` | Guarda o texto exato do arquivo anterior a uma migracao. Sempre grava um |
| `validBackupName` | 147-154 | `name: unknown` | Aceita só nomes das três famílias, sem caminho. |
| `readBackup` | 163-168 | `dir: string, name: string` | Le um backup pelo nome, sem aceitar caminho. O conteudo so vira estado |
| `saveSafetyCopy` | 178-188 | `dir: string, text: string, at: string, options: BackupOptions = {}` | Guarda o estado atual antes de uma restauracao, para desfazer o desfazer. |
| `listBackups` | 196-205 | `dir: string` | Lista o que existe, mais novo primeiro. Serve ao teste e a quem quiser |

### `card.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 42-44 | `value: unknown` | Função auxiliar `isRecord`. |
| `newCardId` | 52-54 | `none` | Identificacao de cartao propria, sem depender do relogio. Duas criacoes no |
| `nextNumero` | 64-73 | `cards: unknown, prefix: string` | Proximo numero da serie, a partir do maior que ja existe. Assim remover um |
| `buildCard` | 84-111 | `clean: CardSeed, cards: unknown, now: Date, options: { prefix?: string; origem?: 'chat' \| 'manual' } = {}` | Monta o cartao no mesmo formato dos erros proprios. |

### `dsh-types.ts`

Sem funções nomeadas.

### `fs-util.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 13-15 | `value: unknown` | Função auxiliar `isRecord`. |
| `hasErrorCode` | 17-19 | `error: unknown, code: string` | Função auxiliar `hasErrorCode`. |
| `closeQuietly` | 25-27 | `handle: FileHandle` | Fecha um arquivo temporario ignorando falha de fechamento na limpeza: a |
| `removeIfPresent` | 33-35 | `file: string` | Remove temporario ou trava que pode simplesmente nao existir mais. Erro |
| `readJsonFile` | 44-59 | `file: string` | Le um arquivo JSON sem confundir ausencia com conteudo quebrado. |
| `writeAtomic` | 70-93 | `file: string, text: string, options: { mode?: number } = {}` | Substitui um arquivo inteiro sem expor conteudo pela metade. |
| `syncDirectory` | 101-111 | `dir: string` | fsync da pasta torna o rename durvel. Em sistemas que nao permitem abrir |
| `sleep` | 113-115 | `ms: number` | Função auxiliar `sleep`. |
| `withLock` | 127-160 | `lockFile: string, task: () => Promise<T>, options: { waitMs?: number; staleMs?: number } = {}` | Serializa leitura e escrita do mesmo arquivo entre processos. Leitores |
| `isStale` | 162-169 | `lockFile: string, staleMs: number` | Função auxiliar `isStale`. |

### `http-io.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `send` | 12-24 | `res: ServerResponse, status: number, payload: unknown, extraHeaders: Record<string, string> = {}` | Envia uma resposta JSON com o cabecalho padrao da rota. |
| `methodNotAllowed` | 27-30 | `res: ServerResponse, allow: string` | Responde 405 com o cabecalho Allow da rota. |
| `readJson` | 41-82 | `req: IncomingMessage, max: number = MAX_BODY_BYTES` | Le um objeto JSON do corpo da requisicao, recusando corpo grande demais. |
| `sendFile` | 88-112 | `req: IncomingMessage, res: ServerResponse, file: string, type: string` | Serve um arquivo do plugin com cache imutavel. O caminho ja foi resolvido |

### `http-trust.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isTrustedLocalRequest` | 11-25 | `req: IncomingMessage` | Reserva usada quando o servico de conexao do DSH nao esta disponivel. |

### `images.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 35-37 | `value: unknown` | Função auxiliar `isRecord`. |
| `sniffImage` | 45-51 | `bytes: unknown` | Tipo da imagem pelos primeiros bytes. |
| `saveImage` | 60-87 | `imagesDir: string, dataBase64: unknown` | Grava uma imagem enviada em base64 no diretorio do plugin. O nome e o |
| `findImage` | 95-107 | `imagesDir: string, id: string` | Acha a imagem pelo id, tentando as extensoes conhecidas. |
| `imageInventory` | 116-150 | `imagesDir: string, cards: unknown` | Lista o que existe no disco e o que os cartoes usam. Serve ao comando |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `configValue` | 29-32 | `config: unknown, key: string` | Função auxiliar `configValue`. |
| `pickTimeZone` | 40-47 | `config: unknown` | Fuso horario efetivo: config do patch, depois ambiente, depois o padrao. |
| `persistInitialTimeZone` | 57-62 | `settings: ReturnType<typeof createSettings>, timeZone: string` | Grava o fuso no arquivo quando ele difere do que esta em memoria. O fuso ja |
| `apply` | 71-152 | `ctx: PluginContext, config: unknown = {}` | Ponto de entrada do plugin no host do DSH. Monta a loja, as preferencias, a |
| `refreshThemeCache` | 101-116 | `none` | Função auxiliar `refreshThemeCache`. |

### `paths.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `homeDir` | 9-11 | `none` | Função auxiliar `homeDir`. |
| `dataDir` | 19-23 | `none` | Onde o progresso mora no disco. Fica fora do repositorio, para o git nao |
| `legacyDataDir` | 31-33 | `none` | Pasta da versao anterior, de onde o progresso e copiado na primeira |
| `legacyStateFile` | 36-38 | `none` | Função auxiliar `legacyStateFile`. |

### `plugin-root.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isPluginRoot` | 7-18 | `dir: string` | Função auxiliar `isPluginRoot`. |
| `findPluginRoot` | 28-38 | `startDir: string` | Encontra a raiz do plugin subindo os diretorios a partir de `startDir` ate |
| `katexVendorDir` | 46-48 | `startDir: string = import.meta.dirname` | Caminho do KaTeX embarcado no plugin, derivado da raiz encontrada. |

### `prompt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `sourcesPrompt` | 40-66 | `settings: ReturnType<typeof createSettings>` | Texto do prompt de fontes. A lista e lida do disco a cada montagem, para o |
| `blockedMessage` | 76-86 | `settings: ReturnType<typeof createSettings>` | Mensagem devolvida ao modelo quando a leitura e barrada. Ela lista o que |

### `read-tool.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `semAcento` | 12-18 | `texto: unknown` | Compara nomes de tema sem acento e sem caixa. |
| `makeReadTool` | 28-207 | `{ store, settings, }: { store: Store; settings: ReturnType<typeof createSettings>; }` | Ferramenta de leitura do painel. O agente ja escrevia; sem esta, ele nao |
| `motivoTexto` | 39-46 | `causas: Partial<Record<Causa, number>> \| null \| undefined` | Função auxiliar `motivoTexto`. |
| `linhaDeMateria` | 48-52 | `row: DiagnosticoRow` | Função auxiliar `linhaDeMateria`. |
| `render` | 90-93 | `_args: unknown, value: unknown` | Função auxiliar `render`. |
| `execute` | 95-205 | `args: unknown` | Função auxiliar `execute`. |

### `results.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 26-28 | `value: unknown` | Função auxiliar `isRecord`. |
| `toCauseCounts` | 30-35 | `value: unknown` | Função auxiliar `toCauseCounts`. |
| `toThemeRecord` | 37-49 | `value: unknown` | Função auxiliar `toThemeRecord`. |
| `toThemeMap` | 51-60 | `raw: unknown` | Função auxiliar `toThemeMap`. |
| `batch` | 62-69 | `value: unknown, label: string` | Função auxiliar `batch`. |
| `normalizeResult` | 77-87 | `input: unknown` | Confere o que a conversa mandou sobre questões resolvidas fora do painel. |
| `submitResult` | 95-118 | `{ store, input, now = new Date() }: { store: Store; input: unknown; now?: Date }` | Aplica um lote ao placar do tema e devolve o registro resultante. Cada |
| `setThemeLevel` | 126-147 | `{ store, tag, nivel, now = new Date() }: { store: Store; tag: unknown; nivel: unknown; now?: Date }` | Correção manual do nível de um tema, para consertar um relato errado. O |
| `renameStoredTheme` | 156-184 | `{ store, tag, novo, now = new Date() }: { store: Store; tag: unknown; novo: unknown; now?: Date }` | Troca o nome de um tema e leva o placar junto. Os cartões daquele tema |

### `route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `parseRequestUrl` | 40-46 | `req: IncomingMessage` | Função auxiliar `parseRequestUrl`. |
| `createHandler` | 56-221 | `{ store, settings, guard = null, onStateSaved = null, imagesDir = null, vendorDir = null, dataDir = null, simuladoStore = null, }: CreateHandlerDeps` | Uma rota estreita, so de leitura e escrita do estado e do modo. O cliente |
| `handler` | 66-220 | `req, res` | Função auxiliar `handler`. |

### `settings-route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `hasOwn` | 15-17 | `body: Record<string, unknown>, key: string` | Função auxiliar `hasOwn`. |
| `handleSettingsRoute` | 28-141 | `req: IncomingMessage, res: ServerResponse, settings: ReturnType<typeof createSettings>` | Atende GET e POST de /settings. O POST valida todos os campos presentes |

### `settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 47-49 | `value: unknown` | Função auxiliar `isRecord`. |
| `isValidExamDate` | 52-60 | `value: unknown` | Data de prova: vazio ou uma data real no formato AAAA-MM-DD. |
| `isValidDailyLimit` | 63-66 | `value: unknown` | Função auxiliar `isValidDailyLimit`. |
| `createSettings` | 77-321 | `dir: string` | Preferencias do plugin que o painel liga e desliga. |
| `serial` | 85-89 | `task: () => Promise<T>` | Função auxiliar `serial`. |
| `applyValue` | 91-114 | `value: unknown` | Função auxiliar `applyValue`. |
| `readFromDisk` | 118-125 | `none` | Função auxiliar `readFromDisk`. |
| `persist` | 128-153 | `patch: SettingsPatch` | Função auxiliar `persist`. |
| `snapshot` | 195-201 | `none` | Função auxiliar `snapshot`. |
| `refreshSync` | 207-210 | `none` | Relê o arquivo sem esperar. Serve para o host perceber uma troca feita |
| `load` | 212-216 | `none` | Função auxiliar `load`. |
| `setSubmitFromChats` | 218-221 | `enabled: unknown` | Função auxiliar `setSubmitFromChats`. |
| `setTimeZone` | 223-227 | `zone: unknown` | Função auxiliar `setTimeZone`. |
| `setExamName` | 234-241 | `value: unknown` | Semeia a pasta que veio do patch na primeira execucao, sem sobrescrever |
| `setExamDate` | 246-252 | `value: unknown` | Dia da prova. Vazio desliga a contagem e o bloco de ritmo no painel. |
| `seedWorkspaceRoots` | 254-259 | `value: unknown` | Função auxiliar `seedWorkspaceRoots`. |
| `setWorkspaceRoots` | 266-275 | `value: unknown, options: { checkExists?: boolean } = {}` | Troca a pasta de estudos. A tela confere existencia e tipo; a semente do |
| `setDailyLimit` | 281-288 | `value: unknown` | Quantas revisoes o painel mostra por dia. O teto existe para uma prova |
| `setSourcesEnabled` | 294-298 | `enabled: unknown` | Liga ou desliga a trava de fontes. Desligada, o prompt so recomenda as |
| `setAllowSourceRequests` | 304-308 | `enabled: unknown` | Permite que o agente peca a liberacao de um dominio pelo chat. O pedido |
| `setAllowedDomains` | 314-319 | `value: unknown` | Troca a lista inteira. Uma lista vazia e valida e significa que nada |

### `simulado-custom-store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createSimuladoCustomStore` | 23-49 | `dir: string` | Cria a porta unica de leitura e gravacao do simulado. A troca e atomica e a |
| `read` | 28-33 | `none` | Função auxiliar `read`. |
| `save` | 34-47 | `input, now = new Date()` | Função auxiliar `save`. |

### `simulado-tool.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `makeSimuladoTool` | 17-102 | `{ store }: { store: SimuladoCustomStore }` | Ferramenta que o chat usa para montar o simulado dentro do aplicativo. A |
| `render` | 85-87 | `_args: unknown, value: unknown` | Função auxiliar `render`. |
| `execute` | 89-100 | `args: unknown` | Função auxiliar `execute`. |

### `source-tool.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `makeSourceTool` | 15-81 | `{ settings }: { settings: ReturnType<typeof createSettings> }` | Ferramenta que pede ao estudante para liberar um dominio novo. O pedido de |
| `render` | 48-51 | `_args: unknown, value: unknown` | Função auxiliar `render`. |
| `execute` | 53-79 | `args: unknown` | Função auxiliar `execute`. |

### `sources-guard.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `guardedUrlOf` | 21-31 | `exec: unknown` | A URL que a chamada tentaria abrir, ou vazio quando a ferramenta nao e de |
| `rememberBlockedAttempt` | 42-44 | `dir: string, host: string, url: string` | Registra a tentativa barrada sem esperar o disco. O log serve so para |
| `makeSourcesGuard` | 53-71 | `{ settings, dir }: { settings: ReturnType<typeof createSettings>; dir: string }` | A trava em si. Roda antes de qualquer ferramenta e so age nas ferramentas de |
| `guard` | 56-70 | `exec: unknown` | Função auxiliar `guard`. |
| `makeSourceRequestGate` | 80-102 | `{ settings }: { settings: ReturnType<typeof createSettings> }` | O pedido de liberacao passa por aprovacao do estudante. Um dominio invalido |
| `ask` | 83-101 | `exec, next` | Função auxiliar `ask`. |

### `sources-log.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 37-39 | `value: unknown` | Função auxiliar `isRecord`. |
| `fileOf` | 42-44 | `dir: string` | Função auxiliar `fileOf`. |
| `sanitizeUrl` | 53-62 | `rawUrl: unknown` | Reduz a URL ao que ajuda a reconhecer a fonte: origem e caminho. Um arquivo |
| `isEntry` | 64-66 | `value: unknown` | Função auxiliar `isEntry`. |
| `readBlocked` | 74-94 | `dir: string` | Le a lista, tolerante a arquivo ausente, quebrado ou de formato antigo. |
| `recordBlocked` | 104-124 | `dir: string, tentativa: BlockedAttempt \| null \| undefined` | Grava uma tentativa barrada. Repetir o mesmo host soma o contador em vez de |
| `clearBlocked` | 132-135 | `dir: string` | Apaga a lista. E o botao "Limpar lista" do painel. |

### `store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 30-32 | `value: unknown` | Função auxiliar `isRecord`. |
| `asStoredState` | 34-36 | `value: unknown` | Função auxiliar `asStoredState`. |
| `ignoreFileCleanup` | 43-45 | `operation: Promise<void>` | Limpeza de arquivo de quarentena ou trava antiga: se o arquivo ja sumiu, a |
| `createStore` | 60-214 | `dir: string, options: CreateStoreOptions = {}` | Um arquivo JSON pequeno, gravado de forma atomica e com uma copia anterior. |
| `serial` | 69-73 | `task: () => Promise<T>` | Função auxiliar `serial`. |
| `readLegacy` | 75-78 | `none` | Função auxiliar `readLegacy`. |
| `quarantine` | 80-92 | `none` | Função auxiliar `quarantine`. |
| `precisaMigrar` | 102-105 | `state: StoredState` | Um arquivo de versao conhecida nao precisa ser reescrito; um mais antigo |
| `avisar` | 107-110 | `mensagem: string, error: unknown` | Função auxiliar `avisar`. |
| `loadEffective` | 112-124 | `none` | Função auxiliar `loadEffective`. |
| `writeNow` | 126-163 | `state: unknown` | Função auxiliar `writeNow`. |
| `read` | 172-188 | `none` | Função auxiliar `read`. |
| `write` | 194-196 | `state: unknown` | Função auxiliar `write`. |
| `mutate` | 205-212 | `change: (state: StoredState) => object \| Promise<object>` | Le o estado atual, deixa a funcao mudar e grava, tudo na mesma fila e |
| `assertState` | 222-238 | `state: unknown` | Função auxiliar `assertState`. |

### `submit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 29-31 | `value: unknown` | Função auxiliar `isRecord`. |
| `singleLine` | 33-40 | `value: unknown, label: string, max: number` | Função auxiliar `singleLine`. |
| `multiLine` | 46-59 | `value: unknown, label: string, max: number` | Texto de resolucao conserva as quebras de linha. Uma conta em tres passos |
| `normalizeSubmission` | 69-120 | `input: unknown` | Confere e limpa o que o agente mandou. A ferramenta so aceita um cartao |
| `resolverVariacao` | 129-153 | `state: unknown, entrada: Submission` | Resolve a variacao isomorfa contra o estado. Vale para o chat e para o |
| `submitDifficulty` | 161-194 | `{ store, input, now = new Date() }: { store: Store; input: unknown; now?: Date }` | Acrescenta uma dificuldade enviada por uma conversa e devolve o cartao |

### `tool-helpers.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `plural` | 11-13 | `quantidade: number, singular: string, pluralForm: string` | Plural simples usado nas mensagens das ferramentas. |
| `outputText` | 24-29 | `value: unknown, field: 'mensagem' \| 'texto', fallback: string` | Extrai o texto de saida de uma ferramenta, caindo na mensagem padrao se o |

### `tools.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `causaLabel` | 11-13 | `causa: string` | Função auxiliar `causaLabel`. |
| `makeTools` | 22-191 | `{ store, settings, refresh, }: { store: Store; settings: ReturnType<typeof createSettings>; refresh: () => Promise<void>; }` | As ferramentas fecham sobre a loja e as preferencias desta aplicacao, em vez |
| `render` | 93-96 | `_args: unknown, value: unknown` | Função auxiliar `render`. |
| `execute` | 98-114 | `args: unknown` | Função auxiliar `execute`. |
| `render` | 160-163 | `_args: unknown, value: unknown` | Função auxiliar `render`. |
| `execute` | 165-188 | `args: unknown` | Função auxiliar `execute`. |

### `workspace.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeRoots` | 22-31 | `roots: unknown` | Deixa as pastas do workspace em uma forma comparavel: absolutas, sem barra |
| `parseWorkspaceRoots` | 40-68 | `value: unknown` | Valida a forma da pasta de estudos antes de gravar. Uma lista vazia e |
| `checkWorkspaceRoots` | 76-89 | `roots: string[]` | Confirma que cada pasta existe e e um diretorio no computador do host. |
| `matchesWorkspace` | 101-106 | `cwd: unknown, roots: readonly string[]` | Diz se uma conversa roda dentro de uma das pastas configuradas. |
