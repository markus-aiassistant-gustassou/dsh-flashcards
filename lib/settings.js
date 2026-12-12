import { readFileSync } from 'node:fs';
import path from 'node:path';
import { readJsonFile, writeAtomic, withLock } from './fs-util.js';
import { DAILY_LIMIT_DEFAULT, DAILY_LIMIT_MAX, DEFAULT_TIME_ZONE, isValidTimeZone } from './logic.js';
import { defaultAllowedDomains, parseAllowedDomains } from './sources.js';
import { checkWorkspaceRoots, parseWorkspaceRoots } from './workspace.js';

export const SETTINGS_NAME = 'settings.json';

export const DEFAULT_SETTINGS = Object.freeze({
  submitFromChats: true,
  timeZone: DEFAULT_TIME_ZONE,
  dailyLimit: DAILY_LIMIT_DEFAULT,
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

/** Data de prova: vazio ou uma data real no formato AAAA-MM-DD. */
export function isValidExamDate(value) {
  if (value === '') return true;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [ano, mes, dia] = value.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === dia;
}

/** @param {unknown} value */
export function isValidDailyLimit(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= DAILY_LIMIT_MAX;
}

/**
 * Preferencias do plugin que o painel liga e desliga.
 *
 * O modo de envio fica separado do progresso: um arquivo pequeno, lido uma vez
 * na construcao (sem janela em que o modo aparece ligado antes da leitura),
 * gravado com fila e trava para duas trocas simultaneas nao falharem.
 *
 * @param {string} dir
 */
export function createSettings(dir) {
  const file = path.join(dir, SETTINGS_NAME);
  const lock = file + '.lock';
  // Copia tambem a lista, para duas aplicacoes do plugin nao compartilharem o
  // mesmo array de fontes.
  let current = { ...DEFAULT_SETTINGS, allowedDomains: [...DEFAULT_SETTINGS.allowedDomains] };
  let tail = Promise.resolve();

  function serial(task) {
    const run = tail.then(task, task);
    tail = run.then(() => undefined, () => undefined);
    return run;
  }

  function applyValue(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    if (typeof value.submitFromChats === 'boolean') current.submitFromChats = value.submitFromChats;
    if (isValidTimeZone(value.timeZone)) current.timeZone = value.timeZone;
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
  function readFromDisk() {
    try {
      applyValue(JSON.parse(readFileSync(file, 'utf8')));
    } catch (error) {
      // arquivo ausente ou estragado: o padrao continua valendo
    }
  }
  readFromDisk();

  async function persist(patch) {
    return serial(() => withLock(lock, async () => {
      const saved = await readJsonFile(file);
      const base = saved.kind === 'ok' ? saved.value : current;
      const payload = { ...base, ...patch, updatedAt: new Date().toISOString() };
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
      current = payload;
      return { ...current, allowedDomains: [...current.allowedDomains] };
    }));
  }

  return {
    dir,
    file,

    get submitFromChats() {
      return current.submitFromChats;
    },

    get timeZone() {
      return current.timeZone;
    },

    get dailyLimit() {
      return current.dailyLimit;
    },

    get sourcesEnabled() {
      return current.sourcesEnabled;
    },

    get allowedDomains() {
      return [...current.allowedDomains];
    },

    get allowSourceRequests() {
      return current.allowSourceRequests;
    },

    get examName() {
      return current.examName;
    },

    get examDate() {
      return current.examDate;
    },

    get workspaceRoots() {
      return Array.isArray(current.workspaceRoots) ? [...current.workspaceRoots] : [];
    },

    snapshot() {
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
    refreshSync() {
      readFromDisk();
      return { ...current };
    },

    async load() {
      const saved = await readJsonFile(file);
      if (saved.kind === 'ok') applyValue(saved.value);
      return this.snapshot();
    },

    async setSubmitFromChats(enabled) {
      if (typeof enabled !== 'boolean') throw new Error('submitFromChats precisa ser verdadeiro ou falso');
      return persist({ submitFromChats: enabled });
    },

    async setTimeZone(zone) {
      if (!isValidTimeZone(zone)) throw new Error('timeZone invalido');
      if (current.timeZone === zone) return this.snapshot();
      return persist({ timeZone: zone });
    },

    /**
     * Semeia a pasta que veio do patch na primeira execucao, sem sobrescrever
     * uma escolha ja gravada. A semente fica em memoria e a primeira gravacao
     * de qualquer ajuste leva a pasta para o disco.
     */
    async setExamName(value) {
      if (typeof value !== 'string') throw new Error('examName precisa ser texto');
      const nome = value.trim();
      if (nome.length > 80) throw new Error('examName precisa ter até 80 caracteres');
      if (/[\r\n]/.test(nome)) throw new Error('examName nao pode ter quebra de linha');
      if (current.examName === nome) return this.snapshot();
      return persist({ examName: nome });
    },

    /**
     * Dia da prova. Vazio desliga a contagem e o bloco de ritmo no painel.
     */
    async setExamDate(value) {
      if (typeof value !== 'string') throw new Error('examDate precisa ser texto');
      const dia = value.trim();
      if (!isValidExamDate(dia)) throw new Error('examDate precisa ser uma data AAAA-MM-DD válida');
      if (current.examDate === dia) return this.snapshot();
      return persist({ examDate: dia });
    },

    seedWorkspaceRoots(value) {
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
    async setWorkspaceRoots(value, options = {}) {
      const pastas = parseWorkspaceRoots(value);
      if (!pastas.ok) throw new Error(pastas.motivo);
      if (options.checkExists !== false) {
        const problema = checkWorkspaceRoots(pastas.roots);
        if (problema) throw new Error(problema);
      }
      if (JSON.stringify(pastas.roots) === JSON.stringify(this.workspaceRoots)) return this.snapshot();
      return persist({ workspaceRoots: pastas.roots });
    },

    /**
     * Quantas revisoes o painel mostra por dia. O teto existe para uma prova
     * inteira cadastrada de uma vez nao virar uma parede de cartoes.
     */
    async setDailyLimit(value) {
      if (!isValidDailyLimit(value)) {
        throw new Error('dailyLimit precisa ser um inteiro de 1 a ' + DAILY_LIMIT_MAX);
      }
      const limit = Number(value);
      if (current.dailyLimit === limit) return this.snapshot();
      return persist({ dailyLimit: limit });
    },

    /**
     * Liga ou desliga a trava de fontes. Desligada, o prompt so recomenda as
     * fontes e o guard deixa qualquer leitura passar.
     */
    async setSourcesEnabled(enabled) {
      if (typeof enabled !== 'boolean') throw new Error('sourcesEnabled precisa ser verdadeiro ou falso');
      if (current.sourcesEnabled === enabled) return this.snapshot();
      return persist({ sourcesEnabled: enabled });
    },

    /**
     * Permite que o agente peca a liberacao de um dominio pelo chat. O pedido
     * passa por aprovacao; sem isso, so o painel mexe na lista.
     */
    async setAllowSourceRequests(enabled) {
      if (typeof enabled !== 'boolean') throw new Error('allowSourceRequests precisa ser verdadeiro ou falso');
      if (current.allowSourceRequests === enabled) return this.snapshot();
      return persist({ allowSourceRequests: enabled });
    },

    /**
     * Troca a lista inteira. Uma lista vazia e valida e significa que nada
     * pode ser aberto enquanto a trava estiver ligada.
     */
    async setAllowedDomains(value) {
      const parsed = parseAllowedDomains(value);
      if (!parsed.ok) throw new Error(parsed.motivo);
      if (parsed.domains.join('\n') === current.allowedDomains.join('\n')) return this.snapshot();
      return persist({ allowedDomains: parsed.domains });
    },
  };
}
