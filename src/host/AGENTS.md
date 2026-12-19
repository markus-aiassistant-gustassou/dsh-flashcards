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
| `newCardId` | 50-52 | `none` | Identificacao de cartao propria, sem depender do relogio. Duas criacoes no |
| `nextNumero` | 62-71 | `cards: unknown, prefix: string` | Proximo numero da serie, a partir do maior que ja existe. Assim remover um |
| `buildCard` | 82-109 | `clean: CardSeed, cards: unknown, now: Date, options: { prefix?: string; origem?: 'chat' \| 'manual' } = {}` | Monta o cartao no mesmo formato dos erros proprios. |

### `dsh-types.ts`

Sem funções nomeadas.

### `fs-util.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `hasErrorCode` | 15-17 | `error: unknown, code: string` | Função auxiliar `hasErrorCode`. |
| `fileToken` | 24-31 | `file: string` | Identidade barata do arquivo para o pulso de sincronizacao: nome do inode, |
| `closeQuietly` | 37-39 | `handle: FileHandle` | Fecha um arquivo temporario ignorando falha de fechamento na limpeza: a |
| `removeIfPresent` | 45-47 | `file: string` | Remove um arquivo que pode simplesmente nao existir mais. Erro aqui e de |
| `readJsonFile` | 56-71 | `file: string` | Le um arquivo JSON sem confundir ausencia com conteudo quebrado. |
| `writeAtomic` | 82-110 | `file: string, data: string \| Uint8Array, options: { mode?: number } = {}` | Substitui um arquivo inteiro sem expor conteudo pela metade. |
| `syncDirectory` | 118-128 | `dir: string` | fsync da pasta torna o rename durvel. Em sistemas que nao permitem abrir |
| `sleep` | 130-132 | `ms: number` | Função auxiliar `sleep`. |
| `withLock` | 144-177 | `lockFile: string, task: () => Promise<T>, options: { waitMs?: number; staleMs?: number } = {}` | Serializa leitura e escrita do mesmo arquivo entre processos. Leitores |
| `isStale` | 179-186 | `lockFile: string, staleMs: number` | Função auxiliar `isStale`. |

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
| `sniffImage` | 44-50 | `bytes: unknown` | Tipo da imagem pelos primeiros bytes. |
| `saveImage` | 59-86 | `imagesDir: string, dataBase64: unknown` | Grava uma imagem enviada em base64 no diretorio do plugin. O nome e o |
| `findImage` | 94-106 | `imagesDir: string, id: string` | Acha a imagem pelo id, tentando as extensoes conhecidas. |
| `imageInventory` | 115-149 | `imagesDir: string, cards: unknown` | Lista o que existe no disco e o que os cartoes usam. Serve ao comando |

### `index.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `configValue` | 30-33 | `config: unknown, key: string` | Função auxiliar `configValue`. |
| `pickTimeZone` | 41-48 | `config: unknown` | Fuso horario efetivo: config do patch, depois ambiente, depois o padrao. |
| `persistInitialTimeZone` | 58-63 | `settings: ReturnType<typeof createSettings>, timeZone: string` | Grava o fuso no arquivo quando ele difere do que esta em memoria. O fuso ja |
| `apply` | 72-155 | `ctx: PluginContext, config: unknown = {}` | Ponto de entrada do plugin no host do DSH. Monta a loja, as preferencias, a |
| `refreshThemeCache` | 103-118 | `none` | Função auxiliar `refreshThemeCache`. |

### `ocr-quadro.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ErroOcr.constructor` | 18-21 | `codigo: CodigoErroOcr, message: string, options?: { cause?: unknown }` | Função auxiliar `ErroOcr.constructor`. |
| `decodificarPngDoQuadro` | 34-56 | `data: unknown, maxBytes: number = MAX_IMAGE_BYTES` | Decodifica a imagem enviada pelo painel, aceitando só PNG. |
| `executarTesseractPadrao` | 66-124 | `png: Buffer, timeoutMs: number` | Roda o Tesseract sobre a imagem pela entrada padrão, sem gravar arquivo. |
| `encerrar` | 79-85 | `erro: ErroOcr \| null, texto?: string` | Função auxiliar `encerrar`. |
| `reconhecerTextoDoQuadro` | 134-155 | `png: Buffer, executor: ExecutorOcr = executarTesseractPadrao, timeoutMs: number = config.boardOcr.timeoutSeconds * 1000` | Reconhece a escrita da imagem e devolve o texto limpo e limitado. |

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
| `toCauseCounts` | 28-33 | `value: unknown` | Função auxiliar `toCauseCounts`. |
| `toThemeRecord` | 35-47 | `value: unknown` | Função auxiliar `toThemeRecord`. |
| `toThemeMap` | 49-58 | `raw: unknown` | Função auxiliar `toThemeMap`. |
| `batch` | 60-67 | `value: unknown, label: string` | Função auxiliar `batch`. |
| `normalizeResult` | 75-85 | `input: unknown` | Confere o que a conversa mandou sobre questões resolvidas fora do painel. |
| `submitResult` | 93-116 | `{ store, input, now = new Date() }: { store: Store; input: unknown; now?: Date }` | Aplica um lote ao placar do tema e devolve o registro resultante. Cada |
| `setThemeLevel` | 124-145 | `{ store, tag, nivel, now = new Date() }: { store: Store; tag: unknown; nivel: unknown; now?: Date }` | Correção manual do nível de um tema, para consertar um relato errado. O |
| `renameStoredTheme` | 154-182 | `{ store, tag, novo, now = new Date() }: { store: Store; tag: unknown; novo: unknown; now?: Date }` | Troca o nome de um tema e leva o placar junto. Os cartões daquele tema |

### `route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `parseRequestUrl` | 54-60 | `req: IncomingMessage` | Função auxiliar `parseRequestUrl`. |
| `createHandler` | 70-332 | `{ store, settings, guard = null, onStateSaved = null, imagesDir = null, vendorDir = null, dataDir = null, simuladoStore = null, boardOcrExecutor = null, sessaoStore = null, }: CreateHandlerDeps` | Uma rota estreita, so de leitura e escrita do estado e do modo. O cliente |
| `handler` | 82-331 | `req, res` | Função auxiliar `handler`. |

### `sessao-store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `limitesSessao` | 16-23 | `none` | Função auxiliar `limitesSessao`. |
| `normalizarDocumentoSessao` | 31-33 | `raw: unknown` | Normaliza um retrato vindo do painel com os limites configurados. |
| `createSessaoStore` | 49-67 | `dir: string` | Cria a porta única de leitura e gravação do retrato da sessão. Arquivo |
| `read` | 54-58 | `none` | Função auxiliar `read`. |
| `save` | 59-65 | `input` | Função auxiliar `save`. |

### `settings-patch.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isValidExamDate` | 36-44 | `value: unknown` | Data de prova: vazio ou uma data real no formato AAAA-MM-DD. |
| `isValidDailyLimit` | 47-50 | `value: unknown` | Função auxiliar `isValidDailyLimit`. |
| `normalizeSettingsUpdate` | 56-121 | `patch: SettingsUpdate, options: { checkExists?: boolean } = {}` | Valida e normaliza todos os campos de um lote antes de qualquer I/O. |

### `settings-route.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `hasOwn` | 12-14 | `body: Record<string, unknown>, key: string` | Função auxiliar `hasOwn`. |
| `handleSettingsRoute` | 25-71 | `req: IncomingMessage, res: ServerResponse, settings: ReturnType<typeof createSettings>` | Atende GET e POST de /settings. O POST entrega o lote ao settings.update, que |

### `settings.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createSettings` | 65-322 | `dir: string` | Preferencias do plugin que o painel liga e desliga. |
| `serial` | 73-77 | `task: () => Promise<T>` | Função auxiliar `serial`. |
| `applyValue` | 79-102 | `value: unknown` | Função auxiliar `applyValue`. |
| `readFromDisk` | 106-113 | `none` | Função auxiliar `readFromDisk`. |
| `persist` | 116-141 | `patch: SettingsPatch` | Função auxiliar `persist`. |
| `snapshot` | 183-189 | `none` | Função auxiliar `snapshot`. |
| `refreshSync` | 195-198 | `none` | Relê o arquivo sem esperar. Serve para o host perceber uma troca feita |
| `load` | 200-204 | `none` | Função auxiliar `load`. |
| `update` | 211-225 | `patch: SettingsUpdate, options: { checkExists?: boolean } = {}` | Valida todos os campos antes de tocar no disco e aplica o lote em uma |
| `setSubmitFromChats` | 227-230 | `enabled: unknown` | Função auxiliar `setSubmitFromChats`. |
| `setTimeZone` | 232-235 | `zone: unknown` | Função auxiliar `setTimeZone`. |
| `setExamName` | 242-248 | `value: unknown` | Semeia a pasta que veio do patch na primeira execucao, sem sobrescrever |
| `setExamDate` | 253-258 | `value: unknown` | Dia da prova. Vazio desliga a contagem e o bloco de ritmo no painel. |
| `seedWorkspaceRoots` | 260-265 | `value: unknown` | Função auxiliar `seedWorkspaceRoots`. |
| `setWorkspaceRoots` | 272-280 | `value: unknown, options: { checkExists?: boolean } = {}` | Troca a pasta de estudos. A tela confere existencia e tipo; a semente do |
| `setDailyLimit` | 286-292 | `value: unknown` | Quantas revisoes o painel mostra por dia. O teto existe para uma prova |
| `setSourcesEnabled` | 298-301 | `enabled: unknown` | Liga ou desliga a trava de fontes. Desligada, o prompt so recomenda as |
| `setAllowSourceRequests` | 307-310 | `enabled: unknown` | Permite que o agente peca a liberacao de um dominio pelo chat. O pedido |
| `setAllowedDomains` | 316-320 | `value: unknown` | Troca a lista inteira. Uma lista vazia e valida e significa que nada |

### `simulado-custom-store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `createSimuladoCustomStore` | 24-55 | `dir: string` | Cria a porta unica de leitura e gravacao do simulado. A troca e atomica e a |
| `read` | 29-34 | `none` | Função auxiliar `read`. |
| `save` | 35-48 | `input, now = new Date()` | Função auxiliar `save`. |
| `clear` | 49-53 | `none` | Função auxiliar `clear`. |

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
| `fileOf` | 40-42 | `dir: string` | Função auxiliar `fileOf`. |
| `sanitizeUrl` | 51-60 | `rawUrl: unknown` | Reduz a URL ao que ajuda a reconhecer a fonte: origem e caminho. Um arquivo |
| `isEntry` | 62-64 | `value: unknown` | Função auxiliar `isEntry`. |
| `readBlocked` | 72-92 | `dir: string` | Le a lista, tolerante a arquivo ausente, quebrado ou de formato antigo. |
| `recordBlocked` | 102-122 | `dir: string, tentativa: BlockedAttempt \| null \| undefined` | Grava uma tentativa barrada. Repetir o mesmo host soma o contador em vez de |
| `clearBlocked` | 130-136 | `dir: string` | Apaga a lista. E o botao "Limpar lista" do painel. |

### `store.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asStoredState` | 31-33 | `value: unknown` | Função auxiliar `asStoredState`. |
| `ignoreFileCleanup` | 40-42 | `operation: Promise<void>` | Limpeza de arquivo de quarentena ou trava antiga: se o arquivo ja sumiu, a |
| `createStore` | 58-218 | `dir: string, options: CreateStoreOptions = {}` | Um arquivo JSON pequeno, gravado de forma atomica e com uma copia anterior. |
| `serial` | 67-71 | `task: () => Promise<T>` | Função auxiliar `serial`. |
| `readLegacy` | 73-76 | `none` | Função auxiliar `readLegacy`. |
| `quarantine` | 78-90 | `none` | Função auxiliar `quarantine`. |
| `precisaMigrar` | 100-103 | `state: StoredState` | Um arquivo de versao conhecida nao precisa ser reescrito; um mais antigo |
| `avisar` | 105-108 | `mensagem: string, error: unknown` | Função auxiliar `avisar`. |
| `loadEffective` | 110-122 | `none` | Função auxiliar `loadEffective`. |
| `writeNow` | 124-161 | `state: unknown` | Função auxiliar `writeNow`. |
| `read` | 170-192 | `none` | Função auxiliar `read`. |
| `write` | 198-200 | `state: unknown` | Função auxiliar `write`. |
| `mutate` | 209-216 | `change: (state: StoredState) => object \| Promise<object>` | Le o estado atual, deixa a funcao mudar e grava, tudo na mesma fila e |
| `assertState` | 226-242 | `state: unknown` | Função auxiliar `assertState`. |

### `submit.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `singleLine` | 30-37 | `value: unknown, label: string, max: number` | Função auxiliar `singleLine`. |
| `multiLine` | 43-56 | `value: unknown, label: string, max: number` | Texto de resolucao conserva as quebras de linha. Uma conta em tres passos |
| `normalizeSubmission` | 66-117 | `input: unknown` | Confere e limpa o que o agente mandou. A ferramenta so aceita um cartao |
| `resolverVariacao` | 126-150 | `state: unknown, entrada: Submission` | Resolve a variacao isomorfa contra o estado. Vale para o chat e para o |
| `submitDifficulty` | 158-191 | `{ store, input, now = new Date() }: { store: Store; input: unknown; now?: Date }` | Acrescenta uma dificuldade enviada por uma conversa e devolve o cartao |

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
