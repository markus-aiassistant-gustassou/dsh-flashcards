import type { ChangeEvent, ReactElement } from 'react';
import { HOST_IMAGE } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { AZUL, BORDA, estilos } from '../styles.ts';
import type { ImageMeta } from '../types.ts';

export function botao(label: string, _cor: string | undefined, aoClicar: () => void): ReactElement {
  const { h, primitives } = getRuntime();
  return h(primitives.Button, {
    variant: 'primary',
    onClick: aoClicar,
  }, label);
}

export function botaoClaro(label: string, aoClicar: () => void): ReactElement {
  const { h, primitives } = getRuntime();
  return h(primitives.Button, {
    variant: 'outline',
    size: 'sm',
    onClick: aoClicar,
  }, label);
}

/** Botão primário com preenchimento azul explícito, para não depender do tema. */
export function botaoAzul(label: string, aoClicar: () => void): ReactElement {
  const { h, primitives } = getRuntime();
  return h(primitives.Button, {
    variant: 'primary',
    onClick: aoClicar,
    style: {
      backgroundColor: AZUL,
      borderColor: AZUL,
      color: 'var(--dsw-alias-bg-layer-1)',
    },
  }, label);
}

export function campo(
  rotulo: string,
  valor: string,
  aoMudar: (valor: string) => void,
  exemplo?: string,
  limite?: number,
): ReactElement {
  const { h, primitives } = getRuntime();
  return h('label', { style: { display: 'block', marginBottom: '10px' } },
    h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, rotulo),
    h(primitives.Input, {
      className: 'fc-input',
      'aria-label': rotulo,
      value: valor,
      placeholder: exemplo || '',
      maxLength: limite,
      onChange: (e: ChangeEvent<HTMLInputElement>) => aoMudar(e.target.value),
    })
  );
}

export function area(
  rotulo: string,
  valor: string,
  aoMudar: (valor: string) => void,
  exemplo?: string,
  linhas?: number,
): ReactElement {
  const { h } = getRuntime();
  return h('label', { style: { display: 'block', marginBottom: '10px' } },
    h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, rotulo),
    h('textarea', {
      'aria-label': rotulo,
      value: valor,
      placeholder: exemplo || '',
      rows: linhas || 3,
      onChange: (e: ChangeEvent<HTMLTextAreaElement>) => aoMudar(e.target.value),
      style: { ...estilos.entrada, resize: 'vertical', fontFamily: 'inherit' },
    })
  );
}

/** Campo de imagem dos formularios, com previa e remocao. */
export function campoImagem(
  imagem: ImageMeta | null,
  enviando: boolean,
  aoEscolher: () => void,
  aoRemover: () => void,
  t: Translator = defaultT,
): ReactElement {
  const { h } = getRuntime();
  return h('div', { style: { marginBottom: '10px' } },
    h('div', { style: { ...estilos.muted, marginBottom: '4px' } }, t('imageOptional')),
    imagem
      ? h('div', {},
          h('img', {
            src: HOST_IMAGE + '/' + imagem.id,
            alt: imagem.alt || t('imageAltFallback'),
            style: { maxWidth: '100%', maxHeight: '180px', borderRadius: '8px', border: BORDA, display: 'block', marginBottom: '6px' },
          }),
          botaoClaro(t('imageRemove'), aoRemover))
      : h('div', { style: { ...estilos.linha, alignItems: 'center' } },
          botaoClaro(enviando ? t('imageSending') : t('imageChoose'), aoEscolher),
          h('span', { style: estilos.muted }, t('imagePasteHint'))));
}

// Cor de uma celula da faixa de constancia: quatro degraus de azul.
export function corDaConstancia(count: number, maior: number): string {
  if (!count) return 'var(--dsw-alias-bg-layer-2)';
  const degrau = maior <= 1 ? 4 : Math.min(4, Math.max(1, Math.ceil((count / maior) * 4)));
  const degraus = [
    'color-mix(in srgb, var(--dsw-alias-state-business-primary) 25%, transparent)',
    'color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent)',
    'color-mix(in srgb, var(--dsw-alias-state-business-primary) 65%, transparent)',
    'color-mix(in srgb, var(--dsw-alias-state-business-primary) 90%, transparent)',
  ];
  return degraus[degrau - 1] ?? degraus[0] ?? '';
}

export function pilula(rotulo: string, ativo: boolean, aoClicar: () => void, chave: string | number): ReactElement {
  const { h, primitives } = getRuntime();
  return h(primitives.Pill, {
    key: chave,
    onClick: aoClicar,
    active: ativo,
    'aria-pressed': ativo,
  }, rotulo);
}
