import { readFileSync } from 'node:fs';
import { isRecord } from '../shared/state-types.ts';
import path from 'node:path';
import { readJsonFile, writeAtomic, withLock } from './fs-util.ts';
import { DEFAULT_TIME_ZONE, isValidTimeZone } from '../shared/logic.ts';
import { defaultAllowedDomains, parseAllowedDomains } from '../shared/sources.ts';
import { config } from '../shared/config.ts';
import { checkWorkspaceRoots, parseWorkspaceRoots } from './workspace.ts';
import {
  isValidDailyLimit,
  isValidExamDate,
  normalizeSettingsUpdate,
  type SettingsPatch,
  type SettingsUpdate,
} from './settings-patch.ts';

export { isValidDailyLimit, isValidExamDate, SettingsValidationError } from './settings-patch.ts';
export type { SettingsUpdate } from './settings-patch.ts';

export const SETTINGS_NAME = 'settings.json';

export const DEFAULT_SETTINGS = Object.freeze({
  submitFromChats: true,
  timeZone: DEFAULT_TIME_ZONE,
  dailyLimit: config.daily.defaultLimit,
  // A trava de fontes nasce ligada com a lista do documento. Desligar e trocar
  // a lista e decisao do painel, nao do codigo.
  sourcesEnabled: true,
  allowedDomains: defaultAllowedDomains(),
  allowSourceRequests: true,
  // Nome que aparece no topo do painel. Vazio deixa so "vestibular".
  examName: '',
  // Dia da prova, no formato AAAA-MM-DD. Vazio desliga a contagem.
  examDate: '',
  updatedAt: '',
});

/** Preferencias efetivas do plugin, como o painel le e grava. */
export interface SettingsSnapshot {
  submitFromChats: boolean;
  timeZone: string;
  dailyLimit: number;
  sourcesEnabled: boolean;
  allowedDomains: string[];
  allowSourceRequests: boolean;
  examName: string;
  examDate: string;
  updatedAt: string;
  workspaceRoots?: string[];
}

interface SettingsState extends SettingsSnapshot {
  workspaceRoots?: string[];
}

/**
 * Preferencias do plugin que o painel liga e desliga.
 *
 * O modo de envio fica separado do progresso: um arquivo pequeno, lido uma vez
 * na construcao (sem janela em que o modo aparece ligado antes da leitura),
 * gravado com fila e trava para duas trocas simultaneas nao falharem.
 *
 * @param dir pasta onde as preferencias moram
 */
export function createSettings(dir: string) {
  const file = path.join(dir, SETTINGS_NAME);
  const lock = file + '.lock';
  // Copia tambem a lista, para duas aplicacoes do plugin nao compartilharem o
  // mesmo array de fontes.
  let current: SettingsState = { ...DEFAULT_SETTINGS, allowedDomains: [...DEFAULT_SETTINGS.allowedDomains] };
  let tail: Promise<void> = Promise.resolve();

  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = tail.then(task, task);
    tail = run.then(() => undefined, () => undefined);
    return run;
  }

  function applyValue(value: unknown): void {
    if (!isRecord(value)) return;
    if (typeof value.submitFromChats === 'boolean') current.submitFromChats = value.submitFromChats;
    if (typeof value.timeZone === 'string' && isValidTimeZone(value.timeZone)) current.timeZone = value.timeZone;
    if (isValidDailyLimit(value.dailyLimit)) current.dailyLimit = Number(value.dailyLimit);
    if (typeof value.sourcesEnabled === 'boolean') current.sourcesEnabled = value.sourcesEnabled;
    if (typeof value.allowSourceRequests === 'boolean') current.allowSourceRequests = value.allowSourceRequests;
    if (typeof value.examDate === 'string' && isValidExamDate(value.examDate)) {
      current.examDate = value.examDate;
    }
    if (typeof value.examName === 'string') {
      const nome = value.examName.trim();
      if (nome.length <= 80 && !/[\r\n]/.test(nome)) current.examName = nome;
    }
    if (Object.prototype.hasOwnProperty.call(value, 'workspaceRoots')) {
      const pastas = parseWorkspaceRoots(value.workspaceRoots);
      // Campo presente e invalido vira lista vazia, e nao uma nova semente do
      // patch: a decisao do arquivo vale.
      current.workspaceRoots = pastas.ok ? pastas.roots : [];
    }
    const fontes = parseAllowedDomains(value.allowedDomains);
    if (fontes.ok) current.allowedDomains = fontes.domains;
    if (typeof value.updatedAt === 'string') current.updatedAt = value.updatedAt;
  }

  // Leitura sincrona na construcao: o modo e o fuso valem desde o primeiro
  // passo do agente, sem corrida com a primeira chamada da ferramenta.
  function readFromDisk(): void {
    try {
      const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
      applyValue(parsed);
    } catch {
      // arquivo ausente ou estragado: o padrao continua valendo
    }
  }
  readFromDisk();

  async function persist(patch: SettingsPatch): Promise<SettingsSnapshot> {
    return serial(() => withLock(lock, async () => {
      const saved = await readJsonFile(file);
      const base: Record<string, unknown> = saved.kind === 'ok' ? saved.value : { ...current };
      const payload: Record<string, unknown> = { ...base, ...patch, updatedAt: new Date().toISOString() };
      // O disco pode ter sido editado a mao. A gravacao nunca adota um campo
      // de fontes com forma invalida so porque o patch nao falava dele.
      const fontes = parseAllowedDomains(payload.allowedDomains);
      payload.allowedDomains = fontes.ok ? fontes.domains : current.allowedDomains;
      if (typeof payload.sourcesEnabled !== 'boolean') payload.sourcesEnabled = current.sourcesEnabled;
      if (typeof payload.allowSourceRequests !== 'boolean') payload.allowSourceRequests = current.allowSourceRequests;
      if (Object.prototype.hasOwnProperty.call(payload, 'workspaceRoots')) {
        const pastas = parseWorkspaceRoots(payload.workspaceRoots);
        payload.workspaceRoots = pastas.ok
          ? pastas.roots
          : (Array.isArray(current.workspaceRoots) ? current.workspaceRoots : []);
      } else if (Array.isArray(current.workspaceRoots)) {
        // A semente do patch entrou so em memoria. A primeira gravacao de
        // qualquer ajuste leva a pasta junto, para ela nao se perder.
        payload.workspaceRoots = current.workspaceRoots;
      }
      await writeAtomic(file, JSON.stringify(payload, null, 2) + '\n', { mode: 0o600 });
      applyValue(payload);
      return { ...current, allowedDomains: [...current.allowedDomains] };
    }));
  }

  return {
    dir,
    file,

    get submitFromChats(): boolean {
      return current.submitFromChats;
    },

    get timeZone(): string {
      return current.timeZone;
    },

    get dailyLimit(): number {
      return current.dailyLimit;
    },

    get sourcesEnabled(): boolean {
      return current.sourcesEnabled;
    },

    get allowedDomains(): string[] {
      return [...current.allowedDomains];
    },

    get allowSourceRequests(): boolean {
      return current.allowSourceRequests;
    },

    get examName(): string {
      return current.examName;
    },

    get examDate(): string {
      return current.examDate;
    },

    get workspaceRoots(): string[] {
      return Array.isArray(current.workspaceRoots) ? [...current.workspaceRoots] : [];
    },

    snapshot(): SettingsSnapshot {
      return {
        ...current,
        workspaceRoots: this.workspaceRoots,
        allowedDomains: [...current.allowedDomains],
      };
    },

    /**
     * Relê o arquivo sem esperar. Serve para o host perceber uma troca feita
     * pelo comando de linha ou por outro processo, sem precisar religar.
     */
    refreshSync(): SettingsSnapshot {
      readFromDisk();
      return { ...current };
    },

    async load(): Promise<SettingsSnapshot> {
      const saved = await readJsonFile(file);
      if (saved.kind === 'ok') applyValue(saved.value);
      return this.snapshot();
    },

    /**
     * Valida todos os campos antes de tocar no disco e aplica o lote em uma
     * única trava, leitura e escrita atômica. Se algum campo for invalido,
     * nada muda em memória nem no arquivo.
     */
    async update(patch: SettingsUpdate, options: { checkExists?: boolean } = {}): Promise<SettingsSnapshot> {
      const clean = normalizeSettingsUpdate(patch, options);
      const mudou = (clean.submitFromChats !== undefined && clean.submitFromChats !== current.submitFromChats)
        || (clean.timeZone !== undefined && clean.timeZone !== current.timeZone)
        || (clean.dailyLimit !== undefined && clean.dailyLimit !== current.dailyLimit)
        || (clean.sourcesEnabled !== undefined && clean.sourcesEnabled !== current.sourcesEnabled)
        || (clean.allowSourceRequests !== undefined && clean.allowSourceRequests !== current.allowSourceRequests)
        || (clean.examName !== undefined && clean.examName !== current.examName)
        || (clean.examDate !== undefined && clean.examDate !== current.examDate)
        || (clean.allowedDomains !== undefined && clean.allowedDomains.join('\n') !== current.allowedDomains.join('\n'))
        || (clean.workspaceRoots !== undefined
          && JSON.stringify(clean.workspaceRoots) !== JSON.stringify(this.workspaceRoots));
      if (!mudou) return this.snapshot();
      return persist(clean);
    },

    async setSubmitFromChats(enabled: unknown): Promise<SettingsSnapshot> {
      if (typeof enabled !== 'boolean') throw new Error('submitFromChats precisa ser verdadeiro ou falso');
      return this.update({ submitFromChats: enabled });
    },

    async setTimeZone(zone: unknown): Promise<SettingsSnapshot> {
      if (typeof zone !== 'string' || !isValidTimeZone(zone)) throw new Error('timeZone invalido');
      return this.update({ timeZone: zone });
    },

    /**
     * Semeia a pasta que veio do patch na primeira execucao, sem sobrescrever
     * uma escolha ja gravada. A semente fica em memoria e a primeira gravacao
     * de qualquer ajuste leva a pasta para o disco.
     */
    async setExamName(value: unknown): Promise<SettingsSnapshot> {
      if (typeof value !== 'string') throw new Error('examName precisa ser texto');
      const nome = value.trim();
      if (nome.length > 80) throw new Error('examName precisa ter até 80 caracteres');
      if (/[\r\n]/.test(nome)) throw new Error('examName nao pode ter quebra de linha');
      return this.update({ examName: nome });
    },

    /**
     * Dia da prova. Vazio desliga a contagem e o bloco de ritmo no painel.
     */
    async setExamDate(value: unknown): Promise<SettingsSnapshot> {
      if (typeof value !== 'string') throw new Error('examDate precisa ser texto');
      const dia = value.trim();
      if (!isValidExamDate(dia)) throw new Error('examDate precisa ser uma data AAAA-MM-DD válida');
      return this.update({ examDate: dia });
    },

    seedWorkspaceRoots(value: unknown): SettingsSnapshot {
      if (current.workspaceRoots !== undefined) return this.snapshot();
      const pastas = parseWorkspaceRoots(value);
      current.workspaceRoots = pastas.ok ? pastas.roots : [];
      return this.snapshot();
    },

    /**
     * Troca a pasta de estudos. A tela confere existencia e tipo; a semente do
     * patch passa `checkExists: false` porque o caminho pode ser de outra
     * maquina.
     */
    async setWorkspaceRoots(value: unknown, options: { checkExists?: boolean } = {}): Promise<SettingsSnapshot> {
      const pastas = parseWorkspaceRoots(value);
      if (!pastas.ok) throw new Error(pastas.motivo);
      if (options.checkExists !== false) {
        const problema = checkWorkspaceRoots(pastas.roots);
        if (problema) throw new Error(problema);
      }
      return this.update({ workspaceRoots: pastas.roots }, { checkExists: false });
    },

    /**
     * Quantas revisoes o painel mostra por dia. O teto existe para uma prova
     * inteira cadastrada de uma vez nao virar uma parede de cartoes.
     */
    async setDailyLimit(value: unknown): Promise<SettingsSnapshot> {
      if (!isValidDailyLimit(value)) {
        throw new Error('dailyLimit precisa ser um inteiro de 1 a ' + config.daily.maxLimit);
      }
      const limit = Number(value);
      return this.update({ dailyLimit: limit });
    },

    /**
     * Liga ou desliga a trava de fontes. Desligada, o prompt so recomenda as
     * fontes e o guard deixa qualquer leitura passar.
     */
    async setSourcesEnabled(enabled: unknown): Promise<SettingsSnapshot> {
      if (typeof enabled !== 'boolean') throw new Error('sourcesEnabled precisa ser verdadeiro ou falso');
      return this.update({ sourcesEnabled: enabled });
    },

    /**
     * Permite que o agente peca a liberacao de um dominio pelo chat. O pedido
     * passa por aprovacao; sem isso, so o painel mexe na lista.
     */
    async setAllowSourceRequests(enabled: unknown): Promise<SettingsSnapshot> {
      if (typeof enabled !== 'boolean') throw new Error('allowSourceRequests precisa ser verdadeiro ou falso');
      return this.update({ allowSourceRequests: enabled });
    },

    /**
     * Troca a lista inteira. Uma lista vazia e valida e significa que nada
     * pode ser aberto enquanto a trava estiver ligada.
     */
    async setAllowedDomains(value: unknown): Promise<SettingsSnapshot> {
      const parsed = parseAllowedDomains(value);
      if (!parsed.ok) throw new Error(parsed.motivo);
      return this.update({ allowedDomains: parsed.domains });
    },
  };
}
