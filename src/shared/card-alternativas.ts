import { config } from './config.ts';

/** Alternativas de um cartão com o índice da única correta. */
export interface AlternativasDoCartao {
  alternativas: string[];
  correta: number;
}

/** Alternativas lidas do formato antigo do Simulado, já separadas do enunciado. */
export interface AlternativasLegadas extends AlternativasDoCartao {
  pergunta: string;
}

/** Campos do cartão depois de ler, validar ou converter as alternativas. */
export interface CamposDeAlternativas {
  pergunta: string;
  alternativas?: string[];
  correta?: number;
}

function textoDaAlternativa(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((linha) => linha.replace(/\s+$/, ''))
    .join('\n')
    .trim();
  if (limpo === '' || limpo.length > config.simulado.maxAlternative) return null;
  return limpo;
}

/**
 * Lê alternativas estruturadas de um cartão. Qualquer dado fora do formato
 * esperado vira null, para o cartão continuar no fluxo de resposta aberta.
 *
 * @param alternativas lista guardada no cartão
 * @param correta índice da alternativa correta, começando em zero
 * @returns alternativas limpas e o índice, ou null quando inválidas
 */
export function normalizarAlternativas(
  alternativas: unknown,
  correta: unknown,
): AlternativasDoCartao | null {
  if (!Array.isArray(alternativas)) return null;
  if (alternativas.length < config.simulado.minAlternatives) return null;
  if (alternativas.length > config.simulado.maxAlternatives) return null;
  if (typeof correta !== 'number' || !Number.isInteger(correta)) return null;
  if (correta < 0 || correta >= alternativas.length) return null;
  const limpas: string[] = [];
  for (const alternativa of alternativas) {
    const limpa = textoDaAlternativa(alternativa);
    if (limpa === null) return null;
    limpas.push(limpa);
  }
  return { alternativas: limpas, correta };
}

/**
 * Converte o cartão antigo gerado pelo Simulado, em que o bloco `A) ...` até
 * `E)` ficava no fim da pergunta e a resposta começava com `Resposta correta:`.
 * Texto editado ou fora desse formato devolve null e não é alterado.
 *
 * @param pergunta pergunta guardada no cartão antigo
 * @param resposta resposta guardada no cartão antigo
 * @returns enunciado sem o bloco de alternativas e as alternativas, ou null
 */
export function separarAlternativasLegadas(
  pergunta: unknown,
  resposta: unknown,
): AlternativasLegadas | null {
  if (typeof pergunta !== 'string' || typeof resposta !== 'string') return null;
  const inicio = pergunta.lastIndexOf('\n\nA) ');
  if (inicio < 0) return null;
  const enunciado = pergunta.slice(0, inicio).trim();
  if (enunciado === '') return null;
  const linhas = pergunta.slice(inicio + 2).split('\n');
  const alternativas: string[] = [];
  let atual = '';
  let proxima = 0;
  for (const linha of linhas) {
    const esperada = String.fromCharCode(65 + proxima);
    if (linha.startsWith(esperada + ') ')) {
      if (proxima > 0) alternativas.push(atual);
      atual = linha.slice(3);
      proxima += 1;
    } else if (proxima > 0) {
      atual += '\n' + linha;
    } else {
      return null;
    }
  }
  if (proxima > 0) alternativas.push(atual);
  const gabarito = /^Resposta correta:\s*([A-E])\)\s*/.exec(resposta.trimStart());
  if (!gabarito) return null;
  const letra = gabarito[1] ?? '';
  const correta = letra.charCodeAt(0) - 65;
  const validadas = normalizarAlternativas(alternativas, correta);
  if (!validadas) return null;
  return { pergunta: enunciado, ...validadas };
}

/**
 * Lê as alternativas de um cartão em qualquer um dos formatos conhecidos.
 * Cartões sem alternativas válidas continuam com a pergunta original.
 *
 * @param item registro cru do cartão
 * @param pergunta pergunta já limpa
 * @param resposta resposta já limpa
 * @param id identificador final do cartão
 * @returns pergunta e alternativas prontas para gravar no cartão normalizado
 */
export function normalizarCamposDeAlternativas(
  item: Record<string, unknown>,
  pergunta: string,
  resposta: string,
  id: string,
): CamposDeAlternativas {
  const estruturadas = normalizarAlternativas(item.alternativas, item.correta);
  if (estruturadas) return { pergunta, ...estruturadas };
  const referencia = typeof item.referencia === 'string' ? item.referencia : '';
  if (id.startsWith('sim-') && referencia.startsWith('Simulado:')) {
    const legado = separarAlternativasLegadas(pergunta, resposta);
    if (legado) return legado;
  }
  return { pergunta };
}
