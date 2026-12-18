import type { IncomingMessage, ServerResponse } from 'node:http';
import type { createSettings, SettingsUpdate } from './settings.ts';
import { SettingsValidationError } from './settings.ts';
import {
  BodyTooLargeError,
  MAX_BODY_BYTES,
  methodNotAllowed,
  readJson,
  send,
} from './http-io.ts';

function hasOwn(body: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, key);
}

/**
 * Atende GET e POST de /settings. O POST entrega o lote ao settings.update, que
 * valida todos os campos presentes antes de gravar qualquer um, para um ajuste
 * invalido nao deixar o arquivo pela metade.
 *
 * @param req requisicao HTTP
 * @param res resposta HTTP
 * @param settings preferencias do plugin
 */
export async function handleSettingsRoute(
  req: IncomingMessage,
  res: ServerResponse,
  settings: ReturnType<typeof createSettings>,
): Promise<void> {
  if (req.method === 'GET') {
    settings.refreshSync();
    return send(res, 200, { settings: settings.snapshot() });
  }
  if (req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');

  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return send(res, 413, {
        error: { code: 'body-too-large', message: 'corpo acima de ' + MAX_BODY_BYTES + ' bytes' },
      }, { Connection: 'close' });
    }
    return send(res, 400, { error: { code: 'bad-body', message: error instanceof Error ? error.message : 'corpo invalido' } });
  }

  const patch: SettingsUpdate = {};
  if (hasOwn(body, 'submitFromChats')) patch.submitFromChats = body.submitFromChats as boolean;
  if (hasOwn(body, 'dailyLimit')) patch.dailyLimit = body.dailyLimit as number;
  if (hasOwn(body, 'sourcesEnabled')) patch.sourcesEnabled = body.sourcesEnabled as boolean;
  if (hasOwn(body, 'allowSourceRequests')) patch.allowSourceRequests = body.allowSourceRequests as boolean;
  if (hasOwn(body, 'allowedDomains')) patch.allowedDomains = body.allowedDomains as string[];
  if (hasOwn(body, 'workspaceRoots')) patch.workspaceRoots = body.workspaceRoots as string[];
  if (hasOwn(body, 'examName')) patch.examName = body.examName as string;
  if (hasOwn(body, 'examDate')) patch.examDate = body.examDate as string;
  if (Object.keys(patch).length === 0) {
    return send(res, 400, {
      error: { code: 'bad-body', message: 'falta submitFromChats, dailyLimit, workspaceRoots, examName, examDate ou um ajuste de fontes' },
    });
  }
  try {
    const saved = await settings.update(patch);
    return send(res, 200, { ok: true, settings: saved });
  } catch (error) {
    if (error instanceof SettingsValidationError) {
      return send(res, 400, { error: { code: 'bad-body', message: error.message } });
    }
    throw error;
  }
}
