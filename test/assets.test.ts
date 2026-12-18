import { test } from 'node:test';
import assert from 'node:assert';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { vendorKatexFile } from '../src/host/assets.ts';
import { findImage, imageInventory, saveImage, sniffImage } from '../src/host/images.ts';

const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function tempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'flashcards-media-'));
}

test('o vendor do KaTeX só serve os arquivos da lista', () => {
  const dir = '/tmp/vendor';
  assert.equal(vendorKatexFile(dir, 'katex.min.js')?.type, 'text/javascript; charset=utf-8');
  assert.equal(vendorKatexFile(dir, 'katex.min.css')?.type, 'text/css; charset=utf-8');
  assert.equal(vendorKatexFile(dir, 'fonts/KaTeX_Main-Regular.woff2')?.type, 'font/woff2');
  assert.equal(vendorKatexFile(dir, '../index.js'), null);
  assert.equal(vendorKatexFile(dir, 'fonts/../../index.js'), null);
  assert.equal(vendorKatexFile(dir, 'package.json'), null);
  assert.equal(vendorKatexFile(dir, 'fonts/x.ttf'), null);
  assert.equal(vendorKatexFile(dir, '%E0%A4%A'), null);
});

test('o tipo da imagem vem dos primeiros bytes', () => {
  assert.equal(sniffImage(Buffer.from(PNG_1X1, 'base64')), 'image/png');
  assert.equal(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
  const webp = Buffer.concat([
    Buffer.from('RIFF', 'ascii'),
    Buffer.from([0, 0, 0, 0]),
    Buffer.from('WEBP', 'ascii'),
    Buffer.from([0, 0, 0, 0]),
  ]);
  assert.equal(sniffImage(webp), 'image/webp');
  assert.equal(sniffImage(Buffer.from('nao é imagem')), '');
  assert.equal(sniffImage(null), '');
});

test('grava a imagem pelo sha256 e não duplica o mesmo arquivo', async () => {
  const dir = await tempDir();
  const images = path.join(dir, 'images');
  try {
    const primeira = await saveImage(images, PNG_1X1);
    assert.equal(primeira.mediaType, 'image/png');
    assert.match(primeira.id, /^[a-f0-9]{64}$/);
    const segunda = await saveImage(images, 'data:image/png;base64,' + PNG_1X1);
    assert.equal(segunda.id, primeira.id);
    const nomes = await fs.readdir(images);
    assert.deepEqual(nomes, [primeira.id + '.png']);
    const achada = await findImage(images, primeira.id);
    assert.equal(achada?.type, 'image/png');
    assert.equal(await findImage(images, 'nao-e-id'), null);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('uma imagem truncada com o nome do sha é regravada inteira', async () => {
  const dir = await tempDir();
  const images = path.join(dir, 'images');
  try {
    const imagem = await saveImage(images, PNG_1X1);
    const arquivo = path.join(images, imagem.id + '.png');
    const completa = await fs.readFile(arquivo);
    await fs.writeFile(arquivo, completa.subarray(0, 5));
    const denovo = await saveImage(images, PNG_1X1);
    assert.equal(denovo.id, imagem.id);
    assert.deepEqual(await fs.readFile(arquivo), completa);
    const nomes = await fs.readdir(images);
    assert.equal(nomes.some((nome) => nome.endsWith('.tmp')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('duas gravações simultâneas da mesma imagem não deixam temporário', async () => {
  const dir = await tempDir();
  const images = path.join(dir, 'images');
  try {
    const [a, b] = await Promise.all([saveImage(images, PNG_1X1), saveImage(images, PNG_1X1)]);
    assert.equal(a.id, b.id);
    const arquivo = path.join(images, a.id + '.png');
    assert.deepEqual(await fs.readFile(arquivo), Buffer.from(PNG_1X1, 'base64'));
    const nomes = await fs.readdir(images);
    assert.equal(nomes.some((nome) => nome.endsWith('.tmp') || nome.endsWith('.lock')), false);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('recusa imagem vazia, grande demais ou que não é imagem', async () => {
  const dir = await tempDir();
  try {
    await assert.rejects(saveImage(path.join(dir, 'i'), ''), /falta a imagem/);
    await assert.rejects(saveImage(path.join(dir, 'i'), 'nao e base64 !!!'), /base64/);
    await assert.rejects(saveImage(path.join(dir, 'i'), Buffer.from('texto puro').toString('base64')), /PNG, JPEG ou WebP/);
    const grande = Buffer.alloc(3 * 1024 * 1024 + 10, 1).toString('base64');
    await assert.rejects(saveImage(path.join(dir, 'i'), grande), /MB/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('o inventário separa usadas de órfãs', async () => {
  const dir = await tempDir();
  const images = path.join(dir, 'images');
  try {
    const imagem = await saveImage(images, PNG_1X1);
    const cards = [{ id: 'c1', imagem: { id: imagem.id } }];
    const inventario = await imageInventory(images, cards);
    assert.equal(inventario.arquivos.length, 1);
    assert.equal(inventario.arquivos[0]?.usados, 1);
    assert.equal(inventario.orfaos, 0);
    const semUso = await imageInventory(images, []);
    assert.equal(semUso.orfaos, 1);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
