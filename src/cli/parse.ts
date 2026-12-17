/** Comando e argumentos restantes lidos de process.argv. */
export interface CliInvocation {
  readonly command: string | undefined;
  readonly rest: readonly string[];
}

/**
 * Le o comando e o restante dos argumentos na mesma posicao que o comando de
 * linha sempre usou.
 *
 * @param argv argumentos completos do processo
 * @returns comando e argumentos restantes
 */
export function parseInvocation(argv: readonly string[]): CliInvocation {
  const [, , command, ...rest] = argv;
  return { command, rest };
}

/** Leitura das opcoes no formato --nome valor. */
export interface ArgReader {
  arg(name: string): string | undefined;
  text(name: string, fallback: string): string;
}

/**
 * Cria os leitores de opcao usados pelos subcomandos. Um valor ausente ou so
 * com espacos cai no texto padrao de quem chamou.
 *
 * @param rest argumentos depois do nome do subcomando
 * @returns leitores de opcao crua e de texto aparado
 */
export function createArgReader(rest: readonly string[]): ArgReader {
  function arg(name: string): string | undefined {
    const index = rest.indexOf('--' + name);
    return index >= 0 ? rest[index + 1] : undefined;
  }

  function text(name: string, fallback: string): string {
    const value = arg(name);
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
  }

  return { arg, text };
}
