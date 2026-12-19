import { SESSAO_STORAGE_KEY } from '../constants.ts';
import { config } from '../../shared/config.ts';
import {
  documentoVazioSessao,
  normalizeSessaoPainel,
  type LimitesSessao,
  type NomeSecaoSessao,
  type SecaoCustomSessao,
  type SecaoMiniSessao,
  type SecaoQuadroSessao,
  type SessaoPainelDocumento,
} from '../../shared/sessao-painel.ts';

/** Cortes da sessão vindos da configuração, para quem funde retratos. */
export function limitesSessaoPainel(): LimitesSessao {
  return {
    maxTracos: config.sessao.maxTracos,
    maxPontosPorTraco: config.sessao.maxPontosPorTraco,
    maxPontosTotal: config.sessao.maxPontosTotal,
    maxTextoReconhecido: config.boardOcr.maxTextLength,
  };
}

/**
 * Lê o retrato da sessão guardado neste navegador, se houver.
 *
 * @returns documento válido, ou nulo quando não há cópia legível
 */
export function lerSessaoLocal(): SessaoPainelDocumento | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(SESSAO_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return normalizeSessaoPainel(parsed, limitesSessaoPainel());
  } catch {
    return null;
  }
}

/**
 * Grava o documento inteiro da sessão neste navegador.
 *
 * @param doc documento já normalizado
 * @returns se a gravação aconteceu
 */
export function gravarSessaoLocal(doc: SessaoPainelDocumento): boolean {
  try {
    if (typeof window === 'undefined') return false;
    window.localStorage.setItem(SESSAO_STORAGE_KEY, JSON.stringify(doc));
    return true;
  } catch {
    return false;
  }
}

/**
 * Troca uma seção do retrato local e devolve o documento resultante.
 * A escrita é síncrona, então fechar a página no meio guarda o último estado.
 *
 * @param nome seção a substituir
 * @param secao seção nova, já com o carimbo da gravação
 * @returns documento local atualizado
 */
export function gravarSecaoLocal<K extends NomeSecaoSessao>(
  nome: K,
  secao: SessaoPainelDocumento[K],
): SessaoPainelDocumento {
  const atual = lerSessaoLocal() ?? documentoVazioSessao();
  const novo: SessaoPainelDocumento = {
    versao: 1,
    mini: nome === 'mini' ? (secao as SecaoMiniSessao | null) : atual.mini,
    custom: nome === 'custom' ? (secao as SecaoCustomSessao | null) : atual.custom,
    quadro: nome === 'quadro' ? (secao as SecaoQuadroSessao | null) : atual.quadro,
  };
  gravarSessaoLocal(novo);
  return novo;
}
