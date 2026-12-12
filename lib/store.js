import { promises as fs } from 'node:fs';
import path from 'node:path';
import { BACKUP_NAME, FILE_NAME } from './paths.js';
import { saveDaily, savePreMigration } from './backup.js';
import { readJsonFile, writeAtomic, withLock } from './fs-util.js';
import { emptyState, normalizeState, STATE_VERSION } from './merge.js';
import { DEFAULT_TIME_ZONE, todayISO } from './logic.js';

const APP_ID = 'dsh-flashcards';

/**
 * Um arquivo JSON pequeno, gravado de forma atomica e com uma copia anterior.
 * O painel, o comando de linha e a ferramenta do agente usam a mesma loja,
 * entao nao existe estado paralelo.
 *
 * A gravacao passa por uma fila e por uma trava de arquivo: duas chamadas ao
 * mesmo tempo, no mesmo processo ou em processos diferentes, nao escrevem em
 * cima uma da outra. A leitura tambem entra na trava porque a recuperacao de
 * um arquivo quebrado renomeia o original.
 *
 * @param {string} dir
 * @param {{ legacyFile?: string | null, timeZone?: string, now?: () => Date }} [options]
 */
export function createStore(dir, options = {}) {
  const file = path.join(dir, FILE_NAME);
  const backup = path.join(dir, BACKUP_NAME);
  const lock = file + '.lock';
  const legacyFile = typeof options.legacyFile === 'string' && options.legacyFile !== '' ? options.legacyFile : null;
  const timeZone = typeof options.timeZone === 'string' && options.timeZone !== '' ? options.timeZone : DEFAULT_TIME_ZONE;
  const now = typeof options.now === 'function' ? options.now : () => new Date();
  let tail = Promise.resolve();

  function serial(task) {
    const run = tail.then(task, task);
    tail = run.then(() => undefined, () => undefined);
    return run;
  }

  async function readLegacy() {
    if (!legacyFile) return { kind: 'missing' };
    return readJsonFile(legacyFile);
  }

  async function quarantine() {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const target = path.join(dir, 'state.corrupt-' + stamp + '.json');
    await fs.rename(file, target).catch(() => {});
    const names = (await fs.readdir(dir).catch(() => []))
      .filter((name) => name.startsWith('state.corrupt-'))
      .sort();
    while (names.length > 3) {
      await fs.rm(path.join(dir, names.shift()), { force: true }).catch(() => {});
    }
  }

  /**
   * Le o estado que vale, sem gravar: arquivo atual, backup recuperado ou a
   * pasta da versao anterior.
   */
  /**
   * Um arquivo de versao conhecida nao precisa ser reescrito; um mais antigo
   * (ou sem numero) precisa, e a reescrita faz o backup de pre-migracao.
   */
  function precisaMigrar(state) {
    const version = Number(state && state.version);
    return !Number.isFinite(version) || version < STATE_VERSION;
  }

  function avisar(mensagem, error) {
    const detalhe = error instanceof Error ? ' (' + error.message + ')' : '';
    console.warn('[dsh-flashcards] ' + mensagem + detalhe);
  }

  async function loadEffective() {
    const main = await readJsonFile(file);
    if (main.kind === 'ok') return { state: main.value, needsWrite: precisaMigrar(main.value) };
    if (main.kind === 'corrupt') {
      await quarantine();
      const saved = await readJsonFile(backup);
      if (saved.kind === 'ok') return { state: saved.value, needsWrite: true };
      return { state: null, needsWrite: false };
    }
    const legacy = await readLegacy();
    if (legacy.kind === 'ok') return { state: legacy.value, needsWrite: true };
    return { state: null, needsWrite: false };
  }

  async function writeNow(state) {
    assertState(state);
    const normalized = normalizeState(state);
    const payload = {
      ...normalized,
      app: APP_ID,
      savedAt: now().toISOString(),
    };
    const text = JSON.stringify(payload, null, 2) + '\n';
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    // O backup recebe so um arquivo que ainda pode ser lido. Um arquivo
    // quebrado e guardado ao lado, nunca por cima da copia boa.
    const main = await readJsonFile(file);
    if (main.kind === 'ok') {
      await fs.copyFile(file, backup);
      // Antes de trocar o formato, guarda o texto exato do arquivo antigo. So
      // acontece quando o arquivo existe: pasta nova nao ganha copia vazia.
      if (precisaMigrar(main.value)) {
        try {
          const antigo = await fs.readFile(file, 'utf8');
          await savePreMigration(dir, antigo, now().toISOString());
        } catch (error) {
          avisar('nao consegui guardar o backup de pre-migracao', error);
        }
      }
    } else if (main.kind === 'corrupt') {
      await quarantine();
    }
    await writeAtomic(file, text, { mode: 0o600 });
    // Um retrato por dia, na primeira gravacao do dia. Falhar aqui nao pode
    // derrubar a gravacao do estado.
    try {
      await saveDaily(dir, text, todayISO(timeZone, now()));
    } catch (error) {
      avisar('nao consegui guardar o backup diario', error);
    }
    return payload;
  }

  return {
    dir,
    file,
    backup,
    legacyFile,

    /** @returns {Promise<object|null>} */
    read() {
      return serial(() => withLock(lock, async () => {
        const loaded = await loadEffective();
        if (!loaded.state) return null;
        if (loaded.needsWrite) {
          try {
            return await writeNow(loaded.state);
          } catch (error) {
            // Painel com disco somente leitura continua mostrando o progresso,
            // so sem migrar nem gravar.
            avisar('nao consegui migrar o estado agora', error);
            return normalizeState(loaded.state);
          }
        }
        return loaded.state;
      }));
    },

    /**
     * @param {object} state
     * @returns {Promise<object>} o que foi gravado.
     */
    write(state) {
      return serial(() => withLock(lock, async () => writeNow(state)));
    },

    /**
     * Le o estado atual, deixa a funcao mudar e grava, tudo na mesma fila e
     * sob a mesma trava. Serve para acrescentar cartao ou fundir o que o
     * painel mandou sem apagar o que outro processo acabou de gravar.
     *
     * @param {(state: object) => object | Promise<object>} change
     */
    mutate(change) {
      return serial(() => withLock(lock, async () => {
        const loaded = await loadEffective();
        const base = normalizeState(loaded.state ?? emptyState());
        const next = await change(base);
        return writeNow(next);
      }));
    },
  };
}

/**
 * @param {unknown} state
 */
function assertState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new Error('o estado precisa ser um objeto');
  }
  if (state.progress !== undefined && (state.progress === null || typeof state.progress !== 'object' || Array.isArray(state.progress))) {
    throw new Error('progress precisa ser um objeto');
  }
  if (state.cards !== undefined && !Array.isArray(state.cards)) {
    throw new Error('cards precisa ser uma lista');
  }
  if (state.deleted !== undefined && !Array.isArray(state.deleted)) {
    throw new Error('deleted precisa ser uma lista');
  }
  if (state.last !== undefined && state.last !== null && typeof state.last !== 'object') {
    throw new Error('last precisa ser um objeto ou nulo');
  }
}
