import type { ToolPreExecuteGate, ToolReadGuard } from './dsh-types.ts';
import type { createSettings } from './settings.ts';
import { isAllowedUrl, normalizeDomain } from '../shared/sources.ts';
import { asObject } from '../shared/state-types.ts';
import { recordBlocked } from './sources-log.ts';
import { blockedMessage } from './prompt.ts';

/**
 * Ferramentas cuja leitura passa pela lista de fontes. A escolha e explicita:
 * uma ferramenta nova que baixe pagina precisa ser acrescentada aqui.
 */
const GUARDED_TOOLS = new Set(['web_fetch', 'modlens_read_image']);

/**
 * A URL que a chamada tentaria abrir, ou vazio quando a ferramenta nao e de
 * leitura (ou e leitura de arquivo local, no caso da imagem).
 *
 * @param exec chamada que o DSH esta prestes a executar
 * @returns URL a conferir ou texto vazio
 */
function guardedUrlOf(exec: unknown): string {
  const record = asObject(exec);
  if (!record) return '';
  const name = typeof record.name === 'string' ? record.name : '';
  if (!GUARDED_TOOLS.has(name)) return '';
  const args = asObject(record.arguments);
  if (!args) return '';
  if (name === 'web_fetch') return typeof args.url === 'string' ? args.url : '';
  const value = typeof args.path === 'string' ? args.path : '';
  return /^https?:\/\//i.test(value) ? value : '';
}

/**
 * Registra a tentativa barrada sem esperar o disco. O log serve so para
 * descobrir uma fonte nova; falha de gravacao nao pode trocar a recusa por
 * erro nem atrasar a resposta ao agente.
 *
 * @param dir pasta de dados do plugin
 * @param host host normalizado que foi barrado
 * @param url URL reduzida da tentativa
 */
function rememberBlockedAttempt(dir: string, host: string, url: string): void {
  void recordBlocked(dir, { host, url }).catch(() => {});
}

/**
 * A trava em si. Roda antes de qualquer ferramenta e so age nas ferramentas de
 * leitura. Desligada no painel, deixa passar.
 *
 * @param deps preferencias e pasta de dados
 * @returns guarda que devolve a mensagem de bloqueio ou indefinido
 */
export function makeSourcesGuard(
  { settings, dir }: { settings: ReturnType<typeof createSettings>; dir: string },
): ToolReadGuard {
  return function guard(exec: unknown): string | undefined {
    const url = guardedUrlOf(exec);
    if (url === '') return undefined;
    settings.refreshSync();
    if (!settings.sourcesEnabled) return undefined;
    if (isAllowedUrl(url, settings.allowedDomains)) return undefined;
    let host = '';
    try {
      host = new URL(url).hostname;
    } catch (error) {
      // URL sem host: a recusa ja acontece pela regra, o log so nao ganha linha
    }
    if (host !== '') rememberBlockedAttempt(dir, host, url);
    return blockedMessage(settings);
  };
}

/**
 * O pedido de liberacao passa por aprovacao do estudante. Um dominio invalido
 * e recusado antes, e um dominio que ja esta na lista segue direto.
 *
 * @param deps preferencias do plugin
 * @returns portao do evento tools/pre-execute
 */
export function makeSourceRequestGate(
  { settings }: { settings: ReturnType<typeof createSettings> },
): ToolPreExecuteGate {
  return async function ask(exec, next) {
    const record = asObject(exec);
    if (!record || record.name !== 'liberar_fonte') return next();
    settings.refreshSync();
    const args = asObject(record.arguments) ?? {};
    const parsed = normalizeDomain(args.dominio);
    if (!parsed.ok) return { kind: 'deny', reason: 'Domínio inválido: ' + parsed.motivo + '.' };
    if (settings.allowedDomains.includes(parsed.domain)) return next();
    const motivo = typeof args.motivo === 'string' ? args.motivo.trim() : '';
    const motivoTexto = motivo === '' ? 'sem motivo informado' : motivo;
    return {
      kind: 'ask',
      reason: 'liberar ' + parsed.domain + ' nas fontes de consulta: ' + motivoTexto,
      displayReason: {
        en: 'Allow "' + parsed.domain + '" in the study sources? ' + motivoTexto,
        pt: 'Liberar "' + parsed.domain + '" nas fontes de consulta? ' + motivoTexto,
      },
    };
  };
}
