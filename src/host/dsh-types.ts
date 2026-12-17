import type { IncomingMessage } from 'node:http';

/**
 * Tipos estruturais dos servicos do DSH usados pelo host.
 *
 * O plugin nao importa pacotes internos do DSH: descreve aqui apenas o que
 * consome, para o TypeScript estrito cobrar a forma dos objetos em tempo de
 * compilacao sem depender do modulo do hospedeiro.
 */

/** Limpeza devolvida pelos registros e efeitos do DSH. */
export type Cleanup = () => void;

/** Decisao devolvida pelo portao `tools/pre-execute`. */
export type ToolGateDecision =
  | { kind: 'allow' }
  | { kind: 'deny'; reason: string }
  | { kind: 'ask'; reason: string; displayReason: { en: string; pt: string } };

/** Portao executado antes de uma ferramenta do agente. */
export type ToolPreExecuteGate = (
  exec: unknown,
  next: () => Promise<ToolGateDecision> | ToolGateDecision,
) => Promise<ToolGateDecision> | ToolGateDecision;

/** Trava que roda antes das ferramentas de leitura. */
export type ToolReadGuard = (exec: unknown) => string | undefined;

/** Propriedade de um parametro de ferramenta exposto ao agente. */
export interface ToolParameterProperty {
  readonly type: string;
  readonly description?: string;
  readonly enum?: readonly string[];
  readonly minimum?: number;
  readonly maximum?: number;
  readonly minItems?: number;
  readonly maxItems?: number;
  readonly items?: ToolParameterProperty;
  readonly properties?: Readonly<Record<string, ToolParameterProperty>>;
  readonly required?: readonly string[];
  readonly additionalProperties?: boolean;
}

/** Esquema JSON dos parametros de uma ferramenta. */
export interface ToolParameters {
  readonly type: 'object';
  readonly properties: Readonly<Record<string, ToolParameterProperty>>;
  readonly required?: readonly string[];
  readonly additionalProperties: boolean;
}

/** Campo do esquema de saida de uma ferramenta. */
export interface ToolOutputProperty {
  readonly type: string;
}

/** Esquema JSON e renderizador da saida de uma ferramenta. */
export interface ToolOutput {
  readonly schema: {
    readonly type: 'object';
    readonly properties: Readonly<Record<string, ToolOutputProperty>>;
    readonly required: readonly string[];
    readonly additionalProperties: false;
  };
  render(args: unknown, value: unknown): { type: 'text'; text: string }[];
}

/** Definicao de ferramenta registrada no contexto do agente. */
export interface AgentToolDefinition {
  readonly name: string;
  readonly description: string;
  readonly parameters: ToolParameters;
  readonly output: ToolOutput;
  execute(args: unknown): Promise<Record<string, unknown>>;
}

/** Secao de prompt do sistema adicionada pelo plugin. */
export interface SystemPromptSection {
  readonly name: string;
  readonly order: number;
  text(): string;
}

/** Contexto de um agente individual no DSH. */
export interface AgentContext {
  effect(fn: () => Cleanup | void): Cleanup;
  systemPrompt: {
    section(definition: SystemPromptSection): Cleanup;
  };
  tools: {
    register(definition: AgentToolDefinition, options?: { when?: () => boolean }): Cleanup;
    guard(guard: ToolReadGuard): Cleanup;
  };
  on(event: 'tools/pre-execute', listener: ToolPreExecuteGate): Cleanup;
}

/** Sessao da conversa, com o cabecalho onde mora a pasta de trabalho. */
export interface AgentSession {
  readonly header?: { readonly cwd?: unknown };
}

/** Agente do DSH observado pelo plugin. */
export interface Agent {
  readonly id: string;
  readonly session?: AgentSession;
  readonly ctx: AgentContext;
}

/** Resposta do servico de conexao ao pedido HTTP. */
export type RequestRejection = 401 | 403 | undefined;

/** Checagem de Host, Origin e cookie assinado feita pelo DSH. */
export type RequestGuard = (
  req: IncomingMessage,
) => RequestRejection | Promise<RequestRejection>;

/** Servico de conexao do DSH. */
export interface ConnectionService {
  requestRejection?: (input: { headers: IncomingMessage['headers'] })
    => RequestRejection | Promise<RequestRejection>;
}

/** Rota prefixada registrada no servidor web do DSH. */
export interface WebRoute {
  readonly kind: 'prefix';
  readonly path: string;
  readonly handler: (req: IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>;
}

/** Servico de servidor web do DSH. */
export interface WebServerService {
  register(route: WebRoute): Cleanup;
}

/** Servico de agentes do DSH. */
export interface AgentsService {
  list(): Agent[];
}

/** Contexto principal recebido pelo apply do plugin. */
export interface PluginContext {
  effect(fn: () => Cleanup | void): Cleanup;
  on(event: 'agent/created' | 'agent/disposed', listener: (payload: { agent: Agent }) => void): Cleanup;
  webServer: WebServerService;
  agents: AgentsService;
  connection?: ConnectionService;
}
