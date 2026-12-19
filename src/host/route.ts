import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { RequestGuard } from './dsh-types.ts';
import type { Store } from './store.ts';
import type { createSettings } from './settings.ts';
import { mergeStates } from '../shared/merge.ts';
import { isAllowedHost } from '../shared/sources.ts';
import { readBlocked, clearBlocked, BLOCKED_NAME } from './sources-log.ts';
import { VENDOR_PREFIX, vendorKatexFile } from './assets.ts';
import { findImage, MAX_IMAGE_BYTES, saveImage } from './images.ts';
import {
  BodyTooLargeError,
  MAX_BODY_BYTES,
  methodNotAllowed,
  readJson,
  send,
  sendFile,
} from './http-io.ts';
import { fileToken } from './fs-util.ts';
import { isTrustedLocalRequest } from './http-trust.ts';
import { handleSettingsRoute } from './settings-route.ts';
import {
  decodificarPngDoQuadro,
  ErroOcr,
  reconhecerTextoDoQuadro,
  type ExecutorOcr,
} from './ocr-quadro.ts';
import type { SimuladoCustomStore } from './simulado-custom-store.ts';
import { MAX_SESSAO_BYTES, type SessaoStore } from './sessao-store.ts';

/** Prefixo da rota que o painel usa para ler e gravar o progresso. */
export const PREFIX = '/dsh-flashcards';

/** Base64 cresce 4/3 sobre o binario; a folga cobre o envelope JSON. */
const MAX_IMAGE_BODY = Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 64 * 1024;

/** Base64 cresce 4/3 sobre o binario; a folga cobre o envelope JSON da sessao. */
const MAX_SESSION_BODY = Math.ceil((MAX_SESSAO_BYTES * 4) / 3) + 64 * 1024;

/** Dependencias da rota do painel. */
export interface CreateHandlerDeps {
  readonly store: Store;
  readonly settings: ReturnType<typeof createSettings>;
  readonly guard?: RequestGuard | null;
  readonly onStateSaved?: ((state: unknown) => unknown) | null;
  readonly imagesDir?: string | null;
  readonly vendorDir?: string | null;
  readonly dataDir?: string | null;
  readonly simuladoStore?: SimuladoCustomStore | null;
  readonly boardOcrExecutor?: ExecutorOcr | null;
  readonly sessaoStore?: SessaoStore | null;
}

function parseRequestUrl(req: IncomingMessage): URL | null {
  try {
    return new URL(req.url ?? '/', 'http://localhost');
  } catch (error) {
    return null;
  }
}

/**
 * Uma rota estreita, so de leitura e escrita do estado e do modo. O cliente
 * manda o objeto inteiro, nunca um caminho de arquivo. A gravacao passa pela
 * fusao da loja: o que outro aparelho ou o chat gravou nao e sobrescrito.
 *
 * @param deps loja, preferencias, guarda de conexao e diretorios do plugin
 * @returns tratador HTTP da rota prefixada
 */
export function createHandler({
  store,
  settings,
  guard = null,
  onStateSaved = null,
  imagesDir = null,
  vendorDir = null,
  dataDir = null,
  simuladoStore = null,
  boardOcrExecutor = null,
  sessaoStore = null,
}: CreateHandlerDeps): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async function handler(req, res) {
    const url = parseRequestUrl(req);
    if (!url) {
      return send(res, 400, { error: { code: 'bad-request', message: 'url invalida' } });
    }
    if (url.pathname !== PREFIX && !url.pathname.startsWith(PREFIX + '/')) {
      return send(res, 404, { error: { code: 'not-found', message: 'rota desconhecida' } });
    }

    try {
      const rejection = guard ? await guard(req) : (isTrustedLocalRequest(req) ? undefined : 403);
      if (rejection === 401) {
        return send(res, 401, { error: { code: 'unauthorized', message: 'sessao do DSH ausente' } });
      }
      if (rejection === 403) {
        return send(res, 403, { error: { code: 'forbidden', message: 'origem nao confiavel' } });
      }

      const route = url.pathname.slice(PREFIX.length) || '/';

      if (route === '/pulse') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        const [state, settingsToken, simulado, blocked] = await Promise.all([
          fileToken(store.file),
          fileToken(settings.file),
          simuladoStore ? fileToken(simuladoStore.file) : Promise.resolve(null),
          dataDir ? fileToken(path.join(dataDir, BLOCKED_NAME)) : Promise.resolve(null),
        ]);
        const sources = blocked === null || settingsToken === null
          ? null
          : blocked + '|' + settingsToken;
        return send(res, 200, { ok: true, tokens: { state, settings: settingsToken, simulado, sources } });
      }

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
        let body: Record<string, unknown>;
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
          const imagem = await saveImage(imagesDir, body.data);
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

      if (route === '/board-ocr') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
        let body: Record<string, unknown>;
        try {
          body = await readJson(req, MAX_IMAGE_BODY);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: 'body-too-large', message: 'a imagem do quadro passa do limite de envio' },
            }, { Connection: 'close' });
          }
          return send(res, 400, {
            error: { code: 'bad-body', message: error instanceof Error ? error.message : 'corpo invalido' },
          });
        }
        let png: Buffer;
        try {
          png = decodificarPngDoQuadro(body.data);
        } catch (error) {
          if (error instanceof ErroOcr && error.codigo === 'grande') {
            return send(res, 413, {
              error: { code: 'body-too-large', message: 'a imagem do quadro passa do limite de envio' },
            }, { Connection: 'close' });
          }
          return send(res, 400, {
            error: { code: 'bad-image', message: 'imagem do quadro invalida' },
          });
        }
        try {
          const texto = boardOcrExecutor
            ? await reconhecerTextoDoQuadro(png, boardOcrExecutor)
            : await reconhecerTextoDoQuadro(png);
          return send(res, 200, { ok: true, texto });
        } catch (error) {
          if (error instanceof ErroOcr && error.codigo === 'indisponivel') {
            return send(res, 503, { error: { code: 'ocr-unavailable', message: 'motor de leitura indisponivel' } });
          }
          if (error instanceof ErroOcr && error.codigo === 'timeout') {
            return send(res, 504, { error: { code: 'ocr-timeout', message: 'a leitura demorou demais' } });
          }
          return send(res, 500, { error: { code: 'ocr-failed', message: 'falha ao ler a escrita' } });
        }
      }

      if (route === '/session') {
        if (!sessaoStore) {
          return send(res, 500, { error: { code: 'internal', message: 'sessao indisponivel' } });
        }
        if (req.method === 'GET') {
          return send(res, 200, { ok: true, sessao: await sessaoStore.read() });
        }
        if (req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');
        let body: Record<string, unknown>;
        try {
          body = await readJson(req, MAX_SESSION_BODY);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: 'body-too-large', message: 'o retrato da sessao passa do limite de envio' },
            }, { Connection: 'close' });
          }
          return send(res, 400, {
            error: { code: 'bad-body', message: error instanceof Error ? error.message : 'corpo invalido' },
          });
        }
        if (!Object.prototype.hasOwnProperty.call(body, 'sessao')) {
          return send(res, 400, { error: { code: 'bad-body', message: 'falta o retrato da sessao' } });
        }
        const sessao = await sessaoStore.save(body.sessao);
        return send(res, 200, { ok: true, sessao });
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

      if (route === '/simulado-custom') {
        if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
        if (!simuladoStore) {
          return send(res, 500, { error: { code: 'internal', message: 'simulado indisponivel' } });
        }
        return send(res, 200, { simulado: await simuladoStore.read() });
      }

      if (route === '/simulado-custom/clear') {
        if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
        if (!simuladoStore) {
          return send(res, 500, { error: { code: 'internal', message: 'simulado indisponivel' } });
        }
        await simuladoStore.clear();
        return send(res, 200, { ok: true, simulado: null });
      }

      if (route === '/state') {
        if (req.method === 'GET') {
          const state = await store.read();
          return send(res, 200, { state });
        }
        if (req.method === 'POST') {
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
          if (!body.state || typeof body.state !== 'object' || Array.isArray(body.state)) {
            return send(res, 400, { error: { code: 'bad-body', message: 'falta o objeto state' } });
          }
          const state = body.state;
          const saved = await store.mutate((disk) => mergeStates(disk, state));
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
        await handleSettingsRoute(req, res, settings);
        return;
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
