import { promises as fs } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { config } from '../shared/config.ts';

/** O estado e pequeno. Um corpo maior que isto e engano ou abuso. */
export const MAX_BODY_BYTES = config.http.maxBodyBytes;

/** Erro de corpo acima do limite, distinguido pelo tratador da rota. */
export class BodyTooLargeError extends Error {}

/** Envia uma resposta JSON com o cabecalho padrao da rota. */
export function send(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders: Record<string, string> = {},
): void {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  res.end(body);
}

/** Responde 405 com o cabecalho Allow da rota. */
export function methodNotAllowed(res: ServerResponse, allow: string): void {
  res.setHeader('Allow', allow);
  send(res, 405, { error: { code: 'method-not-allowed', message: 'use ' + allow } });
}

/**
 * Le um objeto JSON do corpo da requisicao, recusando corpo grande demais.
 * O conteudo e externo: o retorno so vale depois que o chamador validar os
 * campos que usa.
 *
 * @param req requisicao HTTP
 * @param max limite em bytes
 * @returns objeto JSON do corpo
 */
export function readJson(
  req: IncomingMessage,
  max: number = MAX_BODY_BYTES,
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      size += chunk.length;
      if (size > max) {
        settled = true;
        // Descarta o resto sem guardar. O socket fecha depois da resposta.
        req.resume();
        reject(new BodyTooLargeError('corpo acima de ' + max + ' bytes'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text.length === 0) return resolve({});
      try {
        const value: unknown = JSON.parse(text);
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          return reject(new Error('o corpo precisa ser um objeto JSON'));
        }
        return resolve(value as Record<string, unknown>);
      } catch (error) {
        return reject(new Error('o corpo nao e um JSON valido', { cause: error }));
      }
    });
    req.on('error', (error: Error) => {
      if (settled) return;
      settled = true;
      reject(error);
    });
  });
}

/**
 * Serve um arquivo do plugin com cache imutavel. O caminho ja foi resolvido
 * por uma lista fechada antes de chegar aqui.
 */
export async function sendFile(
  req: IncomingMessage,
  res: ServerResponse,
  file: string,
  type: string,
): Promise<void> {
  let dados: Buffer;
  try {
    dados = await fs.readFile(file);
  } catch (error) {
    // Arquivo da lista fechada que sumiu do disco responde como nao encontrado.
    send(res, 404, { error: { code: 'not-found', message: 'arquivo nao encontrado' } });
    return;
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Length', String(dados.length));
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(dados);
}
