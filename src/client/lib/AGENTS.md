# src/client/lib

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `backup.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `buildBackup` | 49-78 | `state: PanelState, cards: readonly unknown[] \| null \| undefined, today: string` | Função auxiliar `buildBackup`. |
| `campoCsv` | 81-84 | `valor: unknown` | Escapa um campo CSV: aspas, virgula e quebra de linha. |
| `csvDeCartoes` | 86-128 | `cards: unknown, progress: unknown, ocultos: unknown` | Função auxiliar `csvDeCartoes`. |
| `parseBackup` | 134-184 | `text: string, t: Translator = defaultT` | Função auxiliar `parseBackup`. |
| `montarBackup` | 186-194 | `state: unknown, zone: unknown` | Função auxiliar `montarBackup`. |
| `montarImportacao` | 212-231 | `base: unknown, imported: PanelState, now: unknown` | Função auxiliar `montarImportacao`. |

### `card-utils.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRealCard` | 11-15 | `card: unknown` | Função auxiliar `isRealCard`. |
| `isFlashcard` | 18-24 | `value: unknown` | Confere se o objeto ja tem a forma completa de um Flashcard. |
| `asFlashcards` | 26-28 | `value: readonly unknown[]` | Função auxiliar `asFlashcards`. |
| `cardDica` | 31-33 | `card: unknown` | A dica e opcional: cartao antigo ou importado sem ela continua valendo. |
| `cardDica2` | 35-37 | `card: unknown` | Função auxiliar `cardDica2`. |
| `normalizeCustomCards` | 39-77 | `list: unknown, reserved?: Iterable<string>` | Função auxiliar `normalizeCustomCards`. |
| `cardPai` | 79-82 | `cards: readonly T[] \| null \| undefined, card: T \| null \| undefined` | Função auxiliar `cardPai`. |
| `variacoesDoCartao` | 84-93 | `cards: readonly Flashcard[] \| null \| undefined, progress: unknown, cardId: string` | Função auxiliar `variacoesDoCartao`. |
| `variacaoPendenteDe` | 95-102 | `cards: readonly Flashcard[] \| null \| undefined, progress: unknown, cardId: string` | Função auxiliar `variacaoPendenteDe`. |
| `errosDoTema` | 104-123 | `cards: readonly Flashcard[] \| null \| undefined, progress: unknown, tag: string, limite: number` | Função auxiliar `errosDoTema`. |
| `dueCards` | 125-128 | `progress: unknown, cards: readonly Flashcard[] \| null \| undefined, today: string` | Função auxiliar `dueCards`. |
| `upcomingList` | 136-153 | `progress: unknown, cards: readonly T[] \| null \| undefined, today: string` | Função auxiliar `upcomingList`. |
| `alvoAdiantavel` | 155-175 | `futuros: readonly T[] \| null \| undefined, progress: unknown, today: string, cardId: unknown, options: { permitirRespondidaHoje?: boolean } = {}` | Função auxiliar `alvoAdiantavel`. |
| `primeiroAdiantavel` | 177-183 | `futuros: readonly T[] \| null \| undefined, progress: unknown, today: string` | Função auxiliar `primeiroAdiantavel`. |

### `cards.ts`

Sem funções nomeadas.

### `chat.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `messageOf` | 39-41 | `value: unknown` | Função auxiliar `messageOf`. |
| `abrirConversa` | 47-89 | `{ sessions, uiWorkspace, workspaces, cwd, texto, t = defaultT, }: AbrirConversaOptions` | Cria a conversa, manda o texto como mensagem da pessoa e abre a Conversa. |
| `abrirChatDoSimuladoCustom` | 105-130 | `opcoes: AbrirChatSimuladoOptions` | Abre a conversa pedindo a montagem do simulado, avisando cada etapa pelo |

### `enunciado-ativo.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `enunciadoDaQuestaoAtiva` | 32-65 | `entrada: EntradaEnunciadoAtivo` | Identifica o enunciado da questão ativa com as mesmas regras de lacuna |

### `errors.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 10-13 | `error: unknown` | Texto de erro de uma excecao ou de um objeto com `message` texto. |
| `asRecord` | 15-19 | `value: unknown` | Função auxiliar `asRecord`. |
| `pushErrorInfo` | 22-34 | `response: unknown, body: unknown` | Traduz a falha do envio. O 413 nao e falha passageira. |

### `format.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `newId` | 5-10 | `none` | Função auxiliar `newId`. |
| `nextNumero` | 12-21 | `cards: readonly { numero?: unknown }[] \| null \| undefined, prefix: string` | Função auxiliar `nextNumero`. |
| `plural` | 23-25 | `quantidade: number, singular: string, pluralForm: string` | Função auxiliar `plural`. |
| `diasEntre` | 28-46 | `deISO: unknown, ateISO: unknown` | Diferenca em dias entre duas datas AAAA-MM-DD, sem depender do fuso. |
| `data` | 29-41 | `iso: unknown` | Função auxiliar `data`. |
| `fmtDate` | 48-55 | `iso: unknown, today?: unknown` | Função auxiliar `fmtDate`. |
| `formatarSegundos` | 57-62 | `total: unknown` | Função auxiliar `formatarSegundos`. |
| `normalizaBusca` | 65-72 | `value: unknown` | Busca: sem acento, minuscula e com espaco simples; nao trunca como a chave do tema. |
| `toLimit` | 74-78 | `value: unknown` | Função auxiliar `toLimit`. |
| `listaCausas` | 81-89 | `causas: unknown, t: Translator` | Lista traduzida dos motivos registrados, na ordem canonica. |

### `image.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `comprimirImagem` | 15-66 | `file: File \| null \| undefined, t: Translator = defaultT` | Reduz a imagem no navegador para nao subir arquivo gigante. |
| `enviarImagem` | 69-94 | `dados: ImagemComprimida, t: Translator = defaultT` | Envia a imagem e devolve os metadados que o cartao guarda. |

### `math.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `carregarKatex` | 13-30 | `none` | Carrega o KaTeX embarcado uma vez. Sem ele, a formula aparece crua. |
| `dividirMatematica` | 38-85 | `texto: unknown` | Separa `$...$` e `$$...$$` do texto comum. Funcao pura. |
| `despeja` | 42-47 | `none` | Função auxiliar `despeja`. |
| `dividirLacunas` | 93-125 | `texto: unknown` | Função auxiliar `dividirLacunas`. |
| `quantasLacunas` | 127-129 | `texto: unknown` | Função auxiliar `quantasLacunas`. |
| `isReactElement` | 131-133 | `value: ReactNode` | Função auxiliar `isReactElement`. |
| `renderizarTexto` | 136-165 | `texto: unknown, katex: KatexEngine \| null` | Monta os nos de React do texto, renderizando as formulas quando ha KaTeX. |
| `trechosDoEnunciado` | 168-201 | `texto: unknown, katex: KatexEngine \| null, mostrar: boolean, prefixo?: string` | Enunciado com as lacunas escondidas ou abertas, preservando o KaTeX. |

### `navigation.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isElementWithScrollIntoView` | 26-28 | `value: unknown` | Função auxiliar `isElementWithScrollIntoView`. |
| `isElementWithScrollTo` | 30-32 | `value: unknown` | Função auxiliar `isElementWithScrollTo`. |
| `isSettingsDocument` | 34-36 | `value: unknown` | Função auxiliar `isSettingsDocument`. |
| `isPluginNavigation` | 38-40 | `value: unknown` | Função auxiliar `isPluginNavigation`. |
| `scrollToPluginSettings` | 42-54 | `documentRef: SettingsDocument \| null \| undefined, timeoutMs: number` | Função auxiliar `scrollToPluginSettings`. |
| `step` | 45-52 | `none` | Função auxiliar `step`. |
| `openPluginSettings` | 60-84 | `ctx: unknown, packageName: string, options: OpenPluginSettingsOptions = {}` | Abre a pagina deste plugin no painel de Plugins do DSH. O servico e lido |
| `rolarParaTopoDoCartao` | 87-97 | `cartao: unknown, raiz: unknown` | Rola o painel ate o topo do cartao da pergunta; sem cartao, sobe o painel. |
| `abrirConfiguracoesDoPlugin` | 99-101 | `ctx: unknown` | Função auxiliar `abrirConfiguracoesDoPlugin`. |

### `prompts.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `montarPromptVariacao` | 18-47 | `{ card, tema, t = defaultT, }: { card: Flashcard; tema?: PromptTheme \| null; t?: Translator; }` | Função auxiliar `montarPromptVariacao`. |
| `montarPromptDestravar` | 49-103 | `{ card, tema, motivo, erros, explicacao, t = defaultT, }: { card: Flashcard; tema?: PromptTheme \| null; motivo?: unknown; erros?: readonly PromptError[] \| null; explicacao?: unknown; t?: Translator; }` | Função auxiliar `montarPromptDestravar`. |
| `montarPromptAjuda` | 105-154 | `{ card, tema, erros, explicacao, t = defaultT, }: { card: Flashcard; tema?: PromptTheme \| null; erros?: readonly PromptError[] \| null; explicacao?: unknown; t?: Translator; }` | Função auxiliar `montarPromptAjuda`. |

### `quadro.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tokenDaCor` | 28-30 | `cor: CorDoQuadro` | Nome do token de tema que representa a cor escolhida. |
| `pontoNoQuadro` | 45-58 | `clientX: number, clientY: number, retangulo: RetanguloDoQuadro` | Converte a posição do toque em ponto de 0 a 1 dentro do quadro, preso às bordas. |
| `pontoNaTela` | 61-67 | `ponto: PontoDoQuadro, largura: number, altura: number` | Converte um ponto normalizado para a posição em pixels do canvas. |
| `acrescentarTraco` | 70-75 | `tracos: readonly TracoDoQuadro[], traco: TracoDoQuadro` | Devolve uma lista nova com o traço acrescentado no fim. |
| `desfazerUltimoTraco` | 78-82 | `tracos: readonly TracoDoQuadro[]` | Devolve uma lista nova sem o último traço. |
| `chaveDaQuestaoAtiva` | 89-100 | `simulado: { semente: number; indice: number } \| null, customAberto: boolean, custom: { id: string; indice: number \| null }, diaId: string` | Identifica a questão visível para o quadro saber quando deve limpar. |

### `reconhecimento-quadro.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ErroReconhecimento.constructor` | 60-63 | `codigo: CodigoErroReconhecimento, message: string, options?: { cause?: unknown }` | Função auxiliar `ErroReconhecimento.constructor`. |
| `caixaDosTracos` | 72-88 | `tracos: readonly TracoDoQuadro[]` | Envolve todos os pontos de todos os traços em uma caixa só. |
| `escalaParaReconhecimento` | 90-95 | `larguraCaixaPx: number, alturaCaixaPx: number` | Função auxiliar `escalaParaReconhecimento`. |
| `pontoParaImagem` | 97-110 | `ponto: PontoDoQuadro, origemXpx: number, origemYpx: number, escala: number, margem: number, larguraFolha: number, alturaFolha: number` | Função auxiliar `pontoParaImagem`. |
| `renderizarTracosParaPng` | 122-179 | `tracos: readonly TracoDoQuadro[], larguraFolha: number, alturaFolha: number, criarCanvas: FabricaDeCanvas` | Desenha os traços em uma imagem PNG branca, cortada na caixa da escrita. |
| `anexarTextoAExplicacao` | 194-200 | `atual: string, novo: string, maximo: number` | Junta o texto reconhecido ao que já está na explicação, respeitando o teto. |
| `codigoDoServidor` | 202-210 | `code: unknown` | Função auxiliar `codigoDoServidor`. |
| `reconhecerImagemDoQuadro` | 219-242 | `dataUrl: string, buscar: typeof fetch = (entrada, init) => fetch(entrada, init)` | Envia a imagem do quadro ao servidor e devolve o texto reconhecido. |

### `services.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `serviceOf` | 4-7 | `ctx: unknown, name: string` | Le um servico do contexto do plugin sem presumir que ele existe. |

### `sessao-storage.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `limitesSessaoPainel` | 15-22 | `none` | Cortes da sessão vindos da configuração, para quem funde retratos. |
| `lerSessaoLocal` | 29-39 | `none` | Lê o retrato da sessão guardado neste navegador, se houver. |
| `gravarSessaoLocal` | 47-55 | `doc: SessaoPainelDocumento` | Grava o documento inteiro da sessão neste navegador. |
| `gravarSecaoLocal` | 65-78 | `nome: K, secao: SessaoPainelDocumento[K]` | Troca uma seção do retrato local e devolve o documento resultante. |

### `simulado-attempt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `criarTentativa` | 30-32 | `none` | Começa uma tentativa nova na primeira questão. |
| `selecionarAlternativa` | 41-50 | `tentativa: SimuladoCustomTentativa, indice: number, totalAlternativas: number` | Guarda a alternativa escolhida enquanto a questão ainda aceita troca. |
| `confirmarResposta` | 59-73 | `tentativa: SimuladoCustomTentativa, simulado: SimuladoCustom` | Confere a alternativa escolhida e trava a questão. Sem escolha, não muda |
| `marcarRespostaComoChute` | 79-89 | `tentativa: SimuladoCustomTentativa` | Vira a resposta certa recém-confirmada em erro marcado como chute. Fora |
| `avancarQuestao` | 97-111 | `tentativa: SimuladoCustomTentativa, totalQuestoes: number` | Avança para a questão seguinte ou fecha o simulado no resumo. |
| `resumirTentativa` | 114-122 | `tentativa: SimuladoCustomTentativa` | Calcula acertos, total respondido e percentual inteiro. |
| `tentativaIntacta` | 124-130 | `tentativa: SimuladoCustomTentativa \| null` | Função auxiliar `tentativaIntacta`. |
| `tentativaDaSecao` | 141-156 | `secao: SecaoCustomSessao \| null, simulado: SimuladoCustom, atual: SimuladoCustomTentativa \| null` | Recupera a tentativa salva somente quando ela pertence ao simulado |
| `processarNovasRespostas` | 169-191 | `simulado: SimuladoCustom, tentativa: SimuladoCustomTentativa, processadas: number, simuladoProcessadoId: string, registrarQuestaoErrada: (simulado: SimuladoCustom, indice: number, causa?: string) => boolean` | Registra cada resposta errada nova uma única vez. Troca de simulado ou |
| `letraAlternativa` | 194-197 | `indice: number` | Letra visível da alternativa (A, B, C...). |

### `simulado-review.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `idDoCartaoDoSimulado` | 26-28 | `simulado: SimuladoCustom, indice: number` | Identificador estável de um cartão de revisão para uma questão do simulado. |
| `montarCartaoDoSimulado` | 40-74 | `simulado: SimuladoCustom, indice: number, at: string, causa: string = ''` | Monta o cartão de revisão com o texto que a questão tinha no simulado. |
| `registrarRespostaDoSimulado` | 88-130 | `state: PanelState, simulado: SimuladoCustom, indice: number, correta: boolean, today: string, at: string, causa: string = ''` | Só a resposta errada entra na revisão. Acerto não cria cartão e não mexe em |

### `state-ops.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `answerState` | 19-53 | `base: PanelState, card: Flashcard, ok: boolean, today: string, at: string, causa?: unknown, explicacao?: unknown` | Resposta de um cartao, incluindo o placar do tema e a explicacao escrita. |
| `snoozeState` | 56-69 | `base: PanelState, card: Flashcard, today: string, at: string` | Adiar muda so a data do cartao. O tema fica com o mesmo placar. |
| `registroNeutro` | 72-74 | `at: string` | Registro neutro para o desfazer de uma primeira resposta. |
| `undoTheme` | 77-97 | `snapshot: unknown, current: unknown, key: string, at: string` | Restaura so o tema afetado, com carimbo novo. |
| `renameThemeInState` | 100-109 | `state: PanelState, key: string, label: unknown, at: string` | Aplica a troca de nome no estado inteiro do painel. |
| `mergeThemesInState` | 111-120 | `state: PanelState, fromKey: string, intoKey: string, at: string` | Função auxiliar `mergeThemesInState`. |

### `state.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `normalizeLast` | 16-24 | `raw: unknown` | Função auxiliar `normalizeLast`. |
| `migrateState` | 26-32 | `raw: unknown` | Função auxiliar `migrateState`. |
| `mergePanelStates` | 35-38 | `local: PanelState, remote: PanelState` | Funde dois estados normalizados do painel, preservando o desfazer local. |
| `loadState` | 40-65 | `none` | Função auxiliar `loadState`. |
| `saveState` | 67-76 | `state: unknown, at?: string` | Função auxiliar `saveState`. |
| `diskPayload` | 79-95 | `state: PanelState` | O que vai para o disco: sem o desfazer, que e so da sessao. |
| `tombstonesForImport` | 97-106 | `currentCards: readonly Flashcard[] \| null \| undefined, importedCards: readonly Flashcard[] \| null \| undefined, at: string` | Função auxiliar `tombstonesForImport`. |
| `themeContentKey` | 109-115 | `themes: unknown` | So o mapa de temas, para o painel distinguir mudanca de tema de progresso. |
| `progressContentKey` | 118-124 | `progress: unknown` | Chave do mapa de progresso, usada para detectar mudancas entre aparelhos. |
| `updatedAtOf` | 126-128 | `value: unknown` | Função auxiliar `updatedAtOf`. |
