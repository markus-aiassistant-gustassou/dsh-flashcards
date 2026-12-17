import type { Agent, PluginContext } from './dsh-types.ts';
import type { Store } from './store.ts';
import type { createSettings } from './settings.ts';
import { matchesWorkspace } from './workspace.ts';
import { CONSULTA, PROMPT, sourcesPrompt } from './prompt.ts';
import { makeTools } from './tools.ts';
import { makeReadTool } from './read-tool.ts';
import { makeSourceTool } from './source-tool.ts';
import { makeSourcesGuard, makeSourceRequestGate } from './sources-guard.ts';

/** Dependencias do ciclo de vida dos agentes. */
export interface AgentLifecycleDeps {
  readonly ctx: PluginContext;
  readonly store: Store;
  readonly settings: ReturnType<typeof createSettings>;
  readonly dir: string;
  readonly refreshThemeCache: () => Promise<void>;
  readonly themeLines: () => string;
}

/**
 * Monta as ferramentas e prompts uma vez e prende as duas coisas a cada
 * conversa que roda dentro das pastas configuradas, acompanhando as conversas
 * que ja existem e as que nascem depois. Tambem solta as inscricoes quando o
 * agente e descartado ou o plugin e desligado.
 *
 * @param deps contexto do plugin, loja, preferencias e retrato dos temas
 */
export function mountAgentLifecycle(
  {
    ctx,
    store,
    settings,
    dir,
    refreshThemeCache,
    themeLines,
  }: AgentLifecycleDeps,
): void {
  const tools = makeTools({ store, settings, refresh: refreshThemeCache });
  const readTool = makeReadTool({ store, settings });
  const sourceTool = makeSourceTool({ settings });
  const sourcesGuard = makeSourcesGuard({ settings, dir });
  const sourceRequestGate = makeSourceRequestGate({ settings });
  const attached = new Set<string>();

  function attach(agent: Agent): void {
    if (!agent || typeof agent.id !== 'string' || attached.has(agent.id)) return;
    const cwd = agent.session && agent.session.header ? agent.session.header.cwd : undefined;
    if (!matchesWorkspace(cwd, settings.workspaceRoots)) return;
    attached.add(agent.id);

    const detach = agent.ctx.effect(() => {
      const offPrompt = agent.ctx.systemPrompt.section({
        name: 'flashcards:dificuldades',
        order: 4000,
        text: () => {
          settings.refreshSync();
          return settings.submitFromChats ? PROMPT + themeLines() : '';
        },
      });
      // A politica de fontes nao depende do envio de cartoes: sao coisas
      // diferentes, e desligar uma nao pode afrouxar a outra.
      const offSourcesPrompt = agent.ctx.systemPrompt.section({
        name: 'flashcards:fontes',
        order: 4001,
        text: () => {
          settings.refreshSync();
          return sourcesPrompt(settings);
        },
      });
      const offTools = tools.map((tool) => agent.ctx.tools.register(tool, {
        when: () => {
          settings.refreshSync();
          return settings.submitFromChats;
        },
      }));
      const offConsultaPrompt = agent.ctx.systemPrompt.section({
        name: 'flashcards:consulta',
        order: 4002,
        text: () => CONSULTA,
      });
      const offReadTool = agent.ctx.tools.register(readTool, { when: () => true });
      const offSourceTool = agent.ctx.tools.register(sourceTool, {
        when: () => {
          settings.refreshSync();
          return settings.sourcesEnabled && settings.allowSourceRequests;
        },
      });
      const offGuard = agent.ctx.tools.guard(sourcesGuard);
      const offAsk = agent.ctx.on('tools/pre-execute', sourceRequestGate);
      return () => {
        offAsk();
        offGuard();
        offSourceTool();
        offReadTool();
        offConsultaPrompt();
        for (const off of offTools) off();
        offSourcesPrompt();
        offPrompt();
      };
    });

    void refreshThemeCache();

    // Quando o plugin e desligado, as inscricoes feitas no contexto do agente
    // tambem precisam sair, mesmo que a conversa continue aberta.
    ctx.effect(() => () => detach());
  }

  ctx.on('agent/created', ({ agent }) => {
    attach(agent);
  });
  ctx.on('agent/disposed', ({ agent }) => {
    attached.delete(agent.id);
  });
  for (const agent of ctx.agents.list()) attach(agent);
}
