import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { apply } from '../../src/host/index.ts';
import type { Agent, Cleanup, PluginContext, WebRoute } from '../../src/host/dsh-types.ts';

export interface ToolResult {
  ok: boolean;
  cardId: string;
  total: number;
  mensagem: string;
  tema: string;
  nivel: number;
  acertos: number;
  erros: number;
  tipo: string;
  encontrado: boolean;
  texto: string;
  domain: string;
  simuladoId: string;
  titulo: string;
}

export interface ToolCall {
  name: string;
  arguments?: Record<string, unknown>;
}

export interface MockProperty {
  type: string;
  description: string;
}

export interface MockParameters {
  type: string;
  properties: { dica: MockProperty; tag: MockProperty; [key: string]: MockProperty };
  required: string[];
  additionalProperties: boolean;
}

export interface MockToolDefinition {
  name: string;
  description: string;
  parameters: MockParameters;
  output: { schema: Record<string, unknown>; render(args: unknown, value: unknown): unknown[] };
  execute(args: Record<string, unknown>): Promise<ToolResult>;
}

export interface MockToolOptions {
  when(): boolean;
}

export interface MockToolEntry {
  definition: MockToolDefinition;
  options: MockToolOptions;
}

export type MockGuard = (exec: ToolCall) => string | undefined;

export interface MockSection {
  name?: string;
  order?: number;
  text(): string;
}

export type MockRoute = WebRoute;

export interface GateResult {
  kind: string;
  reason: string;
  displayReason: { pt: string; en: string };
}

export type GateListener = (
  exec: ToolCall,
  next: () => Promise<{ kind: string }>,
) => Promise<GateResult>;

export interface ListenerEntry {
  name: string;
  listener: GateListener;
}

export interface MockAgentContext {
  effect(fn: () => unknown): unknown;
  systemPrompt: { section(definition: MockSection): () => void };
  tools: {
    register(definition: MockToolDefinition, options: MockToolOptions): () => void;
    guard(definition: MockGuard): () => void;
  };
  on(name: string, listener: GateListener): () => void;
}

export interface MockAgent {
  id: string;
  session: { header: { cwd: string } };
  ctx: MockAgentContext;
}

export interface AgentRig {
  agent: MockAgent;
  sections: MockSection[];
  tools: MockToolEntry[];
  guards: MockGuard[];
  listeners: ListenerEntry[];
}

export interface MockCtx extends PluginContext {
  routes: WebRoute[];
  events: Map<string, unknown[]>;
}

export function makeAgent(id: string, cwd: string): AgentRig {
  const sections: MockSection[] = [];
  const tools: MockToolEntry[] = [];
  const guards: MockGuard[] = [];
  const listeners: ListenerEntry[] = [];
  const agent: MockAgent = {
    id,
    session: { header: { cwd } },
    ctx: {
      effect(fn: () => unknown) {
        const cleanup = fn();
        return typeof cleanup === 'function' ? cleanup : () => {};
      },
      systemPrompt: {
        section(definition: MockSection) {
          sections.push(definition);
          return () => {};
        },
      },
      tools: {
        register(definition: MockToolDefinition, options: MockToolOptions) {
          tools.push({ definition, options });
          return () => {};
        },
        guard(definition: MockGuard) {
          guards.push(definition);
          return () => {};
        },
      },
      on(name: string, listener: GateListener) {
        listeners.push({ name, listener });
        return () => {};
      },
    },
  };
  return { agent, sections, tools, guards, listeners };
}

export function makeCtx(agents: AgentRig[]): MockCtx {
  const routes: WebRoute[] = [];
  const events = new Map<string, unknown[]>();
  return {
    routes,
    events,
    effect(fn) {
      const cleanup = fn();
      return typeof cleanup === 'function' ? cleanup : () => {};
    },
    on(name, listener) {
      const list = events.get(name) ?? [];
      list.push(listener);
      events.set(name, list);
      return () => {};
    },
    webServer: {
      register(route) {
        routes.push(route);
        return () => {};
      },
    },
    agents: { list: () => agents.map((entry) => entry.agent as unknown as Agent) },
  };
}

export function makeReq(method: string, url: string, body: unknown): IncomingMessage {
  const request = Object.assign(
    Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]),
    { method, url, headers: { host: 'localhost:3079' } },
  );
  return request as unknown as IncomingMessage;
}

export function makeRes() {
  const chunks: Buffer[] = [];
  const headers: Record<string, string> = {};
  let body = '';
  const res = {
    statusCode: 0,
    headers,
    setHeader(key: string, value: string) {
      headers[key.toLowerCase()] = value;
    },
    end(chunk?: string | Buffer) {
      if (chunk !== undefined) chunks.push(Buffer.from(chunk));
      body = Buffer.concat(chunks).toString('utf8');
    },
    get body() {
      return body;
    },
    get json() {
      return JSON.parse(body);
    },
  };
  return res as unknown as typeof res & ServerResponse;
}

export function toolNamed(tools: MockToolEntry[], name: string): MockToolEntry | undefined {
  return tools.find((entry) => entry.definition.name === name);
}

export function guardBlock(guard: MockGuard, exec: ToolCall): string {
  const result = guard(exec);
  assert.ok(result, 'a trava deveria bloquear');
  return result;
}

export async function withHarness(
  fn: (dentro: AgentRig, ctx: MockCtx, dir: string) => Promise<void>,
): Promise<void> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-host-'));
  process.env.DSH_FLASHCARDS_DIR = dir;
  try {
    await fs.writeFile(
      path.join(dir, 'settings.json'),
      JSON.stringify({ allowedDomains: ['exemplo.com.br'] }),
      'utf8',
    );
    const dentro = makeAgent('sessao-estudo', '/estudos');
    const ctx = makeCtx([dentro]);
    apply(ctx, { workspaceRoots: ['/estudos'] });
    return await fn(dentro, ctx, dir);
  } finally {
    delete process.env.DSH_FLASHCARDS_DIR;
    // O guard grava a tentativa barrada sem esperar. Sem esta folga, a
    // gravação pode recriar o arquivo no meio da limpeza e o rmdir falha.
    await new Promise<void>((resolve) => setTimeout(resolve, 150));
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}
