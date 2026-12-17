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

export interface PanelDerived {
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
  buscaChave: string;
  temasFiltrados: ThemeRankingRow[];
  diagnostico: DiagnosticoRow[];
  piorMateria: DiagnosticoRow | null;
  materiasComErro: [string, number][];
  areasComErro: string[];
  faixaConstancia: ConstanciaResult;
  evolucao: ReturnType<typeof evolucaoSemanal>;
  filtrosAtivos: boolean;
  hits: number;
  misses: number;
}

export function usePanelDerived(input: PanelDerivedInput): PanelDerived {
  const { React } = getRuntime();
  const {
    state, today, dailyLimit, extraToday, focoFuturo, statusFiltro,
    materiaFiltro, busca, faixaDias,
  } = input;

  // `cartoesTodos` inclui arquivados e serve ao drill-down; `cards` alimenta fila, temas e contadores.
  const cartoesTodos = React.useMemo(
    () => asFlashcards(applyEdits(withTagOverrides(CARDS.concat(state.cards || []), state.tags), state.edits)),
    [state.cards, state.tags, state.edits],
  );
  const cards = React.useMemo(
    () => cartoesTodos.filter((card) => !isHidden(state.ocultos, card.id)),
    [cartoesTodos, state.ocultos],
  );
  const cartoesPorTema = React.useMemo(() => {
    const map = new Map<string, Flashcard[]>();
    for (const card of cartoesTodos) {
      const label = card.tag || defaultTag(card.materia, card.tema);
      const key = themeKey(label);
      if (!key) continue;
      const list = map.get(key);
      if (list) list.push(card);
      else map.set(key, [card]);
    }
    return map;
  }, [cartoesTodos]);
  const limiteHoje = toLimit(dailyLimit) + extraToday;
  const todasVencidas = dueCards(state.progress, cards, today);
  const respondidasHoje = reviewsToday(state.progress, today);
  const due = asFlashcards(queueForToday(state.progress, cards, state.themes, today, limiteHoje));
  const upcoming = upcomingList(state.progress, cards, today);
  // A pergunta puxada de "Perguntas futuras" aparece na hora, mesmo na frente da fila.
  const foco = focoFuturo ? cards.find((card) => card.id === focoFuturo) || null : null;
  const current = (foco && isDue(state.progress[foco.id], today) ? foco : null) || due[0] || null;
  const temas = React.useMemo(
    () => themeRanking(state.themes, cards, state.progress, today),
    [state.themes, cards, state.progress, today],
  );
  const leeches = React.useMemo(
    () => cards
      .map((card) => ({ card, rec: normalizeRecord(state.progress[card.id]) }))
      .filter((item) => item.rec.streak >= LEECH_AT),
    [cards, state.progress],
  );
  const variacoesPendentes = React.useMemo(
    () => cards
      .filter((card) => Boolean(card.variacaoDe) && normalizeRecord(state.progress[card.id]).answeredOn === null)
      .map((card) => ({ card, pai: cardPai(cards, card) })),
    [cards, state.progress],
  );
  const idsNaFila = new Set(due.map((card) => card.id));
  const variacoesForaDoTeto = variacoesPendentes.filter((item) => !idsNaFila.has(item.card.id)
    && todasVencidas.some((vencida) => vencida.id === item.card.id));
  const causasGerais = React.useMemo(() => {
    const total = emptyCausas();
    for (const row of temas) {
      for (const key of CAUSAS) total[key] += toCausas(row.causas)[key];
    }
    return total;
  }, [temas]);

  const materiasDisponiveis = React.useMemo(() => {
    const contagem = new Map<string, number>();
    for (const row of temas) {
      for (const materia of row.materias || []) {
        contagem.set(materia, (contagem.get(materia) || 0) + 1);
      }
    }
    return [...contagem.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  }, [temas]);

  const temasEmpacotados = React.useMemo(() => {
    const chaves = new Set<string>();
    for (const item of leeches) {
      chaves.add(themeKey(item.card.tag || defaultTag(item.card.materia, item.card.tema)));
    }
    return chaves;
  }, [leeches]);

  const buscaChave = normalizaBusca(busca);
  const temasFiltrados = React.useMemo(() => temas.filter((row) => {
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
  }), [temas, statusFiltro, materiaFiltro, buscaChave, temasEmpacotados, cartoesPorTema]);

  const diagnostico = React.useMemo(() => diagnosticoCompleto(state, today), [state, today]);
  const piorMateria = diagnostico.find((row) => row.taxa !== null) || null;

  const materiasComErro = React.useMemo(() => {
    const contagem = new Map<string, number>();
    for (const card of cards) {
      if (normalizeRecord(state.progress[card.id]).misses <= 0) continue;
      const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
      contagem.set(materia, (contagem.get(materia) || 0) + 1);
    }
    return [...contagem.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  }, [cards, state.progress]);

  const areasComErro = React.useMemo(() => {
    const vistas = new Set<string>();
    for (const [materia] of materiasComErro) {
      const area = areaDaMateria(materia);
      if (area !== '') vistas.add(area);
    }
    return Object.keys(AREAS).concat('Outras').filter((area) => vistas.has(area));
  }, [materiasComErro]);

  const faixaConstancia = React.useMemo(
    () => constancia(state.daily, today, { janela: faixaDias }),
    [state.daily, today, faixaDias],
  );
  const evolucao = React.useMemo(
    () => evolucaoSemanal(state.semanas, today, state.themes),
    [state.semanas, today, state.themes],
  );

  const filtrosAtivos = statusFiltro !== 'todos' || materiaFiltro !== '' || busca !== '';
  let hits = 0;
  let misses = 0;
  for (const card of cards) {
    const rec = normalizeRecord(state.progress[card.id]);
    hits += rec.hits;
    misses += rec.misses;
  }

  return {
    cartoesTodos, cards, cartoesPorTema, limiteHoje, todasVencidas, respondidasHoje,
    due, upcoming, foco, current, temas, leeches, variacoesPendentes, idsNaFila,
    variacoesForaDoTeto, causasGerais, materiasDisponiveis, temasEmpacotados,
    buscaChave, temasFiltrados, diagnostico, piorMateria, materiasComErro,
    areasComErro, faixaConstancia, evolucao, filtrosAtivos, hits, misses,
  };
}
