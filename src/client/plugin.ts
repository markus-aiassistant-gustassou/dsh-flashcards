import { mergeDaily, normalizeDaily, comRevisao, dailyFromProgress } from '../shared/daily.ts';
import {
  EXPLICACAO_MAX, SEMANAS_MAX, normalizeExplicacao, normalizeExplicacoes, mergeExplicacoes,
  comExplicacao, semanaDe, temaContagens, normalizeSemanas, mergeSemanas, comRetratoSemanal,
  evolucaoSemanal,
} from '../shared/anotacoes.ts';
import {
  mergeCards, mergeDeleted, mergeProgress, mergeStates, contentKey, STATE_VERSION,
} from '../shared/merge.ts';
import {
  normalizeEdits, normalizeHidden, normalizeEdit, mergeEdits, applyEdits, mergeHidden,
  isHidden, setHidden, normalizeImage,
} from '../shared/overrides.ts';
import {
  applyThemeResult, applyThemeTombstones, cleanTag, compareThemeRecords, defaultTag,
  mergeThemeInto, mergeThemeDeleted, mergeTagOverrides, mergeThemes, normalizeTag,
  normalizeTagOverrides, normalizeThemeDeleted, normalizeThemeRecord, normalizeThemes,
  renameTheme, seedThemes, THEME_MAX, THEME_MAX_LEN, themeKey, withTagOverrides,
} from '../shared/themes.ts';
import {
  AREAS, CONSTANCIA_DIAS, CONSTANCIA_OPCOES, DAILY_LIMIT_DEFAULT, DAILY_LIMIT_MAX,
  DEFAULT_TIME_ZONE, INTERVALS, LEECH_AT, addDays, adiantarRecord, areaDaMateria,
  causeStageLoss, constancia, diagnosticoCompleto, diagnosticoPorMateria, dominantCause,
  errorDays, fuzzDays, intervalFor, isDue, isLeech, isValidTimeZone, materiasDaArea,
  montarSimulado, nextDueFor, nextRecord, normalizeRecord, queueForToday, resumirSimulado,
  reviewsToday, segundosUsados, snoozeRecord, themeRanking, ticSimulado, todayISO,
} from '../shared/logic.ts';
import { CAUSAS, emptyCausas, normalizeCause, toCausas, causeTotal } from '../shared/causas.ts';
import { VERSION, PANEL_ID, PACKAGE_NAME } from './constants.ts';
import { NS, LOCALE_IDS, DICTIONARIES, defaultT, type Translator } from './i18n.ts';
import { getRuntime } from './runtime.ts';
import { filterOptions, SearchableSelect, SearchableMultiSelect } from './searchable.ts';
import { CARDS, BASE_IDS } from './lib/cards.ts';
import {
  diasEntre, formatarSegundos, newId, nextNumero, normalizaBusca, toLimit,
} from './lib/format.ts';
import { pushErrorInfo } from './lib/errors.ts';
import {
  answerState, mergeThemesInState, registroNeutro, renameThemeInState, snoozeState, undoTheme,
} from './lib/state-ops.ts';
import { migrateState, saveState, tombstonesForImport } from './lib/state.ts';
import {
  buildBackup, campoCsv, csvDeCartoes, montarBackup, montarImportacao, parseBackup,
} from './lib/backup.ts';
import {
  alvoAdiantavel, cardDica, cardDica2, cardPai, dueCards, errosDoTema, normalizeCustomCards,
  primeiroAdiantavel, upcomingList, variacaoPendenteDe, variacoesDoCartao,
} from './lib/card-utils.ts';
import {
  dividirLacunas, dividirMatematica, quantasLacunas, renderizarTexto, trechosDoEnunciado,
} from './lib/math.ts';
import { montarPromptAjuda, montarPromptDestravar, montarPromptVariacao } from './lib/prompts.ts';
import { abrirConversa } from './lib/chat.ts';
import {
  abrirConfiguracoesDoPlugin, openPluginSettings, rolarParaTopoDoCartao,
} from './lib/navigation.ts';
import { Cabecalho } from './components/Cabecalho.ts';
import { ConfiguracoesDoPlugin } from './components/ConfiguracoesDoPlugin.ts';
import { RevisaoIcon } from './components/RevisaoIcon.ts';
import { RevisaoPanel } from './components/RevisaoPanel.ts';
import { RevisaoPanelView } from './components/RevisaoPanelView.ts';
import { RumoProva } from './components/RumoProva.ts';
import { derivePanel } from './hooks/usePanelDerived.ts';
import { useRevisaoPanel } from './hooks/useRevisaoPanel.ts';

interface LocaleLike {
  bind?(ns: string): Translator;
  register?(ns: string, dicts: Record<string, unknown>): unknown;
}

interface SlotsLike {
  inject(name: string, factory: () => unknown): unknown;
  register(options: Record<string, unknown>, component: unknown): unknown;
}

interface PluginContextLike {
  locale?: LocaleLike;
  slots: SlotsLike;
  effect?(fn: () => unknown, name?: string): unknown;
}

function testHooks() {
  return {
    CARDS,
    BASE_IDS,
    VERSION,
    NS,
    LOCALE_IDS,
    DICTIONARIES,
    defaultT,
    filterOptions,
    SearchableSelect,
    SearchableMultiSelect,
    openPluginSettings,
    INTERVALS,
    CAUSAS,
    LEECH_AT,
    DAILY_LIMIT_DEFAULT,
    DAILY_LIMIT_MAX,
    THEME_MAX,
    THEME_MAX_LEN,
    themeKey,
    cleanTag,
    normalizeTag,
    defaultTag,
    emptyCausas,
    toCausas,
    normalizeCause,
    causeTotal,
    normalizeThemeRecord,
    normalizeThemes,
    applyThemeResult,
    answerState,
    snoozeState,
    undoTheme,
    saveState,
    pushErrorInfo,
    registroNeutro,
    withTagOverrides,
    normalizeTagOverrides,
    mergeTagOverrides,
    normalizeThemeDeleted,
    mergeThemeDeleted,
    applyThemeTombstones,
    renameTheme,
    renameThemeInState,
    seedThemes,
    mergeThemes,
    compareThemeRecords,
    themeRanking,
    DEFAULT_TIME_ZONE,
    addDays,
    diasEntre,
    todayISO,
    Cabecalho,
    RumoProva,
    isValidTimeZone,
    newId,
    nextNumero,
    normalizeRecord,
    isDue,
    dueCards,
    upcomingList,
    nextRecord,
    nextDueFor,
    snoozeRecord,
    adiantarRecord,
    STATE_VERSION,
    CONSTANCIA_DIAS,
    CONSTANCIA_OPCOES,
    normalizeDaily,
    mergeDaily,
    comRevisao,
    dailyFromProgress,
    constancia,
    EXPLICACAO_MAX,
    SEMANAS_MAX,
    normalizeExplicacao,
    normalizeExplicacoes,
    mergeExplicacoes,
    comExplicacao,
    semanaDe,
    temaContagens,
    normalizeSemanas,
    mergeSemanas,
    comRetratoSemanal,
    evolucaoSemanal,
    AREAS,
    areaDaMateria,
    materiasDaArea,
    fuzzDays,
    intervalFor,
    causeStageLoss,
    errorDays,
    isLeech,
    dominantCause,
    reviewsToday,
    queueForToday,
    toLimit,
    migrateState,
    buildBackup,
    parseBackup,
    campoCsv,
    csvDeCartoes,
    montarBackup,
    montarImportacao,
    mergeStates,
    mergeProgress,
    mergeCards,
    mergeDeleted,
    contentKey,
    tombstonesForImport,
    cardDica,
    cardDica2,
    normalizeCustomCards,
    normalizeEdit,
    normalizeEdits,
    mergeEdits,
    applyEdits,
    normalizeHidden,
    mergeHidden,
    isHidden,
    setHidden,
    normalizaBusca,
    diagnosticoPorMateria,
    diagnosticoCompleto,
    montarSimulado,
    ticSimulado,
    segundosUsados,
    resumirSimulado,
    formatarSegundos,
    normalizeImage,
    dividirMatematica,
    dividirLacunas,
    quantasLacunas,
    trechosDoEnunciado,
    renderizarTexto,
    mergeThemeInto,
    mergeThemesInState,
    primeiroAdiantavel,
    alvoAdiantavel,
    cardPai,
    variacoesDoCartao,
    variacaoPendenteDe,
    errosDoTema,
    montarPromptVariacao,
    montarPromptDestravar,
    montarPromptAjuda,
    abrirConversa,
    abrirConfiguracoesDoPlugin,
    rolarParaTopoDoCartao,
    derivePanel,
    RevisaoPanelView,
    useRevisaoPanel,
  };
}

export function createPlugin() {
  const plugin = {
    inject: ['slots', 'locale'],
    apply(ctx: PluginContextLike) {
      const { h } = getRuntime();
      const t = ctx.locale && typeof ctx.locale.bind === 'function'
        ? ctx.locale.bind(NS)
        : defaultT;
      if (ctx.locale && typeof ctx.locale.register === 'function') {
        const localeService = ctx.locale;
        const registrar = () => localeService.register?.(NS, {
          en: DICTIONARIES.en,
          pt: DICTIONARIES.pt,
          es: DICTIONARIES.es,
          zh: DICTIONARIES.zh,
        });
        if (typeof ctx.effect === 'function') ctx.effect(registrar, '@local/dsh-flashcards: dictionaries');
        else registrar();
      }
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        locale: NS,
        label: () => t('panelTitle'),
      }, RevisaoIcon));
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, (props?: Record<string, unknown>) => h(RevisaoPanel, { ...(props || {}), ctx })));
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: PACKAGE_NAME,
        locale: NS,
      }, (props?: Record<string, unknown>) => h(ConfiguracoesDoPlugin, { ...(props || {}), ctx })));
    },
  };
  Object.defineProperty(plugin, '__test', {
    enumerable: false,
    value: testHooks(),
  });
  return plugin;
}
