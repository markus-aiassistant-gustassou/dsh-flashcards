import { DAILY_LIMIT_MAX, isLeech, normalizeRecord } from './logic-agenda.ts';
import { themeLevel } from './logic-dashboard.ts';
import { defaultTag, normalizeThemes, themeKey } from './themes.ts';
import { asCardList, asObject, asThemeMap, asUnknownArray, isRecord, type Card, type ProgressRecord } from './state-types.ts';

/**
 * Agrupamento por area das materias do vestibular. A prova do vestibular nao usa
 * esse nome, mas ele ajuda a filtrar a bateria sem escolher materia por
 * materia. Materia fora da lista cai em "Outras".
 */
export const AREAS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  Exatas: Object.freeze(['Matemática', 'Física', 'Química']),
  Humanas: Object.freeze(['História', 'Geografia', 'Filosofia', 'Sociologia']),
  Linguagens: Object.freeze(['Português', 'Inglês', 'Literatura', 'Redação']),
  Biológicas: Object.freeze(['Biologia']),
});

/** Compara materia sem acento e sem caixa: "matematica" casa "Matemática". */
function semAcento(texto: unknown): string {
  return String(texto === undefined || texto === null ? '' : texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Area da materia. Devolve vazio para materia ausente e "Outras" para o que
 * nao esta no mapa.
 *
 * @param {unknown} materia
 */
export function areaDaMateria(materia: unknown): string {
  const chave = semAcento(materia);
  if (chave === '') return '';
  for (const area of Object.keys(AREAS)) {
    const nomes = AREAS[area] ?? [];
    if (nomes.some((nome) => semAcento(nome) === chave)) return area;
  }
  return 'Outras';
}

/**
 * Materias de uma area, na ordem do mapa. Serve para os chips da tela.
 *
 * @param {unknown} area
 * @returns {readonly string[]}
 */
export function materiasDaArea(area: unknown): readonly string[] {
  return typeof area === 'string' && Object.prototype.hasOwnProperty.call(AREAS, area) ? (AREAS[area] ?? []) : [];
}

/** Gerador deterministico pequeno; a semente fixa permite testar a bateria. */
export function mulberry32(semente: unknown): () => number {
  let a = Number(semente) >>> 0;
  return function sorteio(): number {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Copia embaralhada com Fisher-Yates, usando o sorteio injetado. */
export function embaralhar<T>(lista: readonly T[], sorteio: () => number): T[] {
  const out: T[] = Array.isArray(lista) ? lista.slice() : [];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sorteio() * (i + 1));
    const temp = out[i]!;
    out[i] = out[j]!;
    out[j] = temp;
  }
  return out;
}

function toQuantidade(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > DAILY_LIMIT_MAX) return 10;
  return n;
}

export interface SimuladoOptions {
  quantidade?: unknown;
  semente?: unknown;
  materia?: unknown;
  area?: unknown;
  status?: unknown;
  themes?: unknown;
  tema?: unknown;
}

interface SimuladoItem {
  card: Card;
  rec: ProgressRecord;
}

interface OrdemSimulado {
  materia: string;
  lista: SimuladoItem[];
  taxa: number;
  erros: number;
}

/**
 * Monta a bateria com os erros acumulados, alternando materias: ordena as
 * materias da pior taxa para a melhor e tira um cartao de cada por rodada.
 *
 * Os filtros opcionais recortam a lista antes da mistura: materia exata, area
 * (Exatas, Humanas e companhia) e foco. "atencao" usa a mesma regra da lista
 * principal (nivel do tema menor ou igual a 1) e "empacotados" usa `isLeech`,
 * entao a regra nao existe duas vezes.
 *
 * Com `tema` explicito, entram todos os cartoes ativos daquele tema, mesmo os
 * que ainda nao tem erro. So a montagem normal exige `rec.misses > 0`.
 *
 * @param {unknown} cards
 * @param {unknown} progress
 * @param {{ quantidade?: unknown, semente?: unknown, materia?: unknown, area?: unknown, status?: unknown, themes?: unknown, tema?: unknown }} [options]
 */
export function montarSimulado(cards: unknown, progress: unknown, options: SimuladoOptions = {}) {
  const quantidade = toQuantidade(options.quantidade);
  const semente = Number.isFinite(Number(options.semente)) ? Number(options.semente) : Date.now();
  const sorteio = mulberry32(semente);
  const saved = asObject(progress) ?? {};
  const materiaFiltro = typeof options.materia === 'string' ? options.materia : '';
  const areaFiltro = typeof options.area === 'string' ? options.area : '';
  const statusBruto = options.status;
  const statusFiltro: 'todos' | 'atencao' | 'empacotados' = statusBruto === 'atencao' || statusBruto === 'empacotados' ? statusBruto : 'todos';
  const temaFiltro = typeof options.tema === 'string' ? options.tema : '';
  const temas = asThemeMap(normalizeThemes(options.themes));
  const grupos = new Map<string, SimuladoItem[]>();
  let disponiveis = 0;
  for (const card of asCardList(cards)) {
    const rec = normalizeRecord(saved[card.id]);
    if (temaFiltro === '') {
      if (rec.misses <= 0) continue;
    } else if (themeKey(card.tag || defaultTag(card.materia, card.tema)) !== temaFiltro) {
      continue;
    }
    const materia = typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    if (materiaFiltro !== '' && materia !== materiaFiltro) continue;
    if (areaFiltro !== '' && areaDaMateria(materia) !== areaFiltro) continue;
    if (statusFiltro === 'empacotados' && !isLeech(rec)) continue;
    if (statusFiltro === 'atencao' && themeLevel(temas, card) > 1) continue;
    const existentes = grupos.get(materia);
    if (existentes) existentes.push({ card, rec });
    else grupos.set(materia, [{ card, rec }]);
    disponiveis += 1;
  }

  const ordens: OrdemSimulado[] = [];
  for (const [materia, lista] of grupos) {
    let acertos = 0;
    let erros = 0;
    for (const item of lista) {
      acertos += item.rec.hits;
      erros += item.rec.misses;
    }
    const taxa = acertos + erros > 0 ? acertos / (acertos + erros) : 1;
    // O sorteio entra antes da ordenacao estavel; o empate mantem a variacao.
    const misturada = embaralhar(lista, sorteio);
    misturada.sort((a, b) => {
      const fa = a.rec.misses * 2 + a.rec.streak;
      const fb = b.rec.misses * 2 + b.rec.streak;
      if (fa !== fb) return fb - fa;
      return 0;
    });
    ordens.push({ materia, lista: misturada, taxa, erros });
  }
  ordens.sort((a, b) => {
    if (a.taxa !== b.taxa) return a.taxa - b.taxa;
    if (a.erros !== b.erros) return b.erros - a.erros;
    return a.materia < b.materia ? -1 : a.materia > b.materia ? 1 : 0;
  });

  const itens: string[] = [];
  let restou = true;
  while (itens.length < quantidade && restou) {
    restou = false;
    for (const ordem of ordens) {
      if (itens.length >= quantidade) break;
      const proximo = ordem.lista.shift();
      if (!proximo) continue;
      itens.push(proximo.card.id);
      restou = true;
    }
  }
  return {
    itens,
    pedido: quantidade,
    disponiveis,
    semente,
    filtros: { materia: materiaFiltro, area: areaFiltro, status: statusFiltro },
  };
}

/**
 * Um segundo do relogio. Devolve null quando o item nao esta correndo; quando
 * chega a zero, revela e marca como esgotado.
 *
 * @param {object | null} simulado
 */
export function ticSimulado(simulado: unknown): (Record<string, unknown> & { restante: number; fase: string; esgotado?: boolean }) | null {
  if (!isRecord(simulado)) return null;
  if (simulado.fase !== 'pergunta') return null;
  const restante = Math.max(0, (Number(simulado.restante) || 0) - 1);
  if (restante === 0) return { ...simulado, restante: 0, fase: 'revelado', esgotado: true };
  return { ...simulado, restante, fase: 'pergunta' };
}

/** Segundos gastos no item atual ou no ultimo revelado. */
export function segundosUsados(simulado: unknown): number {
  if (!isRecord(simulado)) return 0;
  const duracao = Math.max(0, Number(simulado.duracao) || 0);
  const restante = Math.max(0, Math.min(duracao, Number(simulado.restante) || 0));
  return Math.max(0, duracao - restante);
}

/**
 * Resumo da bateria: totais, tempo, taxa por materia e a lista de itens.
 *
 * @param {object | null} simulado
 * @param {unknown} cards
 */
export function resumirSimulado(simulado: unknown, cards: unknown) {
  const sim = asObject(simulado) ?? {};
  const byId = new Map<string, Card>();
  for (const card of asCardList(cards)) {
    byId.set(card.id, card);
  }
  const respostas = asUnknownArray(sim.respostas);
  const itens = asUnknownArray(sim.itens);
  const linhas = [];
  for (let i = 0; i < itens.length; i += 1) {
    const rawId = itens[i];
    const cardId = typeof rawId === 'string' ? rawId : '';
    const card = byId.get(cardId) ?? null;
    const resposta = asObject(respostas[i]);
    const brutoOk = resposta ? resposta.ok : undefined;
    const ok: boolean | null | undefined = brutoOk === true ? true : brutoOk === false ? false : brutoOk === null ? null : undefined;
    const materia = card && typeof card.materia === 'string' && card.materia !== '' ? card.materia : 'Geral';
    linhas.push({
      cardId,
      numero: card ? card.numero : '',
      materia,
      ok,
      causa: resposta && typeof resposta.causa === 'string' ? resposta.causa : '',
      segundos: resposta ? Math.max(0, Number(resposta.segundos) || 0) : 0,
      esgotado: !!(resposta && resposta.esgotado),
      respondida: ok === true || ok === false,
      pulada: ok === null,
    });
  }
  const porMateriaMap = new Map<string, { materia: string; acertos: number; erros: number; puladas: number; segundos: number }>();
  let acertos = 0;
  let erros = 0;
  let puladas = 0;
  let totalSegundos = 0;
  for (const linha of linhas) {
    const row = porMateriaMap.get(linha.materia) ?? { materia: linha.materia, acertos: 0, erros: 0, puladas: 0, segundos: 0 };
    if (linha.ok === true) { acertos += 1; row.acertos += 1; }
    else if (linha.ok === false) { erros += 1; row.erros += 1; }
    else if (linha.pulada) { puladas += 1; row.puladas += 1; }
    if (linha.respondida || linha.pulada) {
      totalSegundos += linha.segundos;
      row.segundos += linha.segundos;
    }
    porMateriaMap.set(linha.materia, row);
  }
  const processados = acertos + erros + puladas;
  return {
    total: itens.length,
    acertos,
    erros,
    puladas,
    naoAlcancadas: Math.max(0, itens.length - processados),
    totalSegundos,
    mediaSegundos: processados > 0 ? Math.round(totalSegundos / processados) : 0,
    porMateria: [...porMateriaMap.values()],
    itens: linhas,
  };
}
