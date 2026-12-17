import type { IncomingMessage } from 'node:http';

/**
 * Reserva usada quando o servico de conexao do DSH nao esta disponivel.
 * Recusa chamadas de outra origem. O painel chama da mesma origem, entao
 * aceita sem Origin ou com o proprio Host.
 *
 * @param req requisicao HTTP
 * @returns verdadeiro quando a chamada parece local
 */
export function isTrustedLocalRequest(req: IncomingMessage): boolean {
  const site = req.headers['sec-fetch-site'];
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false;
  const host = req.headers.host;
  // Sem Host não há como provar que a chamada é local. A reserva só existe
  // quando o serviço de conexão do DSH não está disponível; na dúvida, recusa.
  if (typeof host !== 'string' || host.trim() === '') return false;
  const origin = req.headers.origin;
  if (typeof origin !== 'string' || origin === '') return true;
  try {
    return new URL(origin).host === host;
  } catch (error) {
    return false;
  }
}
