import { HOST_BOARD_OCR } from '../constants.ts';
import { isRecord } from '../../shared/state-types.ts';
import { config } from '../../shared/config.ts';
import { limparTextoReconhecido } from '../../shared/reconhecimento.ts';
import type { PontoDoQuadro, TracoDoQuadro } from './quadro.ts';

/** Altura alvo da caixa ampliada, em pixels da imagem enviada ao OCR. */
const ALTURA_ALVO_PX = 960;
/** Teto do lado maior da imagem, para não mandar folha gigante. */
const LADO_MAIOR_MAXIMO_PX = 2000;
const ESCALA_MINIMA = 1;
const ESCALA_MAXIMA = 4;
/** Margem branca ao redor da escrita: o Tesseract precisa desse respiro. */
const MARGEM_BASE_PX = 24;
const TAMANHO_MINIMO_CAIXA_PX = 8;
const ESPESSURA_BASE = 3;

/** Caixa envolvente dos traços, em coordenadas normalizadas de 0 a 1. */
export interface CaixaDosTracos {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/** Superfície 2D mínima que o desenho da imagem de reconhecimento usa. */
export interface ContextoMinimo {
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  lineCap: string;
  lineJoin: string;
  fillRect(x: number, y: number, largura: number, altura: number): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  stroke(): void;
  arc(x: number, y: number, raio: number, inicio: number, fim: number): void;
  fill(): void;
}

/** Canvas mínimo que o desenho da imagem de reconhecimento usa. */
export interface CanvasMinimo {
  width: number;
  height: number;
  getContext(tipo: '2d'): ContextoMinimo | null;
  toDataURL(tipo: string): string;
}

/** Fábrica de canvas, para o navegador e para os testes sem DOM. */
export type FabricaDeCanvas = () => CanvasMinimo;

/** Motivo da falha ao converter a escrita em texto. */
export type CodigoErroReconhecimento = 'indisponivel' | 'timeout' | 'invalida' | 'grande' | 'falha' | 'rede';

/** Erro de conversão com o motivo em campo próprio, para a tela responder certo. */
export class ErroReconhecimento extends Error {
  readonly codigo: CodigoErroReconhecimento;

  constructor(codigo: CodigoErroReconhecimento, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.codigo = codigo;
  }
}

/**
 * Envolve todos os pontos de todos os traços em uma caixa só.
 *
 * @param tracos traços guardados do quadro
 * @returns caixa normalizada, ou nulo quando não há ponto finito algum
 */
export function caixaDosTracos(tracos: readonly TracoDoQuadro[]): CaixaDosTracos | null {
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const traco of tracos) {
    for (const ponto of traco.pontos) {
      if (!Number.isFinite(ponto.x) || !Number.isFinite(ponto.y)) continue;
      if (ponto.x < minX) minX = ponto.x;
      if (ponto.y < minY) minY = ponto.y;
      if (ponto.x > maxX) maxX = ponto.x;
      if (ponto.y > maxY) maxY = ponto.y;
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

function escalaParaReconhecimento(larguraCaixaPx: number, alturaCaixaPx: number): number {
  const pelaAltura = ALTURA_ALVO_PX / alturaCaixaPx;
  const pelaLargura = LADO_MAIOR_MAXIMO_PX / larguraCaixaPx;
  const desejada = Math.min(pelaAltura, pelaLargura);
  return Math.min(ESCALA_MAXIMA, Math.max(ESCALA_MINIMA, desejada));
}

function pontoParaImagem(
  ponto: PontoDoQuadro,
  origemXpx: number,
  origemYpx: number,
  escala: number,
  margem: number,
  larguraFolha: number,
  alturaFolha: number,
): PontoDoQuadro {
  return {
    x: (ponto.x * larguraFolha - origemXpx) * escala + margem,
    y: (ponto.y * alturaFolha - origemYpx) * escala + margem,
  };
}

/**
 * Desenha os traços em uma imagem PNG branca, cortada na caixa da escrita.
 * Todas as cores viram preto, porque o reconhecimento lê forma, não tinta.
 *
 * @param tracos traços guardados do quadro
 * @param larguraFolha largura da folha em pixels de tela, para não deformar a letra
 * @param alturaFolha altura da folha em pixels de tela
 * @param criarCanvas fábrica do canvas de destino
 * @returns data URL da imagem, ou nulo quando não há o que converter
 */
export function renderizarTracosParaPng(
  tracos: readonly TracoDoQuadro[],
  larguraFolha: number,
  alturaFolha: number,
  criarCanvas: FabricaDeCanvas,
): string | null {
  const caixa = caixaDosTracos(tracos);
  if (!caixa) return null;
  if (!(larguraFolha > 0) || !(alturaFolha > 0)) return null;
  if (!Number.isFinite(larguraFolha) || !Number.isFinite(alturaFolha)) return null;

  const origemXpx = caixa.minX * larguraFolha;
  const origemYpx = caixa.minY * alturaFolha;
  const larguraCaixaPx = Math.max(TAMANHO_MINIMO_CAIXA_PX, (caixa.maxX - caixa.minX) * larguraFolha);
  const alturaCaixaPx = Math.max(TAMANHO_MINIMO_CAIXA_PX, (caixa.maxY - caixa.minY) * alturaFolha);
  const escala = escalaParaReconhecimento(larguraCaixaPx, alturaCaixaPx);
  const margem = Math.max(MARGEM_BASE_PX, Math.round(MARGEM_BASE_PX * escala));
  const largura = Math.round(larguraCaixaPx * escala) + margem * 2;
  const altura = Math.round(alturaCaixaPx * escala) + margem * 2;

  const canvas = criarCanvas();
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const espessura = Math.max(2, Math.round(ESPESSURA_BASE * escala));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largura, altura);
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#000000';
  ctx.lineWidth = espessura;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const traco of tracos) {
    const pontos = traco.pontos.filter((ponto) => Number.isFinite(ponto.x) && Number.isFinite(ponto.y));
    const primeiro = pontos[0];
    if (!primeiro) continue;
    const inicio = pontoParaImagem(primeiro, origemXpx, origemYpx, escala, margem, larguraFolha, alturaFolha);
    if (pontos.length === 1) {
      ctx.beginPath();
      ctx.arc(inicio.x, inicio.y, Math.max(1, espessura / 2), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(inicio.x, inicio.y);
    for (let indice = 1; indice < pontos.length; indice += 1) {
      const ponto = pontos[indice];
      if (!ponto) continue;
      const alvo = pontoParaImagem(ponto, origemXpx, origemYpx, escala, margem, larguraFolha, alturaFolha);
      ctx.lineTo(alvo.x, alvo.y);
    }
    ctx.stroke();
  }
  return canvas.toDataURL('image/png');
}

export interface TextoAnexado {
  readonly texto: string;
  readonly truncou: boolean;
}

/**
 * Junta o texto reconhecido ao que já está na explicação, respeitando o teto.
 *
 * @param atual texto atual do campo de explicação
 * @param novo texto recém reconhecido
 * @param maximo teto de caracteres da explicação
 * @returns texto combinado e se houve corte
 */
export function anexarTextoAExplicacao(atual: string, novo: string, maximo: number): TextoAnexado {
  const limpo = novo.trim();
  if (limpo === '') return { texto: atual, truncou: false };
  const combinado = atual.trim() === '' ? limpo : atual.replace(/\s+$/g, '') + '\n\n' + limpo;
  if (combinado.length <= maximo) return { texto: combinado, truncou: false };
  return { texto: combinado.slice(0, maximo), truncou: true };
}

function codigoDoServidor(code: unknown): CodigoErroReconhecimento {
  switch (code) {
    case 'ocr-unavailable': return 'indisponivel';
    case 'ocr-timeout': return 'timeout';
    case 'bad-image': return 'invalida';
    case 'body-too-large': return 'grande';
    default: return 'falha';
  }
}

/**
 * Envia a imagem do quadro ao servidor e devolve o texto reconhecido.
 *
 * @param dataUrl imagem PNG do quadro em data URL
 * @param buscar implementação de fetch, injetável em teste
 * @returns texto reconhecido, já limpo e limitado
 */
export async function reconhecerImagemDoQuadro(
  dataUrl: string,
  buscar: typeof fetch = (entrada, init) => fetch(entrada, init),
): Promise<string> {
  let resposta: Response;
  try {
    resposta = await buscar(HOST_BOARD_OCR, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: dataUrl }),
    });
  } catch (error) {
    throw new ErroReconhecimento('rede', 'falha de rede ao converter a escrita', { cause: error });
  }
  const corpo: unknown = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const erro = isRecord(corpo) && isRecord(corpo.error) ? corpo.error : null;
    const codigo = codigoDoServidor(erro ? erro.code : undefined);
    const detalhe = erro && typeof erro.message === 'string' ? erro.message : '';
    throw new ErroReconhecimento(codigo, detalhe || 'o servidor não conseguiu converter a escrita');
  }
  const texto = isRecord(corpo) && typeof corpo.texto === 'string' ? corpo.texto : '';
  return limparTextoReconhecido(texto, config.boardOcr.maxTextLength);
}
