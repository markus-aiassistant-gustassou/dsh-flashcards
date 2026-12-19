import { test } from 'node:test';
import assert from 'node:assert';
import { limparTextoReconhecido } from '../src/shared/reconhecimento.ts';
import type { TracoDoQuadro } from '../src/client/lib/quadro.ts';

// A biblioteca do cliente alcança constants.ts, que lê a versão injetada no build.
(globalThis as unknown as Record<string, unknown>).__PACKAGE_VERSION__ = '0.31.0-test';
const {
  anexarTextoAExplicacao,
  caixaDosTracos,
  ErroReconhecimento,
  reconhecerImagemDoQuadro,
  renderizarTracosParaPng,
} = await import('../src/client/lib/reconhecimento-quadro.ts');
import type { CanvasMinimo, ContextoMinimo } from '../src/client/lib/reconhecimento-quadro.ts';

const TRACO: TracoDoQuadro = {
  cor: 'tinta',
  pontos: [
    { x: 0.25, y: 0.2 },
    { x: 0.75, y: 0.4 },
  ],
};

interface Chamada {
  metodo: string;
  args: readonly number[];
}

// Duble de canvas que registra as chamadas de desenho para o teste.
function contextoFalso(chamadas: Chamada[]): ContextoMinimo {
  const registrar = (metodo: string) => (...args: number[]) => {
    chamadas.push({ metodo, args });
  };
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    fillRect: registrar('fillRect'),
    beginPath: registrar('beginPath'),
    moveTo: registrar('moveTo'),
    lineTo: registrar('lineTo'),
    stroke: registrar('stroke'),
    arc: registrar('arc'),
    fill: registrar('fill'),
  };
}

function fabricaFalsa(chamadas: Chamada[]) {
  const contexto = contextoFalso(chamadas);
  const estilosNoPreenchimento: string[] = [];
  const preencherOriginal = contexto.fillRect;
  contexto.fillRect = (x: number, y: number, largura: number, altura: number) => {
    estilosNoPreenchimento.push(contexto.fillStyle);
    preencherOriginal(x, y, largura, altura);
  };
  const estado = { chamadasDeCriacao: 0, canvas: null as CanvasMinimo | null, estilosNoPreenchimento };
  const criar = (): CanvasMinimo => {
    estado.chamadasDeCriacao += 1;
    const canvas: CanvasMinimo = {
      width: 0,
      height: 0,
      getContext: () => contexto,
      toDataURL: () => 'data:image/png;base64,FAKE',
    };
    estado.canvas = canvas;
    return canvas;
  };
  return { criar, estado, contexto };
}

test('a caixa envolve todos os pontos de todos os traços', () => {
  const outro: TracoDoQuadro = { cor: 'azul', pontos: [{ x: 0.1, y: 0.6 }] };
  assert.deepEqual(caixaDosTracos([TRACO, outro]), { minX: 0.1, minY: 0.2, maxX: 0.75, maxY: 0.6 });
});

test('quadro sem traços ou sem pontos não tem caixa', () => {
  assert.equal(caixaDosTracos([]), null);
  assert.equal(caixaDosTracos([{ cor: 'tinta', pontos: [] }]), null);
});

test('a imagem nasce branca, com traços pretos ampliados para leitura', () => {
  const chamadas: Chamada[] = [];
  const { criar, estado, contexto } = fabricaFalsa(chamadas);
  void contexto;
  const dataUrl = renderizarTracosParaPng([TRACO], 400, 1200, criar);

  assert.equal(dataUrl, 'data:image/png;base64,FAKE');
  const canvas = estado.canvas;
  assert.ok(canvas, 'a fábrica deveria ter criado o canvas');
  // A caixa mede 200 por 240 pixels na folha; ampliada, passa de 800 de altura.
  assert.ok(canvas.height > 800, 'altura de saída: ' + canvas.height);
  assert.ok(canvas.width > 200, 'largura de saída: ' + canvas.width);
  assert.deepEqual(estado.estilosNoPreenchimento, ['#ffffff']);
  assert.equal(contexto.strokeStyle, '#000000');
  assert.ok(chamadas.some((c) => c.metodo === 'fillRect'));
  assert.ok(chamadas.some((c) => c.metodo === 'stroke'));
});

test('traço de um ponto só ainda gera imagem reconhecível', () => {
  const { criar, estado } = fabricaFalsa([]);
  const dataUrl = renderizarTracosParaPng([{ cor: 'verde', pontos: [{ x: 0.5, y: 0.5 }] }], 400, 1200, criar);
  assert.equal(dataUrl, 'data:image/png;base64,FAKE');
  assert.ok(estado.canvas && estado.canvas.width > 0 && estado.canvas.height > 0);
});

test('quadro vazio não cria canvas nem imagem', () => {
  const { criar, estado } = fabricaFalsa([]);
  assert.equal(renderizarTracosParaPng([], 400, 1200, criar), null);
  assert.equal(estado.chamadasDeCriacao, 0);
});

test('o texto reconhecido é limpo sem mudar as palavras', () => {
  assert.equal(limparTextoReconhecido('  olá  \r\n\r\n\r\nmundo  \n', 100), 'olá\n\nmundo');
  assert.equal(limparTextoReconhecido(42, 100), '');
  assert.equal(limparTextoReconhecido('abcdef', 4), 'abcd');
});

test('anexar à explicação preserva o que já está escrito', () => {
  assert.deepEqual(anexarTextoAExplicacao('', 'três mais três', 600), { texto: 'três mais três', truncou: false });
  assert.deepEqual(anexarTextoAExplicacao('já escrevi', 'e continua', 600), { texto: 'já escrevi\n\ne continua', truncou: false });
  assert.deepEqual(anexarTextoAExplicacao('já escrevi', '   ', 600), { texto: 'já escrevi', truncou: false });
});

test('anexar respeita o teto da explicação e avisa quando corta', () => {
  const resultado = anexarTextoAExplicacao('abcd', 'efghij', 8);
  assert.equal(resultado.truncou, true);
  assert.equal(resultado.texto.length, 8);
});

test('o envio ao servidor devolve o texto limpo', async () => {
  const buscar = (async () => ({
    ok: true,
    status: 200,
    json: async () => ({ ok: true, texto: ' 2 + 3 = 5 \n\n' }),
  })) as unknown as typeof fetch;
  assert.equal(await reconhecerImagemDoQuadro('data:image/png;base64,FAKE', buscar), '2 + 3 = 5');
});

test('servidor sem o motor de leitura vira erro de indisponibilidade', async () => {
  const buscar = (async () => ({
    ok: false,
    status: 503,
    json: async () => ({ error: { code: 'ocr-unavailable', message: 'indisponivel' } }),
  })) as unknown as typeof fetch;
  await assert.rejects(
    reconhecerImagemDoQuadro('data:image/png;base64,FAKE', buscar),
    (erro: unknown) => erro instanceof ErroReconhecimento && erro.codigo === 'indisponivel',
  );
});

test('falha de rede vira erro próprio, sem perder a causa', async () => {
  const buscar = (async () => {
    throw new Error('fora do ar');
  }) as unknown as typeof fetch;
  await assert.rejects(
    reconhecerImagemDoQuadro('data:image/png;base64,FAKE', buscar),
    (erro: unknown) => erro instanceof ErroReconhecimento && erro.codigo === 'rede' && erro.cause instanceof Error,
  );
});
