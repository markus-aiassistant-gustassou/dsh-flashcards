import { normalizeCause } from '../../shared/causas.ts';
import { normalizarCamposDeAlternativas } from '../../shared/card-alternativas.ts';
import { isDue, normalizeRecord } from '../../shared/logic.ts';
import { normalizeImage } from '../../shared/overrides.ts';
import { defaultTag, normalizeTag, themeKey } from '../../shared/themes.ts';
import type { Flashcard, ProgressRecord } from '../types.ts';
import { newId } from './format.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isRealCard(card: unknown): boolean {
  return isRecord(card)
    && typeof card.pergunta === 'string' && card.pergunta.trim() !== ''
    && typeof card.resposta === 'string' && card.resposta.trim() !== '';
}

/** Confere se o objeto ja tem a forma completa de um Flashcard. */
export function isFlashcard(value: unknown): value is Flashcard {
  if (!isRecord(value)) return false;
  for (const key of ['id', 'numero', 'materia', 'tema', 'tag', 'pergunta', 'resposta', 'dica', 'dica2']) {
    if (typeof value[key] !== 'string') return false;
  }
  return true;
}

export function asFlashcards(value: readonly unknown[]): Flashcard[] {
  return value.filter(isFlashcard);
}

/** A dica e opcional: cartao antigo ou importado sem ela continua valendo. */
export function cardDica(card: unknown): string {
  return isRecord(card) && typeof card.dica === 'string' ? card.dica.trim() : '';
}

export function cardDica2(card: unknown): string {
  return isRecord(card) && typeof card.dica2 === 'string' ? card.dica2.trim() : '';
}

export function normalizeCustomCards(list: unknown, reserved?: Iterable<string>): Flashcard[] {
  if (!Array.isArray(list)) return [];
  const out: Flashcard[] = [];
  const seen = new Set<string>(reserved || []);
  for (const item of list) {
    if (!isRecord(item) || !isRealCard(item)) continue;
    let id = typeof item.id === 'string' && item.id ? item.id : newId();
    // Identificacao repetida ou igual a um cartao de base ganha uma nova.
    if (seen.has(id)) id = newId();
    seen.add(id);
    const materia = typeof item.materia === 'string' && item.materia.trim() ? item.materia.trim() : 'Geral';
    const tema = typeof item.tema === 'string' && item.tema.trim() ? item.tema.trim() : 'Sem tema';
    const pergunta = typeof item.pergunta === 'string' ? item.pergunta : '';
    const resposta = typeof item.resposta === 'string' ? item.resposta : '';
    const campos = normalizarCamposDeAlternativas(item, pergunta.trim(), resposta.trim(), id);
    out.push({
      id,
      numero: typeof item.numero === 'string' && item.numero ? item.numero : 'Extra',
      materia,
      tema,
      tag: normalizeTag(item.tag) || defaultTag(materia, tema),
      pergunta: campos.pergunta,
      resposta: resposta.trim(),
      dica: cardDica(item),
      dica2: cardDica2(item),
      ...(campos.alternativas && campos.correta !== undefined
        ? { alternativas: campos.alternativas, correta: campos.correta }
        : {}),
      tipo: typeof item.tipo === 'string' && item.tipo ? item.tipo : 'outro',
      referencia: typeof item.referencia === 'string' ? item.referencia : '',
      origem: item.origem === 'chat' ? 'chat' : 'manual',
      at: typeof item.at === 'string' ? item.at : '',
      causaOriginal: normalizeCause(item.causaOriginal),
      variacaoDe: typeof item.variacaoDe === 'string' ? item.variacaoDe : '',
      imagem: normalizeImage(item.imagem),
    });
  }
  return out;
}

export function cardPai<T extends Flashcard>(cards: readonly T[] | null | undefined, card: T | null | undefined): T | null {
  if (!card || typeof card.variacaoDe !== 'string' || card.variacaoDe === '') return null;
  return (cards || []).find((candidate) => candidate && candidate.id === card.variacaoDe) || null;
}

export function variacoesDoCartao(
  cards: readonly Flashcard[] | null | undefined,
  progress: unknown,
  cardId: string,
): { card: Flashcard; rec: ProgressRecord }[] {
  const saved = isRecord(progress) ? progress : {};
  return (cards || [])
    .filter((card) => card && card.variacaoDe === cardId)
    .map((card) => ({ card, rec: normalizeRecord(saved[card.id]) }));
}

export function variacaoPendenteDe(
  cards: readonly Flashcard[] | null | undefined,
  progress: unknown,
  cardId: string,
): { card: Flashcard; rec: ProgressRecord } | null {
  return variacoesDoCartao(cards, progress, cardId)
    .find((item) => item.rec.answeredOn === null) || null;
}

export function errosDoTema(
  cards: readonly Flashcard[] | null | undefined,
  progress: unknown,
  tag: string,
  limite: number,
): { card: Flashcard; rec: ProgressRecord }[] {
  const saved = isRecord(progress) ? progress : {};
  const key = themeKey(tag);
  const linhas: { card: Flashcard; rec: ProgressRecord }[] = [];
  for (const card of Array.isArray(cards) ? cards : []) {
    if (!card || typeof card.id !== 'string') continue;
    const label = typeof card.tag === 'string' && card.tag ? card.tag : defaultTag(card.materia, card.tema);
    if (themeKey(label) !== key) continue;
    const rec = normalizeRecord(saved[card.id]);
    if (rec.misses === 0) continue;
    linhas.push({ card, rec });
  }
  linhas.sort((a, b) => (a.rec.at < b.rec.at ? 1 : a.rec.at > b.rec.at ? -1 : 0));
  return linhas.slice(0, limite);
}

export function dueCards(progress: unknown, cards: readonly Flashcard[] | null | undefined, today: string): Flashcard[] {
  const map = isRecord(progress) ? progress : {};
  return (cards || []).filter((card) => isDue(map[card.id], today));
}

export interface UpcomingEntry<T extends Flashcard = Flashcard> {
  card: T;
  nextDue: string;
  index: number;
}

export function upcomingList<T extends Flashcard>(
  progress: unknown,
  cards: readonly T[] | null | undefined,
  today: string,
): UpcomingEntry<T>[] {
  const map = isRecord(progress) ? progress : {};
  const out: UpcomingEntry<T>[] = [];
  (cards || []).forEach((card, index) => {
    const rec = normalizeRecord(map[card.id]);
    if (rec.nextDue && rec.nextDue > today) out.push({ card, nextDue: rec.nextDue, index });
  });
  out.sort((a, b) => {
    if (a.nextDue < b.nextDue) return -1;
    if (a.nextDue > b.nextDue) return 1;
    return a.index - b.index;
  });
  return out;
}

export function alvoAdiantavel<T extends UpcomingEntry>(
  futuros: readonly T[] | null | undefined,
  progress: unknown,
  today: string,
  cardId: unknown,
  options: { permitirRespondidaHoje?: boolean } = {},
): T | null {
  const saved = isRecord(progress) ? progress : {};
  const desejado = typeof cardId === 'string' ? cardId : '';
  const permitirRespondidaHoje = options && options.permitirRespondidaHoje === true;
  for (const item of Array.isArray(futuros) ? futuros : []) {
    const id = item && typeof item.card.id === 'string' ? item.card.id : '';
    if (id === '') continue;
    if (desejado !== '' && id !== desejado) continue;
    const rec = normalizeRecord(saved[id]);
    if (!rec.nextDue || rec.nextDue <= today) continue;
    if (rec.answeredOn === today && !permitirRespondidaHoje) continue;
    return item;
  }
  return null;
}

export function primeiroAdiantavel<T extends UpcomingEntry>(
  futuros: readonly T[] | null | undefined,
  progress: unknown,
  today: string,
): T | null {
  return alvoAdiantavel(futuros, progress, today, '');
}
