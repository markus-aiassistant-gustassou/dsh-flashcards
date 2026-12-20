import { defaultT, type Translator } from '../i18n.ts';
import { usePainelBase } from './usePainelBase.ts';
import { useHostSettingsState } from './useHostSettingsState.ts';
import { useRevisaoUiState } from './useRevisaoUiState.ts';
import { useDisplayRuntimeState } from './useDisplayRuntimeState.ts';
import { useSimuladoState } from './useSimuladoState.ts';
import { useSourcesState } from './useSourcesState.ts';
import { useQuestionsState } from './useQuestionsState.ts';
import { usePanelRefs, type PanelRefs } from './usePanelRefs.ts';
import { usePanelDerived, type PanelDerived } from './usePanelDerived.ts';
import { useHostSync, type HostSyncActions } from './useHostSync.ts';
import { useSources, type SourcesActions } from './useSources.ts';
import { useReviewSession, type ReviewSessionActions } from './useReviewSession.ts';
import { useSimuladoEngine, type SimuladoActions } from './useSimuladoEngine.ts';
import { useThemeAdmin, type ThemeAdminActions } from './useThemeAdmin.ts';
import { useCardAdmin, type CardAdminActions } from './useCardAdmin.ts';
import { useSimuladoCustom, type SimuladoCustomPanelState } from './useSimuladoCustom.ts';
import { useQuadroState, type QuadroPanelState } from './useQuadroState.ts';
import { useAlternativaDaFila, type AlternativaDaFilaState } from './useAlternativaDaFila.ts';
import { useHostPulse } from './useHostPulse.ts';
import { useSessaoInicial, useSessaoPainel, type SessaoPainelState } from './useSessaoPainel.ts';
import type { SimuladoState } from '../types.ts';
import { registrarRespostaDoSimulado } from '../lib/simulado-review.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { HostSettingsState } from './useHostSettingsState.ts';
import type { RevisaoUiState } from './useRevisaoUiState.ts';
import type { DisplayRuntimeState } from './useDisplayRuntimeState.ts';
import type { SimuladoPanelState } from './useSimuladoState.ts';
import type { SourcesPanelState } from './useSourcesState.ts';
import type { QuestionsPanelState } from './useQuestionsState.ts';

export interface RevisaoPanelHookProps {
  ctx?: unknown;
  t?: Translator;
}

export interface RevisaoPanelModel {
  base: PainelBaseState;
  host: HostSettingsState;
  ui: RevisaoUiState;
  display: DisplayRuntimeState;
  sim: SimuladoPanelState;
  sources: SourcesPanelState;
  questions: QuestionsPanelState;
  refs: PanelRefs;
  derived: PanelDerived;
  hostSync: HostSyncActions;
  sourcesActions: SourcesActions;
  review: ReviewSessionActions;
  simActions: SimuladoActions;
  themeAdmin: ThemeAdminActions;
  cardAdmin: CardAdminActions;
  custom: SimuladoCustomPanelState;
  quadro: QuadroPanelState;
  alternativa: AlternativaDaFilaState;
  sessao: SessaoPainelState;
}

export function useRevisaoPanel(props: RevisaoPanelHookProps): RevisaoPanelModel {
  const appCtx = props && props.ctx ? props.ctx : null;
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const sessaoInicial = useSessaoInicial();
  const base = usePainelBase();
  const host = useHostSettingsState();
  const ui = useRevisaoUiState();
  const display = useDisplayRuntimeState();
  const sim = useSimuladoState(
    (sessaoInicial?.mini?.estado ?? null) as SimuladoState | null,
    sessaoInicial?.mini?.minimizado ?? false,
  );
  const sources = useSourcesState();
  const questions = useQuestionsState();
  const refs = usePanelRefs(base.state);
  const derived = usePanelDerived({
    state: base.state,
    today: display.today,
    dailyLimit: host.dailyLimit,
    extraToday: host.extraToday,
    focoFuturo: questions.focoFuturo,
    statusFiltro: ui.statusFiltro,
    materiaFiltro: ui.materiaFiltro,
    busca: ui.busca,
    faixaDias: sim.faixaDias,
  });
  const hostSync = useHostSync({ base, host, sources, questions, refs, t });
  const sourcesActions = useSources({ base, sources, applySettings: hostSync.applySettings, t });
  const review = useReviewSession({
    appCtx, base, host, ui, display, sim, sources: { workspaceRoot: host.workspaceRoot },
    questions, refs, derived, commit: hostSync.commit, t,
  });
  const custom = useSimuladoCustom({
    appCtx,
    workspaceRoot: host.workspaceRoot,
    setNotice: base.setNotice,
    miniSimuladoAtivo: sim.simulado !== null,
    fecharCaixaMini: () => sim.setCaixaSimulado(false),
    sessaoInicial: sessaoInicial?.custom ?? null,
    registrarQuestaoErrada: (simulado, indice, causa) => {
      const resultado = registrarRespostaDoSimulado(
        refs.stateRef.current,
        simulado,
        indice,
        false,
        display.today,
        new Date().toISOString(),
        causa,
      );
      if (!resultado.incluido) return false;
      hostSync.commit(resultado.state);
      return true;
    },
    t,
  });
  const simActions = useSimuladoEngine({
    base, ui, sim, questions, refs, cards: derived.cards, today: display.today,
    commit: hostSync.commit, fecharSimuladoCustom: custom.fechar, t,
  });
  const themeAdmin = useThemeAdmin({
    base, ui, questions, refs, temas: derived.temas, commit: hostSync.commit, t,
  });
  const cardAdmin = useCardAdmin({
    base, host, ui, display, questions, refs, commit: hostSync.commit, t,
  });
  const alternativa = useAlternativaDaFila(derived.current ? derived.current.id : '', base.revealed);
  const secaoQuadroInicial = sessaoInicial?.quadro ?? null;
  const quadro = useQuadroState(secaoQuadroInicial ? {
    aberto: secaoQuadroInicial.aberto,
    cor: secaoQuadroInicial.cor,
    ferramenta: secaoQuadroInicial.ferramenta,
    minimizado: secaoQuadroInicial.minimizado,
    enunciadoFixo: secaoQuadroInicial.enunciadoFixo,
    enunciadoAlturaMaxima: secaoQuadroInicial.enunciadoAlturaMaxima,
  } : null);
  const sessao = useSessaoPainel({ sim, custom, quadro, inicialLocal: sessaoInicial });
  useHostPulse({
    handlers: {
      state: hostSync.pullState,
      settings: hostSync.refreshSettings,
      simulado: custom.recarregar,
      sources: sourcesActions.refreshSources,
    },
  });
  return {
    base, host, ui, display, sim, sources, questions, refs, derived,
    hostSync, sourcesActions, review, simActions, themeAdmin, cardAdmin, custom, quadro, alternativa, sessao,
  };
}
