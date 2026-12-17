import type { ReactElement, ReactNode } from 'react';
import { KATEX_CSS, KATEX_JS } from '../constants.ts';
import { getRuntime } from '../runtime.ts';
import { estilos } from '../styles.ts';

export interface KatexEngine {
  renderToString(expression: string, options?: Record<string, unknown>): string;
}

let katexPromessa: Promise<KatexEngine | null> | null = null;

/** Carrega o KaTeX embarcado uma vez. Sem ele, a formula aparece crua. */
export function carregarKatex(): Promise<KatexEngine | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return Promise.resolve(null);
  if (window.katex && typeof window.katex.renderToString === 'function') return Promise.resolve(window.katex);
  if (katexPromessa) return katexPromessa;
  katexPromessa = new Promise((resolve) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = KATEX_CSS;
    document.head.appendChild(css);
    const script = document.createElement('script');
    script.src = KATEX_JS;
    script.async = true;
    script.onload = () => resolve(window.katex && typeof window.katex.renderToString === 'function' ? window.katex : null);
    script.onerror = () => resolve(null);
    document.head.appendChild(script);
  });
  return katexPromessa;
}

export interface ParteMatematica {
  tipo: 'texto' | 'inline' | 'bloco';
  valor: string;
}

/** Separa `$...$` e `$$...$$` do texto comum. Funcao pura. */
export function dividirMatematica(texto: unknown): ParteMatematica[] {
  const s = String(texto === undefined || texto === null ? '' : texto);
  const partes: ParteMatematica[] = [];
  let buffer = '';
  const despeja = (): void => {
    if (buffer !== '') {
      partes.push({ tipo: 'texto', valor: buffer });
      buffer = '';
    }
  };
  let i = 0;
  while (i < s.length) {
    if (s.startsWith('$$', i)) {
      const fim = s.indexOf('$$', i + 2);
      if (fim !== -1) {
        const corpo = s.slice(i + 2, fim).trim();
        if (corpo !== '') {
          despeja();
          partes.push({ tipo: 'bloco', valor: corpo });
          i = fim + 2;
          continue;
        }
      }
      buffer += '$$';
      i += 2;
      continue;
    }
    if (s[i] === '$') {
      const fim = s.indexOf('$', i + 1);
      if (fim !== -1) {
        const corpo = s.slice(i + 1, fim);
        const abre = s[i + 1] ?? '';
        const fecha = s[fim - 1] ?? '';
        const semEspaco = !/\s/.test(abre) && !/\s/.test(fecha);
        if (corpo.trim() !== '' && !corpo.includes('\n') && semEspaco) {
          despeja();
          partes.push({ tipo: 'inline', valor: corpo.trim() });
          i = fim + 1;
          continue;
        }
      }
    }
    buffer += s[i] ?? '';
    i += 1;
  }
  despeja();
  return partes;
}

export interface ParteLacuna {
  tipo: 'texto' | 'lacuna';
  valor: string;
}

// O marcador [[...]] esconde um trecho ate a hora de responder.
export function dividirLacunas(texto: unknown): ParteLacuna[] {
  const fonte = typeof texto === 'string' ? texto : '';
  const partes: ParteLacuna[] = [];
  let atual = '';
  let i = 0;
  while (i < fonte.length) {
    const abre = fonte.indexOf('[[', i);
    if (abre < 0) {
      atual += fonte.slice(i);
      break;
    }
    atual += fonte.slice(i, abre);
    const fecha = fonte.indexOf(']]', abre + 2);
    const conteudo = fecha < 0 ? '' : fonte.slice(abre + 2, fecha);
    if (fecha < 0) {
      atual += fonte.slice(abre);
      break;
    }
    if (conteudo.includes('[[') || conteudo.trim() === '') {
      atual += '[[';
      i = abre + 2;
      continue;
    }
    if (atual !== '') {
      partes.push({ tipo: 'texto', valor: atual });
      atual = '';
    }
    partes.push({ tipo: 'lacuna', valor: conteudo });
    i = fecha + 2;
  }
  if (atual !== '') partes.push({ tipo: 'texto', valor: atual });
  return partes;
}

export function quantasLacunas(texto: unknown): number {
  return dividirLacunas(texto).filter((parte) => parte.tipo === 'lacuna').length;
}

function isReactElement(value: ReactNode): value is ReactElement {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && 'type' in value;
}

/** Monta os nos de React do texto, renderizando as formulas quando ha KaTeX. */
export function renderizarTexto(texto: unknown, katex: KatexEngine | null): ReactNode[] {
  const { h } = getRuntime();
  const partes = dividirMatematica(texto);
  if (!katex || typeof katex.renderToString !== 'function') {
    return partes.map((parte) => {
      if (parte.tipo === 'inline') return '$' + parte.valor + '$';
      if (parte.tipo === 'bloco') return '$$' + parte.valor + '$$';
      return parte.valor;
    });
  }
  return partes.map((parte, indice) => {
    if (parte.tipo === 'texto') return parte.valor;
    let html: string;
    try {
      html = katex.renderToString(parte.valor, {
        displayMode: parte.tipo === 'bloco',
        throwOnError: false,
        strict: false,
      });
    } catch (error) {
      return parte.valor;
    }
    const bloco = parte.tipo === 'bloco';
    return h(bloco ? 'div' : 'span', {
      key: 'matematica-' + indice,
      style: bloco ? { overflowX: 'auto', margin: '8px 0' } : undefined,
      dangerouslySetInnerHTML: { __html: html },
    });
  });
}

/** Enunciado com as lacunas escondidas ou abertas, preservando o KaTeX. */
export function trechosDoEnunciado(
  texto: unknown,
  katex: KatexEngine | null,
  mostrar: boolean,
  prefixo?: string,
): ReactNode[] {
  const { h } = getRuntime();
  const saida: ReactNode[] = [];
  dividirLacunas(texto).forEach((parte, indice) => {
    const chave = (prefixo || 'texto') + '-' + indice;
    if (parte.tipo === 'texto') {
      const trechos = renderizarTexto(parte.valor, katex);
      trechos.forEach((trecho, posicao) => {
        if (isReactElement(trecho)) {
          saida.push({ ...trecho, key: chave + '-t' + posicao });
        } else {
          saida.push(trecho);
        }
      });
      return;
    }
    if (mostrar) {
      const trechos = renderizarTexto(parte.valor, katex);
      saida.push(h('span', { key: chave, style: estilos.lacunaCheia }, ...trechos));
      return;
    }
    saida.push(h('span', {
      key: chave,
      'aria-label': 'lacuna escondida',
      style: estilos.lacuna,
    }, '⋯'));
  });
  return saida;
}
