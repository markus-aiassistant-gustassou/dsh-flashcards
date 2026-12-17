import { HOST_IMAGE } from '../constants.ts';
import { defaultT, type Translator } from '../i18n.ts';
import type { ImageMeta } from '../types.ts';

export interface ImagemComprimida {
  data: string;
  mediaType: string;
  width: number;
  height: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reduz a imagem no navegador para nao subir arquivo gigante. */
export function comprimirImagem(file: File | null | undefined, t: Translator = defaultT): Promise<ImagemComprimida> {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) {
      reject(new Error(t('imageChooseType')));
      return;
    }
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      reject(new Error(t('imagePrepareUnsupported')));
      return;
    }
    const imagem = new Image();
    const url = URL.createObjectURL(file);
    imagem.onload = () => {
      const limite = 1400;
      const escala = Math.min(1, limite / Math.max(imagem.width, imagem.height));
      const largura = Math.max(1, Math.round(imagem.width * escala));
      const altura = Math.max(1, Math.round(imagem.height * escala));
      const canvas = document.createElement('canvas');
      canvas.width = largura;
      canvas.height = altura;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error(t('imagePrepareUnsupported')));
        return;
      }
      ctx.drawImage(imagem, 0, 0, largura, altura);
      URL.revokeObjectURL(url);
      const tipo = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error(t('imagePrepareFailed')));
          return;
        }
        const leitor = new FileReader();
        leitor.onload = () => resolve({
          data: String(leitor.result).replace(/^data:[^;]+;base64,/, ''),
          mediaType: blob.type,
          width: largura,
          height: altura,
        });
        leitor.onerror = () => reject(new Error(t('imageReadFailed')));
        leitor.readAsDataURL(blob);
      }, tipo, 0.9);
    };
    imagem.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(t('imageInvalid')));
    };
    imagem.src = url;
  });
}

/** Envia a imagem e devolve os metadados que o cartao guarda. */
export async function enviarImagem(dados: ImagemComprimida, t: Translator = defaultT): Promise<ImageMeta> {
  const resposta = await fetch(HOST_IMAGE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: dados.data }),
  });
  const corpo: unknown = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const erro = isRecord(corpo) && isRecord(corpo.error) ? corpo.error : null;
    const detalhe = erro && typeof erro.message === 'string' ? erro.message : '';
    throw new Error(detalhe || t('imageUploadFailed'));
  }
  const payload = isRecord(corpo) ? corpo : null;
  const image = payload && isRecord(payload.image) ? payload.image : null;
  const id = image ? image.id : null;
  if (typeof id !== 'string') {
    throw new Error(t('imageServerMissing'));
  }
  return {
    id,
    mediaType: image && typeof image.mediaType === 'string' && image.mediaType ? image.mediaType : dados.mediaType,
    width: dados.width,
    height: dados.height,
    alt: '',
  };
}
