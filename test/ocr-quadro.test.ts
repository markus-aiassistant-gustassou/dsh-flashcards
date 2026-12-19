import { test } from 'node:test';
import assert from 'node:assert';
import {
  decodificarPngDoQuadro,
  ErroOcr,
  reconhecerTextoDoQuadro,
} from '../src/host/ocr-quadro.ts';
import { PNG_1X1 } from './fixtures/route-harness.ts';

const PNG_BYTES = Buffer.from(PNG_1X1, 'base64');

function codigoDe(erro: unknown): string {
  return erro instanceof ErroOcr ? erro.codigo : 'desconhecido';
}

test('a imagem do quadro é decodificada e conferida como PNG', () => {
  assert.deepEqual(decodificarPngDoQuadro('data:image/png;base64,' + PNG_1X1), PNG_BYTES);
  assert.deepEqual(decodificarPngDoQuadro(PNG_1X1), PNG_BYTES);
});

test('dado que não é imagem PNG é recusado como inválido', () => {
  for (const entrada of [undefined, 42, '', 'não é base64!', 'data:image/jpeg;base64,' + PNG_1X1]) {
    assert.throws(
      () => decodificarPngDoQuadro(entrada),
      (erro: unknown) => codigoDe(erro) === 'invalida',
    );
  }
});

test('imagem acima do teto é recusada como grande demais', () => {
  assert.throws(
    () => decodificarPngDoQuadro(PNG_1X1, 8),
    (erro: unknown) => codigoDe(erro) === 'grande',
  );
});

test('o texto do executor chega limpo ao chamador', async () => {
  const executor = async () => '  resposta certa  \n\n\n';
  assert.equal(await reconhecerTextoDoQuadro(PNG_BYTES, executor), 'resposta certa');
});

test('motor ausente no servidor mantém o código de indisponibilidade', async () => {
  const executor = async (): Promise<string> => {
    throw new ErroOcr('indisponivel', 'tesseract ausente');
  };
  await assert.rejects(
    reconhecerTextoDoQuadro(PNG_BYTES, executor),
    (erro: unknown) => codigoDe(erro) === 'indisponivel',
  );
});

test('tempo esgotado do executor mantém o código próprio', async () => {
  const executor = async (): Promise<string> => {
    throw new ErroOcr('timeout', 'demorou demais');
  };
  await assert.rejects(
    reconhecerTextoDoQuadro(PNG_BYTES, executor),
    (erro: unknown) => codigoDe(erro) === 'timeout',
  );
});

test('erro cru do executor vira falha de reconhecimento com a causa', async () => {
  const executor = async (): Promise<string> => {
    throw new Error('processo morreu');
  };
  await assert.rejects(
    reconhecerTextoDoQuadro(PNG_BYTES, executor),
    (erro: unknown) => codigoDe(erro) === 'falha' && erro instanceof ErroOcr && erro.cause instanceof Error,
  );
});

test('saída enorme do executor é recusada em vez de entregue', async () => {
  const executor = async () => 'x'.repeat(20000);
  await assert.rejects(
    reconhecerTextoDoQuadro(PNG_BYTES, executor),
    (erro: unknown) => codigoDe(erro) === 'falha',
  );
});
