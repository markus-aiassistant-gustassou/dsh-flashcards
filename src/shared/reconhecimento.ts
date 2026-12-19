/**
 * Limpeza do texto que sai do reconhecimento de escrita do quadro.
 *
 * O OCR devolve quebras de linha e espaços do seu jeito. Aqui o texto só é
 * aparado e limitado ao teto configurado: nenhuma palavra é trocada por
 * palpite, porque um número certo não pode virar outro por correção.
 */

/**
 * @param value texto bruto do motor de reconhecimento
 * @param maximo teto de caracteres do resultado
 * @returns texto limpo e cortado no limite
 */
export function limparTextoReconhecido(value: unknown, maximo: number): string {
  if (typeof value !== 'string') return '';
  const teto = Number.isFinite(maximo) && maximo > 0 ? Math.floor(maximo) : 0;
  if (teto === 0) return '';
  const linhas = value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((linha) => linha.replace(/[ \t]+$/g, ''));
  return linhas
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, teto)
    .trimEnd();
}
