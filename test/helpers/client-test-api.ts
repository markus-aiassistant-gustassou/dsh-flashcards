/// <reference path="../../src/client/env.d.ts" />
/** Contrato mínimo de __test do cliente usado pelos testes de TypeScript. */
import type { Flashcard, PanelState } from '../../src/client/types.ts';
import type { BackupData, ImportState, ParseBackupResult } from '../../src/client/lib/backup.ts';
import type { PromptTheme } from '../../src/client/lib/prompts.ts';
import type { ParteLacuna, ParteMatematica } from '../../src/client/lib/math.ts';
import type { AbrirConversaOptions } from '../../src/client/lib/chat.ts';
import type { PushErrorInfo } from '../../src/client/lib/errors.ts';
import type { OpenPluginSettingsOptions } from '../../src/client/lib/navigation.ts';
import type { Translator } from '../../src/client/i18n.ts';
import type { ProgressRecord, ThemeMap } from '../../src/shared/state-types.ts';
import type { PanelDerived, PanelDerivedInput } from '../../src/client/hooks/usePanelDerived.ts';
import type { RevisaoPanelModel } from '../../src/client/hooks/useRevisaoPanel.ts';

export type PromptCardInput = Partial<Flashcard> & { pergunta: string; resposta: string };

export interface PromptErrorInput {
  card: PromptCardInput;
  rec: Partial<ProgressRecord>;
}

export interface TestUpcomingItem {
  card: { id: string };
  nextDue?: string;
  index?: number;
}

export interface TestErroItem {
  card: Flashcard;
  rec: ProgressRecord;
}

export type TestCardInput = Partial<Flashcard>;

export interface ClientTestApi {
  CARDS: Flashcard[];
  VERSION: string;
  NS: string;
  LOCALE_IDS: readonly string[];
  DICTIONARIES: Record<string, Record<string, string>>;
  defaultT: Translator;
  filterOptions<T extends { label: string }>(options: readonly T[], query: string): T[];
  SearchableSelect: (...args: unknown[]) => unknown;
  SearchableMultiSelect: (...args: unknown[]) => unknown;
  openPluginSettings(ctx: unknown, packageName: string, options?: OpenPluginSettingsOptions): boolean;
  abrirConfiguracoesDoPlugin(ctx: unknown): boolean;
  rolarParaTopoDoCartao(cartao: unknown, raiz: unknown): boolean;
  Cabecalho: (props: Record<string, unknown>) => unknown;
  RumoProva: (props: Record<string, unknown>) => unknown;
  toLimit(value: unknown): number;
  diasEntre(deISO: unknown, ateISO: unknown): number | null;
  normalizaBusca(value: unknown): string;
  dueCards(progress: unknown, cards: readonly Flashcard[] | null | undefined, today: string): Flashcard[];
  upcomingList(
    progress: unknown,
    cards: readonly Flashcard[] | null | undefined,
    today: string,
  ): { card: Flashcard; nextDue: string; index: number }[];
  primeiroAdiantavel<T extends TestUpcomingItem>(
    futuros: readonly T[] | null | undefined,
    progress: unknown,
    today: string,
  ): T | null;
  alvoAdiantavel<T extends TestUpcomingItem>(
    futuros: readonly T[] | null | undefined,
    progress: unknown,
    today: string,
    cardId: unknown,
    options?: { permitirRespondidaHoje?: boolean },
  ): T | null;
  cardPai<T extends { id?: string; variacaoDe?: string }>(
    cards: readonly T[] | null | undefined,
    card: T | null | undefined,
  ): T | null;
  variacaoPendenteDe(
    cards: readonly TestCardInput[] | null | undefined,
    progress: unknown,
    cardId: string,
  ): TestErroItem | null;
  errosDoTema(
    cards: readonly TestCardInput[] | null | undefined,
    progress: unknown,
    tag: string,
    limite: number,
  ): TestErroItem[];
  cardDica(card: unknown): string;
  normalizeCustomCards(list: unknown, reserved?: Iterable<string>): Flashcard[];
  migrateState(raw: unknown): PanelState;
  saveState(state: unknown, at?: string): boolean;
  buildBackup(state: PanelState, cards: readonly unknown[] | null | undefined, today: string): BackupData;
  parseBackup(text: string, t?: Translator): ParseBackupResult;
  tombstonesForImport(
    currentCards: readonly { id?: string }[] | null | undefined,
    importedCards: readonly { id?: string }[] | null | undefined,
    at: string,
  ): { id: string; at: string }[];
  montarBackup(state: unknown, zone: unknown): { today: string; backup: BackupData };
  montarImportacao(base: unknown, imported: PanelState, now: unknown): ImportState;
  campoCsv(valor: unknown): string;
  csvDeCartoes(cards: unknown, progress: unknown, ocultos: unknown): string;
  answerState(
    base: PanelState,
    card: Flashcard,
    ok: boolean,
    today: string,
    at: string,
    causa?: unknown,
    explicacao?: unknown,
  ): PanelState;
  snoozeState(base: PanelState, card: Flashcard, today: string, at: string): PanelState;
  registroNeutro(at: string): ProgressRecord;
  undoTheme(snapshot: unknown, current: unknown, key: string, at: string): ThemeMap;
  renameThemeInState(state: PanelState, key: string, label: unknown, at: string): PanelState;
  mergeThemesInState(state: PanelState, fromKey: string, intoKey: string, at: string): PanelState;
  pushErrorInfo(response: unknown, body: unknown): PushErrorInfo;
  dividirMatematica(texto: unknown): ParteMatematica[];
  dividirLacunas(texto: unknown): ParteLacuna[];
  quantasLacunas(texto: unknown): number;
  montarPromptVariacao(options: {
    card: PromptCardInput;
    tema?: PromptTheme | null;
    t?: Translator;
  }): string;
  montarPromptDestravar(options: {
    card: PromptCardInput;
    tema?: PromptTheme | null;
    motivo?: unknown;
    erros?: readonly PromptErrorInput[] | null;
    explicacao?: unknown;
    t?: Translator;
  }): string;
  montarPromptAjuda(options: {
    card: PromptCardInput;
    tema?: PromptTheme | null;
    erros?: readonly PromptErrorInput[] | null;
    explicacao?: unknown;
    t?: Translator;
  }): string;
  abrirConversa(options: AbrirConversaOptions): Promise<string>;
  derivePanel(input: PanelDerivedInput): PanelDerived;
  RevisaoPanelView(props: { model: RevisaoPanelModel; t?: Translator }): unknown;
  useRevisaoPanel(props: { ctx?: unknown; t?: Translator }): RevisaoPanelModel;
}

const API_FUNCTIONS = [
  'filterOptions', 'openPluginSettings', 'abrirConfiguracoesDoPlugin', 'rolarParaTopoDoCartao',
  'Cabecalho', 'RumoProva', 'toLimit', 'diasEntre', 'normalizaBusca', 'dueCards', 'upcomingList',
  'primeiroAdiantavel', 'alvoAdiantavel', 'cardPai', 'variacaoPendenteDe', 'errosDoTema', 'cardDica',
  'normalizeCustomCards', 'migrateState', 'saveState', 'buildBackup', 'parseBackup', 'tombstonesForImport', 'montarBackup',
  'montarImportacao', 'campoCsv', 'csvDeCartoes', 'answerState', 'snoozeState', 'registroNeutro',
  'undoTheme', 'renameThemeInState', 'mergeThemesInState', 'pushErrorInfo', 'dividirMatematica',
  'dividirLacunas', 'quantasLacunas', 'montarPromptVariacao', 'montarPromptDestravar',
  'montarPromptAjuda', 'abrirConversa',
  'derivePanel',
  'RevisaoPanelView', 'useRevisaoPanel',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isClientTestApi(value: unknown): value is ClientTestApi {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.CARDS)) return false;
  if (typeof value.VERSION !== 'string' || typeof value.NS !== 'string') return false;
  if (!Array.isArray(value.LOCALE_IDS) || !isRecord(value.DICTIONARIES)) return false;
  if (typeof value.defaultT !== 'function') return false;
  if (typeof value.SearchableSelect !== 'function' || typeof value.SearchableMultiSelect !== 'function') return false;
  return API_FUNCTIONS.every((key) => typeof value[key] === 'function');
}
