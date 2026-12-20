import type { ReactElement, ReactNode } from 'react';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';
import type { ImageMeta } from '../types.ts';
import { renderizarTexto, trechosDoEnunciado, type KatexEngine } from '../lib/math.ts';
import type { EnunciadoAtivo } from '../lib/enunciado-ativo.ts';
import { ImagemDoCartao } from './ImagemDoCartao.ts';
import { botaoClaro } from './ui.ts';

const ALTURA_MAXIMA_DA_FAIXA = '40vh';

export interface EnunciadoFixoProps {
  texto: string;
  imagem?: ImageMeta | null;
  usarLacunas: boolean;
  mostrarLacunas: boolean;
  katex: KatexEngine | null;
  fixo: boolean;
  alturaMaxima: boolean;
  aoAlternarAlturaMaxima: () => void;
  t?: Translator;
}

/**
 * Faixa do enunciado da questão ativa, com a mesma caixa nos dois estados:
 * grudada no topo do painel quando fixa, comum quando desligada. A troca
 * de altura limita a área de rolagem interna sem esconder o enunciado.
 */
export function EnunciadoFixo(props: EnunciadoFixoProps): ReactElement {
  const { h } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const conteudo = props.usarLacunas
    ? trechosDoEnunciado(props.texto, props.katex, props.mostrarLacunas, 'fixo')
    : renderizarTexto(props.texto, props.katex);
  return h('div', {
    'data-enunciado-fixo': '',
    style: {
      ...estilos.enunciadoFixo,
      ...(props.fixo
        ? { position: 'sticky', top: 0, zIndex: 30, boxShadow: '0 6px 18px rgba(0,0,0,0.12)' }
        : {}),
    },
  },
    h('div', { style: { ...estilos.linha, marginBottom: '8px' } },
      botaoClaro(
        props.alturaMaxima ? t('boardPromptShowAll') : t('boardPromptLimitHeight'),
        props.aoAlternarAlturaMaxima,
      )),
    h('div', {
      'data-enunciado-fixo-rolagem': '',
      ...(props.alturaMaxima
        ? {
            role: 'region',
            tabIndex: 0,
            'aria-label': t('boardFixedPromptRegion'),
          }
        : {}),
      style: props.alturaMaxima
        ? {
            maxHeight: ALTURA_MAXIMA_DA_FAIXA,
            overflowY: 'auto',
            overflowX: 'hidden',
            WebkitOverflowScrolling: 'touch',
          }
        : {},
    },
      h(ImagemDoCartao, { imagem: props.imagem ?? null, t }),
      h('div', { style: { ...estilos.pergunta, marginBottom: 0 } }, ...conteudo)));
}

export interface AreaDoEnunciadoProps {
  enunciado: EnunciadoAtivo | null;
  katex: KatexEngine | null;
  fixo: boolean;
  alturaMaxima: boolean;
  aoAlternarAlturaMaxima: () => void;
  children?: ReactNode;
  t?: Translator;
}

/**
 * Moldura pai da faixa, da questão ativa e do quadro. Por ser a caixa pai
 * da faixa, é dentro dela que o enunciado gruda enquanto a rolagem desce
 * até o quadro, e solta ao fim dela. Sem overflow próprio.
 */
export function AreaDoEnunciado(props: AreaDoEnunciadoProps): ReactElement {
  const { h } = getRuntime();
  const t = typeof props.t === 'function' ? props.t : defaultT;
  const ativo = props.enunciado;
  return h('div', {
    'data-enunciado-quadro-area': '',
    style: { position: 'relative' },
  },
    ativo
      ? h(EnunciadoFixo, {
          texto: ativo.texto,
          imagem: ativo.imagem,
          usarLacunas: ativo.usarLacunas,
          mostrarLacunas: ativo.mostrarLacunas,
          katex: props.katex,
          fixo: props.fixo,
          alturaMaxima: props.alturaMaxima,
          aoAlternarAlturaMaxima: props.aoAlternarAlturaMaxima,
          t,
        })
      : null,
    props.children);
}
