# src/client/lib

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `backup.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 43-45 | `value: unknown` | Função auxiliar `isRecord`. |
| `buildBackup` | 47-76 | `state: PanelState, cards: readonly unknown[] \| null \| undefined, today: string` | Função auxiliar `buildBackup`. |
| `campoCsv` | 79-82 | `valor: unknown` | Escapa um campo CSV: aspas, virgula e quebra de linha. |
| `csvDeCartoes` | 84-126 | `cards: unknown, progress: unknown, ocultos: unknown` | Função auxiliar `csvDeCartoes`. |
| `parseBackup` | 132-182 | `text: string, t: Translator = defaultT` | Função auxiliar `parseBackup`. |
| `montarBackup` | 184-192 | `state: unknown, zone: unknown` | Função auxiliar `montarBackup`. |
| `montarImportacao` | 206-221 | `base: unknown, imported: PanelState, now: unknown` | Função auxiliar `montarImportacao`. |

### `card-utils.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 9-11 | `value: unknown` | Função auxiliar `isRecord`. |
| `isRealCard` | 13-17 | `card: unknown` | Função auxiliar `isRealCard`. |
| `isFlashcard` | 20-26 | `value: unknown` | Confere se o objeto ja tem a forma completa de um Flashcard. |
| `asFlashcards` | 28-30 | `value: readonly unknown[]` | Função auxiliar `asFlashcards`. |
| `cardDica` | 33-35 | `card: unknown` | A dica e opcional: cartao antigo ou importado sem ela continua valendo. |
| `cardDica2` | 37-39 | `card: unknown` | Função auxiliar `cardDica2`. |
| `normalizeCustomCards` | 41-79 | `list: unknown, reserved?: Iterable<string>` | Função auxiliar `normalizeCustomCards`. |
| `cardPai` | 81-84 | `cards: readonly T[] \| null \| undefined, card: T \| null \| undefined` | Função auxiliar `cardPai`. |
| `variacoesDoCartao` | 86-95 | `cards: readonly Flashcard[] \| null \| undefined, progress: unknown, cardId: string` | Função auxiliar `variacoesDoCartao`. |
| `variacaoPendenteDe` | 97-104 | `cards: readonly Flashcard[] \| null \| undefined, progress: unknown, cardId: string` | Função auxiliar `variacaoPendenteDe`. |
| `errosDoTema` | 106-125 | `cards: readonly Flashcard[] \| null \| undefined, progress: unknown, tag: string, limite: number` | Função auxiliar `errosDoTema`. |
| `dueCards` | 127-130 | `progress: unknown, cards: readonly Flashcard[] \| null \| undefined, today: string` | Função auxiliar `dueCards`. |
| `upcomingList` | 138-155 | `progress: unknown, cards: readonly T[] \| null \| undefined, today: string` | Função auxiliar `upcomingList`. |
| `alvoAdiantavel` | 157-177 | `futuros: readonly T[] \| null \| undefined, progress: unknown, today: string, cardId: unknown, options: { permitirRespondidaHoje?: boolean } = {}` | Função auxiliar `alvoAdiantavel`. |
| `primeiroAdiantavel` | 179-185 | `futuros: readonly T[] \| null \| undefined, progress: unknown, today: string` | Função auxiliar `primeiroAdiantavel`. |

### `cards.ts`

Sem funções nomeadas.

### `chat.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 35-37 | `value: unknown` | Função auxiliar `isRecord`. |
| `messageOf` | 39-41 | `value: unknown` | Função auxiliar `messageOf`. |
| `abrirConversa` | 47-89 | `{ sessions, uiWorkspace, workspaces, cwd, texto, t = defaultT, }: AbrirConversaOptions` | Cria a conversa, manda o texto como mensagem da pessoa e abre a Conversa. |

### `errors.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `asRecord` | 7-11 | `value: unknown` | Função auxiliar `asRecord`. |
| `pushErrorInfo` | 14-26 | `response: unknown, body: unknown` | Traduz a falha do envio. O 413 nao e falha passageira. |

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
| `isRecord` | 12-14 | `value: unknown` | Função auxiliar `isRecord`. |
| `comprimirImagem` | 17-68 | `file: File \| null \| undefined, t: Translator = defaultT` | Reduz a imagem no navegador para nao subir arquivo gigante. |
| `enviarImagem` | 71-96 | `dados: ImagemComprimida, t: Translator = defaultT` | Envia a imagem e devolve os metadados que o cartao guarda. |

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
| `isRecord` | 24-26 | `value: unknown` | Função auxiliar `isRecord`. |
| `isElementWithScrollIntoView` | 28-30 | `value: unknown` | Função auxiliar `isElementWithScrollIntoView`. |
| `isElementWithScrollTo` | 32-34 | `value: unknown` | Função auxiliar `isElementWithScrollTo`. |
| `isSettingsDocument` | 36-38 | `value: unknown` | Função auxiliar `isSettingsDocument`. |
| `isPluginNavigation` | 40-42 | `value: unknown` | Função auxiliar `isPluginNavigation`. |
| `scrollToPluginSettings` | 44-56 | `documentRef: SettingsDocument \| null \| undefined, timeoutMs: number` | Função auxiliar `scrollToPluginSettings`. |
| `step` | 47-54 | `none` | Função auxiliar `step`. |
| `openPluginSettings` | 62-86 | `ctx: unknown, packageName: string, options: OpenPluginSettingsOptions = {}` | Abre a pagina deste plugin no painel de Plugins do DSH. O servico e lido |
| `rolarParaTopoDoCartao` | 89-99 | `cartao: unknown, raiz: unknown` | Rola o painel ate o topo do cartao da pergunta; sem cartao, sobe o painel. |
| `abrirConfiguracoesDoPlugin` | 101-103 | `ctx: unknown` | Função auxiliar `abrirConfiguracoesDoPlugin`. |

### `prompts.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `montarPromptVariacao` | 18-47 | `{ card, tema, t = defaultT, }: { card: Flashcard; tema?: PromptTheme \| null; t?: Translator; }` | Função auxiliar `montarPromptVariacao`. |
| `montarPromptDestravar` | 49-103 | `{ card, tema, motivo, erros, explicacao, t = defaultT, }: { card: Flashcard; tema?: PromptTheme \| null; motivo?: unknown; erros?: readonly PromptError[] \| null; explicacao?: unknown; t?: Translator; }` | Função auxiliar `montarPromptDestravar`. |
| `montarPromptAjuda` | 105-154 | `{ card, tema, erros, explicacao, t = defaultT, }: { card: Flashcard; tema?: PromptTheme \| null; erros?: readonly PromptError[] \| null; explicacao?: unknown; t?: Translator; }` | Função auxiliar `montarPromptAjuda`. |

### `quadro.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `tokenDaCor` | 33-35 | `cor: CorDoQuadro` | Nome do token de tema que representa a cor escolhida. |
| `pontoNoQuadro` | 50-63 | `clientX: number, clientY: number, retangulo: RetanguloDoQuadro` | Converte a posição do toque em ponto de 0 a 1 dentro do quadro, preso às bordas. |
| `pontoNaTela` | 66-72 | `ponto: PontoDoQuadro, largura: number, altura: number` | Converte um ponto normalizado para a posição em pixels do canvas. |
| `acrescentarTraco` | 75-80 | `tracos: readonly TracoDoQuadro[], traco: TracoDoQuadro` | Devolve uma lista nova com o traço acrescentado no fim. |
| `desfazerUltimoTraco` | 83-87 | `tracos: readonly TracoDoQuadro[]` | Devolve uma lista nova sem o último traço. |

### `simulado-attempt.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `criarTentativa` | 28-30 | `none` | Começa uma tentativa nova na primeira questão. |
| `selecionarAlternativa` | 39-48 | `tentativa: SimuladoCustomTentativa, indice: number, totalAlternativas: number` | Guarda a alternativa escolhida enquanto a questão ainda aceita troca. |
| `confirmarResposta` | 57-71 | `tentativa: SimuladoCustomTentativa, simulado: SimuladoCustom` | Confere a alternativa escolhida e trava a questão. Sem escolha, não muda |
| `avancarQuestao` | 79-93 | `tentativa: SimuladoCustomTentativa, totalQuestoes: number` | Avança para a questão seguinte ou fecha o simulado no resumo. |
| `resumirTentativa` | 96-104 | `tentativa: SimuladoCustomTentativa` | Calcula acertos, total respondido e percentual inteiro. |
| `letraAlternativa` | 107-110 | `indice: number` | Letra visível da alternativa (A, B, C...). |

### `simulado-review.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `idDoCartaoDoSimulado` | 25-27 | `simulado: SimuladoCustom, indice: number` | Identificador estável de um cartão de revisão para uma questão do simulado. |
| `montarCartaoDoSimulado` | 39-72 | `simulado: SimuladoCustom, indice: number, at: string` | Monta o cartão de revisão com o texto que a questão tinha no simulado. |
| `registrarRespostaDoSimulado` | 86-127 | `state: PanelState, simulado: SimuladoCustom, indice: number, correta: boolean, today: string, at: string` | Só a resposta errada entra na revisão. Acerto não cria cartão e não mexe em |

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
| `isRecord` | 19-21 | `value: unknown` | Função auxiliar `isRecord`. |
| `normalizeLast` | 23-31 | `raw: unknown` | Função auxiliar `normalizeLast`. |
| `progressOf` | 33-35 | `raw: unknown` | Função auxiliar `progressOf`. |
| `migrateState` | 39-106 | `raw: unknown` | Função auxiliar `migrateState`. |
| `mergePanelStates` | 109-112 | `local: PanelState, remote: PanelState` | Funde dois estados normalizados do painel, preservando o desfazer local. |
| `loadState` | 114-139 | `none` | Função auxiliar `loadState`. |
| `saveState` | 141-150 | `state: unknown, at?: string` | Função auxiliar `saveState`. |
| `diskPayload` | 153-169 | `state: PanelState` | O que vai para o disco: sem o desfazer, que e so da sessao. |
| `tombstonesForImport` | 171-180 | `currentCards: readonly Flashcard[] \| null \| undefined, importedCards: readonly Flashcard[] \| null \| undefined, at: string` | Função auxiliar `tombstonesForImport`. |
| `themeContentKey` | 183-189 | `themes: unknown` | So o mapa de temas, para o painel distinguir mudanca de tema de progresso. |
| `progressContentKey` | 192-198 | `progress: unknown` | Chave do mapa de progresso, usada para detectar mudancas entre aparelhos. |
| `updatedAtOf` | 200-202 | `value: unknown` | Função auxiliar `updatedAtOf`. |
