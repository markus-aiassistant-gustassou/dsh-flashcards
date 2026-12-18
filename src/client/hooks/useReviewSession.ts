import { defaultTag, themeKey } from '../../shared/themes.ts';
import { errorMessage } from '../lib/errors.ts';
import { isRecord } from '../../shared/state-types.ts';
import { normalizeCause } from '../../shared/causas.ts';
import { serviceOf } from '../lib/services.ts';
import { addDays, adiantarRecord, isDue, normalizeRecord, reviewsToday, todayISO } from '../../shared/logic.ts';
import { PACKAGE_NAME, HOST_STATE } from '../constants.ts';
import { causaTexto, defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import type { Flashcard, PanelState, ResultadoRevisao } from '../types.ts';
import { errosDoTema, alvoAdiantavel, upcomingList } from '../lib/card-utils.ts';
import { abrirConversa } from '../lib/chat.ts';
import { diasEntre, fmtDate, toLimit } from '../lib/format.ts';
import { carregarKatex } from '../lib/math.ts';
import { openPluginSettings, rolarParaTopoDoCartao } from '../lib/navigation.ts';
import { montarPromptAjuda, montarPromptDestravar, montarPromptVariacao } from '../lib/prompts.ts';
import { migrateState, mergePanelStates } from '../lib/state.ts';
import { answerState, registroNeutro, snoozeState, undoTheme } from '../lib/state-ops.ts';
import type { PanelDerived } from './usePanelDerived.ts';
import type { PanelRefs } from './usePanelRefs.ts';
import type { PainelBaseState } from './usePainelBase.ts';
import type { HostSettingsState } from './useHostSettingsState.ts';
import type { RevisaoUiState } from './useRevisaoUiState.ts';
import type { DisplayRuntimeState } from './useDisplayRuntimeState.ts';
import type { SimuladoPanelState } from './useSimuladoState.ts';
import type { QuestionsPanelState } from './useQuestionsState.ts';

export interface UseReviewSessionOptions {
  appCtx: unknown;
  base: PainelBaseState;
  host: HostSettingsState;
  ui: RevisaoUiState;
  display: DisplayRuntimeState;
  sim: SimuladoPanelState;
  sources: { workspaceRoot: string };
  questions: QuestionsPanelState;
  refs: PanelRefs;
  derived: PanelDerived;
  commit: (next: PanelState) => void;
  t?: Translator;
}

export interface ReviewSessionActions {
  abrirConfiguracoes: () => boolean;
  iniciarChat: (
    tipo: 'variacao' | 'ajuda' | 'destravar',
    cardAlvo?: Flashcard | null,
    resultadoAlvo?: ResultadoRevisao | null,
    workspaceRootAlvo?: string,
  ) => void;
  answer: (ok: boolean, causa?: string) => void;
  snooze: () => void;
  undo: () => void;
  adiantarUma: (cardId?: string) => Promise<void>;
  limparFiltros: () => void;
  examLoad: { faltam: number | null; carga: { dia: string; count: number }[]; pendentes: number; ritmo: number | null; hoje: string } | null;
}



export function useReviewSession(options: UseReviewSessionOptions): ReviewSessionActions {
  const { React } = getRuntime();
  const { appCtx, base, host, ui, display, sources, questions, refs, derived, commit } = options;
  const t = typeof options.t === 'function' ? options.t : defaultT;
  const {
    state, setRevealed, setHint, showForm, notice, setNotice,
  } = base;
  const { zone, setExtraToday } = host;
  const { resultado, setResultado, enviando, setEnviando, setBusca, setStatusFiltro, setMateriaFiltro } = ui;
  const { today, setToday, setKatex } = display;
  const { setFocoFuturo, focoFuturo, setLacunasVisiveis, examDate } = questions;
  const { stateRef, explicacaoRef, formRef, cartaoRef, raizRef, adiantandoRef } = refs;
  const { current, cards, cartoesTodos, temas, upcoming, limiteHoje, todasVencidas } = derived;
  const { workspaceRoot } = sources;

  // O KaTeX e embarcado no plugin e carregado uma vez.
  React.useEffect(() => {
    let vivo = true;
    carregarKatex().then((motor) => {
      if (vivo && motor) setKatex(motor);
    });
    return () => { vivo = false; };
  }, []);

  // A virada do dia depende do fuso configurado, nao do relogio do navegador.
  React.useEffect(() => {
    const tick = (): void => setToday(todayISO(zone));
    tick();
    const timer = setInterval(tick, 30000);
    return () => clearInterval(timer);
  }, [zone]);

  // O extra de hoje vale so para o dia. Na virada, o teto volta ao normal.
  React.useEffect(() => {
    setExtraToday(0);
  }, [today]);

  // No celular o formulario nasce abaixo da dobra. Rolar ate ele.
  React.useEffect(() => {
    if (!showForm || !formRef.current) return;
    if (typeof formRef.current.scrollIntoView !== 'function') return;
    formRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [showForm]);

  // Depois de responder, o cartao seguinte nasce acima do ponto dos botoes.
  React.useEffect(() => {
    if (!resultado) return;
    rolarParaTopoDoCartao(cartaoRef.current, raizRef.current);
  }, [resultado]);

  // O aviso do topo some sozinho.
  React.useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const currentId = current ? current.id : '';
  React.useEffect(() => {
    setRevealed(false);
    setHint(0);
    setLacunasVisiveis(false);
    if (explicacaoRef.current) explicacaoRef.current.value = '';
  }, [currentId]);

  // Se a pergunta em foco sair da lista ou deixar de estar vencida, o foco cai.
  React.useEffect(() => {
    if (!focoFuturo) return;
    const cartao = cards.find((card) => card.id === focoFuturo);
    if (!cartao || !isDue(state.progress[focoFuturo], today)) setFocoFuturo('');
  }, [focoFuturo, cards, state.progress, today]);

  const temaDoCartao = (card: Flashcard | null): PanelDerived['temas'][number] | null => {
    const label = card ? (card.tag || defaultTag(card.materia, card.tema)) : '';
    return temas.find((row) => row.key === themeKey(label)) || null;
  };

  const abrirConfiguracoes = (): boolean => openPluginSettings(appCtx, PACKAGE_NAME);

  const iniciarChat = (
    tipo: 'variacao' | 'ajuda' | 'destravar',
    cardAlvo?: Flashcard | null,
    resultadoAlvo?: ResultadoRevisao | null,
    workspaceRootAlvo?: string,
  ): void => {
    const resultadoAtual = resultadoAlvo === undefined ? resultado : resultadoAlvo;
    const cwd = workspaceRootAlvo === undefined ? workspaceRoot : workspaceRootAlvo;
    const alvo = cardAlvo || (resultadoAtual && resultadoAtual.card);
    if (!alvo || enviando !== '') return;
    const sessions = serviceOf(appCtx, 'sessions');
    const uiWorkspace = serviceOf(appCtx, 'uiWorkspace');
    const workspaces = serviceOf(appCtx, 'workspaces');
    const tema = temaDoCartao(alvo);
    const tag = alvo.tag || defaultTag(alvo.materia, alvo.tema);
    const explicacao = stateRef.current.explicacoes ? stateRef.current.explicacoes[alvo.id] : null;
    const erros = errosDoTema(cards, stateRef.current.progress, tag, 3);
    const texto = tipo === 'variacao'
      ? montarPromptVariacao({ card: alvo, tema, t })
      : tipo === 'ajuda'
        ? montarPromptAjuda({ card: alvo, tema, erros, explicacao, t })
        : montarPromptDestravar({
          card: alvo,
          tema,
          motivo: resultadoAtual ? resultadoAtual.causa : '',
          erros,
          explicacao,
          t,
        });
    setEnviando(tipo);
    setNotice(tipo === 'variacao'
      ? t('noticeChatVariationOpening')
      : tipo === 'ajuda'
        ? t('noticeChatHelpOpening')
        : t('noticeChatUnlockOpening'));
    abrirConversa({ sessions, uiWorkspace, workspaces, cwd, texto, t })
      .then(() => setNotice(tipo === 'variacao'
        ? t('noticeChatVariationOpened')
        : tipo === 'ajuda'
          ? t('noticeChatHelpOpened')
          : t('noticeChatUnlockOpened')))
      .catch((error: unknown) => setNotice(t('noticeChatOpenError', {
        message: errorMessage(error) || t('noticeUnknownError'),
      })))
      .finally(() => setEnviando(''));
  };

  const answer = (ok: boolean, causa?: string): void => {
    if (!current) return;
    const baseState = stateRef.current;
    const motivo = ok ? '' : normalizeCause(causa);
    const escrito = explicacaoRef.current ? explicacaoRef.current.value : '';
    const next = answerState(baseState, current, ok, today, new Date().toISOString(), motivo, escrito);
    if (explicacaoRef.current) explicacaoRef.current.value = '';
    commit(next);
    const rec = next.progress[current.id];
    const nextDue = rec ? rec.nextDue : null;
    setRevealed(false);
    setHint(0);
    setLacunasVisiveis(false);
    setFocoFuturo('');
    setResultado({ card: current, ok, causa: motivo, nextDue });
    setNotice(ok
      ? t('resultCorrect', { date: fmtDate(nextDue, today) })
      : (motivo
        ? t('resultWrongCause', { cause: causaTexto(t, motivo, 'short'), date: fmtDate(nextDue, today) })
        : t('noticeWrongNoCause', { date: fmtDate(nextDue, today) })));
  };

  const snooze = (): void => {
    if (!current) return;
    commit(snoozeState(stateRef.current, current, today, new Date().toISOString()));
    setRevealed(false);
    setHint(0);
    setLacunasVisiveis(false);
    setFocoFuturo('');
    setNotice(t('noticeSnoozed'));
  };

  const undo = (): void => {
    const baseState = stateRef.current;
    const last = baseState.last;
    if (!last) return;
    const at = new Date().toISOString();
    const anterior = last.previous;
    const progress: PanelState['progress'] = { ...baseState.progress };
    // O carimbo novo e o que faz o desfazer vencer a fusao com o disco.
    progress[last.cardId] = anterior ? { ...anterior, at } : registroNeutro(at);
    const cartao = cartoesTodos.find((candidato) => candidato.id === last.cardId);
    const key = last.themeKey || (cartao ? themeKey(cartao.tag || defaultTag(cartao.materia, cartao.tema)) : '');
    commit({ ...baseState, progress, themes: undoTheme(last.themes, baseState.themes, key, at), last: null });
    setResultado(null);
    setNotice(t('noticeUndone'));
  };

  // Rele o disco e funde antes de adiantar, para nao passar por cima de outro aparelho.
  const lerBaseAtualizada = async (): Promise<PanelState> => {
    let baseState = stateRef.current;
    if (typeof fetch === 'function') {
      try {
        const response = await fetch(HOST_STATE, { headers: { accept: 'application/json' } });
        if (response.ok) {
          const data: unknown = await response.json();
          if (isRecord(data) && data.state) {
            const disco = migrateState(data.state);
            baseState = { ...mergePanelStates(baseState, disco), last: baseState.last, updatedAt: new Date().toISOString() };
          }
        }
      } catch (e) {
        // segue com a copia local
      }
    }
    return baseState;
  };

  const adiantarUma = async (cardId = ''): Promise<void> => {
    if (adiantandoRef.current) return;
    adiantandoRef.current = true;
    try {
      const baseState = await lerBaseAtualizada();
      const pedido = typeof cardId === 'string' ? cardId : '';
      const alvo = alvoAdiantavel(
        upcomingList(baseState.progress, cards, today),
        baseState.progress,
        today,
        pedido,
        { permitirRespondidaHoje: pedido !== '' },
      );
      if (!alvo) {
        if (pedido !== '') {
          const atual = normalizeRecord(baseState.progress[pedido]);
          if (atual.answeredOn === today) {
            setNotice(t('noticeAnsweredToday'));
          } else if (atual.nextDue && atual.nextDue <= today) {
            setFocoFuturo(pedido);
            setNotice(t('noticeAlreadyInQueue'));
          } else {
            setNotice(t('noticeQuestionUnavailable'));
          }
        } else {
          setNotice(t('noticeNoFutureReview'));
        }
        return;
      }
      const atual = normalizeRecord(baseState.progress[alvo.card.id]);
      if (!atual.nextDue || atual.nextDue <= today) {
        setFocoFuturo(alvo.card.id);
        setNotice(t('noticeCardAlreadyInQueue'));
        return;
      }
      const respondidas = reviewsToday(baseState.progress, today);
      const precisaVaga = respondidas >= limiteHoje;
      setExtraToday((atualExtra) => {
        const limite = toLimit(host.dailyLimit) + atualExtra;
        const faltando = Math.max(0, respondidas - limite + 1);
        return faltando > 0 ? atualExtra + faltando : atualExtra;
      });
      const rec = adiantarRecord(atual, today, new Date().toISOString());
      commit({ ...baseState, progress: { ...baseState.progress, [alvo.card.id]: rec } });
      setResultado(null);
      setFocoFuturo(alvo.card.id);
      setRevealed(false);
      setHint(0);
      setLacunasVisiveis(false);
      if (explicacaoRef.current) explicacaoRef.current.value = '';
      setNotice(t('noticePulled', {
        materia: alvo.card.materia,
        numero: alvo.card.numero,
        tag: alvo.card.tag || alvo.card.tema,
      }) + (precisaVaga ? ' ' + t('noticeExtraSlot') : ''));
    } finally {
      adiantandoRef.current = false;
    }
  };

  const limparFiltros = (): void => {
    setStatusFiltro('todos');
    setMateriaFiltro('');
    setBusca('');
  };

  const quedaProva = (() => {
    const faltam = diasEntre(today, examDate);
    if (examDate === '' || faltam === null) return null;
    const carga: { dia: string; count: number }[] = [];
    for (let i = 0; i < 7; i += 1) {
      const dia = addDays(today, i);
      let total = 0;
      for (const card of cards) {
        const rec = normalizeRecord(stateRef.current.progress[card.id]);
        if (!rec.nextDue) continue;
        if (i === 0 ? rec.nextDue <= dia : rec.nextDue === dia) total += 1;
      }
      carga.push({ dia, count: total });
    }
    const pendentes = todasVencidas.length;
    const ritmo = faltam > 0 && pendentes > 0 ? Math.ceil(pendentes / faltam) : null;
    return { faltam, carga, pendentes, ritmo, hoje: today };
  })();

  return {
    abrirConfiguracoes,
    iniciarChat,
    answer,
    snooze,
    undo,
    adiantarUma,
    limparFiltros,
    examLoad: quedaProva,
  };
}
