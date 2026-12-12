import { promises as fs } from 'node:fs';
import { mergeStates } from './merge.js';
import { DAILY_LIMIT_MAX } from './logic.js';
import { isValidDailyLimit, isValidExamDate } from './settings.js';
import { isAllowedHost, parseAllowedDomains } from './sources.js';
import { readBlocked, clearBlocked } from './sources-log.js';
import { checkWorkspaceRoots, parseWorkspaceRoots } from './workspace.js';
import { VENDOR_PREFIX, vendorKatexFile } from './assets.js';
import { findImage, MAX_IMAGE_BYTES, saveImage } from './images.js';

/** Prefixo da rota que o painel usa para ler e gravar o progresso. */
export const PREFIX = '/dsh-flashcards';

/** O estado e pequeno. Um corpo maior que isto e engano ou abuso. */
const MAX_BODY_BYTES = 512 * 1024;

/** Base64 cresce 4/3 sobre o binario; a folga cobre o envelope JSON. */
const MAX_IMAGE_BODY = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 64 * 1024;

class BodyTooLargeError extends Error {}

/**
 * Uma rota estreita, so de leitura e escrita do estado e do modo. O cliente
 * manda o objeto inteiro, nunca um caminho de arquivo. A gravacao passa pela
 * fusao da loja: o que outro aparelho ou o chat gravou nao e sobrescrito.
 *
 * @param {{
 *   store: ReturnType<import('./store.js').createStore>,
 *   settings: ReturnType<import('./settings.js').createSettings>,
 *   guard?: ((req: import('node:http').IncomingMessage) => Promise<401 | 403 | undefined> | 401 | 403 | undefined) | null,
 *   onStateSaved?: ((state: object) => unknown) | null,
 *   imagesDir?: string | null,
 *   vendorDir?: string | null,
 *   dataDir?: string | null,
 * }} deps
 */
export function createHandler({
  store,
  settings,
  guard = null,
  onStateSaved = null,
  imagesDir = null,
  vendorDir = null,
  dataDir = null,
}) {
  return async function handler(req, res) {
    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch (error) {
      return send(res, 400, { error: { code: 'bad-request', message: 'url invalida' } });
    }
    if (url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + '/')) {
      return send(res, 404, { error: { code: 'not-found', message: 'rota desconhecida' } });
    }

    try {
      const rejection = guard ? await guard(req) : (trusted(req) ? undefined : 403);
      if (rejection === 401) {
        return send(res, 401, { error: { code: 'unauthorized', message: 'sessao do DSH ausente' } });
      }
      if (rejection === 403) {
        return send(res, 403, { error: { code: 'forbidden', message: 'origem nao confiavel' } });
      }

      const route = url.pathname.slice(PREFIX.length) || '/';

      if (route.startsWith(VENDOR_PREFIX)) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, 'GET, HEAD');
        const alvo = vendorDir ? vendorKatexFile(vendorDir, route.slice(VENDOR_PREFIX.length)) : null;
        if (!alvo || !alvo.type) {
          return send(res, 404, { error: { code: 'not-found', message: 'arquivo nao encontrado' } });
        }
        return sendFile(req, res, alvo.file, alvo.type);
      }

      if (route === '/image') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
        if (!imagesDir) {
          return send(res, 500, { error: { code: 'internal', message: 'pasta de imagens indisponivel' } });
        }
        let body;
        try {
          body = await readJson(req, MAX_IMAGE_BODY);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: 'body-too-large', message: 'a imagem passa do limite de envio' },
            }, { Connection: 'close' });
          }
          return send(res, 400, {
            error: { code: 'bad-body', message: error instanceof Error ? error.message : 'corpo invalido' },
          });
        }
        try {
          const imagem = await saveImage(imagesDir, body && body.data);
          return send(res, 200, { ok: true, image: imagem });
        } catch (error) {
          return send(res, 400, {
            error: { code: 'bad-image', message: error instanceof Error ? error.message : 'imagem invalida' },
          });
        }
      }

      if (route.startsWith('/image/')) {
        if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed(res, 'GET, HEAD');
        const alvo = imagesDir ? await findImage(imagesDir, route.slice('/image/'.length)) : null;
        if (!alvo || !alvo.type) {
          return send(res, 404, { error: { code: 'not-found', message: 'imagem nao encontrada' } });
        }
        return sendFile(req, res, alvo.file, alvo.type);
      }

      if (route === '/health') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        settings.refreshSync();
        const state = await store.read();
        return send(res, 200, {
          ok: true,
          savedAt: typeof state?.savedAt === 'string' ? state.savedAt : null,
          submitFromChats: settings.submitFromChats,
          timeZone: settings.timeZone,
        });
      }

      if (route === '/state') {
        if (req.method === 'GET') {
          const state = await store.read();
          return send(res, 200, { state });
        }
        if (req.method === 'POST') {
          let body;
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
          if (!body.state || typeof body.state !== 'object' || Array.isArray(body.state)) {
            return send(res, 400, { error: { code: 'bad-body', message: 'falta o objeto state' } });
          }
          const saved = await store.mutate((disk) => mergeStates(disk, body.state));
          // O retrato dos temas no prompt do agente nao pode derrubar a
          // gravacao do painel; por isso o erro aqui e engolido.
          if (typeof onStateSaved === 'function') {
            try {
              await onStateSaved(saved);
            } catch (error) {
              // segue a gravacao
            }
          }
          return send(res, 200, { ok: true, state: saved, savedAt: saved.savedAt });
        }
        return methodNotAllowed(res, 'GET, POST');
      }

      if (route === '/settings') {
        if (req.method === 'GET') {
          settings.refreshSync();
          return send(res, 200, { settings: settings.snapshot() });
        }
        if (req.method === 'POST') {
          let body;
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
          const temModo = Object.prototype.hasOwnProperty.call(body, 'submitFromChats');
          const temLimite = Object.prototype.hasOwnProperty.call(body, 'dailyLimit');
          const temFontes = Object.prototype.hasOwnProperty.call(body, 'sourcesEnabled');
          const temPedidos = Object.prototype.hasOwnProperty.call(body, 'allowSourceRequests');
          const temLista = Object.prototype.hasOwnProperty.call(body, 'allowedDomains');
          const temPastas = Object.prototype.hasOwnProperty.call(body, 'workspaceRoots');
          const temNome = Object.prototype.hasOwnProperty.call(body, 'examName');
          const temData = Object.prototype.hasOwnProperty.call(body, 'examDate');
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
          let lista = null;
          if (temLista) {
            const parsed = parseAllowedDomains(body.allowedDomains);
            if (!parsed.ok) {
              return send(res, 400, { error: { code: 'bad-body', message: parsed.motivo } });
            }
            lista = parsed.domains;
          }
          let nome = null;
          if (temNome) {
            if (typeof body.examName !== 'string') {
              return send(res, 400, { error: { code: 'bad-body', message: 'examName precisa ser texto' } });
            }
            nome = body.examName.trim();
            if (nome.length > 80) {
              return send(res, 400, { error: { code: 'bad-body', message: 'examName precisa ter até 80 caracteres' } });
            }
            if (/[\r\n]/.test(nome)) {
              return send(res, 400, { error: { code: 'bad-body', message: 'examName nao pode ter quebra de linha' } });
            }
          }
          let dataProva = null;
          if (temData) {
            if (typeof body.examDate !== 'string') {
              return send(res, 400, { error: { code: 'bad-body', message: 'examDate precisa ser texto' } });
            }
            dataProva = body.examDate.trim();
            if (!isValidExamDate(dataProva)) {
              return send(res, 400, {
                error: { code: 'bad-body', message: 'examDate precisa ser vazio ou uma data AAAA-MM-DD válida' },
              });
            }
          }
          let pastas = null;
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
        return methodNotAllowed(res, 'GET, POST');
      }

      if (route === '/sources') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        if (!dataDir) {
          return send(res, 500, { error: { code: 'internal', message: 'pasta de dados indisponivel' } });
        }
        // Um host que ja foi liberado sai da lista: o registro existe para
        // descobrir fonte nova, nao para cobrar uma decisao ja tomada.
        settings.refreshSync();
        const blocked = (await readBlocked(dataDir))
          .filter((item) => !isAllowedHost(item.host, settings.allowedDomains));
        return send(res, 200, { ok: true, blocked });
      }

      if (route === '/sources/clear') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
        if (!dataDir) {
          return send(res, 500, { error: { code: 'internal', message: 'pasta de dados indisponivel' } });
        }
        await clearBlocked(dataDir);
        return send(res, 200, { ok: true, blocked: [] });
      }

      return send(res, 404, { error: { code: 'not-found', message: 'rota desconhecida' } });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'falha ao ler ou gravar';
      return send(res, 500, { error: { code: 'internal', message } });
    }
  };
}

function methodNotAllowed(res, allow) {
  res.setHeader('Allow', allow);
  return send(res, 405, { error: { code: 'method-not-allowed', message: 'use ' + allow } });
}

function send(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  res.end(body);
}

function readJson(req, max = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let settled = false;
    req.on('data', (chunk) => {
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
        const value = JSON.parse(text);
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          return reject(new Error('o corpo precisa ser um objeto JSON'));
        }
        return resolve(value);
      } catch (error) {
        return reject(new Error('o corpo nao e um JSON valido'));
      }
    });
    req.on('error', (error) => {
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
async function sendFile(req, res, file, type) {
  let dados;
  try {
    dados = await fs.readFile(file);
  } catch (error) {
    return send(res, 404, { error: { code: 'not-found', message: 'arquivo nao encontrado' } });
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Length', String(dados.length));
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method === 'HEAD') {
    res.end();
    return undefined;
  }
  res.end(dados);
  return undefined;
}

/**
 * Reserva usada quando o servico de conexao do DSH nao esta disponivel.
 * Recusa chamadas de outra origem. O painel chama da mesma origem, entao
 * aceita sem Origin ou com o proprio Host.
 */
function trusted(req) {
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
