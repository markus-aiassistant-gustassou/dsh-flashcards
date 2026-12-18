import { promises as fs } from 'node:fs';
import { isRecord } from '../shared/state-types.ts';
import path from 'node:path';
import { BACKUP_NAME, FILE_NAME } from './paths.ts';
import { saveDaily, savePreMigration } from './backup.ts';
import { readJsonFile, writeAtomic, withLock } from './fs-util.ts';
import type { ReadJsonFileResult } from './fs-util.ts';
import { emptyState, normalizeState, STATE_VERSION } from '../shared/merge.ts';
import { DEFAULT_TIME_ZONE, todayISO } from '../shared/logic.ts';

const APP_ID = 'dsh-flashcards';

/** Estado persistido, no formato normalizado da loja. */
export type StoredState = Record<string, unknown>;

/** Estado gravado, com a assinatura do arquivo. */
export type SavedState = StoredState & { app: string; savedAt: string };

/** Opcoes de construcao da loja. */
export interface CreateStoreOptions {
  legacyFile?: string | null;
  timeZone?: string;
  now?: () => Date;
}

interface LoadedState {
  state: StoredState | null;
  needsWrite: boolean;
}

function asStoredState(value: unknown): StoredState {
  return isRecord(value) ? value : {};
}

/**
 * Limpeza de arquivo de quarentena ou trava antiga: se o arquivo ja sumiu, a
 * operacao principal segue sem falhar; erro de gravacao de estado nao passa
 * por aqui.
 */
async function ignoreFileCleanup(operation: Promise<void>): Promise<void> {
  await operation.catch(() => {});
}

/**
 * Um arquivo JSON pequeno, gravado de forma atomica e com uma copia anterior.
 * O painel, o comando de linha e a ferramenta do agente usam a mesma loja,
 * entao nao existe estado paralelo.
 *
 * A gravacao passa por uma fila e por uma trava de arquivo: duas chamadas ao
 * mesmo tempo, no mesmo processo ou em processos diferentes, nao escrevem em
 * cima uma da outra. A leitura comum dispensa a trava porque o rename e
 * atomico; ela so entra na fila quando precisa migrar ou recuperar um
 * arquivo quebrado.
 *
 * @param dir pasta onde o estado mora
 * @param options arquivo legado, fuso e relogio
 */
export function createStore(dir: string, options: CreateStoreOptions = {}) {
  const file = path.join(dir, FILE_NAME);
  const backup = path.join(dir, BACKUP_NAME);
  const lock = file + '.lock';
  const legacyFile = typeof options.legacyFile === 'string' && options.legacyFile !== '' ? options.legacyFile : null;
  const timeZone = typeof options.timeZone === 'string' && options.timeZone !== '' ? options.timeZone : DEFAULT_TIME_ZONE;
  const now = typeof options.now === 'function' ? options.now : () => new Date();
  let tail: Promise<void> = Promise.resolve();

  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = tail.then(task, task);
    tail = run.then(() => undefined, () => undefined);
    return run;
  }

  async function readLegacy(): Promise<ReadJsonFileResult> {
    if (!legacyFile) return { kind: 'missing' };
    return readJsonFile(legacyFile);
  }

  async function quarantine(): Promise<void> {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const target = path.join(dir, 'state.corrupt-' + stamp + '.json');
    await ignoreFileCleanup(fs.rename(file, target));
    const names = (await fs.readdir(dir).catch((): string[] => []))
      .filter((name) => name.startsWith('state.corrupt-'))
      .sort();
    while (names.length > 3) {
      const oldest = names.shift();
      if (oldest === undefined) break;
      await ignoreFileCleanup(fs.rm(path.join(dir, oldest), { force: true }));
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
  function precisaMigrar(state: StoredState): boolean {
    const version = Number(state && state.version);
    return !Number.isFinite(version) || version < STATE_VERSION;
  }

  function avisar(mensagem: string, error: unknown): void {
    const detalhe = error instanceof Error ? ' (' + error.message + ')' : '';
    console.warn('[dsh-flashcards] ' + mensagem + detalhe);
  }

  async function loadEffective(): Promise<LoadedState> {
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

  async function writeNow(state: unknown): Promise<SavedState> {
    assertState(state);
    const normalized = asStoredState(normalizeState(state));
    const payload: SavedState = {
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

    /** @returns estado atual ou null quando ainda nao existe */
    async read(): Promise<StoredState | null> {
      const main = await readJsonFile(file);
      if (main.kind === 'ok' && !precisaMigrar(main.value)) return main.value;
      if (main.kind === 'missing') {
        const legacy = await readLegacy();
        if (legacy.kind !== 'ok') return null;
      }
      return serial(() => withLock(lock, async (): Promise<StoredState | null> => {
        const loaded = await loadEffective();
        if (!loaded.state) return null;
        if (loaded.needsWrite) {
          try {
            return await writeNow(loaded.state);
          } catch (error) {
            // Painel com disco somente leitura continua mostrando o progresso,
            // so sem migrar nem gravar.
            avisar('nao consegui migrar o estado agora', error);
            return asStoredState(normalizeState(loaded.state));
          }
        }
        return loaded.state;
      }));
    },

    /**
     * @param state estado a gravar
     * @returns o que foi gravado.
     */
    write(state: unknown): Promise<SavedState> {
      return serial(() => withLock(lock, async () => writeNow(state)));
    },

    /**
     * Le o estado atual, deixa a funcao mudar e grava, tudo na mesma fila e
     * sob a mesma trava. Serve para acrescentar cartao ou fundir o que o
     * painel mandou sem apagar o que outro processo acabou de gravar.
     *
     * @param change funcao que altera o estado lido
     */
    mutate(change: (state: StoredState) => object | Promise<object>): Promise<SavedState> {
      return serial(() => withLock(lock, async () => {
        const loaded = await loadEffective();
        const base = asStoredState(normalizeState(loaded.state ?? emptyState()));
        const next = await change(base);
        return writeNow(next);
      }));
    },
  };
}

/** Loja de estado devolvida por createStore. */
export type Store = ReturnType<typeof createStore>;

/**
 * @param state
 */
function assertState(state: unknown): asserts state is StoredState {
  if (!isRecord(state)) {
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
