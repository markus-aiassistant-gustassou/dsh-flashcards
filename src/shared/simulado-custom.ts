import { config } from './config.ts';
import { isRecord } from './state-types.ts';

/** Uma questão objetiva do simulado montado pelo chat. */
export interface SimuladoCustomQuestao {
  enunciado: string;
  alternativas: string[];
  correta: number;
  explicacao: string;
}

/** Entrada da ferramenta do chat, antes de receber identidade e data. */
export interface SimuladoCustomInput {
  titulo: string;
  questoes: SimuladoCustomQuestao[];
}

/** Simulado persistido e mostrado no painel. */
export interface SimuladoCustom extends SimuladoCustomInput {
  version: 1;
  id: string;
  criadoEm: string;
}

const LIMITES = config.simulado;

function texto(
  value: unknown,
  label: string,
  max: number,
  opcoes: { obrigatorio: boolean; umaLinha?: boolean; prefixo?: string },
): string {
  const inicio = opcoes.prefixo ? opcoes.prefixo + ': ' : '';
  if (value === undefined || value === null) {
    if (opcoes.obrigatorio) throw new Error(inicio + 'informe ' + label);
    return '';
  }
  if (typeof value !== 'string') throw new Error(inicio + 'informe ' + label + ' como texto');
  let clean = value.replace(/\r\n?/g, '\n');
  if (opcoes.umaLinha) {
    clean = clean.replace(/\s+/g, ' ');
  } else {
    clean = clean
      .split('\n')
      .map((line) => line.replace(/\s+$/, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n');
  }
  clean = clean.trim();
  if (clean === '') {
    if (opcoes.obrigatorio) throw new Error(inicio + 'informe ' + label);
    return '';
  }
  if (clean.length > max) throw new Error(inicio + label + ' passa de ' + max + ' caracteres');
  return clean;
}

/**
 * Confere o pacote inteiro antes de gravar. O menor erro derruba a chamada e
 * preserva o simulado anterior.
 *
 * @param raw dados recebidos do chat
 * @returns texto limpo do simulado
 */
export function parseSimuladoCustomInput(raw: unknown): SimuladoCustomInput {
  if (!isRecord(raw)) throw new Error('os dados do simulado precisam ser um objeto');
  const titulo = texto(raw.titulo, 'o título', LIMITES.maxTitle, { obrigatorio: true, umaLinha: true });
  if (!Array.isArray(raw.questoes)) throw new Error('informe a lista de questões');
  if (raw.questoes.length < 1) throw new Error('informe pelo menos 1 questão');
  if (raw.questoes.length > LIMITES.maxQuestions) {
    throw new Error('o simulado passa de ' + LIMITES.maxQuestions + ' questões');
  }
  const questoes: SimuladoCustomQuestao[] = [];
  raw.questoes.forEach((item, indice) => {
    const numero = 'questão ' + (indice + 1);
    if (!isRecord(item)) throw new Error(numero + ': os dados precisam ser um objeto');
    const enunciado = texto(item.enunciado, 'o enunciado', LIMITES.maxQuestion, { obrigatorio: true, prefixo: numero });
    if (!Array.isArray(item.alternativas)) {
      throw new Error(numero + ': informe de ' + LIMITES.minAlternatives + ' a ' + LIMITES.maxAlternatives + ' alternativas');
    }
    if (item.alternativas.length < LIMITES.minAlternatives || item.alternativas.length > LIMITES.maxAlternatives) {
      throw new Error(numero + ': informe de ' + LIMITES.minAlternatives + ' a ' + LIMITES.maxAlternatives + ' alternativas');
    }
    const alternativas = item.alternativas.map((alternativa, posicao) => texto(
      alternativa,
      'a alternativa ' + (posicao + 1),
      LIMITES.maxAlternative,
      { obrigatorio: true, prefixo: numero },
    ));
    const vistas = new Set<string>();
    for (const alternativa of alternativas) {
      const chave = alternativa.toLocaleLowerCase('pt-BR');
      if (vistas.has(chave)) throw new Error(numero + ': as alternativas não podem se repetir');
      vistas.add(chave);
    }
    if (typeof item.correta !== 'number' || !Number.isInteger(item.correta)) {
      throw new Error(numero + ': informe o índice da alternativa correta');
    }
    if (item.correta < 0 || item.correta >= alternativas.length) {
      throw new Error(numero + ': a alternativa correta precisa ficar entre 0 e ' + (alternativas.length - 1));
    }
    const explicacao = texto(item.explicacao, 'a explicação', LIMITES.maxExplanation, { obrigatorio: false, prefixo: numero });
    questoes.push({ enunciado, alternativas, correta: item.correta, explicacao });
  });
  return { titulo, questoes };
}

/**
 * Valida um simulado completo, como o que está salvo no disco.
 *
 * @param raw conteúdo lido do arquivo ou da rota
 * @returns simulado limpo
 */
export function parseSimuladoCustom(raw: unknown): SimuladoCustom {
  if (!isRecord(raw)) throw new Error('o simulado precisa ser um objeto');
  if (raw.version !== 1) throw new Error('versão do simulado desconhecida');
  if (typeof raw.id !== 'string' || raw.id.trim() === '') throw new Error('o simulado não tem identificador');
  if (typeof raw.criadoEm !== 'string' || Number.isNaN(Date.parse(raw.criadoEm))) {
    throw new Error('o simulado não tem uma data de criação válida');
  }
  const entrada = parseSimuladoCustomInput(raw);
  return {
    version: 1,
    id: raw.id.trim(),
    criadoEm: raw.criadoEm,
    titulo: entrada.titulo,
    questoes: entrada.questoes,
  };
}

/**
 * Versão tolerante para o navegador: dado inválido vira ausência de simulado.
 *
 * @param raw resposta da rota
 * @returns simulado ou null
 */
export function normalizarSimuladoCustom(raw: unknown): SimuladoCustom | null {
  try {
    return parseSimuladoCustom(raw);
  } catch (error) {
    return null;
  }
}
