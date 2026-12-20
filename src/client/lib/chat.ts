import { defaultT, type Translator } from '../i18n.ts';
import { isRecord } from '../../shared/state-types.ts';
import { errorMessage } from './errors.ts';
import { serviceOf } from './services.ts';

interface SessionReference {
  ready: unknown;
  binding: {
    session: {
      prompt(content: { type: 'text'; text: string }[], mode: 'queue'): Promise<unknown>;
    };
  };
  release(): void;
}

interface SessionsService {
  create(destino: Record<string, unknown>): Promise<string>;
  retain(sessionId: string, options: { source: 'gateway' }): SessionReference;
}

interface UiWorkspaceService {
  openSession(sessionId: string): void;
}

interface WorkspacesService {
  create(input: { path: string }): Promise<unknown>;
}

export interface AbrirConversaOptions {
  sessions?: unknown;
  uiWorkspace?: unknown;
  workspaces?: unknown;
  cwd?: string;
  texto: string;
  t?: Translator;
}


function messageOf(value: unknown): string {
  return isRecord(value) && typeof value.message === 'string' ? value.message : '';
}

/**
 * Cria a conversa, manda o texto como mensagem da pessoa e abre a Conversa.
 * A referencia e liberada sempre, inclusive quando o envio falha.
 */
export async function abrirConversa({
  sessions,
  uiWorkspace,
  workspaces,
  cwd,
  texto,
  t = defaultT,
}: AbrirConversaOptions): Promise<string> {
  if (!isRecord(sessions) || typeof sessions.create !== 'function') {
    throw new Error(t('chatServiceMissing'));
  }
  if (!isRecord(uiWorkspace) || typeof uiWorkspace.openSession !== 'function') {
    throw new Error(t('chatNavigatorMissing'));
  }
  // A conversa nasce dentro da pasta escolhida nas configuracoes.
  let destino: Record<string, unknown> = cwd ? { cwd } : {};
  if (cwd && isRecord(workspaces) && typeof workspaces.create === 'function') {
    try {
      const workspace: unknown = await (workspaces.create as (input: { path: string }) => Promise<unknown>).call(workspaces, { path: cwd });
      if (isRecord(workspace) && typeof workspace.workspaceId === 'string' && workspace.workspaceId !== '') {
        destino = { workspaceId: workspace.workspaceId };
      }
    } catch (error) {
      // Pasta fora do registro de workspaces: cwd ainda abre a conversa nela.
    }
  }
  const sessionId = await (sessions.create as SessionsService['create']).call(sessions, destino);
  let referencia: SessionReference | undefined;
  try {
    if (typeof sessions.retain !== 'function') throw new Error(t('chatServiceMissing'));
    referencia = (sessions.retain as SessionsService['retain']).call(sessions, sessionId, { source: 'gateway' });
    await referencia.ready;
    const resultado: unknown = await referencia.binding.session.prompt([{ type: 'text', text: texto }], 'queue');
    if (!isRecord(resultado) || resultado.ok !== true) {
      const detalhe = isRecord(resultado) && resultado.error ? messageOf(resultado.error) : '';
      throw new Error(detalhe || t('chatSendRefused'));
    }
  } finally {
    if (referencia) referencia.release();
  }
  (uiWorkspace.openSession as UiWorkspaceService['openSession']).call(uiWorkspace, sessionId);
  return sessionId;
}

/** Opções para abrir a conversa que monta um simulado personalizado. */
export interface AbrirChatSimuladoOptions {
  appCtx: unknown;
  workspaceRoot: string;
  jaIniciando: boolean;
  setNotice: (message: string) => void;
  aoMudarIniciando: (iniciando: boolean) => void;
  t?: Translator;
}

/**
 * Abre a conversa pedindo a montagem do simulado, avisando cada etapa pelo
 * aviso do painel. Sem pasta de estudos configurada, nada é aberto.
 */
export function abrirChatDoSimuladoCustom(opcoes: AbrirChatSimuladoOptions): void {
  const t = typeof opcoes.t === 'function' ? opcoes.t : defaultT;
  if (opcoes.jaIniciando) return;
  if (opcoes.workspaceRoot === '') {
    opcoes.setNotice(t('noticeCustomSimNoWorkspace'));
    return;
  }
  const sessions = serviceOf(opcoes.appCtx, 'sessions');
  const uiWorkspace = serviceOf(opcoes.appCtx, 'uiWorkspace');
  const workspaces = serviceOf(opcoes.appCtx, 'workspaces');
  opcoes.aoMudarIniciando(true);
  opcoes.setNotice(t('noticeCustomSimChatOpening'));
  void abrirConversa({
    sessions,
    uiWorkspace,
    workspaces,
    cwd: opcoes.workspaceRoot,
    texto: t('promptCreateSimulado'),
    t,
  })
    .then(() => opcoes.setNotice(t('noticeCustomSimChatOpened')))
    .catch((error: unknown) => opcoes.setNotice(t('noticeCustomSimChatError', {
      message: errorMessage(error) || t('noticeUnknownError'),
    })))
    .finally(() => opcoes.aoMudarIniciando(false));
}
