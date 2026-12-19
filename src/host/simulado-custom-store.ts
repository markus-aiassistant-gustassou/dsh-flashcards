import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { readJsonFile, removeIfPresent, withLock, writeAtomic } from './fs-util.ts';
import { parseSimuladoCustom, parseSimuladoCustomInput, type SimuladoCustom } from '../shared/simulado-custom.ts';

/** Nome do arquivo do simulado personalizado dentro da pasta de dados. */
export const SIMULADO_CUSTOM_FILE = 'simulado-custom.json';

/** Armazenamento do simulado ativo, separado do estado de revisao. */
export interface SimuladoCustomStore {
  readonly file: string;
  read(): Promise<SimuladoCustom | null>;
  save(input: unknown, now?: Date): Promise<SimuladoCustom>;
  clear(): Promise<void>;
}

/**
 * Cria a porta unica de leitura e gravacao do simulado. A troca e atomica e a
 * trava evita que duas chamadas simultaneas do chat escrevam ao mesmo tempo.
 *
 * @param dir pasta de dados do plugin
 * @returns armazenamento do simulado
 */
export function createSimuladoCustomStore(dir: string): SimuladoCustomStore {
  const file = path.join(dir, SIMULADO_CUSTOM_FILE);
  const lock = file + '.lock';
  return {
    file,
    async read() {
      const result = await readJsonFile(file);
      if (result.kind === 'missing') return null;
      if (result.kind === 'corrupt') throw new Error('o arquivo do simulado esta corrompido');
      return parseSimuladoCustom(result.value);
    },
    async save(input, now = new Date()) {
      const clean = parseSimuladoCustomInput(input);
      return withLock(lock, async () => {
        const simulado: SimuladoCustom = {
          version: 1,
          id: randomUUID(),
          criadoEm: now.toISOString(),
          titulo: clean.titulo,
          questoes: clean.questoes,
        };
        await writeAtomic(file, JSON.stringify(simulado, null, 2) + '\n', { mode: 0o600 });
        return simulado;
      });
    },
    async clear() {
      return withLock(lock, async () => {
        await removeIfPresent(file);
      });
    },
  };
}
