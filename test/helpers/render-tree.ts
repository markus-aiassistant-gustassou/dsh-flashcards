/** Percorre a árvore devolvida pelo React falso dos testes de renderização. */
import { isFakeElement, type FakeElement } from './fake-react.ts';

export function isElement(value: unknown): value is FakeElement {
  return isFakeElement(value);
}

export function acharBotao(no: unknown, rotulo: string): FakeElement | null {
  if (!no || typeof no !== 'object') return null;
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = acharBotao(filho, rotulo);
      if (achado) return achado;
    }
    return null;
  }
  if (!isFakeElement(no)) return null;
  const textosFilhos = no.children
    .map((filho) => (typeof filho === 'string' ? filho : null))
    .filter((filho): filho is string => filho !== null);
  if (no.type === 'button' && textosFilhos.includes(rotulo) && typeof no.props.onClick === 'function') {
    return no;
  }
  for (const filho of no.children) {
    const achado = acharBotao(filho, rotulo);
    if (achado) return achado;
  }
  return null;
}

export function acharEntrada(no: unknown, rotulo: string): FakeElement | null {
  if (!no || typeof no !== 'object') return null;
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = acharEntrada(filho, rotulo);
      if (achado) return achado;
    }
    return null;
  }
  if (!isFakeElement(no)) return null;
  if (no.type === 'input' && no.props['aria-label'] === rotulo) return no;
  for (const filho of no.children) {
    const achado = acharEntrada(filho, rotulo);
    if (achado) return achado;
  }
  return null;
}

export function textos(no: unknown, saida: string[] = []): string[] {
  if (no === null || no === undefined) return saida;
  if (typeof no === 'string' || typeof no === 'number') {
    saida.push(String(no));
    return saida;
  }
  if (Array.isArray(no)) {
    for (const filho of no) textos(filho, saida);
    return saida;
  }
  if (!isFakeElement(no)) return saida;
  for (const filho of no.children) textos(filho, saida);
  return saida;
}

export function texto(arvore: unknown): string {
  return textos(arvore).join(' ');
}

export function acharHtml(arvore: unknown, saida: string[] = []): string[] {
  if (!arvore || typeof arvore !== 'object') return saida;
  if (Array.isArray(arvore)) {
    for (const filho of arvore) acharHtml(filho, saida);
    return saida;
  }
  if (!isFakeElement(arvore)) return saida;
  const inner = arvore.props.dangerouslySetInnerHTML;
  if (inner && typeof inner === 'object' && '__html' in inner) {
    const html = (inner as { __html?: unknown }).__html;
    if (typeof html === 'string' && html !== '') saida.push(html);
  }
  for (const filho of arvore.children) acharHtml(filho, saida);
  return saida;
}

export function acharProps(arvore: unknown, nome: string, saida: unknown[] = []): unknown[] {
  if (!arvore || typeof arvore !== 'object') return saida;
  if (Array.isArray(arvore)) {
    for (const filho of arvore) acharProps(filho, nome, saida);
    return saida;
  }
  if (!isFakeElement(arvore)) return saida;
  if (arvore.props[nome] !== undefined) saida.push(arvore.props[nome]);
  for (const filho of arvore.children) acharProps(filho, nome, saida);
  return saida;
}

export function acharTipo(no: unknown, tipo: string): FakeElement | null {
  if (!no || typeof no !== 'object') return null;
  if (Array.isArray(no)) {
    for (const filho of no) {
      const achado = acharTipo(filho, tipo);
      if (achado) return achado;
    }
    return null;
  }
  if (!isFakeElement(no)) return null;
  if (no.type === tipo) return no;
  return acharTipo(no.children, tipo);
}

export function acharTodos(
  no: unknown,
  filtro: (elemento: FakeElement) => boolean,
  saida: FakeElement[] = [],
): FakeElement[] {
  if (!no || typeof no !== 'object') return saida;
  if (Array.isArray(no)) {
    for (const filho of no) acharTodos(filho, filtro, saida);
    return saida;
  }
  if (!isFakeElement(no)) return saida;
  if (filtro(no)) saida.push(no);
  for (const filho of no.children) acharTodos(filho, filtro, saida);
  return saida;
}

export function acharPorProp(arvore: unknown, prop: string, valor: unknown): FakeElement | null {
  return acharTodos(arvore, (no) => no.props[prop] === valor)[0] ?? null;
}

export function clicar(elemento: FakeElement): unknown {
  const onClick = elemento.props.onClick;
  if (typeof onClick !== 'function') throw new Error('elemento sem onClick');
  return (onClick as (event?: unknown) => unknown)();
}

export function noRaiz(arvore: unknown): FakeElement {
  if (!isFakeElement(arvore)) throw new Error('esperava um elemento na raiz');
  return arvore;
}
