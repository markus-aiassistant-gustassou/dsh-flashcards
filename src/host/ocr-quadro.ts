import { spawn } from 'node:child_process';
import { config } from '../shared/config.ts';
import { limparTextoReconhecido } from '../shared/reconhecimento.ts';
import { MAX_IMAGE_BYTES, sniffImage } from './images.ts';

/** Folga sobre o teto de texto para a saída bruta do motor antes da limpeza. */
const FOLGA_SAIDA_CHARS = 1024;
/** Teto para o diagnóstico do motor, que nunca vai para a resposta. */
const MAX_DIAGNOSTICO_BYTES = 8192;

/** Motivo da falha ao reconhecer a escrita do quadro. */
export type CodigoErroOcr = 'invalida' | 'grande' | 'indisponivel' | 'timeout' | 'falha';

/** Erro de reconhecimento com o motivo em campo próprio, para a rota mapear. */
export class ErroOcr extends Error {
  readonly codigo: CodigoErroOcr;

  constructor(codigo: CodigoErroOcr, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.codigo = codigo;
  }
}

/** Executa o motor de OCR sobre a imagem e devolve a saída bruta. */
export type ExecutorOcr = (png: Buffer, timeoutMs: number) => Promise<string>;

/**
 * Decodifica a imagem enviada pelo painel, aceitando só PNG.
 *
 * @param data base64 puro ou data URL com prefixo image/png
 * @param maxBytes teto para a imagem já decodificada
 * @returns bytes da imagem conferida
 */
export function decodificarPngDoQuadro(data: unknown, maxBytes: number = MAX_IMAGE_BYTES): Buffer {
  if (typeof data !== 'string' || data.trim() === '') {
    throw new ErroOcr('invalida', 'falta a imagem do quadro');
  }
  const texto = data.trim();
  let base64 = texto;
  if (texto.startsWith('data:')) {
    const prefixo = /^data:image\/png;base64,/i.exec(texto);
    if (!prefixo) throw new ErroOcr('invalida', 'a imagem do quadro precisa ser PNG');
    base64 = texto.slice(prefixo[0].length);
  }
  const limpo = base64.replace(/\s+/g, '');
  if (limpo === '' || !/^[A-Za-z0-9+/]+={0,2}$/.test(limpo)) {
    throw new ErroOcr('invalida', 'a imagem do quadro não está em base64 válido');
  }
  const bytes = Buffer.from(limpo, 'base64');
  if (bytes.length === 0) throw new ErroOcr('invalida', 'a imagem do quadro está vazia');
  if (bytes.length > maxBytes) throw new ErroOcr('grande', 'a imagem do quadro passa do limite');
  if (sniffImage(bytes) !== 'image/png') {
    throw new ErroOcr('invalida', 'a imagem do quadro precisa ser PNG');
  }
  return bytes;
}

/**
 * Roda o Tesseract sobre a imagem pela entrada padrão, sem gravar arquivo.
 * Os argumentos vão em lista, nunca em shell: o conteúdo vem do painel.
 *
 * @param png imagem conferida do quadro
 * @param timeoutMs tempo máximo do motor
 * @returns saída bruta do Tesseract
 */
export function executarTesseractPadrao(png: Buffer, timeoutMs: number): Promise<string> {
  const tetoSaida = config.boardOcr.maxTextLength * 4 + FOLGA_SAIDA_CHARS;
  return new Promise((resolve, reject) => {
    let processo;
    try {
      processo = spawn('tesseract', ['stdin', 'stdout', '-l', 'por+eng', '--psm', '6'], { shell: false });
    } catch (error) {
      reject(new ErroOcr('indisponivel', 'motor de leitura indisponível', { cause: error }));
      return;
    }
    let encerrado = false;
    const saidas: Buffer[] = [];
    let tamanhoSaida = 0;
    const encerrar = (erro: ErroOcr | null, texto?: string): void => {
      if (encerrado) return;
      encerrado = true;
      clearTimeout(timer);
      if (erro) reject(erro);
      else resolve(texto ?? '');
    };
    const timer = setTimeout(() => {
      processo.kill('SIGKILL');
      encerrar(new ErroOcr('timeout', 'a leitura demorou demais'));
    }, timeoutMs);

    processo.stdout.on('data', (chunk: Buffer) => {
      tamanhoSaida += chunk.length;
      if (tamanhoSaida > tetoSaida) {
        processo.kill('SIGKILL');
        encerrar(new ErroOcr('falha', 'a leitura devolveu texto demais'));
        return;
      }
      saidas.push(chunk);
    });
    let diagnostico = 0;
    processo.stderr.on('data', (chunk: Buffer) => {
      diagnostico = Math.min(MAX_DIAGNOSTICO_BYTES, diagnostico + chunk.length);
    });
    processo.on('error', (error: Error) => {
      const codigo = (error as { code?: unknown }).code;
      if (codigo === 'ENOENT') {
        encerrar(new ErroOcr('indisponivel', 'motor de leitura indisponível', { cause: error }));
      } else {
        encerrar(new ErroOcr('falha', 'falha ao ler a escrita', { cause: error }));
      }
    });
    processo.on('close', (code) => {
      if (code === 0) {
        encerrar(null, Buffer.concat(saidas).toString('utf8'));
      } else {
        encerrar(new ErroOcr('falha', 'o motor de leitura falhou com código ' + String(code)));
      }
    });
    processo.stdin.on('error', () => {
      // O erro do processo chega pelo evento error do filho; aqui é ignorado.
    });
    processo.stdin.end(png);
  });
}

/**
 * Reconhece a escrita da imagem e devolve o texto limpo e limitado.
 *
 * @param png imagem conferida do quadro
 * @param executor motor de OCR, injetável em teste
 * @param timeoutMs tempo máximo do motor
 * @returns texto reconhecido, já limpo e limitado
 */
export async function reconhecerTextoDoQuadro(
  png: Buffer,
  executor: ExecutorOcr = executarTesseractPadrao,
  timeoutMs: number = config.boardOcr.timeoutSeconds * 1000,
): Promise<string> {
  if (!Buffer.isBuffer(png) || png.length === 0) {
    throw new ErroOcr('invalida', 'a imagem do quadro está vazia');
  }
  let bruto: string;
  try {
    bruto = await executor(png, timeoutMs);
  } catch (error) {
    if (error instanceof ErroOcr) throw error;
    throw new ErroOcr('falha', 'falha ao ler a escrita', { cause: error });
  }
  if (typeof bruto !== 'string') throw new ErroOcr('falha', 'o motor de leitura devolveu resposta inválida');
  const tetoBytes = config.boardOcr.maxTextLength * 4 + FOLGA_SAIDA_CHARS;
  if (Buffer.byteLength(bruto, 'utf8') > tetoBytes) {
    throw new ErroOcr('falha', 'a leitura devolveu texto demais');
  }
  return limparTextoReconhecido(bruto, config.boardOcr.maxTextLength);
}
