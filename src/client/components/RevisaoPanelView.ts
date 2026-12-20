import type { ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos, FOCO_CSS } from '../styles.ts';
import type { RevisaoPanelModel } from '../hooks/useRevisaoPanel.ts';
import { chaveDaQuestaoAtiva } from '../lib/quadro.ts';
import { enunciadoDaQuestaoAtiva } from '../lib/enunciado-ativo.ts';
import { anexarTextoAExplicacao } from '../lib/reconhecimento-quadro.ts';
import { EXPLICACAO_MAX } from '../../shared/anotacoes.ts';
import { AvisoLocal } from './AvisoLocal.ts';
import { BlocoEmpacotados } from './BlocoEmpacotados.ts';
import { BlocoResultado } from './BlocoResultado.ts';
import { Cabecalho } from './Cabecalho.ts';
import { Constancia } from './Constancia.ts';
import { DashboardTemas } from './DashboardTemas.ts';
import { AreaDoEnunciado } from './EnunciadoFixo.ts';
import { Ferramentas } from './Ferramentas.ts';
import { FilaDoDia } from './FilaDoDia.ts';
import { Fontes } from './Fontes.ts';
import { Formulario } from './Formulario.ts';
import { MeusCartoes } from './MeusCartoes.ts';
import { Modo } from './Modo.ts';
import { ModaisDeConfirmacao } from './ModaisDeConfirmacao.ts';
import { PerguntasFuturas } from './PerguntasFuturas.ts';
import { QuadroDaSessao } from './QuadroDaSessao.ts';
import type { ResultadoUsoNaExplicacao } from './ReconhecimentoDoQuadro.ts';
import { RumoProva } from './RumoProva.ts';
import { SimuladoBloco } from './SimuladoBloco.ts';
import { SimuladoCaixa } from './SimuladoCaixa.ts';
import { SimuladoCustomBloco } from './SimuladoCustomBloco.ts';
import { VariacoesProntas } from './VariacoesProntas.ts';

export interface RevisaoPanelViewProps {
  model: RevisaoPanelModel;
  t?: Translator;
}

export function RevisaoPanelView(props: RevisaoPanelViewProps): ReactElement {
  const { h, primitives } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const model = props.model;
  const {
    base, host, ui, display, sim, sources, questions, refs, derived,
    hostSync, sourcesActions, review, simActions, themeAdmin, cardAdmin,
    custom, quadro, alternativa, sessao,
  } = model;
  const { state, notice, setNotice, setShowForm, setShowAllThemes } = base;
  const { setResultado } = ui;
  const customAberto = custom.aberto && sim.simulado === null;
  const chaveQuestao = chaveDaQuestaoAtiva(
    sim.simulado,
    customAberto,
    {
      id: custom.simulado ? custom.simulado.id : '',
      indice: custom.tentativa ? custom.tentativa.indice : null,
    },
    derived.current ? derived.current.id : '',
  );
  const enunciadoAtivo = enunciadoDaQuestaoAtiva({
    simulado: sim.simulado, simuladoMinimizado: sim.minimizado, customAberto,
    customMinimizado: custom.minimizado, customSimulado: custom.simulado,
    customTentativa: custom.tentativa, cards: derived.cards, cardDia: derived.current,
    lacunasVisiveis: questions.lacunasVisiveis, diaRevelado: base.revealed,
  });
  const extrairEnunciado = quadro.aberto && !quadro.minimizado && enunciadoAtivo !== null;

  return h('div', { ref: refs.raizRef, 'data-flashcards-panel': '', style: estilos.raiz },
    h('style', null, FOCO_CSS),
    h(Cabecalho, {
      today: display.today,
      pendentes: derived.todasVencidas.length,
      naFila: derived.due.length,
      feitasHoje: derived.respondidasHoje,
      limiteHoje: derived.limiteHoje,
      simulado: sim.simulado,
      saved: host.saved,
      localSaveOk: sources.localSaveOk,
      cartoes: derived.cards.length,
      hits: derived.hits,
      misses: derived.misses,
      onOpenSettings: review.abrirConfiguracoes,
      onSettingsUnavailable: () => setNotice(t('settingsUnavailable')),
      examName: sources.examName,
      examDate: questions.examDate,
      t,
    }),
    h(AvisoLocal, { saved: host.saved, localSaveOk: sources.localSaveOk, t }),
    h('div', {
      role: 'status',
      'aria-live': 'polite',
      style: { ...estilos.muted, minHeight: '18px', marginTop: '8px' },
    }, notice),
    h(Constancia, {
      faixaConstancia: derived.faixaConstancia,
      faixaDias: sim.faixaDias,
      setFaixaDias: sim.setFaixaDias,
      today: display.today,
      evolucao: derived.evolucao,
      t,
    }),
    (sim.simulado || customAberto) ? null : h(BlocoResultado, {
      resultado: ui.resultado,
      cards: derived.cards,
      progress: state.progress,
      enviando: ui.enviando,
      today: display.today,
      aoRevisarVariacao: () => {
        setResultado(null);
        cardAdmin.revisarAgora();
      },
      aoGerarVariacao: () => review.iniciarChat('variacao', null, ui.resultado, host.workspaceRoot),
      aoDestravar: () => review.iniciarChat('destravar', null, ui.resultado, host.workspaceRoot),
      aoFechar: () => setResultado(null),
      t,
    }),
    h(AreaDoEnunciado, {
      enunciado: extrairEnunciado ? enunciadoAtivo : null, katex: display.katex,
      fixo: quadro.enunciadoFixo, alturaMaxima: quadro.enunciadoAlturaMaxima,
      aoAlternarAlturaMaxima: () => quadro.selecionarEnunciadoAlturaMaxima(!quadro.enunciadoAlturaMaxima), t,
    },
    sim.simulado
      ? h(SimuladoBloco, {
          simulado: sim.simulado,
          cards: derived.cards,
          katex: display.katex,
          revelarSimulado: simActions.revelarSimulado,
          pularSimulado: simActions.pularSimulado,
          proximaSimulado: simActions.proximaSimulado,
          marcarSimulado: simActions.marcarSimulado,
          iniciarSimulado: simActions.iniciarSimulado,
          fecharSimulado: simActions.fecharSimulado,
          lacunasVisiveis: questions.lacunasVisiveis,
          setLacunasVisiveis: questions.setLacunasVisiveis,
          minimizado: sim.minimizado,
          alternarMinimizado: sim.alternarMinimizado,
          ocultarEnunciado: extrairEnunciado, t,
        })
      : customAberto
        ? h(SimuladoCustomBloco, {
            simulado: custom.simulado,
            carregando: custom.carregando,
            tentativa: custom.tentativa,
            iniciandoChat: custom.iniciandoChat,
            katex: display.katex,
            selecionar: custom.selecionar,
            minimizado: custom.minimizado,
            alternarMinimizado: custom.alternarMinimizado,
            confirmar: custom.confirmar,
            marcarChute: custom.marcarChute,
            avancar: custom.avancar,
            refazer: custom.refazer,
            fechar: custom.fechar,
            iniciarChat: custom.iniciarChat,
            avisoRevisao: custom.avisoRevisao,
            confirmandoNovo: custom.confirmandoNovo,
            pedirGeracaoNovo: custom.pedirGeracaoNovo,
            cancelarGeracaoNovo: custom.cancelarGeracaoNovo,
            gerarNovoSimulado: custom.gerarNovoSimulado,
            ocultarEnunciado: extrairEnunciado, t,
          })
        : h(FilaDoDia, {
          current: derived.current,
          pendentes: derived.todasVencidas.length,
          feitasHoje: derived.respondidasHoje,
          limiteHoje: derived.limiteHoje,
          upcoming: derived.upcoming,
          today: display.today,
          extraToday: host.extraToday,
          setExtraToday: host.setExtraToday,
          setNotice,
          adiantarUma: () => { void review.adiantarUma(); },
          setCaixaSimulado: sim.setCaixaSimulado,
          progress: state.progress,
          cards: derived.cards,
          katex: display.katex,
          hint: base.hint,
          setHint: base.setHint,
          revealed: base.revealed,
          setRevealed: base.setRevealed,
          alternativaSelecionada: alternativa.selecionada,
          selecionarAlternativa: alternativa.selecionar,
          answer: review.answer,
          snooze: review.snooze,
          startSmallCard: cardAdmin.startSmallCard,
          explicacoes: state.explicacoes,
          explicacaoRef: refs.explicacaoRef,
          cartaoRef: refs.cartaoRef,
          zone: host.zone,
          lacunasVisiveis: questions.lacunasVisiveis,
          setLacunasVisiveis: questions.setLacunasVisiveis,
          enviando: ui.enviando,
          aoPedirAjuda: () => review.iniciarChat('ajuda', derived.current, undefined, host.workspaceRoot),
          quadroAberto: quadro.aberto,
          alternarQuadro: quadro.alternar,
          ocultarEnunciado: extrairEnunciado, t,
        }),
    h(QuadroDaSessao, {
      aberto: quadro.aberto,
      minimizado: quadro.minimizado,
      emSimulado: Boolean(sim.simulado || customAberto),
      chaveQuestao,
      cor: quadro.cor,
      aoSelecionarCor: quadro.selecionarCor,
      ferramenta: quadro.ferramenta,
      aoSelecionarFerramenta: quadro.selecionarFerramenta,
      aoMinimizar: quadro.minimizar,
      aoExpandir: quadro.expandir,
      enunciadoFixo: quadro.enunciadoFixo,
      aoSelecionarEnunciadoFixo: quadro.selecionarEnunciadoFixo,
      sessaoQuadroInicial: sessao.inicialLocal?.quadro ?? null,
      sessaoQuadroRemota: sessao.quadroRemoto,
      aoSalvarSessaoQuadro: sessao.salvarQuadro,
      aoUsarTextoNaExplicacao: (texto: string): ResultadoUsoNaExplicacao => {
        const campo = refs.explicacaoRef.current;
        if (!campo) return 'sem-campo';
        const anexado = anexarTextoAExplicacao(campo.value, texto, EXPLICACAO_MAX);
        campo.value = anexado.texto;
        campo.focus();
        return anexado.truncou ? 'truncado' : 'ok';
      },
      t,
    })),
    (sim.simulado || customAberto) ? null : h(PerguntasFuturas, {
      upcoming: derived.upcoming,
      mostrarTodasFuturas: questions.mostrarTodasFuturas,
      setMostrarTodasFuturas: questions.setMostrarTodasFuturas,
      today: display.today,
      progress: state.progress,
      adiantarUma: (cardId?: string) => review.adiantarUma(cardId),
      t,
    }),
    (sim.simulado || customAberto || !review.examLoad) ? null : h(RumoProva, {
      faltam: review.examLoad.faltam,
      carga: review.examLoad.carga,
      pendentes: review.examLoad.pendentes,
      ritmo: review.examLoad.ritmo,
      hoje: review.examLoad.hoje,
      t,
    }),
    h(Modo, {
      mode: host.mode,
      modeLoaded: host.modeLoaded,
      dailyLimit: host.dailyLimit,
      changeLimit: hostSync.changeLimit,
      t,
    }),
    h(Fontes, {
      enabled: sources.sourcesEnabled,
      loaded: host.modeLoaded,
      domains: sources.allowedDomains,
      allowRequests: sources.allowSourceRequests,
      draft: sources.domainDraft,
      setDraft: sources.setDomainDraft,
      addDomain: sourcesActions.addDomain,
      removeDomain: sourcesActions.removeDomain,
      blocked: sources.sourcesBlocked,
      allowBlockedHost: sourcesActions.allowBlockedHost,
      refreshSources: sourcesActions.refreshSources,
      clearBlocked: sourcesActions.clearBlockedList,
      t,
    }),
    h(VariacoesProntas, {
      variacoesForaDoTeto: derived.variacoesForaDoTeto,
      onReviewNow: cardAdmin.revisarAgora,
      t,
    }),
    h(BlocoEmpacotados, {
      leeches: derived.leeches,
      startSmallCard: cardAdmin.startSmallCard,
      pedirRemoveCard: cardAdmin.pedirRemoveCard,
      t,
    }),
    h(DashboardTemas, {
      temas: derived.temas,
      temasFiltrados: derived.temasFiltrados,
      showAllThemes: base.showAllThemes,
      setShowAllThemes,
      causasGerais: derived.causasGerais,
      diagnostico: derived.diagnostico,
      piorMateria: derived.piorMateria,
      materiasDisponiveis: derived.materiasDisponiveis,
      cartoesPorTema: derived.cartoesPorTema,
      ocultos: state.ocultos,
      progress: state.progress,
      current: derived.current,
      today: display.today,
      statusFiltro: ui.statusFiltro,
      setStatusFiltro: ui.setStatusFiltro,
      materiaFiltro: ui.materiaFiltro,
      setMateriaFiltro: ui.setMateriaFiltro,
      busca: ui.busca,
      setBusca: ui.setBusca,
      filtrosAtivos: derived.filtrosAtivos,
      limparFiltros: review.limparFiltros,
      editingTheme: base.editingTheme,
      setEditingTheme: base.setEditingTheme,
      themeDraft: base.themeDraft,
      setThemeDraft: base.setThemeDraft,
      saveThemeName: themeAdmin.saveThemeName,
      detalheTema: ui.detalheTema,
      setDetalheTema: ui.setDetalheTema,
      mesclando: ui.mesclando,
      setMesclando: ui.setMesclando,
      destinoMescla: ui.destinoMescla,
      setDestinoMescla: ui.setDestinoMescla,
      salvarMescla: themeAdmin.salvarMescla,
      treinarTema: simActions.treinarTema,
      mostrarArquivados: ui.mostrarArquivados,
      setMostrarArquivados: ui.setMostrarArquivados,
      editandoCartao: ui.editandoCartao,
      editDraft: ui.editDraft,
      setEditDraft: ui.setEditDraft,
      setEditandoCartao: ui.setEditandoCartao,
      salvarEdicao: cardAdmin.salvarEdicao,
      abrirEdicao: cardAdmin.abrirEdicao,
      arquivarCartao: cardAdmin.arquivarCartao,
      revisarAgora: cardAdmin.revisarAgora,
      enviandoImagem: display.enviandoImagem,
      escolherImagem: cardAdmin.escolherImagem,
      removerImagem: cardAdmin.removerImagem,
      colarImagem: cardAdmin.colarImagem,
      evolucao: derived.evolucao,
      t,
    }),
    h(Ferramentas, {
      caixaSimulado: sim.caixaSimulado,
      alternarMini: () => {
        if (!sim.caixaSimulado) custom.fechar();
        sim.setCaixaSimulado(!sim.caixaSimulado);
      },
      simuladoCustomAberto: customAberto,
      alternarSimuladoCustom: custom.alternar,
      simuladoCustomMinimizado: custom.minimizado,
      restaurarSimuladoCustom: custom.alternarMinimizado,
      showForm: base.showForm,
      setShowForm,
      imagemRef: refs.imagemRef,
      aoEscolherArquivo: cardAdmin.aoEscolherArquivo,
      last: state.last,
      undo: review.undo,
      t,
    }),
    h(SimuladoCaixa, {
      caixaSimulado: sim.caixaSimulado,
      setCaixaSimulado: sim.setCaixaSimulado,
      simuladoRef: refs.simuladoRef,
      treinoLivre: sim.treinoLivre,
      setTreinoLivre: sim.setTreinoLivre,
      simuladoArea: sim.simuladoArea,
      escolherAreaSimulado: simActions.escolherAreaSimulado,
      simuladoMateria: sim.simuladoMateria,
      escolherMateriaSimulado: simActions.escolherMateriaSimulado,
      simuladoStatus: sim.simuladoStatus,
      setSimuladoStatus: sim.setSimuladoStatus,
      simuladoQtd: sim.simuladoQtd,
      setSimuladoQtd: sim.setSimuladoQtd,
      simuladoSegundos: sim.simuladoSegundos,
      setSimuladoSegundos: sim.setSimuladoSegundos,
      areasComErro: derived.areasComErro,
      materiasComErro: derived.materiasComErro,
      iniciarSimulado: simActions.iniciarSimulado,
      t,
    }),
    h(Formulario, {
      showForm: base.showForm,
      formRef: refs.formRef,
      draft: base.draft,
      setDraft: base.setDraft,
      enviandoImagem: display.enviandoImagem,
      escolherImagem: cardAdmin.escolherImagem,
      removerImagem: cardAdmin.removerImagem,
      colarImagem: cardAdmin.colarImagem,
      addCard: cardAdmin.addCard,
      setShowForm,
      t,
    }),
    h(MeusCartoes, {
      cards: state.cards,
      progress: state.progress,
      removeCard: cardAdmin.pedirRemoveCard,
      t,
    }),
    h(ModaisDeConfirmacao, {
      removerAberto: questions.confirmRemove !== '',
      aoFecharRemover: () => questions.setConfirmRemove(''),
      aoConfirmarRemover: cardAdmin.confirmarRemoveCard,
      fundirAberto: questions.mergeConfirm !== null,
      fundirDe: questions.mergeConfirm ? questions.mergeConfirm.fromLabel : '',
      fundirPara: questions.mergeConfirm ? questions.mergeConfirm.intoLabel : '',
      aoFecharFundir: () => questions.setMergeConfirm(null),
      aoConfirmarFundir: themeAdmin.confirmarMescla,
      t,
    }));
}
