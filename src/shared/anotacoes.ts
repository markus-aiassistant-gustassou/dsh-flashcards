/**
 * Camadas novas do estado da versao 4: a explicacao escrita pelo aluno em cada
 * cartao e o retrato semanal do placar dos temas.
 *
 * As duas sao mapas pequenos e de fusao deterministica. A explicacao escolhe a
 * mais nova pelo carimbo. O retrato da semana escolhe o carimbo mais antigo,
 * porque ele e a base de comparacao: quanto mais perto do comeco da semana,
 * mais honesta fica a conta "esta semana contra a semana passada".
 *
 * Nada aqui substitui o mapa de constancia. Ele continua contando revisoes por
 * dia; o retrato semanal conta acertos e erros por tema.
 */
import { config } from './config.ts';
import { addDays } from './logic.ts';
import { normalizeThemes } from './themes.ts';

/** Tamanho maximo de uma explicacao, em caracteres. */
export const EXPLICACAO_MAX = config.history.explanationMax;

/** Quantas semanas de retrato ficam guardadas. */
export const SEMANAS_MAX = config.history.weeksMax;

/** Teto defensivo por contador de tema, para arquivo estranho nao crescer. */
const CONTADOR_MAX = 1000000;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const SEMANA = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
const PROIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);

/** Explicacao escrita pelo aluno para um cartao. */
export interface Explicacao {
  texto: string;
  at: string;
}

/** Mapa de explicacoes por id de cartao. */
export type Explicacoes = Record<string, Explicacao>;

/** Contagem de acertos e erros de um tema. */
export interface TemaContagem {
  h: number;
  m: number;
}

/** Mapa de contagens por chave de tema. */
export type TemaContagens = Record<string, TemaContagem>;

/** Retrato semanal do placar dos temas. */
export interface SemanaRegistro {
  at: string;
  temas: TemaContagens;
}

/** Mapa de semanas ISO para o retrato do placar. */
export type Semanas = Record<string, SemanaRegistro>;

/** Diferenca do placar entre a semana passada e esta. */
export interface EvolucaoSemanal {
  temAtual: boolean;
  temAnterior: boolean;
  estaSemana: TemaContagem;
  semanaAnterior: TemaContagem;
  porTemaSemanaPassada: TemaContagens;
}

/** @param value */
function asObject(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** @param value @returns contador limitado ao teto defensivo */
function contador(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(CONTADOR_MAX, Math.floor(n));
}

/**
 * Texto em uma linha visivel, com no maximo dois paragrafos. A explicacao e
 * curta por desenho, entao nao vale guardar cinco linhas em branco.
 *
 * @param value
 * @returns texto limpo e cortado no limite
 */
function limparTexto(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, EXPLICACAO_MAX)
    .trim();
}

/**
 * @param value
 * @returns explicacao valida ou nulo
 */
export function normalizeExplicacao(value: unknown): Explicacao | null {
  const source = asObject(value);
  if (!source) return null;
  const texto = limparTexto(source.texto);
  if (texto === '') return null;
  return { texto, at: typeof source.at === 'string' ? source.at : '' };
}

/**
 * @param raw
 * @returns mapa de explicacoes normalizado
 */
export function normalizeExplicacoes(raw: unknown): Explicacoes {
  const out: Explicacoes = {};
  const source = asObject(raw);
  if (!source) return out;
  for (const key of Object.keys(source)) {
    if (PROIBIDAS.has(key) || key === '') continue;
    const value = normalizeExplicacao(source[key]);
    if (value) out[key] = value;
  }
  return out;
}

/** @param a @param b @returns ordem entre duas explicacoes */
function compareExplicacoes(a: Explicacao, b: Explicacao): number {
  if (a.at !== b.at) return a.at < b.at ? -1 : 1;
  if (a.texto === b.texto) return 0;
  return a.texto < b.texto ? -1 : 1;
}

/**
 * A explicacao mais nova vence. No mesmo carimbo, o texto maior vence, para a
 * escolha nao depender da ordem da fusao.
 *
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeExplicacoes(local: unknown, remote: unknown): Explicacoes {
  const a = normalizeExplicacoes(local);
  const b = normalizeExplicacoes(remote);
  const out: Explicacoes = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[key];
    const right = b[key];
    if (!left) {
      if (right) out[key] = right;
      continue;
    }
    if (!right) {
      out[key] = left;
      continue;
    }
    out[key] = compareExplicacoes(left, right) >= 0 ? left : right;
  }
  return out;
}

/**
 * Grava a explicacao do cartao. Texto vazio nao apaga a anterior: responder
 * sem escrever nao pode destruir o que ja foi escrito.
 *
 * @param explicacoes
 * @param cardId
 * @param texto
 * @param at
 * @returns mapa atualizado
 */
export function comExplicacao(
  explicacoes: unknown,
  cardId: unknown,
  texto: unknown,
  at: unknown,
): Explicacoes {
  const base = normalizeExplicacoes(explicacoes);
  const limpo = limparTexto(texto);
  if (typeof cardId !== 'string' || cardId === '' || PROIBIDAS.has(cardId)) return base;
  if (limpo === '') return base;
  return normalizeExplicacoes({ ...base, [cardId]: { texto: limpo, at: typeof at === 'string' ? at : '' } });
}

/**
 * Semana ISO da data, no formato `AAAA-Snn`. Datas fora do calendario devolvem
 * texto vazio. A conta e em UTC porque a data ja chega como dia local pronto.
 *
 * @param dateISO
 * @returns semana ISO ou texto vazio
 */
export function semanaDe(dateISO: unknown): string {
  if (typeof dateISO !== 'string' || !DIA.test(dateISO)) return '';
  const [anoRaw, mesRaw, diaRaw] = dateISO.split('-');
  const ano = Number(anoRaw);
  const mes = Number(mesRaw);
  const dia = Number(diaRaw);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return '';
  const diaDaSemana = data.getUTCDay() || 7;
  data.setUTCDate(data.getUTCDate() + 4 - diaDaSemana);
  const anoISO = data.getUTCFullYear();
  const inicioDoAno = Date.UTC(anoISO, 0, 1);
  const semana = Math.ceil(((data.getTime() - inicioDoAno) / 86400000 + 1) / 7);
  return anoISO + '-W' + String(semana).padStart(2, '0');
}

/**
 * Retrato do placar dos temas: so os acumulados que a comparacao precisa.
 *
 * @param themes
 * @returns contagens por tema
 */
export function temaContagens(themes: unknown): TemaContagens {
  const map = normalizeThemes(themes);
  const out: TemaContagens = {};
  for (const [key, item] of Object.entries(map)) {
    const h = contador(item.hits);
    const m = contador(item.misses);
    if (h === 0 && m === 0) continue;
    out[key] = { h, m };
  }
  return out;
}

/**
 * @param raw
 * @returns mapa de semanas normalizado
 */
export function normalizeSemanas(raw: unknown): Semanas {
  const source = asObject(raw);
  if (!source) return {};
  const chaves = Object.keys(source).filter((key) => SEMANA.test(key)).sort().slice(-SEMANAS_MAX);
  const out: Semanas = {};
  for (const chave of chaves) {
    const value = asObject(source[chave]);
    if (!value) continue;
    const temas: TemaContagens = {};
    const origens = asObject(value.temas);
    if (origens) {
      for (const tema of Object.keys(origens)) {
        if (PROIBIDAS.has(tema) || tema === '') continue;
        const conta = asObject(origens[tema]);
        if (!conta) continue;
        const h = contador(conta.h);
        const m = contador(conta.m);
        if (h === 0 && m === 0) continue;
        temas[tema] = { h, m };
      }
    }
    out[chave] = { at: typeof value.at === 'string' ? value.at : '', temas };
  }
  return out;
}

/**
 * Para a mesma semana vale o retrato mais antigo, que e o mais perto do comeco.
 * Se o carimbo empata (mesmo instante nos dois aparelhos), fica o maior
 * contador de cada tema: assim uma copia que perdeu historico nao infla a
 * diferenca da semana.
 *
 * @param local
 * @param remote
 * @returns mapa unido
 */
export function mergeSemanas(local: unknown, remote: unknown): Semanas {
  const a = normalizeSemanas(local);
  const b = normalizeSemanas(remote);
  const out: Semanas = {};
  for (const chave of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const left = a[chave];
    const right = b[chave];
    if (!left) {
      if (right) out[chave] = right;
      continue;
    }
    if (!right) {
      out[chave] = left;
      continue;
    }
    if (left.at < right.at) {
      out[chave] = left;
      continue;
    }
    if (right.at < left.at) {
      out[chave] = right;
      continue;
    }
    const temas: TemaContagens = {};
    for (const tema of new Set([...Object.keys(left.temas), ...Object.keys(right.temas)])) {
      const l = left.temas[tema] ?? { h: 0, m: 0 };
      const r = right.temas[tema] ?? { h: 0, m: 0 };
      temas[tema] = { h: Math.max(l.h, r.h), m: Math.max(l.m, r.m) };
    }
    out[chave] = { at: left.at, temas };
  }
  return normalizeSemanas(out);
}

/**
 * Grava o retrato da semana corrente, se ele ainda nao existe. A primeira
 * gravacao da semana e a base; as seguintes nao mexem mais nela.
 *
 * @param semanas
 * @param today
 * @param themes
 * @param at
 * @returns mapa atualizado
 */
export function comRetratoSemanal(
  semanas: unknown,
  today: unknown,
  themes: unknown,
  at: unknown,
): Semanas {
  const base = normalizeSemanas(semanas);
  const chave = semanaDe(today);
  if (chave === '' || base[chave]) return base;
  return normalizeSemanas({
    ...base,
    [chave]: { at: typeof at === 'string' ? at : '', temas: temaContagens(themes) },
  });
}

/**
 * Diferenca do placar entre a semana passada e esta. Tudo o que desceu (tema
 * apagado ou mesclado) fica de fora, para a conta nunca ficar negativa.
 *
 * @param semanas
 * @param today
 * @param themes
 * @returns contas das duas semanas
 */
export function evolucaoSemanal(
  semanas: unknown,
  today: string,
  themes: unknown,
): EvolucaoSemanal {
  const base = normalizeSemanas(semanas);
  const chaveAtual = semanaDe(today);
  const anteriorDoDia = addDays(today, -7);
  const chaveAnterior = semanaDe(anteriorDoDia);
  const atual = base[chaveAtual] ?? null;
  const anterior = base[chaveAnterior] ?? null;
  const contagens = temaContagens(themes);

  const estaSemana: TemaContagem = { h: 0, m: 0 };
  if (atual) {
    for (const [tema, agora] of Object.entries(contagens)) {
      const antes = atual.temas[tema] ?? { h: 0, m: 0 };
      estaSemana.h += Math.max(0, agora.h - antes.h);
      estaSemana.m += Math.max(0, agora.m - antes.m);
    }
  }

  const semanaAnterior: TemaContagem = { h: 0, m: 0 };
  const porTemaSemanaPassada: TemaContagens = {};
  if (atual && anterior) {
    for (const [tema, fim] of Object.entries(atual.temas)) {
      const inicio = anterior.temas[tema] ?? { h: 0, m: 0 };
      const h = Math.max(0, fim.h - inicio.h);
      const m = Math.max(0, fim.m - inicio.m);
      if (h === 0 && m === 0) continue;
      porTemaSemanaPassada[tema] = { h, m };
      semanaAnterior.h += h;
      semanaAnterior.m += m;
    }
  }

  return {
    temAtual: Boolean(atual),
    temAnterior: Boolean(atual && anterior),
    estaSemana,
    semanaAnterior,
    porTemaSemanaPassada,
  };
}
