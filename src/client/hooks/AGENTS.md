# src/client/hooks

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `useAlternativaDaFila.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useAlternativaDaFila` | 21-38 | `cardId: string, revealed: boolean` | Escolha de alternativa do cartão atual da fila do dia. A escolha é |

### `useCardAdmin.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useCardAdmin` | 46-246 | `options: UseCardAdminOptions` | Função auxiliar `useCardAdmin`. |
| `abrirEdicao` | 65-75 | `card: Flashcard` | Função auxiliar `abrirEdicao`. |
| `salvarEdicao` | 77-99 | `cardId: string` | Função auxiliar `salvarEdicao`. |
| `escolherImagem` | 101-104 | `alvo: string` | Função auxiliar `escolherImagem`. |
| `anexarImagem` | 106-121 | `file: File \| null, alvo: string` | Função auxiliar `anexarImagem`. |
| `aoEscolherArquivo` | 123-127 | `event: ChangeEvent<HTMLInputElement>` | Função auxiliar `aoEscolherArquivo`. |
| `removerImagem` | 129-132 | `alvo: string` | Função auxiliar `removerImagem`. |
| `colarImagem` | 134-144 | `event: ClipboardEvent<HTMLDivElement>, alvo: string` | Função auxiliar `colarImagem`. |
| `arquivarCartao` | 146-150 | `cardId: string, oculto: boolean` | Função auxiliar `arquivarCartao`. |
| `revisarAgora` | 152-155 | `none` | Função auxiliar `revisarAgora`. |
| `startSmallCard` | 157-166 | `card: Flashcard` | Função auxiliar `startSmallCard`. |
| `addCard` | 168-218 | `none` | Função auxiliar `addCard`. |
| `confirmarRemoveCard` | 220-235 | `none` | Função auxiliar `confirmarRemoveCard`. |
| `pedirRemoveCard` | 237-239 | `id: string` | Função auxiliar `pedirRemoveCard`. |

### `useConfiguracoes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `settingsOf` | 58-60 | `data: unknown` | Função auxiliar `settingsOf`. |
| `pastaDe` | 62-66 | `settings: unknown` | Função auxiliar `pastaDe`. |
| `nomeDe` | 68-70 | `settings: unknown` | Função auxiliar `nomeDe`. |
| `dataDe` | 72-74 | `settings: unknown` | Função auxiliar `dataDe`. |
| `useConfiguracoes` | 77-376 | `{ appCtx, t = defaultT }: UseConfiguracoesOptions` | Função auxiliar `useConfiguracoes`. |
| `aplicarAjustes` | 96-107 | `data: unknown` | Função auxiliar `aplicarAjustes`. |
| `carregar` | 109-141 | `none` | Função auxiliar `carregar`. |
| `atual` | 117-117 | `none` | Função auxiliar `atual`. |
| `enviar` | 149-183 | `patch: Record<string, unknown>, mensagem: string, aoConcluir?: (data: unknown) => void` | Função auxiliar `enviar`. |
| `salvar` | 185-192 | `campo: keyof ConfiguracoesAjustes, valor: boolean` | Função auxiliar `salvar`. |
| `salvarPasta` | 194-201 | `none` | Função auxiliar `salvarPasta`. |
| `salvarNome` | 203-209 | `none` | Função auxiliar `salvarNome`. |
| `salvarDataProva` | 211-217 | `none` | Função auxiliar `salvarDataProva`. |
| `escolherPasta` | 219-237 | `none` | Função auxiliar `escolherPasta`. |
| `buscarConfigEEstado` | 239-253 | `none` | Função auxiliar `buscarConfigEEstado`. |
| `baixarArquivo` | 255-263 | `texto: string, tipo: string, nomeArquivo: string` | Função auxiliar `baixarArquivo`. |
| `exportar` | 265-283 | `none` | Função auxiliar `exportar`. |
| `exportarCartoes` | 285-306 | `none` | Função auxiliar `exportarCartoes`. |
| `importar` | 308-328 | `event: ChangeEvent<HTMLInputElement>` | Função auxiliar `importar`. |
| `confirmarImportacao` | 330-368 | `none` | Função auxiliar `confirmarImportacao`. |

### `useDisplayRuntimeState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useDisplayRuntimeState` | 17-24 | `none` | Função auxiliar `useDisplayRuntimeState`. |

### `useHostPulse.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useHostPulse` | 25-86 | `options: UseHostPulseOptions` | Única tarefa de polling do painel: confere o pulso a cada dez segundos e |
| `check` | 38-74 | `none` | Função auxiliar `check`. |
| `onWake` | 76-76 | `none` | Função auxiliar `onWake`. |

### `useHostSettingsState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useHostSettingsState` | 23-37 | `none` | Função auxiliar `useHostSettingsState`. |

### `useHostSync.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `PushHttpError.constructor` | 19-22 | `message: string, info: PushErrorInfo` | Função auxiliar `PushHttpError.constructor`. |
| `useHostSync` | 43-317 | `options: UseHostSyncOptions` | Função auxiliar `useHostSync`. |
| `applySettings` | 58-78 | `data: unknown` | Função auxiliar `applySettings`. |
| `refreshSettings` | 80-95 | `none` | Função auxiliar `refreshSettings`. |
| `runPush` | 99-158 | `none` | Função auxiliar `runPush`. |
| `pullState` | 160-212 | `none` | Função auxiliar `pullState`. |
| `commit` | 214-221 | `next: PanelState` | Função auxiliar `commit`. |
| `changeLimit` | 291-314 | `value: number` | Função auxiliar `changeLimit`. |

### `usePainelBase.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `usePainelBase` | 27-46 | `none` | Função auxiliar `usePainelBase`. |

### `usePanelDerived.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `deriveCore` | 74-134 | `input: PanelDerivedInput` | Calcula os valores derivados que dependem do estado, da fila e dos temas. |
| `totalDeCausas` | 136-138 | `total: Causas, row: ThemeRankingRow, key: (typeof CAUSAS)[number]` | Função auxiliar `totalDeCausas`. |
| `contarMateriasPorTema` | 140-148 | `temas: ThemeRankingRow[]` | Função auxiliar `contarMateriasPorTema`. |
| `contarMateriasComErro` | 150-158 | `cards: Flashcard[], progress: PanelState['progress']` | Função auxiliar `contarMateriasComErro`. |
| `areasComMarcacoes` | 160-167 | `materiasComErro: [string, number][]` | Função auxiliar `areasComMarcacoes`. |
| `filtrarTemas` | 169-192 | `temas: ThemeRankingRow[], cartoesPorTema: Map<string, Flashcard[]>, temasEmpacotados: Set<string>, statusFiltro: ThemeStatusFilter, materiaFiltro: string, buscaChave: string` | Função auxiliar `filtrarTemas`. |
| `derivePanel` | 195-210 | `input: PanelDerivedInput` | Calcula o modelo inteiro sem hooks, para os testes montarem a view. |
| `usePanelDerived` | 212-239 | `input: PanelDerivedInput` | Função auxiliar `usePanelDerived`. |

### `usePanelRefs.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `usePanelRefs` | 18-34 | `initialState: PanelState` | Função auxiliar `usePanelRefs`. |

### `useQuadroReconhecimento.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useQuadroReconhecimento` | 22-63 | `textoInicial = ''` | Guarda o texto reconhecido da sessão, sem tocar nos traços do quadro. |
| `converter` | 28-41 | `dataUrl: string` | Função auxiliar `converter`. |

### `useQuadroState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useQuadroState` | 34-71 | `inicial: QuadroInicial \| null = null` | Guarda o quadro aberto e a ferramenta da sessão; os traços moram no componente do quadro. |

### `useQuadroTracos.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useQuadroTracos` | 17-27 | `inicial: readonly TracoDoQuadro[] = []` | Guarda os traços da sessão perto do canvas, fora do estado raiz do painel. |

### `useQuestionsState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useQuestionsState` | 20-33 | `none` | Função auxiliar `useQuestionsState`. |

### `useReviewSession.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useReviewSession` | 61-350 | `options: UseReviewSessionOptions` | Função auxiliar `useReviewSession`. |
| `tick` | 87-87 | `none` | Função auxiliar `tick`. |
| `temaDoCartao` | 133-136 | `card: Flashcard \| null` | Função auxiliar `temaDoCartao`. |
| `abrirConfiguracoes` | 138-138 | `none` | Função auxiliar `abrirConfiguracoes`. |
| `iniciarChat` | 140-185 | `tipo: 'variacao' \| 'ajuda' \| 'destravar', cardAlvo?: Flashcard \| null, resultadoAlvo?: ResultadoRevisao \| null, workspaceRootAlvo?: string` | Função auxiliar `iniciarChat`. |
| `answer` | 187-207 | `ok: boolean, causa?: string` | Função auxiliar `answer`. |
| `snooze` | 209-217 | `none` | Função auxiliar `snooze`. |
| `undo` | 219-233 | `none` | Função auxiliar `undo`. |
| `lerBaseAtualizada` | 236-253 | `none` | Função auxiliar `lerBaseAtualizada`. |
| `adiantarUma` | 255-313 | `cardId = ''` | Função auxiliar `adiantarUma`. |
| `limparFiltros` | 315-319 | `none` | Função auxiliar `limparFiltros`. |

### `useRevisaoPanel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useRevisaoPanel` | 59-147 | `props: RevisaoPanelHookProps` | Função auxiliar `useRevisaoPanel`. |

### `useRevisaoUiState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useRevisaoUiState` | 32-52 | `none` | Função auxiliar `useRevisaoUiState`. |

### `useSessaoPainel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useSessaoInicial` | 44-48 | `none` | Lê uma vez o retrato local, para os estados nascerem já restaurados. |
| `agora` | 50-52 | `none` | Função auxiliar `agora`. |
| `enviarDocumento` | 54-62 | `doc: SessaoPainelDocumento, keepalive = false` | Função auxiliar `enviarDocumento`. |
| `useSessaoPainel` | 69-301 | `options: UseSessaoPainelOptions` | Grava cada seção na cópia local assim que muda e sincroniza com o servidor. |
| `agendarEnvio` | 94-100 | `doc: SessaoPainelDocumento` | Função auxiliar `agendarEnvio`. |
| `salvarMini` | 102-109 | `estado: SimuladoState \| null, minimizado: boolean` | Função auxiliar `salvarMini`. |
| `salvarCustom` | 111-118 | `secaoBase: Omit<SecaoCustomSessao, 'salvoEm'>` | Função auxiliar `salvarCustom`. |
| `salvarQuadro` | 120-136 | `campos: CamposSessaoQuadro` | Função auxiliar `salvarQuadro`. |
| `aoSumir` | 236-276 | `none` | Função auxiliar `aoSumir`. |
| `aoEsconder` | 277-279 | `none` | Função auxiliar `aoEsconder`. |

### `useSimuladoCustom.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useSimuladoCustom` | 79-399 | `options: UseSimuladoCustomOptions` | Carrega o simulado criado pelo chat, acompanha mudanças no arquivo do |
| `restaurarDaSecao` | 95-116 | `secao: SecaoCustomSessao \| null, simulado: SimuladoCustom, atual: SimuladoCustomUiState` | Função auxiliar `restaurarDaSecao`. |
| `carregar` | 118-186 | `none` | Função auxiliar `carregar`. |
| `alternar` | 216-234 | `none` | Função auxiliar `alternar`. |
| `fechar` | 236-238 | `none` | Função auxiliar `fechar`. |
| `selecionar` | 240-249 | `indice: number` | Função auxiliar `selecionar`. |
| `confirmar` | 251-258 | `none` | Função auxiliar `confirmar`. |
| `marcarChute` | 265-284 | `none` | Função auxiliar `marcarChute`. |
| `avancar` | 286-295 | `none` | Função auxiliar `avancar`. |
| `refazer` | 297-302 | `none` | Função auxiliar `refazer`. |
| `iniciarChat` | 304-315 | `none` | Função auxiliar `iniciarChat`. |
| `pedirGeracaoNovo` | 317-321 | `none` | Função auxiliar `pedirGeracaoNovo`. |
| `cancelarGeracaoNovo` | 323-325 | `none` | Função auxiliar `cancelarGeracaoNovo`. |
| `gerarNovoSimulado` | 332-369 | `none` | Função auxiliar `gerarNovoSimulado`. |
| `aplicarSessaoSalva` | 371-376 | `secao: SecaoCustomSessao` | Função auxiliar `aplicarSessaoSalva`. |
| `alternarMinimizado` | 378-380 | `none` | Função auxiliar `alternarMinimizado`. |

### `useSimuladoEngine.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `faseValida` | 38-42 | `value: unknown, fallback: SimuladoFase` | Função auxiliar `faseValida`. |
| `useSimuladoEngine` | 44-247 | `options: UseSimuladoEngineOptions` | Função auxiliar `useSimuladoEngine`. |
| `escolherMateriaSimulado` | 90-93 | `materia: string` | Função auxiliar `escolherMateriaSimulado`. |
| `escolherAreaSimulado` | 95-100 | `area: string` | Função auxiliar `escolherAreaSimulado`. |
| `abrirBateria` | 102-126 | `lista: ReturnType<typeof montarSimulado>, filtros: SimuladoFiltros` | Função auxiliar `abrirBateria`. |
| `iniciarSimulado` | 128-152 | `none` | Função auxiliar `iniciarSimulado`. |
| `treinarTema` | 154-172 | `key: string, label: string` | Função auxiliar `treinarTema`. |
| `revelarSimulado` | 174-178 | `none` | Função auxiliar `revelarSimulado`. |
| `marcarSimulado` | 180-202 | `ok: boolean, causa?: string` | Função auxiliar `marcarSimulado`. |
| `pularSimulado` | 204-219 | `none` | Função auxiliar `pularSimulado`. |
| `proximaSimulado` | 221-236 | `none` | Função auxiliar `proximaSimulado`. |
| `fecharSimulado` | 238-241 | `none` | Função auxiliar `fecharSimulado`. |

### `useSimuladoState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useSimuladoState` | 30-50 | `inicial: SimuladoState \| null = null, minimizadoInicial = false` | Função auxiliar `useSimuladoState`. |

### `useSources.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useSources` | 27-144 | `options: UseSourcesOptions` | Função auxiliar `useSources`. |
| `refreshSources` | 39-55 | `none` | Função auxiliar `refreshSources`. |
| `salvarAjuste` | 65-95 | `patch: Record<string, unknown>, aoFalhar: ((motivo: string) => void) \| undefined, aoConcluir?: () => void` | Função auxiliar `salvarAjuste`. |
| `addDomain` | 97-109 | `none` | Função auxiliar `addDomain`. |
| `removeDomain` | 111-116 | `domain: string` | Função auxiliar `removeDomain`. |
| `allowBlockedHost` | 119-127 | `host: string` | Função auxiliar `allowBlockedHost`. |
| `clearBlockedList` | 129-141 | `none` | Função auxiliar `clearBlockedList`. |

### `useSourcesState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useSourcesState` | 22-36 | `none` | Função auxiliar `useSourcesState`. |

### `useThemeAdmin.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useThemeAdmin` | 25-81 | `options: UseThemeAdminOptions` | Função auxiliar `useThemeAdmin`. |
| `saveThemeName` | 35-50 | `key: string` | Função auxiliar `saveThemeName`. |
| `salvarMescla` | 52-60 | `fromKey: string, fromLabel: string` | Função auxiliar `salvarMescla`. |
| `confirmarMescla` | 62-78 | `none` | Função auxiliar `confirmarMescla`. |
