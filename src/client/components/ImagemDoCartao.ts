import type { ReactElement } from 'react';
import { HOST_IMAGE } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import { getRuntime } from '../runtime.ts';
import { BORDA, estilos } from '../styles.ts';
import type { ImageMeta } from '../types.ts';

/** Mostra a imagem do cartao; se o arquivo sumiu, avisa sem quebrar. */
export function ImagemDoCartao(props: { imagem?: ImageMeta | null; t?: Translator }): ReactElement | null {
  const { React, h } = getRuntime();
  const imagem = props && props.imagem ? props.imagem : null;
  const t = props && typeof props.t === 'function' ? props.t : defaultT;
  const [falhou, setFalhou] = React.useState(false);
  if (!imagem) return null;
  const url = HOST_IMAGE + '/' + imagem.id;
  if (falhou) {
    return h('div', { style: { ...estilos.muted, marginBottom: '10px' } },
      t('imageMissing'));
  }
  return h('a', {
    href: url,
    target: '_blank',
    rel: 'noreferrer',
    style: { display: 'block', marginBottom: '12px' },
  }, h('img', {
    src: url,
    alt: imagem.alt || t('imageAltFallback'),
    onError: () => setFalhou(true),
    style: { maxWidth: '100%', maxHeight: '360px', borderRadius: '8px', border: BORDA, display: 'block' },
  }));
}
