import type { AgentToolDefinition } from './dsh-types.ts';
import type { createSettings } from './settings.ts';
import { normalizeDomain } from '../shared/sources.ts';
import { asObject } from '../shared/state-types.ts';
import { outputText } from './tool-helpers.ts';

/**
 * Ferramenta que pede ao estudante para liberar um dominio novo. O pedido de
 * aprovacao em si mora em makeSourceRequestGate; aqui so a gravacao acontece,
 * depois do "permitir".
 *
 * @param deps preferencias do plugin
 * @returns definicao da ferramenta liberar_fonte
 */
export function makeSourceTool(
  { settings }: { settings: ReturnType<typeof createSettings> },
): AgentToolDefinition {
  return {
    name: 'liberar_fonte',
    description: 'Pede autorização ao estudante e, se ele permitir, acrescenta um domínio à lista de fontes de consulta da pasta de estudos. Use quando uma leitura legítima for bloqueada pela lista, com o domínio e o motivo. Não use para domínio que já está liberado nem para abrir a lista inteira.',
    parameters: {
      type: 'object',
      properties: {
        dominio: {
          type: 'string',
          description: 'Domínio ou URL a liberar, por exemplo brasilescola.uol.com.br. Não use caminho, asterisco nem sufixo genérico.',
        },
        motivo: {
          type: 'string',
          description: 'Por que esta fonte é necessária, em uma frase curta. Aparece no pedido de autorização.',
        },
      },
      required: ['dominio', 'motivo'],
      additionalProperties: false,
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          ok: { type: 'boolean' },
          domain: { type: 'string' },
          total: { type: 'number' },
          mensagem: { type: 'string' },
        },
        required: ['ok', 'domain', 'total', 'mensagem'],
        additionalProperties: false,
      },
      render(_args: unknown, value: unknown) {
        const mensagem = outputText(value, 'mensagem', 'Fonte de consulta liberada.');
        return [{ type: 'text', text: mensagem }];
      },
    },
    async execute(args: unknown) {
      settings.refreshSync();
      if (!settings.sourcesEnabled) {
        throw new Error('a trava de fontes está desligada no painel do dsh-flashcards');
      }
      if (!settings.allowSourceRequests) {
        throw new Error('o pedido de liberação pelo chat está desligado no painel do dsh-flashcards');
      }
      const parsed = normalizeDomain(asObject(args)?.dominio);
      if (!parsed.ok) throw new Error('Domínio inválido: ' + parsed.motivo + '.');
      if (settings.allowedDomains.includes(parsed.domain)) {
        return {
          ok: true,
          domain: parsed.domain,
          total: settings.allowedDomains.length,
          mensagem: 'O domínio ' + parsed.domain + ' já está liberado.',
        };
      }
      const saved = await settings.setAllowedDomains([...settings.allowedDomains, parsed.domain]);
      return {
        ok: true,
        domain: parsed.domain,
        total: saved.allowedDomains.length,
        mensagem: 'Domínio ' + parsed.domain + ' liberado. A lista tem '
          + saved.allowedDomains.length + ' fontes de consulta.',
      };
    },
  };
}
