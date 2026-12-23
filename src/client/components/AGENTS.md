# src/client/components

Índice gerado por `scripts/agents-index.ts`. Atualize com `npm run agents`.

## Index

### `AlternativasDaQuestao.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `estiloDaAlternativa` | 29-43 | `indice: number, selecionada: number \| null, revelada: boolean, correta: number` | Função auxiliar `estiloDaAlternativa`. |
| `estiloLinhaAlternativa` | 45-61 | `base: EstiloAlternativa, desabilitada: boolean` | Função auxiliar `estiloLinhaAlternativa`. |
| `AlternativasDaQuestao` | 71-96 | `props: AlternativasDaQuestaoProps` | Grupo de alternativas compartilhado pelo Simulado do chat e pela fila do |

### `AvisoLocal.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `AvisoLocal` | 14-37 | `props: AvisoLocalProps` | Função auxiliar `AvisoLocal`. |

### `BlocoEmpacotados.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `BlocoEmpacotados` | 16-41 | `props: BlocoEmpacotadosProps` | Função auxiliar `BlocoEmpacotados`. |

### `BlocoResultado.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `BlocoResultado` | 24-58 | `props: BlocoResultadoProps` | Função auxiliar `BlocoResultado`. |

### `Cabecalho.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Cabecalho` | 28-94 | `props: CabecalhoProps` | Função auxiliar `Cabecalho`. |

### `ConfiguracoesDoPlugin.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ConfiguracoesDoPlugin` | 19-129 | `props: ConfiguracoesDoPluginProps` | Configuracoes do plugin na pagina do bundle, no painel de Plugins. |

### `Constancia.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Constancia` | 19-85 | `props: ConstanciaProps` | Função auxiliar `Constancia`. |

### `ControlesDoQuadro.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ControlesDoQuadro` | 26-69 | `props: ControlesDoQuadroProps` | Barra de cores do quadro, com o estado ativo visível. |

### `DashboardTemas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `DashboardTemas` | 67-222 | `props: DashboardTemasProps` | Função auxiliar `DashboardTemas`. |

### `EditorDeAlternativas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `letraDaAlternativa` | 15-17 | `indice: number` | Função auxiliar `letraDaAlternativa`. |
| `EditorDeAlternativas` | 26-81 | `props: EditorDeAlternativasProps` | Editor usado no formulário de cartão novo. Começa com duas alternativas e |
| `alterarTexto` | 33-35 | `indice: number, valor: string` | Função auxiliar `alterarTexto`. |
| `remover` | 37-44 | `indice: number` | Função auxiliar `remover`. |

### `EnunciadoFixo.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `EnunciadoFixo` | 30-70 | `props: EnunciadoFixoProps` | Faixa do enunciado da questão ativa, com a mesma caixa nos dois estados: |
| `AreaDoEnunciado` | 87-109 | `props: AreaDoEnunciadoProps` | Moldura pai da faixa, da questão ativa e do quadro. Por ser a caixa pai |

### `Ferramentas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Ferramentas` | 24-53 | `props: FerramentasProps` | Função auxiliar `Ferramentas`. |

### `FilaDoDia.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `FilaDoDia` | 60-279 | `props: FilaDoDiaProps` | Função auxiliar `FilaDoDia`. |

### `Fontes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Fontes` | 24-106 | `props: FontesProps` | Função auxiliar `Fontes`. |

### `Formulario.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Formulario` | 23-51 | `props: FormularioProps` | Função auxiliar `Formulario`. |

### `ImagemDoCartao.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ImagemDoCartao` | 9-31 | `props: { imagem?: ImageMeta \| null; t?: Translator }` | Mostra a imagem do cartao; se o arquivo sumiu, avisa sem quebrar. |

### `MeusCartoes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `MeusCartoes` | 16-36 | `props: MeusCartoesProps` | Função auxiliar `MeusCartoes`. |

### `ModaisDeConfirmacao.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ModaisDeConfirmacao` | 19-44 | `props: ModaisDeConfirmacaoProps` | Modais de confirmação de remover cartão e de fundir temas, no fim do painel. |
| `rodape` | 22-25 | `aoFechar: () => void, aoConfirmar: () => void, rotuloConfirmar: string` | Função auxiliar `rodape`. |

### `Modo.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `Modo` | 17-43 | `props: ModoProps` | Função auxiliar `Modo`. |

### `PerguntasFuturas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `PerguntasFuturas` | 21-64 | `props: PerguntasFuturasProps` | Função auxiliar `PerguntasFuturas`. |

### `QuadroDaSessao.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `QuadroDaSessao` | 38-159 | `props: QuadroDaSessaoProps` | Mantém os traços vivos enquanto o painel está montado, mas fora do estado |
| `aoSair` | 91-100 | `none` | Função auxiliar `aoSair`. |
| `adicionarTraco` | 107-110 | `traco: TracoDoQuadro` | Função auxiliar `adicionarTraco`. |
| `desfazerTraco` | 111-114 | `none` | Função auxiliar `desfazerTraco`. |
| `limparTracos` | 115-118 | `none` | Função auxiliar `limparTracos`. |
| `alterarTexto` | 119-122 | `texto: string` | Função auxiliar `alterarTexto`. |

### `QuadroDeAnotacoes.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `resolverCores` | 38-57 | `canvas: HTMLCanvasElement` | Função auxiliar `resolverCores`. |
| `desenharTraco` | 82-106 | `ctx: CanvasRenderingContext2D, traco: TracoDoQuadro, largura: number, altura: number` | Função auxiliar `desenharTraco`. |
| `QuadroDeAnotacoes` | 109-396 | `props: QuadroDeAnotacoesProps` | Quadro de rascunho em memória: desenha com o dedo, caneta ou mouse. |
| `redesenhar` | 124-144 | `none` | Função auxiliar `redesenhar`. |
| `ajustarTamanho` | 146-174 | `none` | Função auxiliar `ajustarTamanho`. |
| `estenderTraco` | 208-239 | `event: ReactPointerEvent<HTMLCanvasElement>` | Função auxiliar `estenderTraco`. |
| `iniciarTraco` | 241-259 | `event: ReactPointerEvent<HTMLCanvasElement>` | Função auxiliar `iniciarTraco`. |
| `moverTraco` | 261-264 | `event: ReactPointerEvent<HTMLCanvasElement>` | Função auxiliar `moverTraco`. |
| `terminarTraco` | 266-290 | `event: ReactPointerEvent<HTMLCanvasElement>, cancelar: boolean` | Função auxiliar `terminarTraco`. |
| `perderCaptura` | 292-294 | `event: ReactPointerEvent<HTMLCanvasElement>` | Função auxiliar `perderCaptura`. |
| `converterEscrita` | 296-307 | `none` | Função auxiliar `converterEscrita`. |
| `criarCanvas` | 299-299 | `none` | Função auxiliar `criarCanvas`. |

### `ReconhecimentoDoQuadro.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `ReconhecimentoDoQuadro` | 35-137 | `props: ReconhecimentoDoQuadroProps` | Texto convertido da escrita, editável e com os destinos possíveis, em seção recolhível. |
| `copiar` | 42-52 | `none` | Função auxiliar `copiar`. |
| `usarNaExplicacao` | 54-58 | `none` | Função auxiliar `usarNaExplicacao`. |
| `mensagemAviso` | 60-68 | `none` | Função auxiliar `mensagemAviso`. |

### `RevisaoIcon.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `RevisaoIcon` | 4-14 | `{ size }: { size?: number }` | Função auxiliar `RevisaoIcon`. |

### `RevisaoPanel.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `RevisaoPanel` | 13-18 | `props: RevisaoPanelProps` | Liga os hooks do painel à view puramente apresentacional. |

### `RevisaoPanelView.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `RevisaoPanelView` | 38-394 | `props: RevisaoPanelViewProps` | Função auxiliar `RevisaoPanelView`. |

### `RumoProva.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `RumoProva` | 17-66 | `props: RumoProvaProps` | Função auxiliar `RumoProva`. |

### `SimuladoBloco.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `SimuladoBloco` | 32-168 | `props: SimuladoBlocoProps` | Função auxiliar `SimuladoBloco`. |

### `SimuladoCaixa.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `SimuladoCaixa` | 31-104 | `props: SimuladoCaixaProps` | Função auxiliar `SimuladoCaixa`. |

### `SimuladoCustomBloco.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `SimuladoCustomBloco` | 40-216 | `props: SimuladoCustomBlocoProps` | Bloco do simulado personalizado: caixa vazia, questão com alternativas, |
| `confirmacaoDeNovo` | 52-58 | `none` | Função auxiliar `confirmacaoDeNovo`. |
| `acoesDoSimulado` | 64-74 | `mostrarRecomecar: boolean` | Função auxiliar `acoesDoSimulado`. |

### `TemaCartaoLinha.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `TemaCartaoLinha` | 32-73 | `props: TemaCartaoLinhaProps` | Função auxiliar `TemaCartaoLinha`. |

### `TemaLinha.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `TemaLinha` | 53-205 | `props: TemaLinhaProps` | Função auxiliar `TemaLinha`. |
| `barra` | 75-86 | `nivel: number` | Função auxiliar `barra`. |
| `seloDoTema` | 88-97 | `none` | Função auxiliar `seloDoTema`. |

### `ui.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `botao` | 8-14 | `label: string, _cor: string \| undefined, aoClicar: () => void` | Função auxiliar `botao`. |
| `botaoClaro` | 16-23 | `label: string, aoClicar: () => void` | Função auxiliar `botaoClaro`. |
| `botaoAzul` | 26-37 | `label: string, aoClicar: () => void` | Botão primário com preenchimento azul explícito, para não depender do tema. |
| `campo` | 39-58 | `rotulo: string, valor: string, aoMudar: (valor: string) => void, exemplo?: string, limite?: number` | Função auxiliar `campo`. |
| `area` | 60-79 | `rotulo: string, valor: string, aoMudar: (valor: string) => void, exemplo?: string, linhas?: number` | Função auxiliar `area`. |
| `campoImagem` | 82-103 | `imagem: ImageMeta \| null, enviando: boolean, aoEscolher: () => void, aoRemover: () => void, t: Translator = defaultT` | Campo de imagem dos formularios, com previa e remocao. |
| `corDaConstancia` | 106-116 | `count: number, maior: number` | Função auxiliar `corDaConstancia`. |
| `pilula` | 118-126 | `rotulo: string, ativo: boolean, aoClicar: () => void, chave: string \| number` | Função auxiliar `pilula`. |
| `estiloDeEscolha` | 128-149 | `ativo: boolean` | Função auxiliar `estiloDeEscolha`. |
| `botaoAlternancia` | 152-162 | `rotulo: string, ativo: boolean, aoClicar: () => void` | Botão de alternância do quadro, com o estado pressionado visível. |

### `VariacoesProntas.ts`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `VariacoesProntas` | 14-33 | `props: VariacoesProntasProps` | Função auxiliar `VariacoesProntas`. |
