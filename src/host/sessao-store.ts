import path from 'node:path';
import { config } from '../shared/config.ts';
import {
  normalizeSessaoPainel,
  type LimitesSessao,
  type SessaoPainelDocumento,
} from '../shared/sessao-painel.ts';
import { readJsonFile, withLock, writeAtomic } from './fs-util.ts';

/** Nome do arquivo do retrato da sessão dentro da pasta de dados. */
export const SESSAO_FILE = 'sessao-painel.json';

/** Teto para o documento já decodificado, vindo da configuração. */
export const MAX_SESSAO_BYTES = config.sessao.maxBytes;

function limitesSessao(): LimitesSessao {
  return {
    maxTracos: config.sessao.maxTracos,
    maxPontosPorTraco: config.sessao.maxPontosPorTraco,
    maxPontosTotal: config.sessao.maxPontosTotal,
    maxTextoReconhecido: config.boardOcr.maxTextLength,
  };
}

/**
 * Normaliza um retrato vindo do painel com os limites configurados.
 *
 * @param raw documento bruto recebido
 * @returns documento válido e cortado nos limites
 */
export function normalizarDocumentoSessao(raw: unknown): SessaoPainelDocumento {
  return normalizeSessaoPainel(raw, limitesSessao());
}

/** Armazenamento do retrato da sessão, separado do estado de revisão. */
export interface SessaoStore {
  readonly file: string;
  read(): Promise<SessaoPainelDocumento | null>;
  save(input: unknown): Promise<SessaoPainelDocumento>;
}

/**
 * Cria a porta única de leitura e gravação do retrato da sessão. Arquivo
 * corrompido vale como ausência: um rascunho perdido nunca pode travar o painel.
 *
 * @param dir pasta de dados do plugin
 * @returns armazenamento da sessão
 */
export function createSessaoStore(dir: string): SessaoStore {
  const file = path.join(dir, SESSAO_FILE);
  const lock = file + '.lock';
  return {
    file,
    async read() {
      const result = await readJsonFile(file);
      if (result.kind !== 'ok') return null;
      return normalizarDocumentoSessao(result.value);
    },
    async save(input) {
      const doc = normalizarDocumentoSessao(input);
      return withLock(lock, async () => {
        await writeAtomic(file, JSON.stringify(doc, null, 2) + '\n', { mode: 0o600 });
        return doc;
      });
    },
  };
}
