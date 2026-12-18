# src/client/hooks

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `useAlternativaDaFila.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useAlternativaDaFila` | 23-40 | `cardId: string, revealed: boolean` | Escolha de alternativa do cartão atual da fila do dia. Fica no fim da |

### `useCardAdmin.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 44-50 | `error: unknown` | Função auxiliar `errorMessage`. |
| `useCardAdmin` | 52-252 | `options: UseCardAdminOptions` | Função auxiliar `useCardAdmin`. |
| `abrirEdicao` | 71-81 | `card: Flashcard` | Função auxiliar `abrirEdicao`. |
| `salvarEdicao` | 83-105 | `cardId: string` | Função auxiliar `salvarEdicao`. |
| `escolherImagem` | 107-110 | `alvo: string` | Função auxiliar `escolherImagem`. |
| `anexarImagem` | 112-127 | `file: File \| null, alvo: string` | Função auxiliar `anexarImagem`. |
| `aoEscolherArquivo` | 129-133 | `event: ChangeEvent<HTMLInputElement>` | Função auxiliar `aoEscolherArquivo`. |
| `removerImagem` | 135-138 | `alvo: string` | Função auxiliar `removerImagem`. |
| `colarImagem` | 140-150 | `event: ClipboardEvent<HTMLDivElement>, alvo: string` | Função auxiliar `colarImagem`. |
| `arquivarCartao` | 152-156 | `cardId: string, oculto: boolean` | Função auxiliar `arquivarCartao`. |
| `revisarAgora` | 158-161 | `none` | Função auxiliar `revisarAgora`. |
| `startSmallCard` | 163-172 | `card: Flashcard` | Função auxiliar `startSmallCard`. |
| `addCard` | 174-224 | `none` | Função auxiliar `addCard`. |
| `confirmarRemoveCard` | 226-241 | `none` | Função auxiliar `confirmarRemoveCard`. |
| `pedirRemoveCard` | 243-245 | `id: string` | Função auxiliar `pedirRemoveCard`. |

### `useConfiguracoes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 55-57 | `value: unknown` | Função auxiliar `isRecord`. |
| `settingsOf` | 59-61 | `data: unknown` | Função auxiliar `settingsOf`. |
| `pastaDe` | 63-67 | `settings: unknown` | Função auxiliar `pastaDe`. |
| `nomeDe` | 69-71 | `settings: unknown` | Função auxiliar `nomeDe`. |
| `dataDe` | 73-75 | `settings: unknown` | Função auxiliar `dataDe`. |
| `errorMessage` | 77-79 | `error: unknown` | Função auxiliar `errorMessage`. |
| `useConfiguracoes` | 81-380 | `{ appCtx, t = defaultT }: UseConfiguracoesOptions` | Função auxiliar `useConfiguracoes`. |
| `aplicarAjustes` | 100-111 | `data: unknown` | Função auxiliar `aplicarAjustes`. |
| `carregar` | 113-145 | `none` | Função auxiliar `carregar`. |
| `atual` | 121-121 | `none` | Função auxiliar `atual`. |
| `enviar` | 153-187 | `patch: Record<string, unknown>, mensagem: string, aoConcluir?: (data: unknown) => void` | Função auxiliar `enviar`. |
| `salvar` | 189-196 | `campo: keyof ConfiguracoesAjustes, valor: boolean` | Função auxiliar `salvar`. |
| `salvarPasta` | 198-205 | `none` | Função auxiliar `salvarPasta`. |
| `salvarNome` | 207-213 | `none` | Função auxiliar `salvarNome`. |
| `salvarDataProva` | 215-221 | `none` | Função auxiliar `salvarDataProva`. |
| `escolherPasta` | 223-241 | `none` | Função auxiliar `escolherPasta`. |
| `buscarConfigEEstado` | 243-257 | `none` | Função auxiliar `buscarConfigEEstado`. |
| `baixarArquivo` | 259-267 | `texto: string, tipo: string, nomeArquivo: string` | Função auxiliar `baixarArquivo`. |
| `exportar` | 269-287 | `none` | Função auxiliar `exportar`. |
| `exportarCartoes` | 289-310 | `none` | Função auxiliar `exportarCartoes`. |
| `importar` | 312-332 | `event: ChangeEvent<HTMLInputElement>` | Função auxiliar `importar`. |
| `confirmarImportacao` | 334-372 | `none` | Função auxiliar `confirmarImportacao`. |

### `useDisplayRuntimeState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useDisplayRuntimeState` | 17-24 | `none` | Função auxiliar `useDisplayRuntimeState`. |

### `useHostSettingsState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useHostSettingsState` | 23-37 | `none` | Função auxiliar `useHostSettingsState`. |

### `useHostSync.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `PushHttpError.constructor` | 18-21 | `message: string, info: PushErrorInfo` | Função auxiliar `PushHttpError.constructor`. |
| `isRecord` | 40-42 | `value: unknown` | Função auxiliar `isRecord`. |
| `useHostSync` | 44-326 | `options: UseHostSyncOptions` | Função auxiliar `useHostSync`. |
| `applySettings` | 58-78 | `data: unknown` | Função auxiliar `applySettings`. |
| `refreshSettings` | 80-94 | `none` | Função auxiliar `refreshSettings`. |
| `runPush` | 98-154 | `none` | Função auxiliar `runPush`. |
| `commit` | 156-163 | `next: PanelState` | Função auxiliar `commit`. |
| `pull` | 239-287 | `none` | Função auxiliar `pull`. |
| `onWake` | 289-292 | `none` | Função auxiliar `onWake`. |
| `changeLimit` | 303-323 | `value: number` | Função auxiliar `changeLimit`. |

### `usePainelBase.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `usePainelBase` | 27-46 | `none` | Função auxiliar `usePainelBase`. |

### `usePanelDerived.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `usePanelDerived` | 66-211 | `input: PanelDerivedInput` | Função auxiliar `usePanelDerived`. |

### `usePanelRefs.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `usePanelRefs` | 18-34 | `initialState: PanelState` | Função auxiliar `usePanelRefs`. |

### `useQuadroState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useQuadroState` | 25-44 | `none` | Guarda o quadro aberto e os traços da sessão enquanto o painel está montado. |

### `useQuestionsState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useQuestionsState` | 20-33 | `none` | Função auxiliar `useQuestionsState`. |

### `useReviewSession.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 51-53 | `value: unknown` | Função auxiliar `isRecord`. |
| `errorMessage` | 55-58 | `error: unknown` | Função auxiliar `errorMessage`. |
| `useReviewSession` | 60-347 | `options: UseReviewSessionOptions` | Função auxiliar `useReviewSession`. |
| `tick` | 86-86 | `none` | Função auxiliar `tick`. |
| `temaDoCartao` | 132-135 | `card: Flashcard \| null` | Função auxiliar `temaDoCartao`. |
| `abrirConfiguracoes` | 137-137 | `none` | Função auxiliar `abrirConfiguracoes`. |
| `serviceOf` | 139-142 | `name: string` | Função auxiliar `serviceOf`. |
| `iniciarChat` | 144-182 | `tipo: 'variacao' \| 'ajuda' \| 'destravar', cardAlvo?: Flashcard \| null` | Função auxiliar `iniciarChat`. |
| `answer` | 184-204 | `ok: boolean, causa?: string` | Função auxiliar `answer`. |
| `snooze` | 206-214 | `none` | Função auxiliar `snooze`. |
| `undo` | 216-230 | `none` | Função auxiliar `undo`. |
| `lerBaseAtualizada` | 233-250 | `none` | Função auxiliar `lerBaseAtualizada`. |
| `adiantarUma` | 252-310 | `cardId = ''` | Função auxiliar `adiantarUma`. |
| `limparFiltros` | 312-316 | `none` | Função auxiliar `limparFiltros`. |

### `useRevisaoPanel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useRevisaoPanel` | 55-121 | `props: RevisaoPanelHookProps` | Função auxiliar `useRevisaoPanel`. |

### `useRevisaoUiState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useRevisaoUiState` | 32-52 | `none` | Função auxiliar `useRevisaoUiState`. |

### `useSimuladoCustom.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `errorMessage` | 49-52 | `error: unknown` | Função auxiliar `errorMessage`. |
| `useSimuladoCustom` | 68-280 | `options: UseSimuladoCustomOptions` | Carrega o simulado criado pelo chat, acompanha mudanças no arquivo do |
| `carregar` | 80-131 | `none` | Função auxiliar `carregar`. |
| `aoVoltar` | 136-138 | `none` | Função auxiliar `aoVoltar`. |
| `alternar` | 183-200 | `none` | Função auxiliar `alternar`. |
| `fechar` | 202-204 | `none` | Função auxiliar `fechar`. |
| `selecionar` | 206-214 | `indice: number` | Função auxiliar `selecionar`. |
| `confirmar` | 216-222 | `none` | Função auxiliar `confirmar`. |
| `avancar` | 224-230 | `none` | Função auxiliar `avancar`. |
| `refazer` | 232-236 | `none` | Função auxiliar `refazer`. |
| `serviceOf` | 238-241 | `name: string` | Função auxiliar `serviceOf`. |
| `iniciarChat` | 243-267 | `none` | Função auxiliar `iniciarChat`. |

### `useSimuladoEngine.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `faseValida` | 36-40 | `value: unknown, fallback: SimuladoFase` | Função auxiliar `faseValida`. |
| `useSimuladoEngine` | 42-216 | `options: UseSimuladoEngineOptions` | Função auxiliar `useSimuladoEngine`. |
| `escolherMateriaSimulado` | 88-91 | `materia: string` | Função auxiliar `escolherMateriaSimulado`. |
| `escolherAreaSimulado` | 93-98 | `area: string` | Função auxiliar `escolherAreaSimulado`. |
| `iniciarSimulado` | 100-141 | `none` | Função auxiliar `iniciarSimulado`. |
| `revelarSimulado` | 143-147 | `none` | Função auxiliar `revelarSimulado`. |
| `marcarSimulado` | 149-171 | `ok: boolean, causa?: string` | Função auxiliar `marcarSimulado`. |
| `pularSimulado` | 173-188 | `none` | Função auxiliar `pularSimulado`. |
| `proximaSimulado` | 190-205 | `none` | Função auxiliar `proximaSimulado`. |
| `fecharSimulado` | 207-210 | `none` | Função auxiliar `fecharSimulado`. |

### `useSimuladoState.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `useSimuladoState` | 27-44 | `none` | Função auxiliar `useSimuladoState`. |

### `useSources.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `isRecord` | 23-25 | `value: unknown` | Função auxiliar `isRecord`. |
| `errorMessage` | 27-29 | `error: unknown` | Função auxiliar `errorMessage`. |
| `useSources` | 31-151 | `options: UseSourcesOptions` | Função auxiliar `useSources`. |
| `refreshSources` | 43-58 | `none` | Função auxiliar `refreshSources`. |
| `salvarAjuste` | 72-102 | `patch: Record<string, unknown>, aoFalhar: ((motivo: string) => void) \| undefined, aoConcluir?: () => void` | Função auxiliar `salvarAjuste`. |
| `addDomain` | 104-116 | `none` | Função auxiliar `addDomain`. |
| `removeDomain` | 118-123 | `domain: string` | Função auxiliar `removeDomain`. |
| `allowBlockedHost` | 126-134 | `host: string` | Função auxiliar `allowBlockedHost`. |
| `clearBlockedList` | 136-148 | `none` | Função auxiliar `clearBlockedList`. |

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
