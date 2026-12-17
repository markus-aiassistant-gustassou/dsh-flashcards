import type { IncomingMessage, ServerResponse } from 'node:http';
import type { createSettings } from './settings.ts';
import { isValidDailyLimit, isValidExamDate } from './settings.ts';
import { DAILY_LIMIT_MAX } from '../shared/logic.ts';
import { parseAllowedDomains } from '../shared/sources.ts';
import { checkWorkspaceRoots, parseWorkspaceRoots } from './workspace.ts';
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
 * Atende GET e POST de /settings. O POST valida todos os campos presentes
 * antes de gravar qualquer um, para um ajuste invalido nao deixar o arquivo
 * pela metade.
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

  const temModo = hasOwn(body, 'submitFromChats');
  const temLimite = hasOwn(body, 'dailyLimit');
  const temFontes = hasOwn(body, 'sourcesEnabled');
  const temPedidos = hasOwn(body, 'allowSourceRequests');
  const temLista = hasOwn(body, 'allowedDomains');
  const temPastas = hasOwn(body, 'workspaceRoots');
  const temNome = hasOwn(body, 'examName');
  const temData = hasOwn(body, 'examDate');
  if (!temModo && !temLimite && !temFontes && !temPedidos && !temLista && !temPastas && !temNome && !temData) {
    return send(res, 400, {
      error: { code: 'bad-body', message: 'falta submitFromChats, dailyLimit, workspaceRoots, examName, examDate ou um ajuste de fontes' },
    });
  }
  if (temModo && typeof body.submitFromChats !== 'boolean') {
    return send(res, 400, {
      error: { code: 'bad-body', message: 'submitFromChats precisa ser verdadeiro ou falso' },
    });
  }
  if (temLimite && !isValidDailyLimit(body.dailyLimit)) {
    return send(res, 400, {
      error: { code: 'bad-body', message: 'dailyLimit precisa ser um inteiro de 1 a ' + DAILY_LIMIT_MAX },
    });
  }
  if (temFontes && typeof body.sourcesEnabled !== 'boolean') {
    return send(res, 400, {
      error: { code: 'bad-body', message: 'sourcesEnabled precisa ser verdadeiro ou falso' },
    });
  }
  if (temPedidos && typeof body.allowSourceRequests !== 'boolean') {
    return send(res, 400, {
      error: { code: 'bad-body', message: 'allowSourceRequests precisa ser verdadeiro ou falso' },
    });
  }
  let lista: string[] | null = null;
  if (temLista) {
    const parsed = parseAllowedDomains(body.allowedDomains);
    if (!parsed.ok) {
      return send(res, 400, { error: { code: 'bad-body', message: parsed.motivo } });
    }
    lista = parsed.domains;
  }
  let nome: string | null = null;
  if (temNome) {
    const valor = body.examName;
    if (typeof valor !== 'string') {
      return send(res, 400, { error: { code: 'bad-body', message: 'examName precisa ser texto' } });
    }
    nome = valor.trim();
    if (nome.length > 80) {
      return send(res, 400, { error: { code: 'bad-body', message: 'examName precisa ter até 80 caracteres' } });
    }
    if (/[\r\n]/.test(nome)) {
      return send(res, 400, { error: { code: 'bad-body', message: 'examName nao pode ter quebra de linha' } });
    }
  }
  let dataProva: string | null = null;
  if (temData) {
    const valor = body.examDate;
    if (typeof valor !== 'string') {
      return send(res, 400, { error: { code: 'bad-body', message: 'examDate precisa ser texto' } });
    }
    dataProva = valor.trim();
    if (!isValidExamDate(dataProva)) {
      return send(res, 400, {
        error: { code: 'bad-body', message: 'examDate precisa ser vazio ou uma data AAAA-MM-DD válida' },
      });
    }
  }
  let pastas: string[] | null = null;
  if (temPastas) {
    const parsed = parseWorkspaceRoots(body.workspaceRoots);
    if (!parsed.ok) {
      return send(res, 400, { error: { code: 'bad-body', message: parsed.motivo } });
    }
    const problema = checkWorkspaceRoots(parsed.roots);
    if (problema) {
      return send(res, 400, { error: { code: 'bad-body', message: problema } });
    }
    pastas = parsed.roots;
  }
  let saved = settings.snapshot();
  if (temModo) saved = await settings.setSubmitFromChats(body.submitFromChats);
  if (temLimite) saved = await settings.setDailyLimit(body.dailyLimit);
  if (temFontes) saved = await settings.setSourcesEnabled(body.sourcesEnabled);
  if (temPedidos) saved = await settings.setAllowSourceRequests(body.allowSourceRequests);
  if (temLista) saved = await settings.setAllowedDomains(lista);
  if (temPastas) saved = await settings.setWorkspaceRoots(pastas, { checkExists: false });
  if (temNome) saved = await settings.setExamName(nome);
  if (temData) saved = await settings.setExamDate(dataProva);
  return send(res, 200, { ok: true, settings: saved });
}
