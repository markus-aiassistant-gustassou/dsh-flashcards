import rawEn from './locales/en.json' with { type: 'json' };
import rawEs from './locales/es.json' with { type: 'json' };
import rawPt from './locales/pt.json' with { type: 'json' };
import rawZh from './locales/zh.json' with { type: 'json' };

export const NS = 'dshFlashcards';
export const LOCALE_IDS = ['en', 'pt', 'es', 'zh'] as const;

export type LocaleId = (typeof LOCALE_IDS)[number];
export type Dictionary = Record<string, string>;
export type Translator = (key: string, vars?: Record<string, unknown>) => string;

function dictionaryFrom(value: unknown, locale: string): Dictionary {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('dsh-flashcards: dicionario de ' + locale + ' invalido');
  }
  const dictionary: Dictionary = {};
  for (const [key, text] of Object.entries(value)) {
    if (typeof text !== 'string') {
      throw new Error('dsh-flashcards: chave ' + locale + '.' + key + ' nao contem texto');
    }
    dictionary[key] = text;
  }
  return dictionary;
}

export const DICTIONARIES: Readonly<Record<LocaleId, Dictionary>> = {
  en: dictionaryFrom(rawEn, 'en'),
  pt: dictionaryFrom(rawPt, 'pt'),
  es: dictionaryFrom(rawEs, 'es'),
  zh: dictionaryFrom(rawZh, 'zh'),
};

/** Troca marcadores `{nome}` pelos valores recebidos. */
export function interpolate(template: unknown, vars?: Record<string, unknown>): string {
  return String(template === undefined || template === null ? '' : template)
    .replace(/\{(\w+)\}/g, (match, name: string) => (
      vars && Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
    ));
}

/** Cria um tradutor que cai no idioma reserva e, por fim, na propria chave. */
export function makeTranslator(dictionary: Dictionary, fallback: Dictionary): Translator {
  return (key, vars) => {
    const value = dictionary[key] !== undefined
      ? dictionary[key]
      : (fallback[key] !== undefined ? fallback[key] : key);
    return interpolate(value, vars);
  };
}

// Tradução de reserva para chamadas puras de lógica e testes fora do slot.
export const defaultT: Translator = makeTranslator(DICTIONARIES.pt, DICTIONARIES.en);

const CAUSA_I18N: Record<string, { label: string; title: string; short: string; plural: string }> = {
  conceito: {
    label: 'causeConceptLabel',
    title: 'causeConceptTitle',
    short: 'causeConceptShort',
    plural: 'causeConceptPlural',
  },
  conta: {
    label: 'causeCountLabel',
    title: 'causeCountTitle',
    short: 'causeCountShort',
    plural: 'causeCountPlural',
  },
  leitura: {
    label: 'causeReadingLabel',
    title: 'causeReadingTitle',
    short: 'causeReadingShort',
    plural: 'causeReadingPlural',
  },
  chute: {
    label: 'causeGuessLabel',
    title: 'causeGuessTitle',
    short: 'causeGuessShort',
    plural: 'causeGuessPlural',
  },
};

type CausePart = 'label' | 'title' | 'short' | 'plural';

/** Texto traduzido de uma causa de erro, ou vazio quando a causa nao existe. */
export function causaTexto(t: Translator, causa: string, parte: CausePart): string {
  const entrada = CAUSA_I18N[causa];
  return entrada && entrada[parte] ? t(entrada[parte]) : '';
}

const AREA_I18N: Record<string, string> = {
  Exatas: 'areaExatas',
  Humanas: 'areaHumanas',
  Linguagens: 'areaLinguagens',
  Biológicas: 'areaBiologicas',
  Outras: 'areaOutras',
};

/** Texto traduzido de uma area de conhecimento. */
export function areaTexto(t: Translator, area: string): string {
  return t(AREA_I18N[area] || 'areaOutras');
}

/** Traduz uma contagem escolhendo singular ou plural. */
export function contar(t: Translator, quantidade: number, chaveUm: string, chaveMuitos: string): string {
  return t(quantidade === 1 ? chaveUm : chaveMuitos, { count: quantidade });
}

/** Traduz uma palavra escolhendo singular ou plural, sem marcador de quantidade. */
export function palavra(t: Translator, quantidade: number, chaveUm: string, chaveMuitos: string): string {
  return t(quantidade === 1 ? chaveUm : chaveMuitos);
}
