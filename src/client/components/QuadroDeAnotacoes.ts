import type { PointerEvent as ReactPointerEvent, ReactElement } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA, estilos, TEXTO } from '../styles.ts';
import {
  pontoNaTela,
  pontoNoQuadro,
  type PontoDoQuadro,
  type TracoDoQuadro,
} from '../lib/quadro.ts';
import { botaoClaro } from './ui.ts';

const ALTURA_DO_QUADRO = 'clamp(240px, 46vh, 420px)';
const ESPESSURA_DO_TRACO = 3;
const DISTANCIA_MINIMA_DO_PONTO = 1;
const ESCALA_MAXIMA = 3;

export interface QuadroDeAnotacoesProps {
  tracos: readonly TracoDoQuadro[];
  aoTerminarTraco: (traco: TracoDoQuadro) => void;
  aoDesfazer: () => void;
  aoLimpar: () => void;
  aoFechar: () => void;
  t?: Translator;
}

function desenharTraco(
  ctx: CanvasRenderingContext2D,
  traco: TracoDoQuadro,
  largura: number,
  altura: number,
): void {
  const primeiro = traco[0];
  if (!primeiro) return;
  const inicio = pontoNaTela(primeiro, largura, altura);
  if (traco.length === 1) {
    ctx.beginPath();
    ctx.arc(inicio.x, inicio.y, ESPESSURA_DO_TRACO / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(inicio.x, inicio.y);
  for (let indice = 1; indice < traco.length; indice += 1) {
    const ponto = traco[indice];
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
  const tintaRef = React.useRef('#111111');
  const tracosRef = React.useRef<readonly TracoDoQuadro[]>(props.tracos);
  const ponteiroAtivoRef = React.useRef<number | null>(null);
  const tracoAtualRef = React.useRef<PontoDoQuadro[]>([]);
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
    ctx.strokeStyle = tintaRef.current;
    ctx.fillStyle = tintaRef.current;
    for (const traco of tracosRef.current) desenharTraco(ctx, traco, largura, altura);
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
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const cor = window.getComputedStyle(canvas).color;
      if (cor) tintaRef.current = cor;
    }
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
      ctx.beginPath();
      ctx.moveTo(inicio.x, inicio.y);
      ctx.lineTo(fim.x, fim.y);
      ctx.stroke();
    }
    return ponto;
  };

  const iniciarTraco = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (ponteiroAtivoRef.current !== null) return;
    const canvas = event.currentTarget;
    const ponto = pontoNoQuadro(event.clientX, event.clientY, canvas.getBoundingClientRect());
    if (!ponto) return;
    event.preventDefault();
    ponteiroAtivoRef.current = event.pointerId;
    tracoAtualRef.current = [ponto];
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
    if (pontos.length > 0) props.aoTerminarTraco(pontos);
  };

  const perderCaptura = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (event.pointerId === ponteiroAtivoRef.current) terminarTraco(event, false);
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
    suportado
      ? h('canvas', {
          ref: canvasRef,
          'aria-label': t('boardCanvasLabel'),
          onPointerDown: iniciarTraco,
          onPointerMove: moverTraco,
          onPointerUp: (event: ReactPointerEvent<HTMLCanvasElement>) => terminarTraco(event, false),
          onPointerCancel: (event: ReactPointerEvent<HTMLCanvasElement>) => terminarTraco(event, true),
          onLostPointerCapture: perderCaptura,
          style: {
            display: 'block',
            width: '100%',
            height: ALTURA_DO_QUADRO,
            touchAction: 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            cursor: 'crosshair',
            borderRadius: '8px',
            border: BORDA,
            background: 'var(--dsw-alias-bg-layer-1)',
            color: TEXTO,
          },
        })
      : h('div', { style: { ...estilos.muted, padding: '12px 0' } }, t('boardUnsupported')),
    h('div', { style: { ...estilos.linha, marginTop: '10px' } },
      botaoClaro(t('btnBoardUndo'), props.aoDesfazer),
      botaoClaro(t('btnBoardClear'), props.aoLimpar),
      botaoClaro(t('btnClose'), props.aoFechar)));
}
