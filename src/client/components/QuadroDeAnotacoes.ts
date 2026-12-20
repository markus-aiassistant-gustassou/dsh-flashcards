import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA, estilos, TEXTO } from '../styles.ts';
import {
  CORES_DO_QUADRO,
  pontoNaTela,
  pontoNoQuadro,
  tokenDaCor,
  type CorDoQuadro,
  type FerramentaDoQuadro,
  type PontoDoQuadro,
  type TracoDoQuadro,
} from '../lib/quadro.ts';
import {
  renderizarTracosParaPng,
  type CanvasMinimo,
  type CodigoErroReconhecimento,
  type FabricaDeCanvas,
} from '../lib/reconhecimento-quadro.ts';
import type { StatusReconhecimento } from '../hooks/useQuadroReconhecimento.ts';
import { ControlesDoQuadro } from './ControlesDoQuadro.ts';
import { ReconhecimentoDoQuadro, type ResultadoUsoNaExplicacao } from './ReconhecimentoDoQuadro.ts';
import { botaoAlternancia, botaoClaro } from './ui.ts';

const ALTURA_DA_FOLHA = '1200px';
const ALTURA_VISIVEL = 'clamp(320px, 60vh, 640px)';
const ESPESSURA_DO_TRACO = 3;
const DISTANCIA_MINIMA_DO_PONTO = 1;
const ESCALA_MAXIMA = 3;
const CORES_DE_RESERVA: Readonly<Record<CorDoQuadro, string>> = Object.freeze({
  tinta: '#111111',
  azul: '#2563eb',
  vermelho: '#dc2626',
  verde: '#16a34a',
});

function resolverCores(canvas: HTMLCanvasElement): Readonly<Record<CorDoQuadro, string>> {
  const cores: Record<CorDoQuadro, string> = { ...CORES_DE_RESERVA };
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return cores;
  const estilo = window.getComputedStyle(canvas);
  if (estilo.color) cores.tinta = estilo.color;
  const anterior = canvas.style.color;
  try {
    for (const cor of CORES_DO_QUADRO) {
      if (cor === 'tinta') continue;
      const token = tokenDaCor(cor);
      if (estilo.getPropertyValue(token).trim() === '') continue;
      canvas.style.color = 'var(' + token + ')';
      const resolvida = window.getComputedStyle(canvas).color;
      if (resolvida) cores[cor] = resolvida;
    }
  } finally {
    canvas.style.color = anterior;
  }
  return cores;
}

export interface QuadroDeAnotacoesProps {
  tracos: readonly TracoDoQuadro[];
  cor: CorDoQuadro;
  aoSelecionarCor: (cor: CorDoQuadro) => void;
  ferramenta: FerramentaDoQuadro;
  aoSelecionarFerramenta: (ferramenta: FerramentaDoQuadro) => void;
  aoTerminarTraco: (traco: TracoDoQuadro) => void;
  aoDesfazer: () => void;
  aoLimpar: () => void;
  aoMinimizar: () => void;
  enunciadoFixo: boolean;
  aoSelecionarEnunciadoFixo: (valor: boolean) => void;
  limparAoTrocar: boolean;
  aoAlterarLimparAoTrocar: (valor: boolean) => void;
  reconhecimentoStatus?: StatusReconhecimento;
  textoReconhecido?: string;
  codigoErroReconhecimento?: CodigoErroReconhecimento | null;
  aoConverterEscrita?: (dataUrl: string) => void;
  aoAlterarTextoReconhecido?: (texto: string) => void;
  aoUsarTextoReconhecidoNaExplicacao?: (texto: string) => ResultadoUsoNaExplicacao;
  t?: Translator;
}

function desenharTraco(
  ctx: CanvasRenderingContext2D,
  traco: TracoDoQuadro,
  largura: number,
  altura: number,
): void {
  const primeiro = traco.pontos[0];
  if (!primeiro) return;
  const inicio = pontoNaTela(primeiro, largura, altura);
  if (traco.pontos.length === 1) {
    ctx.beginPath();
    ctx.arc(inicio.x, inicio.y, ESPESSURA_DO_TRACO / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(inicio.x, inicio.y);
  for (let indice = 1; indice < traco.pontos.length; indice += 1) {
    const ponto = traco.pontos[indice];
    if (!ponto) continue;
    const alvo = pontoNaTela(ponto, largura, altura);
    ctx.lineTo(alvo.x, alvo.y);
  }
  ctx.stroke();
}

/** Quadro de rascunho em memória: desenha com o dedo, caneta ou mouse. */
export function QuadroDeAnotacoes(props: QuadroDeAnotacoesProps): ReactElement {
  const { h, React } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const raizRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const contextoRef = React.useRef<CanvasRenderingContext2D | null>(null);
  const tamanhoRef = React.useRef({ width: 0, height: 0 });
  const coresRef = React.useRef<Readonly<Record<CorDoQuadro, string>>>(CORES_DE_RESERVA);
  const tracosRef = React.useRef<readonly TracoDoQuadro[]>(props.tracos);
  const ponteiroAtivoRef = React.useRef<number | null>(null);
  const tracoAtualRef = React.useRef<PontoDoQuadro[]>([]);
  const corAtualRef = React.useRef<CorDoQuadro>(props.cor);
  const [suportado, setSuportado] = React.useState(true);
  tracosRef.current = props.tracos;

  const redesenhar = (): void => {
    const ctx = contextoRef.current;
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;
    const largura = tamanhoRef.current.width;
    const altura = tamanhoRef.current.height;
    if (!(largura > 0) || !(altura > 0)) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.lineWidth = ESPESSURA_DO_TRACO;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const traco of tracosRef.current) {
      const cor = coresRef.current[traco.cor] || coresRef.current.tinta;
      ctx.strokeStyle = cor;
      ctx.fillStyle = cor;
      desenharTraco(ctx, traco, largura, altura);
    }
  };

  const ajustarTamanho = (): void => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setSuportado(false);
      return;
    }
    contextoRef.current = ctx;
    const retangulo = canvas.getBoundingClientRect();
    const largura = Math.max(1, Math.round(retangulo.width));
    const altura = Math.max(1, Math.round(retangulo.height));
    const dpr = Math.min(
      ESCALA_MAXIMA,
      Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1),
    );
    const larguraFisica = Math.round(largura * dpr);
    const alturaFisica = Math.round(altura * dpr);
    if (canvas.width !== larguraFisica || canvas.height !== alturaFisica) {
      canvas.width = larguraFisica;
      canvas.height = alturaFisica;
    }
    tamanhoRef.current = { width: largura, height: altura };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    coresRef.current = resolverCores(canvas);
    redesenhar();
  };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    ajustarTamanho();
    const janela = typeof window !== 'undefined' ? window : null;
    if (janela && typeof janela.addEventListener === 'function') {
      janela.addEventListener('resize', ajustarTamanho);
    }
    let observador: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observador = new ResizeObserver(() => { ajustarTamanho(); });
      observador.observe(canvas);
    }
    return () => {
      if (janela && typeof janela.removeEventListener === 'function') {
        janela.removeEventListener('resize', ajustarTamanho);
      }
      if (observador) observador.disconnect();
    };
  }, []);

  React.useEffect(() => {
    redesenhar();
  }, [props.tracos]);

  React.useEffect(() => {
    const raiz = raizRef.current;
    if (raiz && typeof raiz.scrollIntoView === 'function') {
      raiz.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, []);

  const estenderTraco = (event: ReactPointerEvent<HTMLCanvasElement>): PontoDoQuadro | null => {
    if (event.pointerId !== ponteiroAtivoRef.current) return null;
    const canvas = event.currentTarget;
    const ponto = pontoNoQuadro(event.clientX, event.clientY, canvas.getBoundingClientRect());
    if (!ponto) return null;
    event.preventDefault();
    const atual = tracoAtualRef.current;
    const ultimo = atual[atual.length - 1];
    const largura = tamanhoRef.current.width;
    const altura = tamanhoRef.current.height;
    if (ultimo) {
      const dx = (ponto.x - ultimo.x) * largura;
      const dy = (ponto.y - ultimo.y) * altura;
      if (dx * dx + dy * dy < DISTANCIA_MINIMA_DO_PONTO * DISTANCIA_MINIMA_DO_PONTO) {
        return null;
      }
    }
    atual.push(ponto);
    const ctx = contextoRef.current;
    if (ctx && ultimo) {
      const inicio = pontoNaTela(ultimo, largura, altura);
      const fim = pontoNaTela(ponto, largura, altura);
      const cor = coresRef.current[corAtualRef.current] || coresRef.current.tinta;
      ctx.strokeStyle = cor;
      ctx.fillStyle = cor;
      ctx.beginPath();
      ctx.moveTo(inicio.x, inicio.y);
      ctx.lineTo(fim.x, fim.y);
      ctx.stroke();
    }
    return ponto;
  };

  const iniciarTraco = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (props.ferramenta !== 'escrever') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (ponteiroAtivoRef.current !== null) return;
    const canvas = event.currentTarget;
    const ponto = pontoNoQuadro(event.clientX, event.clientY, canvas.getBoundingClientRect());
    if (!ponto) return;
    event.preventDefault();
    ponteiroAtivoRef.current = event.pointerId;
    tracoAtualRef.current = [ponto];
    corAtualRef.current = props.cor;
    try {
      if (typeof canvas.setPointerCapture === 'function') {
        canvas.setPointerCapture(event.pointerId);
      }
    } catch {
      // Sem captura o traço continua enquanto o dedo estiver sobre o quadro.
    }
  };

  const moverTraco = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (event.pointerId !== ponteiroAtivoRef.current) return;
    estenderTraco(event);
  };

  const terminarTraco = (
    event: ReactPointerEvent<HTMLCanvasElement>,
    cancelar: boolean,
  ): void => {
    if (event.pointerId !== ponteiroAtivoRef.current) return;
    if (!cancelar) estenderTraco(event);
    ponteiroAtivoRef.current = null;
    const pontos = tracoAtualRef.current;
    tracoAtualRef.current = [];
    const canvas = event.currentTarget;
    try {
      if (typeof canvas.releasePointerCapture === 'function') {
        canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      // A captura já pode ter sido liberada pelo navegador.
    }
    if (cancelar) {
      redesenhar();
      return;
    }
    if (pontos.length > 0) {
      props.aoTerminarTraco({ cor: corAtualRef.current, pontos });
    }
  };

  const perderCaptura = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (event.pointerId === ponteiroAtivoRef.current) terminarTraco(event, false);
  };

  const converterEscrita = (): void => {
    if (!props.aoConverterEscrita) return;
    if (typeof document === 'undefined') return;
    const criarCanvas: FabricaDeCanvas = () => document.createElement('canvas') as unknown as CanvasMinimo;
    const dataUrl = renderizarTracosParaPng(
      tracosRef.current,
      tamanhoRef.current.width,
      tamanhoRef.current.height,
      criarCanvas,
    );
    if (dataUrl) props.aoConverterEscrita(dataUrl);
  };

  return h('div', {
    ref: raizRef,
    'data-quadro': '',
    style: { ...estilos.caixa, marginTop: '12px' },
  },
    h('div', {
      style: {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: '8px',
        marginBottom: '8px',
      },
    },
      h('div', { style: { ...estilos.subtitulo, marginBottom: 0 } }, t('boardTitle')),
      h('div', { style: estilos.muted }, t('boardHint'))),
    h('div', { style: { ...estilos.linha, marginBottom: '10px' } },
      botaoAlternancia(t('boardToolWrite'), props.ferramenta === 'escrever', () => {
        props.aoSelecionarFerramenta(props.ferramenta === 'escrever' ? 'mover' : 'escrever');
      }),
      botaoAlternancia(t('boardClearOnQuestionChange'), props.limparAoTrocar, () => {
        props.aoAlterarLimparAoTrocar(!props.limparAoTrocar);
      }),
      botaoAlternancia(t('boardFixedPrompt'), props.enunciadoFixo, () => {
        props.aoSelecionarEnunciadoFixo(!props.enunciadoFixo);
      }),
      botaoClaro(t('btnBoardUndo'), props.aoDesfazer),
      botaoClaro(t('btnBoardClear'), props.aoLimpar),
      botaoClaro(t('boardMinimize'), props.aoMinimizar)),
    suportado
      ? h('div', {
          'data-quadro-rolagem': '',
          role: 'region',
          tabIndex: 0,
          'aria-label': t('boardScrollLabel'),
          style: {
            height: ALTURA_VISIVEL,
            overflowY: 'auto',
            overflowX: 'hidden',
            WebkitOverflowScrolling: 'touch',
            borderRadius: '8px',
            border: BORDA,
            background: 'var(--dsw-alias-bg-layer-1)',
          },
        },
        h('canvas', {
          ref: canvasRef,
          'aria-label': props.ferramenta === 'mover'
            ? t('boardCanvasMoveLabel')
            : t('boardCanvasLabel'),
          onPointerDown: iniciarTraco,
          onPointerMove: moverTraco,
          onPointerUp: (event: ReactPointerEvent<HTMLCanvasElement>) => terminarTraco(event, false),
          onPointerCancel: (event: ReactPointerEvent<HTMLCanvasElement>) => terminarTraco(event, true),
          onLostPointerCapture: perderCaptura,
          style: {
            display: 'block',
            width: '100%',
            height: ALTURA_DA_FOLHA,
            touchAction: props.ferramenta === 'mover' ? 'pan-y' : 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            cursor: props.ferramenta === 'mover' ? 'grab' : 'crosshair',
            background: 'var(--dsw-alias-bg-layer-1)',
            color: TEXTO,
          },
        }))
      : h('div', { style: { ...estilos.muted, padding: '12px 0' } }, t('boardUnsupported')),
    h('div', { style: { marginTop: '10px' } },
      h(ControlesDoQuadro, {
        cor: props.cor,
        aoSelecionarCor: props.aoSelecionarCor,
        t,
      })),
    props.aoConverterEscrita
      ? h(ReconhecimentoDoQuadro, {
          status: props.reconhecimentoStatus ?? 'ocioso',
          texto: props.textoReconhecido ?? '',
          codigoErro: props.codigoErroReconhecimento ?? null,
          temTracos: props.tracos.length > 0,
          aoConverter: converterEscrita,
          aoAlterarTexto: props.aoAlterarTextoReconhecido ?? (() => {}),
          aoUsarNaExplicacao: props.aoUsarTextoReconhecidoNaExplicacao,
          t,
        })
      : null);
}
