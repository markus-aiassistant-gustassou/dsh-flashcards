import { evolucaoSemanal } from '../../shared/anotacoes.ts';
import { CAUSAS, emptyCausas, toCausas } from '../../shared/causas.ts';
import type { Causas } from '../../shared/causas.ts';
import {
  AREAS, LEECH_AT, areaDaMateria, constancia, diagnosticoCompleto, isDue, normalizeRecord,
  queueForToday, reviewsToday, themeRanking,
} from '../../shared/logic.ts';
import type { ConstanciaResult, DiagnosticoRow, ThemeRankingRow } from '../../shared/logic.ts';
import { applyEdits, isHidden } from '../../shared/overrides.ts';
import { defaultTag, themeKey, withTagOverrides, THEME_MAX } from '../../shared/themes.ts';
import { getRuntime } from '../runtime.ts';
import type { Flashcard, PanelState, ProgressRecord, ThemeStatusFilter } from '../types.ts';
import { CARDS } from '../lib/cards.ts';
import { asFlashcards, cardPai, dueCards, upcomingList, type UpcomingEntry } from '../lib/card-utils.ts';
import { normalizaBusca, toLimit } from '../lib/format.ts';

export interface PanelDerivedInput {
  state: PanelState;
  today: string;
  dailyLimit: number;
  extraToday: number;
  focoFuturo: string;
  statusFiltro: ThemeStatusFilter;
  materiaFiltro: string;
  busca: string;
  faixaDias: number;
}

export interface VariacaoPendente {
  card: Flashcard;
  pai: Flashcard | null;
}

export interface PanelDerivedCore {
  cartoesTodos: Flashcard[];
  cards: Flashcard[];
  cartoesPorTema: Map<string, Flashcard[]>;
  limiteHoje: number;
  todasVencidas: Flashcard[];
  respondidasHoje: number;
  due: Flashcard[];
  upcoming: UpcomingEntry<Flashcard>[];
  foco: Flashcard | null;
  current: Flashcard | null;
  temas: ThemeRankingRow[];
  leeches: { card: Flashcard; rec: ProgressRecord }[];
  variacoesPendentes: VariacaoPendente[];
  idsNaFila: Set<string>;
  variacoesForaDoTeto: VariacaoPendente[];
  causasGerais: Causas;
  materiasDisponiveis: [string, number][];
  temasEmpacotados: Set<string>;
  diagnostico: DiagnosticoRow[];
  piorMateria: DiagnosticoRow | null;
  materiasComErro: [string, number][];
  areasComErro: string[];
  hits: number;
  misses: number;
}

export interface PanelDerived extends PanelDerivedCore {
  buscaChave: string;
  temasFiltrados: ThemeRankingRow[];
  faixaConstancia: ConstanciaResult;
  evolucao: ReturnType<typeof evolucaoSemanal>;
  filtrosAtivos: boolean;
}

/**
 * Calcula os valores derivados que dependem do estado, da fila e dos temas.
 * Nao le filtros nem busca, para a memorizacao do hook nao ser invalidada a
 * cada letra digitada.
 */
export function deriveCore(input: PanelDerivedInput): PanelDerivedCore {
  const { state, today, dailyLimit, extraToday, focoFuturo } = input;

  // `cartoesTodos` inclui arquivados e serve ao drill-down; `cards` alimenta fila, temas e contadores.
  const cartoesTodos = asFlashcards(applyEdits(withTagOverrides(CARDS.concat(state.cards || []), state.tags), state.edits));
  const cards = cartoesTodos.filter((card) => !isHidden(state.ocultos, card.id));
  const cartoesPorTema = new Map<string, Flashcard[]>();
  for (const card of cartoesTodos) {
    const label = card.tag || defaultTag(card.materia, card.tema);
    const key = themeKey(label);
    if (!key) continue;
    const list = cartoesPorTema.get(key);
    if (list) list.push(card);
    else cartoesPorTema.set(key, [card]);
  }
  const limiteHoje = toLimit(dailyLimit) + extraToday;
  const todasVencidas = dueCards(state.progress, cards, today);
  const respondidasHoje = reviewsToday(state.progress, today);
  const due = asFlashcards(queueForToday(state.progress, cards, state.themes, today, limiteHoje));
  const upcoming = upcomingList(state.progress, cards, today);
  // A pergunta puxada de "Perguntas futuras" aparece na hora, mesmo na frente da fila.
  const foco = focoFuturo ? cards.find((card) => card.id === focoFuturo) || null : null;
  const current = (foco && isDue(state.progress[foco.id], today) ? foco : null) || due[0] || null;
  const temas = themeRanking(state.themes, cards, state.progress, today);
  const leeches = cards
    .map((card) => ({ card, rec: normalizeRecord(state.progress[card.id]) }))
    .filter((item) => item.rec.streak >= LEECH_AT);
  const variacoesPendentes = cards
    .filter((card) => Boolean(card.variacaoDe) && normalizeRecord(state.progress[card.id]).answeredOn === null)
    .map((card) => ({ card, pai: cardPai(cards, card) }));
  const idsNaFila = new Set(due.map((card) => card.id));
  const variacoesForaDoTeto = variacoesPendentes.filter((item) => !idsNaFila.has(item.card.id)
    && todasVencidas.some((vencida) => vencida.id === item.card.id));
  const causasGerais = emptyCausas();
  for (const row of temas) {
    for (const key of CAUSAS) totalDeCausas(causasGerais, row, key);
  }
  const materiasDisponiveis = contarMateriasPorTema(temas);
  const temasEmpacotados = new Set<string>();
  for (const item of leeches) {
    temasEmpacotados.add(themeKey(item.card.tag || defaultTag(item.card.materia, item.card.tema)));
  }
  const diagnostico = diagnosticoCompleto(state, today);
  const piorMateria = diagnostico.find((row) => row.taxa !== null) || null;
  const materiasComErro = contarMateriasComErro(cards, state.progress);
  const areasComErro = areasComMarcacoes(materiasComErro);
  let hits = 0;
  let misses = 0;
  for (const card of cards) {
    const rec = normalizeRecord(state.progress[card.id]);
    hits += rec.hits;
    misses += rec.misses;
  }

  return {
    cartoesTodos, cards, cartoesPorTema, limiteHoje, todasVencidas, respondidasHoje, due,
    upcoming, foco, current, temas, leeches, variacoesPendentes, idsNaFila,
    variacoesForaDoTeto, causasGerais, materiasDisponiveis, temasEmpacotados, diagnostico,
    piorMateria, materiasComErro, areasComErro, hits, misses,
  };
}

function totalDeCausas(total: Causas, row: ThemeRankingRow, key: (typeof CAUSAS)[number]): void {
  total[key] += toCausas(row.causas)[key];
}

function contarMateriasPorTema(temas: ThemeRankingRow[]): [string, number][] {
  const contagem = new Map<string, number>();
  for (const row of temas) {
    for (const materia of row.materias || []) {
      contagem.set(materia, (contagem.get(materia) || 0) + 1);
    }
  }
  return [...contagem.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

function contarMateriasComErro(cards: Flashcard[], progress: PanelState['progress']): [string, number][] {
  const contagem = new Map<string, number>();
  for (const card of cards) {
    if (normalizeRecord(progress[card.id]).misses <= 0) continue;
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    contagem.set(materia, (contagem.get(materia) || 0) + 1);
  }
  return [...contagem.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

function areasComMarcacoes(materiasComErro: [string, number][]): string[] {
  const vistas = new Set<string>();
  for (const [materia] of materiasComErro) {
    const area = areaDaMateria(materia);
    if (area !== '') vistas.add(area);
  }
  return Object.keys(AREAS).concat('Outras').filter((area) => vistas.has(area));
}

function filtrarTemas(
  temas: ThemeRankingRow[],
  cartoesPorTema: Map<string, Flashcard[]>,
  temasEmpacotados: Set<string>,
  statusFiltro: ThemeStatusFilter,
  materiaFiltro: string,
  buscaChave: string,
): ThemeRankingRow[] {
  return temas.filter((row) => {
    if (statusFiltro === 'atencao' && !(row.level <= 1 && row.misses > 0)) return false;
    if (statusFiltro === 'hoje' && row.due === 0) return false;
    if (statusFiltro === 'dominados' && row.level !== THEME_MAX) return false;
    if (statusFiltro === 'empacotados' && !temasEmpacotados.has(row.key)) return false;
    if (materiaFiltro !== '' && !(row.materias || []).includes(materiaFiltro)) return false;
    if (buscaChave !== '') {
      const doTema = cartoesPorTema.get(row.key) || [];
      const casa = normalizaBusca(row.label).includes(buscaChave)
        || (row.materias || []).some((materia) => normalizaBusca(materia).includes(buscaChave))
        || doTema.some((card) => normalizaBusca(card.pergunta).includes(buscaChave));
      if (!casa) return false;
    }
    return true;
  });
}

/** Calcula o modelo inteiro sem hooks, para os testes montarem a view. */
export function derivePanel(input: PanelDerivedInput): PanelDerived {
  const core = deriveCore(input);
  const buscaChave = normalizaBusca(input.busca);
  const temasFiltrados = filtrarTemas(
    core.temas, core.cartoesPorTema, core.temasEmpacotados,
    input.statusFiltro, input.materiaFiltro, buscaChave,
  );
  return {
    ...core,
    buscaChave,
    temasFiltrados,
    faixaConstancia: constancia(input.state.daily, input.today, { janela: input.faixaDias }),
    evolucao: evolucaoSemanal(input.state.semanas, input.today, input.state.themes),
    filtrosAtivos: input.statusFiltro !== 'todos' || input.materiaFiltro !== '' || input.busca !== '',
  };
}

export function usePanelDerived(input: PanelDerivedInput): PanelDerived {
  const { React } = getRuntime();
  const { state, today, faixaDias, statusFiltro, materiaFiltro, busca } = input;
  const core = React.useMemo(
    () => deriveCore(input),
    [state, today, input.dailyLimit, input.extraToday, input.focoFuturo],
  );
  const faixaConstancia = React.useMemo(
    () => constancia(state.daily, today, { janela: faixaDias }),
    [state.daily, today, faixaDias],
  );
  const evolucao = React.useMemo(
    () => evolucaoSemanal(state.semanas, today, state.themes),
    [state.semanas, today, state.themes],
  );
  const buscaChave = normalizaBusca(busca);
  const temasFiltrados = React.useMemo(
    () => filtrarTemas(
      core.temas, core.cartoesPorTema, core.temasEmpacotados,
      statusFiltro, materiaFiltro, buscaChave,
    ),
    [core.temas, core.cartoesPorTema, core.temasEmpacotados, statusFiltro, materiaFiltro, buscaChave],
  );
  const filtrosAtivos = statusFiltro !== 'todos' || materiaFiltro !== '' || busca !== '';
  return {
    ...core, buscaChave, temasFiltrados, faixaConstancia, evolucao, filtrosAtivos,
  };
}
